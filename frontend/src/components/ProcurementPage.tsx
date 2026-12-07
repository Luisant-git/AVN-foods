import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  FileText,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { MasterItem, PurchaseInvoice } from '../types/erp';

interface DraftLine {
  itemId: string;
  qty: number;
  rate: number;
  gstPct: number;
}

interface SupplierOption {
  name: string;
  gstin: string;
  phone?: string;
}

const SearchableSupplierDropdown: React.FC<{
  value: string;
  suppliers: SupplierOption[];
  onSelect: (name: string, gstin?: string) => void;
}> = ({ value, suppliers, onSelect }) => {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [rect, setRect] = useState<{ top: number; left: number; width: number } | null>(null);

  const openMenu = () => {
    if (triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect();
      setRect({ top: r.bottom + 4, left: r.left, width: Math.max(r.width, 280) });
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
        className="mt-1 flex w-full items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-left text-xs font-semibold text-slate-900 shadow-2xs transition hover:border-indigo-400 focus:border-[#FF5A1F] focus:outline-none"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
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
                      key={s.name}
                      type="button"
                      onClick={() => {
                        onSelect(s.name, s.gstin);
                        setOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition ${
                        active ? 'bg-indigo-50 text-indigo-900' : 'hover:bg-slate-50'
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
                      {active && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />}
                    </button>
                  );
                })}
                {filtered.length === 0 && (
                  <p className="px-3 py-4 text-center text-[11px] text-slate-400">
                    {suppliers.length === 0
                      ? 'No active suppliers in Supplier Master. Add one under Store & Masters → Supplier Master.'
                      : 'No matching suppliers in Supplier Master.'}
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
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-left text-xs transition hover:border-orange-300 focus:border-[#FF5A1F] focus:outline-none"
      >
        <div className="flex min-w-0 items-center gap-2">
          <Package className="h-3.5 w-3.5 shrink-0 text-[#FF5A1F]" />
          <div className="min-w-0">
            <p className="truncate font-bold text-slate-900">
              {selected ? selected.name : 'Select item...'}
            </p>
            {selected && (
              <p className="truncate text-[10px] text-slate-400">
                {selected.sku} · Stock: {selected.storeStock} {selected.uom.issueUnit}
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
    markPurchasePaid,
    addExpenseVoucher,
    roleDef,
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
          name: s.name,
          gstin: s.gstin,
          phone: s.phone,
        })),
    [suppliers]
  );

  const [showGrnModal, setShowGrnModal] = useState(false);
  const [viewInvoice, setViewInvoice] = useState<PurchaseInvoice | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');
  const [supplierName, setSupplierName] = useState('');
  const [supplierGstin, setSupplierGstin] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [grnError, setGrnError] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentMode, setPaymentMode] = useState<'CREDIT' | 'CASH' | 'UPI'>('CREDIT');
  const [transportChg, setTransportChg] = useState<string>('');
  const [wagesChg, setWagesChg] = useState<string>('');

  const sanitizeDecimalInput = (raw: string): string | null =>
    /^\d*(\.\d{0,2})?$/.test(raw) ? raw : null;
  const [draftLines, setDraftLines] = useState<DraftLine[]>([
    {
      itemId: purchasableItems[0]?.id ?? '',
      qty: 50,
      rate: purchasableItems[0]?.unitCost ?? 52,
      gstPct: purchasableItems[0]?.gstPct ?? 0,
    },
  ]);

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
      if (!q) return true;
      return (
        inv.supplierName.toLowerCase().includes(q) ||
        inv.invoiceNo.toLowerCase().includes(q) ||
        inv.supplierGstin.toLowerCase().includes(q) ||
        inv.items.some((line) => line.itemName.toLowerCase().includes(q))
      );
    });
  }, [purchases, searchQuery, statusFilter]);

  const draftTotals = useMemo(() => {
    const subtotal = draftLines.reduce((s, l) => s + l.qty * l.rate, 0);
    const gstAmount =
      Math.round(draftLines.reduce((s, l) => s + (l.qty * l.rate * l.gstPct) / 100, 0) * 100) /
      100;
    const grandTotal = Math.round((subtotal + gstAmount) * 100) / 100;
    return { subtotal, gstAmount, grandTotal };
  }, [draftLines]);

  const openGrnModal = () => {
    const defaultItem = purchasableItems[0];
    const firstSupplier = supplierOptions[0];
    setGrnError('');
    setSupplierName(firstSupplier?.name ?? '');
    setSupplierGstin(firstSupplier?.gstin ?? '');
    setInvoiceNo(`INV-${Date.now().toString().slice(-4)}`);
    setInvoiceDate(new Date().toISOString().slice(0, 10));
    setTransportChg('');
    setWagesChg('');
    if (defaultItem) {
      setDraftLines([
        {
          itemId: defaultItem.id,
          qty: 25,
          rate: defaultItem.unitCost,
          gstPct: defaultItem.gstPct,
        },
      ]);
    }
    setShowGrnModal(true);
  };

  const handleSaveGrn = (e: React.FormEvent) => {
    e.preventDefault();
    setGrnError('');
    if (!supplierName.trim()) {
      setGrnError('Please select a supplier from Supplier Master before posting GRN.');
      return;
    }
    const mappedLines = draftLines
      .map((line) => {
        const item = purchasableItems.find((r) => r.id === line.itemId);
        if (!item || line.qty <= 0) return null;
        const lineSub = line.qty * line.rate;
        const lineGst = (lineSub * line.gstPct) / 100;
        return {
          itemId: item.id,
          itemName: item.name,
          qty: line.qty,
          unit: item.uom.issueUnit,
          rate: line.rate,
          gstPct: line.gstPct,
          total: Math.round((lineSub + lineGst) * 100) / 100,
        };
      })
      .filter((l): l is NonNullable<typeof l> => l !== null);

    if (mappedLines.length === 0) {
      setGrnError('Add at least one item with quantity greater than 0.');
      return;
    }

    const newInv: PurchaseInvoice = {
      id: `PO-${Date.now().toString().slice(-4)}`,
      invoiceNo: invoiceNo.trim() || `INV-${Date.now().toString().slice(-4)}`,
      supplierName: supplierName.trim(),
      supplierGstin: supplierGstin.trim(),
      date: invoiceDate,
      paymentMode,
      paymentStatus: paymentMode === 'CREDIT' ? 'PENDING' : 'PAID',
      subtotal: Math.round(draftTotals.subtotal * 100) / 100,
      gstAmount: draftTotals.gstAmount,
      grandTotal: draftTotals.grandTotal,
      items: mappedLines,
    };

    addPurchaseInvoice(newInv);

    const transportAmount = Math.round((Number(transportChg) || 0) * 100) / 100;
    const wagesAmount = Math.round((Number(wagesChg) || 0) * 100) / 100;

    if (transportAmount > 0) {
      addExpenseVoucher({
        id: `EXP-TRN-${Date.now().toString().slice(-4)}`,
        voucherNo: `TRN-${newInv.invoiceNo}`,
        date: newInv.date,
        category: 'Transport Charges',
        description: `Transport Chg. for ${newInv.invoiceNo} (${newInv.supplierName})`,
        amount: transportAmount,
        paymentMode: 'CASH',
        paidBy: roleDef.personName,
        hasReceiptImage: false,
        approvalStatus: 'PENDING',
      });
    }

    if (wagesAmount > 0) {
      addExpenseVoucher({
        id: `EXP-WAG-${Date.now().toString().slice(-4)}`,
        voucherNo: `WAG-${newInv.invoiceNo}`,
        date: newInv.date,
        category: 'Loading & Unloading Wages',
        description: `Wages for ${newInv.invoiceNo} (${newInv.supplierName})`,
        amount: wagesAmount,
        paymentMode: 'CASH',
        paidBy: roleDef.personName,
        hasReceiptImage: false,
        approvalStatus: 'PENDING',
      });
    }

    setTransportChg('');
    setWagesChg('');
    setShowGrnModal(false);
  };

  if (showGrnModal) {
    return (
      <form onSubmit={handleSaveGrn} className="space-y-5">
        {/* Clean Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-[#E5E7EB] bg-white px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowGrnModal(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Invoices
            </button>
            <div className="flex items-center gap-2.5">
              <div className="hidden h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-[#FF5A1F] sm:flex">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Purchase Entry &amp; Vendor GRN Voucher
                </h2>
                <p className="text-xs text-slate-500">
                  Credit Central Store Stock with GST breakdown and vendor settlement tracking.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Colored Vendor & Invoice Header Card */}
        <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
          <div className="flex items-center justify-between border-b border-indigo-100 bg-indigo-50/70 px-5 py-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-indigo-600" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-900">
                Vendor &amp; Invoice Header
              </h3>
            </div>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
              from Supplier Master
            </span>
          </div>

          {grnError && (
            <div className="mx-5 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {grnError}
            </div>
          )}

          {supplierOptions.length === 0 && (
            <div className="mx-5 mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
              No active suppliers found in Supplier Master. Add a vendor under{' '}
              <strong>Store &amp; Masters → Supplier Master</strong> first.
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600">
                Supplier Name <span className="font-normal text-slate-400">(from Supplier Master)</span>
              </label>
              <SearchableSupplierDropdown
                value={supplierName}
                suppliers={supplierOptions}
                onSelect={(name, gstin) => {
                  setGrnError('');
                  setSupplierName(name);
                  if (gstin !== undefined) setSupplierGstin(gstin);
                }}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600">Supplier GSTIN</label>
              <input
                value={supplierGstin}
                onChange={(e) => setSupplierGstin(e.target.value.toUpperCase())}
                placeholder="Optional GSTIN"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-800 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600">Invoice Number</label>
              <input
                required
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Invoice Date</label>
                <input
                  type="date"
                  required
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-semibold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as 'CREDIT' | 'CASH' | 'UPI')}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-bold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                >
                  <option value="CREDIT">Credit</option>
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Page Colored Purchase Entry Table */}
        <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 bg-orange-50/60 px-5 py-3.5">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Purchase Entry Items ({draftLines.length})
              </h3>
              <p className="text-[11px] text-slate-600">
                Search item name or SKU, then enter quantity, rate &amp; GST %.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const fallback = purchasableItems[0];
                if (!fallback) return;
                setDraftLines((prev) => [
                  ...prev,
                  {
                    itemId: fallback.id,
                    qty: 10,
                    rate: fallback.unitCost,
                    gstPct: fallback.gstPct,
                  },
                ]);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-orange-500/20 hover:bg-[#E54D16]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Row
            </button>
          </div>

          <div className="p-5">
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[840px] text-left text-xs">
                <thead className="bg-[#0F172A] text-[11px] font-bold uppercase tracking-wider text-slate-200">
                  <tr>
                    <th className="w-10 px-3 py-3 text-center">#</th>
                    <th className="min-w-[260px] px-3 py-3">Item (Searchable)</th>
                    <th className="w-28 px-2 py-3 text-right">Qty</th>
                    <th className="w-20 px-2 py-3 text-center">UoM</th>
                    <th className="w-32 px-2 py-3 text-right">Rate (₹)</th>
                    <th className="w-24 px-2 py-3 text-right">GST %</th>
                    <th className="w-28 px-3 py-3 text-right">Tax (₹)</th>
                    <th className="w-32 px-3 py-3 text-right">Line Total (₹)</th>
                    <th className="w-14 px-2 py-3 text-center">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {draftLines.map((line, idx) => {
                    const selectedItem = purchasableItems.find((i) => i.id === line.itemId);
                    const baseSub = line.qty * line.rate;
                    const taxAmt = Math.round(((baseSub * line.gstPct) / 100) * 100) / 100;
                    const lineTotal = Math.round((baseSub + taxAmt) * 100) / 100;
                    return (
                      <tr key={idx} className="hover:bg-orange-50/20">
                        <td className="px-3 py-2.5 text-center font-extrabold text-slate-400 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2.5">
                          <SearchableItemDropdown
                            value={line.itemId}
                            items={purchasableItems}
                            onSelect={(found) =>
                              setDraftLines((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? {
                                        ...row,
                                        itemId: found.id,
                                        rate: found.unitCost,
                                        gstPct: found.gstPct,
                                      }
                                    : row
                                )
                              )
                            }
                          />
                        </td>
                        <td className="px-2 py-2.5">
                          <input
                            type="number"
                            min={0.1}
                            step="0.1"
                            value={line.qty}
                            onChange={(e) =>
                              setDraftLines((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, qty: Number(e.target.value) } : row
                                )
                              )
                            }
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-right font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                            {selectedItem?.uom.issueUnit ?? 'Unit'}
                          </span>
                        </td>
                        <td className="px-2 py-2.5">
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={line.rate}
                            onChange={(e) =>
                              setDraftLines((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, rate: Number(e.target.value) } : row
                                )
                              )
                            }
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-right font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-2.5">
                          <select
                            value={line.gstPct}
                            onChange={(e) =>
                              setDraftLines((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, gstPct: Number(e.target.value) } : row
                                )
                              )
                            }
                            className="w-full rounded-lg border border-amber-200 bg-amber-50/40 px-2 py-2 font-bold text-amber-800 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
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
                        <td className="px-3 py-2.5 text-right font-semibold text-blue-700 tabular-nums">
                          ₹{taxAmt.toFixed(0)}
                        </td>
                        <td className="bg-orange-50/35 px-3 py-2.5 text-right font-black text-[#FF5A1F] tabular-nums">
                          ₹{lineTotal.toLocaleString('en-IN')}
                        </td>
                        <td className="px-2 py-2.5 text-center">
                          <button
                            type="button"
                            disabled={draftLines.length <= 1}
                            onClick={() =>
                              setDraftLines((prev) =>
                                prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                              )
                            }
                            title="Remove Row"
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Transport Chg & Wages (Right-aligned, Excluded from Supplier Invoice) */}
            <div className="mt-4 flex flex-wrap items-end justify-end gap-4">
              <div className="w-36">
                <label className="block text-[11px] font-extrabold uppercase tracking-wide text-slate-900">
                  Transport Chg.
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={transportChg}
                  onChange={(e) => {
                    const next = sanitizeDecimalInput(e.target.value);
                    if (next !== null) setTransportChg(next);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-right text-xs font-semibold text-slate-700 tabular-nums placeholder:text-slate-400 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <div className="w-36">
                <label className="block text-[11px] font-extrabold uppercase tracking-wide text-slate-900">
                  Wages
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={wagesChg}
                  onChange={(e) => {
                    const next = sanitizeDecimalInput(e.target.value);
                    if (next !== null) setWagesChg(next);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-right text-xs font-semibold text-slate-700 tabular-nums placeholder:text-slate-400 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>
            </div>

            {/* Colored Summary Cards + Action Buttons */}
            <div className="mt-5 flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 lg:flex-row lg:items-center">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Taxable Subtotal
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-slate-900 tabular-nums">
                    ₹{draftTotals.subtotal.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                    Input GST Tax
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-blue-900 tabular-nums">
                    ₹{draftTotals.gstAmount.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-xl border border-orange-300 bg-gradient-to-r from-[#FF5A1F] to-[#FF7847] px-4 py-2.5 text-white shadow-sm shadow-orange-500/20">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-orange-100">
                    Grand Total
                  </p>
                  <p className="mt-0.5 text-base font-black tabular-nums">
                    ₹{draftTotals.grandTotal.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowGrnModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0F172A] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
                >
                  Post GRN &amp; Update Stock
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Supplier Procurement & GRN Invoices
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Record vendor invoices, GST breakdowns, credit/cash settlements, and auto-credit Central Store Stock.
          </p>
        </div>
        <button
          onClick={openGrnModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A1F] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-orange-500/20 hover:bg-[#E54D16]"
        >
          <Plus className="h-4 w-4" />
          New Purchase / GRN Entry
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">Total Procurement Value</span>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            ₹{summary.totalValue.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <span className="text-xs font-semibold text-slate-500">GRN Invoices Logged</span>
          <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
            {purchases.length}
          </p>
        </div>
        <div className="rounded-none border border-amber-200 bg-amber-50/50 p-5">
          <span className="text-xs font-semibold text-amber-800">
            Pending Credit Settlement ({summary.pendingCount})
          </span>
          <p className="mt-2 text-2xl font-extrabold text-amber-900 tabular-nums">
            ₹{summary.pendingAmount.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Clean Enterprise Ledger Table */}
      <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'ALL', label: `All Invoices (${purchases.length})` },
                {
                  id: 'PAID',
                  label: `Paid (${purchases.filter((p) => p.paymentStatus === 'PAID').length})`,
                },
                {
                  id: 'PENDING',
                  label: `Pending (${summary.pendingCount})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  statusFilter === f.id
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search supplier, invoice or item..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-8 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Invoice #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Items Summary</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3 text-right">Tax (GST)</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPurchases.map((inv) => {
                const firstItem = inv.items[0];
                const extraCount = inv.items.length - 1;
                return (
                  <tr key={inv.id} className="transition hover:bg-slate-50/80">
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewInvoice(inv)}
                        className="font-mono text-xs font-bold text-[#FF5A1F] hover:underline"
                      >
                        {inv.invoiceNo}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-medium text-slate-600 tabular-nums">
                      {inv.date}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-900">{inv.supplierName}</p>
                      {inv.supplierGstin && (
                        <p className="font-mono text-[10px] text-slate-400">{inv.supplierGstin}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {firstItem ? (
                        <div>
                          <p className="font-semibold text-slate-800">
                            {firstItem.itemName}
                            {extraCount > 0 && (
                              <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                                +{extraCount} more
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-400 tabular-nums">
                            {inv.items.length === 1
                              ? `${firstItem.qty} ${firstItem.unit} × ₹${firstItem.rate}`
                              : `${inv.items.length} line items`}
                          </p>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold tracking-wider text-slate-700">
                        {inv.paymentMode}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap font-medium text-slate-500 tabular-nums">
                      ₹{inv.gstAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap text-[13px] font-extrabold text-slate-900 tabular-nums">
                      ₹{inv.grandTotal.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3.5 text-center whitespace-nowrap">
                      {inv.paymentStatus === 'PENDING' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          Pending
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Paid
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewInvoice(inv)}
                          title="View Invoice Breakdown"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {inv.paymentStatus === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => markPurchasePaid(inv.id)}
                            className="rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-amber-600"
                          >
                            Mark Paid
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredPurchases.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-xs text-slate-400">
                    No purchase invoices match your filter or search query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Full GRN Invoice Details Modal (POS-style itemized table) */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {viewInvoice.supplierName}
                    </h3>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                      {viewInvoice.invoiceNo}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    GSTIN: {viewInvoice.supplierGstin} · Date: {viewInvoice.date} · Mode:{' '}
                    <strong className="text-slate-700">{viewInvoice.paymentMode}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewInvoice(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Itemized POS-style Breakdown Table */}
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-3.5 py-2.5">#</th>
                    <th className="px-3.5 py-2.5">Raw Material / Item</th>
                    <th className="px-3.5 py-2.5 text-right">Qty Received</th>
                    <th className="px-3.5 py-2.5 text-right">Rate</th>
                    <th className="px-3.5 py-2.5 text-right">GST %</th>
                    <th className="px-3.5 py-2.5 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewInvoice.items.map((line, index) => (
                    <tr key={`${line.itemId}-${index}`} className="bg-white">
                      <td className="px-3.5 py-2.5 font-semibold text-slate-400 tabular-nums">
                        {index + 1}
                      </td>
                      <td className="px-3.5 py-2.5 font-bold text-slate-900">{line.itemName}</td>
                      <td className="px-3.5 py-2.5 text-right font-semibold text-slate-700 tabular-nums">
                        {line.qty} {line.unit}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-slate-600 tabular-nums">
                        ₹{line.rate.toFixed(2)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-slate-600 tabular-nums">
                        {line.gstPct}%
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-extrabold text-slate-900 tabular-nums">
                        ₹{line.total.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* POS Bill Summary Footer */}
            <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-500">Settlement Status:</span>
                {viewInvoice.paymentStatus === 'PENDING' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    <Clock className="h-3 w-3" />
                    PENDING CREDIT
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    PAID
                  </span>
                )}
              </div>

              <div className="space-y-1 text-right text-xs">
                <p className="text-slate-500">
                  Subtotal:{' '}
                  <strong className="text-slate-800 tabular-nums">
                    ₹{viewInvoice.subtotal.toLocaleString('en-IN')}
                  </strong>
                </p>
                <p className="text-slate-500">
                  GST Amount:{' '}
                  <strong className="text-slate-800 tabular-nums">
                    ₹{viewInvoice.gstAmount.toLocaleString('en-IN')}
                  </strong>
                </p>
                <p className="text-sm font-black text-slate-900 tabular-nums">
                  Grand Total: ₹{viewInvoice.grandTotal.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              {viewInvoice.paymentStatus === 'PENDING' && (
                <button
                  type="button"
                  onClick={() => {
                    markPurchasePaid(viewInvoice.id);
                    setViewInvoice({ ...viewInvoice, paymentStatus: 'PAID' });
                  }}
                  className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
                >
                  Mark as Paid
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewInvoice(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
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

