import { Router } from 'express';
import { z } from 'zod';
import { propagateIngredientCost } from '../lib/bomCostSync.js';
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
  batchCode: z.string().optional(),
  hsnCode: z.string().optional(),
  defaultSupplierId: z.string().optional(),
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
  minStock: z.number().nonnegative().default(0),
  reorderLevel: z.number().nonnegative().default(0),
  counterStock: z.number().nonnegative().optional(),
  counterMinThreshold: z.number().nonnegative().optional(),
  unitCost: z.number().nonnegative(),
  wholesaleRate: z.number().nonnegative().default(0),
  sellingPrice: z.number().nonnegative().optional(),
  mrp: z.number().nonnegative().default(0),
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
      ...(category && category !== 'Popular' && category !== 'Show All' && category !== 'ALL'
        ? { category }
        : {}),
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

/** Generates next auto SKU code like RM-001, SF-001, PRD-001 */
menuRouter.get('/items/next-code', async (req, res) => {
  const type = typeof req.query.type === 'string' ? req.query.type : 'FINISHED_MENU';
  const prefix = type === 'RAW_MATERIAL' ? 'RM-' : type === 'SEMI_FINISHED' ? 'SF-' : 'PRD-';
  const rows = await prisma.masterItem.findMany({
    where: { sku: { startsWith: prefix } },
    select: { sku: true },
  });
  let maxNum = 0;
  for (const r of rows) {
    const m = r.sku.match(new RegExp(`^${prefix}(\\d+)$`, 'i'));
    if (m) {
      maxNum = Math.max(maxNum, parseInt(m[1], 10));
    }
  }
  res.json({ code: `${prefix}${String(maxNum + 1).padStart(3, '0')}` });
});

/** Generates next auto default Batch Number for Kitchen Prep Master (e.g. BATCH-KP-001) */
menuRouter.get('/items/next-batch-code', async (req, res) => {
  const type = typeof req.query.type === 'string' ? req.query.type : 'SEMI_FINISHED';
  const prefix = type === 'RAW_MATERIAL' ? 'BATCH-RM-' : type === 'FINISHED_MENU' ? 'BATCH-MN-' : 'BATCH-KP-';
  const rows = await prisma.masterItem.findMany({
    where: { batchCode: { startsWith: prefix } },
    select: { batchCode: true },
  });
  let maxNum = 0;
  for (const r of rows) {
    const m = r.batchCode?.match(new RegExp(`^${prefix}(\\d+)$`, 'i'));
    if (m) {
      maxNum = Math.max(maxNum, parseInt(m[1], 10));
    }
  }
  res.json({ batchCode: `${prefix}${String(maxNum + 1).padStart(3, '0')}` });
});

/** Lists Stock Ledger Transactions */
menuRouter.get('/stock-transactions', async (req, res) => {
  const itemId = typeof req.query.itemId === 'string' ? req.query.itemId : undefined;
  const type = typeof req.query.type === 'string' ? req.query.type : undefined;
  const txs = await prisma.stockTransaction.findMany({
    where: {
      ...(itemId ? { itemId } : {}),
      ...(type ? { type: type as any } : {}),
    },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    take: 250,
  });
  res.json(txs);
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

  const created = await prisma.$transaction(async (tx) => {
    const item = await tx.masterItem.create({
      data: {
        id,
        sku,
        name: data.name,
        description: data.description,
        portionSummary: data.portionSummary,
        type: data.type,
        category: data.category,
        batchCode: data.batchCode?.trim() || null,
        hsnCode: data.hsnCode?.trim() || null,
        defaultSupplierId: data.defaultSupplierId?.trim() || null,
        prepMode: data.prepMode,
        counterStall: data.counterStall,
        isBestseller: data.isBestseller ?? false,
        isVeg: data.isVeg ?? true,
        purchaseUnit: data.uom.purchaseUnit,
        issueUnit: data.uom.issueUnit,
        sellUnit: data.uom.sellUnit ?? data.uom.issueUnit,
        purchaseToIssueFactor: data.uom.purchaseToIssueFactor,
        storeStock: data.storeStock,
        minStock: data.minStock,
        reorderLevel: data.reorderLevel,
        counterStock: data.counterStock ?? (data.type === 'FINISHED_MENU' ? data.storeStock : undefined),
        counterMinThreshold:
          data.counterMinThreshold ?? (data.type === 'FINISHED_MENU' ? 20 : undefined),
        unitCost: data.unitCost,
        wholesaleRate: data.wholesaleRate,
        sellingPrice: data.sellingPrice,
        mrp: data.mrp,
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

    if (data.storeStock > 0) {
      await tx.stockTransaction.create({
        data: {
          itemId: item.id,
          itemName: item.name,
          type: 'OPENING',
          quantityIn: data.storeStock,
          quantityOut: 0,
          balance: data.storeStock,
          reference: `Opening Stock (${sku})`,
        },
      });
    }

    return item;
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
  const trimmedSku = body.sku !== undefined ? body.sku.trim() : undefined;
  if (trimmedSku !== undefined) {
    if (!trimmedSku) {
      res.status(400).json({ error: 'SKU / Item Code cannot be empty' });
      return;
    }
    const duplicate = await prisma.masterItem.findFirst({
      where: { sku: trimmedSku, id: { not: id } },
      select: { id: true, name: true },
    });
    if (duplicate) {
      res.status(400).json({ error: `Code "${trimmedSku}" is already assigned to ${duplicate.name}.` });
      return;
    }
  }

  const trimmedName = body.name !== undefined ? body.name.trim() : undefined;
  if (trimmedName !== undefined && !trimmedName) {
    res.status(400).json({ error: 'Item name cannot be empty' });
    return;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.masterItem.update({
      where: { id },
      data: {
        ...(trimmedSku !== undefined ? { sku: trimmedSku } : {}),
        ...(trimmedName !== undefined ? { name: trimmedName } : {}),
        ...(body.description !== undefined ? { description: body.description.trim() || null } : {}),
        ...(body.portionSummary !== undefined
          ? { portionSummary: body.portionSummary.trim() || null }
          : {}),
        ...(body.category !== undefined ? { category: body.category } : {}),
        ...(body.batchCode !== undefined ? { batchCode: body.batchCode.trim() || null } : {}),
        ...(body.hsnCode !== undefined ? { hsnCode: body.hsnCode.trim() || null } : {}),
        ...(body.defaultSupplierId !== undefined
          ? { defaultSupplierId: body.defaultSupplierId.trim() || null }
          : {}),
        ...(body.prepMode !== undefined ? { prepMode: body.prepMode } : {}),
        ...(body.uom !== undefined
          ? {
              purchaseUnit: body.uom.purchaseUnit,
              issueUnit: body.uom.issueUnit,
              sellUnit: body.uom.sellUnit ?? body.uom.issueUnit,
              purchaseToIssueFactor: body.uom.purchaseToIssueFactor,
            }
          : {}),
        ...(body.storeStock !== undefined ? { storeStock: body.storeStock } : {}),
        ...(body.minStock !== undefined ? { minStock: body.minStock } : {}),
        ...(body.reorderLevel !== undefined ? { reorderLevel: body.reorderLevel } : {}),
        ...(body.counterStock !== undefined ? { counterStock: body.counterStock } : {}),
        ...(body.unitCost !== undefined ? { unitCost: body.unitCost } : {}),
        ...(body.wholesaleRate !== undefined ? { wholesaleRate: body.wholesaleRate } : {}),
        ...(body.sellingPrice !== undefined ? { sellingPrice: body.sellingPrice } : {}),
        ...(body.mrp !== undefined ? { mrp: body.mrp } : {}),
        ...(body.gstPct !== undefined ? { gstPct: body.gstPct } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl || null } : {}),
        ...(body.isBestseller !== undefined ? { isBestseller: body.isBestseller } : {}),
        ...(body.isVeg !== undefined ? { isVeg: body.isVeg } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      },
    });

    // Keep linked RecipeBom and BomIngredient labels/units synced when item name or unit changes
    if (trimmedName !== undefined || body.uom !== undefined) {
      const targetBom = await tx.recipeBom.findUnique({ where: { targetItemId: id } });
      if (targetBom) {
        const shouldSyncBatchYieldQty =
          saved.type === 'SEMI_FINISHED' &&
          body.uom?.purchaseToIssueFactor !== undefined &&
          body.uom.purchaseToIssueFactor > 0 &&
          targetBom.batchYieldQty === existing.purchaseToIssueFactor;
        await tx.recipeBom.update({
          where: { id: targetBom.id },
          data: {
            ...(trimmedName !== undefined ? { targetItemName: saved.name } : {}),
            ...(body.uom !== undefined ? { batchYieldUnit: saved.issueUnit } : {}),
            ...(shouldSyncBatchYieldQty
              ? { batchYieldQty: saved.purchaseToIssueFactor }
              : {}),
          },
        });
      }

      if (trimmedName !== undefined || body.uom !== undefined) {
        await tx.bomIngredient.updateMany({
          where: { itemId: id },
          data: {
            ...(trimmedName !== undefined ? { itemName: saved.name } : {}),
            ...(body.uom !== undefined ? { unit: saved.issueUnit } : {}),
          },
        });
      }
    }

    if (body.storeStock !== undefined && body.storeStock !== existing.storeStock) {
      const diff = Math.round((body.storeStock - existing.storeStock) * 100) / 100;
      await tx.stockTransaction.create({
        data: {
          itemId: saved.id,
          itemName: saved.name,
          type: 'ADJUSTMENT',
          quantityIn: diff > 0 ? diff : 0,
          quantityOut: diff < 0 ? Math.abs(diff) : 0,
          balance: saved.storeStock,
          reference: 'Manual Stock Adjustment',
        },
      });
    }

    if (body.unitCost !== undefined && body.unitCost !== existing.unitCost) {
      await propagateIngredientCost(tx, saved.id, body.unitCost);
    }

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

