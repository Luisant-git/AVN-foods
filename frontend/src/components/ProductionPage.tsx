import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  Eye,
  Layers,
  Plus,
  Scale,
  Search,
  Send,
  Sparkles,
  Store,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { isPackagingConsumable } from '../data/mockData';
import { ProductionBatch } from '../types/erp';
import { DishArtwork } from './DishArtwork';

type BatchStatus = ProductionBatch['status'];

interface DraftIssueLine {
  itemId: string;
  grossWeight: number;
  trimWastage: number;
}

interface DropdownOption {
  value: string;
  label: string;
  subLabel?: string;
  badge?: string;
  group?: string;
  artworkItem?: Parameters<typeof DishArtwork>[0]['item'];
  iconType?: 'customer' | 'outlet';
}

const SearchableDropdown: React.FC<{
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  compact?: boolean;
  searchable?: boolean;
}> = ({
  value,
  onChange,
  options,
  placeholder = 'Select option',
  searchPlaceholder = 'Search...',
  compact = false,
  searchable,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [pos, setPos] = useState<{ top: number; left: number; width: number; openUp: boolean }>({
    top: 0,
    left: 0,
    width: 280,
    openUp: false,
  });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  const updatePosition = () => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 280 && rect.top > 280;
    setPos({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(12, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 300) - 12)),
      width: Math.max(rect.width, 300),
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleOutside = (e: MouseEvent) => {
      if (
        menuRef.current?.contains(e.target as Node) ||
        btnRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleScroll = () => updatePosition();
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleScroll);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleScroll);
    };
  }, [open]);

  const showSearch = searchable ?? options.length > 4;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!showSearch || !q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.subLabel ?? '').toLowerCase().includes(q) ||
        (o.group ?? '').toLowerCase().includes(q)
    );
  }, [options, search, showSearch]);

  const groups = useMemo(() => {
    const map = new Map<string, DropdownOption[]>();
    for (const opt of filtered) {
      const g = opt.group ?? '';
      const arr = map.get(g) ?? [];
      arr.push(opt);
      map.set(g, arr);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          setSearch('');
          setOpen((prev) => !prev);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border-2 bg-white text-left transition ${
          open ? 'border-[#FF5A1F] ring-2 ring-orange-500/15' : 'border-slate-300 hover:border-[#FF5A1F]'
        } ${compact ? 'h-10 px-2.5' : 'h-11 px-3.5'}`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {selected?.artworkItem ? (
            <DishArtwork
              item={selected.artworkItem}
              className={compact ? 'h-6 w-6 shrink-0 rounded-md' : 'h-7 w-7 shrink-0 rounded-lg'}
            />
          ) : selected?.iconType === 'customer' ? (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[#FF5A1F]">
              <User className="h-3.5 w-3.5" />
            </span>
          ) : selected?.iconType === 'outlet' ? (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Store className="h-3.5 w-3.5" />
            </span>
          ) : null}
          <span className="min-w-0">
            <span
              className={`block truncate text-xs ${
                selected ? 'font-extrabold text-slate-950' : 'font-semibold text-slate-400'
              }`}
            >
              {selected?.label ?? placeholder}
            </span>
            {!compact && selected?.subLabel && (
              <span className="block truncate text-[10px] font-semibold text-slate-500">
                {selected.subLabel}
              </span>
            )}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {selected?.badge && (
            <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 sm:inline-block">
              {selected.badge}
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform ${open ? 'rotate-180 text-[#FF5A1F]' : ''}`}
          />
        </span>
      </button>

      {open && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            top: pos.openUp ? undefined : pos.top,
            bottom: pos.openUp ? window.innerHeight - pos.top : undefined,
            left: pos.left,
            width: pos.width,
            zIndex: 70,
          }}
          className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-white shadow-2xl"
        >
          {showSearch && (
            <div className="border-b border-slate-100 bg-slate-50 p-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-8 text-xs font-bold text-slate-900 placeholder:font-medium placeholder:text-slate-400 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto p-1.5">
            {groups.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs font-semibold text-slate-400">
                No matching options found
              </p>
            ) : (
              groups.map(([groupName, groupOpts]) => (
                <div key={groupName || 'default'} className="mb-1 last:mb-0">
                  {groupName && (
                    <p className="px-2.5 pt-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      {groupName}
                    </p>
                  )}
                  <div className="space-y-0.5">
                    {groupOpts.map((opt) => {
                      const isActive = opt.value === value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            onChange(opt.value);
                            setOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                            isActive
                              ? 'bg-orange-50 text-[#FF5A1F]'
                              : 'text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            {opt.artworkItem ? (
                              <DishArtwork
                                item={opt.artworkItem}
                                className="h-7 w-7 shrink-0 rounded-lg"
                              />
                            ) : opt.iconType === 'customer' ? (
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[#FF5A1F]">
                                <User className="h-3.5 w-3.5" />
                              </span>
                            ) : opt.iconType === 'outlet' ? (
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                                <Store className="h-3.5 w-3.5" />
                              </span>
                            ) : null}
                            <span className="min-w-0">
                              <span className="block truncate text-xs font-extrabold text-slate-950">
                                {opt.label}
                              </span>
                              {opt.subLabel && (
                                <span className="block truncate text-[11px] font-semibold text-slate-500">
                                  {opt.subLabel}
                                </span>
                              )}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            {opt.badge && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                {opt.badge}
                              </span>
                            )}
                            {isActive && <Check className="h-4 w-4 text-[#FF5A1F]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </>
  );
};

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

  const [showEntryPage, setShowEntryPage] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | BatchStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Single kitchen prepared items pulled directly from Kitchen Prep Master (SEMI_FINISHED only)
  const targetCandidates = useMemo(
    () => items.filter((i) => i.type === 'SEMI_FINISHED'),
    [items]
  );
  const storeRawCandidates = useMemo(
    () => items.filter((i) => i.type === 'RAW_MATERIAL' && !isPackagingConsumable(i.category)),
    [items]
  );

  const TARGET_CUSTOMER_OUTLET_OPTIONS = ['Outlet', 'Customer'] as const;

  const [targetItemId, setTargetItemId] = useState<string>('');
  const [plannedQty, setPlannedQty] = useState<number>(100);
  const [counterName, setCounterName] = useState<string>('Outlet');
  const [draftMaterials, setDraftMaterials] = useState<DraftIssueLine[]>([]);

  // Modals: View Materials & Log Output Yield
  const [viewMaterialsBatch, setViewMaterialsBatch] = useState<ProductionBatch | null>(null);
  const [completeModalBatch, setCompleteModalBatch] = useState<ProductionBatch | null>(null);
  const [actualOutput, setActualOutput] = useState<number>(95);

  const counterLowItems = useMemo(
    () =>
      items.filter(
        (i) =>
          i.type === 'SEMI_FINISHED' &&
          (i.counterStock ?? i.storeStock) <= (i.counterMinThreshold ?? i.reorderLevel)
      ),
    [items]
  );

  const kpi = useMemo(() => {
    const inProgress = batches.filter((b) => b.status === 'IN_PROGRESS').length;
    const completed = batches.filter((b) => b.status === 'COMPLETED').length;
    const dispatched = batches.filter((b) => b.status === 'DISPATCHED').length;
    const alerts = batches.filter((b) => b.varianceFlag !== 'OK').length;
    return { inProgress, completed, dispatched, alerts };
  }, [batches]);

  const filteredBatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return batches.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.batchCode.toLowerCase().includes(q) ||
        b.targetItemName.toLowerCase().includes(q) ||
        b.supervisor.toLowerCase().includes(q) ||
        (b.counterName ?? '').toLowerCase().includes(q)
      );
    });
  }, [batches, statusFilter, searchQuery]);

  const buildMaterialsFromBom = (targetId: string, qty: number): DraftIssueLine[] => {
    const bom = boms.find((b) => b.targetItemId === targetId);
    if (bom && bom.ingredients.length > 0) {
      const scale = bom.batchYieldQty > 0 ? qty / bom.batchYieldQty : 1;
      const bomRows = bom.ingredients
        .filter((ing) => storeRawCandidates.some((s) => s.id === ing.itemId))
        .map((ing) => {
          const grossWeight = Math.round(ing.grossQty * scale * 100) / 100;
          const trimWastage = Math.round(grossWeight * (ing.trimLossPct / 100) * 100) / 100;
          return { itemId: ing.itemId, grossWeight, trimWastage };
        });
      if (bomRows.length > 0) return bomRows;
    }
    return [{ itemId: '', grossWeight: 0, trimWastage: 0 }];
  };

  const openProductionEntry = (presetTargetId?: string, presetQty?: number) => {
    const firstNonComboBomTarget = boms.find((b) =>
      targetCandidates.some((c) => c.id === b.targetItemId)
    )?.targetItemId;
    const chosenId =
      presetTargetId ||
      firstNonComboBomTarget ||
      targetCandidates[0]?.id ||
      '';
    const matchingBom = boms.find((b) => b.targetItemId === chosenId);
    const chosenQty = presetQty ?? matchingBom?.batchYieldQty ?? 50;

    setTargetItemId(chosenId);
    setPlannedQty(chosenQty);
    setCounterName((prev) =>
      prev === 'Customer' || prev === 'Outlet' ? prev : 'Outlet'
    );
    setDraftMaterials(buildMaterialsFromBom(chosenId, chosenQty));
    setShowEntryPage(true);
  };

  const handleTargetChange = (nextTargetId: string) => {
    const matchingBom = boms.find((b) => b.targetItemId === nextTargetId);
    const nextQty = matchingBom?.batchYieldQty ?? plannedQty;

    setTargetItemId(nextTargetId);
    setPlannedQty(nextQty);
    setDraftMaterials(buildMaterialsFromBom(nextTargetId, nextQty));
  };

  const handlePlannedQtyChange = (nextQty: number) => {
    const safeQty = Math.max(1, nextQty);
    setPlannedQty(safeQty);
    if (boms.some((b) => b.targetItemId === targetItemId)) {
      const bomRows = buildMaterialsFromBom(targetItemId, safeQty);
      const customRows = draftMaterials.filter(
        (r) => !r.itemId || !bomRows.some((b) => b.itemId === r.itemId)
      );
      setDraftMaterials([...bomRows, ...customRows]);
    }
  };

  const selectedTargetItem =
    targetCandidates.find((i) => i.id === targetItemId) ?? targetCandidates[0];
  const selectedBom = selectedTargetItem
    ? boms.find((b) => b.targetItemId === selectedTargetItem.id)
    : undefined;

  const computedIssueSummary = useMemo(() => {
    let totalCost = 0;
    let validCount = 0;
    const rows = draftMaterials.map((row) => {
      const mat = storeRawCandidates.find((m) => m.id === row.itemId);
      const itemName = mat?.name ?? '';
      const unit = mat?.uom.issueUnit ?? '';
      const netConsumed = Math.max(0, Math.round((row.grossWeight - row.trimWastage) * 100) / 100);
      const cost = mat ? Math.round(row.grossWeight * mat.unitCost * 100) / 100 : 0;
      const isValid = Boolean(mat) && row.grossWeight > 0;
      if (isValid) {
        totalCost += cost;
        validCount += 1;
      }
      return { row, mat, itemName, unit, netConsumed, cost, isValid };
    });
    return {
      rows,
      totalCost: Math.round(totalCost * 100) / 100,
      validCount,
    };
  }, [draftMaterials, storeRawCandidates]);

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTargetItem) return;
    const resolvedName = selectedTargetItem.name;
    const resolvedUnit = selectedTargetItem.uom.sellUnit ?? selectedTargetItem.uom.issueUnit ?? 'Units';
    const resolvedTargetId = selectedTargetItem.id;

    const issuedMaterials = computedIssueSummary.rows
      .filter((r) => r.isValid && r.mat)
      .map(({ row, mat, netConsumed, cost }) => ({
        itemId: mat!.id,
        itemName: mat!.name,
        unit: mat!.uom.issueUnit,
        grossWeight: row.grossWeight,
        trimWastage: row.trimWastage,
        netConsumed,
        cost,
      }));

    if (issuedMaterials.length === 0) return;

    const newBatch: ProductionBatch = {
      id: `B-${Date.now().toString().slice(-4)}`,
      batchCode: `BATCH-CK-${Math.floor(2704 + Math.random() * 900)}`,
      targetItemId: resolvedTargetId,
      targetItemName: resolvedName,
      plannedQty,
      actualOutputQty: 0,
      unit: resolvedUnit,
      expectedYieldPct: selectedBom?.expectedYieldPct ?? 95,
      actualYieldPct: 0,
      varianceQty: 0,
      varianceFlag: 'OK',
      status: 'IN_PROGRESS',
      supervisor: roleDef.personName,
      startedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      counterName: counterName.trim() || 'Counter #1',
      issuedMaterials,
    };

    createProductionBatch(newBatch);
    setShowEntryPage(false);
  };

  if (showEntryPage) {
    return (
      <form onSubmit={handleCreateBatch} className="space-y-5">
        {/* Clean Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-[#E5E7EB] bg-white px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowEntryPage(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Batches
            </button>
            <div className="flex items-center gap-2.5">
              <div className="hidden h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-[#FF5A1F] sm:flex">
                <ChefHat className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Production Entry &amp; Raw Material Issue
                </h2>
                <p className="text-xs text-slate-500">
                  Select dish or batter, enter planned yield, and issue materials from Central Store.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Section 1: Batch Header & Target Output */}
        <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
          <div className="flex items-center justify-between border-b border-indigo-100 bg-indigo-50/70 px-5 py-3">
            <div className="flex items-center gap-2">
              <ChefHat className="h-4 w-4 text-indigo-600" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-900">
                1. Batch Plan &amp; Target Output
              </h3>
            </div>
            {selectedBom && (
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                BOM Auto-Loaded ({selectedBom.expectedYieldPct}% target yield)
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600">
                Single Prepared Item{' '}
                <span className="font-normal text-slate-400">
                  (from Kitchen Prep Master)
                </span>
              </label>
              {targetCandidates.length === 0 ? (
                <div className="mt-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-800">
                  No prepared items found in Kitchen Prep Master. Add single food items there first.
                </div>
              ) : (
                <div className="mt-1">
                  <SearchableDropdown
                    value={selectedTargetItem?.id ?? ''}
                    onChange={handleTargetChange}
                    searchPlaceholder="Search Kitchen Prep item or category..."
                    options={targetCandidates.map((item) => ({
                      value: item.id,
                      label: item.name,
                      subLabel: `${item.category} · ${item.uom.issueUnit} (Stock: ${item.counterStock ?? item.storeStock} ${item.uom.issueUnit})`,
                      badge: boms.some((b) => b.targetItemId === item.id) ? 'BOM Ready' : undefined,
                      group: item.category,
                      artworkItem: item,
                    }))}
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600">
                Planned Qty ({selectedTargetItem?.uom.issueUnit ?? 'Units'})
              </label>
              <input
                type="number"
                min={1}
                step="1"
                required
                value={plannedQty}
                onChange={(e) => handlePlannedQtyChange(Number(e.target.value))}
                className="mt-1 h-11 w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-sm font-black text-slate-950 tabular-nums focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-700">
                Target Customer / Outlet
              </label>
              <div className="mt-1">
                <SearchableDropdown
                  searchable={false}
                  value={
                    counterName === 'Customer' || counterName === 'Outlet' ? counterName : 'Outlet'
                  }
                  onChange={setCounterName}
                  options={TARGET_CUSTOMER_OUTLET_OPTIONS.map((opt) => ({
                    value: opt,
                    label: opt,
                    iconType: opt === 'Customer' ? ('customer' as const) : ('outlet' as const),
                  }))}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Raw Materials & Trim Loss Table */}
        <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/70 px-5 py-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-700" />
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                  2. Issued Raw Materials &amp; Trim Loss ({draftMaterials.length})
                </h3>
                <p className="text-[11px] text-emerald-800/80">
                  Gross quantities entered below will be deducted from Central Store Stock.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {draftMaterials.some((d) => d.itemId) && (
                <button
                  type="button"
                  onClick={() =>
                    setDraftMaterials([{ itemId: '', grossWeight: 0, trimWastage: 0 }])
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Clear All
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setDraftMaterials((prev) => [
                    ...prev,
                    { itemId: '', grossWeight: 0, trimWastage: 0 },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Material
              </button>
            </div>
          </div>

          <div className="p-5">
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Material (Central Store)</th>
                    <th className="w-28 px-3 py-2.5 text-right">Gross Weight</th>
                    <th className="w-24 px-3 py-2.5 text-center">UoM</th>
                    <th className="w-28 px-3 py-2.5 text-right">Prep Wastage</th>
                    <th className="w-28 px-3 py-2.5 text-right">Net Consumed</th>
                    <th className="w-28 px-3 py-2.5 text-right">Est. Cost</th>
                    <th className="w-12 px-2 py-2.5 text-center">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {computedIssueSummary.rows.map(({ row, mat, unit, netConsumed, cost }, idx) => (
                    <tr key={`${row.itemId || 'empty'}-${idx}`} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-bold text-slate-400 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2.5">
                        <SearchableDropdown
                          compact
                          value={row.itemId}
                          placeholder="Select Raw Material from Store..."
                          searchPlaceholder="Search Central Store Raw Material..."
                          onChange={(nextId) =>
                            setDraftMaterials((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, itemId: nextId } : r))
                            )
                          }
                          options={storeRawCandidates.map((m) => ({
                            value: m.id,
                            label: m.name,
                            subLabel: `Stock: ${m.storeStock} ${m.uom.issueUnit} · ₹${m.unitCost}/${m.uom.issueUnit}`,
                            group: m.category,
                          }))}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min={0.1}
                          step="0.1"
                          placeholder="0"
                          value={row.grossWeight === 0 ? '' : row.grossWeight}
                          onChange={(e) =>
                            setDraftMaterials((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, grossWeight: Math.max(0, Number(e.target.value) || 0) } : r
                              )
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-right font-bold text-slate-900 placeholder:font-semibold placeholder:text-slate-400 tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          {unit || '—'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min={0}
                          step="0.05"
                          placeholder="0"
                          value={row.trimWastage === 0 ? '' : row.trimWastage}
                          onChange={(e) =>
                            setDraftMaterials((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, trimWastage: Math.max(0, Number(e.target.value) || 0) } : r
                              )
                            )
                          }
                          className="w-full rounded-lg border border-rose-200 bg-rose-50/40 px-2.5 py-1.5 text-right font-bold text-rose-700 placeholder:font-semibold placeholder:text-slate-400 tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-slate-800 tabular-nums">
                        {mat && row.grossWeight > 0 ? `${netConsumed} ${unit}` : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-slate-900 tabular-nums">
                        {mat && row.grossWeight > 0 ? `₹${cost.toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <button
                          type="button"
                          disabled={draftMaterials.length <= 1}
                          onClick={() =>
                            setDraftMaterials((prev) =>
                              prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                            )
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Total Material Cost
                  </p>
                  <p className="text-sm font-black text-slate-900 tabular-nums">
                    ₹{computedIssueSummary.totalCost.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Est. Cost / {selectedTargetItem?.uom.issueUnit ?? 'Unit'}
                  </p>
                  <p className="text-sm font-black text-[#FF5A1F] tabular-nums">
                    ₹{plannedQty > 0 ? (computedIssueSummary.totalCost / plannedQty).toFixed(2) : '0.00'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowEntryPage(false)}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedTargetItem || computedIssueSummary.validCount === 0}
                  className="rounded-xl bg-[#FF5A1F] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#E54D16] disabled:opacity-50"
                >
                  Issue Materials &amp; Start Batch
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 rounded-none border border-[#E5E7EB] bg-white px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Central Kitchen Production &amp; Yield
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Create production entries, log yield output, and dispatch prepared batches to counter.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openProductionEntry()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B2B] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#E5581C]"
        >
          <Plus className="h-4 w-4" />
          New Production Entry
        </button>
      </div>

      {/* 4-Card KPI Summary */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            In Progress
          </p>
          <p className="mt-1 text-2xl font-black text-amber-600 tabular-nums">{kpi.inProgress}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Cooking in kitchen</p>
        </div>
        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Ready to Dispatch
          </p>
          <p className="mt-1 text-2xl font-black text-blue-600 tabular-nums">{kpi.completed}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Yield logged, awaiting send</p>
        </div>
        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Dispatched Today
          </p>
          <p className="mt-1 text-2xl font-black text-emerald-600 tabular-nums">{kpi.dispatched}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Stocked at counters</p>
        </div>
        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Yield Variance Alerts
          </p>
          <p className="mt-1 text-2xl font-black text-rose-600 tabular-nums">{kpi.alerts}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Batches below expected %</p>
        </div>
      </div>

      {/* Actionable Low-Stock Single Prep Suggestions */}
      {counterLowItems.length > 0 && (
        <div className="rounded-none border border-amber-200 bg-amber-50/50 px-5 py-3.5">
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            Suggested Batches (Below Minimum Prep Stock)
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2.5">
            {counterLowItems.map((item) => {
              const suggestedQty = Math.max(25, item.reorderLevel * 2);
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs shadow-2xs"
                >
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-100">
                    <DishArtwork
                      artworkKey={item.artworkKey}
                      imageUrl={item.imageUrl}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">{item.name}</p>
                    <p className="text-[11px] font-semibold text-amber-700 tabular-nums">
                      Outlet: {item.counterStock ?? item.storeStock} / Min{' '}
                      {item.counterMinThreshold ?? item.reorderLevel} {item.uom.issueUnit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openProductionEntry(item.id, suggestedQty)}
                    className="ml-1 shrink-0 rounded-lg bg-[#111827] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#FF6B2B]"
                  >
                    + Produce
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Clean Batches Enterprise Table */}
      <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: `All Batches (${batches.length})` },
                { id: 'IN_PROGRESS', label: `In Progress (${kpi.inProgress})` },
                { id: 'COMPLETED', label: `Completed (${kpi.completed})` },
                { id: 'DISPATCHED', label: `Dispatched (${kpi.dispatched})` },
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
              placeholder="Search batch code, dish or chef..."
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
          <table className="w-full min-w-[880px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Batch &amp; Chef</th>
                <th className="px-4 py-3">Dish / Product</th>
                <th className="px-4 py-3 text-right">Planned vs Actual</th>
                <th className="px-4 py-3 text-right">Materials Cost</th>
                <th className="px-4 py-3">Status &amp; Yield</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-400">
                    No production batches found. Click &ldquo;New Production Entry&rdquo; to start one.
                  </td>
                </tr>
              ) : (
                filteredBatches.map((batch) => {
                  const totalCost = Math.round(
                    batch.issuedMaterials.reduce((s, m) => s + m.cost, 0) * 100
                  ) / 100;
                  const isVariance = batch.varianceFlag !== 'OK';
                  return (
                    <tr key={batch.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 align-top">
                        <p className="font-mono text-xs font-extrabold text-slate-900">
                          {batch.batchCode}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {batch.supervisor} · {batch.startedAt}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-bold text-slate-900">{batch.targetItemName}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          Target: {batch.counterName ?? 'Counter #1'}
                          {batch.dispatchedAt ? ` · Sent ${batch.dispatchedAt}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right align-top">
                        <p className="font-extrabold text-slate-900 tabular-nums">
                          {batch.actualOutputQty > 0 ? batch.actualOutputQty : '—'} / {batch.plannedQty}{' '}
                          {batch.unit}
                        </p>
                        {batch.actualYieldPct > 0 && (
                          <p className="mt-0.5 text-[11px] font-semibold text-slate-500 tabular-nums">
                            {batch.actualYieldPct}% yield
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right align-top">
                        <p className="font-bold text-slate-900 tabular-nums">
                          ₹{totalCost.toLocaleString('en-IN')}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {batch.issuedMaterials.length} items issued
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              batch.status === 'DISPATCHED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : batch.status === 'COMPLETED'
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {batch.status.replace('_', ' ')}
                          </span>
                          {isVariance && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                              <AlertTriangle className="h-3 w-3" />
                              {batch.varianceQty} {batch.unit} variance
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right align-top">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewMaterialsBatch(batch)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5 text-slate-500" />
                            Materials
                          </button>

                          {batch.status === 'IN_PROGRESS' && (
                            <button
                              type="button"
                              onClick={() => {
                                setCompleteModalBatch(batch);
                                setActualOutput(batch.plannedQty);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#111827] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                            >
                              <Scale className="h-3.5 w-3.5" />
                              Log Output
                            </button>
                          )}

                          {batch.status === 'COMPLETED' && (
                            <button
                              type="button"
                              onClick={() => dispatchBatchToCounter(batch.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Dispatch
                            </button>
                          )}

                          {batch.status === 'DISPATCHED' && (
                            <span className="inline-flex items-center gap-1 px-1.5 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Sent
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Issued Raw Materials Modal */}
      {viewMaterialsBatch && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewMaterialsBatch(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-extrabold text-slate-900">
                    {viewMaterialsBatch.targetItemName}
                  </h4>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                    {viewMaterialsBatch.batchCode}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Supervisor: {viewMaterialsBatch.supervisor} · Planned: {viewMaterialsBatch.plannedQty}{' '}
                  {viewMaterialsBatch.unit}
                  {viewMaterialsBatch.actualOutputQty > 0
                    ? ` · Actual: ${viewMaterialsBatch.actualOutputQty} ${viewMaterialsBatch.unit}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewMaterialsBatch(null)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <th className="px-3.5 py-2.5">Issued Material</th>
                    <th className="px-3.5 py-2.5 text-right">Gross Weight</th>
                    <th className="px-3.5 py-2.5 text-right">Trim Loss</th>
                    <th className="px-3.5 py-2.5 text-right">Net Consumed</th>
                    <th className="px-3.5 py-2.5 text-right">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewMaterialsBatch.issuedMaterials.map((mat) => (
                    <tr key={mat.itemId}>
                      <td className="px-3.5 py-2.5 font-bold text-slate-800">{mat.itemName}</td>
                      <td className="px-3.5 py-2.5 text-right text-slate-600 tabular-nums">
                        {mat.grossWeight} {mat.unit}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-semibold text-rose-600 tabular-nums">
                        -{mat.trimWastage} {mat.unit}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-bold text-slate-900 tabular-nums">
                        {mat.netConsumed} {mat.unit}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-extrabold text-slate-900 tabular-nums">
                        ₹{mat.cost.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Log Output & Yield Modal */}
      {completeModalBatch && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setCompleteModalBatch(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl">
            <h3 className="text-sm font-extrabold text-slate-900">
              Log Output &amp; Yield · {completeModalBatch.batchCode}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {completeModalBatch.targetItemName} (Planned: {completeModalBatch.plannedQty}{' '}
              {completeModalBatch.unit})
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
                  {completeModalBatch.unit} below plan and will be flagged for Manager review.
                </p>
              )}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCompleteModalBatch(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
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
