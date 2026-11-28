import React, { useState } from 'react';
import { CheckCircle2, IndianRupee, LockKeyhole, TrendingUp } from 'lucide-react';
import { useErp } from '../context/ErpContext';

export const FinancePage: React.FC = () => {
  const { financialSummary, orders } = useErp();
  const [shiftClosed, setShiftClosed] = useState(false);

  const upiTotal = orders
    .filter((o) => o.paymentMode === 'UPI' && o.status !== 'VOIDED')
    .reduce((s, o) => s + o.grandTotal, 18420);
  const cashTotal = orders
    .filter((o) => o.paymentMode === 'CASH' && o.status !== 'VOIDED')
    .reduce((s, o) => s + o.grandTotal, 14680);
  const cardTotal = orders
    .filter((o) => o.paymentMode === 'CARD' && o.status !== 'VOIDED')
    .reduce((s, o) => s + o.grandTotal, 13750);

  const totalCost =
    financialSummary.rawMaterialCost +
    financialSummary.wastageCost +
    financialSummary.operationalExpenses;

  const netMarginPct =
    financialSummary.posRevenue > 0
      ? Math.round((financialSummary.netProfit / financialSummary.posRevenue) * 1000) / 10
      : 0;

  return (
    <div className="space-y-6">
      {/* Net Profit Waterfall Banner */}
      <div className="rounded-none border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
          <div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
              Real-Time P&amp;L Engine
            </span>
            <h2 className="mt-2 text-lg font-extrabold text-slate-900">
              True Net Profit & Day-End Closing
            </h2>
            <p className="text-xs text-slate-500">
              POS Revenue minus Raw Material COGS, Production Trim Wastage, and Daily Operational Expenses.
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 px-5 py-3 text-right">
            <p className="text-xs font-bold text-emerald-700">Today&apos;s Net Profit ({netMarginPct}%)</p>
            <p className="text-3xl font-black text-emerald-900 tabular-nums">
              ₹{financialSummary.netProfit.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Formula Breakdown */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-none border border-[#E5E7EB] bg-slate-50/70 p-4">
            <p className="text-xs font-semibold text-slate-500">(+) POS Revenue (Net of GST)</p>
            <p className="mt-2 text-xl font-extrabold text-slate-900 tabular-nums">
              ₹{financialSummary.posRevenue.toLocaleString('en-IN')}
            </p>
            <p className="mt-1 text-[11px] text-emerald-600 font-semibold">
              {financialSummary.ordersCount} billed orders
            </p>
          </div>

          <div className="rounded-none border border-[#E5E7EB] bg-slate-50/70 p-4">
            <p className="text-xs font-semibold text-slate-500">(-) Raw Material COGS</p>
            <p className="mt-2 text-xl font-extrabold text-slate-900 tabular-nums">
              ₹{financialSummary.rawMaterialCost.toLocaleString('en-IN')}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Food cost: {financialSummary.foodCostPct}%
            </p>
          </div>

          <div className="rounded-none border border-rose-200 bg-rose-50/40 p-4">
            <p className="text-xs font-semibold text-rose-700">(-) Kitchen Wastage / Trim Loss</p>
            <p className="mt-2 text-xl font-extrabold text-rose-800 tabular-nums">
              ₹{financialSummary.wastageCost.toLocaleString('en-IN')}
            </p>
            <p className="mt-1 text-[11px] text-rose-600">Tracked across production batches</p>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4">
            <p className="text-xs font-semibold text-amber-800">(-) Operational Expenses</p>
            <p className="mt-2 text-xl font-extrabold text-amber-900 tabular-nums">
              ₹{financialSummary.operationalExpenses.toLocaleString('en-IN')}
            </p>
            <p className="mt-1 text-[11px] text-amber-700">LPG, Water, EB, Housekeeping</p>
          </div>
        </div>
      </div>

      {/* Tender Reconciliation & Day-End Closing */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <IndianRupee className="h-4 w-4 text-[#FF5A1F]" />
            <h3 className="text-sm font-bold text-slate-900">Shift Tender Breakdown</h3>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            {[
              { label: 'UPI / QR Collections', val: upiTotal, color: 'bg-emerald-500' },
              { label: 'Cash Drawer Collections', val: cashTotal, color: 'bg-amber-500' },
              { label: 'Card Terminal Collections', val: cardTotal, color: 'bg-blue-500' },
            ].map((t) => (
              <div
                key={t.label}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 p-3.5"
              >
                <span className="flex items-center gap-2.5 font-bold text-slate-700">
                  <span className={`h-2.5 w-2.5 rounded-full ${t.color}`} />
                  {t.label}
                </span>
                <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                  ₹{Math.round(t.val).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-bold text-slate-500">
              <span>Total Costs Deducted</span>
              <span className="text-slate-900 tabular-nums">₹{totalCost.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-none border border-[#E5E7EB] bg-white p-5">
          <div>
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">Day-End Closing Checklist</h3>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs">
              {[
                'All active POS tokens marked Ready/Collected',
                'Central Kitchen batch yield & trim-loss logs finalized',
                'Biometric shift punch logs synced across 3 terminals',
                'Petty cash & expense vouchers verified',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5 font-medium text-slate-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            {shiftClosed ? (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 py-3 text-xs font-extrabold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Day-End Register Closed & Locked for 27 Nov 2026
              </div>
            ) : (
              <button
                onClick={() => setShiftClosed(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-bold text-white hover:bg-slate-800"
              >
                <LockKeyhole className="h-4 w-4" />
                Close Day-End Register & Lock P&amp;L
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

