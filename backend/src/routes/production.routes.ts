import { Prisma, VarianceFlag } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { propagateIngredientCost } from '../lib/bomCostSync.js';
import { mapProductionBatch } from '../lib/mappers.js';
import { prisma } from '../lib/prisma.js';
import { syncStockActiveFlags } from '../lib/stockAvailability.js';

export const productionRouter = Router();

const BATCH_INCLUDE = {
  issuedMaterials: true,
  outcomes: true,
  outcomeLogs: { orderBy: { createdAt: 'asc' as const } },
};

/**
 * Updates each Kitchen Prep item's unitCost from real issued material cost / actual output qty,
 * and propagates the real cost to linked FINISHED_MENU RecipeBoms and Menu Making Cost.
 */
async function syncRealCostsFromBatch(
  tx: Prisma.TransactionClient,
  batch: {
    targetItemId: string;
    actualOutputQty: number;
    issuedMaterials: { cost: number }[];
    outcomes: { itemId: string; actualOutputQty: number }[];
  }
) {
  const totalIssuedCost = batch.issuedMaterials.reduce((s, m) => s + (m.cost || 0), 0);
  const outcomeRows =
    batch.outcomes.length > 0
      ? batch.outcomes
      : [{ itemId: batch.targetItemId, actualOutputQty: batch.actualOutputQty }];
  const totalActual = outcomeRows.reduce((s, o) => s + (o.actualOutputQty || 0), 0);
  if (totalIssuedCost <= 0 || totalActual <= 0) return;

  const realUnitCost = Math.round((totalIssuedCost / totalActual) * 100) / 100;
  for (const out of outcomeRows) {
    if (!out.itemId) continue;
    await tx.masterItem.update({
      where: { id: out.itemId },
      data: { unitCost: realUnitCost },
    });
    await propagateIngredientCost(tx, out.itemId, realUnitCost);
  }
}

const intakeItemSchema = z.object({
  itemId: z.string().min(1),
  itemName: z.string().min(1),
  materialCode: z.string().optional(),
  materialBatchCode: z.string().optional(),
  unit: z.string().min(1),
  grossWeight: z.number().nonnegative(),
  trimWastage: z.number().nonnegative().default(0),
  netConsumed: z.number().nonnegative(),
  cost: z.number().nonnegative(),
});

const outcomeItemSchema = z.object({
  itemId: z.string().min(1),
  itemName: z.string().min(1),
  unit: z.string().min(1),
  plannedQty: z.number().nonnegative().default(0),
  actualOutputQty: z.number().nonnegative().default(0),
});

const createBatchSchema = z.object({
  id: z.string().optional(),
  batchCode: z.string().optional(),
  workName: z.string().optional(),
  productionDate: z.string().optional(),
  targetItemId: z.string().min(1),
  targetItemName: z.string().min(1),
  plannedQty: z.number().nonnegative(),
  actualOutputQty: z.number().nonnegative().optional(),
  unit: z.string().min(1),
  expectedYieldPct: z.number().positive().default(95),
  supervisor: z.string().min(1),
  counterName: z.string().optional(),
  notes: z.string().optional(),
  finish: z.boolean().optional(),
  issuedMaterials: z.array(intakeItemSchema).min(1),
  outcomes: z.array(outcomeItemSchema).optional(),
});

/** Lists Central Kitchen production & dispatch batches */
productionRouter.get('/batches', async (_req, res) => {
  const batches = await prisma.productionBatch.findMany({
    include: BATCH_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
  res.json(batches.map(mapProductionBatch));
});

/** Generates next batch code */
productionRouter.get('/next-batch-code', async (_req, res) => {
  const rows = await prisma.productionBatch.findMany({ select: { batchCode: true } });
  let maxNum = 2700;
  for (const r of rows) {
    const m = r.batchCode.match(/(\d+)$/);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  }
  res.json({ batchCode: `BATCH-CK-${maxNum + 1}` });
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
  const productionDate = data.productionDate?.trim() || new Date().toISOString().slice(0, 10);

  const normalizedOutcomes =
    data.outcomes && data.outcomes.length > 0
      ? data.outcomes
      : [
          {
            itemId: data.targetItemId,
            itemName: data.targetItemName,
            unit: data.unit,
            plannedQty: data.plannedQty,
            actualOutputQty: data.actualOutputQty ?? 0,
          },
        ];

  const totalActualOutput = normalizedOutcomes.reduce((s, o) => s + (o.actualOutputQty || 0), 0);
  const isFinished = data.finish === true;
  const ratio = data.plannedQty > 0 ? (totalActualOutput / data.plannedQty) * 100 : 100;
  const actualYieldPct = isFinished ? Math.round(ratio * 10) / 10 : 0;
  const varianceQty = isFinished ? Math.round((totalActualOutput - data.plannedQty) * 10) / 10 : 0;
  const varianceFlag: VarianceFlag = isFinished
    ? ratio < 90
      ? 'CRITICAL'
      : ratio < data.expectedYieldPct
        ? 'WARNING'
        : 'OK'
    : 'OK';

  const batch = await prisma.$transaction(async (tx) => {
    const created = await tx.productionBatch.create({
      data: {
        id,
        batchCode,
        workName: data.workName?.trim() || data.targetItemName,
        productionDate,
        targetItemId: data.targetItemId,
        targetItemName: data.targetItemName,
        plannedQty: data.plannedQty,
        actualOutputQty: totalActualOutput,
        unit: data.unit,
        expectedYieldPct: data.expectedYieldPct,
        actualYieldPct,
        varianceQty,
        varianceFlag,
        status: isFinished ? 'COMPLETED' : 'IN_PROGRESS',
        supervisor: data.supervisor,
        startedAt,
        counterName: data.counterName ?? 'Outlet',
        notes: data.notes?.trim() || null,
        issuedMaterials: {
          create: data.issuedMaterials,
        },
        outcomes: {
          create: normalizedOutcomes.map((o) => ({
            itemId: o.itemId,
            itemName: o.itemName,
            unit: o.unit,
            plannedQty: o.plannedQty,
            actualOutputQty: o.actualOutputQty,
            status: isFinished ? 'COMPLETED' : 'IN_PROGRESS',
            completedAt: isFinished ? startedAt : null,
          })),
        },
        ...(totalActualOutput > 0
          ? {
              outcomeLogs: {
                create: normalizedOutcomes
                  .filter((o) => o.actualOutputQty > 0)
                  .map((o) => ({
                    itemId: o.itemId,
                    itemName: o.itemName,
                    qty: o.actualOutputQty,
                    loggedAt: startedAt,
                  })),
              },
            }
          : {}),
      },
      include: BATCH_INCLUDE,
    });

    // Validate Store Stock sufficiency before deducting
    const requestedByItem = new Map<string, number>();
    for (const mat of data.issuedMaterials) {
      requestedByItem.set(mat.itemId, (requestedByItem.get(mat.itemId) || 0) + mat.grossWeight);
    }
    for (const [itemId, reqQty] of requestedByItem.entries()) {
      const item = await tx.masterItem.findUnique({ where: { id: itemId } });
      if (!item) continue;
      if (reqQty > item.storeStock) {
        return {
          error: 'InsufficientStock' as const,
          message: `Insufficient Store Stock for ${item.name}: available ${item.storeStock} ${item.issueUnit}, requested ${reqQty} ${item.issueUnit}.`,
        };
      }
    }

    for (const mat of data.issuedMaterials) {
      const item = await tx.masterItem.findUnique({ where: { id: mat.itemId } });
      if (!item) continue;
      const nextStock = Math.max(0, Math.round((item.storeStock - mat.grossWeight) * 100) / 100);
      await tx.masterItem.update({
        where: { id: item.id },
        data: { storeStock: nextStock },
      });
      if (mat.grossWeight > 0) {
        await tx.stockTransaction.create({
          data: {
            itemId: item.id,
            itemName: item.name,
            type: 'PRODUCTION_OUT',
            quantityIn: 0,
            quantityOut: mat.grossWeight,
            balance: nextStock,
            reference: `${batchCode}${data.workName ? ` - ${data.workName}` : ''}`,
          },
        });
      }
    }

    if (isFinished && created.actualOutputQty > 0) {
      await syncRealCostsFromBatch(tx, created);
    }

    return { batch: created };
  });

  if ('error' in batch) {
    res.status(400).json({ error: batch.message });
    return;
  }

  res.status(201).json(mapProductionBatch(batch.batch));
});

/** Updates an in-progress batch with stock delta recalculation (Pos-Suite360 pattern) */
productionRouter.patch('/batches/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = createBatchSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid production batch update', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.productionBatch.findUnique({
      where: { id },
      include: BATCH_INCLUDE,
    });
    if (!existing) return { error: 'NotFound' as const };
    if (existing.status === 'DISPATCHED') {
      return { error: 'Dispatched' as const };
    }

    // Revert old intake stock deltas & apply new intake stock deltas
    const oldMap = new Map<string, number>();
    for (const m of existing.issuedMaterials) {
      oldMap.set(m.itemId, (oldMap.get(m.itemId) || 0) + m.grossWeight);
    }

    const nextMaterials = data.issuedMaterials ?? existing.issuedMaterials;
    const newMap = new Map<string, number>();
    for (const m of nextMaterials) {
      newMap.set(m.itemId, (newMap.get(m.itemId) || 0) + m.grossWeight);
    }

    const allIds = new Set([...oldMap.keys(), ...newMap.keys()]);
    for (const itemId of allIds) {
      const delta = (newMap.get(itemId) || 0) - (oldMap.get(itemId) || 0);
      if (delta === 0) continue;
      const master = await tx.masterItem.findUnique({ where: { id: itemId } });
      if (!master) continue;
      if (delta > master.storeStock) {
        const maxAvailable = Math.round((master.storeStock + (oldMap.get(itemId) || 0)) * 100) / 100;
        return {
          error: 'InsufficientStock' as const,
          message: `Insufficient Store Stock for ${master.name}: available ${maxAvailable} ${master.issueUnit}, requested ${newMap.get(itemId) || 0} ${master.issueUnit}.`,
        };
      }
      const nextStock = Math.max(0, Math.round((master.storeStock - delta) * 100) / 100);
      await tx.masterItem.update({
        where: { id: master.id },
        data: { storeStock: nextStock },
      });
      await tx.stockTransaction.create({
        data: {
          itemId: master.id,
          itemName: master.name,
          type: delta > 0 ? 'PRODUCTION_OUT' : 'ADJUSTMENT',
          quantityIn: delta < 0 ? Math.abs(delta) : 0,
          quantityOut: delta > 0 ? delta : 0,
          balance: nextStock,
          reference: `Batch Update ${existing.batchCode}`,
        },
      });
    }

    if (data.issuedMaterials) {
      await tx.batchMaterialIssue.deleteMany({ where: { batchId: id } });
    }
    if (data.outcomes) {
      await tx.productionBatchOutcome.deleteMany({ where: { batchId: id } });
    }

    const nextPlanned = data.plannedQty ?? existing.plannedQty;
    const nextOutcomes = data.outcomes ?? existing.outcomes;
    const totalActual = nextOutcomes.reduce((s, o) => s + (o.actualOutputQty || 0), 0);
    const shouldFinish = data.finish === true;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const ratio = nextPlanned > 0 ? (totalActual / nextPlanned) * 100 : 100;

    const updated = await tx.productionBatch.update({
      where: { id },
      data: {
        ...(data.workName !== undefined ? { workName: data.workName } : {}),
        ...(data.productionDate !== undefined ? { productionDate: data.productionDate } : {}),
        ...(data.targetItemId !== undefined ? { targetItemId: data.targetItemId } : {}),
        ...(data.targetItemName !== undefined ? { targetItemName: data.targetItemName } : {}),
        ...(data.plannedQty !== undefined ? { plannedQty: data.plannedQty } : {}),
        ...(data.unit !== undefined ? { unit: data.unit } : {}),
        ...(data.counterName !== undefined ? { counterName: data.counterName } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        actualOutputQty: totalActual,
        ...(shouldFinish
          ? {
              status: 'COMPLETED',
              actualYieldPct: Math.round(ratio * 10) / 10,
              varianceQty: Math.round((totalActual - nextPlanned) * 10) / 10,
              varianceFlag:
                ratio < 90 ? 'CRITICAL' : ratio < existing.expectedYieldPct ? 'WARNING' : 'OK',
            }
          : {}),
        ...(data.issuedMaterials ? { issuedMaterials: { create: data.issuedMaterials } } : {}),
        ...(data.outcomes
          ? {
              outcomes: {
                create: data.outcomes.map((o) => ({
                  itemId: o.itemId,
                  itemName: o.itemName,
                  unit: o.unit,
                  plannedQty: o.plannedQty,
                  actualOutputQty: o.actualOutputQty,
                  status: shouldFinish ? 'COMPLETED' : 'IN_PROGRESS',
                  completedAt: shouldFinish ? nowTime : null,
                })),
              },
            }
          : {}),
      },
      include: BATCH_INCLUDE,
    });

    if (shouldFinish && updated.actualOutputQty > 0) {
      await syncRealCostsFromBatch(tx, updated);
    }

    return { batch: updated };
  });

  if ('error' in result) {
    if (result.error === 'NotFound') {
      res.status(404).json({ error: 'Production batch not found' });
      return;
    }
    if (result.error === 'InsufficientStock') {
      res.status(400).json({ error: result.message });
      return;
    }
    res.status(400).json({ error: 'Dispatched batch cannot be edited' });
    return;
  }

  res.json(mapProductionBatch(result.batch));
});

const outcomeUpdateSchema = z.object({
  itemId: z.string().min(1),
  addedQty: z.number().nonnegative(),
  finish: z.boolean().default(false),
});

/** Logs incremental outcome update (+ Update modal from Pos-Suite360) */
productionRouter.post('/batches/:id/outcome-update', async (req, res) => {
  const { id } = req.params;
  const parsed = outcomeUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid outcome update payload' });
    return;
  }

  const { itemId, addedQty, finish } = parsed.data;
  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const result = await prisma.$transaction(async (tx) => {
    const batch = await tx.productionBatch.findUnique({
      where: { id },
      include: BATCH_INCLUDE,
    });
    if (!batch) return { error: 'NotFound' as const };

    let outcome = batch.outcomes.find((o) => o.itemId === itemId);
    if (!outcome) {
      const targetItem = await tx.masterItem.findUnique({ where: { id: itemId } });
      outcome = await tx.productionBatchOutcome.create({
        data: {
          batchId: id,
          itemId,
          itemName: targetItem?.name ?? batch.targetItemName,
          unit: targetItem?.issueUnit ?? batch.unit,
          plannedQty: batch.plannedQty,
          actualOutputQty: 0,
          status: 'IN_PROGRESS',
        },
      });
    }

    const nextOutQty = Math.round((outcome.actualOutputQty + addedQty) * 100) / 100;
    await tx.productionBatchOutcome.update({
      where: { id: outcome.id },
      data: {
        actualOutputQty: nextOutQty,
        ...(finish ? { status: 'COMPLETED', completedAt: nowTime } : {}),
      },
    });

    if (addedQty > 0) {
      await tx.productionOutcomeLog.create({
        data: {
          batchId: id,
          itemId,
          itemName: outcome.itemName,
          qty: addedQty,
          loggedAt: nowTime,
        },
      });
    }

    const allOutcomes = await tx.productionBatchOutcome.findMany({ where: { batchId: id } });
    const totalActual = allOutcomes.reduce((s, o) => s + o.actualOutputQty, 0);
    const allFinished = allOutcomes.length > 0 && allOutcomes.every((o) => o.status === 'COMPLETED');
    const ratio = batch.plannedQty > 0 ? (totalActual / batch.plannedQty) * 100 : 100;

    const updated = await tx.productionBatch.update({
      where: { id },
      data: {
        actualOutputQty: totalActual,
        actualYieldPct: Math.round(ratio * 10) / 10,
        varianceQty: Math.round((totalActual - batch.plannedQty) * 10) / 10,
        varianceFlag:
          ratio < 90 ? 'CRITICAL' : ratio < batch.expectedYieldPct ? 'WARNING' : 'OK',
        ...(allFinished ? { status: 'COMPLETED' } : {}),
      },
      include: BATCH_INCLUDE,
    });

    if (allFinished && updated.actualOutputQty > 0) {
      await syncRealCostsFromBatch(tx, updated);
    }

    return { batch: updated };
  });

  if ('error' in result) {
    res.status(404).json({ error: 'Production batch not found' });
    return;
  }

  res.json(mapProductionBatch(result.batch));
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
  const existing = await prisma.productionBatch.findUnique({
    where: { id },
    include: BATCH_INCLUDE,
  });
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
  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const updated = await prisma.$transaction(async (tx) => {
    await tx.productionBatchOutcome.updateMany({
      where: { batchId: id },
      data: { status: 'COMPLETED', completedAt: nowTime },
    });

    if (existing.outcomes.length === 1) {
      await tx.productionBatchOutcome.update({
        where: { id: existing.outcomes[0].id },
        data: { actualOutputQty: actualOutput },
      });
    }

    const completed = await tx.productionBatch.update({
      where: { id },
      data: {
        actualOutputQty: actualOutput,
        actualYieldPct,
        varianceQty,
        varianceFlag,
        status: 'COMPLETED',
      },
      include: BATCH_INCLUDE,
    });

    await syncRealCostsFromBatch(tx, completed);
    return completed;
  });

  res.json(mapProductionBatch(updated));
});

/** Dispatches a completed production batch to self-service counter stock */
productionRouter.post('/batches/:id/dispatch', async (req, res) => {
  const { id } = req.params;

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.productionBatch.findUnique({
      where: { id },
      include: BATCH_INCLUDE,
    });
    if (!existing) return { error: 'NotFound' as const };
    if (existing.status === 'DISPATCHED') {
      return { batch: existing };
    }

    const dispatchedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const updated = await tx.productionBatch.update({
      where: { id },
      data: { status: 'DISPATCHED', dispatchedAt },
      include: BATCH_INCLUDE,
    });

    const outcomesToDispatch =
      existing.outcomes.length > 0
        ? existing.outcomes
        : [
            {
              itemId: existing.targetItemId,
              actualOutputQty: existing.actualOutputQty || existing.plannedQty,
            },
          ];

    const reactivateIds: string[] = [];
    for (const out of outcomesToDispatch) {
      const addQty = out.actualOutputQty || existing.actualOutputQty || existing.plannedQty;
      const target = await tx.masterItem.findUnique({ where: { id: out.itemId } });
      if (!target) continue;
      reactivateIds.push(target.id);
      const nextCounter = Math.round(((target.counterStock ?? 0) + addQty) * 100) / 100;
      await tx.masterItem.update({
        where: { id: target.id },
        data: { counterStock: nextCounter },
      });
      await tx.stockTransaction.create({
        data: {
          itemId: target.id,
          itemName: target.name,
          type: 'PRODUCTION_IN',
          quantityIn: addQty,
          quantityOut: 0,
          balance: nextCounter,
          reference: `Dispatched ${existing.batchCode}`,
        },
      });
    }

    await syncRealCostsFromBatch(tx, updated);

    if (reactivateIds.length > 0) {
      await syncStockActiveFlags(tx, {
        deactivateZeroStock: false,
        reactivatePrepIds: reactivateIds,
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

/** Deletes an in-progress batch and restores issued raw materials */
productionRouter.delete('/batches/:id', async (req, res) => {
  const { id } = req.params;
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.productionBatch.findUnique({
      where: { id },
      include: BATCH_INCLUDE,
    });
    if (!existing) return { error: 'NotFound' as const };
    if (existing.status === 'DISPATCHED') {
      return { error: 'Dispatched' as const };
    }

    for (const mat of existing.issuedMaterials) {
      const master = await tx.masterItem.findUnique({ where: { id: mat.itemId } });
      if (!master) continue;
      const nextStock = Math.round((master.storeStock + mat.grossWeight) * 100) / 100;
      await tx.masterItem.update({
        where: { id: master.id },
        data: { storeStock: nextStock },
      });
      await tx.stockTransaction.create({
        data: {
          itemId: master.id,
          itemName: master.name,
          type: 'ADJUSTMENT',
          quantityIn: mat.grossWeight,
          quantityOut: 0,
          balance: nextStock,
          reference: `Deleted Batch ${existing.batchCode}`,
        },
      });
    }

    await tx.productionBatch.delete({ where: { id } });
    return { deleted: true, id };
  });

  if ('error' in result) {
    res.status(result.error === 'NotFound' ? 404 : 400).json({
      error:
        result.error === 'NotFound'
          ? 'Production batch not found'
          : 'Dispatched batch cannot be deleted',
    });
    return;
  }

  res.json(result);
});
