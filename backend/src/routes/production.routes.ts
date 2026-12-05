import { VarianceFlag } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { mapProductionBatch } from '../lib/mappers.js';
import { prisma } from '../lib/prisma.js';
import { syncStockActiveFlags } from '../lib/stockAvailability.js';

export const productionRouter = Router();

const createBatchSchema = z.object({
  id: z.string().optional(),
  batchCode: z.string().optional(),
  targetItemId: z.string().min(1),
  targetItemName: z.string().min(1),
  plannedQty: z.number().positive(),
  unit: z.string().min(1),
  expectedYieldPct: z.number().positive(),
  supervisor: z.string().min(1),
  counterName: z.string().optional(),
  issuedMaterials: z.array(
    z.object({
      itemId: z.string().min(1),
      itemName: z.string().min(1),
      unit: z.string().min(1),
      grossWeight: z.number().nonnegative(),
      trimWastage: z.number().nonnegative(),
      netConsumed: z.number().nonnegative(),
      cost: z.number().nonnegative(),
    })
  ),
});

/** Lists Central Kitchen production & dispatch batches */
productionRouter.get('/batches', async (_req, res) => {
  const batches = await prisma.productionBatch.findMany({
    include: { issuedMaterials: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(batches.map(mapProductionBatch));
});

/** Creates a new batch and deducts issued raw materials from central storeStock */
productionRouter.post('/batches', async (req, res) => {
  const parsed = createBatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid production batch payload', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const suffix = Date.now().toString().slice(-4);
  const id = data.id?.trim() || `B-${suffix}`;
  const batchCode = data.batchCode?.trim() || `BATCH-CK-${suffix}`;
  const startedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const batch = await prisma.$transaction(async (tx) => {
    const created = await tx.productionBatch.create({
      data: {
        id,
        batchCode,
        targetItemId: data.targetItemId,
        targetItemName: data.targetItemName,
        plannedQty: data.plannedQty,
        actualOutputQty: 0,
        unit: data.unit,
        expectedYieldPct: data.expectedYieldPct,
        actualYieldPct: 0,
        varianceQty: 0,
        varianceFlag: 'OK',
        status: 'IN_PROGRESS',
        supervisor: data.supervisor,
        startedAt,
        counterName: data.counterName ?? 'Counter #1',
        issuedMaterials: {
          create: data.issuedMaterials,
        },
      },
      include: { issuedMaterials: true },
    });

    for (const mat of data.issuedMaterials) {
      const item = await tx.masterItem.findUnique({ where: { id: mat.itemId } });
      if (!item) continue;
      await tx.masterItem.update({
        where: { id: item.id },
        data: {
          storeStock: Math.max(0, Math.round((item.storeStock - mat.grossWeight) * 100) / 100),
        },
      });
    }

    return created;
  });

  res.status(201).json(mapProductionBatch(batch));
});

const completeSchema = z.object({
  actualOutputQty: z.number().nonnegative(),
});

/** Logs actual output yield & calculates variance flag */
productionRouter.post('/batches/:id/complete', async (req, res) => {
  const parsed = completeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid actualOutputQty is required' });
    return;
  }

  const { id } = req.params;
  const existing = await prisma.productionBatch.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Production batch not found' });
    return;
  }

  const actualOutput = parsed.data.actualOutputQty;
  const ratio = existing.plannedQty > 0 ? (actualOutput / existing.plannedQty) * 100 : 100;
  const actualYieldPct = Math.round(ratio * 10) / 10;
  const varianceQty = Math.round((actualOutput - existing.plannedQty) * 10) / 10;
  const varianceFlag: VarianceFlag =
    ratio < 90 ? 'CRITICAL' : ratio < existing.expectedYieldPct ? 'WARNING' : 'OK';

  const updated = await prisma.productionBatch.update({
    where: { id },
    data: {
      actualOutputQty: actualOutput,
      actualYieldPct,
      varianceQty,
      varianceFlag,
      status: 'COMPLETED',
    },
    include: { issuedMaterials: true },
  });

  res.json(mapProductionBatch(updated));
});

/** Dispatches a completed production batch to self-service counter stock */
productionRouter.post('/batches/:id/dispatch', async (req, res) => {
  const { id } = req.params;

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.productionBatch.findUnique({ where: { id } });
    if (!existing) return { error: 'NotFound' as const };
    if (existing.status === 'DISPATCHED') {
      const same = await tx.productionBatch.findUniqueOrThrow({
        where: { id },
        include: { issuedMaterials: true },
      });
      return { batch: same };
    }

    const dispatchedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const updated = await tx.productionBatch.update({
      where: { id },
      data: { status: 'DISPATCHED', dispatchedAt },
      include: { issuedMaterials: true },
    });

    const addQty = existing.actualOutputQty || existing.plannedQty;
    const target = await tx.masterItem.findUnique({ where: { id: existing.targetItemId } });
    if (target) {
      await tx.masterItem.update({
        where: { id: target.id },
        data: {
          counterStock: Math.round(((target.counterStock ?? 0) + addQty) * 100) / 100,
        },
      });
      await syncStockActiveFlags(tx, {
        deactivateZeroStock: false,
        reactivatePrepIds: [target.id],
      });
    }

    return { batch: updated };
  });

  if ('error' in result) {
    res.status(404).json({ error: 'Production batch not found' });
    return;
  }

  res.json(mapProductionBatch(result.batch));
});

