import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Download,
  FileSpreadsheet,
  IndianRupee,
  Layers,
  Receipt,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';

type ReportTab = 'PRODUCTION' | 'SALES' | 'EXPENSE_PL';
type PeriodFilter = 'ALL' | 'TODAY';

function formatHourLabel(hour24: number): string {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(h12).padStart(2, '0')}:00 ${period}`;
}

export const ReportsPage: React.FC = () => {
  const { batches, items, orders, expenses } = useErp();
  const [tab, setTab] = useState<ReportTab>('PRODUCTION');
  const [period, setPeriod] = useState<PeriodFilter>('ALL');

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayStr = new Date().toDateString();

  const filteredOrders = useMemo(() => {
    const valid = orders.filter((o) => o.status !== 'VOIDED');
    if (period === 'ALL') return valid;
    return valid.filter((o) => new Date(o.createdAt).toDateString() === todayStr);
  }, [orders, period, todayStr]);

  const filteredBatches = useMemo(() => {
    if (period === 'ALL') return batches;
    return batches.filter((b) => {
      const dateVal = b.productionDate?.slice(0, 10);
      return dateVal === todayIso;
    });
  }, [batches, period, todayIso]);

  const filteredExpenses = useMemo(() => {
    if (period === 'ALL') return expenses;
    return expenses.filter((e) => e.date.slice(0, 10) === todayIso);
  }, [expenses, period, todayIso]);

  // Dynamic Inventory, Wastage & Yield metrics
  const inventoryStats = useMemo(() => {
    const storeValuation = items.reduce((sum, i) => sum + i.storeStock * i.unitCost, 0);
    const totalBatchMaterialCost = filteredBatches.reduce(
      (sum, b) => sum + b.issuedMaterials.reduce((ms, m) => ms + m.cost, 0),
      0
    );
    const totalTrimWastageQty = filteredBatches.reduce(
      (sum, b) => sum + b.issuedMaterials.reduce((ms, m) => ms + m.trimWastage, 0),
      0
    );
    const totalWastageCost = filteredBatches.reduce(
      (sum, b) =>
        sum +
        b.issuedMaterials.reduce((ms, m) => {
          const perUnit = m.grossWeight > 0 ? m.cost / m.grossWeight : 0;
          return ms + m.trimWastage * perUnit;
        }, 0),
      0
    );
    const dispatchedCount = filteredBatches.filter((b) => b.status === 'DISPATCHED').length;
    const completedCount = filteredBatches.filter((b) => b.status === 'COMPLETED').length;

    return {
      storeValuation: Math.round(storeValuation),
      totalBatchMaterialCost: Math.round(totalBatchMaterialCost),
      totalTrimWastageQty: Math.round(totalTrimWastageQty * 100) / 100,
      totalWastageCost: Math.round(totalWastageCost),
      dispatchedCount,
      completedCount,
    };
  }, [items, filteredBatches]);

  // Dynamic Sales, Margin & Peak Hours
  const menuItems = useMemo(() => items.filter((i) => i.type === 'FINISHED_MENU'), [items]);

  const itemSalesStats = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; qtySold: number; revenue: number; unitCost: number; sellingPrice: number }
    >();

    for (const item of menuItems) {
      map.set(item.id, {
        id: item.id,
        name: item.name,
        qtySold: 0,
        revenue: 0,
        unitCost: item.unitCost,
        sellingPrice: item.sellingPrice ?? 0,
      });
    }

    for (const ord of filteredOrders) {
      for (const line of ord.items) {
        const master = items.find((i) => i.id === line.itemId);
        const existing = map.get(line.itemId);
        const lineRevenue = Math.max(0, line.price * line.qty - (line.discAmt ?? 0));
        if (existing) {
          existing.qtySold += line.qty;
          existing.revenue += lineRevenue;
        } else {
          map.set(line.itemId, {
            id: line.itemId,
            name: line.name,
            qtySold: line.qty,
            revenue: lineRevenue,
            unitCost: master?.unitCost ?? 0,
            sellingPrice: line.price,
          });
        }
      }
    }

    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name));
  }, [menuItems, items, filteredOrders]);

  const peakHours = useMemo(() => {
    const buckets = new Map<number, { hour24: number; hour: string; orders: number; revenue: number }>();
    for (const ord of filteredOrders) {
      const dt = new Date(ord.createdAt);
      const hour24 = Number.isNaN(dt.getTime()) ? 0 : dt.getHours();
      const prev = buckets.get(hour24) ?? {
        hour24,
        hour: formatHourLabel(hour24),
        orders: 0,
        revenue: 0,
      };
      prev.orders += 1;
      prev.revenue += ord.grandTotal ?? ord.subtotal;
      buckets.set(hour24, prev);
    }
    return Array.from(buckets.values()).sort((a, b) => a.hour24 - b.hour24);
  }, [filteredOrders]);

  const maxPeakRevenue = Math.max(1, ...peakHours.map((p) => p.revenue));

  const channelBreakdown = useMemo(() => {
    const map = new Map<string, { channel: string; orders: number; revenue: number }>();
    for (const ord of filteredOrders) {
      const ch = ord.orderType;
      const prev = map.get(ch) ?? { channel: ch, orders: 0, revenue: 0 };
      prev.orders += 1;
      prev.revenue += ord.grandTotal ?? ord.subtotal;
      map.set(ch, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [filteredOrders]);

  // Dynamic Category Expense & P&L
  const categoryExpenses = useMemo(() => {
    const map = new Map<string, { category: string; count: number; amount: number }>();
    for (const ex of filteredExpenses) {
      const prev = map.get(ex.category) ?? { category: ex.category, count: 0, amount: 0 };
      prev.count += 1;
      prev.amount += ex.amount;
      map.set(ex.category, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
  }, [filteredExpenses]);

  const pnl = useMemo(() => {
    const posRevenueExclGst = Math.round(
      filteredOrders.reduce((sum, o) => sum + o.subtotal - (o.discount ?? 0), 0)
    );
    const gstCollected = Math.round(filteredOrders.reduce((sum, o) => sum + o.gstTotal, 0));
    const grossBilled = Math.round(filteredOrders.reduce((sum, o) => sum + o.grandTotal, 0));
    const soldCogs = Math.round(
      filteredOrders.reduce(
        (sum, ord) =>
          sum +
          ord.items.reduce((lineSum, line) => {
            const master = items.find((i) => i.id === line.itemId);
            return lineSum + (master ? master.unitCost * line.qty : 0);
          }, 0),
        0
      )
    );
    const wastageCost = inventoryStats.totalWastageCost;
    const operationalExpenses = Math.round(
      filteredExpenses.reduce((sum, ex) => sum + ex.amount, 0)
    );
    const netProfit = posRevenueExclGst - soldCogs - wastageCost - operationalExpenses;
    const foodCostPct =
      posRevenueExclGst > 0
        ? Math.round(((soldCogs + wastageCost) / posRevenueExclGst) * 1000) / 10
        : 0;

    return {
      ordersCount: filteredOrders.length,
      posRevenueExclGst,
      gstCollected,
      grossBilled,
      soldCogs,
      wastageCost,
      operationalExpenses,
      netProfit,
      foodCostPct,
    };
  }, [filteredOrders, items, inventoryStats.totalWastageCost, filteredExpenses]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Key Reports &amp; Analytics</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Live consumption &amp; wastage, item-wise margin &amp; peak hours, and consolidated P&amp;L.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
            {(
              [
                { id: 'ALL', label: 'All Data' },
                { id: 'TODAY', label: 'Today Only' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`rounded-lg px-3 py-1 font-bold transition ${
                  period === p.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export / Print Report
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'PRODUCTION', label: 'Inventory, Wastage & Yield' },
            { id: 'SALES', label: 'Sales, Margin & Peak Hours' },
            { id: 'EXPENSE_PL', label: 'Category Expense & P&L' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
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
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Central Store Value
              </span>
              <p className="mt-1 text-xl font-black text-slate-900 tabular-nums">
                ₹{inventoryStats.storeValuation.toLocaleString('en-IN')}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">{items.length} tracked SKUs</p>
            </div>
            <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Production Batches
              </span>
              <p className="mt-1 text-xl font-black text-slate-900 tabular-nums">
                {filteredBatches.length}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {inventoryStats.dispatchedCount} dispatched · {inventoryStats.completedCount} ready
              </p>
            </div>
            <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Raw Material Cost
              </span>
              <p className="mt-1 text-xl font-black text-slate-900 tabular-nums">
                ₹{inventoryStats.totalBatchMaterialCost.toLocaleString('en-IN')}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">Issued across shown batches</p>
            </div>
            <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Trim / Prep Wastage
              </span>
              <p className="mt-1 text-xl font-black text-rose-600 tabular-nums">
                ₹{inventoryStats.totalWastageCost.toLocaleString('en-IN')}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {inventoryStats.totalTrimWastageQty} trim loss qty
              </p>
            </div>
          </div>

          <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileSpreadsheet className="h-4 w-4 text-[#FF5A1F]" />
              Raw Material Consumption, Trim-Loss &amp; Yield Variance
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400">
                    <th className="pb-3">Batch</th>
                    <th className="pb-3">Item</th>
                    <th className="pb-3 text-right">Material Cost</th>
                    <th className="pb-3 text-right">Trim Loss</th>
                    <th className="pb-3 text-right">Planned</th>
                    <th className="pb-3 text-right">Actual</th>
                    <th className="pb-3 text-right">Yield %</th>
                    <th className="pb-3 text-right">Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBatches.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                        No production batches recorded for the selected period.
                      </td>
                    </tr>
                  ) : (
                    filteredBatches.map((b) => {
                      const batchMatCost = Math.round(
                        b.issuedMaterials.reduce((s, m) => s + m.cost, 0)
                      );
                      const trimQty =
                        Math.round(b.issuedMaterials.reduce((s, m) => s + m.trimWastage, 0) * 100) /
                        100;
                      return (
                        <tr key={b.id}>
                          <td className="py-3 font-bold text-slate-800">{b.batchCode}</td>
                          <td className="py-3 text-slate-700">{b.targetItemName}</td>
                          <td className="py-3 text-right font-semibold text-slate-700 tabular-nums">
                            ₹{batchMatCost.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 text-right text-slate-500 tabular-nums">
                            {trimQty > 0 ? trimQty : '—'}
                          </td>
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
                                  : b.varianceFlag === 'WARNING'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {b.varianceQty} {b.unit}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'SALES' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Billed Orders
              </span>
              <p className="mt-1 text-xl font-black text-slate-900 tabular-nums">
                {pnl.ordersCount}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">Excluding voided tickets</p>
            </div>
            <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Gross Billed (Incl. GST)
              </span>
              <p className="mt-1 text-xl font-black text-emerald-700 tabular-nums">
                ₹{pnl.grossBilled.toLocaleString('en-IN')}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                GST Collected: ₹{pnl.gstCollected.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Channels Active
              </span>
              <p className="mt-1 text-xs font-bold text-slate-800">
                {channelBreakdown.length === 0
                  ? 'No orders yet'
                  : channelBreakdown.map((c) => `${c.channel} (${c.orders})`).join(' · ')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <BarChart3 className="h-4 w-4 text-[#FF5A1F]" />
                Item-Wise Margin &amp; Live Sales
              </h3>
              <div className="mt-4 space-y-3">
                {itemSalesStats.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    No menu items available.
                  </p>
                ) : (
                  itemSalesStats.map((item) => {
                    const price = item.sellingPrice > 0 ? item.sellingPrice : 1;
                    const fcPct = Math.round((item.unitCost / price) * 100);
                    return (
                      <div key={item.id} className="space-y-1">
                        <div className="flex flex-wrap justify-between gap-2 text-xs">
                          <span className="font-bold text-slate-800">
                            {item.name}
                            {item.qtySold > 0 && (
                              <span className="ml-1.5 text-[11px] font-semibold text-emerald-700">
                                ({item.qtySold} sold · ₹{Math.round(item.revenue).toLocaleString('en-IN')})
                              </span>
                            )}
                          </span>
                          <span className="font-semibold text-slate-600 tabular-nums">
                            Cost ₹{item.unitCost} / Sell ₹{item.sellingPrice} ({fcPct}% FC)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#FF5A1F]"
                            style={{ width: `${Math.max(4, Math.min(100, 100 - fcPct))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Clock className="h-4 w-4 text-emerald-600" />
                Peak Hour Order &amp; Revenue Trends
              </h3>
              <div className="mt-5 space-y-3.5">
                {peakHours.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    No active orders yet to chart hourly demand. Place a POS or Tablet order to see live hourly trends.
                  </p>
                ) : (
                  peakHours.map((ph) => (
                    <div key={ph.hour} className="flex items-center gap-3 text-xs">
                      <span className="w-18 font-bold text-slate-600 tabular-nums">{ph.hour}</span>
                      <div className="flex-1">
                        <div className="h-6 overflow-hidden rounded-lg bg-slate-100">
                          <div
                            className="flex h-full items-center rounded-lg bg-emerald-500 px-2 text-[10px] font-bold text-white"
                            style={{
                              width: `${Math.max(18, Math.round((ph.revenue / maxPeakRevenue) * 100))}%`,
                            }}
                          >
                            {ph.orders} {ph.orders === 1 ? 'order' : 'orders'}
                          </div>
                        </div>
                      </div>
                      <span className="w-20 text-right font-extrabold text-slate-900 tabular-nums">
                        ₹{Math.round(ph.revenue).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'EXPENSE_PL' && (
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <IndianRupee className="h-4 w-4 text-[#FF5A1F]" />
            Category-Wise Overheads &amp; Consolidated Live P&amp;L Statement
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-xs">
              <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-400">
                <Receipt className="h-3.5 w-3.5" />
                Operational Expense by Category
              </p>
              {categoryExpenses.length === 0 ? (
                <p className="py-4 text-center text-slate-400">
                  No expenses recorded for selected period.
                </p>
              ) : (
                categoryExpenses.map((cat) => (
                  <div key={cat.category} className="flex justify-between py-1">
                    <span className="text-slate-700">
                      {cat.category} ({cat.count} {cat.count === 1 ? 'voucher' : 'vouchers'})
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      ₹{Math.round(cat.amount).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 font-extrabold text-slate-900">
                <span>Total Overheads</span>
                <span className="tabular-nums">₹{pnl.operationalExpenses.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 text-xs">
              <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-700">
                <Layers className="h-3.5 w-3.5" />
                Live P&amp;L Summary ({pnl.ordersCount} Orders)
              </p>
              <div className="flex justify-between">
                <span>POS Net Sales (Excl. GST)</span>
                <span className="font-bold tabular-nums">
                  ₹{pnl.posRevenueExclGst.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Less: Dish Making / Ingredient COGS</span>
                <span className="tabular-nums">-₹{pnl.soldCogs.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-rose-700">
                <span>Less: Production Trim / Wastage</span>
                <span className="tabular-nums">-₹{pnl.wastageCost.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-amber-800">
                <span>Less: Operational Overheads</span>
                <span className="tabular-nums">
                  -₹{pnl.operationalExpenses.toLocaleString('en-IN')}
                </span>
              </div>
              <div
                className={`flex justify-between border-t border-emerald-200 pt-2.5 text-sm font-black ${
                  pnl.netProfit >= 0 ? 'text-emerald-900' : 'text-rose-700'
                }`}
              >
                <span>True Net Profit</span>
                <span className="tabular-nums">
                  {pnl.netProfit < 0
                    ? `-₹${Math.abs(pnl.netProfit).toLocaleString('en-IN')}`
                    : `₹${pnl.netProfit.toLocaleString('en-IN')}`}
                </span>
              </div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                <span>Food Cost % (COGS + Wastage)</span>
                <span className="tabular-nums">{pnl.foodCostPct}%</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
