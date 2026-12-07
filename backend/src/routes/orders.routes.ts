import { OrderStatus, Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { mapPosOrder } from '../lib/mappers.js';
import { prisma } from '../lib/prisma.js';
import { syncStockActiveFlags } from '../lib/stockAvailability.js';

export const ordersRouter = Router();

const EXTRA_STOCK_RULES: Record<
  string,
  { preferredItemId: string; keywords: string[]; qtyPerUnit: number }
> = {
  'EXT-IDLI': { preferredItemId: 'SF-01', keywords: ['mini idli', 'idli'], qtyPerUnit: 4 },
  'EXT-GHEE': { preferredItemId: 'RM-05', keywords: ['cow ghee', 'ghee'], qtyPerUnit: 0.02 },
  'EXT-GRAVY': { preferredItemId: 'SF-02', keywords: ['sambar', 'kurma', 'gravy'], qtyPerUnit: 0.15 },
  'EXT-CHUTNEY': { preferredItemId: 'SF-03', keywords: ['coconut chutney', 'chutney'], qtyPerUnit: 0.08 },
};

async function applyExtraStockDelta(
  tx: Prisma.TransactionClient,
  extraId: string,
  qty: number,
  reference: string,
  isRestore: boolean,
  reactivatePrepIds?: string[]
) {
  const rule = EXTRA_STOCK_RULES[extraId];
  if (!rule) return;

  let src = await tx.masterItem.findUnique({ where: { id: rule.preferredItemId } });
  if (!src) {
    src = await tx.masterItem.findFirst({
      where: {
        type: { not: 'FINISHED_MENU' },
        OR: rule.keywords.map((kw) => ({ name: { contains: kw, mode: 'insensitive' as const } })),
      },
    });
  }
  if (!src) return;

  const deltaQty = Math.round(rule.qtyPerUnit * qty * 1000) / 1000;
  if (deltaQty <= 0) return;

  if (src.type === 'SEMI_FINISHED') {
    const current = src.counterStock ?? src.storeStock;
    const next = isRestore
      ? Math.round((current + deltaQty) * 100) / 100
      : Math.max(0, Math.round((current - deltaQty) * 100) / 100);
    await tx.masterItem.update({
      where: { id: src.id },
      data: { counterStock: next },
    });
    if (isRestore) reactivatePrepIds?.push(src.id);
    await tx.stockTransaction.create({
      data: {
        itemId: src.id,
        itemName: src.name,
        type: isRestore ? 'SALE_RETURN' : 'SALE',
        quantityIn: isRestore ? deltaQty : 0,
        quantityOut: isRestore ? 0 : deltaQty,
        balance: next,
        reference,
      },
    });
  } else {
    const next = isRestore
      ? Math.round((src.storeStock + deltaQty) * 100) / 100
      : Math.max(0, Math.round((src.storeStock - deltaQty) * 100) / 100);
    await tx.masterItem.update({
      where: { id: src.id },
      data: { storeStock: next },
    });
    await tx.stockTransaction.create({
      data: {
        itemId: src.id,
        itemName: src.name,
        type: isRestore ? 'SALE_RETURN' : 'SALE',
        quantityIn: isRestore ? deltaQty : 0,
        quantityOut: isRestore ? 0 : deltaQty,
        balance: next,
        reference,
      },
    });
  }
}

const orderItemSchema = z.object({
  itemId: z.string().min(1),
  name: z.string().min(1),
  unit: z.string().optional(),
  qty: z.number().int().positive(),
  price: z.number().nonnegative(),
  discPct: z.number().nonnegative().default(0),
  discAmt: z.number().nonnegative().default(0),
  gstPct: z.number().nonnegative().default(5),
  taxAmt: z.number().nonnegative().default(0),
  total: z.number().nonnegative().optional(),
  isVeg: z.boolean().default(true),
  customizationNote: z.string().optional(),
});

const createOrderSchema = z.object({
  orderType: z.enum(['TAKEAWAY', 'SWIGGY', 'ZOMATO', 'ZAROZ', 'DINE_IN', 'SELF_SERVICE']),
  rateType: z.string().default('Retail Rate'),
  paymentMode: z.enum(['UPI', 'CASH', 'CARD', 'CREDIT']),
  tableNumber: z.number().int().positive().optional(),
  customerName: z.string().trim().optional(),
  customerPhone: z.string().trim().optional(),
  cashierName: z.string().trim().optional(),
  discountPct: z.number().nonnegative().default(0),
  discount: z.number().nonnegative().default(0),
  roundOff: z.number().default(0),
  items: z.array(orderItemSchema).min(1),
});

/** Lists orders / KOT queue, filterable by status or customer phone */
ordersRouter.get('/', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const phone =
    typeof req.query.phone === 'string'
      ? req.query.phone.replace(/\D/g, '').slice(-10)
      : undefined;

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

/** Returns next token number preview */
ordersRouter.get('/next-invoice-no', async (_req, res) => {
  const seq = await prisma.orderSequence.findUnique({ where: { id: 1 } });
  const next = (seq?.lastToken ?? 100) + 1;
  res.json({ tokenNo: `T-${next}` });
});

/** Lists registered & repeat customers for outlet/production assignment dropdowns */
ordersRouter.get('/customers', async (_req, res) => {
  const list = await prisma.customer.findMany({
    orderBy: { verifiedAt: 'desc' },
    select: { id: true, name: true, phone: true },
  });
  res.json(list);
});

/** Quick-creates or updates a customer from POS */
ordersRouter.post('/customers', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const phoneRaw = typeof req.body?.phone === 'string' ? req.body.phone.replace(/\D/g, '').slice(-10) : '';
  if (!name || phoneRaw.length !== 10) {
    res.status(400).json({ error: 'Customer name and valid 10-digit phone number are required' });
    return;
  }
  const customer = await prisma.customer.upsert({
    where: { phone: phoneRaw },
    update: { name },
    create: { name, phone: phoneRaw },
    select: { id: true, name: true, phone: true },
  });
  res.status(201).json(customer);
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

function computeOrderTotals(payload: z.infer<typeof createOrderSchema>) {
  const subtotal =
    Math.round(
      payload.items.reduce((sum, i) => sum + Math.max(0, i.price * i.qty - i.discAmt), 0) * 100
    ) / 100;
  const gstTotal =
    Math.round(
      payload.items.reduce((sum, i) => {
        const lineSub = Math.max(0, i.price * i.qty - i.discAmt);
        const lineTax = i.taxAmt > 0 ? i.taxAmt : (lineSub * i.gstPct) / 100;
        return sum + lineTax;
      }, 0) * 100
    ) / 100;
  const grandTotal =
    Math.round((subtotal + gstTotal - payload.discount + payload.roundOff) * 100) / 100;
  return { subtotal, gstTotal, grandTotal };
}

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

  const { subtotal, gstTotal, grandTotal } = computeOrderTotals(payload);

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
        rateType: payload.rateType,
        paymentMode: payload.paymentMode,
        status: 'PREPARING',
        cashierName:
          payload.cashierName ??
          (payload.customerName ? `Self-Service (${payload.customerName})` : 'Counter POS'),
        subtotal,
        discountPct: payload.discountPct,
        discount: payload.discount,
        gstTotal,
        roundOff: payload.roundOff,
        grandTotal,
        items: {
          create: payload.items.map((item) => {
            const lineSub = Math.max(0, item.price * item.qty - item.discAmt);
            const taxAmt =
              item.taxAmt > 0
                ? item.taxAmt
                : Math.round(((lineSub * item.gstPct) / 100) * 100) / 100;
            const total = item.total ?? Math.round((lineSub + taxAmt) * 100) / 100;
            return {
              itemId: item.itemId,
              name: item.name,
              unit: item.unit ?? null,
              qty: item.qty,
              price: item.price,
              discPct: item.discPct,
              discAmt: item.discAmt,
              gstPct: item.gstPct,
              taxAmt,
              total,
              isVeg: item.isVeg,
              customizationNote: item.customizationNote,
            };
          }),
        },
      },
      include: { items: true },
    });

    // Deduct counterStock for menu items AND deduct linked Central Kitchen bases / raw materials via BOM (plus built-in Extras)
    for (const line of payload.items) {
      const master = await tx.masterItem.findUnique({ where: { id: line.itemId } });
      if (!master) {
        await applyExtraStockDelta(tx, line.itemId, line.qty, tokenNo, false);
        continue;
      }
      const nextCounter = Math.max(0, (master.counterStock ?? master.storeStock) - line.qty);
      await tx.masterItem.update({
        where: { id: master.id },
        data: { counterStock: nextCounter },
      });

      await tx.stockTransaction.create({
        data: {
          itemId: master.id,
          itemName: master.name,
          type: 'SALE',
          quantityIn: 0,
          quantityOut: line.qty,
          balance: nextCounter,
          reference: tokenNo,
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
          const usedQty = Math.round(ing.grossQty * ratio * 1000) / 1000;
          if (ingItem.type === 'SEMI_FINISHED') {
            const currentOutlet = ingItem.counterStock ?? ingItem.storeStock;
            const nextOutlet = Math.max(0, Math.round((currentOutlet - usedQty) * 100) / 100);
            await tx.masterItem.update({
              where: { id: ingItem.id },
              data: { counterStock: nextOutlet },
            });
          } else {
            const nextStore = Math.max(0, Math.round((ingItem.storeStock - usedQty) * 100) / 100);
            await tx.masterItem.update({
              where: { id: ingItem.id },
              data: { storeStock: nextStore },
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

/** Edits an existing POS invoice (reverts previous stock & applies new stock like Pos-Suite360) */
ordersRouter.patch('/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order update payload', details: parsed.error.flatten() });
    return;
  }

  const payload = parsed.data;
  const { subtotal, gstTotal, grandTotal } = computeOrderTotals(payload);

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.posOrder.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!existing) return { error: 'NotFound' as const };
    if (existing.status === 'VOIDED') return { error: 'Voided' as const };

    // 1. Restore stock for old items
    const reactivateMenuIds: string[] = [];
    const reactivatePrepIds: string[] = [];
    for (const line of existing.items) {
      const master = await tx.masterItem.findUnique({ where: { id: line.itemId } });
      if (!master) {
        await applyExtraStockDelta(tx, line.itemId, line.qty, `Reverted ${existing.tokenNo} for Edit`, true, reactivatePrepIds);
        continue;
      }
      reactivateMenuIds.push(master.id);
      const restored = Math.round(((master.counterStock ?? 0) + line.qty) * 100) / 100;
      await tx.masterItem.update({
        where: { id: master.id },
        data: { counterStock: restored },
      });
      await tx.stockTransaction.create({
        data: {
          itemId: master.id,
          itemName: master.name,
          type: 'SALE_RETURN',
          quantityIn: line.qty,
          quantityOut: 0,
          balance: restored,
          reference: `Reverted ${existing.tokenNo} for Edit`,
        },
      });
    }

    await tx.posOrderItem.deleteMany({ where: { orderId: id } });

    const cleanPhone = payload.customerPhone
      ? payload.customerPhone.replace(/\D/g, '').slice(-10)
      : undefined;

    const updated = await tx.posOrder.update({
      where: { id },
      data: {
        orderType: payload.orderType,
        rateType: payload.rateType,
        paymentMode: payload.paymentMode,
        customerName: payload.customerName,
        customerPhone: cleanPhone,
        subtotal,
        discountPct: payload.discountPct,
        discount: payload.discount,
        gstTotal,
        roundOff: payload.roundOff,
        grandTotal,
        items: {
          create: payload.items.map((item) => {
            const lineSub = Math.max(0, item.price * item.qty - item.discAmt);
            const taxAmt =
              item.taxAmt > 0
                ? item.taxAmt
                : Math.round(((lineSub * item.gstPct) / 100) * 100) / 100;
            const total = item.total ?? Math.round((lineSub + taxAmt) * 100) / 100;
            return {
              itemId: item.itemId,
              name: item.name,
              unit: item.unit ?? null,
              qty: item.qty,
              price: item.price,
              discPct: item.discPct,
              discAmt: item.discAmt,
              gstPct: item.gstPct,
              taxAmt,
              total,
              isVeg: item.isVeg,
              customizationNote: item.customizationNote,
            };
          }),
        },
      },
      include: { items: true },
    });

    for (const line of payload.items) {
      const master = await tx.masterItem.findUnique({ where: { id: line.itemId } });
      if (!master) {
        await applyExtraStockDelta(tx, line.itemId, line.qty, updated.tokenNo, false);
        continue;
      }
      const nextCounter = Math.max(0, (master.counterStock ?? master.storeStock) - line.qty);
      await tx.masterItem.update({
        where: { id: master.id },
        data: { counterStock: nextCounter },
      });
      await tx.stockTransaction.create({
        data: {
          itemId: master.id,
          itemName: master.name,
          type: 'SALE',
          quantityIn: 0,
          quantityOut: line.qty,
          balance: nextCounter,
          reference: updated.tokenNo,
        },
      });
    }

    await syncStockActiveFlags(tx, {
      deactivateZeroStock: true,
      reactivateMenuIds,
      reactivatePrepIds,
    });

    return { order: updated };
  });

  if ('error' in result) {
    res.status(result.error === 'NotFound' ? 404 : 400).json({
      error: result.error === 'NotFound' ? 'Order not found' : 'Voided order cannot be edited',
    });
    return;
  }

  res.json(mapPosOrder(result.order));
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
      if (!master) {
        await applyExtraStockDelta(tx, line.itemId, line.qty, `Voided ${existing.tokenNo}`, true, reactivatePrepIds);
        continue;
      }
      reactivateMenuIds.push(master.id);
      const nextCounter = (master.counterStock ?? 0) + line.qty;
      await tx.masterItem.update({
        where: { id: master.id },
        data: {
          counterStock: nextCounter,
          storeStock: master.storeStock + line.qty,
        },
      });

      await tx.stockTransaction.create({
        data: {
          itemId: master.id,
          itemName: master.name,
          type: 'SALE_RETURN',
          quantityIn: line.qty,
          quantityOut: 0,
          balance: nextCounter,
          reference: `Voided ${existing.tokenNo}`,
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
                counterStock:
                  Math.round(((ingItem.counterStock ?? ingItem.storeStock) + restoreQty) * 100) / 100,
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
