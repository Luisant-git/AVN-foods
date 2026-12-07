import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

export const mastersRouter = Router();

const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1),
  scope: z.enum(['MENU', 'KITCHEN', 'RAW_MATERIAL', 'PACKAGING']),
  description: z.string().trim().optional(),
  isActive: z.boolean().optional(),
});

const unitSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1),
  shortCode: z.string().trim().optional(),
  baseUnit: z.string().trim().min(1),
  conversionFactor: z.number().positive().default(1),
  scope: z.enum(['ALL', 'MENU', 'KITCHEN', 'STORE']).default('ALL'),
  isActive: z.boolean().optional(),
});

const gstSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1),
  ratePct: z.number().min(0).max(28),
  hsnSacCode: z.string().trim().optional(),
  appliesTo: z.enum(['ALL', 'MENU', 'RAW_MATERIAL', 'PACKAGING']).default('ALL'),
  isActive: z.boolean().optional(),
});

const supplierSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1),
  gstin: z.string().trim().optional().default(''),
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
  contactPerson: z.string().trim().optional(),
  address: z.string().trim().optional(),
  state: z.string().trim().optional(),
  openingBalance: z.number().optional().default(0),
  openingBalanceType: z.enum(['Cr', 'Dr']).optional().default('Cr'),
  accountNo: z.string().trim().optional(),
  ifscCode: z.string().trim().optional(),
  bankBranch: z.string().trim().optional(),
  isActive: z.boolean().optional(),
});

/** Returns all Categories, Units, GST Slabs & Suppliers configured under Store & Masters */
mastersRouter.get('/config', async (_req, res) => {
  const [categories, units, gstSlabs, suppliers] = await Promise.all([
    prisma.masterCategory.findMany({ orderBy: [{ scope: 'asc' }, { name: 'asc' }] }),
    prisma.masterUnit.findMany({ orderBy: [{ scope: 'asc' }, { name: 'asc' }] }),
    prisma.masterGstSlab.findMany({ orderBy: { ratePct: 'asc' } }),
    prisma.masterSupplier.findMany({ orderBy: { name: 'asc' } }),
  ]);

  res.json({ categories, units, gstSlabs, suppliers });
});

mastersRouter.post('/categories', async (req, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid category payload', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const id = d.id?.trim() || `CAT-${Date.now().toString().slice(-5)}`;
  const created = await prisma.masterCategory.create({
    data: {
      id,
      name: d.name,
      scope: d.scope,
      description: d.description,
      isActive: d.isActive ?? true,
    },
  });
  res.status(201).json(created);
});

mastersRouter.patch('/categories/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = categorySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid category update' });
    return;
  }
  const existing = await prisma.masterCategory.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  const updated = await prisma.masterCategory.update({
    where: { id },
    data: parsed.data,
  });
  res.json(updated);
});

mastersRouter.delete('/categories/:id', async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.masterCategory.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  await prisma.masterCategory.delete({ where: { id } });
  res.json({ deleted: true, id });
});

mastersRouter.post('/units', async (req, res) => {
  const parsed = unitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid unit payload', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const id = d.id?.trim() || `UOM-${Date.now().toString().slice(-5)}`;
  const created = await prisma.masterUnit.create({
    data: {
      id,
      name: d.name,
      shortCode: d.shortCode?.trim() || null,
      baseUnit: d.baseUnit,
      conversionFactor: d.conversionFactor,
      scope: d.scope,
      isActive: d.isActive ?? true,
    },
  });
  res.status(201).json(created);
});

mastersRouter.patch('/units/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = unitSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid unit update' });
    return;
  }
  const existing = await prisma.masterUnit.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Unit not found' });
    return;
  }
  const updated = await prisma.masterUnit.update({
    where: { id },
    data: parsed.data,
  });
  res.json(updated);
});

mastersRouter.delete('/units/:id', async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.masterUnit.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Unit not found' });
    return;
  }
  await prisma.masterUnit.delete({ where: { id } });
  res.json({ deleted: true, id });
});

mastersRouter.post('/gst-slabs', async (req, res) => {
  const parsed = gstSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid GST slab payload', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const existingRate = await prisma.masterGstSlab.findUnique({ where: { ratePct: d.ratePct } });
  if (existingRate) {
    res.status(409).json({ error: `GST ${d.ratePct}% slab already exists` });
    return;
  }
  const id = d.id?.trim() || `GST-${Date.now().toString().slice(-5)}`;
  const created = await prisma.masterGstSlab.create({
    data: {
      id,
      label: d.label,
      ratePct: d.ratePct,
      hsnSacCode: d.hsnSacCode,
      appliesTo: d.appliesTo,
      isActive: d.isActive ?? true,
    },
  });
  res.status(201).json(created);
});

mastersRouter.patch('/gst-slabs/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = gstSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid GST update' });
    return;
  }
  const existing = await prisma.masterGstSlab.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'GST slab not found' });
    return;
  }
  const updated = await prisma.masterGstSlab.update({
    where: { id },
    data: parsed.data,
  });
  res.json(updated);
});

mastersRouter.delete('/gst-slabs/:id', async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.masterGstSlab.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'GST slab not found' });
    return;
  }
  await prisma.masterGstSlab.delete({ where: { id } });
  res.json({ deleted: true, id });
});

mastersRouter.get('/suppliers', async (_req, res) => {
  const suppliers = await prisma.masterSupplier.findMany({ orderBy: { name: 'asc' } });
  res.json(suppliers);
});

mastersRouter.post('/suppliers', async (req, res) => {
  const parsed = supplierSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid supplier payload', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const duplicate = await prisma.masterSupplier.findFirst({
    where: { name: { equals: d.name, mode: 'insensitive' } },
  });
  if (duplicate) {
    res.status(409).json({ error: `Supplier "${d.name}" already exists` });
    return;
  }
  const id = d.id?.trim() || `SUP-${Date.now().toString().slice(-5)}`;
  const created = await prisma.masterSupplier.create({
    data: {
      id,
      name: d.name,
      gstin: d.gstin.toUpperCase(),
      phone: d.phone || null,
      email: d.email || null,
      contactPerson: d.contactPerson || null,
      address: d.address || null,
      state: d.state || null,
      openingBalance: d.openingBalance ?? 0,
      openingBalanceType: d.openingBalanceType ?? 'Cr',
      accountNo: d.accountNo || null,
      ifscCode: d.ifscCode || null,
      bankBranch: d.bankBranch || null,
      isActive: d.isActive ?? true,
    },
  });
  res.status(201).json(created);
});

mastersRouter.patch('/suppliers/:id', async (req, res) => {
  const { id } = req.params;
  const parsed = supplierSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid supplier update' });
    return;
  }
  const existing = await prisma.masterSupplier.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Supplier not found' });
    return;
  }
  const d = parsed.data;
  if (d.name && d.name.toLowerCase() !== existing.name.toLowerCase()) {
    const duplicate = await prisma.masterSupplier.findFirst({
      where: { name: { equals: d.name, mode: 'insensitive' }, NOT: { id } },
    });
    if (duplicate) {
      res.status(409).json({ error: `Supplier "${d.name}" already exists` });
      return;
    }
  }
  const updated = await prisma.masterSupplier.update({
    where: { id },
    data: {
      ...d,
      ...(d.gstin !== undefined ? { gstin: d.gstin.toUpperCase() } : {}),
    },
  });
  res.json(updated);
});

mastersRouter.delete('/suppliers/:id', async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.masterSupplier.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Supplier not found' });
    return;
  }
  await prisma.masterSupplier.delete({ where: { id } });
  res.json({ deleted: true, id });
});

