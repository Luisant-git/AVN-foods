import { Prisma } from '@prisma/client';

/**
 * Updates BomIngredient costPerUnit for an ingredient and recursively recalculates
 * parent Kitchen Prep & Menu Dish making costs so downstream BOMs never stay stale at ₹0.00.
 */
export async function propagateIngredientCost(
  tx: Prisma.TransactionClient,
  ingredientId: string,
  newUnitCost: number,
  visited = new Set<string>()
): Promise<void> {
  if (visited.has(ingredientId)) return;
  visited.add(ingredientId);

  const cleanCost = Math.round(newUnitCost * 100) / 100;
  await tx.bomIngredient.updateMany({
    where: { itemId: ingredientId },
    data: { costPerUnit: cleanCost },
  });

  const parentBoms = await tx.recipeBom.findMany({
    where: { ingredients: { some: { itemId: ingredientId } } },
    include: { ingredients: true },
  });

  for (const bom of parentBoms) {
    const yieldDiv = bom.batchYieldQty > 0 ? bom.batchYieldQty : 1;
    const totalBatchCost = bom.ingredients.reduce(
      (s, ing) => s + ing.grossQty * ing.costPerUnit,
      0
    );
    const nextTargetCost = Math.round((totalBatchCost / yieldDiv) * 100) / 100;
    await tx.masterItem.update({
      where: { id: bom.targetItemId },
      data: { unitCost: nextTargetCost },
    });
    await propagateIngredientCost(tx, bom.targetItemId, nextTargetCost, visited);
  }
}

