import { OrderStatus } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { mapPosOrder } from '../lib/mappers.js';
import { prisma } from '../lib/prisma.js';
import { syncStockActiveFlags } from '../lib/stockAvailability.js';

export const ordersRouter = Router();

const orderItemSchema = z.object({
  itemId: z.string().min(1),
  name: z.string().min(1),
  qty: z.number().int().positive(),
  price: z.number().nonnegative(),
  gstPct: z.number().nonnegative().default(5),
  isVeg: z.boolean().default(true),
  customizationNote: z.string().optional(),
});

const createOrderSchema = z.object({
  orderType: z.enum(['TAKEAWAY', 'SWIGGY', 'ZOMATO', 'ZAROZ']),
  paymentMode: z.enum(['UPI', 'CASH', 'CARD']),
  tableNumber: z.number().int().positive().optional(),
  customerName: z.string().trim().optional(),
  customerPhone: z.string().trim().optional(),
  cashierName: z.string().trim().optional(),
  items: z.array(orderItemSchema).min(1),
});

/** Lists orders / KOT queue, filterable by status or customer phone */
ordersRouter.get('/', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const phone = typeof req.query.phone === 'string' ? req.query.phone.replace(/\D/g, '').slice(-10) : undefined;

  const validStatuses: OrderStatus[] = ['PREPARING', 'READY', 'COLLECTED', 'VOIDED'];
  const statusFilter = validStatuses.includes(status as OrderStatus)
    ? (status as OrderStatus)
    : undefined;

  const list = await prisma.posOrder.findMany({
    where: {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(phone ? { customerPhone: phone } : {}),
    },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });

  res.json(list.map(mapPosOrder));
});

/** Lists registered & repeat customers for outlet/production assignment dropdowns */
ordersRouter.get('/customers', async (_req, res) => {
  const list = await prisma.customer.findMany({
    orderBy: { verifiedAt: 'desc' },
    select: { id: true, name: true, phone: true },
  });
  res.json(list);
});

/** Customer Tablet personal order history lookup */
ordersRouter.get('/customer/:phone', async (req, res) => {
  const phone = req.params.phone.replace(/\D/g, '').slice(-10);
  if (phone.length !== 10) {
    res.status(400).json({ error: 'Valid 10-digit mobile number required' });
    return;
  }

  const list = await prisma.posOrder.findMany({
    where: { customerPhone: phone },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });

  res.json(list.map(mapPosOrder));
});

/** Places a Customer Tablet or Counter POS order, creates KOT ticket, and deducts counter stock */
ordersRouter.post('/', async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order payload', details: parsed.error.flatten() });
    return;
  }

  const payload = parsed.data;
  const cleanPhone = payload.customerPhone
    ? payload.customerPhone.replace(/\D/g, '').slice(-10)
    : undefined;

  const subtotal = payload.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const gstTotal =
    Math.round(payload.items.reduce((sum, i) => sum + (i.price * i.qty * i.gstPct) / 100, 0) * 100) /
    100;
  const grandTotal = Math.round((subtotal + gstTotal) * 100) / 100;

  const created = await prisma.$transaction(async (tx) => {
    const seq = await tx.orderSequence.upsert({
      where: { id: 1 },
      update: { lastToken: { increment: 1 } },
      create: { id: 1, lastToken: 101 },
    });

    const tokenNo = `T-${seq.lastToken}`;
    const orderId = `ORD-${Date.now().toString().slice(-4)}-${seq.lastToken}`;

    let customerId: string | undefined;
    if (cleanPhone && cleanPhone.length === 10) {
      const cust = await tx.customer.upsert({
        where: { phone: cleanPhone },
        update: payload.customerName ? { name: payload.customerName } : {},
        create: { phone: cleanPhone, name: payload.customerName ?? 'Guest Customer' },
      });
      customerId = cust.id;
    }

    const order = await tx.posOrder.create({
      data: {
        id: orderId,
        tokenNo,
        tableNumber: payload.tableNumber,
        customerId,
        customerName: payload.customerName,
        customerPhone: cleanPhone,
        orderType: payload.orderType,
        paymentMode: payload.paymentMode,
        status: 'PREPARING',
        cashierName:
          payload.cashierName ??
          (payload.customerName ? `Self-Service (${payload.customerName})` : 'Counter POS'),
        subtotal,
        gstTotal,
        grandTotal,
        items: {
          create: payload.items.map((item) => ({
            itemId: item.itemId,
            name: item.name,
            qty: item.qty,
            price: item.price,
            gstPct: item.gstPct,
            isVeg: item.isVeg,
            customizationNote: item.customizationNote,
          })),
        },
      },
      include: { items: true },
    });

    // Deduct counterStock for menu items AND deduct linked Central Kitchen bases / raw materials via BOM
    for (const line of payload.items) {
      const master = await tx.masterItem.findUnique({ where: { id: line.itemId } });
      if (!master) continue;
      const nextCounter = Math.max(0, (master.counterStock ?? master.storeStock) - line.qty);
      await tx.masterItem.update({
        where: { id: master.id },
        data: { counterStock: nextCounter },
      });

      const bom = await tx.recipeBom.findUnique({
        where: { targetItemId: line.itemId },
        include: { ingredients: true },
      });
      if (bom && bom.batchYieldQty > 0) {
        const ratio = line.qty / bom.batchYieldQty;
        for (const ing of bom.ingredients) {
          const ingItem = await tx.masterItem.findUnique({ where: { id: ing.itemId } });
          if (!ingItem) continue;
          const usedQty = Math.round(ing.grossQty * ratio * 1000) / 1000;
          if (ingItem.type === 'SEMI_FINISHED') {
            const currentOutlet = ingItem.counterStock ?? ingItem.storeStock;
            await tx.masterItem.update({
              where: { id: ingItem.id },
              data: {
                counterStock: Math.max(0, Math.round((currentOutlet - usedQty) * 100) / 100),
              },
            });
          } else {
            await tx.masterItem.update({
              where: { id: ingItem.id },
              data: {
                storeStock: Math.max(0, Math.round((ingItem.storeStock - usedQty) * 100) / 100),
              },
            });
          }
        }
      }
    }

    await syncStockActiveFlags(tx, { deactivateZeroStock: true });

    return order;
  });

  res.status(201).json(mapPosOrder(created));
});

const statusSchema = z.object({
  status: z.enum(['PREPARING', 'READY', 'COLLECTED']),
});

/** KOT / KDS status transition: PREPARING -> READY -> COLLECTED */
ordersRouter.patch('/:id/status', async (req, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }

  const { id } = req.params;
  const existing = await prisma.posOrder.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Order / KOT not found' });
    return;
  }

  const { status } = parsed.data;
  const updated = await prisma.posOrder.update({
    where: { id },
    data: {
      status,
      ...(status === 'READY' ? { readyAt: new Date() } : {}),
      ...(status === 'COLLECTED' ? { collectedAt: new Date() } : {}),
    },
    include: { items: true },
  });

  res.json(mapPosOrder(updated));
});

const voidSchema = z.object({
  managerPin: z.string().min(1),
  reason: z.string().trim().min(1),
});

/** Voids an active KOT ticket with Manager PIN (1234) and restores stock */
ordersRouter.post('/:id/void', async (req, res) => {
  const parsed = voidSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Manager PIN and reason are required' });
    return;
  }

  if (parsed.data.managerPin !== '1234') {
    res.status(403).json({ error: 'Invalid Manager PIN' });
    return;
  }

  const { id } = req.params;
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.posOrder.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!existing) return { error: 'NotFound' as const };
    if (existing.status === 'VOIDED') return { order: existing };

    const updated = await tx.posOrder.update({
      where: { id },
      data: { status: 'VOIDED', voidReason: parsed.data.reason },
      include: { items: true },
    });

    const reactivateMenuIds: string[] = [];
    const reactivatePrepIds: string[] = [];
    for (const line of existing.items) {
      const master = await tx.masterItem.findUnique({ where: { id: line.itemId } });
      if (!master) continue;
      reactivateMenuIds.push(master.id);
      await tx.masterItem.update({
        where: { id: master.id },
        data: {
          counterStock: (master.counterStock ?? 0) + line.qty,
          storeStock: master.storeStock + line.qty,
        },
      });

      const bom = await tx.recipeBom.findUnique({
        where: { targetItemId: line.itemId },
        include: { ingredients: true },
      });
      if (bom && bom.batchYieldQty > 0) {
        const ratio = line.qty / bom.batchYieldQty;
        for (const ing of bom.ingredients) {
          const ingItem = await tx.masterItem.findUnique({ where: { id: ing.itemId } });
          if (!ingItem) continue;
          const restoreQty = Math.round(ing.grossQty * ratio * 1000) / 1000;
          if (ingItem.type === 'SEMI_FINISHED') {
            reactivatePrepIds.push(ingItem.id);
            await tx.masterItem.update({
              where: { id: ingItem.id },
              data: {
                counterStock: Math.round(((ingItem.counterStock ?? ingItem.storeStock) + restoreQty) * 100) / 100,
              },
            });
          } else {
            await tx.masterItem.update({
              where: { id: ingItem.id },
              data: {
                storeStock: Math.round((ingItem.storeStock + restoreQty) * 100) / 100,
              },
            });
          }
        }
      }
    }

    await syncStockActiveFlags(tx, {
      deactivateZeroStock: false,
      reactivateMenuIds,
      reactivatePrepIds,
    });

    return { order: updated };
  });

  if ('error' in result) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  res.json(mapPosOrder(result.order));
});

