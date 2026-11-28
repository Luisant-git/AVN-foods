import React, { createContext, useContext, useMemo, useState } from 'react';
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

interface NewOrderPayload {
  orderType: OrderChannel;
  paymentMode: 'UPI' | 'CASH' | 'CARD';
  tableNumber?: number;
  customerName?: string;
  customerPhone?: string;
  items: PosOrderItem[];
}

interface ErpContextValue {
  isAuthenticated: boolean;
  login: (role?: UserRole, initialSection?: NavSection) => void;
  logout: () => void;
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
  voidPosOrder: (orderId: string, reason: string) => void;
  addMasterItem: (item: MasterItem) => void;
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

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [activeRole, setActiveRoleState] = useState<UserRole>('SUPER_ADMIN');
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [selectedTableNumber, setSelectedTableNumber] = useState<number | null>(1);
  const [tables, setTables] = useState<DiningTable[]>(INITIAL_TABLES);
  const [items, setItems] = useState<MasterItem[]>(INITIAL_ITEMS);
  const [boms] = useState<RecipeBom[]>(INITIAL_BOMS);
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

  const roleDef = useMemo(
    () => ROLE_DEFINITIONS.find((r) => r.id === activeRole) ?? ROLE_DEFINITIONS[0],
    [activeRole]
  );

  const setActiveRole = (role: UserRole) => {
    setActiveRoleState(role);
    const nextRoleDef = ROLE_DEFINITIONS.find((r) => r.id === role);
    if (nextRoleDef && !nextRoleDef.allowedSections.includes(activeSection)) {
      setActiveSection(nextRoleDef.allowedSections[0]);
    }
  };

  const login = (role?: UserRole, initialSection?: NavSection) => {
    const targetRole = role ?? activeRole;
    setActiveRoleState(targetRole);
    const nextRoleDef = ROLE_DEFINITIONS.find((r) => r.id === targetRole);
    if (initialSection) {
      setActiveSection(initialSection);
    } else if (nextRoleDef) {
      setActiveSection(nextRoleDef.allowedSections[0]);
    }
    setIsAuthenticated(true);
  };

  const logout = () => {
    setIsAuthenticated(false);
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
  };

  const voidPosOrder = (orderId: string, reason: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status === 'VOIDED') return;

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'VOIDED', voidReason: reason } : o))
    );

    // Restore stock when voided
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
  };

  const addMasterItem = (item: MasterItem) => {
    setItems((prev) => [item, ...prev]);
  };

  const addPurchaseInvoice = (invoice: PurchaseInvoice) => {
    setPurchases((prev) => [invoice, ...prev]);
    // Update store stock on GRN entry
    setItems((prev) =>
      prev.map((item) => {
        const line = invoice.items.find((l) => l.itemId === item.id);
        if (!line) return item;
        return {
          ...item,
          storeStock: Math.round((item.storeStock + line.qty) * 100) / 100,
          unitCost: line.rate,
        };
      })
    );
  };

  const markPurchasePaid = (invoiceId: string) => {
    setPurchases((prev) =>
      prev.map((p) => (p.id === invoiceId ? { ...p, paymentStatus: 'PAID' } : p))
    );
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

