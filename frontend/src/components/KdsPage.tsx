import React, { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  Lock,
  MonitorPlay,
  PackageCheck,
  Utensils,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { PosOrder } from '../types/erp';
import { ChannelLogo, getOrderTypeStyle } from './OrderChannelBadge';
import { SerratedPaper } from './TokenReceiptModal';

export const KdsPage: React.FC = () => {
  const { orders, updateOrderStatus, voidPosOrder, setActiveSection } = useErp();

  const [voidTarget, setVoidTarget] = useState<PosOrder | null>(null);
  const [managerPin, setManagerPin] = useState('');
  const [voidReason, setVoidReason] = useState('Customer requested cancellation');
  const [pinError, setPinError] = useState('');

  const preparing = orders.filter((o) => o.status === 'PREPARING');
  const ready = orders.filter((o) => o.status === 'READY');
  const completed = orders.filter((o) => o.status === 'COLLECTED' || o.status === 'VOIDED');

  const handleConfirmVoid = () => {
    if (managerPin !== '1234') {
      setPinError('Invalid Manager PIN');
      return;
    }
    if (voidTarget) {
      voidPosOrder(voidTarget.id, voidReason);
      setVoidTarget(null);
      setManagerPin('');
      setPinError('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-none border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            <span className="text-xs font-bold text-slate-700">
              Preparing: <span className="tabular-nums">{preparing.length}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span className="text-xs font-bold text-slate-700">
              Ready for Pickup: <span className="tabular-nums">{ready.length}</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A8A] py-0.5 pr-2.5 pl-1 text-[11px] font-bold text-white">
            <ChannelLogo channel="DINE_IN" size="sm" />
            <span>Dine-In</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#9A3412] py-0.5 pr-2.5 pl-1 text-[11px] font-bold text-white">
            <ChannelLogo channel="TAKEAWAY" size="sm" />
            <span>Takeaway</span>
          </span>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="text-xs font-bold text-slate-500">
              Collected / Voided: <span className="tabular-nums">{completed.length}</span>
            </span>
          </div>
        </div>

        <button
          onClick={() => setActiveSection('token-display')}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 sm:w-auto"
        >
          <MonitorPlay className="h-4 w-4 text-[#FF5A1F]" />
          Open Customer &ldquo;Order Ready&rdquo; TV Screen
        </button>
      </div>

      {/* KDS Columns (Classic 2-Column Side-by-Side Serrated Paper Slips) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Preparing Queue */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Utensils className="h-4 w-4 text-amber-500" />
              Assembly &amp; Preparing Queue ({preparing.length})
            </h3>
          </div>

          {preparing.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
              No active orders in preparation. Punch an order from POS to see it live.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {preparing.map((ord) => {
                const typeStyle = getOrderTypeStyle(ord.orderType);
                return (
                  <SerratedPaper key={ord.id} strokeColor={typeStyle.ticketStroke} bgColor="#FFFFFF">
                    <div className="flex flex-col justify-between p-4">
                      <div>
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-black text-slate-900 tabular-nums">
                              #{ord.tokenNo}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-md py-0.5 pr-2 pl-1 text-[10px] font-extrabold uppercase ${typeStyle.badgeClass}`}
                            >
                              <ChannelLogo channel={ord.orderType} size="sm" />
                              <span>{typeStyle.label}</span>
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 tabular-nums">
                            <Clock className="h-3 w-3" />
                            {ord.elapsedMins}m
                          </span>
                        </div>

                        <ul className="mt-3 space-y-1.5">
                          {ord.items.map((item, idx) => (
                            <li
                              key={`${item.itemId}-${idx}`}
                              className="flex items-start justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="font-semibold text-slate-800">{item.name}</span>
                                {item.customizationNote && (
                                  <p className="text-[10px] text-slate-500">
                                    {item.customizationNote}
                                  </p>
                                )}
                              </div>
                              <span className="shrink-0 bg-orange-50 px-2 py-0.5 font-extrabold text-[#FF5A1F] tabular-nums">
                                ×{item.qty}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                        <button
                          onClick={() => updateOrderStatus(ord.id, 'READY')}
                          className="flex flex-1 items-center justify-center gap-1.5 bg-emerald-600 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Ready
                        </button>
                        <button
                          onClick={() => setVoidTarget(ord)}
                          title="Void with Manager PIN"
                          className="border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </SerratedPaper>
                );
              })}
            </div>
          )}
        </div>

        {/* Ready for Pickup Queue */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <PackageCheck className="h-4 w-4 text-emerald-600" />
              Ready for Counter Pickup ({ready.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {ready.map((ord) => {
              const typeStyle = getOrderTypeStyle(ord.orderType);
              return (
                <SerratedPaper key={ord.id} strokeColor="#10B981" bgColor="#FFFFFF">
                  <div className="flex flex-col justify-between p-4">
                    <div>
                      <div className="flex items-center justify-between border-b border-emerald-200/70 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-black text-emerald-900 tabular-nums">
                            #{ord.tokenNo}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md py-0.5 pr-2 pl-1 text-[10px] font-extrabold uppercase ${typeStyle.badgeClass}`}
                          >
                            <ChannelLogo channel={ord.orderType} size="sm" />
                            <span>{typeStyle.label}</span>
                          </span>
                        </div>
                        <span className="bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                          READY
                        </span>
                      </div>
                      <ul className="mt-3 space-y-1.5">
                        {ord.items.map((item, idx) => (
                          <li
                            key={`${item.itemId}-${idx}`}
                            className="flex items-start justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-800">{item.name}</span>
                              {item.customizationNote && (
                                <p className="text-[10px] text-slate-500">
                                  {item.customizationNote}
                                </p>
                              )}
                            </div>
                            <span className="shrink-0 font-bold text-slate-700 tabular-nums">
                              ×{item.qty}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-emerald-200/70 pt-3">
                      <button
                        onClick={() => updateOrderStatus(ord.id, 'COLLECTED')}
                        className="flex-1 bg-slate-900 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                      >
                        Handed Over / Collected
                      </button>
                    </div>
                  </div>
                </SerratedPaper>
              );
            })}
          </div>

          {/* Recent Collected / Voided History */}
          {completed.length > 0 && (
            <div className="mt-4 rounded-none border border-[#E5E7EB] bg-white p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Recent Completed / Voided
              </h4>
              <div className="mt-2.5 space-y-2">
                {completed.slice(0, 4).map((ord) => (
                  <div
                    key={ord.id}
                    className="flex items-center justify-between text-xs text-slate-600"
                  >
                    <span className="font-bold text-slate-800 tabular-nums">#{ord.tokenNo}</span>
                    <span>
                      ₹{ord.grandTotal} · {ord.paymentMode}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        ord.status === 'VOIDED'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {ord.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Manager PIN Void Modal */}
      {voidTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Void Order #{voidTarget.tokenNo}
                </h4>
                <p className="text-xs text-slate-500">Manager PIN required to void & restore stock</p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Manager PIN</label>
                <input
                  type="password"
                  value={managerPin}
                  onChange={(e) => {
                    setManagerPin(e.target.value);
                    setPinError('');
                  }}
                  placeholder="Enter 4-digit PIN"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#FF5A1F] focus:outline-none"
                />
                {pinError && <p className="mt-1 text-xs font-semibold text-rose-600">{pinError}</p>}
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Void Reason</label>
                <input
                  type="text"
                  value={voidReason}
                  onChange={(e) => setVoidReason(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => {
                  setVoidTarget(null);
                  setPinError('');
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmVoid}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Confirm Void
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

