import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  approveExpenseApi,
  completeProductionBatchApi,
  createBomApi,
  createCategoryApi,
  createExpenseApi,
  createGstSlabApi,
  createMasterItemApi,
  createOrderApi,
  createProductionBatchApi,
  createPurchaseApi,
  createSupplierApi,
  createUnitApi,
  deleteBomApi,
  deleteCategoryApi,
  deleteExpenseApi,
  deleteGstSlabApi,
  deleteMasterItemApi,
  deleteProductionBatchApi,
  deletePurchaseApi,
  deleteSupplierApi,
  deleteUnitApi,
  dispatchBatchApi,
  fetchBomsApi,
  fetchExpensesApi,
  fetchItemsApi,
  fetchMasterConfigApi,
  fetchOrdersApi,
  fetchProductionBatchesApi,
  fetchPurchasesApi,
  fetchStockTransactionsApi,
  loginStaff,
  markPurchasePaidApi,
  setApiToken,
  updateBatchOutcomeApi,
  updateCategoryApi,
  updateExpenseApi,
  updateGstSlabApi,
  updateMasterItemApi,
  updateOrderApi,
  updateOrderStatusApi,
  updateProductionBatchApi,
  updatePurchaseApi,
  updateSupplierApi,
  updateUnitApi,
  voidOrderApi,
} from '../lib/api';
import { applyOrderStockDeductions } from '../lib/inventory';
import {
  getPortalConfig,
  getPortalStorageKeys,
  navigateToPortal,
  PORTAL_CHANGE_EVENT,
  PortalConfig,
  PortalId,
  resolvePortalId,
} from '../lib/portals';
import {
  INITIAL_BIOMETRIC_LOGS,
  INITIAL_EMPLOYEES,
  INITIAL_LEAVES,
  INITIAL_PETTY_CASH,
  INITIAL_TABLES,
  ROLE_DEFINITIONS,
} from '../data/mockData';
import {
  BiometricLog,
  DiningTable,
  Employee,
  ExpenseVoucher,
  LeaveRequest,
  MasterCategory,
  MasterGstSlab,
  MasterItem,
  MasterSupplier,
  MasterUnit,
  NavSection,
  OrderChannel,
  OrderStatus,
  PettyCashAdvance,
  PosOrder,
  PosOrderItem,
  ProductionBatch,
  PurchaseInvoice,
  RecipeBom,
  RoleDefinition,
  StockTransaction,
  UserRole,
} from '../types/erp';

function loadPortalSession(targetPortalId: PortalId) {
  const keys = getPortalStorageKeys(targetPortalId);
  const portal = getPortalConfig(targetPortalId);
  try {
    const savedAuth = localStorage.getItem(keys.auth) === 'true';
    const savedRole = localStorage.getItem(keys.role) as UserRole | null;
    const roleValid = Boolean(savedRole && portal.allowedRoles.includes(savedRole));
    const activeRole: UserRole = roleValid && savedRole ? savedRole : portal.defaultRole;
    const resolvedRoleDef = ROLE_DEFINITIONS.find((r) => r.id === activeRole);
    const isSectionAllowed = (sec: NavSection) =>
      portal.allowedSections.includes(sec) &&
      (activeRole === 'SUPER_ADMIN' || Boolean(resolvedRoleDef?.allowedSections.includes(sec)));
    const savedSection = localStorage.getItem(keys.section) as NavSection | null;
    const roleDefaultSection =
      resolvedRoleDef?.allowedSections.find((s) => portal.allowedSections.includes(s)) ??
      portal.defaultSection;
    const activeSection: NavSection =
      savedSection && isSectionAllowed(savedSection) ? savedSection : roleDefaultSection;
    const token = localStorage.getItem(keys.token);
    return {
      isAuthenticated: Boolean(savedAuth && roleValid && token),
      activeRole,
      activeSection,
      token,
    };
  } catch {
    return {
      isAuthenticated: false,
      activeRole: portal.defaultRole,
      activeSection: portal.defaultSection,
      token: null,
    };
  }
}

interface NewOrderPayload {
  orderType: OrderChannel;
  rateType?: string;
  paymentMode: 'UPI' | 'CASH' | 'CARD' | 'CREDIT';
  tableNumber?: number;
  customerName?: string;
  customerPhone?: string;
  discountPct?: number;
  discount?: number;
  roundOff?: number;
  items: PosOrderItem[];
}

export type ApiConnectionStatus = 'connecting' | 'online' | 'offline';

interface LoginCredentials {
  email?: string;
  password?: string;
}

interface ErpContextValue {
  portalId: PortalId;
  activePortal: PortalConfig;
  effectiveAllowedSections: NavSection[];
  switchPortal: (nextPortal: PortalId) => void;
  isAuthenticated: boolean;
  login: (
    role?: UserRole,
    initialSection?: NavSection,
    credentials?: LoginCredentials
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  apiStatus: ApiConnectionStatus;
  lastSyncedAt: string | null;
  apiError: string | null;
  clearApiError: () => void;
  refreshFromBackend: () => Promise<void>;
  activeRole: UserRole;
  roleDef: RoleDefinition;
  setActiveRole: (role: UserRole) => void;
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  selectedTableNumber: number | null;
  setSelectedTableNumber: (tableNo: number | null) => void;
  tables: DiningTable[];
  freeTable: (tableNo: number) => void;
  items: MasterItem[];
  boms: RecipeBom[];
  purchases: PurchaseInvoice[];
  batches: ProductionBatch[];
  orders: PosOrder[];
  employees: Employee[];
  biometricLogs: BiometricLog[];
  leaves: LeaveRequest[];
  expenses: ExpenseVoucher[];
  categories: MasterCategory[];
  units: MasterUnit[];
  gstSlabs: MasterGstSlab[];
  suppliers: MasterSupplier[];
  stockTransactions: StockTransaction[];
  refreshStockTransactions: () => Promise<void>;
  pettyCash: PettyCashAdvance[];
  lastOrderToken: PosOrder | null;
  clearLastOrderToken: () => void;
  placePosOrder: (payload: NewOrderPayload) => PosOrder;
  updatePosOrder: (orderId: string, payload: NewOrderPayload) => Promise<{ ok: boolean; error?: string; order?: PosOrder }>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  voidPosOrder: (orderId: string, reason: string, managerPin?: string) => Promise<{ ok: boolean; error?: string }>;
  addMasterItem: (item: MasterItem) => Promise<{ ok: boolean; error?: string }>;
  updateMasterItem: (
    itemId: string,
    patch: Parameters<typeof updateMasterItemApi>[1]
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteMasterItem: (itemId: string) => Promise<{ ok: boolean; error?: string }>;
  addRecipeBom: (bom: RecipeBom) => Promise<{ ok: boolean; error?: string }>;
  deleteRecipeBom: (bomId: string) => Promise<{ ok: boolean; error?: string }>;
  addPurchaseInvoice: (invoice: PurchaseInvoice) => Promise<{ ok: boolean; error?: string }>;
  updatePurchaseInvoice: (invoiceId: string, invoice: PurchaseInvoice) => Promise<{ ok: boolean; error?: string }>;
  deletePurchaseInvoice: (invoiceId: string) => Promise<{ ok: boolean; error?: string }>;
  markPurchasePaid: (invoiceId: string) => void;
  createProductionBatch: (batch: ProductionBatch & { finish?: boolean }) => Promise<{ ok: boolean; error?: string }>;
  updateProductionBatch: (batchId: string, patch: Partial<ProductionBatch> & { finish?: boolean }) => Promise<{ ok: boolean; error?: string }>;
  updateBatchOutcome: (batchId: string, payload: { itemId: string; addedQty: number; finish?: boolean }) => Promise<{ ok: boolean; error?: string }>;
  deleteProductionBatch: (batchId: string) => Promise<{ ok: boolean; error?: string }>;
  completeProductionBatch: (batchId: string, actualOutput: number) => void;
  dispatchBatchToCounter: (batchId: string) => void;
  syncBiometricDevices: () => void;
  updateLeaveStatus: (leaveId: string, status: 'APPROVED' | 'REJECTED') => void;
  addExpenseVoucher: (voucher: ExpenseVoucher) => void;
  updateExpenseVoucher: (voucherId: string, patch: Partial<ExpenseVoucher>) => Promise<{ ok: boolean; error?: string }>;
  approveExpenseVoucher: (voucherId: string) => void;
  deleteExpenseVoucher: (voucherId: string) => Promise<{ ok: boolean; error?: string }>;
  addMasterCategory: (payload: Omit<MasterCategory, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateMasterCategory: (id: string, patch: Partial<MasterCategory>) => Promise<{ ok: boolean; error?: string }>;
  toggleMasterCategory: (id: string, isActive: boolean) => Promise<void>;
  deleteMasterCategory: (id: string) => Promise<void>;
  addMasterUnit: (payload: Omit<MasterUnit, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateMasterUnit: (id: string, patch: Partial<MasterUnit>) => Promise<{ ok: boolean; error?: string }>;
  toggleMasterUnit: (id: string, isActive: boolean) => Promise<void>;
  deleteMasterUnit: (id: string) => Promise<void>;
  addGstSlab: (payload: Omit<MasterGstSlab, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateGstSlab: (id: string, patch: Partial<MasterGstSlab>) => Promise<{ ok: boolean; error?: string }>;
  toggleGstSlab: (id: string, isActive: boolean) => Promise<void>;
  deleteGstSlab: (id: string) => Promise<void>;
  addMasterSupplier: (payload: Omit<MasterSupplier, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  updateMasterSupplier: (id: string, patch: Partial<MasterSupplier>) => Promise<{ ok: boolean; error?: string }>;
  toggleMasterSupplier: (id: string, isActive: boolean) => Promise<void>;
  deleteMasterSupplier: (id: string) => Promise<void>;
  reconcilePettyCash: (id: string) => void;
  financialSummary: {
    posRevenue: number;
    rawMaterialCost: number;
    wastageCost: number;
    operationalExpenses: number;
    netProfit: number;
    foodCostPct: number;
    ordersCount: number;
  };
}

const ErpContext = createContext<ErpContextValue | null>(null);

function isNetworkFailure(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return /failed to fetch|networkerror|load failed|fetch/i.test(err.message);
}

function getBackendErrorMessage(err: unknown, fallback: string): string {
  if (isNetworkFailure(err)) {
    return 'Server unreachable';
  }
  return err instanceof Error ? err.message : fallback;
}

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [portalId, setPortalId] = useState<PortalId>(() =>
    resolvePortalId(window.location.pathname)
  );
  const activePortal = useMemo(() => getPortalConfig(portalId), [portalId]);

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => loadPortalSession(resolvePortalId(window.location.pathname)).isAuthenticated
  );
  const [activeRole, setActiveRoleState] = useState<UserRole>(
    () => loadPortalSession(resolvePortalId(window.location.pathname)).activeRole
  );
  const [activeSection, setActiveSectionState] = useState<NavSection>(
    () => loadPortalSession(resolvePortalId(window.location.pathname)).activeSection
  );
  const [selectedTableNumber, setSelectedTableNumber] = useState<number | null>(1);
  const [tables, setTables] = useState<DiningTable[]>(INITIAL_TABLES);
  const [items, setItems] = useState<MasterItem[]>([]);
  const [boms, setBoms] = useState<RecipeBom[]>([]);
  const [purchases, setPurchases] = useState<PurchaseInvoice[]>([]);
  const [batches, setBatches] = useState<ProductionBatch[]>([]);
  const [orders, setOrders] = useState<PosOrder[]>([]);
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [biometricLogs, setBiometricLogs] = useState<BiometricLog[]>(INITIAL_BIOMETRIC_LOGS);
  const [leaves, setLeaves] = useState<LeaveRequest[]>(INITIAL_LEAVES);
  const [expenses, setExpenses] = useState<ExpenseVoucher[]>([]);
  const [categories, setCategories] = useState<MasterCategory[]>([]);
  const [units, setUnits] = useState<MasterUnit[]>([]);
  const [gstSlabs, setGstSlabs] = useState<MasterGstSlab[]>([]);
  const [suppliers, setSuppliers] = useState<MasterSupplier[]>([]);
  const [stockTransactions, setStockTransactions] = useState<StockTransaction[]>([]);
  const [pettyCash, setPettyCash] = useState<PettyCashAdvance[]>(INITIAL_PETTY_CASH);
  const [tokenCounter, setTokenCounter] = useState<number>(106);
  const [lastOrderToken, setLastOrderToken] = useState<PosOrder | null>(null);
  const [apiStatus, setApiStatus] = useState<ApiConnectionStatus>('connecting');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const syncInFlightRef = useRef(false);

  const syncPortalFromPath = useCallback(() => {
    const nextId = resolvePortalId(window.location.pathname);
    const session = loadPortalSession(nextId);
    setPortalId(nextId);
    setIsAuthenticated(session.isAuthenticated);
    setActiveRoleState(session.activeRole);
    setActiveSectionState(session.activeSection);
    setApiToken(session.token);
  }, []);

  useEffect(() => {
    window.addEventListener('popstate', syncPortalFromPath);
    window.addEventListener(PORTAL_CHANGE_EVENT, syncPortalFromPath);
    return () => {
      window.removeEventListener('popstate', syncPortalFromPath);
      window.removeEventListener(PORTAL_CHANGE_EVENT, syncPortalFromPath);
    };
  }, [syncPortalFromPath]);

  const switchPortal = useCallback((nextPortal: PortalId) => {
    navigateToPortal(nextPortal);
  }, []);

  const setActiveSection = useCallback(
    (section: NavSection) => {
      const currentRoleDef = ROLE_DEFINITIONS.find((r) => r.id === activeRole);
      const roleAllowed =
        activeRole === 'SUPER_ADMIN' || Boolean(currentRoleDef?.allowedSections.includes(section));
      if (!activePortal.allowedSections.includes(section) || !roleAllowed) {
        return;
      }
      setActiveSectionState(section);
      const keys = getPortalStorageKeys(portalId);
      try {
        localStorage.setItem(keys.section, section);
      } catch {
        // ignore storage failure
      }
    },
    [activePortal, portalId, activeRole]
  );

  const refreshFromBackend = useCallback(async () => {
    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;
    try {
      const [
        remoteItems,
        remoteBoms,
        remoteOrders,
        remoteBatches,
        remotePurchases,
        remoteExpenses,
        remoteMasterConfig,
        remoteStockTxs,
      ] = await Promise.all([
        fetchItemsApi(),
        fetchBomsApi(),
        fetchOrdersApi(),
        fetchProductionBatchesApi(),
        fetchPurchasesApi(),
        fetchExpensesApi(),
        fetchMasterConfigApi(),
        fetchStockTransactionsApi().catch(() => [] as StockTransaction[]),
      ]);
      setItems(remoteItems);
      setBoms(remoteBoms);
      setOrders(remoteOrders);
      setBatches(remoteBatches);
      setPurchases(remotePurchases);
      setExpenses(remoteExpenses);
      setCategories(remoteMasterConfig.categories);
      setUnits(remoteMasterConfig.units);
      setGstSlabs(remoteMasterConfig.gstSlabs);
      setSuppliers(remoteMasterConfig.suppliers ?? []);
      setStockTransactions(remoteStockTxs);
      const maxToken = remoteOrders.reduce((max, o) => {
        const num = Number(o.tokenNo.replace(/\D/g, '')) || 0;
        return Math.max(max, num);
      }, 105);
      setTokenCounter(maxToken + 1);
      setApiStatus('online');
      setApiError(null);
      setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err) {
      setApiStatus('offline');
      setApiError(getBackendErrorMessage(err, 'Failed to load data from backend server.'));
    } finally {
      syncInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    const keys = getPortalStorageKeys(portalId);
    try {
      const savedToken = localStorage.getItem(keys.token);
      if (savedToken) setApiToken(savedToken);
    } catch {
      // ignore storage failure
    }
    if (isAuthenticated) {
      void refreshFromBackend();
    }
  }, [isAuthenticated, portalId, refreshFromBackend]);

  useEffect(() => {
    if (!isAuthenticated || (activeSection !== 'kds' && activeSection !== 'token-display')) {
      return;
    }
    const timer = window.setInterval(() => {
      fetchOrdersApi()
        .then((remoteOrders) => {
          setOrders(remoteOrders);
          setApiStatus('online');
          setLastSyncedAt(
            new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          );
        })
        .catch(() => {
          // ignore transient poll errors
        });
    }, 15000);
    return () => window.clearInterval(timer);
  }, [isAuthenticated, activeSection]);

  const roleDef = useMemo(
    () => ROLE_DEFINITIONS.find((r) => r.id === activeRole) ?? ROLE_DEFINITIONS[0],
    [activeRole]
  );

  const effectiveAllowedSections = useMemo(
    () =>
      activePortal.allowedSections.filter(
        (sec) => roleDef.allowedSections.includes(sec) || activeRole === 'SUPER_ADMIN'
      ),
    [activePortal, roleDef, activeRole]
  );

  const setActiveRole = (role: UserRole) => {
    if (!activePortal.allowedRoles.includes(role)) {
      return;
    }
    const keys = getPortalStorageKeys(portalId);
    setActiveRoleState(role);
    try {
      localStorage.setItem(keys.role, role);
    } catch {
      // ignore storage failure
    }
    const nextRoleDef = ROLE_DEFINITIONS.find((r) => r.id === role);
    if (
      nextRoleDef &&
      !nextRoleDef.allowedSections.includes(activeSection) &&
      activePortal.allowedSections.includes(nextRoleDef.allowedSections[0])
    ) {
      setActiveSection(nextRoleDef.allowedSections[0]);
    }
    loginStaff(role)
      .then((res) => {
        setApiToken(res.token);
        try {
          localStorage.setItem(keys.token, res.token);
        } catch {
          // ignore
        }
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
        }
        setApiError(getBackendErrorMessage(err, 'Failed to switch active role.'));
      });
  };

  const login = async (
    role?: UserRole,
    initialSection?: NavSection,
    credentials?: LoginCredentials
  ): Promise<{ ok: boolean; error?: string }> => {
    const requestedRole = role ?? activePortal.defaultRole;
    const keys = getPortalStorageKeys(portalId);

    const applyAuthenticatedSession = (resolvedRole: UserRole) => {
      if (!activePortal.allowedRoles.includes(resolvedRole)) {
        return false;
      }
      setActiveRoleState(resolvedRole);
      const targetSection =
        initialSection && activePortal.allowedSections.includes(initialSection)
          ? initialSection
          : activePortal.defaultSection;
      setActiveSectionState(targetSection);
      setIsAuthenticated(true);
      try {
        localStorage.setItem(keys.auth, 'true');
        localStorage.setItem(keys.role, resolvedRole);
        localStorage.setItem(keys.section, targetSection);
      } catch {
        // ignore storage error
      }
      return true;
    };

    try {
      const res = await loginStaff(
        credentials?.email
          ? { email: credentials.email, role: requestedRole, password: credentials.password }
          : { role: requestedRole, password: credentials?.password }
      );
      const authenticatedRole = res.user.role;
      if (!activePortal.allowedRoles.includes(authenticatedRole)) {
        return {
          ok: false,
          error: `This account does not have access to ${activePortal.title}.`,
        };
      }
      setApiToken(res.token);
      try {
        localStorage.setItem(keys.token, res.token);
      } catch {
        // ignore
      }
      setApiStatus('online');
      setApiError(null);
      applyAuthenticatedSession(authenticatedRole);
      void refreshFromBackend();
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) {
        setApiStatus('offline');
      }
      return { ok: false, error: getBackendErrorMessage(err, 'Unable to sign in') };
    }
  };

  const logout = () => {
    const keys = getPortalStorageKeys(portalId);
    setApiToken(null);
    setIsAuthenticated(false);
    try {
      localStorage.removeItem(keys.token);
      localStorage.removeItem(keys.auth);
    } catch {
      // ignore
    }
  };

  const refreshStockTransactions = useCallback(async () => {
    try {
      const list = await fetchStockTransactionsApi();
      setStockTransactions(list);
    } catch {
      // ignore transient fetch errors
    }
  }, []);

  const placePosOrder = (payload: NewOrderPayload): PosOrder => {
    const subtotal =
      Math.round(
        payload.items.reduce(
          (sum, i) => sum + Math.max(0, i.price * i.qty - (i.discAmt ?? 0)),
          0
        ) * 100
      ) / 100;
    const gstTotal =
      Math.round(
        payload.items.reduce((sum, i) => {
          const lineSub = Math.max(0, i.price * i.qty - (i.discAmt ?? 0));
          const lineTax = i.taxAmt && i.taxAmt > 0 ? i.taxAmt : (lineSub * i.gstPct) / 100;
          return sum + lineTax;
        }, 0) * 100
      ) / 100;
    const grandTotal =
      Math.round((subtotal + gstTotal - (payload.discount ?? 0) + (payload.roundOff ?? 0)) * 100) /
      100;
    const nextToken = `T-${tokenCounter}`;
    setTokenCounter((c) => c + 1);

    const newOrder: PosOrder = {
      id: `ORD-${Date.now().toString().slice(-4)}`,
      tokenNo: nextToken,
      tableNumber: payload.tableNumber,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      elapsedMins: 0,
      orderType: payload.orderType,
      rateType: payload.rateType ?? 'Retail Rate',
      paymentMode: payload.paymentMode,
      status: 'PREPARING',
      cashierName: payload.customerName
        ? `Self-Service (${payload.customerName})`
        : roleDef.personName,
      items: payload.items,
      subtotal,
      discountPct: payload.discountPct ?? 0,
      discount: payload.discount ?? 0,
      gstTotal,
      roundOff: payload.roundOff ?? 0,
      grandTotal,
    };

    setOrders((prev) => [newOrder, ...prev]);

    if (payload.tableNumber) {
      setTables((prev) =>
        prev.map((tb) =>
          tb.number === payload.tableNumber
            ? { ...tb, status: 'OCCUPIED', occupiedMins: 1, activeTokenNo: nextToken }
            : tb
        )
      );
    }

    // Real-time automated deduction of menu counterStock AND BOM-linked Kitchen Bases / Raw Materials
    setItems((prev) => applyOrderStockDeductions(prev, boms, payload.items));

    setLastOrderToken(newOrder);

    createOrderApi({
      orderType: payload.orderType,
      rateType: payload.rateType ?? 'Retail Rate',
      paymentMode: payload.paymentMode,
      tableNumber: payload.tableNumber,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      cashierName: newOrder.cashierName,
      discountPct: payload.discountPct ?? 0,
      discount: payload.discount ?? 0,
      roundOff: payload.roundOff ?? 0,
      items: payload.items,
    })
      .then((saved) => {
        setOrders((prev) => prev.map((o) => (o.id === newOrder.id ? saved : o)));
        setLastOrderToken((curr) => (curr?.id === newOrder.id ? saved : curr));
        setApiStatus('online');
        setApiError(null);
        void fetchItemsApi().then(setItems).catch(() => {});
        void refreshStockTransactions();
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
        }
        setApiError(getBackendErrorMessage(err, 'Failed to save order to backend'));
        void refreshFromBackend();
      });

    return newOrder;
  };

  const updatePosOrder = async (
    orderId: string,
    payload: NewOrderPayload
  ): Promise<{ ok: boolean; error?: string; order?: PosOrder }> => {
    try {
      const saved = await updateOrderApi(orderId, {
        orderType: payload.orderType,
        rateType: payload.rateType ?? 'Retail Rate',
        paymentMode: payload.paymentMode,
        tableNumber: payload.tableNumber,
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        discountPct: payload.discountPct ?? 0,
        discount: payload.discount ?? 0,
        roundOff: payload.roundOff ?? 0,
        items: payload.items,
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? saved : o)));
      setApiStatus('online');
      setApiError(null);
      void fetchItemsApi().then(setItems).catch(() => {});
      void refreshStockTransactions();
      return { ok: true, order: saved };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to update order');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const freeTable = (tableNo: number) => {
    setTables((prev) =>
      prev.map((tb) =>
        tb.number === tableNo
          ? { ...tb, status: 'AVAILABLE', occupiedMins: undefined, activeTokenNo: undefined }
          : tb
      )
    );
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    if (status !== 'VOIDED') {
      updateOrderStatusApi(orderId, status)
        .then((saved) => {
          setOrders((prev) => prev.map((o) => (o.id === orderId ? saved : o)));
          setApiStatus('online');
          setApiError(null);
        })
        .catch((err) => {
          if (isNetworkFailure(err)) {
            setApiStatus('offline');
          }
          setApiError(getBackendErrorMessage(err, 'Failed to update KOT status'));
          void refreshFromBackend();
        });
    }
  };

  const voidPosOrder = async (
    orderId: string,
    reason: string,
    managerPin = '1234'
  ): Promise<{ ok: boolean; error?: string }> => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status === 'VOIDED') {
      return { ok: false, error: 'Order already voided or not found' };
    }

    try {
      const saved = await voidOrderApi(orderId, managerPin, reason);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? saved : o)));
      setApiStatus('online');
      setApiError(null);
      void fetchItemsApi().then(setItems).catch(() => {});
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) {
        setApiStatus('offline');
      }
      const message = getBackendErrorMessage(err, 'Failed to cancel KOT order');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const addMasterItem = async (item: MasterItem): Promise<{ ok: boolean; error?: string }> => {
    setItems((prev) => [item, ...prev]);
    try {
      const saved = await createMasterItemApi(item);
      setItems((prev) => prev.map((i) => (i.id === item.id ? saved : i)));
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) {
        setApiStatus('offline');
      }
      const message = getBackendErrorMessage(err, 'Failed to create item');
      setApiError(message);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      return { ok: false, error: message };
    }
  };

  const updateMasterItem = async (
    itemId: string,
    patch: Parameters<typeof updateMasterItemApi>[1]
  ): Promise<{ ok: boolean; error?: string }> => {
    setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, ...patch } : i)));
    try {
      const saved = await updateMasterItemApi(itemId, patch);
      setItems((prev) => prev.map((i) => (i.id === itemId ? saved : i)));
      if (
        patch.unitCost !== undefined ||
        patch.name !== undefined ||
        patch.uom !== undefined ||
        (patch.isActive === undefined && (patch.counterStock !== undefined || patch.storeStock !== undefined))
      ) {
        void fetchItemsApi().then(setItems).catch(() => {});
        if (patch.unitCost !== undefined || patch.name !== undefined || patch.uom !== undefined) {
          void fetchBomsApi().then(setBoms).catch(() => {});
        }
      }
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) {
        setApiStatus('offline');
      }
      const message = getBackendErrorMessage(err, 'Failed to update item');
      setApiError(message);
      void refreshFromBackend();
      return { ok: false, error: message };
    }
  };

  const deleteMasterItem = async (itemId: string): Promise<{ ok: boolean; error?: string }> => {
    const previous = items;
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    setBoms((prev) => prev.filter((b) => b.targetItemId !== itemId));
    try {
      await deleteMasterItemApi(itemId);
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) {
        setApiStatus('offline');
      }
      const message = getBackendErrorMessage(err, 'Failed to remove item');
      setApiError(message);
      setItems(previous);
      return { ok: false, error: message };
    }
  };

  const addRecipeBom = async (bom: RecipeBom): Promise<{ ok: boolean; error?: string }> => {
    const previous = boms;
    setBoms((prev) => [bom, ...prev.filter((b) => b.targetItemId !== bom.targetItemId)]);
    try {
      const saved = await createBomApi(bom);
      setBoms((prev) => [saved, ...prev.filter((b) => b.id !== saved.id && b.targetItemId !== saved.targetItemId)]);
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) {
        setApiStatus('offline');
      }
      const message = getBackendErrorMessage(err, 'Failed to save BOM recipe');
      setApiError(message);
      setBoms(previous);
      return { ok: false, error: message };
    }
  };

  const deleteRecipeBom = async (bomId: string): Promise<{ ok: boolean; error?: string }> => {
    const previous = boms;
    setBoms((prev) => prev.filter((b) => b.id !== bomId));
    try {
      await deleteBomApi(bomId);
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) {
        setApiStatus('offline');
      }
      const message = getBackendErrorMessage(err, 'Failed to delete BOM recipe');
      setApiError(message);
      setBoms(previous);
      return { ok: false, error: message };
    }
  };

  const addPurchaseInvoice = async (
    invoice: PurchaseInvoice
  ): Promise<{ ok: boolean; error?: string }> => {
    setPurchases((prev) => [invoice, ...prev]);
    setItems((prev) =>
      prev.map((item) => {
        const line = invoice.items.find((l) => l.itemId === item.id);
        if (!line) return item;
        return {
          ...item,
          storeStock: Math.round((item.storeStock + line.qty) * 100) / 100,
          ...(item.type === 'FINISHED_MENU'
            ? { counterStock: Math.round(((item.counterStock ?? 0) + line.qty) * 100) / 100 }
            : {}),
          ...(line.rate > 0 ? { unitCost: line.rate } : {}),
          ...(line.wRate && line.wRate > 0 ? { wholesaleRate: line.wRate } : {}),
          ...(line.sRate && line.sRate > 0 ? { sellingPrice: line.sRate } : {}),
          ...(line.mrp && line.mrp > 0 ? { mrp: line.mrp } : {}),
          ...(line.batchCode ? { batchCode: line.batchCode } : {}),
        };
      })
    );
    try {
      const saved = await createPurchaseApi(invoice);
      setPurchases((prev) => prev.map((p) => (p.id === invoice.id ? saved : p)));
      setApiStatus('online');
      setApiError(null);
      void fetchItemsApi().then(setItems).catch(() => {});
      void fetchBomsApi().then(setBoms).catch(() => {});
      void refreshStockTransactions();
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to save purchase GRN');
      setApiError(message);
      void refreshFromBackend();
      return { ok: false, error: message };
    }
  };

  const updatePurchaseInvoice = async (
    invoiceId: string,
    invoice: PurchaseInvoice
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await updatePurchaseApi(invoiceId, invoice);
      setPurchases((prev) => prev.map((p) => (p.id === invoiceId ? saved : p)));
      setApiStatus('online');
      setApiError(null);
      void fetchItemsApi().then(setItems).catch(() => {});
      void fetchBomsApi().then(setBoms).catch(() => {});
      void refreshStockTransactions();
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to update purchase invoice');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const deletePurchaseInvoice = async (
    invoiceId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      await deletePurchaseApi(invoiceId);
      setPurchases((prev) => prev.filter((p) => p.id !== invoiceId));
      setApiStatus('online');
      setApiError(null);
      void fetchItemsApi().then(setItems).catch(() => {});
      void fetchBomsApi().then(setBoms).catch(() => {});
      void refreshStockTransactions();
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to delete purchase invoice');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const markPurchasePaid = (invoiceId: string) => {
    setPurchases((prev) =>
      prev.map((p) => (p.id === invoiceId ? { ...p, paymentStatus: 'PAID' } : p))
    );
    markPurchasePaidApi(invoiceId)
      .then(() => {
        setApiStatus('online');
        setApiError(null);
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
        }
        setApiError(getBackendErrorMessage(err, 'Failed to update invoice payment'));
        void refreshFromBackend();
      });
  };

  const createProductionBatch = async (
    batch: ProductionBatch & { finish?: boolean }
  ): Promise<{ ok: boolean; error?: string }> => {
    setBatches((prev) => [batch, ...prev]);
    setItems((prev) =>
      prev.map((item) => {
        const issued = batch.issuedMaterials.find((m) => m.itemId === item.id);
        if (!issued) return item;
        return {
          ...item,
          storeStock: Math.max(0, Math.round((item.storeStock - issued.grossWeight) * 100) / 100),
        };
      })
    );
    try {
      const saved = await createProductionBatchApi(batch);
      setBatches((prev) => prev.map((b) => (b.id === batch.id ? saved : b)));
      setApiStatus('online');
      setApiError(null);
      void fetchItemsApi().then(setItems).catch(() => {});
      void fetchBomsApi().then(setBoms).catch(() => {});
      void refreshStockTransactions();
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to start production batch');
      setApiError(message);
      void refreshFromBackend();
      return { ok: false, error: message };
    }
  };

  const updateProductionBatch = async (
    batchId: string,
    patch: Partial<ProductionBatch> & { finish?: boolean }
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await updateProductionBatchApi(batchId, patch);
      setBatches((prev) => prev.map((b) => (b.id === batchId ? saved : b)));
      setApiStatus('online');
      setApiError(null);
      void fetchItemsApi().then(setItems).catch(() => {});
      void fetchBomsApi().then(setBoms).catch(() => {});
      void refreshStockTransactions();
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to update production batch');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const updateBatchOutcome = async (
    batchId: string,
    payload: { itemId: string; addedQty: number; finish?: boolean }
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await updateBatchOutcomeApi(batchId, payload);
      setBatches((prev) => prev.map((b) => (b.id === batchId ? saved : b)));
      setApiStatus('online');
      setApiError(null);
      void fetchItemsApi().then(setItems).catch(() => {});
      void fetchBomsApi().then(setBoms).catch(() => {});
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to update batch outcome');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const deleteProductionBatch = async (
    batchId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      await deleteProductionBatchApi(batchId);
      setBatches((prev) => prev.filter((b) => b.id !== batchId));
      setApiStatus('online');
      setApiError(null);
      void fetchItemsApi().then(setItems).catch(() => {});
      void fetchBomsApi().then(setBoms).catch(() => {});
      void refreshStockTransactions();
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to delete production batch');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const completeProductionBatch = (batchId: string, actualOutput: number) => {
    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== batchId) return b;
        const varianceQty = actualOutput - b.plannedQty;
        const actualYieldPct =
          b.plannedQty > 0 ? Math.round((actualOutput / b.plannedQty) * b.expectedYieldPct * 10) / 10 : 0;
        const variancePct = b.plannedQty > 0 ? Math.abs(varianceQty) / b.plannedQty : 0;
        const varianceFlag = variancePct >= 0.1 ? 'CRITICAL' : variancePct >= 0.05 ? 'WARNING' : 'OK';
        return {
          ...b,
          actualOutputQty: actualOutput,
          actualYieldPct,
          varianceQty,
          varianceFlag,
          status: 'COMPLETED',
        };
      })
    );
    completeProductionBatchApi(batchId, actualOutput)
      .then((saved) => {
        setBatches((prev) => prev.map((b) => (b.id === batchId ? saved : b)));
        setApiStatus('online');
        setApiError(null);
        void fetchItemsApi().then(setItems).catch(() => {});
        void fetchBomsApi().then(setBoms).catch(() => {});
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
        }
        setApiError(getBackendErrorMessage(err, 'Failed to complete batch'));
        void refreshFromBackend();
      });
  };

  const dispatchBatchToCounter = (batchId: string) => {
    const targetBatch = batches.find((b) => b.id === batchId);
    if (!targetBatch) return;

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setBatches((prev) =>
      prev.map((b) =>
        b.id === batchId ? { ...b, status: 'DISPATCHED', dispatchedAt: nowTime } : b
      )
    );

    const qtyToAdd = targetBatch.actualOutputQty || targetBatch.plannedQty;
    setItems((prev) =>
      prev.map((item) =>
        item.id === targetBatch.targetItemId
          ? {
              ...item,
              counterStock: Math.round(((item.counterStock ?? 0) + qtyToAdd) * 100) / 100,
              isActive: true,
            }
          : item
      )
    );
    dispatchBatchApi(batchId)
      .then(() => {
        setApiStatus('online');
        setApiError(null);
        void fetchItemsApi().then(setItems).catch(() => {});
        void fetchBomsApi().then(setBoms).catch(() => {});
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
        }
        setApiError(getBackendErrorMessage(err, 'Failed to dispatch batch'));
        void refreshFromBackend();
      });
  };

  const syncBiometricDevices = () => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newLog: BiometricLog = {
      id: `BIO-${Date.now().toString().slice(-4)}`,
      empCode: 'RF-1031',
      empName: 'Manikandan R.',
      department: 'Service/Counter',
      terminalName: 'Front Counter Face-01',
      punchTime: nowTime,
      punchType: 'IN',
      mode: 'FACE',
      verified: true,
    };
    setBiometricLogs((prev) => [newLog, ...prev]);
    setEmployees((prev) =>
      prev.map((e) =>
        e.empCode === 'RF-1031' ? { ...e, todayStatus: 'PRESENT', punchIn: nowTime } : e
      )
    );
  };

  const updateLeaveStatus = (leaveId: string, status: 'APPROVED' | 'REJECTED') => {
    setLeaves((prev) => prev.map((l) => (l.id === leaveId ? { ...l, status } : l)));
  };

  const addExpenseVoucher = (voucher: ExpenseVoucher) => {
    setExpenses((prev) => [voucher, ...prev]);
    createExpenseApi(voucher)
      .then((saved) => {
        setExpenses((prev) => prev.map((e) => (e.id === voucher.id ? saved : e)));
        setApiStatus('online');
        setApiError(null);
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
        }
        setApiError(getBackendErrorMessage(err, 'Failed to save expense voucher'));
        void refreshFromBackend();
      });
  };

  const approveExpenseVoucher = (voucherId: string) => {
    setExpenses((prev) =>
      prev.map((e) => (e.id === voucherId ? { ...e, approvalStatus: 'APPROVED' as const } : e))
    );
    approveExpenseApi(voucherId)
      .then((saved) => {
        setExpenses((prev) => prev.map((e) => (e.id === voucherId ? saved : e)));
        setApiStatus('online');
        setApiError(null);
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
        }
        setApiError(getBackendErrorMessage(err, 'Failed to approve expense voucher'));
        void refreshFromBackend();
      });
  };

  const updateExpenseVoucher = async (
    voucherId: string,
    patch: Partial<ExpenseVoucher>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await updateExpenseApi(voucherId, patch);
      setExpenses((prev) => prev.map((e) => (e.id === voucherId ? saved : e)));
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      const msg = getBackendErrorMessage(err, 'Failed to update expense voucher');
      return { ok: false, error: msg };
    }
  };

  const deleteExpenseVoucher = async (
    voucherId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      await deleteExpenseApi(voucherId);
      setExpenses((prev) => prev.filter((e) => e.id !== voucherId));
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      const msg = getBackendErrorMessage(err, 'Failed to delete expense voucher');
      return { ok: false, error: msg };
    }
  };

  const addMasterCategory = async (
    payload: Omit<MasterCategory, 'id'>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await createCategoryApi(payload);
      setCategories((prev) => [...prev, saved]);
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to save category');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const updateMasterCategory = async (
    id: string,
    patch: Partial<MasterCategory>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await updateCategoryApi(id, patch);
      setCategories((prev) => prev.map((c) => (c.id === id ? saved : c)));
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to update category');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const toggleMasterCategory = async (id: string, isActive: boolean) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, isActive } : c)));
    try {
      const saved = await updateCategoryApi(id, { isActive });
      setCategories((prev) => prev.map((c) => (c.id === id ? saved : c)));
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      setApiError(getBackendErrorMessage(err, 'Failed to update category'));
      void refreshFromBackend();
    }
  };

  const deleteMasterCategory = async (id: string) => {
    const prev = categories;
    setCategories((cur) => cur.filter((c) => c.id !== id));
    try {
      await deleteCategoryApi(id);
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      setApiError(getBackendErrorMessage(err, 'Failed to delete category'));
      setCategories(prev);
    }
  };

  const addMasterUnit = async (
    payload: Omit<MasterUnit, 'id'>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await createUnitApi(payload);
      setUnits((prev) => [...prev, saved]);
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to save unit');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const updateMasterUnit = async (
    id: string,
    patch: Partial<MasterUnit>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await updateUnitApi(id, patch);
      setUnits((prev) => prev.map((u) => (u.id === id ? saved : u)));
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to update unit');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const toggleMasterUnit = async (id: string, isActive: boolean) => {
    setUnits((prev) => prev.map((u) => (u.id === id ? { ...u, isActive } : u)));
    try {
      const saved = await updateUnitApi(id, { isActive });
      setUnits((prev) => prev.map((u) => (u.id === id ? saved : u)));
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      setApiError(getBackendErrorMessage(err, 'Failed to update unit'));
      void refreshFromBackend();
    }
  };

  const deleteMasterUnit = async (id: string) => {
    const prev = units;
    setUnits((cur) => cur.filter((u) => u.id !== id));
    try {
      await deleteUnitApi(id);
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      setApiError(getBackendErrorMessage(err, 'Failed to delete unit'));
      setUnits(prev);
    }
  };

  const addGstSlab = async (
    payload: Omit<MasterGstSlab, 'id'>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await createGstSlabApi(payload);
      setGstSlabs((prev) => [...prev, saved].sort((a, b) => a.ratePct - b.ratePct));
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to save GST slab');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const updateGstSlab = async (
    id: string,
    patch: Partial<MasterGstSlab>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await updateGstSlabApi(id, patch);
      setGstSlabs((prev) => prev.map((g) => (g.id === id ? saved : g)));
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to update GST slab');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const toggleGstSlab = async (id: string, isActive: boolean) => {
    setGstSlabs((prev) => prev.map((g) => (g.id === id ? { ...g, isActive } : g)));
    try {
      const saved = await updateGstSlabApi(id, { isActive });
      setGstSlabs((prev) => prev.map((g) => (g.id === id ? saved : g)));
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      setApiError(getBackendErrorMessage(err, 'Failed to update GST slab'));
      void refreshFromBackend();
    }
  };

  const deleteGstSlab = async (id: string) => {
    const prev = gstSlabs;
    setGstSlabs((cur) => cur.filter((g) => g.id !== id));
    try {
      await deleteGstSlabApi(id);
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      setApiError(getBackendErrorMessage(err, 'Failed to delete GST slab'));
      setGstSlabs(prev);
    }
  };

  const addMasterSupplier = async (
    payload: Omit<MasterSupplier, 'id'>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await createSupplierApi(payload);
      setSuppliers((prev) => [...prev, saved].sort((a, b) => a.name.localeCompare(b.name)));
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to save supplier');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const updateMasterSupplier = async (
    id: string,
    patch: Partial<MasterSupplier>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const saved = await updateSupplierApi(id, patch);
      setSuppliers((prev) =>
        prev.map((s) => (s.id === id ? saved : s)).sort((a, b) => a.name.localeCompare(b.name))
      );
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      const message = getBackendErrorMessage(err, 'Failed to update supplier');
      setApiError(message);
      return { ok: false, error: message };
    }
  };

  const toggleMasterSupplier = async (id: string, isActive: boolean) => {
    setSuppliers((prev) => prev.map((s) => (s.id === id ? { ...s, isActive } : s)));
    try {
      const saved = await updateSupplierApi(id, { isActive });
      setSuppliers((prev) => prev.map((s) => (s.id === id ? saved : s)));
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      setApiError(getBackendErrorMessage(err, 'Failed to update supplier'));
      void refreshFromBackend();
    }
  };

  const deleteMasterSupplier = async (id: string) => {
    const prev = suppliers;
    setSuppliers((cur) => cur.filter((s) => s.id !== id));
    try {
      await deleteSupplierApi(id);
    } catch (err) {
      if (isNetworkFailure(err)) setApiStatus('offline');
      setApiError(getBackendErrorMessage(err, 'Failed to delete supplier'));
      setSuppliers(prev);
    }
  };

  const reconcilePettyCash = (id: string) => {
    setPettyCash((prev) => prev.map((p) => (p.id === id ? { ...p, reconciled: true } : p)));
  };

  const financialSummary = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'VOIDED');
    const posRevenue = Math.round(
      validOrders.reduce((s, o) => s + Math.max(0, o.subtotal - (o.discount ?? 0)), 0)
    );

    const rawMaterialCost = Math.round(
      validOrders.reduce((sum, ord) => {
        return (
          sum +
          ord.items.reduce((itemSum, line) => {
            const item = items.find((i) => i.id === line.itemId);
            return itemSum + (item ? item.unitCost * line.qty : 0);
          }, 0)
        );
      }, 0)
    );

    const wastageCost = Math.round(
      batches.reduce(
        (sum, b) =>
          sum +
          b.issuedMaterials.reduce((ms, m) => {
            const unitCost = m.grossWeight > 0 ? m.cost / m.grossWeight : 0;
            return ms + m.trimWastage * unitCost;
          }, 0),
        0
      )
    );

    const operationalExpenses = Math.round(
      expenses.reduce((s, e) => s + e.amount, 0)
    );

    const netProfit = posRevenue - (rawMaterialCost + wastageCost + operationalExpenses);
    const foodCostPct =
      posRevenue > 0
        ? Math.round(((rawMaterialCost + wastageCost) / posRevenue) * 1000) / 10
        : 0;

    return {
      posRevenue,
      rawMaterialCost,
      wastageCost,
      operationalExpenses,
      netProfit,
      foodCostPct,
      ordersCount: validOrders.length,
    };
  }, [orders, items, batches, expenses]);

  return (
    <ErpContext.Provider
      value={{
        portalId,
        activePortal,
        effectiveAllowedSections,
        switchPortal,
        isAuthenticated,
        login,
        logout,
        apiStatus,
        lastSyncedAt,
        apiError,
        clearApiError: () => setApiError(null),
        refreshFromBackend,
        activeRole,
        roleDef,
        setActiveRole,
        activeSection,
        setActiveSection,
        selectedTableNumber,
        setSelectedTableNumber,
        tables,
        freeTable,
        items,
        boms,
        purchases,
        batches,
        orders,
        employees,
        biometricLogs,
        leaves,
        expenses,
        categories,
        units,
        gstSlabs,
        suppliers,
        stockTransactions,
        refreshStockTransactions,
        pettyCash,
        lastOrderToken,
        clearLastOrderToken: () => setLastOrderToken(null),
        placePosOrder,
        updatePosOrder,
        updateOrderStatus,
        voidPosOrder,
        addMasterItem,
        updateMasterItem,
        deleteMasterItem,
        addRecipeBom,
        deleteRecipeBom,
        addPurchaseInvoice,
        updatePurchaseInvoice,
        deletePurchaseInvoice,
        markPurchasePaid,
        createProductionBatch,
        updateProductionBatch,
        updateBatchOutcome,
        deleteProductionBatch,
        completeProductionBatch,
        dispatchBatchToCounter,
        syncBiometricDevices,
        updateLeaveStatus,
        addExpenseVoucher,
        updateExpenseVoucher,
        approveExpenseVoucher,
        deleteExpenseVoucher,
        addMasterCategory,
        updateMasterCategory,
        toggleMasterCategory,
        deleteMasterCategory,
        addMasterUnit,
        updateMasterUnit,
        toggleMasterUnit,
        deleteMasterUnit,
        addGstSlab,
        updateGstSlab,
        toggleGstSlab,
        deleteGstSlab,
        addMasterSupplier,
        updateMasterSupplier,
        toggleMasterSupplier,
        deleteMasterSupplier,
        reconcilePettyCash,
        financialSummary,
      }}
    >
      {children}
    </ErpContext.Provider>
  );
};

export const useErp = () => {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used within ErpProvider');
  return ctx;
};

