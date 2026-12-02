import React from 'react';
import { CheckCircle2, Clock, Send, Truck } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { DishArtwork } from './DishArtwork';

export const DispatchPage: React.FC = () => {
  const { batches, items, dispatchBatchToCounter } = useErp();

  const finishedItems = items.filter((i) => i.type === 'FINISHED_MENU' && i.isActive !== false);

  return (
    <div className="space-y-6">
      <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
        <h2 className="text-base font-extrabold text-slate-900">
          Kitchen-to-Counter Batch Dispatch
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Transfer completed production batches from the Central Kitchen to self-service counters with timestamped batch tracking.
        </p>
      </div>

      {/* Ready / Dispatched Batches */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {batches.map((batch) => (
          <div
            key={batch.id}
            className="flex flex-col justify-between rounded-none border border-[#E5E7EB] bg-white p-5"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-extrabold text-slate-700 tabular-nums">
                  {batch.batchCode}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    batch.status === 'DISPATCHED'
                      ? 'bg-emerald-50 text-emerald-700'
                      : batch.status === 'COMPLETED'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {batch.status}
                </span>
              </div>

              <h3 className="mt-3 text-sm font-extrabold text-slate-900">
                {batch.targetItemName}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Destination: <strong className="text-slate-700">{batch.counterName ?? 'Counter #1'}</strong>
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                <div>
                  <span className="text-[11px] text-slate-400">Dispatch Qty</span>
                  <p className="font-extrabold text-slate-900 tabular-nums">
                    {batch.actualOutputQty || batch.plannedQty} {batch.unit}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400">Timestamp</span>
                  <p className="font-bold text-slate-700 tabular-nums">
                    {batch.dispatchedAt ?? 'Pending'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              {batch.status === 'COMPLETED' ? (
                <button
                  onClick={() => dispatchBatchToCounter(batch.id)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5A1F] py-2.5 text-xs font-bold text-white hover:bg-[#E54D16]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Confirm Dispatch to Counter
                </button>
              ) : batch.status === 'DISPATCHED' ? (
                <div className="flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Dispatched at {batch.dispatchedAt}
                </div>
              ) : (
                <div className="flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-amber-600">
                  <Clock className="h-4 w-4" />
                  Batch Cooking in Progress
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Live Counter Stock Overview */}
      <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Truck className="h-4 w-4 text-[#FF5A1F]" />
          <h3 className="text-sm font-bold text-slate-900">Live Counter Stock Levels</h3>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {finishedItems.map((item) => {
            const stock = item.counterStock ?? 0;
            const min = item.counterMinThreshold ?? 20;
            const low = stock <= min;
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 ${
                  low ? 'border-amber-200 bg-amber-50/40' : 'border-slate-100 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="h-9 w-12 overflow-hidden rounded-lg border border-slate-100">
                    <DishArtwork artworkKey={item.artworkKey} className="h-full w-full" />
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      low ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {low ? 'Refill Needed' : 'Healthy'}
                  </span>
                </div>
                <p className="mt-2 truncate text-xs font-bold text-slate-800">{item.name}</p>
                <p className="mt-1 text-lg font-black text-slate-900 tabular-nums">
                  {stock}{' '}
                  <span className="text-xs font-semibold text-slate-500">{item.uom.sellUnit}</span>
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

