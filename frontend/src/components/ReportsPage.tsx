import React, { useState } from 'react';
import { BarChart3, Clock, Download, FileSpreadsheet } from 'lucide-react';
import { useErp } from '../context/ErpContext';

type ReportTab = 'PRODUCTION' | 'SALES' | 'ATTENDANCE' | 'EXPENSE_PL';

export const ReportsPage: React.FC = () => {
  const { batches, items, employees, expenses, financialSummary } = useErp();
  const [tab, setTab] = useState<ReportTab>('PRODUCTION');

  const menuItems = items.filter((i) => i.type === 'FINISHED_MENU');

  const peakHours = [
    { hour: '08:00 AM', orders: 62, revenue: 6840 },
    { hour: '10:00 AM', orders: 48, revenue: 5120 },
    { hour: '01:00 PM', orders: 114, revenue: 18950 },
    { hour: '04:00 PM', orders: 39, revenue: 3420 },
    { hour: '08:00 PM', orders: 86, revenue: 13100 },
  ];
  const maxPeak = Math.max(...peakHours.map((p) => p.revenue));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Key Reports & Analytics</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Consumption & wastage, item-wise margin & peak hours, biometric attendance, and consolidated P&amp;L.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" />
          Export / Print Report
        </button>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'PRODUCTION', label: 'Inventory, Wastage & Yield' },
            { id: 'SALES', label: 'Sales, Margin & Peak Hours' },
            { id: 'ATTENDANCE', label: 'Biometric Attendance' },
            { id: 'EXPENSE_PL', label: 'Category Expense & P&L' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === t.id
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'PRODUCTION' && (
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileSpreadsheet className="h-4 w-4 text-[#FF5A1F]" />
            Daily Raw Material Consumption, Trim-Loss & Yield Variance
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400">
                  <th className="pb-3">Batch</th>
                  <th className="pb-3">Item</th>
                  <th className="pb-3 text-right">Planned</th>
                  <th className="pb-3 text-right">Actual</th>
                  <th className="pb-3 text-right">Yield %</th>
                  <th className="pb-3 text-right">Variance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 font-bold text-slate-800">{b.batchCode}</td>
                    <td className="py-3 text-slate-700">{b.targetItemName}</td>
                    <td className="py-3 text-right tabular-nums">
                      {b.plannedQty} {b.unit}
                    </td>
                    <td className="py-3 text-right font-bold tabular-nums">
                      {b.actualOutputQty || '—'} {b.unit}
                    </td>
                    <td className="py-3 text-right tabular-nums">
                      {b.actualYieldPct ? `${b.actualYieldPct}%` : 'In Progress'}
                    </td>
                    <td className="py-3 text-right">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          b.varianceFlag === 'CRITICAL'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {b.varianceQty} {b.unit}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'SALES' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BarChart3 className="h-4 w-4 text-[#FF5A1F]" />
              Item-Wise Margin & Food Cost %
            </h3>
            <div className="mt-4 space-y-3">
              {menuItems.slice(0, 6).map((item) => {
                const price = item.sellingPrice ?? 1;
                const fcPct = Math.round((item.unitCost / price) * 100);
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-slate-800">{item.name}</span>
                      <span className="font-semibold text-slate-600 tabular-nums">
                        Cost ₹{item.unitCost} / Sell ₹{price} ({fcPct}% FC)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#FF5A1F]"
                        style={{ width: `${Math.min(100, 100 - fcPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Clock className="h-4 w-4 text-emerald-600" />
              Peak Hour Order & Revenue Trends
            </h3>
            <div className="mt-5 space-y-3.5">
              {peakHours.map((ph) => (
                <div key={ph.hour} className="flex items-center gap-3 text-xs">
                  <span className="w-18 font-bold text-slate-600 tabular-nums">{ph.hour}</span>
                  <div className="flex-1">
                    <div className="h-6 overflow-hidden rounded-lg bg-slate-100">
                      <div
                        className="flex h-full items-center rounded-lg bg-emerald-500 px-2 text-[10px] font-bold text-white"
                        style={{ width: `${Math.round((ph.revenue / maxPeak) * 100)}%` }}
                      >
                        {ph.orders} orders
                      </div>
                    </div>
                  </div>
                  <span className="w-20 text-right font-extrabold text-slate-900 tabular-nums">
                    ₹{ph.revenue.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'ATTENDANCE' && (
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <h3 className="text-sm font-bold text-slate-900">Daily Biometric Attendance Summary</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400">
                  <th className="pb-3">Emp Code</th>
                  <th className="pb-3">Staff Name</th>
                  <th className="pb-3">Department</th>
                  <th className="pb-3">Terminal</th>
                  <th className="pb-3">Punch In</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((e) => (
                  <tr key={e.id}>
                    <td className="py-3 font-bold text-slate-700">{e.empCode}</td>
                    <td className="py-3 font-bold text-slate-900">{e.name}</td>
                    <td className="py-3 text-slate-600">{e.department}</td>
                    <td className="py-3 text-slate-500">{e.biometricTerminal ?? '—'}</td>
                    <td className="py-3 font-semibold tabular-nums">{e.punchIn ?? '—'}</td>
                    <td className="py-3 text-right font-bold">{e.todayStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'EXPENSE_PL' && (
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <h3 className="text-sm font-bold text-slate-900">
            Category-Wise Overheads & Consolidated P&amp;L Statement
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-xs">
              <p className="font-bold uppercase tracking-wider text-slate-400">
                Operational Expense Breakdown
              </p>
              {expenses.map((ex) => (
                <div key={ex.id} className="flex justify-between py-1">
                  <span className="text-slate-700">
                    {ex.category} ({ex.date})
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    ₹{ex.amount.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 text-xs">
              <p className="font-bold uppercase tracking-wider text-emerald-700">
                Consolidated Daily P&amp;L Summary
              </p>
              <div className="flex justify-between">
                <span>POS Gross Sales (Excl. GST)</span>
                <span className="font-bold tabular-nums">
                  ₹{financialSummary.posRevenue.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Less: Raw Material COGS</span>
                <span className="tabular-nums">
                  -₹{financialSummary.rawMaterialCost.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-rose-700">
                <span>Less: Production Trim / Wastage</span>
                <span className="tabular-nums">
                  -₹{financialSummary.wastageCost.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-amber-800">
                <span>Less: Daily Overheads</span>
                <span className="tabular-nums">
                  -₹{financialSummary.operationalExpenses.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between border-t border-emerald-200 pt-2.5 text-sm font-black text-emerald-900">
                <span>True Net Profit</span>
                <span className="tabular-nums">
                  ₹{financialSummary.netProfit.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

