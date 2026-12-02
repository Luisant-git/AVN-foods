import {
  BatchMaterialIssue,
  BomIngredient,
  MasterItem,
  PosOrder,
  PosOrderItem,
  ProductionBatch,
  PurchaseInvoice,
  PurchaseLineItem,
  RecipeBom,
} from '@prisma/client';

export function mapMasterItem(item: MasterItem) {
  return {
    id: item.id,
    sku: item.sku,
    name: item.name,
    description: item.description ?? undefined,
    portionSummary: item.portionSummary ?? undefined,
    type: item.type,
    category: item.category,
    prepMode: (item.prepMode as 'LIVE_COUNTER' | 'CK_DISPATCHED' | null) ?? undefined,
    counterStall: item.counterStall ?? undefined,
    isBestseller: item.isBestseller,
    isVeg: item.isVeg,
    isActive: item.isActive,
    uom: {
      purchaseUnit: item.purchaseUnit,
      issueUnit: item.issueUnit,
      sellUnit: item.sellUnit ?? undefined,
      purchaseToIssueFactor: item.purchaseToIssueFactor,
    },
    storeStock: item.storeStock,
    reorderLevel: item.reorderLevel,
    counterStock: item.counterStock ?? undefined,
    counterMinThreshold: item.counterMinThreshold ?? undefined,
    unitCost: item.unitCost,
    sellingPrice: item.sellingPrice ?? undefined,
    gstPct: item.gstPct,
    prepTimeMins: item.prepTimeMins ?? undefined,
    imageUrl: item.imageUrl ?? undefined,
    artworkKey: item.artworkKey ?? undefined,
    spiceOptions: (item.spiceOptions as string[] | null) ?? undefined,
    addons: (item.addons as Array<{ id: string; name: string; price: number }> | null) ?? undefined,
  };
}

export function mapRecipeBom(bom: RecipeBom & { ingredients: BomIngredient[] }) {
  return {
    id: bom.id,
    targetItemId: bom.targetItemId,
    targetItemName: bom.targetItemName,
    targetType: bom.targetType as 'SEMI_FINISHED' | 'FINISHED_MENU',
    batchYieldQty: bom.batchYieldQty,
    batchYieldUnit: bom.batchYieldUnit,
    expectedYieldPct: bom.expectedYieldPct,
    ingredients: bom.ingredients.map((ing) => ({
      itemId: ing.itemId,
      itemName: ing.itemName,
      grossQty: ing.grossQty,
      unit: ing.unit,
      trimLossPct: ing.trimLossPct,
      netQty: ing.netQty,
      costPerUnit: ing.costPerUnit,
    })),
  };
}

export function mapPosOrder(order: PosOrder & { items: PosOrderItem[] }) {
  const diffMs = Math.max(0, Date.now() - order.createdAt.getTime());
  const elapsedMins = Math.floor(diffMs / 60000);

  return {
    id: order.id,
    tokenNo: order.tokenNo,
    tableNumber: order.tableNumber ?? undefined,
    customerName: order.customerName ?? undefined,
    customerPhone: order.customerPhone ?? undefined,
    createdAt: order.createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    elapsedMins,
    orderType: order.orderType,
    paymentMode: order.paymentMode,
    status: order.status,
    cashierName: order.cashierName,
    items: order.items.map((line) => ({
      itemId: line.itemId,
      name: line.name,
      qty: line.qty,
      price: line.price,
      gstPct: line.gstPct,
      isVeg: line.isVeg,
      customizationNote: line.customizationNote ?? undefined,
    })),
    subtotal: order.subtotal,
    gstTotal: order.gstTotal,
    grandTotal: order.grandTotal,
    voidReason: order.voidReason ?? undefined,
  };
}

export function mapProductionBatch(
  batch: ProductionBatch & { issuedMaterials: BatchMaterialIssue[] }
) {
  return {
    id: batch.id,
    batchCode: batch.batchCode,
    targetItemId: batch.targetItemId,
    targetItemName: batch.targetItemName,
    plannedQty: batch.plannedQty,
    actualOutputQty: batch.actualOutputQty,
    unit: batch.unit,
    expectedYieldPct: batch.expectedYieldPct,
    actualYieldPct: batch.actualYieldPct,
    varianceQty: batch.varianceQty,
    varianceFlag: batch.varianceFlag,
    status: batch.status,
    supervisor: batch.supervisor,
    startedAt: batch.startedAt,
    dispatchedAt: batch.dispatchedAt ?? undefined,
    counterName: batch.counterName ?? undefined,
    issuedMaterials: batch.issuedMaterials.map((m) => ({
      itemId: m.itemId,
      itemName: m.itemName,
      unit: m.unit,
      grossWeight: m.grossWeight,
      trimWastage: m.trimWastage,
      netConsumed: m.netConsumed,
      cost: m.cost,
    })),
  };
}

export function mapPurchaseInvoice(
  purchase: PurchaseInvoice & { items: PurchaseLineItem[] }
) {
  return {
    id: purchase.id,
    invoiceNo: purchase.invoiceNo,
    supplierName: purchase.supplierName,
    supplierGstin: purchase.supplierGstin,
    date: purchase.date,
    paymentMode: purchase.paymentMode,
    paymentStatus: purchase.paymentStatus,
    subtotal: purchase.subtotal,
    gstAmount: purchase.gstAmount,
    grandTotal: purchase.grandTotal,
    items: purchase.items.map((i) => ({
      itemId: i.itemId,
      itemName: i.itemName,
      qty: i.qty,
      unit: i.unit,
      rate: i.rate,
      gstPct: i.gstPct,
      total: i.total,
    })),
  };
}

