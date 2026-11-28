import React from 'react';
import { BellRing, Clock } from 'lucide-react';
import { useErp } from '../context/ErpContext';

export const TokenDisplayPage: React.FC = () => {
  const { orders } = useErp();

  const readyTokens = orders.filter((o) => o.status === 'READY');
  const preparingTokens = orders.filter((o) => o.status === 'PREPARING');

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 p-4 sm:gap-6 sm:p-6 md:grid-cols-2 lg:p-10">
      {/* Now Serving / Ready */}
      <div className="rounded-none border border-[#E5E7EB] border-t-4 border-t-emerald-500 bg-white p-4 sm:p-6">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-emerald-50 text-emerald-600">
              <BellRing className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-black tracking-tight text-emerald-700 sm:text-xl">NOW SERVING</h2>
              <p className="text-xs text-[#6B7280]">Please collect at Self-Service Counter</p>
            </div>
          </div>
          <span className="border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-extrabold text-emerald-700 tabular-nums">
            {readyTokens.length}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4">
          {readyTokens.map((t) => (
            <div
              key={t.id}
              className="flex flex-col items-center justify-center rounded-none border border-emerald-200 bg-emerald-50/70 py-6 text-center sm:py-7"
            >
              <span className="text-3xl font-black tracking-tight text-emerald-950 tabular-nums sm:text-4xl">
                {t.tokenNo}
              </span>
              <span className="mt-1.5 text-xs font-bold uppercase tracking-widest text-emerald-700">
                Counter #1
              </span>
            </div>
          ))}
          {readyTokens.length === 0 && (
            <p className="col-span-full py-12 text-center text-sm text-slate-400">
              Waiting for ready tokens...
            </p>
          )}
        </div>
      </div>

      {/* Preparing */}
      <div className="rounded-none border border-[#E5E7EB] border-t-4 border-t-[#FF6B2B] bg-white p-4 sm:p-6">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-orange-50 text-[#FF6B2B]">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-black tracking-tight text-[#111827] sm:text-xl">PREPARING</h2>
              <p className="text-xs text-[#6B7280]">Freshly assembling in kitchen</p>
            </div>
          </div>
          <span className="border border-orange-200 bg-orange-50 px-3 py-1 text-sm font-extrabold text-[#FF6B2B] tabular-nums">
            {preparingTokens.length}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {preparingTokens.map((t) => (
            <div
              key={t.id}
              className="flex flex-col items-center justify-center rounded-none border border-[#E5E7EB] bg-[#F8F9FB] py-5 text-center"
            >
              <span className="text-xl font-extrabold text-[#111827] tabular-nums sm:text-2xl">
                {t.tokenNo}
              </span>
              <span className="mt-1 text-[11px] font-semibold text-[#6B7280]">
                ~{t.elapsedMins + 2} min
              </span>
            </div>
          ))}
          {preparingTokens.length === 0 && (
            <p className="col-span-full py-12 text-center text-sm text-slate-400">
              No tokens currently preparing.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
