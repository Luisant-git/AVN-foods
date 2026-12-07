import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  // CheckCircle2,
  // Clock,
  // Search,
  // Send,
  Truck,
  // X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
// import { ProductionBatch } from '../types/erp';
import { DishArtwork } from './DishArtwork';

// type DispatchFilter = 'ALL' | ProductionBatch['status'];

export const DispatchPage: React.FC = () => {
  const { batches, items /*, dispatchBatchToCounter */ } = useErp();

  // const [statusFilter, setStatusFilter] = useState<DispatchFilter>('ALL');
  // const [searchQuery, setSearchQuery] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const outletBaseItems = useMemo(
    () => items.filter((i) => i.type === 'SEMI_FINISHED' && i.isActive !== false),
    [items]
  );

  const summary = useMemo(() => {
    const readyCount = batches.filter((b) => b.status === 'COMPLETED').length;
    const dispatchedCount = batches.filter((b) => b.status === 'DISPATCHED').length;
    const cookingCount = batches.filter((b) => b.status === 'IN_PROGRESS').length;
    const lowStockCount = outletBaseItems.filter(
      (i) => (i.counterStock ?? i.storeStock) <= (i.counterMinThreshold ?? i.reorderLevel ?? 15)
    ).length;
    return { readyCount, dispatchedCount, cookingCount, lowStockCount };
  }, [batches, outletBaseItems]);

  /*
  const filteredBatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return batches.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.batchCode.toLowerCase().includes(q) ||
        b.targetItemName.toLowerCase().includes(q) ||
        (b.counterName ?? '').toLowerCase().includes(q)
      );
    });
  }, [batches, statusFilter, searchQuery]);
  */

  const visibleCounterItems = useMemo(
    () =>
      outletBaseItems.filter((item) => {
        if (!onlyLowStock) return true;
        return (
          (item.counterStock ?? item.storeStock) <= (item.counterMinThreshold ?? item.reorderLevel ?? 15)
        );
      }),
    [outletBaseItems, onlyLowStock]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-none border border-[#E5E7EB] bg-white px-5 py-4">
        <h2 className="text-base font-extrabold text-slate-900">
          Central Kitchen → Outlet Dispatch
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Transfer completed batters, fillings, gravies, and bulk handi batches from Central Kitchen to the Restaurant Outlet.
        </p>
      </div>

      {/* 3-Card KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Ready for Dispatch
          </p>
          <p className="mt-1 text-2xl font-black text-blue-600 tabular-nums">
            {summary.readyCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Completed batches waiting to send</p>
        </div>

        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Dispatched Today
          </p>
          <p className="mt-1 text-2xl font-black text-emerald-600 tabular-nums">
            {summary.dispatchedCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Transferred to Outlet stock</p>
        </div>

        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Outlet Bases Need Refill
          </p>
          <p
            className={`mt-1 text-2xl font-black tabular-nums ${
              summary.lowStockCount > 0 ? 'text-amber-600' : 'text-slate-900'
            }`}
          >
            {summary.lowStockCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Kitchen preps at or below Outlet min</p>
        </div>
      </div>

      {/* Outlet Stock Overview (Received Kitchen Bases & Bulk Preps) — First */}
      <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-[#FF6B2B]" />
            <h3 className="text-sm font-extrabold text-slate-900">
              Outlet Received Stock — Kitchen Bases &amp; Bulk Items ({visibleCounterItems.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setOnlyLowStock((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              onlyLowStock
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Refill Needed Only
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {visibleCounterItems.map((item) => {
            const stock = item.counterStock ?? item.storeStock;
            const min = item.counterMinThreshold ?? item.reorderLevel ?? 15;
            const low = stock <= min;
            return (
              <div
                key={item.id}
                className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                  low
                    ? 'border-amber-200 bg-amber-50/40'
                    : 'border-[#E5E7EB] bg-[#FAFAFB]'
                }`}
              >
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <DishArtwork item={item} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        low ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {low ? 'Needs CK Dispatch' : 'Healthy'}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                      Min {min}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-bold text-slate-900">{item.name}</p>
                  <p className="text-sm font-black text-slate-900 tabular-nums">
                    {stock}{' '}
                    <span className="text-[11px] font-semibold text-slate-500">
                      {item.uom.issueUnit}
                    </span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Clean Batch Dispatch Table (commented out per request)
      <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: `All (${batches.length})` },
                { id: 'COMPLETED', label: `Ready (${summary.readyCount})` },
                { id: 'DISPATCHED', label: `Dispatched (${summary.dispatchedCount})` },
                { id: 'IN_PROGRESS', label: `Cooking (${summary.cookingCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  statusFilter === tab.id
                    ? 'bg-[#111827] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search batch code, dish or counter..."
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
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Batch Code</th>
                <th className="px-4 py-3">Prepared Base &amp; Outlet Destination</th>
                <th className="px-4 py-3 text-right">Dispatch Qty</th>
                <th className="px-4 py-3">Dispatched At</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-400">
                    No batches matching this filter.
                  </td>
                </tr>
              ) : (
                filteredBatches.map((batch) => (
                  <tr key={batch.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-extrabold text-slate-900">
                      {batch.batchCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-900">{batch.targetItemName}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Destination: {batch.counterName ?? 'Counter #1'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right font-extrabold text-slate-900 tabular-nums">
                      {batch.actualOutputQty || batch.plannedQty} {batch.unit}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-slate-600 tabular-nums">
                      {batch.dispatchedAt ?? 'Pending'}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          batch.status === 'DISPATCHED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : batch.status === 'COMPLETED'
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {batch.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {batch.status === 'COMPLETED' ? (
                        <button
                          type="button"
                          onClick={() => dispatchBatchToCounter(batch.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B2B] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#E5581C]"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Dispatch Now
                        </button>
                      ) : batch.status === 'DISPATCHED' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Sent
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                          <Clock className="h-3.5 w-3.5" />
                          Cooking
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      */}
    </div>
  );
};

