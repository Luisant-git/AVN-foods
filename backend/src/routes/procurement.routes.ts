import { Router } from 'express';
import { z } from 'zod';
import { propagateIngredientCost } from '../lib/bomCostSync.js';
import { mapPurchaseInvoice } from '../lib/mappers.js';
import { prisma } from '../lib/prisma.js';

export const procurementRouter = Router();

const purchaseLineSchema = z.object({
  itemId: z.string().min(1),
  itemName: z.string().min(1),
  batchCode: z.string().optional(),
  qty: z.number().positive(),
  unit: z.string().min(1),
  rate: z.number().nonnegative(),
  wRate: z.number().nonnegative().default(0),
  sRate: z.number().nonnegative().default(0),
  mrp: z.number().nonnegative().default(0),
  discPct: z.number().nonnegative().default(0),
  discAmt: z.number().nonnegative().default(0),
  gstPct: z.number().nonnegative().default(0),
  taxAmt: z.number().nonnegative().default(0),
  total: z.number().nonnegative(),
});

const createPurchaseSchema = z.object({
  id: z.string().optional(),
  entryNo: z.string().optional(),
  invoiceNo: z.string().min(1),
  supplierInvoiceNo: z.string().optional(),
  invoiceDate: z.string().optional(),
  supplierId: z.string().optional(),
  supplierName: z.string().min(1),
  supplierGstin: z.string().default(''),
  date: z.string().min(1),
  paymentMode: z.enum(['CREDIT', 'CASH', 'UPI']),
  paymentStatus: z.enum(['PAID', 'PENDING', 'PARTIAL']).default('PENDING'),
  discountPct: z.number().nonnegative().default(0),
  discount: z.number().nonnegative().default(0),
  transportCharge: z.number().nonnegative().default(0),
  wages: z.number().nonnegative().default(0),
  roundOff: z.number().default(0),
  items: z.array(purchaseLineSchema).min(1),
});

procurementRouter.get('/purchases', async (_req, res) => {
  const list = await prisma.purchaseInvoice.findMany({
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(list.map(mapPurchaseInvoice));
});

procurementRouter.get('/next-entry-no', async (_req, res) => {
  const purchases = await prisma.purchaseInvoice.findMany({
    select: { entryNo: true, invoiceNo: true },
  });
  let maxNum = 0;
  for (const p of purchases) {
    const code = p.entryNo || p.invoiceNo || '';
    const match = code.match(/PUR-(\d+)/i);
    if (match) {
      maxNum = Math.max(maxNum, parseInt(match[1], 10));
    }
  }
  res.json({ entryNo: `PUR-${String(maxNum + 1).padStart(5, '0')}` });
});

procurementRouter.get('/latest-rate/:itemId', async (req, res) => {
  const latest = await prisma.purchaseLineItem.findFirst({
    where: { itemId: req.params.itemId },
    orderBy: { id: 'desc' },
  });
  res.json(latest ?? null);
});

function computePurchaseTotals(data: z.infer<typeof createPurchaseSchema>) {
  const subtotal =
    Math.round(
      data.items.reduce((sum, i) => sum + Math.max(0, i.qty * i.rate - i.discAmt), 0) * 100
    ) / 100;
  const gstAmount =
    Math.round(
      data.items.reduce((sum, i) => {
        const lineSub = Math.max(0, i.qty * i.rate - i.discAmt);
        const lineTax = i.taxAmt > 0 ? i.taxAmt : (lineSub * i.gstPct) / 100;
        return sum + lineTax;
      }, 0) * 100
    ) / 100;
  const grandTotal =
    Math.round(
      (subtotal +
        gstAmount -
        data.discount +
        data.transportCharge +
        data.wages +
        data.roundOff) *
        100
    ) / 100;
  return { subtotal, gstAmount, grandTotal };
}

procurementRouter.post('/purchases', async (req, res) => {
  const parsed = createPurchaseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid purchase invoice', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const { subtotal, gstAmount, grandTotal } = computePurchaseTotals(data);
  const id = data.id?.trim() || `PO-${Date.now().toString().slice(-4)}`;
  const entryNo = data.entryNo?.trim() || data.invoiceNo;

  const invoice = await prisma.$transaction(async (tx) => {
    const created = await tx.purchaseInvoice.create({
      data: {
        id,
        entryNo,
        invoiceNo: data.invoiceNo,
        supplierInvoiceNo: data.supplierInvoiceNo?.trim() || null,
        invoiceDate: data.invoiceDate?.trim() || null,
        supplierId: data.supplierId?.trim() || null,
        supplierName: data.supplierName,
        supplierGstin: data.supplierGstin,
        date: data.date,
        paymentMode: data.paymentMode,
        paymentStatus: data.paymentStatus,
        subtotal,
        discountPct: data.discountPct,
        discount: data.discount,
        transportCharge: data.transportCharge,
        wages: data.wages,
        gstAmount,
        roundOff: data.roundOff,
        grandTotal,
        items: {
          create: data.items.map((item) => {
            const lineSub = Math.max(0, item.qty * item.rate - item.discAmt);
            const taxAmt =
              item.taxAmt > 0
                ? item.taxAmt
                : Math.round(((lineSub * item.gstPct) / 100) * 100) / 100;
            return {
              itemId: item.itemId,
              itemName: item.itemName,
              batchCode: item.batchCode?.trim() || null,
              qty: item.qty,
              unit: item.unit,
              rate: item.rate,
              wRate: item.wRate,
              sRate: item.sRate,
              mrp: item.mrp,
              discPct: item.discPct,
              discAmt: item.discAmt,
              gstPct: item.gstPct,
              taxAmt,
              total: item.total,
            };
          }),
        },
      },
      include: { items: true },
    });

    for (const line of data.items) {
      const master = await tx.masterItem.findUnique({ where: { id: line.itemId } });
      if (!master) continue;
      const nextStoreStock = Math.round((master.storeStock + line.qty) * 100) / 100;
      const updatedMaster = await tx.masterItem.update({
        where: { id: master.id },
        data: {
          storeStock: nextStoreStock,
          ...(master.type === 'FINISHED_MENU'
            ? { counterStock: Math.round(((master.counterStock ?? 0) + line.qty) * 100) / 100 }
            : {}),
          ...(line.rate > 0 ? { unitCost: line.rate } : {}),
          ...(line.wRate > 0 ? { wholesaleRate: line.wRate } : {}),
          ...(line.sRate > 0 ? { sellingPrice: line.sRate } : {}),
          ...(line.mrp > 0 ? { mrp: line.mrp } : {}),
          ...(line.batchCode?.trim() ? { batchCode: line.batchCode.trim() } : {}),
        },
      });

      await tx.stockTransaction.create({
        data: {
          date: new Date(data.date),
          itemId: master.id,
          itemName: master.name,
          type: 'PURCHASE',
          quantityIn: line.qty,
          quantityOut: 0,
          balance: updatedMaster.storeStock,
          reference: created.invoiceNo,
        },
      });
      if (line.rate > 0) {
        await propagateIngredientCost(tx, master.id, line.rate);
      }
    }

    return created;
  });

  res.status(201).json(mapPurchaseInvoice(invoice));
});

procurementRouter.put('/purchases/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = createPurchaseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid purchase update', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const { subtotal, gstAmount, grandTotal } = computePurchaseTotals(data);

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.purchaseInvoice.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!existing) return { error: 'NotFound' as const };

    // 1. Revert old stock
    for (const oldLine of existing.items) {
      const master = await tx.masterItem.findUnique({ where: { id: oldLine.itemId } });
      if (!master) continue;
      const reverted = await tx.masterItem.update({
        where: { id: master.id },
        data: {
          storeStock: Math.max(0, Math.round((master.storeStock - oldLine.qty) * 100) / 100),
          ...(master.type === 'FINISHED_MENU'
            ? {
                counterStock: Math.max(
                  0,
                  Math.round(((master.counterStock ?? 0) - oldLine.qty) * 100) / 100
                ),
              }
            : {}),
        },
      });

      await tx.stockTransaction.create({
        data: {
          date: new Date(),
          itemId: master.id,
          itemName: master.name,
          type: 'PURCHASE_RETURN',
          quantityIn: 0,
          quantityOut: oldLine.qty,
          balance: reverted.storeStock,
          reference: `Reverted ${existing.invoiceNo} for Edit`,
        },
      });
    }

    // 2. Replace line items & update header
    await tx.purchaseLineItem.deleteMany({ where: { purchaseId: id } });

    const updated = await tx.purchaseInvoice.update({
      where: { id },
      data: {
        entryNo: data.entryNo?.trim() || existing.entryNo || existing.invoiceNo,
        invoiceNo: data.invoiceNo || existing.invoiceNo,
        supplierInvoiceNo: data.supplierInvoiceNo?.trim() || null,
        invoiceDate: data.invoiceDate?.trim() || null,
        supplierId: data.supplierId?.trim() || null,
        supplierName: data.supplierName,
        supplierGstin: data.supplierGstin,
        date: data.date,
        paymentMode: data.paymentMode,
        paymentStatus: data.paymentStatus,
        subtotal,
        discountPct: data.discountPct,
        discount: data.discount,
        transportCharge: data.transportCharge,
        wages: data.wages,
        gstAmount,
        roundOff: data.roundOff,
        grandTotal,
        items: {
          create: data.items.map((item) => {
            const lineSub = Math.max(0, item.qty * item.rate - item.discAmt);
            const taxAmt =
              item.taxAmt > 0
                ? item.taxAmt
                : Math.round(((lineSub * item.gstPct) / 100) * 100) / 100;
            return {
              itemId: item.itemId,
              itemName: item.itemName,
              batchCode: item.batchCode?.trim() || null,
              qty: item.qty,
              unit: item.unit,
              rate: item.rate,
              wRate: item.wRate,
              sRate: item.sRate,
              mrp: item.mrp,
              discPct: item.discPct,
              discAmt: item.discAmt,
              gstPct: item.gstPct,
              taxAmt,
              total: item.total,
            };
          }),
        },
      },
      include: { items: true },
    });

    // 3. Apply new stock & rates
    for (const line of data.items) {
      const master = await tx.masterItem.findUnique({ where: { id: line.itemId } });
      if (!master) continue;
      const applied = await tx.masterItem.update({
        where: { id: master.id },
        data: {
          storeStock: Math.round((master.storeStock + line.qty) * 100) / 100,
          ...(master.type === 'FINISHED_MENU'
            ? { counterStock: Math.round(((master.counterStock ?? 0) + line.qty) * 100) / 100 }
            : {}),
          ...(line.rate > 0 ? { unitCost: line.rate } : {}),
          ...(line.wRate > 0 ? { wholesaleRate: line.wRate } : {}),
          ...(line.sRate > 0 ? { sellingPrice: line.sRate } : {}),
          ...(line.mrp > 0 ? { mrp: line.mrp } : {}),
          ...(line.batchCode?.trim() ? { batchCode: line.batchCode.trim() } : {}),
        },
      });

      await tx.stockTransaction.create({
        data: {
          date: new Date(data.date),
          itemId: master.id,
          itemName: master.name,
          type: 'PURCHASE',
          quantityIn: line.qty,
          quantityOut: 0,
          balance: applied.storeStock,
          reference: updated.invoiceNo,
        },
      });
      if (line.rate > 0) {
        await propagateIngredientCost(tx, master.id, line.rate);
      }
    }

    return { invoice: updated };
  });

  if ('error' in result) {
    res.status(404).json({ error: 'Purchase invoice not found' });
    return;
  }

  res.json(mapPurchaseInvoice(result.invoice));
});

procurementRouter.delete('/purchases/:id', async (req, res) => {
  const { id } = req.params;
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.purchaseInvoice.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!existing) return { error: 'NotFound' as const };

    for (const line of existing.items) {
      const master = await tx.masterItem.findUnique({ where: { id: line.itemId } });
      if (!master) continue;
      const reverted = await tx.masterItem.update({
        where: { id: master.id },
        data: {
          storeStock: Math.max(0, Math.round((master.storeStock - line.qty) * 100) / 100),
          ...(master.type === 'FINISHED_MENU'
            ? {
                counterStock: Math.max(
                  0,
                  Math.round(((master.counterStock ?? 0) - line.qty) * 100) / 100
                ),
              }
            : {}),
        },
      });

      await tx.stockTransaction.create({
        data: {
          date: new Date(),
          itemId: master.id,
          itemName: master.name,
          type: 'PURCHASE_RETURN',
          quantityIn: 0,
          quantityOut: line.qty,
          balance: reverted.storeStock,
          reference: `Deleted ${existing.invoiceNo}`,
        },
      });
    }

    await tx.purchaseInvoice.delete({ where: { id } });
    return { deleted: true, id };
  });

  if ('error' in result) {
    res.status(404).json({ error: 'Purchase invoice not found' });
    return;
  }

  res.json(result);
});

procurementRouter.patch('/purchases/:id/pay', async (req, res) => {
  const { id } = req.params;
  const updated = await prisma.purchaseInvoice.update({
    where: { id },
    data: { paymentStatus: 'PAID' },
    include: { items: true },
  });
  res.json(mapPurchaseInvoice(updated));
});
