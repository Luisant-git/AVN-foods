import { MasterItem, PosOrderItem, RecipeBom } from '../types/erp';

export interface ExtraStockRule {
  preferredItemId: string;
  keywords: string[];
  qtyPerUnit: number;
}

/** Links built-in Extra Items & Sides directly to Kitchen Prep / Central Store stock items. */
export const EXTRA_STOCK_RULES: Record<string, ExtraStockRule> = {
  'EXT-IDLI': { preferredItemId: 'SF-01', keywords: ['mini idli', 'idli'], qtyPerUnit: 4 },
  'EXT-GHEE': { preferredItemId: 'RM-05', keywords: ['cow ghee', 'ghee'], qtyPerUnit: 0.02 },
  'EXT-GRAVY': { preferredItemId: 'SF-02', keywords: ['sambar', 'kurma', 'gravy'], qtyPerUnit: 0.15 },
  'EXT-CHUTNEY': { preferredItemId: 'SF-03', keywords: ['coconut chutney', 'chutney'], qtyPerUnit: 0.08 },
};

export function findExtraSourceItem(
  extraId: string,
  allItems: MasterItem[]
): MasterItem | undefined {
  const rule = EXTRA_STOCK_RULES[extraId];
  if (!rule) return undefined;
  const byId = allItems.find((i) => i.id === rule.preferredItemId);
  if (byId) return byId;
  return allItems.find(
    (i) =>
      i.type !== 'FINISHED_MENU' &&
      rule.keywords.some((kw) => i.name.toLowerCase().includes(kw))
  );
}

/** Computes available servings for a quick extra from live Kitchen Prep or Central Store stock. */
export function getAvailableExtraStock(extraId: string, allItems: MasterItem[]): number {
  const rule = EXTRA_STOCK_RULES[extraId];
  if (!rule || rule.qtyPerUnit <= 0) return 0;
  const src = findExtraSourceItem(extraId, allItems);
  if (!src || src.isActive === false) return 0;
  const avail =
    src.type === 'SEMI_FINISHED' ? (src.counterStock ?? src.storeStock) : src.storeStock;
  return Math.max(0, Math.floor(avail / rule.qtyPerUnit));
}

/** Returns true if a Menu Master category represents Extras / Sides / Add-ons. */
export function isExtrasCategory(category?: string): boolean {
  return /^\s*(extras?|sides?|add[- ]?ons?)\s*$/i.test(category ?? '');
}

/**
 * Computes sellable outlet servings for a Menu item, constrained by both its own counterStock
 * and any linked Central Kitchen (SEMI_FINISHED) bases defined in its BOM recipe.
 */
export function getAvailableMenuStock(
  menuItem: MasterItem,
  allItems: MasterItem[],
  boms: RecipeBom[]
): number {
  const directStock = Math.max(0, menuItem.counterStock ?? 0);
  const bom = boms.find((b) => b.targetItemId === menuItem.id);
  if (!bom || bom.batchYieldQty <= 0 || bom.ingredients.length === 0) {
    return directStock;
  }

  let hasLinkedPrepBase = false;
  let prepCap = Number.POSITIVE_INFINITY;
  for (const ing of bom.ingredients) {
    if (ing.grossQty <= 0) continue;
    const ingItem = allItems.find((i) => i.id === ing.itemId);
    if (!ingItem || ingItem.type !== 'SEMI_FINISHED') continue;
    hasLinkedPrepBase = true;
    const availableBase = ingItem.counterStock ?? ingItem.storeStock;
    const maxServingsFromBase = Math.floor((availableBase * bom.batchYieldQty) / ing.grossQty);
    prepCap = Math.min(prepCap, Math.max(0, maxServingsFromBase));
  }

  return hasLinkedPrepBase ? prepCap : directStock;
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
    const isMasterMenu = items.some((i) => i.id === line.itemId);
    if (isMasterMenu) {
      menuDeductions.set(line.itemId, (menuDeductions.get(line.itemId) ?? 0) + line.qty);
    } else {
      const rule = EXTRA_STOCK_RULES[line.itemId];
      const src = rule ? findExtraSourceItem(line.itemId, items) : undefined;
      if (rule && src) {
        const usedQty = Math.round(rule.qtyPerUnit * line.qty * 1000) / 1000;
        if (src.type === 'SEMI_FINISHED') {
          baseOutletDeductions.set(src.id, (baseOutletDeductions.get(src.id) ?? 0) + usedQty);
        } else {
          rawStoreDeductions.set(src.id, (rawStoreDeductions.get(src.id) ?? 0) + usedQty);
        }
      }
      continue;
    }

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

