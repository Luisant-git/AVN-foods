import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileCheck2,
  Plus,
  Receipt,
  Search,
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
];

type ExpenseViewFilter = 'ALL' | 'GRN_CHARGES' | 'OVERHEADS' | 'PETTY_CASH';

export const ExpensesPage: React.FC = () => {
  const {
    expenses,
    pettyCash,
    addExpenseVoucher,
    approveExpenseVoucher,
    reconcilePettyCash,
    roleDef,
  } = useErp();

  const [showModal, setShowModal] = useState(false);
  const [viewFilter, setViewFilter] = useState<ExpenseViewFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Transport Charges');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState(500);
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'BANK'>('CASH');
  const [hasReceiptImage, setHasReceiptImage] = useState(true);

  const isGrnCharge = (cat: ExpenseCategory) =>
    cat === 'Transport Charges' || cat === 'Loading & Unloading Wages';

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
      if (!q) return true;
      return (
        exp.voucherNo.toLowerCase().includes(q) ||
        exp.category.toLowerCase().includes(q) ||
        exp.description.toLowerCase().includes(q) ||
        exp.paidBy.toLowerCase().includes(q)
      );
    });
  }, [expenses, viewFilter, searchQuery]);

  const handleAddVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    const newVoucher: ExpenseVoucher = {
      id: `EXP-${Date.now().toString().slice(-4)}`,
      voucherNo: `VCH-${Math.floor(2706 + Math.random() * 900)}`,
      date: new Date().toISOString().slice(0, 10),
      category,
      description: description.trim() || `${category} payment`,
      amount: Math.max(1, Number(amount) || 0),
      paymentMode,
      paidBy: roleDef.personName,
      hasReceiptImage,
      approvalStatus: 'PENDING',
    };
    addExpenseVoucher(newVoucher);
    setShowModal(false);
    setDescription('');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-none border border-[#E5E7EB] bg-white px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Expenses Ledger</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Transport charges, unloading wages from GRN purchases, utility bills &amp; petty cash.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B2B] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#E5581C]"
        >
          <Plus className="h-4 w-4" />
          Log Expense
        </button>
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
          <p className="mt-1.5 text-2xl font-black text-amber-700 tabular-nums">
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

      {/* Clean Enterprise Ledger Card */}
      <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white">
        {/* Filter Pills + Search Bar */}
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: `All (${expenses.length})` },
                { id: 'GRN_CHARGES', label: 'Transport & Wages' },
                { id: 'OVERHEADS', label: 'Overheads & Utilities' },
                { id: 'PETTY_CASH', label: `Petty Cash (${pettyCash.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewFilter(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  viewFilter === tab.id
                    ? 'bg-[#111827] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {viewFilter !== 'PETTY_CASH' && (
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search voucher, category or staff..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-8 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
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
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                      <Wallet className="h-4 w-4" />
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
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Voucher</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-400">
                      No expense vouchers matching your filter.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => {
                    const chargeBadge = isGrnCharge(exp.category);
                    return (
                      <tr key={exp.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 align-top">
                          <p className="font-mono text-xs font-bold text-slate-900">
                            {exp.voucherNo}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                            {exp.date}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <span
                            className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                              chargeBadge
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-slate-200 bg-slate-100 text-slate-700'
                            }`}
                          >
                            {exp.category}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <p className="font-semibold text-slate-800">{exp.description}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">By {exp.paidBy}</p>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex items-center gap-2">
                            <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700">
                              {exp.paymentMode}
                            </span>
                            {exp.hasReceiptImage && (
                              <span
                                title="Bill / Receipt Attached"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"
                              >
                                <FileCheck2 className="h-3.5 w-3.5" />
                                Bill
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right align-top text-xs font-black text-slate-900 tabular-nums">
                          ₹{exp.amount.toLocaleString('en-IN')}
                        </td>
                        <td className="px-5 py-3.5 text-right align-top">
                          {exp.approvalStatus === 'APPROVED' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" />
                              Approved
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => approveExpenseVoucher(exp.id)}
                              className="rounded-lg bg-[#111827] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-slate-800"
                            >
                              Approve
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Log Expense Voucher Modal */}
      {showModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleAddVoucher}
            className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-[#FF6B2B]" />
                <h3 className="text-sm font-extrabold text-slate-900">Log Expense Voucher</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700">Expense Head</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-900 focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700">Description / Reference</label>
                <input
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., Tempo delivery charges or 2 x Gas cylinders"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-900 focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700">Amount (₹)</label>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 tabular-nums focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as 'CASH' | 'UPI' | 'BANK')}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-900 focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
                  >
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK">Bank Transfer</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={hasReceiptImage}
                  onChange={(e) => setHasReceiptImage(e.target.checked)}
                  className="rounded accent-[#FF6B2B]"
                />
                Bill / Receipt attached
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF6B2B] px-4 py-2 text-xs font-bold text-white hover:bg-[#E5581C]"
              >
                Save Voucher
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
