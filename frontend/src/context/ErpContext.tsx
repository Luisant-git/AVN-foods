import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  completeProductionBatchApi,
  createBomApi,
  createMasterItemApi,
  createOrderApi,
  createProductionBatchApi,
  createPurchaseApi,
  deleteBomApi,
  deleteMasterItemApi,
  dispatchBatchApi,
  fetchBomsApi,
  fetchItemsApi,
  fetchOrdersApi,
  fetchProductionBatchesApi,
  fetchPurchasesApi,
  loginStaff,
  markPurchasePaidApi,
  setApiToken,
  updateMasterItemApi,
  updateOrderStatusApi,
  voidOrderApi,
} from '../lib/api';
import {
  INITIAL_BATCHES,
  INITIAL_BIOMETRIC_LOGS,
  INITIAL_BOMS,
  INITIAL_EMPLOYEES,
  INITIAL_EXPENSES,
  INITIAL_ITEMS,
  INITIAL_LEAVES,
  INITIAL_ORDERS,
  INITIAL_PETTY_CASH,
  INITIAL_PURCHASES,
  INITIAL_TABLES,
  ROLE_DEFINITIONS,
} from '../data/mockData';
import {
  BiometricLog,
  DiningTable,
  Employee,
  ExpenseVoucher,
  LeaveRequest,
  MasterItem,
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
  UserRole,
} from '../types/erp';

const STORAGE_KEYS = {
  token: 'avn_auth_token',
  auth: 'avn_is_authenticated',
  role: 'avn_active_role',
  section: 'avn_active_section',
} as const;

interface NewOrderPayload {
  orderType: OrderChannel;
  paymentMode: 'UPI' | 'CASH' | 'CARD';
  tableNumber?: number;
  customerName?: string;
  customerPhone?: string;
  items: PosOrderItem[];
}

export type ApiConnectionStatus = 'connecting' | 'online' | 'offline';

interface LoginCredentials {
  email?: string;
  password?: string;
}

interface ErpContextValue {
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
  pettyCash: PettyCashAdvance[];
  lastOrderToken: PosOrder | null;
  clearLastOrderToken: () => void;
  placePosOrder: (payload: NewOrderPayload) => PosOrder;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  voidPosOrder: (orderId: string, reason: string, managerPin?: string) => Promise<{ ok: boolean; error?: string }>;
  addMasterItem: (item: MasterItem) => Promise<{ ok: boolean; error?: string }>;
  updateMasterItem: (
    itemId: string,
    patch: Partial<{
      name: string;
      description: string;
      portionSummary: string;
      category: string;
      storeStock: number;
      counterStock: number;
      unitCost: number;
      sellingPrice: number;
      imageUrl: string;
      isBestseller: boolean;
      isVeg: boolean;
      isActive: boolean;
    }>
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteMasterItem: (itemId: string) => Promise<{ ok: boolean; error?: string }>;
  addRecipeBom: (bom: RecipeBom) => Promise<{ ok: boolean; error?: string }>;
  deleteRecipeBom: (bomId: string) => Promise<{ ok: boolean; error?: string }>;
  addPurchaseInvoice: (invoice: PurchaseInvoice) => void;
  markPurchasePaid: (invoiceId: string) => void;
  createProductionBatch: (batch: ProductionBatch) => void;
  completeProductionBatch: (batchId: string, actualOutput: number) => void;
  dispatchBatchToCounter: (batchId: string) => void;
  syncBiometricDevices: () => void;
  updateLeaveStatus: (leaveId: string, status: 'APPROVED' | 'REJECTED') => void;
  addExpenseVoucher: (voucher: ExpenseVoucher) => void;
  approveExpenseVoucher: (voucherId: string) => void;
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

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.auth) === 'true';
    } catch {
      return false;
    }
  });
  const [activeRole, setActiveRoleState] = useState<UserRole>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.role) as UserRole | null;
      return saved && ROLE_DEFINITIONS.some((r) => r.id === saved) ? saved : 'SUPER_ADMIN';
    } catch {
      return 'SUPER_ADMIN';
    }
  });
  const [activeSection, setActiveSectionState] = useState<NavSection>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.section) as NavSection | null;
      return saved || 'overview';
    } catch {
      return 'overview';
    }
  });
  const [selectedTableNumber, setSelectedTableNumber] = useState<number | null>(1);
  const [tables, setTables] = useState<DiningTable[]>(INITIAL_TABLES);
  const [items, setItems] = useState<MasterItem[]>(INITIAL_ITEMS);
  const [boms, setBoms] = useState<RecipeBom[]>(INITIAL_BOMS);
  const [purchases, setPurchases] = useState<PurchaseInvoice[]>(INITIAL_PURCHASES);
  const [batches, setBatches] = useState<ProductionBatch[]>(INITIAL_BATCHES);
  const [orders, setOrders] = useState<PosOrder[]>(INITIAL_ORDERS);
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [biometricLogs, setBiometricLogs] = useState<BiometricLog[]>(INITIAL_BIOMETRIC_LOGS);
  const [leaves, setLeaves] = useState<LeaveRequest[]>(INITIAL_LEAVES);
  const [expenses, setExpenses] = useState<ExpenseVoucher[]>(INITIAL_EXPENSES);
  const [pettyCash, setPettyCash] = useState<PettyCashAdvance[]>(INITIAL_PETTY_CASH);
  const [tokenCounter, setTokenCounter] = useState<number>(106);
  const [lastOrderToken, setLastOrderToken] = useState<PosOrder | null>(null);
  const [apiStatus, setApiStatus] = useState<ApiConnectionStatus>('connecting');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const syncInFlightRef = useRef(false);

  const setActiveSection = useCallback((section: NavSection) => {
    setActiveSectionState(section);
    try {
      localStorage.setItem(STORAGE_KEYS.section, section);
    } catch {
      // ignore storage failure
    }
  }, []);

  const refreshFromBackend = useCallback(async () => {
    if (syncInFlightRef.current) return;
    syncInFlightRef.current = true;
    try {
      const [remoteItems, remoteBoms, remoteOrders, remoteBatches, remotePurchases] =
        await Promise.all([
          fetchItemsApi(),
          fetchBomsApi(),
          fetchOrdersApi(),
          fetchProductionBatchesApi(),
          fetchPurchasesApi(),
        ]);
      setItems(remoteItems);
      setBoms(remoteBoms);
      setOrders(remoteOrders);
      setBatches(remoteBatches);
      setPurchases(remotePurchases);
      const maxToken = remoteOrders.reduce((max, o) => {
        const num = Number(o.tokenNo.replace(/\D/g, '')) || 0;
        return Math.max(max, num);
      }, 105);
      setTokenCounter(maxToken + 1);
      setApiStatus('online');
      setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err) {
      setApiStatus('offline');
      if (!isNetworkFailure(err) && err instanceof Error) {
        setApiError(err.message);
      }
    } finally {
      syncInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    try {
      const savedToken = localStorage.getItem(STORAGE_KEYS.token);
      if (savedToken) setApiToken(savedToken);
    } catch {
      // ignore storage failure
    }
    if (isAuthenticated) {
      void refreshFromBackend();
    }
  }, [isAuthenticated, refreshFromBackend]);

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

  const setActiveRole = (role: UserRole) => {
    setActiveRoleState(role);
    try {
      localStorage.setItem(STORAGE_KEYS.role, role);
    } catch {
      // ignore storage failure
    }
    const nextRoleDef = ROLE_DEFINITIONS.find((r) => r.id === role);
    if (nextRoleDef && !nextRoleDef.allowedSections.includes(activeSection)) {
      setActiveSection(nextRoleDef.allowedSections[0]);
    }
    loginStaff(role)
      .then((res) => {
        setApiToken(res.token);
        try {
          localStorage.setItem(STORAGE_KEYS.token, res.token);
        } catch {
          // ignore
        }
      })
      .catch(() => {
        // Offline mode continues cleanly
      });
  };

  const login = async (
    role?: UserRole,
    initialSection?: NavSection,
    credentials?: LoginCredentials
  ): Promise<{ ok: boolean; error?: string }> => {
    const targetRole = role ?? activeRole;
    const applyAuthenticatedSession = () => {
      setActiveRoleState(targetRole);
      const nextRoleDef = ROLE_DEFINITIONS.find((r) => r.id === targetRole);
      const targetSection =
        initialSection ?? (nextRoleDef ? nextRoleDef.allowedSections[0] : 'overview');
      setActiveSection(targetSection);
      setIsAuthenticated(true);
      try {
        localStorage.setItem(STORAGE_KEYS.auth, 'true');
        localStorage.setItem(STORAGE_KEYS.role, targetRole);
        localStorage.setItem(STORAGE_KEYS.section, targetSection);
      } catch {
        // ignore storage error
      }
    };

    try {
      const res = await loginStaff(
        credentials?.email
          ? { email: credentials.email, role: targetRole, password: credentials.password }
          : { role: targetRole, password: credentials?.password }
      );
      setApiToken(res.token);
      try {
        localStorage.setItem(STORAGE_KEYS.token, res.token);
      } catch {
        // ignore
      }
      setApiStatus('online');
      setApiError(null);
      applyAuthenticatedSession();
      void refreshFromBackend();
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) {
        // Offline demo fallback when backend is not reachable
        setApiStatus('offline');
        applyAuthenticatedSession();
        return { ok: true };
      }
      const message = err instanceof Error ? err.message : 'Unable to sign in';
      return { ok: false, error: message };
    }
  };

  const logout = () => {
    setApiToken(null);
    setIsAuthenticated(false);
    try {
      localStorage.removeItem(STORAGE_KEYS.token);
      localStorage.removeItem(STORAGE_KEYS.auth);
    } catch {
      // ignore
    }
  };

  const placePosOrder = (payload: NewOrderPayload): PosOrder => {
    const subtotal = payload.items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const gstTotal = payload.items.reduce((sum, i) => sum + (i.price * i.qty * i.gstPct) / 100, 0);
    const grandTotal = Math.round((subtotal + gstTotal) * 100) / 100;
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
      paymentMode: payload.paymentMode,
      status: 'PREPARING',
      cashierName: payload.customerName
        ? `Self-Service (${payload.customerName})`
        : roleDef.personName,
      items: payload.items,
      subtotal,
      gstTotal: Math.round(gstTotal * 100) / 100,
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

    // Real-time automated deduction of finished counter stock
    setItems((prev) =>
      prev.map((item) => {
        const ordered = payload.items.find((o) => o.itemId === item.id);
        if (!ordered) return item;
        const nextCounter = Math.max(0, (item.counterStock ?? item.storeStock) - ordered.qty);
        return {
          ...item,
          counterStock: nextCounter,
          storeStock: Math.max(0, item.storeStock - ordered.qty),
        };
      })
    );

    setLastOrderToken(newOrder);

    createOrderApi({
      orderType: payload.orderType,
      paymentMode: payload.paymentMode,
      tableNumber: payload.tableNumber,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      cashierName: newOrder.cashierName,
      items: payload.items,
    })
      .then((saved) => {
        setOrders((prev) => prev.map((o) => (o.id === newOrder.id ? saved : o)));
        setLastOrderToken((curr) => (curr?.id === newOrder.id ? saved : curr));
        setApiStatus('online');
        setApiError(null);
        void fetchItemsApi().then(setItems).catch(() => {});
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
          return;
        }
        setApiError(err instanceof Error ? err.message : 'Failed to save order to backend');
      });

    return newOrder;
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
            return;
          }
          setApiError(err instanceof Error ? err.message : 'Failed to update KOT status');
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
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: 'VOIDED', voidReason: reason } : o))
        );
        setItems((prev) =>
          prev.map((item) => {
            const ordered = target.items.find((o) => o.itemId === item.id);
            if (!ordered) return item;
            return {
              ...item,
              counterStock: (item.counterStock ?? 0) + ordered.qty,
              storeStock: item.storeStock + ordered.qty,
            };
          })
        );
        return { ok: true };
      }
      const message = err instanceof Error ? err.message : 'Failed to void KOT order';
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
        return { ok: true };
      }
      const message = err instanceof Error ? err.message : 'Failed to create item';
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
      setApiStatus('online');
      setApiError(null);
      return { ok: true };
    } catch (err) {
      if (isNetworkFailure(err)) {
        setApiStatus('offline');
        return { ok: true };
      }
      const message = err instanceof Error ? err.message : 'Failed to update item';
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
        return { ok: true };
      }
      const message = err instanceof Error ? err.message : 'Failed to remove item';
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
        return { ok: true };
      }
      const message = err instanceof Error ? err.message : 'Failed to save BOM recipe';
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
        return { ok: true };
      }
      const message = err instanceof Error ? err.message : 'Failed to delete BOM recipe';
      setApiError(message);
      setBoms(previous);
      return { ok: false, error: message };
    }
  };

  const addPurchaseInvoice = (invoice: PurchaseInvoice) => {
    setPurchases((prev) => [invoice, ...prev]);
    // Update store stock (and counter stock for direct-bought menu items) on GRN entry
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
          unitCost: line.rate,
        };
      })
    );
    createPurchaseApi(invoice)
      .then(() => {
        setApiStatus('online');
        setApiError(null);
        void fetchItemsApi().then(setItems).catch(() => {});
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
          return;
        }
        setApiError(err instanceof Error ? err.message : 'Failed to save purchase GRN');
        void refreshFromBackend();
      });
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
          return;
        }
        setApiError(err instanceof Error ? err.message : 'Failed to update invoice payment');
        void refreshFromBackend();
      });
  };

  const createProductionBatch = (batch: ProductionBatch) => {
    setBatches((prev) => [batch, ...prev]);
    // Deduct issued raw materials from central store stock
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
    createProductionBatchApi(batch)
      .then(() => {
        setApiStatus('online');
        setApiError(null);
        void fetchItemsApi().then(setItems).catch(() => {});
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
          return;
        }
        setApiError(err instanceof Error ? err.message : 'Failed to start production batch');
        void refreshFromBackend();
      });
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
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
          return;
        }
        setApiError(err instanceof Error ? err.message : 'Failed to complete batch');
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
              counterStock: (item.counterStock ?? 0) + qtyToAdd,
              storeStock: item.storeStock + qtyToAdd,
            }
          : item
      )
    );
    dispatchBatchApi(batchId)
      .then(() => {
        setApiStatus('online');
        setApiError(null);
        void fetchItemsApi().then(setItems).catch(() => {});
      })
      .catch((err) => {
        if (isNetworkFailure(err)) {
          setApiStatus('offline');
          return;
        }
        setApiError(err instanceof Error ? err.message : 'Failed to dispatch batch');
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
  };

  const approveExpenseVoucher = (voucherId: string) => {
    setExpenses((prev) =>
      prev.map((e) => (e.id === voucherId ? { ...e, approvalStatus: 'APPROVED' } : e))
    );
  };

  const reconcilePettyCash = (id: string) => {
    setPettyCash((prev) => prev.map((p) => (p.id === id ? { ...p, reconciled: true } : p)));
  };

  const financialSummary = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'VOIDED');
    // Combine live orders with baseline day shift revenue for realistic daily P&L view
    const liveSales = validOrders.reduce((s, o) => s + o.subtotal, 0);
    const baselineShiftRevenue = 46850;
    const posRevenue = Math.round(baselineShiftRevenue + liveSales);

    const liveCogs = validOrders.reduce((sum, ord) => {
      return (
        sum +
        ord.items.reduce((itemSum, line) => {
          const item = items.find((i) => i.id === line.itemId);
          return itemSum + (item ? item.unitCost * line.qty : 0);
        }, 0)
      );
    }, 0);
    const rawMaterialCost = Math.round(15420 + liveCogs);

    const wastageCost = Math.round(
      batches.reduce(
        (sum, b) =>
          sum +
          b.issuedMaterials.reduce((ms, m) => {
            const unitCost = m.grossWeight > 0 ? m.cost / m.grossWeight : 0;
            return ms + m.trimWastage * unitCost;
          }, 0),
        0
      ) + 1140
    );

    const operationalExpenses = expenses
      .filter((e) => e.date === '2026-11-27')
      .reduce((s, e) => s + e.amount, 0);

    const netProfit = posRevenue - (rawMaterialCost + wastageCost + operationalExpenses);
    const foodCostPct = posRevenue > 0 ? Math.round(((rawMaterialCost + wastageCost) / posRevenue) * 1000) / 10 : 0;

    return {
      posRevenue,
      rawMaterialCost,
      wastageCost,
      operationalExpenses,
      netProfit,
      foodCostPct,
      ordersCount: 284 + validOrders.length,
    };
  }, [orders, items, batches, expenses]);

  return (
    <ErpContext.Provider
      value={{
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
        pettyCash,
        lastOrderToken,
        clearLastOrderToken: () => setLastOrderToken(null),
        placePosOrder,
        updateOrderStatus,
        voidPosOrder,
        addMasterItem,
        updateMasterItem,
        deleteMasterItem,
        addRecipeBom,
        deleteRecipeBom,
        addPurchaseInvoice,
        markPurchasePaid,
        createProductionBatch,
        completeProductionBatch,
        dispatchBatchToCounter,
        syncBiometricDevices,
        updateLeaveStatus,
        addExpenseVoucher,
        approveExpenseVoucher,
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

