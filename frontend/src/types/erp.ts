export type UserRole =
  | 'SUPER_ADMIN'
  | 'STOREKEEPER'
  | 'PRODUCTION_SUPERVISOR'
  | 'ACCOUNTS_ADMIN'
  | 'POS_CASHIER'
  | 'CUSTOMER_TABLET';

export type NavSection =
  | 'overview'
  | 'tablet-order'
  | 'pos'
  | 'tables'
  | 'kds'
  | 'token-display'
  | 'production'
  | 'dispatch'
  | 'menu-master'
  | 'kitchen-master'
  | 'masters-bom'
  | 'category-master'
  | 'unit-master'
  | 'gst-master'
  | 'supplier-master'
  | 'procurement'
  | 'inventory'
  | 'employees'
  | 'expenses'
  | 'finance'
  | 'reports'
  | 'access';

export interface DiningTable {
  id: string;
  number: number;
  area: 'Main Indoor Area' | 'Outdoors';
  seats: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED';
  occupiedMins?: number;
  activeTokenNo?: string;
  reservedNote?: string;
}

export interface RoleDefinition {
  id: UserRole;
  label: string;
  shortLabel: string;
  personName: string;
  description: string;
  badgeColor: string;
  allowedSections: NavSection[];
}

export type ItemType = 'RAW_MATERIAL' | 'SEMI_FINISHED' | 'FINISHED_MENU';

export interface UomConversion {
  purchaseUnit: string;
  issueUnit: string;
  sellUnit?: string;
  purchaseToIssueFactor: number;
}

export interface AddonOption {
  id: string;
  name: string;
  price: number;
}

export interface MasterCategory {
  id: string;
  name: string;
  scope: 'MENU' | 'KITCHEN' | 'RAW_MATERIAL' | 'PACKAGING';
  description?: string;
  isActive: boolean;
}

export interface MasterUnit {
  id: string;
  name: string;
  baseUnit: string;
  conversionFactor: number;
  scope: 'ALL' | 'MENU' | 'KITCHEN' | 'STORE';
  isActive: boolean;
}

export interface MasterGstSlab {
  id: string;
  label: string;
  ratePct: number;
  hsnSacCode?: string;
  appliesTo: 'ALL' | 'MENU' | 'RAW_MATERIAL' | 'PACKAGING';
  isActive: boolean;
}

export interface MasterSupplier {
  id: string;
  name: string;
  gstin: string;
  phone?: string;
  contactPerson?: string;
  address?: string;
  isActive: boolean;
}

export interface MasterItem {
  id: string;
  sku: string;
  name: string;
  description?: string;
  portionSummary?: string;
  type: ItemType;
  category: string;
  prepMode?: 'LIVE_COUNTER' | 'CK_DISPATCHED';
  counterStall?: string;
  isBestseller?: boolean;
  isVeg?: boolean;
  isActive?: boolean;
  uom: UomConversion;
  storeStock: number;
  reorderLevel: number;
  counterStock?: number;
  counterMinThreshold?: number;
  unitCost: number;
  sellingPrice?: number;
  gstPct: number;
  prepTimeMins?: number;
  imageUrl?: string;
  artworkKey?: 'dosa' | 'idli' | 'thali' | 'biryani' | 'paneer' | 'pongal' | 'coffee' | 'cooler';
  spiceOptions?: string[];
  addons?: AddonOption[];
}

export interface BomIngredient {
  itemId: string;
  itemName: string;
  grossQty: number;
  unit: string;
  trimLossPct: number;
  netQty: number;
  costPerUnit: number;
}

export interface RecipeBom {
  id: string;
  targetItemId: string;
  targetItemName: string;
  targetType: 'SEMI_FINISHED' | 'FINISHED_MENU';
  batchYieldQty: number;
  batchYieldUnit: string;
  expectedYieldPct: number;
  ingredients: BomIngredient[];
}

export interface PurchaseLineItem {
  itemId: string;
  itemName: string;
  qty: number;
  unit: string;
  rate: number;
  gstPct: number;
  total: number;
}

export interface PurchaseInvoice {
  id: string;
  invoiceNo: string;
  supplierName: string;
  supplierGstin: string;
  date: string;
  paymentMode: 'CREDIT' | 'CASH' | 'UPI';
  paymentStatus: 'PAID' | 'PENDING' | 'PARTIAL';
  subtotal: number;
  gstAmount: number;
  grandTotal: number;
  items: PurchaseLineItem[];
}

export interface BatchMaterialIssue {
  itemId: string;
  itemName: string;
  unit: string;
  grossWeight: number;
  trimWastage: number;
  netConsumed: number;
  cost: number;
}

export interface ProductionBatch {
  id: string;
  batchCode: string;
  targetItemId: string;
  targetItemName: string;
  plannedQty: number;
  actualOutputQty: number;
  unit: string;
  expectedYieldPct: number;
  actualYieldPct: number;
  varianceQty: number;
  varianceFlag: 'OK' | 'WARNING' | 'CRITICAL';
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'DISPATCHED';
  supervisor: string;
  startedAt: string;
  dispatchedAt?: string;
  counterName?: string;
  issuedMaterials: BatchMaterialIssue[];
}

export interface PosOrderItem {
  itemId: string;
  name: string;
  qty: number;
  price: number;
  gstPct: number;
  isVeg: boolean;
  customizationNote?: string;
}

export type OrderStatus = 'PREPARING' | 'READY' | 'COLLECTED' | 'VOIDED';
export type OrderChannel = 'TAKEAWAY' | 'SWIGGY' | 'ZOMATO' | 'ZAROZ';

export interface PosOrder {
  id: string;
  tokenNo: string;
  tableNumber?: number;
  customerName?: string;
  customerPhone?: string;
  createdAt: string;
  elapsedMins: number;
  orderType: OrderChannel;
  paymentMode: 'UPI' | 'CASH' | 'CARD';
  status: OrderStatus;
  cashierName: string;
  items: PosOrderItem[];
  subtotal: number;
  gstTotal: number;
  grandTotal: number;
  voidReason?: string;
}

export interface Employee {
  id: string;
  empCode: string;
  name: string;
  department: 'Kitchen' | 'Production' | 'Service/Counter' | 'Store' | 'Admin';
  designation: string;
  phone: string;
  aadhaarMasked: string;
  panMasked: string;
  kycVerified: boolean;
  emergencyContact: string;
  shift: string;
  todayStatus: 'PRESENT' | 'LATE' | 'ABSENT' | 'ON_LEAVE';
  punchIn?: string;
  punchOut?: string;
  biometricTerminal?: string;
}

export interface BiometricLog {
  id: string;
  empCode: string;
  empName: string;
  department: string;
  terminalName: string;
  punchTime: string;
  punchType: 'IN' | 'OUT';
  mode: 'FACE' | 'FINGERPRINT';
  verified: boolean;
}

export interface LeaveRequest {
  id: string;
  empName: string;
  department: string;
  type: 'CASUAL' | 'SICK' | 'COMP_OFF' | 'SHORT_PERMISSION';
  dateRange: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export type ExpenseCategory =
  | 'Transport Charges'
  | 'Loading & Unloading Wages'
  | 'Commercial LPG'
  | 'Electricity / EB'
  | 'Water Tanker'
  | 'Diesel / Generator'
  | 'Housekeeping'
  | 'Equipment Maintenance'
  | 'Rent'
  | 'Petty Cash';

export interface ExpenseVoucher {
  id: string;
  voucherNo: string;
  date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  paymentMode: 'CASH' | 'UPI' | 'BANK';
  paidBy: string;
  hasReceiptImage: boolean;
  approvalStatus: 'APPROVED' | 'PENDING';
}

export interface PettyCashAdvance {
  id: string;
  holderName: string;
  role: string;
  issuedDate: string;
  openingAdvance: number;
  vouchersSubmitted: number;
  balanceInHand: number;
  reconciled: boolean;
}
