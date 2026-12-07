import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle,
  CheckCircle2,
  Download,
  Edit,
  FileCheck2,
  Maximize,
  Minimize,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { ExpenseCategory, ExpenseVoucher } from '../types/erp';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Transport Charges',
  'Loading & Unloading Wages',
  'Commercial LPG',
  'Electricity / EB',
  'Water Tanker',
  'Diesel / Generator',
  'Housekeeping',
  'Equipment Maintenance',
  'Rent',
  'Petty Cash',
  'Others',
];

const getExpenseModeBadgeClass = (mode: ExpenseVoucher['paymentMode']) =>
  mode === 'CASH'
    ? 'bg-emerald-50 text-emerald-700'
    : mode === 'UPI'
      ? 'bg-orange-50 text-[#FF6B2B]'
      : 'bg-blue-50 text-blue-700';

type ExpenseViewFilter = 'ALL' | 'GRN_CHARGES' | 'OVERHEADS' | 'PETTY_CASH';

export const ExpensesPage: React.FC = () => {
  const {
    expenses,
    pettyCash,
    addExpenseVoucher,
    updateExpenseVoucher,
    approveExpenseVoucher,
    deleteExpenseVoucher,
    reconcilePettyCash,
    roleDef,
  } = useErp();

  const todayIso = () => new Date().toISOString().slice(0, 10);

  // Split Form State (Pos-Suite360 ExpenseEntry.tsx parity)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expenseDate, setExpenseDate] = useState<string>(todayIso());
  const [category, setCategory] = useState<ExpenseCategory>('Transport Charges');
  const [amount, setAmount] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'BANK'>('CASH');
  const [description, setDescription] = useState('');
  const [hasReceiptImage, setHasReceiptImage] = useState(true);
  const [formError, setFormError] = useState('');

  // History Filters (Pos-Suite360 ExpenseList.tsx parity)
  const [viewFilter, setViewFilter] = useState<ExpenseViewFilter>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullTable, setIsFullTable] = useState(false);

  const isGrnCharge = (cat: ExpenseCategory) =>
    cat === 'Transport Charges' || cat === 'Loading & Unloading Wages';

  const resetForm = () => {
    setFormError('');
    setEditingId(null);
    setExpenseDate(todayIso());
    setCategory('Transport Charges');
    setAmount('');
    setPaymentMode('CASH');
    setDescription('');
    setHasReceiptImage(true);
  };

  const handleSaveExpense = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError('');
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setFormError('Enter a valid expense amount greater than 0.');
      return;
    }

    if (editingId) {
      const res = await updateExpenseVoucher(editingId, {
        date: expenseDate || todayIso(),
        category,
        description: description.trim() || `${category} payment`,
        amount: numAmount,
        paymentMode,
        hasReceiptImage,
      });
      if (!res.ok) {
        setFormError(res.error ?? 'Failed to update expense voucher.');
        return;
      }
      resetForm();
      return;
    }

    const newVoucher: ExpenseVoucher = {
      id: `EXP-${Date.now().toString().slice(-4)}`,
      voucherNo: `VCH-${Math.floor(2706 + Math.random() * 900)}`,
      date: expenseDate || todayIso(),
      category,
      description: description.trim() || `${category} payment`,
      amount: numAmount,
      paymentMode,
      paidBy: roleDef.personName,
      hasReceiptImage,
      approvalStatus: 'PENDING',
    };
    addExpenseVoucher(newVoucher);
    resetForm();
  };

  // F10 keyboard save shortcut (Pos-Suite360 parity)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F10') {
        e.preventDefault();
        void handleSaveExpense();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleEdit = (exp: ExpenseVoucher) => {
    setIsFullTable(false);
    setFormError('');
    setEditingId(exp.id);
    setExpenseDate(exp.date.slice(0, 10));
    setCategory(exp.category);
    setAmount(String(exp.amount));
    setPaymentMode(exp.paymentMode);
    setDescription(exp.description);
    setHasReceiptImage(exp.hasReceiptImage);
  };

  const handleDelete = async (exp: ExpenseVoucher) => {
    if (!window.confirm(`Delete expense voucher ${exp.voucherNo} (₹${exp.amount})?`)) return;
    await deleteExpenseVoucher(exp.id);
    if (editingId === exp.id) resetForm();
  };

  const setQuickDate = (preset: 'TODAY' | 'MONTH' | 'ALL') => {
    const now = todayIso();
    if (preset === 'TODAY') {
      setStartDate(now);
      setEndDate(now);
    } else if (preset === 'MONTH') {
      setStartDate(`${now.slice(0, 8)}01`);
      setEndDate(now);
    } else {
      setStartDate('');
      setEndDate('');
    }
  };

  const summary = useMemo(() => {
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const transportWages = expenses
      .filter((e) => isGrnCharge(e.category))
      .reduce((s, e) => s + e.amount, 0);
    const overheads = total - transportWages;
    const pendingCount = expenses.filter((e) => e.approvalStatus === 'PENDING').length;
    return { total, transportWages, overheads, pendingCount };
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((exp) => {
      if (viewFilter === 'GRN_CHARGES' && !isGrnCharge(exp.category)) return false;
      if (viewFilter === 'OVERHEADS' && isGrnCharge(exp.category)) return false;
      if (categoryFilter && exp.category !== categoryFilter) return false;
      const d = exp.date.slice(0, 10);
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      if (!q) return true;
      return (
        exp.voucherNo.toLowerCase().includes(q) ||
        exp.category.toLowerCase().includes(q) ||
        exp.description.toLowerCase().includes(q) ||
        exp.paidBy.toLowerCase().includes(q)
      );
    });
  }, [expenses, viewFilter, categoryFilter, startDate, endDate, searchQuery]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((s, e) => s + e.amount, 0),
    [filteredExpenses]
  );

  const handleExportCsv = () => {
    const headers = ['S.No', 'Date', 'Voucher No', 'Category', 'Description', 'Mode', 'Paid By', 'Amount', 'Status'];
    const rows = filteredExpenses.map((e, i) => [
      i + 1,
      e.date,
      e.voucherNo,
      e.category,
      `"${e.description.replace(/"/g, '""')}"`,
      e.paymentMode,
      e.paidBy,
      e.amount.toFixed(2),
      e.approvalStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Expenses_Ledger_${todayIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-none border border-[#E5E7EB] bg-white px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Expenses Ledger</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Daily expenses entry, GRN transport/unloading charges, date-wise history filter &amp; petty cash reconciliation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-emerald-600" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600" />
            Print
          </button>
        </div>
      </div>

      {/* Symmetric 3-Card KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Total Expenses
          </p>
          <p className="mt-1.5 text-2xl font-black text-slate-900 tabular-nums">
            ₹{summary.total.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">{expenses.length} vouchers logged</p>
        </div>

        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Transport &amp; Wages
          </p>
          <p className="mt-1.5 text-2xl font-black text-[#FF6B2B] tabular-nums">
            ₹{summary.transportWages.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Purchase delivery &amp; unloading</p>
        </div>

        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Overheads &amp; Utilities
          </p>
          <p className="mt-1.5 text-2xl font-black text-slate-900 tabular-nums">
            ₹{summary.overheads.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {summary.pendingCount > 0
              ? `${summary.pendingCount} pending approval`
              : 'All vouchers approved'}
          </p>
        </div>
      </div>

      {/* POS-Suite360 2-Column Split Layout: Log/Edit Expense + Filterable Ledger */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Left Column: LOG / EDIT EXPENSE FORM */}
        {!isFullTable && (
          <div className="flex flex-col overflow-hidden rounded-none border border-[#E5E7EB] bg-white shadow-2xs xl:col-span-1">
            <div className="flex items-center justify-between bg-[#111827] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-[#FF6B2B]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider">
                  {editingId ? 'Edit Expense' : 'Log New Expense'}
                </h3>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold hover:bg-white/25"
                >
                  New
                </button>
              )}
            </div>

            <form onSubmit={(e) => void handleSaveExpense(e)} className="flex flex-col gap-3 p-4 text-xs">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-1 block font-bold text-slate-800">Expense Date *</label>
                <input
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-800">Expense Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-800">Amount (₹) *</label>
                  <input
                    type="number"
                    min={0.01}
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-right text-xs font-black text-slate-900 tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-800">Payment Mode *</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as 'CASH' | 'UPI' | 'BANK')}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                  >
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK">Bank Transfer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-800">Notes / Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., Tempo delivery charges or 2 x LPG cylinders"
                  className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={hasReceiptImage}
                  onChange={(e) => setHasReceiptImage(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-[#FF6B2B]"
                />
                Bill / Receipt attached
              </label>

              <button
                type="submit"
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B2B] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#E5581C]"
              >
                <CheckCircle className="h-4 w-4" />
                {editingId ? 'UPDATE EXPENSE' : 'SAVE EXPENSE (F10)'}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-500 py-2 text-xs font-bold text-white transition hover:bg-slate-600"
                >
                  CANCEL EDIT
                </button>
              )}
            </form>
          </div>
        )}

        {/* Right Column: EXPENSE LEDGER & HISTORY */}
        <div
          className={`${isFullTable ? 'xl:col-span-3' : 'xl:col-span-2'} flex flex-col overflow-hidden rounded-none border border-[#E5E7EB] bg-white shadow-2xs`}
        >
          {/* Tabs + Full-Table Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: `All (${expenses.length})` },
                  { id: 'GRN_CHARGES', label: 'Transport & Wages' },
                  { id: 'OVERHEADS', label: 'Overheads' },
                  { id: 'PETTY_CASH', label: `Petty Cash (${pettyCash.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    viewFilter === tab.id
                      ? 'bg-[#111827] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsFullTable((v) => !v)}
              className="hidden items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 transition hover:border-[#FF6B2B] hover:text-[#FF6B2B] xl:inline-flex"
            >
              {isFullTable ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
              <span>{isFullTable ? 'Show Form' : 'Full Ledger'}</span>
            </button>
          </div>

          {viewFilter === 'PETTY_CASH' ? (
            <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
              {pettyCash.map((pc) => (
                <div
                  key={pc.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111827] text-white">
                        <Wallet className="h-4 w-4 text-[#FF6B2B]" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">{pc.holderName}</p>
                        <p className="text-[11px] text-slate-500">
                          {pc.role} · {pc.issuedDate}
                        </p>
                      </div>
                    </div>
                    {pc.reconciled ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Reconciled
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => reconcilePettyCash(pc.id)}
                        className="rounded-lg bg-[#111827] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-slate-800"
                      >
                        Reconcile
                      </button>
                    )}
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Advance</span>
                      <p className="mt-0.5 font-extrabold text-slate-900 tabular-nums">
                        ₹{pc.openingAdvance.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Vouchers</span>
                      <p className="mt-0.5 font-extrabold text-slate-900 tabular-nums">
                        ₹{pc.vouchersSubmitted.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Balance</span>
                      <p className="mt-0.5 font-black text-[#FF6B2B] tabular-nums">
                        ₹{pc.balanceInHand.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Date Range + Category + Quick Presets Filter Bar (Pos-Suite360 ExpenseList parity) */}
              <div className="space-y-2.5 border-b border-slate-100 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setQuickDate('TODAY')}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2B] hover:text-[#FF6B2B]"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickDate('MONTH')}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2B] hover:text-[#FF6B2B]"
                    >
                      This Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickDate('ALL')}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2B] hover:text-[#FF6B2B]"
                    >
                      All Dates
                    </button>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search voucher, category or staff..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-7 pl-8 text-xs font-medium text-slate-800 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400">From Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-[#FF5A1F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400">To Date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-[#FF5A1F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400">Category</label>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:border-[#FF5A1F] focus:outline-none"
                    >
                      <option value="">All Categories</option>
                      {EXPENSE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => {
                        setStartDate('');
                        setEndDate('');
                        setCategoryFilter('');
                        setSearchQuery('');
                      }}
                      className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Reset Filters
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="w-9 px-3 py-2.5 text-center">#</th>
                      <th className="px-3 py-2.5">Voucher &amp; Date</th>
                      <th className="px-3 py-2.5">Category</th>
                      <th className="px-3 py-2.5">Description</th>
                      <th className="px-3 py-2.5">Mode</th>
                      <th className="px-3 py-2.5 text-right">Amount</th>
                      <th className="px-3 py-2.5 text-center">Status</th>
                      <th className="w-24 px-3 py-2.5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {filteredExpenses.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-10 text-center text-xs text-slate-400">
                          No expense vouchers matching your filter.
                        </td>
                      </tr>
                    ) : (
                      filteredExpenses.map((exp, idx) => {
                        const chargeBadge = isGrnCharge(exp.category);
                        return (
                          <tr key={exp.id} className="transition hover:bg-orange-50/30">
                            <td className="px-3 py-3 text-center font-bold text-slate-400 tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="px-3 py-3 align-top">
                              <p className="font-mono text-xs font-bold text-slate-900">
                                {exp.voucherNo}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                                {exp.date}
                              </p>
                            </td>
                            <td className="px-3 py-3 align-top">
                              <span
                                className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                                  chargeBadge
                                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                                    : 'border-slate-200 bg-slate-100 text-slate-700'
                                }`}
                              >
                                {exp.category}
                              </span>
                            </td>
                            <td className="px-3 py-3 align-top">
                              <p className="font-semibold text-slate-800">{exp.description}</p>
                              <p className="mt-0.5 text-[11px] text-slate-400">By {exp.paidBy}</p>
                            </td>
                            <td className="px-3 py-3 align-top">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide ${getExpenseModeBadgeClass(exp.paymentMode)}`}
                                >
                                  {exp.paymentMode}
                                </span>
                                {exp.hasReceiptImage && (
                                  <span
                                    title="Bill / Receipt Attached"
                                    className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700"
                                  >
                                    <FileCheck2 className="h-3 w-3" />
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right align-top text-xs font-black text-slate-900 tabular-nums">
                              ₹{exp.amount.toLocaleString('en-IN')}
                            </td>
                            <td className="px-3 py-3 text-center align-top">
                              {exp.approvalStatus === 'APPROVED' ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Approved
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => approveExpenseVoucher(exp.id)}
                                  className="rounded-lg bg-[#111827] px-2.5 py-1 text-[10px] font-bold text-white transition hover:bg-slate-800"
                                >
                                  Approve
                                </button>
                              )}
                            </td>
                            <td className="px-3 py-3 text-center align-top">
                              <div className="flex justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleEdit(exp)}
                                  title="Edit Expense"
                                  className="rounded border border-slate-300 p-1 text-slate-700 transition hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-white"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(exp)}
                                  title="Delete Expense"
                                  className="rounded border border-[#EF4444] p-1 text-[#EF4444] transition hover:bg-[#EF4444] hover:text-white"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Footer Total Summary (Pos-Suite360 ExpenseList parity) */}
              <div className="flex items-center justify-between border-t border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3 text-xs">
                <span className="font-extrabold uppercase tracking-wider text-slate-700">
                  Total Expenses ({filteredExpenses.length} Records)
                </span>
                <span className="text-sm font-black text-[#FF6B2B] tabular-nums">
                  ₹{filteredTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
