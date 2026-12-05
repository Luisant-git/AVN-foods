import { Router } from 'express';
import { z } from 'zod';
import { mapMasterItem, mapRecipeBom } from '../lib/mappers.js';
import { prisma } from '../lib/prisma.js';
import { syncStockActiveFlags } from '../lib/stockAvailability.js';

export const menuRouter = Router();

const addonSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  price: z.number().nonnegative(),
});

const createItemSchema = z.object({
  id: z.string().optional(),
  sku: z.string().optional(),
  name: z.string().trim().min(1),
  description: z.string().optional(),
  portionSummary: z.string().optional(),
  type: z.enum(['RAW_MATERIAL', 'SEMI_FINISHED', 'FINISHED_MENU']),
  category: z.string().trim().min(1),
  prepMode: z.enum(['LIVE_COUNTER', 'CK_DISPATCHED']).optional(),
  counterStall: z.string().optional(),
  isBestseller: z.boolean().optional(),
  isVeg: z.boolean().optional(),
  uom: z.object({
    purchaseUnit: z.string().min(1),
    issueUnit: z.string().min(1),
    sellUnit: z.string().optional(),
    purchaseToIssueFactor: z.number().positive(),
  }),
  storeStock: z.number().nonnegative().default(0),
  reorderLevel: z.number().nonnegative().default(0),
  counterStock: z.number().nonnegative().optional(),
  counterMinThreshold: z.number().nonnegative().optional(),
  unitCost: z.number().nonnegative(),
  sellingPrice: z.number().nonnegative().optional(),
  gstPct: z.number().nonnegative().default(5),
  prepTimeMins: z.number().int().positive().optional(),
  imageUrl: z.string().optional(),
  artworkKey: z.string().optional(),
  spiceOptions: z.array(z.string()).optional(),
  addons: z.array(addonSchema).optional(),
  isActive: z.boolean().optional(),
});

/** Lists active Menu items (FINISHED_MENU) for Customer Tablets & POS */
menuRouter.get('/menu', async (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
  const vegOnly = req.query.vegOnly === 'true';

  const menu = await prisma.masterItem.findMany({
    where: {
      isActive: true,
      type: 'FINISHED_MENU',
      ...(vegOnly ? { isVeg: true } : {}),
      ...(category && category !== 'Popular' && category !== 'Show All' ? { category } : {}),
      ...(category === 'Popular' ? { isBestseller: true } : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    },
    orderBy: [{ isBestseller: 'desc' }, { id: 'asc' }],
  });

  res.json(menu.map(mapMasterItem));
});

/** Lists all Master Items (Finished Menu, Semi-Finished, Raw Materials) */
menuRouter.get('/items', async (req, res) => {
  const type = typeof req.query.type === 'string' ? req.query.type : undefined;
  const activeOnly = req.query.activeOnly === 'true';
  const items = await prisma.masterItem.findMany({
    where: {
      ...(activeOnly ? { isActive: true } : {}),
      ...(type === 'RAW_MATERIAL' || type === 'SEMI_FINISHED' || type === 'FINISHED_MENU'
        ? { type }
        : {}),
    },
    orderBy: { id: 'asc' },
  });

  res.json(items.map(mapMasterItem));
});

/** Creates a new Menu / Master Item (supports base64 image upload from Masters UI) */
menuRouter.post('/items', async (req, res) => {
  const parsed = createItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid item data', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const prefix =
    data.type === 'FINISHED_MENU' ? 'M' : data.type === 'SEMI_FINISHED' ? 'SF' : 'RM';
  const suffix = Date.now().toString().slice(-4);
  const id = data.id?.trim() || `${prefix}-${suffix}`;
  const sku = data.sku?.trim() || `${prefix}-${suffix}`;

  const created = await prisma.masterItem.create({
    data: {
      id,
      sku,
      name: data.name,
      description: data.description,
      portionSummary: data.portionSummary,
      type: data.type,
      category: data.category,
      prepMode: data.prepMode,
      counterStall: data.counterStall,
      isBestseller: data.isBestseller ?? false,
      isVeg: data.isVeg ?? true,
      purchaseUnit: data.uom.purchaseUnit,
      issueUnit: data.uom.issueUnit,
      sellUnit: data.uom.sellUnit ?? data.uom.issueUnit,
      purchaseToIssueFactor: data.uom.purchaseToIssueFactor,
      storeStock: data.storeStock,
      reorderLevel: data.reorderLevel,
      counterStock: data.counterStock ?? (data.type === 'FINISHED_MENU' ? data.storeStock : undefined),
      counterMinThreshold:
        data.counterMinThreshold ?? (data.type === 'FINISHED_MENU' ? 20 : undefined),
      unitCost: data.unitCost,
      sellingPrice: data.sellingPrice,
      gstPct: data.gstPct,
      prepTimeMins: data.prepTimeMins ?? (data.type === 'FINISHED_MENU' ? 4 : undefined),
      imageUrl: data.imageUrl,
      artworkKey:
        data.artworkKey ??
        (data.type === 'FINISHED_MENU'
          ? /pongal/i.test(data.name)
            ? 'pongal'
            : /biryani/i.test(data.name)
              ? 'biryani'
              : /paneer|pulao/i.test(data.name)
                ? 'paneer'
                : /coffee|tea|chai/i.test(data.name)
                  ? 'coffee'
                  : /cooler|lemon|juice|buttermilk/i.test(data.name)
                    ? 'cooler'
                    : /idli|idly|tiffin/i.test(data.name)
                      ? 'idli'
                      : 'thali'
          : undefined),
      spiceOptions: data.spiceOptions,
      addons: data.addons,
      isActive: data.isActive ?? true,
    },
  });

  res.status(201).json(mapMasterItem(created));
});

/** Updates Menu / Master Item price, stock, or details */
menuRouter.patch('/items/:id', async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.masterItem.findUnique({ where: { id } });
  if (!existing) {
    res.status(404).json({ error: 'Item not found' });
    return;
  }

  const body = req.body as Partial<z.infer<typeof createItemSchema>>;
  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.masterItem.update({
      where: { id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.portionSummary !== undefined ? { portionSummary: body.portionSummary } : {}),
        ...(body.category !== undefined ? { category: body.category } : {}),
        ...(body.prepMode !== undefined ? { prepMode: body.prepMode } : {}),
        ...(body.storeStock !== undefined ? { storeStock: body.storeStock } : {}),
        ...(body.counterStock !== undefined ? { counterStock: body.counterStock } : {}),
        ...(body.unitCost !== undefined ? { unitCost: body.unitCost } : {}),
        ...(body.sellingPrice !== undefined ? { sellingPrice: body.sellingPrice } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
        ...(body.isBestseller !== undefined ? { isBestseller: body.isBestseller } : {}),
        ...(body.isVeg !== undefined ? { isVeg: body.isVeg } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      },
    });

    if (
      body.isActive === undefined &&
      (body.counterStock !== undefined || body.storeStock !== undefined)
    ) {
      await syncStockActiveFlags(tx, {
        deactivateZeroStock: true,
        reactivateMenuIds: saved.type === 'FINISHED_MENU' ? [saved.id] : [],
        reactivatePrepIds: saved.type === 'SEMI_FINISHED' ? [saved.id] : [],
      });
      return tx.masterItem.findUniqueOrThrow({ where: { id } });
    }

    return saved;
  });

  res.json(mapMasterItem(updated));
});

/** Permanently removes an item (and clears any BOM ingredient references) */
menuRouter.delete('/items/:id', async (req, res) => {
  const { id } = req.params;
  await prisma.$transaction(async (tx) => {
    await tx.bomIngredient.deleteMany({ where: { itemId: id } });
    await tx.masterItem.deleteMany({ where: { id } });
  });
  res.json({ deleted: true, id });
});

/** Lists Recipe BOMs with ingredients */
menuRouter.get('/boms', async (_req, res) => {
  const boms = await prisma.recipeBom.findMany({
    include: { ingredients: true },
    orderBy: { id: 'asc' },
  });
  res.json(boms.map(mapRecipeBom));
});

const createBomSchema = z.object({
  id: z.string().optional(),
  targetItemId: z.string().min(1),
  targetItemName: z.string().min(1),
  targetType: z.enum(['SEMI_FINISHED', 'FINISHED_MENU']),
  batchYieldQty: z.number().positive(),
  batchYieldUnit: z.string().min(1),
  expectedYieldPct: z.number().positive().default(100),
  ingredients: z
    .array(
      z.object({
        itemId: z.string().min(1),
        itemName: z.string().min(1),
        grossQty: z.number().positive(),
        unit: z.string().min(1),
        trimLossPct: z.number().nonnegative().default(0),
        netQty: z.number().nonnegative(),
        costPerUnit: z.number().nonnegative(),
      })
    )
    .min(1),
});

/** Creates or replaces a Recipe BOM with standardized ingredient ratios */
menuRouter.post('/boms', async (req, res) => {
  const parsed = createBomSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid BOM payload', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const bomId = data.id?.trim() || `BOM-${Date.now().toString().slice(-4)}`;

  const created = await prisma.$transaction(async (tx) => {
    await tx.recipeBom.deleteMany({ where: { targetItemId: data.targetItemId } });
    return tx.recipeBom.create({
      data: {
        id: bomId,
        targetItemId: data.targetItemId,
        targetItemName: data.targetItemName,
        targetType: data.targetType,
        batchYieldQty: data.batchYieldQty,
        batchYieldUnit: data.batchYieldUnit,
        expectedYieldPct: data.expectedYieldPct,
        ingredients: {
          create: data.ingredients,
        },
      },
      include: { ingredients: true },
    });
  });

  res.status(201).json(mapRecipeBom(created));
});

/** Deletes a Recipe BOM */
menuRouter.delete('/boms/:id', async (req, res) => {
  await prisma.recipeBom.deleteMany({ where: { id: req.params.id } });
  res.json({ deleted: true, id: req.params.id });
});

