import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Plus,
  Scale,
  Send,
  Sparkles,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { ProductionBatch } from '../types/erp';
import { DishArtwork } from './DishArtwork';

export const ProductionPage: React.FC = () => {
  const {
    batches,
    items,
    boms,
    createProductionBatch,
    completeProductionBatch,
    dispatchBatchToCounter,
    roleDef,
  } = useErp();

  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedBomId, setSelectedBomId] = useState(boms[1]?.id ?? boms[0]?.id ?? '');
  const [plannedQty, setPlannedQty] = useState(100);
  const [trimWastageOverride, setTrimWastageOverride] = useState<Record<string, number>>({});

  const [completeModalBatch, setCompleteModalBatch] = useState<ProductionBatch | null>(null);
  const [actualOutput, setActualOutput] = useState<number>(95);

  const counterLowItems = items.filter(
    (i) =>
      i.type === 'FINISHED_MENU' &&
      i.isActive !== false &&
      i.counterMinThreshold !== undefined &&
      (i.counterStock ?? 0) <= i.counterMinThreshold
  );

  const activeBom = boms.find((b) => b.id === selectedBomId) ?? boms[0];

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBom) return;
    const scale = plannedQty / activeBom.batchYieldQty;

    const issuedMaterials = activeBom.ingredients.map((ing) => {
      const grossWeight = Math.round(ing.grossQty * scale * 100) / 100;
      const defaultWaste = Math.round(grossWeight * (ing.trimLossPct / 100) * 100) / 100;
      const trimWastage = trimWastageOverride[ing.itemId] ?? defaultWaste;
      const netConsumed = Math.max(0, Math.round((grossWeight - trimWastage) * 100) / 100);
      return {
        itemId: ing.itemId,
        itemName: ing.itemName,
        unit: ing.unit,
        grossWeight,
        trimWastage,
        netConsumed,
        cost: Math.round(grossWeight * ing.costPerUnit * 100) / 100,
      };
    });

    const newBatch: ProductionBatch = {
      id: `B-${Date.now().toString().slice(-4)}`,
      batchCode: `BATCH-CK-${Math.floor(2704 + Math.random() * 90)}`,
      targetItemId: activeBom.targetItemId,
      targetItemName: activeBom.targetItemName,
      plannedQty,
      actualOutputQty: 0,
      unit: activeBom.batchYieldUnit,
      expectedYieldPct: activeBom.expectedYieldPct,
      actualYieldPct: 0,
      varianceQty: 0,
      varianceFlag: 'OK',
      status: 'IN_PROGRESS',
      supervisor: roleDef.personName,
      startedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      counterName: 'Counter #1',
      issuedMaterials,
    };

    createProductionBatch(newBatch);
    setShowNewModal(false);
    setTrimWastageOverride({});
  };

  return (
    <div className="space-y-6">
      {/* Header & Counter Deficit Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Central Kitchen Production & Yield Monitoring
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Plan daily batches, issue raw materials with trim-loss tracking, and flag yield variances automatically.
          </p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A1F] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-orange-500/20 hover:bg-[#E54D16]"
        >
          <Plus className="h-4 w-4" />
          Plan & Issue New Batch
        </button>
      </div>

      {/* Counter Stock Threshold Alerts */}
      {counterLowItems.length > 0 && (
        <div className="rounded-none border border-amber-200 bg-amber-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-800">
            <Sparkles className="h-4 w-4" />
            Daily Production Suggestions (Below Counter Minimum)
          </div>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {counterLowItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-xs"
              >
                <div className="h-9 w-12 overflow-hidden rounded-lg border border-slate-100">
                  <DishArtwork artworkKey={item.artworkKey} className="h-full w-full" />
                </div>
                <div>
                  <p className="font-bold text-slate-800">{item.name}</p>
                  <p className="text-[11px] text-amber-700 tabular-nums">
                    Counter: {item.counterStock} / Min {item.counterMinThreshold} {item.uom.sellUnit}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Batch Cards */}
      <div className="space-y-4">
        {batches.map((batch) => {
          const isVariance = batch.varianceFlag !== 'OK';
          return (
            <div
              key={batch.id}
              className={`rounded-2xl border bg-white p-5 ${
                batch.varianceFlag === 'CRITICAL'
                  ? 'border-rose-200'
                  : batch.varianceFlag === 'WARNING'
                  ? 'border-amber-200'
                  : 'border-slate-200/80'
              }`}
            >
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 md:flex-row md:items-center">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#FF5A1F]">
                    <ChefHat className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900">
                        {batch.targetItemName}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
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
                        {batch.status.replace('_', ' ')}
                      </span>
                      {isVariance && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                          <AlertTriangle className="h-3 w-3" />
                          Yield Variance ({batch.varianceQty} {batch.unit})
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Supervisor: {batch.supervisor} · Started: {batch.startedAt}
                      {batch.dispatchedAt ? ` · Dispatched: ${batch.dispatchedAt}` : ''}
                    </p>
                  </div>
                </div>

                {/* Output & Action */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="rounded-xl bg-slate-50 px-3.5 py-2 text-right">
                    <p className="text-[11px] font-medium text-slate-500">Planned vs Actual</p>
                    <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                      {batch.actualOutputQty || '—'} / {batch.plannedQty} {batch.unit}
                    </p>
                  </div>

                  {batch.status === 'IN_PROGRESS' && (
                    <button
                      onClick={() => {
                        setCompleteModalBatch(batch);
                        setActualOutput(batch.plannedQty);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <Scale className="h-3.5 w-3.5" />
                      Log Output & Yield
                    </button>
                  )}

                  {batch.status === 'COMPLETED' && (
                    <button
                      onClick={() => dispatchBatchToCounter(batch.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Dispatch to Counter
                    </button>
                  )}

                  {batch.status === 'DISPATCHED' && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Stocked at {batch.counterName}
                    </span>
                  )}
                </div>
              </div>

              {/* Raw Material Issue & Wastage Table */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-2">Issued Material</th>
                      <th className="pb-2 text-right">Gross Weight</th>
                      <th className="pb-2 text-right">Prep Wastage / Trim Loss</th>
                      <th className="pb-2 text-right">Net Consumed</th>
                      <th className="pb-2 text-right">Material Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {batch.issuedMaterials.map((mat) => (
                      <tr key={mat.itemId}>
                        <td className="py-2 font-semibold text-slate-800">{mat.itemName}</td>
                        <td className="py-2 text-right text-slate-600 tabular-nums">
                          {mat.grossWeight} {mat.unit}
                        </td>
                        <td className="py-2 text-right font-semibold text-rose-600 tabular-nums">
                          -{mat.trimWastage} {mat.unit}
                        </td>
                        <td className="py-2 text-right font-bold text-slate-900 tabular-nums">
                          {mat.netConsumed} {mat.unit}
                        </td>
                        <td className="py-2 text-right font-bold text-slate-700 tabular-nums">
                          ₹{mat.cost.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      {/* New Batch Issue Modal */}
      {showNewModal && activeBom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 backdrop-blur-xs sm:p-4">
          <form
            onSubmit={handleCreateBatch}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <h3 className="text-base font-extrabold text-slate-900">
              Plan Production Batch & Issue Raw Materials
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Raw materials will be deducted from Central Store stock immediately.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-slate-700">Recipe / BOM Item</label>
                <select
                  value={selectedBomId}
                  onChange={(e) => setSelectedBomId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold focus:border-[#FF5A1F] focus:outline-none"
                >
                  {boms.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.targetItemName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700">
                  Planned Output ({activeBom.batchYieldUnit})
                </label>
                <input
                  type="number"
                  min={10}
                  value={plannedQty}
                  onChange={(e) => setPlannedQty(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Auto-Calculated Material Issue & Trim Loss
              </p>
              <div className="mt-2 space-y-2">
                {activeBom.ingredients.map((ing) => {
                  const scale = plannedQty / activeBom.batchYieldQty;
                  const gross = Math.round(ing.grossQty * scale * 100) / 100;
                  const defaultWaste = Math.round(gross * (ing.trimLossPct / 100) * 100) / 100;
                  const wasteVal = trimWastageOverride[ing.itemId] ?? defaultWaste;
                  return (
                    <div
                      key={ing.itemId}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-slate-800">{ing.itemName}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500 tabular-nums">
                          Gross: <strong>{gross}</strong> {ing.unit}
                        </span>
                        <label className="flex items-center gap-1 text-rose-600">
                          Waste:
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            value={wasteVal}
                            onChange={(e) =>
                              setTrimWastageOverride((prev) => ({
                                ...prev,
                                [ing.itemId]: Number(e.target.value),
                              }))
                            }
                            className="w-14 rounded-md border border-slate-200 px-1.5 py-0.5 text-right text-xs font-bold tabular-nums"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-bold text-white hover:bg-[#E54D16]"
              >
                Issue Materials & Start Batch
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Log Output & Yield Modal */}
      {completeModalBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h3 className="text-sm font-extrabold text-slate-900">
              Complete Batch {completeModalBatch.batchCode}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Planned: {completeModalBatch.plannedQty} {completeModalBatch.unit}
            </p>
            <div className="mt-4">
              <label className="text-xs font-bold text-slate-700">
                Actual Output Produced ({completeModalBatch.unit})
              </label>
              <input
                type="number"
                min={0}
                value={actualOutput}
                onChange={(e) => setActualOutput(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-extrabold tabular-nums focus:border-[#FF5A1F] focus:outline-none"
              />
              {actualOutput < completeModalBatch.plannedQty * 0.95 && (
                <p className="mt-2 rounded-lg bg-rose-50 p-2 text-xs font-semibold text-rose-700">
                  Variance Alert: Output is {completeModalBatch.plannedQty - actualOutput}{' '}
                  {completeModalBatch.unit} below plan and will be flagged for Owner review.
                </p>
              )}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setCompleteModalBatch(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  completeProductionBatch(completeModalBatch.id, actualOutput);
                  setCompleteModalBatch(null);
                }}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
              >
                Save Yield Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

