import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  Edit2,
  Eye,
  History,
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
import { fetchNextBatchCodeApi } from '../lib/api';
import { MasterItem, ProductionBatch, ProductionBatchOutcome } from '../types/erp';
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
          className={`flex w-full items-center justify-between gap-2 rounded-xl border-2 bg-white text-left transition ${open ? 'border-[#FF5A1F] ring-2 ring-orange-500/15' : 'border-slate-300 hover:border-[#FF5A1F]'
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
                className={`block truncate text-xs ${selected ? 'font-extrabold text-slate-950' : 'font-semibold text-slate-400'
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
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition ${isActive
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
    updateProductionBatch,
    updateBatchOutcome,
    deleteProductionBatch,
    completeProductionBatch,
    dispatchBatchToCounter,
    roleDef,
  } = useErp();

  const todayIso = () => new Date().toISOString().slice(0, 10);

  const [showEntryPage, setShowEntryPage] = useState(false);
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | BatchStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [toast, setToast] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const showToast = (message: string, type: 'error' | 'success' = 'error') => {
    setToast({ type, message });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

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

  // Production Batch Entry state
  const [batchCodeInput, setBatchCodeInput] = useState<string>('');
  const [productionDateInput, setProductionDateInput] = useState<string>(todayIso());
  const [notesInput, setNotesInput] = useState<string>('');
  const [targetItemId, setTargetItemId] = useState<string>('');
  const [plannedQty, setPlannedQty] = useState<number>(100);
  const [counterName, setCounterName] = useState<string>('Outlet');
  const [draftMaterials, setDraftMaterials] = useState<DraftIssueLine[]>([]);

  // Modals: View Materials & Logs, Incremental Outcome Update (+ Update), Quick Finish, Delete Confirm
  const [viewMaterialsBatch, setViewMaterialsBatch] = useState<ProductionBatch | null>(null);
  const [outcomeModalBatch, setOutcomeModalBatch] = useState<ProductionBatch | null>(null);
  const [outcomeItemId, setOutcomeItemId] = useState<string>('');
  const [outcomeAddedQty, setOutcomeAddedQty] = useState<number>(0);
  const [outcomeFinishFlag, setOutcomeFinishFlag] = useState<boolean>(false);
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
        (b.workName ?? '').toLowerCase().includes(q) ||
        b.targetItemName.toLowerCase().includes(q) ||
        b.supervisor.toLowerCase().includes(q) ||
        (b.counterName ?? '').toLowerCase().includes(q)
      );
    });
  }, [batches, statusFilter, searchQuery]);

  const buildMaterialsFromBom = (targetId: string, qty: number): DraftIssueLine[] => {
    if (!targetId) {
      return [{ itemId: '', grossWeight: 0, trimWastage: 0 }];
    }
    const bom = boms.find((b) => b.targetItemId === targetId);
    if (bom && bom.ingredients.length > 0) {
      const scale = bom.batchYieldQty > 0 ? qty / bom.batchYieldQty : 1;
      const bomRows = bom.ingredients
        .map((ing) => {
          const mat = storeRawCandidates.find((s) => s.id === ing.itemId);
          if (!mat) return null;
          const rawWeight = Math.round(ing.grossQty * scale * 100) / 100;
          const grossWeight = Math.min(rawWeight, mat.storeStock);
          const trimWastage = Math.round(grossWeight * (ing.trimLossPct / 100) * 100) / 100;
          return {
            itemId: ing.itemId,
            grossWeight,
            trimWastage,
          };
        })
        .filter((r): r is DraftIssueLine => r !== null);
      if (bomRows.length > 0) return bomRows;
    }

    // Fallback to most recent completed/dispatched batch recipe so past batches work as pre-built templates
    const lastBatch = batches.find(
      (b) => b.targetItemId === targetId && b.issuedMaterials.length > 0
    );
    if (lastBatch) {
      const baseQty = lastBatch.plannedQty > 0 ? lastBatch.plannedQty : qty || 1;
      const scale = qty > 0 && baseQty > 0 ? qty / baseQty : 1;
      const presetRows = lastBatch.issuedMaterials
        .map((m) => {
          const mat = storeRawCandidates.find((s) => s.id === m.itemId);
          if (!mat || mat.storeStock <= 0) return null;
          const scaledGross = Math.round(m.grossWeight * scale * 100) / 100;
          const grossWeight = Math.min(scaledGross, mat.storeStock);
          const scaledTrim = Math.round(m.trimWastage * scale * 100) / 100;
          return {
            itemId: m.itemId,
            grossWeight,
            trimWastage: Math.min(scaledTrim, grossWeight),
          };
        })
        .filter((r): r is DraftIssueLine => r !== null);
      if (presetRows.length > 0) return presetRows;
    }

    return [{ itemId: '', grossWeight: 0, trimWastage: 0 }];
  };

  const resolveNextBatchCodeForItem = (item?: MasterItem) => {
    const usedCodes = new Set(batches.map((b) => b.batchCode.toUpperCase()));
    const seedCode = item?.batchCode?.trim().toUpperCase();
    if (seedCode) {
      if (!usedCodes.has(seedCode)) {
        return seedCode;
      }
      const match = seedCode.match(/^(.*?)(\d+)$/);
      const prefix = match ? match[1] : `${seedCode}-`;
      const padLen = match ? match[2].length : 3;
      let maxNum = match ? parseInt(match[2], 10) : 0;
      for (const code of usedCodes) {
        if (!code.startsWith(prefix)) continue;
        const suffix = code.slice(prefix.length);
        if (/^\d+$/.test(suffix)) {
          maxNum = Math.max(maxNum, parseInt(suffix, 10));
        }
      }
      let candidate = `${prefix}${String(maxNum + 1).padStart(padLen, '0')}`;
      while (usedCodes.has(candidate)) {
        maxNum += 1;
        candidate = `${prefix}${String(maxNum + 1).padStart(padLen, '0')}`;
      }
      return candidate;
    }
    return `BATCH-CK-${batches.length + 2701}`;
  };

  const openProductionEntry = async (
    presetTargetId?: string,
    presetQty?: number,
    presetMaterials?: DraftIssueLine[]
  ) => {
    setFeedback(null);
    setEditingBatchId(null);
    const chosenId = presetTargetId || '';
    const matchingBom = chosenId ? boms.find((b) => b.targetItemId === chosenId) : undefined;
    const lastMatchingBatch = chosenId ? batches.find((b) => b.targetItemId === chosenId) : undefined;
    const chosenItem = chosenId ? targetCandidates.find((c) => c.id === chosenId) : undefined;
    const chosenQty =
      presetQty ??
      (chosenId
        ? matchingBom?.batchYieldQty ??
          (chosenItem && chosenItem.uom.purchaseToIssueFactor > 0
            ? chosenItem.uom.purchaseToIssueFactor
            : undefined) ??
          lastMatchingBatch?.plannedQty ??
          50
        : 0);

    setTargetItemId(chosenId);
    setPlannedQty(chosenQty);
    setProductionDateInput(todayIso());
    setNotesInput('');
    setCounterName((prev) =>
      prev === 'Customer' || prev === 'Outlet' ? prev : 'Outlet'
    );
    setDraftMaterials(presetMaterials ?? buildMaterialsFromBom(chosenId, chosenQty));
    const itemDrivenBatchCode = resolveNextBatchCodeForItem(chosenItem);
    setBatchCodeInput(itemDrivenBatchCode);
    setShowEntryPage(true);

    if (!chosenItem?.batchCode?.trim()) {
      try {
        const next = await fetchNextBatchCodeApi();
        if (next?.batchCode) setBatchCodeInput(next.batchCode);
      } catch {
        // keep fallback sequential code
      }
    }
  };

  const handleRepeatBatch = (batch: ProductionBatch) => {
    const presetMaterials: DraftIssueLine[] = batch.issuedMaterials
      .map((m) => {
        const mat = storeRawCandidates.find((s) => s.id === m.itemId);
        if (!mat || mat.storeStock <= 0) return null;
        const grossWeight = Math.min(m.grossWeight, mat.storeStock);
        return {
          itemId: m.itemId,
          grossWeight,
          trimWastage: Math.min(m.trimWastage, grossWeight),
        };
      })
      .filter((r): r is DraftIssueLine => r !== null);

    void openProductionEntry(
      batch.targetItemId,
      batch.plannedQty,
      presetMaterials.length > 0 ? presetMaterials : undefined
    );
    if (batch.counterName === 'Customer' || batch.counterName === 'Outlet') {
      setCounterName(batch.counterName);
    }
    if (batch.notes) setNotesInput(batch.notes);
  };

  const openEditBatch = (batch: ProductionBatch) => {
    setFeedback(null);
    setEditingBatchId(batch.id);
    setBatchCodeInput(batch.batchCode);
    setProductionDateInput(batch.productionDate ? batch.productionDate.slice(0, 10) : todayIso());
    setNotesInput(batch.notes ?? '');
    setTargetItemId(batch.targetItemId);
    setPlannedQty(batch.plannedQty);
    setCounterName(batch.counterName === 'Customer' ? 'Customer' : 'Outlet');

    setDraftMaterials(
      batch.issuedMaterials.map((m) => ({
        itemId: m.itemId,
        grossWeight: m.grossWeight,
        trimWastage: m.trimWastage,
      }))
    );
    setShowEntryPage(true);
  };

  const handleTargetChange = (nextTargetId: string) => {
    const matchingBom = boms.find((b) => b.targetItemId === nextTargetId);
    const nextItem = targetCandidates.find((c) => c.id === nextTargetId);
    const nextQty =
      matchingBom?.batchYieldQty ??
      (nextItem && nextItem.uom.purchaseToIssueFactor > 0
        ? nextItem.uom.purchaseToIssueFactor
        : 50);

    setTargetItemId(nextTargetId);
    setPlannedQty(nextQty);
    setDraftMaterials(buildMaterialsFromBom(nextTargetId, nextQty));
    if (!editingBatchId) {
      if (nextItem?.batchCode?.trim()) {
        setBatchCodeInput(resolveNextBatchCodeForItem(nextItem));
      } else {
        void fetchNextBatchCodeApi()
          .then((next) => {
            if (next?.batchCode) setBatchCodeInput(next.batchCode);
          })
          .catch(() => {
            setBatchCodeInput(resolveNextBatchCodeForItem(nextItem));
          });
      }
    }
  };

  const handlePlannedQtyChange = (nextQty: number) => {
    const safeQty = Math.max(0, nextQty);
    setPlannedQty(safeQty);
    if (!editingBatchId && safeQty > 0 && boms.some((b) => b.targetItemId === targetItemId)) {
      const bomRows = buildMaterialsFromBom(targetItemId, safeQty);
      const customRows = draftMaterials.filter(
        (r) => !r.itemId || !bomRows.some((b) => b.itemId === r.itemId)
      );
      setDraftMaterials([...bomRows, ...customRows]);
    }
  };

  const selectedTargetItem = targetItemId
    ? targetCandidates.find((i) => i.id === targetItemId)
    : undefined;
  const selectedBom = selectedTargetItem
    ? boms.find((b) => b.targetItemId === selectedTargetItem.id)
    : undefined;

  const getMaxAllowedForMaterial = (itemId: string) => {
    const mat = storeRawCandidates.find((m) => m.id === itemId);
    if (!mat) return 0;
    const prevBatch = editingBatchId ? batches.find((b) => b.id === editingBatchId) : undefined;
    const prevIssued = prevBatch
      ? prevBatch.issuedMaterials
        .filter((m) => m.itemId === itemId)
        .reduce((s, m) => s + m.grossWeight, 0)
      : 0;
    return Math.round((mat.storeStock + prevIssued) * 100) / 100;
  };

  const computedIssueSummary = useMemo(() => {
    let totalCost = 0;
    let validCount = 0;
    let hasStockWarning = false;
    const rows = draftMaterials.map((row) => {
      const mat = storeRawCandidates.find((m) => m.id === row.itemId);
      const itemName = mat?.name ?? '';
      const unit = mat?.uom.issueUnit ?? '';
      const netConsumed = Math.max(0, Math.round((row.grossWeight - row.trimWastage) * 100) / 100);
      const cost = mat ? Math.round(row.grossWeight * mat.unitCost * 100) / 100 : 0;
      const isValid = Boolean(mat) && row.grossWeight > 0;
      const maxAllowed = mat ? getMaxAllowedForMaterial(mat.id) : 0;
      const exceedsStock = Boolean(mat && row.grossWeight > maxAllowed);
      if (exceedsStock) hasStockWarning = true;
      if (isValid) {
        totalCost += cost;
        validCount += 1;
      }
      return { row, mat, itemName, unit, netConsumed, cost, isValid, exceedsStock, maxAllowed };
    });
    return {
      rows,
      totalCost: Math.round(totalCost * 100) / 100,
      validCount,
      hasStockWarning,
    };
  }, [draftMaterials, storeRawCandidates]);

  const submitBatchForm = async (finishImmediately: boolean) => {
    if (!selectedTargetItem) {
      const msg = 'Please select a Prepared Item first.';
      setFeedback({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }
    if (plannedQty <= 0) {
      const msg = 'Please enter Planned Output Qty greater than 0.';
      setFeedback({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }
    setFeedback(null);
    const resolvedName = selectedTargetItem.name;
    const resolvedUnit = selectedTargetItem.uom.sellUnit ?? selectedTargetItem.uom.issueUnit ?? 'Units';
    const resolvedTargetId = selectedTargetItem.id;

    const issuedMaterials = computedIssueSummary.rows
      .filter((r) => r.isValid && r.mat)
      .map(({ row, mat, netConsumed, cost }) => ({
        itemId: mat!.id,
        itemName: mat!.name,
        materialCode: mat!.sku,
        materialBatchCode: mat!.batchCode,
        unit: mat!.uom.issueUnit,
        grossWeight: row.grossWeight,
        trimWastage: row.trimWastage,
        netConsumed,
        cost,
      }));

    if (issuedMaterials.length === 0) {
      const msg = 'Add at least one raw material with gross weight > 0.';
      setFeedback({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }

    const overRow = computedIssueSummary.rows.find((r) => r.exceedsStock && r.mat);
    if (overRow && overRow.mat) {
      const msg = `Cannot exceed store stock! ${overRow.mat.name} has only ${overRow.maxAllowed} ${overRow.unit} available.`;
      setFeedback({ type: 'error', message: msg });
      showToast(msg, 'error');
      return;
    }

    const existingBatch = editingBatchId ? batches.find((b) => b.id === editingBatchId) : undefined;
    const outcomes: ProductionBatchOutcome[] = [
      {
        itemId: resolvedTargetId,
        itemName: resolvedName,
        unit: resolvedUnit,
        plannedQty,
        actualOutputQty: finishImmediately
          ? plannedQty
          : existingBatch?.actualOutputQty ?? 0,
        status: finishImmediately ? 'COMPLETED' : 'IN_PROGRESS',
      },
    ];

    setSubmitting(true);
    try {
      if (editingBatchId) {
        const res = await updateProductionBatch(editingBatchId, {
          batchCode: batchCodeInput.trim() || existingBatch?.batchCode,
          workName: `${resolvedName} Production`,
          productionDate: productionDateInput,
          notes: notesInput.trim() || undefined,
          targetItemId: resolvedTargetId,
          targetItemName: resolvedName,
          plannedQty,
          unit: resolvedUnit,
          counterName: counterName.trim() || 'Outlet',
          issuedMaterials,
          outcomes,
          finish: finishImmediately,
        });
        if (!res.ok) {
          setFeedback({ type: 'error', message: res.error ?? 'Failed to update batch.' });
          return;
        }
        setFeedback({ type: 'success', message: `Batch ${batchCodeInput} updated.` });
      } else {
        const newBatch: ProductionBatch & { finish?: boolean } = {
          id: `B-${Date.now().toString().slice(-4)}`,
          batchCode: batchCodeInput.trim() || `BATCH-${Date.now().toString().slice(-4)}`,
          workName: `${resolvedName} Production`,
          productionDate: productionDateInput,
          notes: notesInput.trim() || undefined,
          targetItemId: resolvedTargetId,
          targetItemName: resolvedName,
          plannedQty,
          actualOutputQty: finishImmediately ? plannedQty : 0,
          unit: resolvedUnit,
          expectedYieldPct: selectedBom?.expectedYieldPct ?? 95,
          actualYieldPct: finishImmediately ? 100 : 0,
          varianceQty: 0,
          varianceFlag: 'OK',
          status: finishImmediately ? 'COMPLETED' : 'IN_PROGRESS',
          supervisor: roleDef.personName,
          startedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          counterName: counterName.trim() || 'Outlet',
          issuedMaterials,
          outcomes,
          finish: finishImmediately,
        };
        const res = await createProductionBatch(newBatch);
        if (!res.ok) {
          setFeedback({ type: 'error', message: res.error ?? 'Failed to save production batch.' });
          return;
        }
        setFeedback({ type: 'success', message: `Batch ${newBatch.batchCode} created.` });
      }
      setShowEntryPage(false);
      setEditingBatchId(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateBatch = (e: React.FormEvent) => {
    e.preventDefault();
    void submitBatchForm(false);
  };

  const handleOpenOutcomeUpdate = (batch: ProductionBatch) => {
    setFeedback(null);
    const firstOutcome = batch.outcomes?.[0];
    setOutcomeModalBatch(batch);
    setOutcomeItemId(firstOutcome?.itemId ?? batch.targetItemId);
    const remaining = Math.max(0, batch.plannedQty - batch.actualOutputQty);
    setOutcomeAddedQty(remaining > 0 ? remaining : 1);
    setOutcomeFinishFlag(false);
  };

  const handleSaveOutcomeUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outcomeModalBatch || outcomeAddedQty <= 0) return;
    setSubmitting(true);
    try {
      const res = await updateBatchOutcome(outcomeModalBatch.id, {
        itemId: outcomeItemId || outcomeModalBatch.targetItemId,
        addedQty: outcomeAddedQty,
        finish: outcomeFinishFlag,
      });
      if (!res.ok) {
        setFeedback({ type: 'error', message: res.error ?? 'Failed to log outcome update.' });
        return;
      }
      setOutcomeModalBatch(null);
      setFeedback({ type: 'success', message: `Logged +${outcomeAddedQty} output for ${outcomeModalBatch.batchCode}.` });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBatch = async (batch: ProductionBatch) => {
    if (!window.confirm(`Delete batch ${batch.batchCode} and restore issued raw material stock?`)) return;
    const res = await deleteProductionBatch(batch.id);
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error ?? 'Failed to delete batch.' });
    } else {
      setFeedback({ type: 'success', message: `Batch ${batch.batchCode} deleted & stock restored.` });
    }
  };

  if (showEntryPage) {
    return (
      <form onSubmit={handleCreateBatch} className="space-y-5">
        {toast && (
          <div className="fixed top-5 right-5 z-[100] flex max-w-sm items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-600 px-4 py-3 text-xs font-bold text-white shadow-2xl">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded p-0.5 text-white/80 hover:bg-white/15 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {/* Clean Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-[#E5E7EB] bg-white px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setShowEntryPage(false);
                setEditingBatchId(null);
              }}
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
                  {editingBatchId
                    ? `Edit Production Batch · ${batchCodeInput}`
                    : 'Production Entry & Raw Material Issue'}
                </h2>
                <p className="text-xs text-slate-500">
                  Track kitchen prep batches, auto-loaded recipes, and raw material consumption.
                </p>
              </div>
            </div>
          </div>
          <span className="rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs font-extrabold text-slate-800">
            {batchCodeInput}
          </span>
        </div>

        {feedback && (
          <div
            className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-bold ${feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
          >
            <span>{feedback.message}</span>
            <button type="button" onClick={() => setFeedback(null)} className="p-0.5">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Section 1: Batch Plan & Target Output */}
        <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3">
            <div className="flex items-center gap-2">
              <ChefHat className="h-4 w-4 text-[#FF6B2B]" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                1. Batch Plan &amp; Target Output
              </h3>
            </div>
            {selectedBom && (
              <span className="rounded-full border border-[#FF6B2B]/30 bg-orange-50 px-2.5 py-0.5 text-[10px] font-bold text-[#FF6B2B]">
                BOM Auto-Loaded ({selectedBom.expectedYieldPct}% target yield)
              </span>
            )}
          </div>

          <div className="space-y-4 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600">
                  Prepared Item{' '}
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
                      placeholder="Select Prepared Item from Kitchen Prep Master..."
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
                  Planned Output Qty ({selectedTargetItem?.uom.issueUnit ?? 'Units'})
                </label>
                <input
                  type="number"
                  min={0.01}
                  step="any"
                  required
                  placeholder="0"
                  value={plannedQty === 0 ? '' : plannedQty}
                  onChange={(e) => handlePlannedQtyChange(Number(e.target.value) || 0)}
                  className="mt-1 h-11 w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-sm font-black text-slate-950 tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600">
                  Production Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={productionDateInput}
                  onChange={(e) => setProductionDateInput(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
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

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600">Batch Notes</label>
                <input
                  type="text"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Optional prep instructions..."
                  className="mt-1 h-11 w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-800 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Issued Raw Materials & Trim Loss */}
        <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/70 px-5 py-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-700" />
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                  2. Issued Raw Materials (Intakes) &amp; Trim Loss ({draftMaterials.length})
                </h3>
                <p className="text-[11px] text-emerald-800/80">
                  Gross quantities entered below will be deducted from Central Store Stock (stock validated live).
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {draftMaterials.some((d) => d.itemId) && (
                <button
                  type="button"
                  onClick={() =>
                    setDraftMaterials([
                      { itemId: '', grossWeight: 0, trimWastage: 0 },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Clear All
                </button>
              )}
              <button
                type="button"
                disabled={
                  storeRawCandidates.length === 0 ||
                  storeRawCandidates.every(
                    (m) => getMaxAllowedForMaterial(m.id) <= 0 || draftMaterials.some((d) => d.itemId === m.id)
                  )
                }
                onClick={() => {
                  if (computedIssueSummary.hasStockWarning) {
                    showToast('Fix raw material quantity exceeding store stock before adding more items.', 'error');
                    return;
                  }
                  const nextMat = storeRawCandidates.find(
                    (m) =>
                      getMaxAllowedForMaterial(m.id) > 0 &&
                      !draftMaterials.some((r) => r.itemId === m.id)
                  );
                  if (!nextMat) {
                    showToast('No remaining in-stock raw materials in Central Store.', 'error');
                    return;
                  }
                  const maxAllowed = getMaxAllowedForMaterial(nextMat.id);
                  setDraftMaterials((prev) => [
                    ...prev,
                    { itemId: nextMat.id, grossWeight: Math.min(1, maxAllowed), trimWastage: 0 },
                  ]);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Material
              </button>
            </div>
          </div>

          <div className="p-5">
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="px-3 py-2.5">#</th>
                    <th className="min-w-[240px] px-3 py-2.5">Material (Central Store)</th>
                    <th className="w-28 px-3 py-2.5 text-right">Gross Weight</th>
                    <th className="w-20 px-3 py-2.5 text-center">UoM</th>
                    <th className="w-24 px-3 py-2.5 text-right">Prep Loss</th>
                    <th className="w-24 px-3 py-2.5 text-right">Net Qty</th>
                    <th className="w-24 px-3 py-2.5 text-right">Est. Cost</th>
                    <th className="w-12 px-2 py-2.5 text-center">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {computedIssueSummary.rows.map(({ row, mat, unit, netConsumed, cost, exceedsStock, maxAllowed }, idx) => (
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
                          onChange={(nextId) => {
                            const chosen = storeRawCandidates.find((m) => m.id === nextId);
                            const nextMax = chosen ? getMaxAllowedForMaterial(chosen.id) : 0;
                            if (chosen && nextMax <= 0) {
                              showToast(
                                `${chosen.name} is Out of Stock (0 ${chosen.uom.issueUnit}). Restock via Purchase Master first.`,
                                'error'
                              );
                              return;
                            }
                            setDraftMaterials((prev) =>
                              prev.map((r, i) => {
                                if (i !== idx) return r;
                                const nextWeight =
                                  r.grossWeight > nextMax
                                    ? nextMax
                                    : r.grossWeight === 0
                                      ? Math.min(1, nextMax)
                                      : r.grossWeight;
                                if (r.grossWeight > nextMax) {
                                  showToast(
                                    `${chosen?.name} max available store stock is ${nextMax} ${chosen?.uom.issueUnit}. Adjusted automatically.`,
                                    'error'
                                  );
                                }
                                return {
                                  ...r,
                                  itemId: nextId,
                                  grossWeight: nextWeight,
                                };
                              })
                            );
                          }}
                          options={storeRawCandidates
                            .filter(
                              (m) =>
                                m.id === row.itemId ||
                                !draftMaterials.some((d) => d.itemId === m.id)
                            )
                            .map((m) => ({
                              value: m.id,
                              label: m.storeStock <= 0 ? `${m.name} (Out of Stock)` : m.name,
                              subLabel: `${m.sku} · Stock: ${m.storeStock} ${m.uom.issueUnit} · ₹${m.unitCost}/${m.uom.issueUnit}`,
                              group: m.category,
                            }))}
                        />
                        {exceedsStock && mat && (
                          <p className="mt-1 text-[10px] font-bold text-rose-700">
                            Exceeds store stock (Max: {maxAllowed} {unit})
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min={0.01}
                          step="any"
                          max={mat ? maxAllowed : undefined}
                          placeholder="0"
                          value={row.grossWeight === 0 ? '' : row.grossWeight}
                          onChange={(e) => {
                            const entered = Math.max(0, Number(e.target.value) || 0);
                            if (mat && entered > maxAllowed) {
                              showToast(
                                `Stock exceeded! ${mat.name} has only ${maxAllowed} ${unit} in Central Store.`,
                                'error'
                              );
                              setDraftMaterials((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, grossWeight: maxAllowed } : r))
                              );
                              return;
                            }
                            setDraftMaterials((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, grossWeight: entered } : r))
                            );
                          }}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-right font-bold text-slate-900 placeholder:font-semibold placeholder:text-slate-400 tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none ${exceedsStock ? 'border-rose-400 bg-rose-50' : 'border-slate-200 bg-slate-50'
                            }`}
                        />
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          {unit || '—'}
                        </span>
                      </td>
                      <td className="px-2 py-2.5">
                        <input
                          type="number"
                          min={0}
                          step="any"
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
                      <td className="px-2 py-2.5 text-right font-bold text-slate-800 tabular-nums">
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

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowEntryPage(false);
                    setEditingBatchId(null);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    submitting ||
                    !selectedTargetItem ||
                    computedIssueSummary.validCount === 0 ||
                    computedIssueSummary.hasStockWarning
                  }
                  onClick={() => void submitBatchForm(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {editingBatchId ? 'Update & Finish' : 'Save & Finish Batch'}
                </button>
                <button
                  type="submit"
                  disabled={
                    submitting ||
                    !selectedTargetItem ||
                    computedIssueSummary.validCount === 0 ||
                    computedIssueSummary.hasStockWarning
                  }
                  className="rounded-xl bg-[#FF5A1F] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#E54D16] disabled:opacity-50"
                >
                  {editingBatchId ? 'Update Pending Batch' : 'Save Pending Batch'}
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
      <div className="flex flex-col justify-between gap-3 rounded-none border border-[#E5E7EB] bg-white px-5 py-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Central Kitchen Production &amp; Yield
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Plan kitchen prep batches, track raw material consumption, and dispatch finished food to counter stock.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void openProductionEntry()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B2B] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#E5581C]"
          >
            <Plus className="h-4 w-4" />
            New Production Entry
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-bold ${feedback.type === 'error'
            ? 'border-rose-200 bg-rose-50 text-rose-800'
            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
        >
          <span>{feedback.message}</span>
          <button type="button" onClick={() => setFeedback(null)} className="p-0.5">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4-Card KPI Summary */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Pending / In Progress
          </p>
          <p className="mt-1 text-2xl font-black text-amber-600 tabular-nums">{kpi.inProgress}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Cooking in kitchen</p>
        </div>
        <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Completed
          </p>
          <p className="mt-1 text-2xl font-black text-blue-600 tabular-nums">{kpi.completed}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Yield logged, awaiting dispatch</p>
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

          {/* Ready-Made / Pre-Built Kitchen Prep Suggestions (always visible) */}
          {targetCandidates.length > 0 && (
            <div className="rounded-none border border-[#E5E7EB] bg-white px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
                  <Sparkles className="h-3.5 w-3.5 text-[#FF6B2B]" />
                  Ready-Made Production Presets (Kitchen Prep)
                </div>
                {counterLowItems.length > 0 && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                    {counterLowItems.length} low-stock item{counterLowItems.length === 1 ? '' : 's'} prioritized
                  </span>
                )}
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {[...targetCandidates]
                  .sort((a, b) => {
                    const aLow = (a.counterStock ?? a.storeStock) <= (a.counterMinThreshold ?? a.reorderLevel);
                    const bLow = (b.counterStock ?? b.storeStock) <= (b.counterMinThreshold ?? b.reorderLevel);
                    return Number(bLow) - Number(aLow);
                  })
                  .map((item) => {
                    const outletAvail = item.counterStock ?? item.storeStock;
                    const minThresh = item.counterMinThreshold ?? item.reorderLevel;
                    const isLow = outletAvail <= minThresh;
                    const itemBom = boms.find((b) => b.targetItemId === item.id);
                    const lastBatch = batches.find(
                      (b) => b.targetItemId === item.id && b.issuedMaterials.length > 0
                    );
                    const defaultBatchQty =
                      itemBom?.batchYieldQty ??
                      lastBatch?.plannedQty ??
                      (item.uom.purchaseToIssueFactor > 0 ? item.uom.purchaseToIssueFactor : 50);
                    const recipeSource = itemBom
                      ? `BOM · ${itemBom.ingredients.length} raw items`
                      : lastBatch
                        ? `Last batch · ${lastBatch.issuedMaterials.length} intakes`
                        : `${defaultBatchQty} ${item.uom.issueUnit} batch`;

                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-xs ${
                          isLow
                            ? 'border-amber-300 bg-amber-50/50'
                            : 'border-slate-200 bg-slate-50/60'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
                            <DishArtwork item={item} className="h-full w-full" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-extrabold text-slate-900">{item.name}</p>
                            <p className="text-[11px] font-semibold text-slate-500 tabular-nums">
                              Outlet: {outletAvail} {item.uom.issueUnit} ·{' '}
                              <span className={isLow ? 'text-amber-700' : 'text-emerald-700'}>
                                {recipeSource}
                              </span>
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void openProductionEntry(item.id, defaultBatchQty)}
                          className="shrink-0 rounded-lg bg-[#111827] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#FF6B2B]"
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
                { id: 'IN_PROGRESS', label: `Pending (${kpi.inProgress})` },
                { id: 'COMPLETED', label: `Completed (${kpi.completed})` },
                { id: 'DISPATCHED', label: `Dispatched (${kpi.dispatched})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${statusFilter === tab.id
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
              placeholder="Search batch code or prepared item..."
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
          <table className="w-full min-w-[960px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Batch &amp; Date</th>
                <th className="px-4 py-3">Prepared Item</th>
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
                  const extraCount = Math.max(0, (batch.outcomes?.length ?? 1) - 1);
                  return (
                    <tr key={batch.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 align-top">
                        <p className="font-mono text-xs font-extrabold text-slate-900">
                          {batch.batchCode}
                        </p>
                        {batch.workName && (
                          <p className="mt-0.5 text-[11px] font-bold text-slate-700">
                            {batch.workName}
                          </p>
                        )}
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Calendar className="h-3 w-3 text-slate-400" />
                          {batch.productionDate
                            ? batch.productionDate.slice(0, 10)
                            : batch.startedAt}{' '}
                          · {batch.supervisor}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-bold text-slate-900">
                          {batch.targetItemName}
                          {extraCount > 0 && (
                            <span className="ml-1.5 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#FF6B2B]">
                              +{extraCount} more
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          Target: {batch.counterName ?? 'Outlet'}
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
                          {batch.issuedMaterials.length} intakes
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${batch.status === 'DISPATCHED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : batch.status === 'COMPLETED'
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-amber-50 text-amber-800'
                              }`}
                          >
                            {batch.status === 'IN_PROGRESS' ? 'PENDING' : batch.status}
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
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewMaterialsBatch(batch)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                            title="View materials & outcome logs"
                          >
                            <Eye className="h-3.5 w-3.5 text-slate-500" />
                            Details
                          </button>

                          {batch.status === 'IN_PROGRESS' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenOutcomeUpdate(batch)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#FF6B2B]/40 bg-orange-50 px-2.5 py-1.5 text-[11px] font-bold text-[#FF6B2B] hover:bg-orange-100"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                Update
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCompleteModalBatch(batch);
                                  setActualOutput(batch.plannedQty);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#111827] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                              >
                                <Scale className="h-3.5 w-3.5" />
                                Finish
                              </button>
                            </>
                          )}

                          {batch.status !== 'DISPATCHED' && (
                            <button
                              type="button"
                              onClick={() => openEditBatch(batch)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                              title="Edit Batch"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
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
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleRepeatBatch(batch)}
                                    title="Repeat this batch with pre-filled raw materials"
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2B] hover:text-[#FF6B2B]"
                                  >
                                    <History className="h-3.5 w-3.5" />
                                    Repeat
                                  </button>
                                  <span className="inline-flex items-center gap-1 px-1.5 text-[11px] font-bold text-emerald-700">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Sent
                                  </span>
                                </>
                              )}

                              <button
                                type="button"
                                onClick={() => void handleDeleteBatch(batch)}
                                className="inline-flex items-center rounded-lg border border-rose-200 bg-white px-2 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                                title="Delete Batch & Restore Stock"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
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

      {/* View Issued Raw Materials & Logs Modal */}
      {viewMaterialsBatch && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewMaterialsBatch(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-extrabold text-slate-900">
                    {viewMaterialsBatch.workName ?? viewMaterialsBatch.targetItemName}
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
                  {viewMaterialsBatch.productionDate
                    ? ` · Date: ${viewMaterialsBatch.productionDate.slice(0, 10)}`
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

            {viewMaterialsBatch.outcomes && viewMaterialsBatch.outcomes.length > 0 && (
              <div className="mt-4">
                <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Planned Outcomes
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {viewMaterialsBatch.outcomes.map((out, i) => (
                    <div
                      key={`${out.itemId}-${i}`}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <span className="font-bold text-slate-800">{out.itemName}</span>
                      <span className="font-mono font-bold text-[#FF6B2B]">
                        {out.actualOutputQty ?? 0} / {out.plannedQty} {out.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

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

            {viewMaterialsBatch.outcomeLogs && viewMaterialsBatch.outcomeLogs.length > 0 && (
              <div className="mt-4">
                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <History className="h-3.5 w-3.5 text-[#FF6B2B]" />
                  Incremental Output Log History
                </p>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/70">
                  {viewMaterialsBatch.outcomeLogs.map((log) => (
                    <div key={log.id} className="flex items-center justify-between px-3.5 py-2 text-xs">
                      <span className="font-bold text-slate-800">{log.itemName}</span>
                      <span className="font-extrabold text-emerald-700 tabular-nums">
                        +{log.qty} {viewMaterialsBatch.unit}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(log.loggedAt).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* POS-Suite360 Incremental Outcome Update (+ Update) Modal */}
      {outcomeModalBatch && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setOutcomeModalBatch(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={(e) => void handleSaveOutcomeUpdate(e)}
            className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  + Update Produced Output · {outcomeModalBatch.batchCode}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {outcomeModalBatch.workName ?? outcomeModalBatch.targetItemName} (Current:{' '}
                  {outcomeModalBatch.actualOutputQty} / {outcomeModalBatch.plannedQty}{' '}
                  {outcomeModalBatch.unit})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOutcomeModalBatch(null)}
                className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {outcomeModalBatch.outcomes && outcomeModalBatch.outcomes.length > 1 && (
                <div>
                  <label className="text-xs font-bold text-slate-700">Outcome Product</label>
                  <select
                    value={outcomeItemId}
                    onChange={(e) => setOutcomeItemId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                  >
                    {outcomeModalBatch.outcomes.map((o) => (
                      <option key={o.itemId} value={o.itemId}>
                        {o.itemName} ({o.actualOutputQty ?? 0}/{o.plannedQty} {o.unit})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700">
                  Incremental Output Produced Now ({outcomeModalBatch.unit})
                </label>
                <input
                  type="number"
                  min={0.01}
                  step="any"
                  required
                  value={outcomeAddedQty}
                  onChange={(e) => setOutcomeAddedQty(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-extrabold tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={outcomeFinishFlag}
                  onChange={(e) => setOutcomeFinishFlag(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-600"
                />
                Mark batch as COMPLETED after this update
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOutcomeModalBatch(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || outcomeAddedQty <= 0}
                className="rounded-xl bg-[#FF6B2B] px-4 py-2 text-xs font-bold text-white hover:bg-[#E5581C] disabled:opacity-50"
              >
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Log Output & Finish Modal */}
      {completeModalBatch && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setCompleteModalBatch(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl">
            <h3 className="text-sm font-extrabold text-slate-900">
              Finish &amp; Log Final Yield · {completeModalBatch.batchCode}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {completeModalBatch.targetItemName} (Planned: {completeModalBatch.plannedQty}{' '}
              {completeModalBatch.unit})
            </p>
            <div className="mt-4">
              <label className="text-xs font-bold text-slate-700">
                Total Actual Output Produced ({completeModalBatch.unit})
              </label>
              <input
                type="number"
                min={0}
                step="any"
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
                Complete Batch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
