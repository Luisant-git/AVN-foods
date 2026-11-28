import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  ChefHat,
  Clock,
  Fingerprint,
  IndianRupee,
  Package,
  TrendingUp,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { DishArtwork } from './DishArtwork';
import { getOrderTypeStyle } from './OrderChannelBadge';

export const OverviewPage: React.FC = () => {
  const {
    roleDef,
    setActiveSection,
    financialSummary,
    items,
    batches,
    orders,
    employees,
    expenses,
  } = useErp();

  const lowRawMaterials = items.filter(
    (i) => i.type === 'RAW_MATERIAL' && i.storeStock <= i.reorderLevel
  );
  const lowCounterItems = items.filter(
    (i) =>
      i.type === 'FINISHED_MENU' &&
      i.counterMinThreshold !== undefined &&
      (i.counterStock ?? 0) <= i.counterMinThreshold
  );
  const varianceBatches = batches.filter((b) => b.varianceFlag !== 'OK');
  const presentCount = employees.filter(
    (e) => e.todayStatus === 'PRESENT' || e.todayStatus === 'LATE'
  ).length;
  const activeTokens = orders.filter((o) => o.status === 'PREPARING' || o.status === 'READY');

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`border px-2.5 py-0.5 text-[11px] font-bold ${roleDef.badgeColor}`}
            >
              {roleDef.label}
            </span>
            <span className="text-xs font-medium text-slate-400">Live Shift Operations</span>
          </div>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900">
            Good afternoon, {roleDef.personName}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">{roleDef.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {roleDef.allowedSections.includes('pos') && (
            <button
              onClick={() => setActiveSection('pos')}
              className="inline-flex items-center gap-2 rounded-none bg-[#FF6B2B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#E5581C]"
            >
              <UtensilsCrossed className="h-4 w-4" />
              Launch POS Billing
            </button>
          )}
          {roleDef.allowedSections.includes('production') && (
            <button
              onClick={() => setActiveSection('production')}
              className="inline-flex items-center gap-2 rounded-none border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <ChefHat className="h-4 w-4 text-emerald-600" />
              Log Batch Yield
            </button>
          )}
          {roleDef.allowedSections.includes('procurement') && (
            <button
              onClick={() => setActiveSection('procurement')}
              className="inline-flex items-center gap-2 rounded-none border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <Package className="h-4 w-4 text-blue-600" />
              New GRN / Purchase
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards (Sharp No-Border-Radius Cards) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Today&apos;s POS Revenue</span>
            <span className="flex h-8 w-8 items-center justify-center bg-orange-50 text-[#FF6B2B]">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            ₹{financialSummary.posRevenue.toLocaleString('en-IN')}
          </p>
          <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-emerald-600">
            <ArrowUpRight className="h-3.5 w-3.5" />
            {financialSummary.ordersCount} tokens billed today
          </p>
        </div>

        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">True Net Profit (Est.)</span>
            <span className="flex h-8 w-8 items-center justify-center bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            ₹{financialSummary.netProfit.toLocaleString('en-IN')}
          </p>
          <p className="mt-1.5 text-xs font-medium text-slate-500">
            Food cost: <span className="font-bold text-slate-700">{financialSummary.foodCostPct}%</span> · Overheads deducted
          </p>
        </div>

        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Production & Stock Alerts</span>
            <span className="flex h-8 w-8 items-center justify-center bg-amber-50 text-amber-600">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            {lowRawMaterials.length + lowCounterItems.length + varianceBatches.length} Active
          </p>
          <p className="mt-1.5 text-xs font-medium text-slate-500">
            {lowRawMaterials.length} store reorder · {lowCounterItems.length} counter low · {varianceBatches.length} yield flag
          </p>
        </div>

        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Biometric Attendance</span>
            <span className="flex h-8 w-8 items-center justify-center bg-blue-50 text-blue-600">
              <Fingerprint className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            {presentCount} / {employees.length} On Shift
          </p>
          <p className="mt-1.5 text-xs font-medium text-slate-500">
            3 biometric terminals synced · {expenses.filter((e) => e.approvalStatus === 'PENDING').length} pending vouchers
          </p>
        </div>
      </div>

      {/* Operational Split Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Counter Stock & Production Planner Needs */}
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Counter Stock vs Minimum Thresholds
              </h3>
              <p className="text-xs text-slate-500">
                Items below threshold trigger central kitchen production & dispatch
              </p>
            </div>
            {roleDef.allowedSections.includes('dispatch') && (
              <button
                onClick={() => setActiveSection('dispatch')}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Truck className="h-3.5 w-3.5" />
                Dispatch View
              </button>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {items
              .filter((i) => i.type === 'FINISHED_MENU')
              .slice(0, 6)
              .map((item) => {
                const stock = item.counterStock ?? 0;
                const min = item.counterMinThreshold ?? 20;
                const ratio = Math.min(100, Math.round((stock / (min * 2)) * 100));
                const isLow = stock <= min;

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 rounded-none border border-slate-100 bg-slate-50/50 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-14 overflow-hidden rounded-xl border border-slate-100">
                        <DishArtwork artworkKey={item.artworkKey} className="h-full w-full" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">{item.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {item.counterStall ?? item.category} · Min: {min} {item.uom.sellUnit}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 sm:w-64">
                      <div className="flex-1">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className={`h-full rounded-full ${
                              isLow ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                      <span
                        className={`w-20 text-right text-xs font-bold tabular-nums ${
                          isLow ? 'text-amber-700' : 'text-slate-700'
                        }`}
                      >
                        {stock} {item.uom.sellUnit}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Live Token Queue & Yield Alerts */}
        <div className="space-y-6">
          <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Live Counter Tokens</h3>
              {roleDef.allowedSections.includes('kds') && (
                <button
                  onClick={() => setActiveSection('kds')}
                  className="text-xs font-bold text-[#FF6B2B] hover:underline"
                >
                  Open KDS
                </button>
              )}
            </div>
            <div className="mt-3 space-y-2.5">
              {activeTokens.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  No active counter tokens yet. Place an order from POS or Customer Tablets.
                </p>
              ) : (
                activeTokens.slice(0, 4).map((ord) => {
                  const typeStyle = getOrderTypeStyle(ord.orderType);
                  return (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between rounded-none border border-slate-100 px-3 py-2.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-slate-900 tabular-nums">
                            #{ord.tokenNo}
                          </span>
                          <span className={`px-1.5 py-0.5 text-[10px] font-bold uppercase ${typeStyle.badgeClass}`}>
                            {typeStyle.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {ord.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          ord.status === 'READY'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {ord.status}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Yield Variance & Reorder */}
          <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">Attention Required</h3>
            <div className="mt-3 space-y-2.5">
              {varianceBatches.map((b) => (
                <div
                  key={b.id}
                  className="rounded-none border border-rose-200 bg-rose-50/60 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-800">{b.batchCode}</span>
                    <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                      {b.varianceQty} {b.unit} Variance
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-rose-700">
                    {b.targetItemName}: Expected {b.plannedQty}, Produced {b.actualOutputQty}
                  </p>
                </div>
              ))}
              {lowRawMaterials.map((rm) => (
                <div
                  key={rm.id}
                  className="flex items-center justify-between rounded-none border border-amber-200 bg-amber-50/60 p-3"
                >
                  <div>
                    <p className="text-xs font-bold text-amber-900">{rm.name}</p>
                    <p className="text-[11px] text-amber-700">
                      Reorder level: {rm.reorderLevel} {rm.uom.issueUnit}
                    </p>
                  </div>
                  <span className="flex items-center gap-1 text-xs font-extrabold text-amber-800 tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    {rm.storeStock} {rm.uom.issueUnit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

