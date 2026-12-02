import React, { useEffect, useState } from 'react';
import { BellRing, ChefHat, Clock, Volume2 } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { ChannelLogo, getOrderTypeStyle } from './OrderChannelBadge';

export const TokenDisplayPage: React.FC = () => {
  const { orders } = useErp();
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  useEffect(() => {
    const t = window.setInterval(() => {
      setClock(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  const readyTokens = orders.filter((o) => o.status === 'READY');
  const preparingTokens = orders.filter((o) => o.status === 'PREPARING');
  const latestReady = readyTokens[0] ?? null;
  const otherReady = readyTokens.slice(1);

  return (
    <div className="flex min-h-[calc(100vh-58px)] flex-col justify-between bg-[#0F172A] text-white">
      {/* Main Split QSR Queue Board (Neat & Compact KFC / HungerBox style) */}
      <div className="mx-auto grid w-full max-w-[1520px] flex-1 grid-cols-1 gap-3 p-3 sm:gap-4 sm:p-4 lg:grid-cols-2">
        {/* LEFT PANEL: PREPARING */}
        <section className="flex flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-[#182135]">
          <div className="flex items-center justify-between bg-[#F59E0B] px-4 py-2.5 text-slate-950">
            <div className="flex items-center gap-2.5">
              <ChefHat className="h-5 w-5 shrink-0" />
              <div>
                <h2 className="text-base font-black tracking-wide uppercase sm:text-lg">
                  Preparing
                </h2>
                <p className="text-[11px] font-bold text-slate-900/75">
                  Freshly cooking in kitchen
                </p>
              </div>
            </div>
            <span className="rounded-lg bg-slate-950 px-3 py-1 text-sm font-black text-amber-400 tabular-nums">
              {preparingTokens.length}
            </span>
          </div>

          <div className="flex-1 p-3 sm:p-4">
            {preparingTokens.length === 0 ? (
              <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 text-center">
                <Clock className="h-7 w-7 text-slate-500" />
                <p className="mt-2 text-xs font-bold text-slate-400">
                  Kitchen queue is clear
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {preparingTokens.map((t) => {
                  const style = getOrderTypeStyle(t.orderType);
                  return (
                    <div
                      key={t.id}
                      className="flex flex-col items-center justify-center rounded-lg border border-slate-700/90 bg-[#0F172A] px-2.5 py-3 text-center"
                    >
                      <span className="text-2xl font-black tracking-tight text-white tabular-nums sm:text-3xl">
                        {t.tokenNo}
                      </span>
                      <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-bold text-slate-300">
                        <ChannelLogo channel={t.orderType} size="sm" />
                        <span className="truncate">{style.label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANEL: NOW SERVING */}
        <section className="flex flex-col overflow-hidden rounded-xl border border-emerald-500/40 bg-white text-slate-900">
          <div className="flex items-center justify-between bg-[#059669] px-4 py-2.5 text-white">
            <div className="flex items-center gap-2.5">
              <BellRing className="h-5 w-5 shrink-0" />
              <div>
                <h2 className="text-base font-black tracking-wide uppercase sm:text-lg">
                  Now Serving
                </h2>
                <p className="text-[11px] font-semibold text-emerald-100">
                  Collect at Counter #1
                </p>
              </div>
            </div>
            <span className="rounded-lg bg-white px-3 py-1 text-sm font-black text-emerald-700 tabular-nums">
              {readyTokens.length}
            </span>
          </div>

          <div className="flex flex-1 flex-col gap-3 p-3 sm:p-4">
            {readyTokens.length === 0 ? (
              <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-center">
                <Volume2 className="h-7 w-7 text-slate-300" />
                <p className="mt-2 text-xs font-bold text-slate-400">
                  Waiting for next ready order...
                </p>
              </div>
            ) : (
              <>
                {/* Featured Latest Ready Token */}
                {latestReady && (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-600 px-4 py-3.5 text-white">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-black tracking-wider uppercase">
                        <span className="h-1.5 w-1.5 animate-ping rounded-full bg-white" />
                        Ready Now
                      </span>
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-50">
                        <ChannelLogo channel={latestReady.orderType} size="sm" />
                        <span className="truncate">
                          {latestReady.customerName
                            ? `${getOrderTypeStyle(latestReady.orderType).label} · ${latestReady.customerName}`
                            : getOrderTypeStyle(latestReady.orderType).label}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-4xl font-black tracking-tight tabular-nums sm:text-5xl">
                        {latestReady.tokenNo}
                      </p>
                      <p className="text-[10px] font-extrabold tracking-widest text-emerald-100 uppercase">
                        Counter #1
                      </p>
                    </div>
                  </div>
                )}

                {/* Other Ready Tokens Grid */}
                {otherReady.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {otherReady.map((t) => (
                      <div
                        key={t.id}
                        className="flex flex-col items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-3 text-center"
                      >
                        <span className="text-2xl font-black tracking-tight text-emerald-950 tabular-nums sm:text-3xl">
                          {t.tokenNo}
                        </span>
                        <span className="mt-1 text-[10px] font-extrabold tracking-wider text-emerald-700 uppercase">
                          Counter #1
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {/* Bottom Compact Live Bar */}
      <footer className="border-t border-slate-800 bg-[#0B1120] px-4 py-2 text-slate-300">
        <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 font-medium">
            <span className="inline-flex h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            <span>
              Check your token number and collect at Self-Service Counter #1.
            </span>
          </div>
          <span className="font-mono font-bold text-slate-400 tabular-nums">
            LIVE · {clock}
          </span>
        </div>
      </footer>
    </div>
  );
};
