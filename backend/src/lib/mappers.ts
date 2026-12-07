import {
  BatchMaterialIssue,
  BomIngredient,
  MasterItem,
  PosOrder,
  PosOrderItem,
  ProductionBatch,
  ProductionBatchOutcome,
  ProductionOutcomeLog,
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
    batchCode: item.batchCode ?? undefined,
    hsnCode: item.hsnCode ?? undefined,
    defaultSupplierId: item.defaultSupplierId ?? undefined,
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
    minStock: item.minStock,
    reorderLevel: item.reorderLevel,
    counterStock: item.counterStock ?? undefined,
    counterMinThreshold: item.counterMinThreshold ?? undefined,
    unitCost: item.unitCost,
    wholesaleRate: item.wholesaleRate,
    sellingPrice: item.sellingPrice ?? undefined,
    mrp: item.mrp,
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
    rateType: order.rateType,
    paymentMode: order.paymentMode,
    status: order.status,
    cashierName: order.cashierName,
    items: order.items.map((line) => ({
      itemId: line.itemId,
      name: line.name,
      unit: line.unit ?? undefined,
      qty: line.qty,
      price: line.price,
      discPct: line.discPct,
      discAmt: line.discAmt,
      gstPct: line.gstPct,
      taxAmt: line.taxAmt,
      total: line.total || line.price * line.qty,
      isVeg: line.isVeg,
      customizationNote: line.customizationNote ?? undefined,
    })),
    subtotal: order.subtotal,
    discountPct: order.discountPct,
    discount: order.discount,
    gstTotal: order.gstTotal,
    roundOff: order.roundOff,
    grandTotal: order.grandTotal,
    voidReason: order.voidReason ?? undefined,
  };
}

export function mapProductionBatch(
  batch: ProductionBatch & {
    issuedMaterials: BatchMaterialIssue[];
    outcomes?: ProductionBatchOutcome[];
    outcomeLogs?: ProductionOutcomeLog[];
  }
) {
  return {
    id: batch.id,
    batchCode: batch.batchCode,
    workName: batch.workName ?? undefined,
    productionDate: batch.productionDate ?? undefined,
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
    notes: batch.notes ?? undefined,
    issuedMaterials: batch.issuedMaterials.map((m) => ({
      itemId: m.itemId,
      itemName: m.itemName,
      materialCode: m.materialCode ?? undefined,
      materialBatchCode: m.materialBatchCode ?? undefined,
      unit: m.unit,
      grossWeight: m.grossWeight,
      trimWastage: m.trimWastage,
      netConsumed: m.netConsumed,
      cost: m.cost,
    })),
    outcomes: (batch.outcomes ?? []).map((o) => ({
      id: o.id,
      itemId: o.itemId,
      itemName: o.itemName,
      unit: o.unit,
      plannedQty: o.plannedQty,
      actualOutputQty: o.actualOutputQty,
      status: o.status,
      completedAt: o.completedAt ?? undefined,
    })),
    outcomeLogs: (batch.outcomeLogs ?? []).map((l) => ({
      id: l.id,
      itemId: l.itemId,
      itemName: l.itemName,
      qty: l.qty,
      loggedAt: l.loggedAt,
    })),
  };
}

export function mapPurchaseInvoice(
  purchase: PurchaseInvoice & { items: PurchaseLineItem[] }
) {
  return {
    id: purchase.id,
    entryNo: purchase.entryNo ?? purchase.invoiceNo,
    invoiceNo: purchase.invoiceNo,
    supplierInvoiceNo: purchase.supplierInvoiceNo ?? undefined,
    invoiceDate: purchase.invoiceDate ?? undefined,
    supplierId: purchase.supplierId ?? undefined,
    supplierName: purchase.supplierName,
    supplierGstin: purchase.supplierGstin,
    date: purchase.date,
    paymentMode: purchase.paymentMode,
    paymentStatus: purchase.paymentStatus,
    subtotal: purchase.subtotal,
    discountPct: purchase.discountPct,
    discount: purchase.discount,
    transportCharge: purchase.transportCharge,
    wages: purchase.wages,
    gstAmount: purchase.gstAmount,
    roundOff: purchase.roundOff,
    grandTotal: purchase.grandTotal,
    items: purchase.items.map((i) => ({
      itemId: i.itemId,
      itemName: i.itemName,
      batchCode: i.batchCode ?? undefined,
      qty: i.qty,
      unit: i.unit,
      rate: i.rate,
      wRate: i.wRate,
      sRate: i.sRate,
      mrp: i.mrp,
      discPct: i.discPct,
      discAmt: i.discAmt,
      gstPct: i.gstPct,
      taxAmt: i.taxAmt,
      total: i.total,
    })),
  };
}

