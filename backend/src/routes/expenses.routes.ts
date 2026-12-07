import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

export const expensesRouter = Router();

const createExpenseSchema = z.object({
  id: z.string().optional(),
  voucherNo: z.string().optional(),
  date: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(1),
  amount: z.number().positive(),
  paymentMode: z.enum(['CASH', 'UPI', 'BANK']).default('CASH'),
  paidBy: z.string().min(1),
  hasReceiptImage: z.boolean().default(false),
  approvalStatus: z.enum(['APPROVED', 'PENDING']).default('PENDING'),
});

/** Lists all operational expense vouchers & GRN transport/wages charges */
expensesRouter.get('/', async (_req, res) => {
  const rows = await prisma.expenseVoucher.findMany({
    orderBy: [{ createdAt: 'desc' }],
  });
  res.json(rows);
});

/** Creates a new expense voucher (operational bill or GRN transport/wages) */
expensesRouter.post('/', async (req, res) => {
  const parsed = createExpenseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid expense payload', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const suffix = Date.now().toString().slice(-4);
  const id = data.id?.trim() || `EXP-${suffix}`;
  const voucherNo = data.voucherNo?.trim() || `VCH-${suffix}`;

  const created = await prisma.expenseVoucher.create({
    data: {
      id,
      voucherNo,
      date: data.date,
      category: data.category,
      description: data.description,
      amount: data.amount,
      paymentMode: data.paymentMode,
      paidBy: data.paidBy,
      hasReceiptImage: data.hasReceiptImage,
      approvalStatus: data.approvalStatus,
    },
  });

  res.status(201).json(created);
});

/** Marks an expense voucher as APPROVED */
expensesRouter.patch('/:id/approve', async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.expenseVoucher.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Expense voucher not found' });
    return;
  }

  const updated = await prisma.expenseVoucher.update({
    where: { id },
    data: { approvalStatus: 'APPROVED' },
  });

  res.json(updated);
});

const updateExpenseSchema = z.object({
  date: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  amount: z.number().positive().optional(),
  paymentMode: z.enum(['CASH', 'UPI', 'BANK']).optional(),
  paidBy: z.string().min(1).optional(),
  hasReceiptImage: z.boolean().optional(),
  approvalStatus: z.enum(['APPROVED', 'PENDING']).optional(),
});

/** Updates an existing expense voucher (POS ExpenseEntry edit parity) */
expensesRouter.put('/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = updateExpenseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid expense update payload', details: parsed.error.flatten() });
    return;
  }
  const existing = await prisma.expenseVoucher.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Expense voucher not found' });
    return;
  }
  const d = parsed.data;
  const updated = await prisma.expenseVoucher.update({
    where: { id },
    data: {
      ...(d.date !== undefined ? { date: d.date } : {}),
      ...(d.category !== undefined ? { category: d.category } : {}),
      ...(d.description !== undefined ? { description: d.description } : {}),
      ...(d.amount !== undefined ? { amount: d.amount } : {}),
      ...(d.paymentMode !== undefined ? { paymentMode: d.paymentMode } : {}),
      ...(d.paidBy !== undefined ? { paidBy: d.paidBy } : {}),
      ...(d.hasReceiptImage !== undefined ? { hasReceiptImage: d.hasReceiptImage } : {}),
      ...(d.approvalStatus !== undefined ? { approvalStatus: d.approvalStatus } : {}),
    },
  });
  res.json(updated);
});

/** Deletes an expense voucher */
expensesRouter.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.expenseVoucher.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Expense voucher not found' });
    return;
  }
  await prisma.expenseVoucher.delete({ where: { id } });
  res.json({ deleted: true, id });
});

