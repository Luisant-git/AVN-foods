import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Package, Search, SlidersHorizontal, X } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { isPackagingConsumable } from '../data/mockData';
import { getAvailableMenuStock } from '../lib/inventory';
import { ItemType, MasterItem } from '../types/erp';

type StockTypeFilter = 'ALL' | ItemType | 'PACKAGING';

export const InventoryPage: React.FC = () => {
  const { items, boms, stockTransactions, refreshStockTransactions, updateMasterItem } =
    useErp();
  const [activeView, setActiveView] = useState<'STOCK' | 'LEDGER'>('STOCK');
  const [txTypeFilter, setTxTypeFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<StockTypeFilter>('ALL');
  const [onlyLow, setOnlyLow] = useState(false);

  // Manual Stock Adjustment Modal state (Wastage & Physical Audit only; incoming stock comes from Purchase Master & GRN)
  const [adjustTarget, setAdjustTarget] = useState<MasterItem | null>(null);
  const [adjustMode, setAdjustMode] = useState<'DEDUCT' | 'SET'>('DEDUCT');
  const [adjustQty, setAdjustQty] = useState<number>(1);
  const [adjustCounterQty, setAdjustCounterQty] = useState<number>(0);

  const getEffectiveStock = (item: MasterItem) =>
    item.type === 'FINISHED_MENU' ? getAvailableMenuStock(item, items, boms) : item.storeStock;

  const stockItems = items.filter((i) => {
    if (typeFilter === 'PACKAGING') {
      if (!isPackagingConsumable(i.category)) return false;
    } else if (typeFilter === 'RAW_MATERIAL') {
      if (i.type !== 'RAW_MATERIAL' || isPackagingConsumable(i.category)) return false;
    } else if (typeFilter !== 'ALL' && i.type !== typeFilter) {
      return false;
    }
    if (onlyLow && getEffectiveStock(i) > i.reorderLevel) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (
        !i.name.toLowerCase().includes(q) &&
        !i.sku.toLowerCase().includes(q) &&
        !i.category.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const totalInventoryValue = items.reduce((s, i) => s + i.storeStock * i.unitCost, 0);
  const belowReorder = items.filter((i) => getEffectiveStock(i) <= i.reorderLevel).length;

  const openAdjustModal = (item: MasterItem) => {
    setAdjustTarget(item);
    setAdjustMode('DEDUCT');
    setAdjustQty(1);
    setAdjustCounterQty(item.counterStock ?? 0);
  };

  const targetUsesKitchenBase = (item: MasterItem) => {
    const bom = boms.find((b) => b.targetItemId === item.id);
    return Boolean(
      bom?.ingredients.some((ing) => items.find((i) => i.id === ing.itemId)?.type === 'SEMI_FINISHED')
    );
  };

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;

    const delta = Math.max(0, adjustQty);
    const nextStore =
      adjustMode === 'DEDUCT'
        ? Math.max(0, Math.round((adjustTarget.storeStock - delta) * 100) / 100)
        : Math.max(0, delta);

    const isKitchenLinkedMenu =
      adjustTarget.type === 'FINISHED_MENU' && targetUsesKitchenBase(adjustTarget);

    await updateMasterItem(adjustTarget.id, {
      storeStock: nextStore,
      ...(adjustTarget.type === 'FINISHED_MENU' && !isKitchenLinkedMenu
        ? { counterStock: Math.max(0, adjustCounterQty) }
        : {}),
    });
    setAdjustTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">Total Central Store Value</span>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            ₹{Math.round(totalInventoryValue).toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">Tracked SKUs</span>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">{items.length}</p>
        </div>
        <div className="rounded-none border border-amber-200 bg-amber-50/50 p-5">
          <span className="text-xs font-semibold text-amber-800">Low Stock Reminder</span>
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-2xl font-extrabold text-amber-900 tabular-nums">{belowReorder}</p>
            <button
              type="button"
              onClick={() => {
                setActiveView('STOCK');
                setOnlyLow((prev) => !prev);
              }}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                onlyLow
                  ? 'bg-amber-600 text-white hover:bg-amber-700'
                  : 'border border-amber-300 bg-white text-amber-800 hover:bg-amber-100'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {onlyLow ? 'Showing Low Stock' : belowReorder > 0 ? 'View Low Stock' : 'All Optimal'}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveView('STOCK')}
              className={`rounded-lg px-3.5 py-1.5 font-bold transition ${
                activeView === 'STOCK' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              Stock Balances ({items.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('LEDGER');
                void refreshStockTransactions();
              }}
              className={`rounded-lg px-3.5 py-1.5 font-bold transition ${
                activeView === 'LEDGER' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              Stock Ledger ({stockTransactions.length})
            </button>
          </div>
        </div>

        {activeView === 'LEDGER' ? (
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'ALL',
                  'PURCHASE',
                  'SALE',
                  'PRODUCTION_OUT',
                  'PRODUCTION_IN',
                  'ADJUSTMENT',
                  'OPENING',
                ].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTxTypeFilter(t)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      txTypeFilter === t
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {t.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search item or reference..."
                  className="w-full rounded-xl border border-slate-200 py-2 pr-8 pl-9 text-xs focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Item</th>
                    <th className="px-3 py-2.5">Transaction Type</th>
                    <th className="px-3 py-2.5 text-right">Qty In</th>
                    <th className="px-3 py-2.5 text-right">Qty Out</th>
                    <th className="px-3 py-2.5 text-right">Balance</th>
                    <th className="px-3 py-2.5">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stockTransactions
                    .filter((tx) => {
                      if (txTypeFilter !== 'ALL' && tx.type !== txTypeFilter) return false;
                      if (search.trim()) {
                        const q = search.toLowerCase();
                        return (
                          tx.itemName.toLowerCase().includes(q) ||
                          (tx.reference ?? '').toLowerCase().includes(q)
                        );
                      }
                      return true;
                    })
                    .map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 text-slate-500 tabular-nums">
                          {new Date(tx.date).toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 font-bold text-slate-900">{tx.itemName}</td>
                        <td className="px-3 py-2.5">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {tx.type}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-emerald-700 tabular-nums">
                          {tx.quantityIn > 0 ? `+${tx.quantityIn}` : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-rose-600 tabular-nums">
                          {tx.quantityOut > 0 ? `-${tx.quantityOut}` : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-extrabold text-slate-900 tabular-nums">
                          {tx.balance}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600">
                          {tx.reference || '—'}
                        </td>
                      </tr>
                    ))}
                  {stockTransactions.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                        No stock ledger transactions recorded yet. New purchases, sales, production batches, and adjustments appear here.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
        <>
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'ALL', label: 'All Stock' },
                { id: 'RAW_MATERIAL', label: 'Raw Materials' },
                { id: 'SEMI_FINISHED', label: 'Semi-Finished' },
                { id: 'FINISHED_MENU', label: 'Finished Menu' },
                { id: 'PACKAGING', label: 'Packaging & Consumables' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTypeFilter(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  typeFilter === f.id
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search stock ledger..."
                className="w-full rounded-xl border border-slate-200 py-2 pr-8 pl-9 text-xs focus:border-[#FF5A1F] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              onClick={() => setOnlyLow((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                onlyLow
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Low Stock Reminder Only
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="pb-3">Item</th>
                <th className="pb-3">Category</th>
                <th className="pb-3 text-right">Store Stock</th>
                <th className="pb-3 text-right">Counter Stock</th>
                <th className="pb-3 text-right">Min Reorder</th>
                <th className="pb-3 text-right">Stock Valuation</th>
                <th className="pb-3 text-right">Status</th>
                <th className="pb-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stockItems.map((item) => {
                const effectiveStock = getEffectiveStock(item);
                const isOut = effectiveStock <= 0;
                const isLow = effectiveStock > 0 && effectiveStock <= item.reorderLevel;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <Package className="h-4 w-4 shrink-0 text-slate-400" />
                        <div>
                          <p className="font-bold text-slate-900">{item.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {item.sku} · {item.type.replace('_', ' ')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-slate-600">{item.category}</td>
                    <td className="py-3 text-right font-extrabold text-slate-900 tabular-nums">
                      {item.storeStock} {item.uom.issueUnit}
                    </td>
                    <td className="py-3 text-right font-semibold text-slate-600 tabular-nums">
                      {item.type === 'FINISHED_MENU'
                        ? `${effectiveStock} ${item.uom.sellUnit ?? item.uom.issueUnit}`
                        : '—'}
                    </td>
                    <td className="py-3 text-right text-slate-500 tabular-nums">
                      {item.reorderLevel} {item.uom.issueUnit}
                    </td>
                    <td className="py-3 text-right font-bold text-slate-700 tabular-nums">
                      ₹{Math.round(item.storeStock * item.unitCost).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 text-right">
                      {isOut ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                          <AlertTriangle className="h-3 w-3" />
                          Out of Stock
                        </span>
                      ) : isLow ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                          <AlertTriangle className="h-3 w-3" />
                          Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Optimal
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openAdjustModal(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        Adjust
                      </button>
                    </td>
                  </tr>
                );
              })}
              {stockItems.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                    No stock items match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        </>
        )}
      </div>

      {/* Adjust Stock Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveAdjustment}
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Adjust Stock</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {adjustTarget.name} · Current Store: {adjustTarget.storeStock}{' '}
                  {adjustTarget.uom.issueUnit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-600">
                New stock comes from{' '}
                <span className="font-bold text-slate-800">Purchase Master &amp; GRN Invoices</span>{' '}
                (or Kitchen Dispatch). Use this only for wastage or physical stock audit.
              </div>

              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                {(
                  [
                    { id: 'DEDUCT', label: '- Wastage' },
                    { id: 'SET', label: '= Set Exact' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setAdjustMode(m.id);
                      if (m.id === 'SET') {
                        setAdjustQty(adjustTarget.storeStock);
                      } else {
                        setAdjustQty(1);
                      }
                    }}
                    className={`rounded-lg py-1.5 font-bold transition ${
                      adjustMode === m.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="font-bold text-slate-700">
                  {adjustMode === 'SET'
                    ? `New Store Stock (${adjustTarget.uom.issueUnit})`
                    : `Wastage / Deduct Qty (${adjustTarget.uom.issueUnit})`}
                </label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                />
              </div>

              {adjustTarget.type === 'FINISHED_MENU' &&
                (targetUsesKitchenBase(adjustTarget) ? (
                  <div>
                    <label className="font-bold text-slate-700">
                      Counter Stock ({adjustTarget.uom.sellUnit ?? adjustTarget.uom.issueUnit})
                    </label>
                    <div className="mt-1 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 px-3 py-2 font-extrabold text-emerald-800 tabular-nums">
                      <span>{getAvailableMenuStock(adjustTarget, items, boms)}</span>
                      <span className="text-[10px] font-bold uppercase text-emerald-700">
                        From Kitchen Stock
                      </span>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="font-bold text-slate-700">
                      Counter Ready Stock ({adjustTarget.uom.sellUnit ?? adjustTarget.uom.issueUnit})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={adjustCounterQty}
                      onChange={(e) => setAdjustCounterQty(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                    />
                  </div>
                ))}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-bold text-white"
              >
                Save Stock Update
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

