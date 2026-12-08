import { Prisma } from '@prisma/client';

/**
 * Computes sellable servings for a FINISHED_MENU item, bounded by both its own counterStock
 * and any linked SEMI_FINISHED Central Kitchen prep bases in its BOM.
 */
function computeMenuAvailableServings(
  menuItem: { counterStock: number | null; storeStock: number },
  allItemsById: Map<string, { type: string; counterStock: number | null; storeStock: number }>,
  bom?: { batchYieldQty: number; ingredients: { itemId: string; grossQty: number }[] }
): number {
  const directStock = Math.max(0, menuItem.counterStock ?? 0);
  if (!bom || bom.batchYieldQty <= 0 || bom.ingredients.length === 0) {
    return directStock;
  }

  let hasLinkedPrepBase = false;
  let prepCap = Number.POSITIVE_INFINITY;
  for (const ing of bom.ingredients) {
    if (ing.grossQty <= 0) continue;
    const ingItem = allItemsById.get(ing.itemId);
    if (!ingItem || ingItem.type !== 'SEMI_FINISHED') continue;
    hasLinkedPrepBase = true;
    const baseAvail = ingItem.counterStock ?? ingItem.storeStock;
    const maxFromBase = Math.floor((baseAvail * bom.batchYieldQty) / ing.grossQty);
    prepCap = Math.min(prepCap, Math.max(0, maxFromBase));
  }

  // Kitchen-prep dishes derive live availability directly from linked Outlet Received Stock
  // instead of being capped by a manual Menu opening stock value.
  return hasLinkedPrepBase ? prepCap : directStock;
}

/**
 * Synchronizes `isActive` automatically when stock reaches 0 (auto-inactivate) or is
 * replenished > 0 via dispatch/restock/void.
 */
export async function syncStockActiveFlags(
  tx: Prisma.TransactionClient,
  options: {
    deactivateZeroStock?: boolean;
    reactivateMenuIds?: string[];
    reactivatePrepIds?: string[];
  }
): Promise<void> {
  const { deactivateZeroStock = true, reactivateMenuIds = [], reactivatePrepIds = [] } = options;

  const allItems = await tx.masterItem.findMany({
    where: { type: { in: ['FINISHED_MENU', 'SEMI_FINISHED'] } },
    select: { id: true, type: true, counterStock: true, storeStock: true, isActive: true },
  });
  const itemsById = new Map(allItems.map((i) => [i.id, i]));

  const menuBoms = await tx.recipeBom.findMany({
    where: { targetType: 'FINISHED_MENU' },
    include: { ingredients: true },
  });
  const bomByMenuId = new Map(menuBoms.map((b) => [b.targetItemId, b]));

  const prepSet = new Set(reactivatePrepIds);
  const menuSet = new Set(reactivateMenuIds);

  // Any Menu dish whose linked Kitchen Prep was replenished is eligible for reactivation
  if (prepSet.size > 0) {
    for (const bom of menuBoms) {
      if (bom.ingredients.some((ing) => prepSet.has(ing.itemId))) {
        menuSet.add(bom.targetItemId);
      }
    }
  }

  for (const item of allItems) {
    if (item.type === 'SEMI_FINISHED') {
      const avail = item.counterStock ?? item.storeStock;
      if (avail <= 0 && deactivateZeroStock && item.isActive) {
        await tx.masterItem.update({ where: { id: item.id }, data: { isActive: false } });
      } else if (avail > 0 && prepSet.has(item.id) && !item.isActive) {
        await tx.masterItem.update({ where: { id: item.id }, data: { isActive: true } });
      }
      continue;
    }

    if (item.type === 'FINISHED_MENU') {
      const cap = computeMenuAvailableServings(item, itemsById, bomByMenuId.get(item.id));
      if (cap <= 0 && deactivateZeroStock && item.isActive) {
        await tx.masterItem.update({ where: { id: item.id }, data: { isActive: false } });
      } else if (cap > 0 && menuSet.has(item.id) && !item.isActive) {
        await tx.masterItem.update({ where: { id: item.id }, data: { isActive: true } });
      }
    }
  }
}

