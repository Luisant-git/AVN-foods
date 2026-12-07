import { Router } from 'express';
import {
  mapMasterItem,
  mapPosOrder,
  mapProductionBatch,
  mapPurchaseInvoice,
  mapRecipeBom,
} from '../lib/mappers.js';
import { prisma } from '../lib/prisma.js';

export const bootstrapRouter = Router();

/** Hydrates all live POS, KDS, Menu/BOM, Kitchen Production, and Procurement data */
bootstrapRouter.get('/', async (_req, res) => {
  const [items, boms, orders, batches, purchases, seq] = await Promise.all([
    prisma.masterItem.findMany({ where: { isActive: true }, orderBy: { id: 'asc' } }),
    prisma.recipeBom.findMany({ include: { ingredients: true }, orderBy: { id: 'asc' } }),
    prisma.posOrder.findMany({ include: { items: true }, orderBy: { createdAt: 'desc' } }),
    prisma.productionBatch.findMany({
      include: {
        issuedMaterials: true,
        outcomes: true,
        outcomeLogs: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.purchaseInvoice.findMany({ include: { items: true }, orderBy: { createdAt: 'desc' } }),
    prisma.orderSequence.findUnique({ where: { id: 1 } }),
  ]);

  res.json({
    items: items.map(mapMasterItem),
    boms: boms.map(mapRecipeBom),
    orders: orders.map(mapPosOrder),
    batches: batches.map(mapProductionBatch),
    purchases: purchases.map(mapPurchaseInvoice),
    lastToken: seq?.lastToken ?? 100,
  });
});

