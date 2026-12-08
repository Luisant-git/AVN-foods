import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Edit,
  Eye,
  FileText,
  Package,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { fetchLatestPurchaseRateApi, fetchNextPurchaseEntryNoApi } from '../lib/api';
import {
  downloadPurchaseReportPdf,
  downloadSinglePurchaseInvoicePdf,
} from '../lib/pdfExport';
import { MasterItem, PurchaseInvoice } from '../types/erp';

interface DraftLine {
  itemId: string;
  batchCode: string;
  qty: number;
  rate: number;
  wRate: number;
  sRate: number;
  mrp: number;
  discPct: number;
  discAmt: number;
  gstPct: number;
}

interface SupplierOption {
  id: string;
  name: string;
  gstin: string;
  phone?: string;
  address?: string;
  state?: string;
}

const SearchableSupplierDropdown: React.FC<{
  value: string;
  suppliers: SupplierOption[];
  onSelect: (sup: SupplierOption) => void;
}> = ({ value, suppliers, onSelect }) => {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [rect, setRect] = useState<{ top: number; left: number; width: number } | null>(null);

  const openMenu = () => {
    if (triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect();
      setRect({ top: r.bottom + 4, left: r.left, width: Math.max(r.width, 300) });
    }
    setQuery('');
    setOpen(true);
  };

  const q = query.trim().toLowerCase();
  const filtered = suppliers.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.gstin.toLowerCase().includes(q) ||
      (s.phone ?? '').toLowerCase().includes(q)
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openMenu}
        className="mt-1 flex w-full items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-left text-xs font-semibold text-slate-900 shadow-2xs transition hover:border-[#FF5A1F] focus:border-[#FF5A1F] focus:outline-none"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#FF5A1F]" />
          <span className={`truncate ${value ? 'text-slate-900' : 'text-slate-400'}`}>
            {value || (suppliers.length === 0 ? 'No suppliers in Supplier Master' : 'Select supplier...')}
          </span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      </button>

      {open &&
        rect &&
        createPortal(
          <>
            <div className="fixed inset-0 z-50" onClick={() => setOpen(false)} />
            <div
              style={{ top: rect.top, left: rect.left, width: rect.width }}
              className="fixed z-50 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="border-b border-slate-100 bg-slate-50 p-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    autoFocus
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search Supplier Master..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-2.5 pl-8 text-xs focus:border-[#FF5A1F] focus:outline-none"
                  />
                </div>
              </div>
              <div className="max-h-56 overflow-y-auto p-1.5 text-xs">
                {filtered.map((s) => {
                  const active = s.name === value;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        onSelect(s);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition ${
                        active ? 'bg-orange-50 text-[#FF5A1F]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-slate-900">{s.name}</p>
                        {(s.gstin || s.phone) && (
                          <p className="font-mono text-[10px] text-slate-400">
                            {[s.gstin, s.phone].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                      {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#FF5A1F]" />}
                    </button>
                  );
                })}
                {filtered.length === 0 && (
                  <p className="px-3 py-4 text-center text-[11px] text-slate-400">
                    No matching suppliers found. Use Quick Add Supplier button.
                  </p>
                )}
              </div>
            </div>
          </>,
          document.body
        )}
    </>
  );
};

const SearchableItemDropdown: React.FC<{
  value: string;
  items: MasterItem[];
  onSelect: (item: MasterItem) => void;
}> = ({ value, items, onSelect }) => {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [rect, setRect] = useState<{ top: number; left: number; width: number } | null>(null);

  const selected = items.find((i) => i.id === value);

  const openMenu = () => {
    if (triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect();
      setRect({ top: r.bottom + 4, left: r.left, width: Math.max(r.width, 320) });
    }
    setQuery('');
    setOpen(true);
  };

  const q = query.trim().toLowerCase();
  const filtered = items.filter(
    (it) =>
      !q ||
      it.name.toLowerCase().includes(q) ||
      it.sku.toLowerCase().includes(q) ||
      it.category.toLowerCase().includes(q)
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openMenu}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs transition hover:border-orange-300 focus:border-[#FF5A1F] focus:outline-none"
      >
        <div className="flex min-w-0 items-center gap-2">
          <Package className="h-3.5 w-3.5 shrink-0 text-[#FF5A1F]" />
          <div className="min-w-0">
            <p className="truncate font-bold text-slate-900">
              {selected ? `${selected.sku} - ${selected.name}` : 'Select item...'}
            </p>
            {selected && (
              <p className="truncate text-[10px] text-slate-400">
                Stock: {selected.storeStock} {selected.uom.issueUnit} · Cost ₹{selected.unitCost}
              </p>
            )}
          </div>
        </div>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      </button>

      {open &&
        rect &&
        createPortal(
          <>
            <div className="fixed inset-0 z-50" onClick={() => setOpen(false)} />
            <div
              style={{ top: rect.top, left: rect.left, width: rect.width }}
              className="fixed z-50 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="border-b border-slate-100 bg-slate-50 p-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    autoFocus
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search item name, SKU or category..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-2.5 pl-8 text-xs focus:border-[#FF5A1F] focus:outline-none"
                  />
                </div>
              </div>
              <div className="max-h-60 overflow-y-auto p-1.5 text-xs">
                {filtered.map((it) => {
                  const active = it.id === value;
                  const typePill =
                    it.type === 'RAW_MATERIAL'
                      ? 'bg-blue-50 text-blue-700'
                      : it.type === 'SEMI_FINISHED'
                        ? 'bg-violet-50 text-violet-700'
                        : 'bg-orange-50 text-[#FF5A1F]';
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => {
                        onSelect(it);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                        active ? 'bg-orange-50 text-orange-950' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-slate-900">{it.name}</p>
                        <p className="text-[10px] text-slate-400">
                          {it.sku} · {it.category} · Stock: {it.storeStock} {it.uom.issueUnit}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${typePill}`}>
                        {it.type === 'RAW_MATERIAL'
                          ? 'RAW'
                          : it.type === 'SEMI_FINISHED'
                            ? 'SEMI'
                            : 'MENU'}
                      </span>
                    </button>
                  );
                })}
                {filtered.length === 0 && (
                  <p className="px-3 py-4 text-center text-[11px] text-slate-400">
                    No matching items found
                  </p>
                )}
              </div>
            </div>
          </>,
          document.body
        )}
    </>
  );
};

export const ProcurementPage: React.FC = () => {
  const {
    purchases,
    items,
    gstSlabs,
    suppliers,
    addPurchaseInvoice,
    updatePurchaseInvoice,
    deletePurchaseInvoice,
    markPurchasePaid,
    addMasterSupplier,
  } = useErp();

  const purchasableItems = useMemo(() => {
    const order = { RAW_MATERIAL: 0, SEMI_FINISHED: 1, FINISHED_MENU: 2 };
    return [...items].sort((a, b) => order[a.type] - order[b.type]);
  }, [items]);

  const supplierOptions = useMemo<SupplierOption[]>(
    () =>
      suppliers
        .filter((s) => s.isActive)
        .map((s) => ({
          id: s.id,
          name: s.name,
          gstin: s.gstin,
          phone: s.phone,
          address: s.address,
          state: s.state,
        })),
    [suppliers]
  );

  const [showGrnModal, setShowGrnModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewInvoice, setViewInvoice] = useState<PurchaseInvoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PurchaseInvoice | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');
  const [modeFilter, setModeFilter] = useState<'ALL' | 'CREDIT' | 'CASH' | 'UPI'>('ALL');

  // Purchase Entry Form State (Pos-Suite360 PurchaseEntry.tsx parity)
  const [entryNo, setEntryNo] = useState('PUR-00001');
  const [supplierInvoiceNo, setSupplierInvoiceNo] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [supplierId, setSupplierId] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [supplierGstin, setSupplierGstin] = useState('');
  const [paymentMode, setPaymentMode] = useState<'CREDIT' | 'CASH' | 'UPI'>('CREDIT');
  const [totalDiscountPct, setTotalDiscountPct] = useState<number>(0);
  const [totalDiscount, setTotalDiscount] = useState<number>(0);
  const [transportChg, setTransportChg] = useState<number>(0);
  const [wagesChg, setWagesChg] = useState<number>(0);
  const [roundOff, setRoundOff] = useState<number>(0);
  const [grnError, setGrnError] = useState('');
  const [saving, setSaving] = useState(false);

  const getPaymentModeBadgeClass = (mode: string) =>
    mode === 'CREDIT'
      ? 'bg-rose-50 text-rose-700'
      : mode === 'CASH'
        ? 'bg-emerald-50 text-emerald-700'
        : 'bg-orange-50 text-[#FF6B2B]';

  // Quick Add Supplier Modal State
  const [showQuickSupplier, setShowQuickSupplier] = useState(false);
  const [qsName, setQsName] = useState('');
  const [qsPhone, setQsPhone] = useState('');
  const [qsGstin, setQsGstin] = useState('');
  const [qsAddress, setQsAddress] = useState('');
  const [qsState, setQsState] = useState('33 - Tamil Nadu');

  const createDefaultLine = (item?: MasterItem): DraftLine => ({
    itemId: item?.id ?? '',
    batchCode: item?.batchCode ?? '',
    qty: 1,
    rate: item?.unitCost ?? 0,
    wRate: item?.wholesaleRate ?? 0,
    sRate: item?.sellingPrice ?? 0,
    mrp: item?.mrp ?? 0,
    discPct: 0,
    discAmt: 0,
    gstPct: item?.gstPct ?? 0,
  });

  const [draftLines, setDraftLines] = useState<DraftLine[]>([createDefaultLine()]);

  const summary = useMemo(() => {
    const totalValue = purchases.reduce((s, p) => s + p.grandTotal, 0);
    const pendingAmount = purchases
      .filter((p) => p.paymentStatus === 'PENDING')
      .reduce((s, p) => s + p.grandTotal, 0);
    const pendingCount = purchases.filter((p) => p.paymentStatus === 'PENDING').length;
    return { totalValue, pendingAmount, pendingCount };
  }, [purchases]);

  const filteredPurchases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return purchases.filter((inv) => {
      if (statusFilter !== 'ALL' && inv.paymentStatus !== statusFilter) return false;
      if (modeFilter !== 'ALL' && inv.paymentMode !== modeFilter) return false;
      if (!q) return true;
      return (
        inv.supplierName.toLowerCase().includes(q) ||
        inv.invoiceNo.toLowerCase().includes(q) ||
        (inv.entryNo ?? '').toLowerCase().includes(q) ||
        (inv.supplierInvoiceNo ?? '').toLowerCase().includes(q) ||
        inv.supplierGstin.toLowerCase().includes(q) ||
        inv.items.some((line) => line.itemName.toLowerCase().includes(q))
      );
    });
  }, [purchases, searchQuery, statusFilter, modeFilter]);

  const draftTotals = useMemo(() => {
    const totalQty = draftLines.reduce((s, l) => s + (Number(l.qty) || 0), 0);
    const subtotal =
      Math.round(
        draftLines.reduce(
          (s, l) => s + Math.max(0, (Number(l.qty) || 0) * (Number(l.rate) || 0) - (Number(l.discAmt) || 0)),
          0
        ) * 100
      ) / 100;
    const gstAmount =
      Math.round(
        draftLines.reduce((s, l) => {
          const lineSub = Math.max(0, (Number(l.qty) || 0) * (Number(l.rate) || 0) - (Number(l.discAmt) || 0));
          return s + (lineSub * (Number(l.gstPct) || 0)) / 100;
        }, 0) * 100
      ) / 100;
    const grandTotal =
      Math.round(
        (subtotal +
          gstAmount -
          (Number(totalDiscount) || 0) +
          (Number(transportChg) || 0) +
          (Number(wagesChg) || 0) +
          (Number(roundOff) || 0)) *
          100
      ) / 100;
    return { totalQty, subtotal, gstAmount, grandTotal };
  }, [draftLines, totalDiscount, transportChg, wagesChg, roundOff]);

  const openGrnModal = async () => {
    const firstSupplier = supplierOptions[0];
    setEditingId(null);
    setGrnError('');
    setSupplierId(firstSupplier?.id ?? '');
    setSupplierName(firstSupplier?.name ?? '');
    setSupplierGstin(firstSupplier?.gstin ?? '');
    setSupplierInvoiceNo('');
    setInvoiceDate(new Date().toISOString().slice(0, 10));
    setEntryDate(new Date().toISOString().slice(0, 10));
    setPaymentMode('CREDIT');
    setTotalDiscountPct(0);
    setTotalDiscount(0);
    setTransportChg(0);
    setWagesChg(0);
    setRoundOff(0);
    setDraftLines([createDefaultLine()]);
    setShowGrnModal(true);
    try {
      const next = await fetchNextPurchaseEntryNoApi();
      setEntryNo(next.entryNo);
    } catch {
      setEntryNo(`PUR-${String(purchases.length + 1).padStart(5, '0')}`);
    }
  };

  const openEditPurchase = (inv: PurchaseInvoice) => {
    setEditingId(inv.id);
    setGrnError('');
    setEntryNo(inv.entryNo || inv.invoiceNo);
    setSupplierInvoiceNo(inv.supplierInvoiceNo || '');
    setInvoiceDate(inv.invoiceDate || inv.date);
    setEntryDate(inv.date);
    setSupplierId(inv.supplierId || '');
    setSupplierName(inv.supplierName);
    setSupplierGstin(inv.supplierGstin || '');
    setPaymentMode(inv.paymentMode);
    setTotalDiscountPct(inv.discountPct || 0);
    setTotalDiscount(inv.discount || 0);
    setTransportChg(inv.transportCharge || 0);
    setWagesChg(inv.wages || 0);
    setRoundOff(inv.roundOff || 0);
    setDraftLines(
      inv.items.map((it) => {
        const master = purchasableItems.find((m) => m.id === it.itemId);
        return {
          itemId: it.itemId,
          batchCode: it.batchCode || '',
          qty: it.qty,
          rate: it.rate,
          wRate: it.wRate ?? master?.wholesaleRate ?? 0,
          sRate: it.sRate ?? master?.sellingPrice ?? 0,
          mrp: it.mrp ?? master?.mrp ?? 0,
          discPct: it.discPct ?? 0,
          discAmt: it.discAmt ?? 0,
          gstPct: it.gstPct,
        };
      })
    );
    setShowGrnModal(true);
  };

  const handleSelectItemForRow = async (idx: number, found: MasterItem) => {
    setDraftLines((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              itemId: found.id,
              batchCode: found.batchCode ?? '',
              rate: found.unitCost,
              wRate: found.wholesaleRate ?? 0,
              sRate: found.sellingPrice ?? 0,
              mrp: found.mrp ?? 0,
              gstPct: found.gstPct,
            }
          : row
      )
    );
    try {
      const latest = await fetchLatestPurchaseRateApi(found.id);
      if (latest) {
        setDraftLines((prev) =>
          prev.map((row, i) =>
            i === idx && row.itemId === found.id
              ? {
                  ...row,
                  rate: latest.rate || found.unitCost,
                  wRate: latest.wRate ?? found.wholesaleRate ?? 0,
                  sRate: latest.sRate ?? found.sellingPrice ?? 0,
                  mrp: latest.mrp ?? found.mrp ?? 0,
                }
              : row
          )
        );
      }
    } catch {
      // fallback to master item rates
    }
  };

  const handleClearEntry = () => {
    setSupplierInvoiceNo('');
    setTotalDiscountPct(0);
    setTotalDiscount(0);
    setTransportChg(0);
    setWagesChg(0);
    setRoundOff(0);
    setDraftLines([createDefaultLine()]);
  };

  const handleSaveGrn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setGrnError('');
    if (!supplierName.trim()) {
      setGrnError('Please select a Supplier before saving.');
      return;
    }

    const mappedLines = draftLines
      .map((line) => {
        const item = purchasableItems.find((r) => r.id === line.itemId);
        if (!item || line.qty <= 0) return null;
        const lineSub = Math.max(0, line.qty * line.rate - line.discAmt);
        const lineGst = Math.round(((lineSub * line.gstPct) / 100) * 100) / 100;
        return {
          itemId: item.id,
          itemName: item.name,
          batchCode: line.batchCode.trim() || undefined,
          qty: line.qty,
          unit: item.uom.issueUnit,
          rate: line.rate,
          wRate: line.wRate,
          sRate: line.sRate,
          mrp: line.mrp,
          discPct: line.discPct,
          discAmt: line.discAmt,
          gstPct: line.gstPct,
          taxAmt: lineGst,
          total: Math.round((lineSub + lineGst) * 100) / 100,
        };
      })
      .filter((l): l is NonNullable<typeof l> => l !== null);

    if (mappedLines.length === 0) {
      setGrnError('Add at least one item with quantity greater than 0.');
      return;
    }

    const invoicePayload: PurchaseInvoice = {
      id: editingId || `PO-${Date.now().toString().slice(-4)}`,
      entryNo: entryNo.trim() || `PUR-${Date.now().toString().slice(-5)}`,
      invoiceNo: entryNo.trim() || `PUR-${Date.now().toString().slice(-5)}`,
      supplierInvoiceNo: supplierInvoiceNo.trim() || undefined,
      invoiceDate,
      supplierId: supplierId || undefined,
      supplierName: supplierName.trim(),
      supplierGstin: supplierGstin.trim(),
      date: entryDate,
      paymentMode,
      paymentStatus: paymentMode === 'CREDIT' ? 'PENDING' : 'PAID',
      subtotal: draftTotals.subtotal,
      discountPct: totalDiscountPct,
      discount: totalDiscount,
      transportCharge: transportChg,
      wages: wagesChg,
      gstAmount: draftTotals.gstAmount,
      roundOff,
      grandTotal: draftTotals.grandTotal,
      items: mappedLines,
    };

    setSaving(true);
    const res = editingId
      ? await updatePurchaseInvoice(editingId, invoicePayload)
      : await addPurchaseInvoice(invoicePayload);
    setSaving(false);

    if (!res.ok) {
      setGrnError(res.error ?? 'Failed to save purchase invoice.');
      return;
    }
    setShowGrnModal(false);
    setEditingId(null);
  };

  // Keyboard shortcuts when Purchase Entry form is open (F2, F4, F10)
  useEffect(() => {
    if (!showGrnModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F10') {
        e.preventDefault();
        void handleSaveGrn();
      } else if (e.key === 'F2') {
        e.preventDefault();
        setDraftLines((prev) => [...prev, createDefaultLine()]);
      } else if (e.key === 'F4') {
        e.preventDefault();
        handleClearEntry();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleQuickAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qsName.trim()) return;
    const res = await addMasterSupplier({
      name: qsName.trim(),
      phone: qsPhone.trim() || undefined,
      gstin: qsGstin.trim().toUpperCase(),
      address: qsAddress.trim() || undefined,
      state: qsState.trim() || undefined,
      isActive: true,
    });
    if (res.ok) {
      setSupplierName(qsName.trim());
      setSupplierGstin(qsGstin.trim().toUpperCase());
      setShowQuickSupplier(false);
      setQsName('');
      setQsPhone('');
      setQsGstin('');
      setQsAddress('');
    }
  };

  const selectedSupplierObj = supplierOptions.find((s) => s.name === supplierName);

  if (showGrnModal) {
    return (
      <>
        <form
          onSubmit={handleSaveGrn}
          className="flex min-h-[calc(100vh-8.5rem)] flex-col gap-4"
        >
          {/* Project-Theme Dark Top Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#111827] px-4 py-2.5 text-white">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B2B] px-3.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-[#E5581C] disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                {editingId ? 'UPDATE PURCHASE (F10)' : 'SAVE PURCHASE (F10)'}
              </button>
              {editingId && (
                <span className="rounded bg-amber-400 px-2.5 py-1 text-[11px] font-black uppercase text-slate-900">
                  EDIT MODE ({entryNo})
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setShowGrnModal(false);
                setEditingId(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-white/90 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Purchase List
            </button>
          </div>

          {/* Header Section (Pos-Suite360 PurchaseEntry.tsx exact fields) */}
          <div className="border border-[#E5E7EB] bg-white p-4 text-xs">
            {grnError && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                {grnError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[115px_130px_minmax(190px,1fr)_150px_150px_115px]">
              <div>
                <label className="block text-[11px] font-bold text-slate-700">Entry No *</label>
                <input
                  type="text"
                  readOnly
                  value={entryNo}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 font-mono text-xs font-extrabold text-slate-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700">
                  Supplier Invoice No
                </label>
                <input
                  type="text"
                  value={supplierInvoiceNo}
                  onChange={(e) => setSupplierInvoiceNo(e.target.value)}
                  placeholder="Supplier Bill No"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-1">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Supplier Name (Searchable) *
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowQuickSupplier(true)}
                    className="inline-flex items-center gap-1 rounded bg-[#059669] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#047857]"
                  >
                    <UserPlus className="h-3 w-3" /> Add Supplier
                  </button>
                </div>
                <SearchableSupplierDropdown
                  value={supplierName}
                  suppliers={supplierOptions}
                  onSelect={(sup) => {
                    setGrnError('');
                    setSupplierId(sup.id);
                    setSupplierName(sup.name);
                    setSupplierGstin(sup.gstin);
                  }}
                />
                {selectedSupplierObj && (
                  <p className="mt-1 truncate text-[10px] text-slate-500">
                    {[selectedSupplierObj.gstin, selectedSupplierObj.state, selectedSupplierObj.address]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700">Invoice Date</label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700">Entry Date</label>
                <input
                  type="date"
                  required
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-1">
                <label className="block text-[11px] font-bold text-slate-700">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as 'CREDIT' | 'CASH' | 'UPI')}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                >
                  <option value="CREDIT">Credit</option>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                </select>
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap justify-end gap-2 border border-[#E5E7EB] bg-white px-4 py-2">
            <button
              type="button"
              onClick={() => setDraftLines((prev) => [...prev, createDefaultLine()])}
              className="inline-flex items-center gap-1 rounded-lg border border-[#111827] px-3 py-1 text-xs font-bold text-[#111827] transition hover:bg-[#111827] hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Add Row (F2)
            </button>
            <button
              type="button"
              onClick={handleClearEntry}
              className="inline-flex items-center gap-1 rounded border border-rose-500 px-3 py-1 text-xs font-bold text-rose-600 transition hover:bg-rose-500 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Clear (F4)
            </button>
          </div>

          {/* Items Grid: Desktop Table (md+) + Mobile Card Layout (<md) */}
          <div className="flex flex-1 flex-col justify-between border border-[#E5E7EB] bg-white">
            {/* Desktop / Tablet Spreadsheet View */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[920px] border-collapse text-left text-xs">
                <thead className="bg-[#111827] text-[11px] font-bold uppercase tracking-wider text-white">
                  <tr>
                    <th className="w-9 border border-slate-700 px-2 py-2.5 text-center">#</th>
                    <th className="min-w-[240px] border border-slate-700 px-2 py-2.5">Item Code / Name</th>
                    <th className="w-28 border border-slate-700 px-2 py-2.5">Batch Code</th>
                    <th className="w-20 border border-slate-700 px-2 py-2.5 text-right">Qty</th>
                    <th className="w-16 border border-slate-700 px-2 py-2.5 text-center">Unit</th>
                    <th className="w-24 border border-slate-700 px-2 py-2.5 text-right">Rate (₹)</th>
                    <th className="w-18 border border-slate-700 px-2 py-2.5 text-right">Disc %</th>
                    <th className="w-22 border border-slate-700 px-2 py-2.5 text-right">Disc Amt</th>
                    <th className="w-20 border border-slate-700 px-2 py-2.5 text-center">Tax %</th>
                    <th className="w-22 border border-slate-700 px-2 py-2.5 text-right">Tax Amt</th>
                    <th className="w-28 border border-slate-700 px-2 py-2.5 text-right">Total</th>
                    <th className="w-16 border border-slate-700 px-2 py-2.5 text-center">Act</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {draftLines.map((line, idx) => {
                    const selectedItem = purchasableItems.find((i) => i.id === line.itemId);
                    const lineSub = Math.max(0, line.qty * line.rate - line.discAmt);
                    const taxAmt = Math.round(((lineSub * line.gstPct) / 100) * 100) / 100;
                    const lineTotal = Math.round((lineSub + taxAmt) * 100) / 100;

                    return (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="px-2 py-2 text-center font-bold text-slate-400">{idx + 1}</td>
                        <td className="px-2 py-2">
                          <SearchableItemDropdown
                            value={line.itemId}
                            items={purchasableItems}
                            onSelect={(found) => void handleSelectItemForRow(idx, found)}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            value={line.batchCode}
                            onChange={(e) =>
                              setDraftLines((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, batchCode: e.target.value } : r))
                              )
                            }
                            placeholder="Batch"
                            className="w-full rounded border border-slate-200 px-2 py-1.5 font-mono text-[11px] focus:border-[#FF5A1F] focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0.01}
                            step="0.01"
                            value={line.qty || ''}
                            onChange={(e) => {
                              const q = Number(e.target.value) || 0;
                              setDraftLines((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? {
                                        ...r,
                                        qty: q,
                                        discAmt:
                                          r.discPct > 0
                                            ? Math.round(((q * r.rate * r.discPct) / 100) * 100) / 100
                                            : r.discAmt,
                                      }
                                    : r
                                )
                              );
                            }}
                            className="w-full rounded border border-slate-300 px-2 py-1.5 text-right font-bold tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-2 text-center">
                          <span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700">
                            {selectedItem?.uom.issueUnit ?? 'Unit'}
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={line.rate || ''}
                            onChange={(e) => {
                              const rVal = Number(e.target.value) || 0;
                              setDraftLines((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? {
                                        ...r,
                                        rate: rVal,
                                        discAmt:
                                          r.discPct > 0
                                            ? Math.round(((r.qty * rVal * r.discPct) / 100) * 100) / 100
                                            : r.discAmt,
                                      }
                                    : r
                                )
                              );
                            }}
                            className="w-full rounded border border-slate-300 px-2 py-1.5 text-right font-bold tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step="0.01"
                            value={line.discPct || ''}
                            onChange={(e) => {
                              const pct = Number(e.target.value) || 0;
                              const amt = Math.round(((line.qty * line.rate * pct) / 100) * 100) / 100;
                              setDraftLines((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, discPct: pct, discAmt: amt } : r
                                )
                              );
                            }}
                            placeholder="0"
                            className="w-full rounded border border-slate-200 px-1.5 py-1.5 text-right tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={line.discAmt || ''}
                            onChange={(e) => {
                              const amt = Number(e.target.value) || 0;
                              const gross = line.qty * line.rate;
                              const pct = gross > 0 ? Math.round(((amt / gross) * 100) * 100) / 100 : 0;
                              setDraftLines((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, discAmt: amt, discPct: pct } : r
                                )
                              );
                            }}
                            placeholder="0.00"
                            className="w-full rounded border border-slate-200 px-1.5 py-1.5 text-right tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <select
                            value={line.gstPct}
                            onChange={(e) =>
                              setDraftLines((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, gstPct: Number(e.target.value) } : r
                                )
                              )
                            }
                            className="w-full rounded border border-amber-200 bg-amber-50/40 px-1.5 py-1.5 font-bold text-amber-800 focus:outline-none"
                          >
                            {Array.from(
                              new Set([
                                line.gstPct,
                                ...(gstSlabs.filter((g) => g.isActive).length > 0
                                  ? gstSlabs.filter((g) => g.isActive).map((g) => g.ratePct)
                                  : [0, 5, 12, 18]),
                              ])
                            )
                              .sort((a, b) => a - b)
                              .map((rate) => (
                                <option key={rate} value={rate}>
                                  {rate}%
                                </option>
                              ))}
                          </select>
                        </td>
                        <td className="px-2 py-2 text-right font-semibold text-slate-700 tabular-nums">
                          ₹{taxAmt.toFixed(2)}
                        </td>
                        <td className="bg-orange-50/30 px-2 py-2 text-right font-black text-[#FF5A1F] tabular-nums">
                          ₹{lineTotal.toLocaleString('en-IN')}
                        </td>
                        <td className="px-2 py-2 text-center">
                          <div className="flex justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => setDraftLines((prev) => [...prev, createDefaultLine()])}
                              className="rounded bg-emerald-600 p-1 text-white hover:bg-emerald-700"
                              title="Add Row"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={draftLines.length <= 1}
                              onClick={() =>
                                setDraftLines((prev) =>
                                  prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                                )
                              }
                              className="rounded bg-rose-50 p-1 text-rose-500 hover:bg-rose-500 hover:text-white disabled:opacity-30"
                              title="Remove Row"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Responsive Card View (< md) */}
            <div className="divide-y divide-slate-200 md:hidden">
              {draftLines.map((line, idx) => {
                const selectedItem = purchasableItems.find((i) => i.id === line.itemId);
                const lineSub = Math.max(0, line.qty * line.rate - line.discAmt);
                const taxAmt = Math.round(((lineSub * line.gstPct) / 100) * 100) / 100;
                const lineTotal = Math.round((lineSub + taxAmt) * 100) / 100;
                const activeRates = Array.from(
                  new Set([
                    line.gstPct,
                    ...(gstSlabs.filter((g) => g.isActive).length > 0
                      ? gstSlabs.filter((g) => g.isActive).map((g) => g.ratePct)
                      : [0, 5, 12, 18]),
                  ])
                ).sort((a, b) => a - b);

                return (
                  <div key={`mob-${idx}`} className="space-y-3 p-3.5 text-xs">
                    <div className="flex items-center justify-between bg-[#111827] px-3 py-1.5 text-white">
                      <span className="font-bold">Row #{idx + 1}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-extrabold text-[#FF6B2B]">
                          Total: ₹{lineTotal.toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          disabled={draftLines.length <= 1}
                          onClick={() =>
                            setDraftLines((prev) =>
                              prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                            )
                          }
                          className="rounded bg-rose-500/20 p-1 text-rose-200 hover:bg-rose-500 hover:text-white disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Item Code / Name
                      </label>
                      <SearchableItemDropdown
                        value={line.itemId}
                        items={purchasableItems}
                        onSelect={(found) => void handleSelectItemForRow(idx, found)}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500">Batch Code</label>
                        <input
                          type="text"
                          value={line.batchCode}
                          onChange={(e) =>
                            setDraftLines((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, batchCode: e.target.value } : r))
                            )
                          }
                          placeholder="Batch"
                          className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-[11px] focus:border-[#FF5A1F] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500">Qty</label>
                        <input
                          type="number"
                          min={0.01}
                          step="0.01"
                          value={line.qty || ''}
                          onChange={(e) => {
                            const q = Number(e.target.value) || 0;
                            setDraftLines((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      qty: q,
                                      discAmt:
                                        r.discPct > 0
                                          ? Math.round(((q * r.rate * r.discPct) / 100) * 100) / 100
                                          : r.discAmt,
                                    }
                                  : r
                              )
                            );
                          }}
                          className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1.5 text-right font-bold tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500">Unit</label>
                        <div className="mt-0.5 rounded border border-slate-200 bg-slate-100 px-2 py-1.5 text-center font-bold text-slate-700">
                          {selectedItem?.uom.issueUnit ?? 'Unit'}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500">Rate (₹)</label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={line.rate || ''}
                          onChange={(e) => {
                            const rVal = Number(e.target.value) || 0;
                            setDraftLines((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      rate: rVal,
                                      discAmt:
                                        r.discPct > 0
                                          ? Math.round(((r.qty * rVal * r.discPct) / 100) * 100) / 100
                                          : r.discAmt,
                                    }
                                  : r
                              )
                            );
                          }}
                          className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1.5 text-right font-bold tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500">Disc %</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          value={line.discPct || ''}
                          onChange={(e) => {
                            const pct = Number(e.target.value) || 0;
                            const amt = Math.round(((line.qty * line.rate * pct) / 100) * 100) / 100;
                            setDraftLines((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, discPct: pct, discAmt: amt } : r
                              )
                            );
                          }}
                          placeholder="0"
                          className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1.5 text-right tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500">Disc Amt</label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={line.discAmt || ''}
                          onChange={(e) => {
                            const amt = Number(e.target.value) || 0;
                            const gross = line.qty * line.rate;
                            const pct = gross > 0 ? Math.round(((amt / gross) * 100) * 100) / 100 : 0;
                            setDraftLines((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, discAmt: amt, discPct: pct } : r
                              )
                            );
                          }}
                          placeholder="0.00"
                          className="mt-0.5 w-full rounded border border-slate-200 px-2 py-1.5 text-right tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500">Tax %</label>
                        <select
                          value={line.gstPct}
                          onChange={(e) =>
                            setDraftLines((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, gstPct: Number(e.target.value) } : r
                              )
                            )
                          }
                          className="mt-0.5 w-full rounded border border-amber-200 bg-amber-50/50 px-2 py-1.5 font-bold text-amber-800"
                        >
                          {activeRates.map((rate) => (
                            <option key={rate} value={rate}>
                              {rate}%
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Pinned Footer Calculation Area */}
            <div className="mt-auto border-t border-[#E5E7EB] bg-[#F9FAFB] p-4">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                {/* Left Totals Group */}
                <div className="grid grid-cols-2 gap-3 md:w-80">
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-slate-600">
                      Total Qty
                    </label>
                    <input
                      readOnly
                      value={draftTotals.totalQty}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-right text-base font-black tabular-nums text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-slate-600">
                      Subtotal (₹)
                    </label>
                    <input
                      readOnly
                      value={draftTotals.subtotal.toFixed(2)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-right text-base font-black tabular-nums text-slate-900"
                    />
                  </div>
                </div>

                {/* Right Additional Charges Group */}
                <div className="grid grid-cols-2 gap-3 md:w-80">
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-slate-600">
                      Transport Chg. (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={transportChg || ''}
                      onChange={(e) => setTransportChg(Number(e.target.value) || 0)}
                      placeholder="0.00"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-right text-sm font-bold tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-slate-600">
                      Wages (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={wagesChg || ''}
                      onChange={(e) => setWagesChg(Number(e.target.value) || 0)}
                      placeholder="0.00"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-right text-sm font-bold tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-col items-stretch justify-between gap-3 border-t border-slate-200 pt-3 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-bold text-slate-600">
                    GST Total: <strong className="text-slate-900">₹{draftTotals.gstAmount.toFixed(2)}</strong>
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 sm:text-sm">
                      Net Purchase Amount:
                    </span>
                    <span className="text-2xl font-black text-[#059669] tabular-nums">
                      ₹{draftTotals.grandTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B2B] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#E5581C] disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" />
                    {editingId ? 'UPDATE PURCHASE' : 'SAVE PURCHASE (F10)'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Quick Add Supplier Modal (Pos-Suite360 PurchaseEntry parity) */}
        {showQuickSupplier && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
            <form
              onSubmit={handleQuickAddSupplier}
              className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900">Quick Add Supplier</h3>
                <button
                  type="button"
                  onClick={() => setShowQuickSupplier(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700">Supplier Name *</label>
                  <input
                    required
                    value={qsName}
                    onChange={(e) => setQsName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700">Phone</label>
                    <input
                      value={qsPhone}
                      onChange={(e) => setQsPhone(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700">GSTIN</label>
                    <input
                      value={qsGstin}
                      onChange={(e) => setQsGstin(e.target.value.toUpperCase())}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono uppercase"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700">State</label>
                  <input
                    value={qsState}
                    onChange={(e) => setQsState(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Address</label>
                  <input
                    value={qsAddress}
                    onChange={(e) => setQsAddress(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowQuickSupplier(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#059669] px-4 py-2 text-xs font-bold text-white hover:bg-[#047857]"
                >
                  Save &amp; Select
                </button>
              </div>
            </form>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Purchase Master &amp; GRN Invoices
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Record supplier purchases with PRate/WRate/SRate/MRP updates, discounts, transport &amp; wages, and Stock Ledger sync.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadPurchaseReportPdf(
                filteredPurchases,
                `${modeFilter} / ${statusFilter}`
              )
            }
            disabled={filteredPurchases.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-[#FF6B2B]" />
            Download PDF
          </button>
          <button
            onClick={() => void openGrnModal()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF6B2B] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#E5581C]"
          >
            <Plus className="h-4 w-4" />
            New Purchase
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="border border-[#E5E7EB] bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">Total Procurement Value</span>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            ₹{summary.totalValue.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="border border-[#E5E7EB] bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">Purchase Invoices Logged</span>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            {purchases.length}
          </p>
        </div>
        <div className="border border-amber-200 bg-amber-50/50 p-5">
          <span className="text-xs font-semibold text-amber-800">
            Pending Credit Settlement ({summary.pendingCount})
          </span>
          <p className="mt-2 text-2xl font-extrabold text-amber-900 tabular-nums">
            ₹{summary.pendingAmount.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Purchase Invoices Table (Pos-Suite360 PurchaseList.tsx parity) */}
      <div className="overflow-hidden border border-[#E5E7EB] bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'CREDIT', 'CASH', 'UPI'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={`rounded-full px-3 py-1 text-xs font-bold border transition ${
                    modeFilter === m
                      ? 'border-[#FF6B2B] bg-[#FF6B2B] text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m === 'ALL' ? `All Modes (${purchases.length})` : m}
                </button>
              ))}
              {(['ALL', 'PAID', 'PENDING'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    statusFilter === f
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {f === 'ALL' ? 'All Status' : f}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search entry no, supp inv, supplier..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-8 text-xs font-medium text-slate-800 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Desktop / Tablet Table (md+) */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Entry No</th>
                <th className="px-4 py-3">Supp. Inv. No.</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3 text-right">Total Amount</th>
                <th className="px-4 py-3 text-center">Payment Mode</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredPurchases.map((inv, idx) => {
                const modeBadgeClass = getPaymentModeBadgeClass(inv.paymentMode);

                return (
                  <tr
                    key={inv.id}
                    className={`${idx % 2 === 0 ? 'bg-white' : 'bg-[#FAFAFB]'} hover:bg-orange-50/40`}
                  >
                    <td className="px-4 py-3 font-bold text-slate-700 tabular-nums whitespace-nowrap">
                      {inv.date}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {inv.entryNo || inv.invoiceNo}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewInvoice(inv)}
                        className="font-mono font-bold text-[#FF6B2B] hover:underline"
                      >
                        {inv.supplierInvoiceNo || inv.invoiceNo}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{inv.supplierName}</p>
                      {inv.supplierGstin && (
                        <p className="font-mono text-[10px] text-slate-400">{inv.supplierGstin}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {inv.items[0]?.itemName || '—'}
                      {inv.items.length > 1 && (
                        <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                          +{inv.items.length - 1}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                      ₹{inv.grandTotal.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide ${modeBadgeClass}`}
                      >
                        {inv.paymentMode}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {inv.paymentStatus === 'PENDING' ? (
                        <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                          Pending
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          Paid
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewInvoice(inv)}
                          title="View Invoice"
                          className="rounded border border-slate-300 p-1 text-slate-700 transition hover:border-[#111827] hover:bg-[#111827] hover:text-white"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadSinglePurchaseInvoicePdf(inv)}
                          title="Download Invoice PDF"
                          className="rounded border border-slate-300 p-1 text-slate-700 transition hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditPurchase(inv)}
                          title="Edit Purchase"
                          className="rounded border border-slate-300 p-1 text-slate-700 transition hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-white"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        {inv.paymentStatus === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => markPurchasePaid(inv.id)}
                            className="rounded bg-[#111827] px-2.5 py-1 text-[10px] font-bold text-white transition hover:bg-[#FF6B2B]"
                          >
                            Pay
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(inv)}
                          title="Delete Purchase"
                          className="rounded border border-rose-200 p-1 text-rose-600 transition hover:border-rose-600 hover:bg-rose-600 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredPurchases.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-xs text-slate-400">
                    No purchase invoices found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Responsive Cards (< md) */}
        <div className="divide-y divide-slate-200 md:hidden">
          {filteredPurchases.length === 0 ? (
            <p className="px-4 py-10 text-center text-xs text-slate-400">
              No purchase invoices found matching your criteria.
            </p>
          ) : (
            filteredPurchases.map((inv) => {
              const modeBadgeClass = getPaymentModeBadgeClass(inv.paymentMode);

              return (
                <div key={`mob-inv-${inv.id}`} className="space-y-2.5 p-4 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-extrabold text-slate-900">
                          {inv.entryNo || inv.invoiceNo}
                        </span>
                        {inv.supplierInvoiceNo && (
                          <button
                            type="button"
                            onClick={() => setViewInvoice(inv)}
                            className="font-mono text-[11px] font-bold text-[#FF6B2B] hover:underline"
                          >
                            #{inv.supplierInvoiceNo}
                          </button>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-semibold text-slate-500 tabular-nums">
                        {inv.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${modeBadgeClass}`}
                      >
                        {inv.paymentMode}
                      </span>
                      {inv.paymentStatus === 'PENDING' ? (
                        <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                          Pending
                        </span>
                      ) : (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          Paid
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="font-bold text-slate-900">{inv.supplierName}</p>
                    {inv.supplierGstin && (
                      <p className="font-mono text-[10px] text-slate-400">{inv.supplierGstin}</p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-600">
                      {inv.items[0]?.itemName || '—'}
                      {inv.items.length > 1 && (
                        <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                          +{inv.items.length - 1} more
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <span className="text-base font-black text-slate-900 tabular-nums">
                      ₹{inv.grandTotal.toLocaleString('en-IN')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewInvoice(inv)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3 w-3" />
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditPurchase(inv)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2B] hover:text-[#FF6B2B]"
                      >
                        <Edit className="h-3 w-3" />
                        Edit
                      </button>
                      {inv.paymentStatus === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => markPurchasePaid(inv.id)}
                          className="rounded-lg bg-[#111827] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#FF6B2B]"
                        >
                          Pay
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(inv)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* View Invoice Modal */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#FF6B2B]">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {viewInvoice.supplierName}
                    </h3>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                      {viewInvoice.entryNo || viewInvoice.invoiceNo}
                    </span>
                    {viewInvoice.supplierInvoiceNo && (
                      <span className="rounded bg-orange-50 px-2 py-0.5 font-mono text-xs font-bold text-[#FF6B2B]">
                        Bill #{viewInvoice.supplierInvoiceNo}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    GSTIN: {viewInvoice.supplierGstin || '—'} · Date: {viewInvoice.date} · Mode:{' '}
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-extrabold ${getPaymentModeBadgeClass(viewInvoice.paymentMode)}`}
                    >
                      {viewInvoice.paymentMode}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewInvoice(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Item</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">PRate</th>
                    <th className="px-3 py-2 text-right">WRate / SRate</th>
                    <th className="px-3 py-2 text-right">Disc</th>
                    <th className="px-3 py-2 text-right">GST</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewInvoice.items.map((line, index) => (
                    <tr key={`${line.itemId}-${index}`}>
                      <td className="px-3 py-2 text-slate-400">{index + 1}</td>
                      <td className="px-3 py-2 font-bold text-slate-900">
                        {line.itemName}
                        {line.batchCode && (
                          <span className="ml-1.5 font-mono text-[10px] text-slate-500">
                            ({line.batchCode})
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums">
                        {line.qty} {line.unit}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">₹{line.rate.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right text-[11px] text-slate-500 tabular-nums">
                        {line.wRate || 0} / {line.sRate || 0}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">₹{(line.discAmt ?? 0).toFixed(2)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{line.gstPct}%</td>
                      <td className="px-3 py-2 text-right font-extrabold tabular-nums">
                        ₹{line.total.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-500">Status:</span>
                {viewInvoice.paymentStatus === 'PENDING' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    <Clock className="h-3 w-3" /> PENDING CREDIT
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" /> PAID
                  </span>
                )}
              </div>

              <div className="space-y-1 text-right text-xs">
                <p>
                  Subtotal: <strong>₹{viewInvoice.subtotal.toLocaleString('en-IN')}</strong> · GST:{' '}
                  <strong>₹{viewInvoice.gstAmount.toLocaleString('en-IN')}</strong>
                </p>
                {(Boolean(viewInvoice.discount) ||
                  Boolean(viewInvoice.transportCharge) ||
                  Boolean(viewInvoice.wages)) && (
                  <p className="text-[11px] text-slate-600">
                    Disc: -₹{viewInvoice.discount ?? 0} · Transport: +₹
                    {viewInvoice.transportCharge ?? 0} · Wages: +₹{viewInvoice.wages ?? 0}
                  </p>
                )}
                <p className="text-sm font-black text-slate-900">
                  Grand Total: ₹{viewInvoice.grandTotal.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => downloadSinglePurchaseInvoicePdf(viewInvoice)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#111827] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewInvoice;
                  setViewInvoice(null);
                  openEditPurchase(target);
                }}
                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600"
              >
                Edit Invoice
              </button>
              <button
                type="button"
                onClick={() => setViewInvoice(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h3 className="text-sm font-extrabold text-slate-900">Delete Purchase Invoice</h3>
            <p className="mt-1.5 text-xs text-slate-600">
              Delete <strong>{deleteTarget.entryNo || deleteTarget.invoiceNo}</strong>? Item stock
              received on this invoice will be reverted.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deletePurchaseInvoice(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                Delete &amp; Revert Stock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
