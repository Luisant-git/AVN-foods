import React, { useState } from 'react';
import { CheckCircle2, Image, Plus, Receipt, Wallet } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { ExpenseCategory, ExpenseVoucher } from '../types/erp';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Commercial LPG',
  'Electricity / EB',
  'Water Tanker',
  'Diesel / Generator',
  'Housekeeping',
  'Equipment Maintenance',
  'Rent',
  'Petty Cash',
];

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
  const [category, setCategory] = useState<ExpenseCategory>('Commercial LPG');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState(1850);
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'BANK'>('UPI');
  const [hasReceiptImage, setHasReceiptImage] = useState(true);

  const handleAddVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    const newVoucher: ExpenseVoucher = {
      id: `EXP-${Date.now().toString().slice(-4)}`,
      voucherNo: `VCH-${Math.floor(2706 + Math.random() * 90)}`,
      date: '2026-11-27',
      category,
      description: description || `${category} operational payment`,
      amount,
      paymentMode,
      paidBy: roleDef.personName,
      hasReceiptImage,
      approvalStatus: 'PENDING',
    };
    addExpenseVoucher(newVoucher);
    setShowModal(false);
    setDescription('');
  };

  const todayExpensesTotal = expenses
    .filter((e) => e.date === '2026-11-27')
    .reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Operational Expenses & Petty Cash Reconciliation
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Log Commercial LPG, EB bills, water tankers, maintenance vouchers, and track supervisor cash advances.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A1F] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-orange-500/20 hover:bg-[#E54D16]"
        >
          <Plus className="h-4 w-4" />
          Log Expense Voucher
        </button>
      </div>

      {/* Petty Cash Advances */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">Today&apos;s Overhead Spend</span>
          <p className="mt-2 text-2xl font-black text-slate-900 tabular-nums">
            ₹{todayExpensesTotal.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-500">Deducted directly in True Net Profit</p>
        </div>

        {pettyCash.map((pc) => (
          <div
            key={pc.id}
            className="flex flex-col justify-between rounded-none border border-[#E5E7EB] bg-white p-5"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <Wallet className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">{pc.holderName}</p>
                  <p className="text-[11px] text-slate-400">Petty Cash · {pc.role}</p>
                </div>
              </div>
              {pc.reconciled ? (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  Reconciled
                </span>
              ) : (
                <button
                  onClick={() => reconcilePettyCash(pc.id)}
                  className="rounded-lg bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-slate-800"
                >
                  Reconcile
                </button>
              )}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px]">
              <div>
                <span className="text-slate-400">Advance</span>
                <p className="font-bold text-slate-800 tabular-nums">₹{pc.openingAdvance}</p>
              </div>
              <div>
                <span className="text-slate-400">Vouchers</span>
                <p className="font-bold text-slate-800 tabular-nums">₹{pc.vouchersSubmitted}</p>
              </div>
              <div>
                <span className="text-slate-400">Balance</span>
                <p className="font-extrabold text-[#FF5A1F] tabular-nums">₹{pc.balanceInHand}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Vouchers Table */}
      <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
        <h3 className="mb-4 text-sm font-bold text-slate-900">Expense Vouchers & Bills</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400">
                <th className="pb-3">Voucher & Date</th>
                <th className="pb-3">Expense Head</th>
                <th className="pb-3">Description</th>
                <th className="pb-3">Mode & Receipt</th>
                <th className="pb-3 text-right">Amount</th>
                <th className="pb-3 text-right">Approval</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/70">
                  <td className="py-3">
                    <p className="font-bold text-slate-900">{exp.voucherNo}</p>
                    <p className="text-[11px] text-slate-400">{exp.date}</p>
                  </td>
                  <td className="py-3">
                    <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-[#FF5A1F]">
                      {exp.category}
                    </span>
                  </td>
                  <td className="py-3 text-slate-700">
                    <p className="font-medium">{exp.description}</p>
                    <p className="text-[11px] text-slate-400">Paid by {exp.paidBy}</p>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {exp.paymentMode}
                      </span>
                      {exp.hasReceiptImage ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600">
                          <Image className="h-3.5 w-3.5" />
                          Bill Attached
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">No bill</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 text-right font-extrabold text-slate-900 tabular-nums">
                    ₹{exp.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 text-right">
                    {exp.approvalStatus === 'APPROVED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Approved
                      </span>
                    ) : (
                      <button
                        onClick={() => approveExpenseVoucher(exp.id)}
                        className="rounded-xl bg-slate-900 px-3 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
                      >
                        Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Voucher Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <form onSubmit={handleAddVoucher} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-[#FF5A1F]" />
              <h3 className="text-base font-extrabold text-slate-900">Log Operational Expense</h3>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Expense Head</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700">Description / Vendor Note</label>
                <input
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., 2 x Commercial Gas Cylinders"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Amount (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as 'CASH' | 'UPI' | 'BANK')}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  >
                    <option value="UPI">UPI</option>
                    <option value="CASH">Cash</option>
                    <option value="BANK">Bank Transfer</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={hasReceiptImage}
                  onChange={(e) => setHasReceiptImage(e.target.checked)}
                  className="rounded accent-[#FF5A1F]"
                />
                Bill / Receipt photo verified & attached
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-bold text-white"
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

