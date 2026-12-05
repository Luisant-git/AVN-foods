import { MasterItem, PosOrderItem, RecipeBom } from '../types/erp';

/**
 * Computes sellable outlet servings for a Menu item, constrained by both its own counterStock
 * and any linked Central Kitchen (SEMI_FINISHED) bases defined in its BOM recipe.
 */
export function getAvailableMenuStock(
  menuItem: MasterItem,
  allItems: MasterItem[],
  boms: RecipeBom[]
): number {
  const directStock = menuItem.counterStock ?? 0;
  if (directStock <= 0) return 0;

  const bom = boms.find((b) => b.targetItemId === menuItem.id);
  if (!bom || bom.batchYieldQty <= 0 || bom.ingredients.length === 0) {
    return directStock;
  }

  let cap = directStock;
  for (const ing of bom.ingredients) {
    if (ing.grossQty <= 0) continue;
    const ingItem = allItems.find((i) => i.id === ing.itemId);
    if (!ingItem || ingItem.type !== 'SEMI_FINISHED') continue;
    const availableBase = ingItem.counterStock ?? ingItem.storeStock;
    const maxServingsFromBase = Math.floor((availableBase * bom.batchYieldQty) / ing.grossQty);
    cap = Math.min(cap, Math.max(0, maxServingsFromBase));
  }

  return cap;
}

/**
 * Computes updated MasterItem stock levels after placing an order, deducting both
 * Menu counter stock and BOM-linked Central Kitchen bases / Raw Materials.
 */
export function applyOrderStockDeductions(
  items: MasterItem[],
  boms: RecipeBom[],
  orderLines: PosOrderItem[]
): MasterItem[] {
  const menuDeductions = new Map<string, number>();
  const baseOutletDeductions = new Map<string, number>();
  const rawStoreDeductions = new Map<string, number>();

  for (const line of orderLines) {
    menuDeductions.set(line.itemId, (menuDeductions.get(line.itemId) ?? 0) + line.qty);
    const bom = boms.find((b) => b.targetItemId === line.itemId);
    if (!bom || bom.batchYieldQty <= 0) continue;
    const ratio = line.qty / bom.batchYieldQty;
    for (const ing of bom.ingredients) {
      const ingItem = items.find((i) => i.id === ing.itemId);
      if (!ingItem) continue;
      const usedQty = Math.round(ing.grossQty * ratio * 1000) / 1000;
      if (ingItem.type === 'SEMI_FINISHED') {
        baseOutletDeductions.set(ing.itemId, (baseOutletDeductions.get(ing.itemId) ?? 0) + usedQty);
      } else {
        rawStoreDeductions.set(ing.itemId, (rawStoreDeductions.get(ing.itemId) ?? 0) + usedQty);
      }
    }
  }

  const updated = items.map((item) => {
    const soldQty = menuDeductions.get(item.id) ?? 0;
    const baseUsed = baseOutletDeductions.get(item.id) ?? 0;
    const rawUsed = rawStoreDeductions.get(item.id) ?? 0;
    if (!soldQty && !baseUsed && !rawUsed) return item;

    const nextCounter =
      item.type === 'FINISHED_MENU'
        ? Math.max(0, (item.counterStock ?? item.storeStock) - soldQty)
        : item.type === 'SEMI_FINISHED'
          ? Math.max(
              0,
              Math.round(((item.counterStock ?? item.storeStock) - baseUsed) * 100) / 100
            )
          : item.counterStock;

    const nextStore = rawUsed
      ? Math.max(0, Math.round((item.storeStock - rawUsed) * 100) / 100)
      : item.storeStock;

    const nextIsActive =
      item.type === 'SEMI_FINISHED' && (nextCounter ?? nextStore) <= 0 ? false : item.isActive;

    return {
      ...item,
      counterStock: nextCounter,
      storeStock: nextStore,
      isActive: nextIsActive,
    };
  });

  // Automatically set FINISHED_MENU items to Inactive if their own stock or BOM Kitchen Prep stock hits 0
  return updated.map((item) => {
    if (item.type !== 'FINISHED_MENU' || item.isActive === false) return item;
    return getAvailableMenuStock(item, updated, boms) <= 0
      ? { ...item, isActive: false }
      : item;
  });
}

