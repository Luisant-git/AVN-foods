import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Package, Search } from 'lucide-react';
import { useErp } from '../context/ErpContext';

export const InventoryPage: React.FC = () => {
  const { items, setActiveSection } = useErp();
  const [search, setSearch] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);

  const stockItems = items.filter((i) => {
    if (onlyLow && i.storeStock > i.reorderLevel) return false;
    if (search.trim() && !i.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totalInventoryValue = items.reduce((s, i) => s + i.storeStock * i.unitCost, 0);
  const belowReorder = items.filter((i) => i.storeStock <= i.reorderLevel).length;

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
          <span className="text-xs font-semibold text-amber-800">Below Reorder Level</span>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-2xl font-extrabold text-amber-900 tabular-nums">{belowReorder}</p>
            <button
              onClick={() => setActiveSection('procurement')}
              className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
            >
              Raise GRN
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search stock ledger..."
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-xs focus:border-[#FF5A1F] focus:outline-none"
            />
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
            Reorder Alerts Only
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="pb-3">Item</th>
                <th className="pb-3">Category</th>
                <th className="pb-3 text-right">On-Hand Stock</th>
                <th className="pb-3 text-right">Min Reorder</th>
                <th className="pb-3 text-right">Stock Valuation</th>
                <th className="pb-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stockItems.map((item) => {
                const isLow = item.storeStock <= item.reorderLevel;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <Package className="h-4 w-4 text-slate-400" />
                        <div>
                          <p className="font-bold text-slate-900">{item.name}</p>
                          <p className="text-[11px] text-slate-400">{item.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-slate-600">{item.category}</td>
                    <td className="py-3 text-right font-extrabold text-slate-900 tabular-nums">
                      {item.storeStock} {item.uom.issueUnit}
                    </td>
                    <td className="py-3 text-right text-slate-500 tabular-nums">
                      {item.reorderLevel} {item.uom.issueUnit}
                    </td>
                    <td className="py-3 text-right font-bold text-slate-700 tabular-nums">
                      ₹{Math.round(item.storeStock * item.unitCost).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 text-right">
                      {isLow ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                          <AlertTriangle className="h-3 w-3" />
                          Reorder
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Optimal
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

