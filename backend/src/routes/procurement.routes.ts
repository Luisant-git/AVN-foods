import { Router } from 'express';
import { z } from 'zod';
import { mapPurchaseInvoice } from '../lib/mappers.js';
import { prisma } from '../lib/prisma.js';

export const procurementRouter = Router();

const createPurchaseSchema = z.object({
  id: z.string().optional(),
  invoiceNo: z.string().min(1),
  supplierName: z.string().min(1),
  supplierGstin: z.string().default(''),
  date: z.string().min(1),
  paymentMode: z.enum(['CREDIT', 'CASH', 'UPI']),
  paymentStatus: z.enum(['PAID', 'PENDING', 'PARTIAL']).default('PENDING'),
  items: z
    .array(
      z.object({
        itemId: z.string().min(1),
        itemName: z.string().min(1),
        qty: z.number().positive(),
        unit: z.string().min(1),
        rate: z.number().nonnegative(),
        gstPct: z.number().nonnegative().default(0),
        total: z.number().nonnegative(),
      })
    )
    .min(1),
});

procurementRouter.get('/purchases', async (_req, res) => {
  const list = await prisma.purchaseInvoice.findMany({
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(list.map(mapPurchaseInvoice));
});

procurementRouter.post('/purchases', async (req, res) => {
  const parsed = createPurchaseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid purchase invoice', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const subtotal = data.items.reduce((sum, i) => sum + i.qty * i.rate, 0);
  const gstAmount =
    Math.round(data.items.reduce((sum, i) => sum + (i.qty * i.rate * i.gstPct) / 100, 0) * 100) /
    100;
  const grandTotal = Math.round((subtotal + gstAmount) * 100) / 100;
  const id = data.id?.trim() || `PO-${Date.now().toString().slice(-4)}`;

  const invoice = await prisma.$transaction(async (tx) => {
    const created = await tx.purchaseInvoice.create({
      data: {
        id,
        invoiceNo: data.invoiceNo,
        supplierName: data.supplierName,
        supplierGstin: data.supplierGstin,
        date: data.date,
        paymentMode: data.paymentMode,
        paymentStatus: data.paymentStatus,
        subtotal,
        gstAmount,
        grandTotal,
        items: { create: data.items },
      },
      include: { items: true },
    });

    for (const line of data.items) {
      const master = await tx.masterItem.findUnique({ where: { id: line.itemId } });
      if (!master) continue;
      await tx.masterItem.update({
        where: { id: master.id },
        data: {
          storeStock: Math.round((master.storeStock + line.qty) * 100) / 100,
          ...(master.type === 'FINISHED_MENU'
            ? { counterStock: Math.round(((master.counterStock ?? 0) + line.qty) * 100) / 100 }
            : {}),
          unitCost: line.rate,
        },
      });
    }

    return created;
  });

  res.status(201).json(mapPurchaseInvoice(invoice));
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

