import React, { useState } from 'react';
import { Clock, Search, Tablet, UserCheck, UtensilsCrossed } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { DiningTable } from '../types/erp';

export const TablesPage: React.FC = () => {
  const { tables, setSelectedTableNumber, setActiveSection, freeTable } = useErp();
  const [search, setSearch] = useState('');
  const [roomFilter, setRoomFilter] = useState<'ALL' | 'Main Indoor Area' | 'Outdoors'>('ALL');
  const [selectedTable, setSelectedTable] = useState<DiningTable | null>(null);

  const areas: Array<'Main Indoor Area' | 'Outdoors'> =
    roomFilter === 'ALL' ? ['Main Indoor Area', 'Outdoors'] : [roomFilter];

  const getTileStyle = (t: DiningTable) => {
    if (t.status === 'AVAILABLE') {
      return 'bg-white border-slate-200/80 text-slate-900 hover:border-emerald-400';
    }
    if (t.status === 'RESERVED') {
      return 'bg-white border-slate-200/80 text-slate-900 hover:border-rose-300';
    }
    const mins = t.occupiedMins ?? 0;
    if (mins >= 35) return 'bg-[#E14B63] border-[#E14B63] text-white';
    if (mins >= 20) return 'bg-[#2B2F52] border-[#2B2F52] text-white';
    if (mins >= 12) return 'bg-[#F8CB54] border-[#F8CB54] text-slate-900';
    return 'bg-[#6D7CF5] border-[#6D7CF5] text-white';
  };

  return (
    <div className="space-y-6">
      {/* Header Controls (Matches Image 1) */}
      <div className="flex flex-col justify-between gap-3 rounded-none border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center">
        <h2 className="text-lg font-extrabold text-slate-900">Tables</h2>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search table..."
              className="rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={roomFilter}
            onChange={(e) =>
              setRoomFilter(e.target.value as 'ALL' | 'Main Indoor Area' | 'Outdoors')
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none"
          >
            <option value="ALL">All rooms</option>
            <option value="Main Indoor Area">Main Indoor Area</option>
            <option value="Outdoors">Outdoors</option>
          </select>
        </div>
      </div>

      {/* Room Grids */}
      {areas.map((area) => {
        const roomTables = tables.filter(
          (t) =>
            t.area === area &&
            (!search.trim() || String(t.number).includes(search.trim()))
        );
        return (
          <div key={area} className="space-y-3">
            <h3 className="text-sm font-extrabold text-slate-800">{area}</h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
              {roomTables.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedTable(t)}
                  className={`flex h-32 flex-col items-center justify-center rounded-none border p-4 transition hover:opacity-95 ${getTileStyle(
                    t
                  )}`}
                >
                  <span className="text-3xl font-black tabular-nums">{t.number}</span>
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-bold">
                    {t.status === 'AVAILABLE' && (
                      <span className="text-emerald-600">Available</span>
                    )}
                    {t.status === 'OCCUPIED' && (
                      <>
                        <Clock className="h-3.5 w-3.5" />
                        <span className="tabular-nums">{t.occupiedMins} min</span>
                      </>
                    )}
                    {t.status === 'RESERVED' && (
                      <span className="flex items-center gap-1 text-rose-600">
                        <UserCheck className="h-3.5 w-3.5" />
                        Reserved
                      </span>
                    )}
                  </div>
                  {t.reservedNote && (
                    <span className="mt-0.5 text-[10px] text-slate-400">{t.reservedNote}</span>
                  )}
                  {t.activeTokenNo && (
                    <span className="mt-1 rounded-full bg-black/15 px-2 py-0.5 text-[10px] font-bold">
                      #{t.activeTokenNo}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {/* Quick Action Modal when tapping a Table */}
      {selectedTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">
              Table #{selectedTable.number} · {selectedTable.area}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {selectedTable.seats} Seats · Status: {selectedTable.status}
              {selectedTable.activeTokenNo ? ` · Active Token #${selectedTable.activeTokenNo}` : ''}
            </p>

            <div className="mt-5 space-y-2.5">
              <button
                onClick={() => {
                  setSelectedTableNumber(selectedTable.number);
                  setSelectedTable(null);
                  setActiveSection('tablet-order');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#21243D] py-2.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Tablet className="h-4 w-4" />
                Open Customer Tablet Order for Table #{selectedTable.number}
              </button>

              <button
                onClick={() => {
                  setSelectedTableNumber(selectedTable.number);
                  setSelectedTable(null);
                  setActiveSection('pos');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B2B] py-2.5 text-xs font-bold text-white hover:bg-[#E5581C]"
              >
                <UtensilsCrossed className="h-4 w-4" />
                Open POS Billing for Table #{selectedTable.number}
              </button>

              {selectedTable.status === 'OCCUPIED' && (
                <button
                  onClick={() => {
                    freeTable(selectedTable.number);
                    setSelectedTable(null);
                  }}
                  className="w-full rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                >
                  Clear & Mark Table Available
                </button>
              )}

              <button
                onClick={() => setSelectedTable(null)}
                className="w-full rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

