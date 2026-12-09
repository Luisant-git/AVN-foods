/// <reference types="vite/client" />
import {
  ExpenseVoucher,
  MasterCategory,
  MasterGstSlab,
  MasterItem,
  MasterSupplier,
  MasterUnit,
  OrderChannel,
  OrderStatus,
  PosOrder,
  PosOrderItem,
  ProductionBatch,
  PurchaseInvoice,
  PurchaseLineItem,
  RecipeBom,
  StockTransaction,
  UserRole,
} from '../types/erp';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

let authToken: string | null = null;

export function setApiToken(token: string | null) {
  authToken = token;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string> | undefined) ?? {}),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `API error (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export function fetchItemsApi() {
  return request<MasterItem[]>('/items');
}

export function fetchBomsApi() {
  return request<RecipeBom[]>('/boms');
}

export function fetchProductionBatchesApi() {
  return request<ProductionBatch[]>('/production/batches');
}

export function fetchPurchasesApi() {
  return request<PurchaseInvoice[]>('/procurement/purchases');
}

export function fetchRolesApi() {
  return request<
    Array<{
      id: UserRole;
      label: string;
      shortLabel: string;
      personName: string;
      description: string;
      email: string;
    }>
  >('/auth/roles');
}

export function loginStaff(
  roleOrPayload: UserRole | { role?: UserRole; email?: string; password?: string },
  password?: string
) {
  const body =
    typeof roleOrPayload === 'string'
      ? { role: roleOrPayload, password }
      : roleOrPayload;
  return request<{
    token: string;
    user: { id: string; email: string; role: UserRole; personName: string; label: string };
  }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function fetchMenuApi(params?: { category?: string; search?: string; vegOnly?: boolean }) {
  const query = new URLSearchParams();
  if (params?.category) query.set('category', params.category);
  if (params?.search) query.set('search', params.search);
  if (params?.vegOnly) query.set('vegOnly', 'true');
  const qs = query.toString();
  return request<MasterItem[]>(`/menu${qs ? `?${qs}` : ''}`);
}

export function sendCustomerOtpApi(name: string, phone: string) {
  return request<{ otpSent: boolean; demoOtp: string; phone: string; name: string }>(
    '/auth/customer/send-otp',
    {
      method: 'POST',
      body: JSON.stringify({ name, phone }),
    }
  );
}

export function verifyCustomerOtpApi(phone: string, otp: string, name?: string) {
  return request<{ token: string; customer: { id: string; name: string; phone: string } }>(
    '/auth/customer/verify-otp',
    {
      method: 'POST',
      body: JSON.stringify({ phone, otp, name }),
    }
  );
}

export function fetchOrdersApi(status?: OrderStatus) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return request<PosOrder[]>(`/orders${qs}`);
}

export function fetchCustomerOrdersApi(phone: string) {
  return request<PosOrder[]>(`/orders/customer/${encodeURIComponent(phone)}`);
}

export function createOrderApi(payload: {
  orderType: OrderChannel;
  rateType?: string;
  paymentMode: 'UPI' | 'CASH' | 'CARD' | 'CREDIT';
  tableNumber?: number;
  customerName?: string;
  customerPhone?: string;
  cashierName?: string;
  discountPct?: number;
  discount?: number;
  roundOff?: number;
  items: PosOrderItem[];
}) {
  return request<PosOrder>('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateOrderApi(
  orderId: string,
  payload: {
    orderType: OrderChannel;
    rateType?: string;
    paymentMode: 'UPI' | 'CASH' | 'CARD' | 'CREDIT';
    tableNumber?: number;
    customerName?: string;
    customerPhone?: string;
    cashierName?: string;
    discountPct?: number;
    discount?: number;
    roundOff?: number;
    items: PosOrderItem[];
  }
) {
  return request<PosOrder>(`/orders/${encodeURIComponent(orderId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function fetchNextOrderTokenApi() {
  return request<{ tokenNo: string }>('/orders/next-invoice-no');
}

export function createPosCustomerApi(name: string, phone: string) {
  return request<{ id: string; name: string; phone: string }>('/orders/customers', {
    method: 'POST',
    body: JSON.stringify({ name, phone }),
  });
}

export function updateOrderStatusApi(orderId: string, status: Exclude<OrderStatus, 'VOIDED'>) {
  return request<PosOrder>(`/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function voidOrderApi(orderId: string, managerPin: string, reason: string) {
  return request<PosOrder>(`/orders/${encodeURIComponent(orderId)}/void`, {
    method: 'POST',
    body: JSON.stringify({ managerPin, reason }),
  });
}

export function fetchCustomersApi() {
  return request<Array<{ id: string; name: string; phone: string }>>('/orders/customers');
}

export function fetchNextItemCodeApi(type: MasterItem['type']) {
  return request<{ code: string }>(`/items/next-code?type=${encodeURIComponent(type)}`);
}

export function fetchNextItemBatchCodeApi(type: MasterItem['type'] = 'SEMI_FINISHED') {
  return request<{ batchCode: string }>(`/items/next-batch-code?type=${encodeURIComponent(type)}`);
}

export function fetchStockTransactionsApi(itemId?: string) {
  const qs = itemId ? `?itemId=${encodeURIComponent(itemId)}` : '';
  return request<StockTransaction[]>(`/stock-transactions${qs}`);
}

export function createMasterItemApi(item: MasterItem) {
  return request<MasterItem>('/items', {
    method: 'POST',
    body: JSON.stringify(item),
  });
}

export function updateMasterItemApi(
  itemId: string,
  patch: Partial<{
    sku: string;
    name: string;
    description: string;
    portionSummary: string;
    category: string;
    batchCode: string;
    hsnCode: string;
    defaultSupplierId: string;
    uom: MasterItem['uom'];
    storeStock: number;
    minStock: number;
    reorderLevel: number;
    counterStock: number;
    unitCost: number;
    wholesaleRate: number;
    sellingPrice: number;
    mrp: number;
    gstPct: number;
    imageUrl: string;
    isBestseller: boolean;
    isVeg: boolean;
    isActive: boolean;
  }>
) {
  return request<MasterItem>(`/items/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteMasterItemApi(itemId: string) {
  return request<{ deleted: boolean; id: string }>(`/items/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
  });
}

export function createBomApi(bom: RecipeBom) {
  return request<RecipeBom>('/boms', {
    method: 'POST',
    body: JSON.stringify(bom),
  });
}

export function deleteBomApi(bomId: string) {
  return request<{ deleted: boolean; id: string }>(`/boms/${encodeURIComponent(bomId)}`, {
    method: 'DELETE',
  });
}

export function fetchNextBatchCodeApi() {
  return request<{ batchCode: string }>('/production/next-batch-code');
}

export function createProductionBatchApi(batch: ProductionBatch & { finish?: boolean }) {
  return request<ProductionBatch>('/production/batches', {
    method: 'POST',
    body: JSON.stringify(batch),
  });
}

export function updateProductionBatchApi(
  batchId: string,
  patch: Partial<ProductionBatch> & { finish?: boolean }
) {
  return request<ProductionBatch>(`/production/batches/${encodeURIComponent(batchId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function updateBatchOutcomeApi(
  batchId: string,
  payload: { itemId: string; addedQty: number; finish?: boolean }
) {
  return request<ProductionBatch>(
    `/production/batches/${encodeURIComponent(batchId)}/outcome-update`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function deleteProductionBatchApi(batchId: string) {
  return request<{ deleted: boolean; id: string }>(
    `/production/batches/${encodeURIComponent(batchId)}`,
    {
      method: 'DELETE',
    }
  );
}

export function completeProductionBatchApi(batchId: string, actualOutputQty: number) {
  return request<ProductionBatch>(`/production/batches/${encodeURIComponent(batchId)}/complete`, {
    method: 'POST',
    body: JSON.stringify({ actualOutputQty }),
  });
}

export function dispatchBatchApi(batchId: string) {
  return request<ProductionBatch>(`/production/batches/${encodeURIComponent(batchId)}/dispatch`, {
    method: 'POST',
  });
}

export function fetchNextPurchaseEntryNoApi() {
  return request<{ entryNo: string }>('/procurement/next-entry-no');
}

export function fetchLatestPurchaseRateApi(itemId: string) {
  return request<PurchaseLineItem | null>(
    `/procurement/latest-rate/${encodeURIComponent(itemId)}`
  );
}

export function createPurchaseApi(invoice: PurchaseInvoice) {
  return request<PurchaseInvoice>('/procurement/purchases', {
    method: 'POST',
    body: JSON.stringify(invoice),
  });
}

export function updatePurchaseApi(invoiceId: string, invoice: PurchaseInvoice) {
  return request<PurchaseInvoice>(`/procurement/purchases/${encodeURIComponent(invoiceId)}`, {
    method: 'PUT',
    body: JSON.stringify(invoice),
  });
}

export function deletePurchaseApi(invoiceId: string) {
  return request<{ deleted: boolean; id: string }>(
    `/procurement/purchases/${encodeURIComponent(invoiceId)}`,
    {
      method: 'DELETE',
    }
  );
}

export function markPurchasePaidApi(invoiceId: string) {
  return request<PurchaseInvoice>(`/procurement/purchases/${encodeURIComponent(invoiceId)}/pay`, {
    method: 'PATCH',
  });
}

export function uploadImageApi(filename: string, dataUrl: string) {
  return request<{ filename: string; url: string }>('/uploads', {
    method: 'POST',
    body: JSON.stringify({ filename, dataUrl }),
  });
}

export function fetchExpensesApi() {
  return request<ExpenseVoucher[]>('/expenses');
}

export function createExpenseApi(voucher: ExpenseVoucher) {
  return request<ExpenseVoucher>('/expenses', {
    method: 'POST',
    body: JSON.stringify(voucher),
  });
}

export function approveExpenseApi(voucherId: string) {
  return request<ExpenseVoucher>(`/expenses/${encodeURIComponent(voucherId)}/approve`, {
    method: 'PATCH',
  });
}

export function updateExpenseApi(voucherId: string, patch: Partial<ExpenseVoucher>) {
  return request<ExpenseVoucher>(`/expenses/${encodeURIComponent(voucherId)}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export function deleteExpenseApi(voucherId: string) {
  return request<{ deleted: boolean; id: string }>(`/expenses/${encodeURIComponent(voucherId)}`, {
    method: 'DELETE',
  });
}

export function fetchMasterConfigApi() {
  return request<{
    categories: MasterCategory[];
    units: MasterUnit[];
    gstSlabs: MasterGstSlab[];
    suppliers: MasterSupplier[];
  }>('/masters/config');
}

export function createCategoryApi(payload: Omit<MasterCategory, 'id'> & { id?: string }) {
  return request<MasterCategory>('/masters/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCategoryApi(id: string, patch: Partial<MasterCategory>) {
  return request<MasterCategory>(`/masters/categories/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteCategoryApi(id: string) {
  return request<{ deleted: boolean; id: string }>(`/masters/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function createUnitApi(payload: Omit<MasterUnit, 'id'> & { id?: string }) {
  return request<MasterUnit>('/masters/units', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateUnitApi(id: string, patch: Partial<MasterUnit>) {
  return request<MasterUnit>(`/masters/units/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteUnitApi(id: string) {
  return request<{ deleted: boolean; id: string }>(`/masters/units/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function createGstSlabApi(payload: Omit<MasterGstSlab, 'id'> & { id?: string }) {
  return request<MasterGstSlab>('/masters/gst-slabs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateGstSlabApi(id: string, patch: Partial<MasterGstSlab>) {
  return request<MasterGstSlab>(`/masters/gst-slabs/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteGstSlabApi(id: string) {
  return request<{ deleted: boolean; id: string }>(`/masters/gst-slabs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function createSupplierApi(payload: Omit<MasterSupplier, 'id'> & { id?: string }) {
  return request<MasterSupplier>('/masters/suppliers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateSupplierApi(id: string, patch: Partial<MasterSupplier>) {
  return request<MasterSupplier>(`/masters/suppliers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteSupplierApi(id: string) {
  return request<{ deleted: boolean; id: string }>(`/masters/suppliers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
