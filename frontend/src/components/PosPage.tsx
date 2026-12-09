import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CreditCard,
  Edit2,
  Eye,
  FileText,
  // Grid,
  LayoutGrid,
  Minus,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Search,
  ShoppingBag,
  Tablet,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { getCartArtwork, getContextualExtras, QUICK_EXTRAS } from '../data/mockData';
import { useErp } from '../context/ErpContext';
import { createPosCustomerApi, fetchCustomersApi, fetchNextOrderTokenApi } from '../lib/api';
import { getAvailableExtraStock, getAvailableMenuStock } from '../lib/inventory';
import { MasterItem, OrderChannel, PosOrder, PosOrderItem } from '../types/erp';
import { DishArtwork } from './DishArtwork';
import { ChannelLogo, getChannelMeta, ORDER_CHANNELS, UpiAppCircleBadges } from './OrderChannelBadge';
import { TokenReceiptModal } from './TokenReceiptModal';

type RateType = 'Retail Rate' | 'Wholesale Rate' | 'MRP';
type PosPaymentMode = 'UPI' | 'CASH' | 'CARD' | 'CREDIT';

interface DraftOrder {
  id: string;
  savedAt: string;
  orderType: OrderChannel;
  rateType: RateType;
  paymentMode: PosPaymentMode;
  customerName: string;
  customerPhone: string;
  discountPct: number;
  discount: number;
  roundOff: number;
  items: PosOrderItem[];
  total: number;
}

interface PosCustomerOption {
  id: string;
  name: string;
  phone: string;
}

const getBaseRateForType = (item: MasterItem, rateType: RateType): number => {
  if (rateType === 'Wholesale Rate') {
    return item.wholesaleRate && item.wholesaleRate > 0
      ? item.wholesaleRate
      : item.sellingPrice ?? 0;
  }
  if (rateType === 'MRP') {
    return item.mrp && item.mrp > 0 ? item.mrp : item.sellingPrice ?? 0;
  }
  return item.sellingPrice ?? 0;
};

const computeCartLineTotals = (line: PosOrderItem): PosOrderItem => {
  const qty = Math.max(0, Number(line.qty) || 0);
  const price = Math.max(0, Number(line.price) || 0);
  const gross = price * qty;
  const discPct = Math.max(0, Number(line.discPct) || 0);
  const discAmt =
    discPct > 0
      ? Math.round(((gross * discPct) / 100) * 100) / 100
      : Math.min(gross, Math.max(0, Number(line.discAmt) || 0));
  const taxable = Math.max(0, gross - discAmt);
  const taxAmt = Math.round(((taxable * (Number(line.gstPct) || 0)) / 100) * 100) / 100;
  const total = Math.round((taxable + taxAmt) * 100) / 100;
  return { ...line, qty, price, discPct, discAmt, taxAmt, total };
};

export const PosPage: React.FC = () => {
  const {
    items,
    boms,
    orders,
    placePosOrder,
    updatePosOrder,
    voidPosOrder,
    lastOrderToken,
    clearLastOrderToken,
    setActiveSection,
    effectiveAllowedSections,
  } = useErp();

  const menuItems = useMemo(
    () => items.filter((i) => i.type === 'FINISHED_MENU'),
    [items]
  );
  const categories = useMemo(
    () => ['Show All', ...Array.from(new Set(menuItems.map((i) => i.category)))],
    [menuItems]
  );

  // POS-Suite360 View Modes: Touch Card POS | Invoice Grid POS | Sales Invoices List
  const [posViewMode, setPosViewMode] = useState<'TOUCH' | 'GRID' | 'INVOICES'>('TOUCH');
  const [selectedCategory, setSelectedCategory] = useState('Show All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<PosOrderItem[]>([]);
  const [orderType, setOrderType] = useState<OrderChannel>('TAKEAWAY');
  const [rateType, setRateType] = useState<RateType>('Retail Rate');
  const [paymentMode, setPaymentMode] = useState<PosPaymentMode>('UPI');
  const [customerName, setCustomerName] = useState<string>('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [billDiscountPct, setBillDiscountPct] = useState<number>(0);
  const [billDiscountAmt, setBillDiscountAmt] = useState<number>(0);
  const [roundOff, setRoundOff] = useState<number>(0);
  const [nextTokenPreview, setNextTokenPreview] = useState<string>('');

  const [customers, setCustomers] = useState<PosCustomerOption[]>([]);
  const [quickAddCustOpen, setQuickAddCustOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');

  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [cashTendered, setCashTendered] = useState<string>('');
  const [showCashModal, setShowCashModal] = useState(false);
  const [editingNoteIdx, setEditingNoteIdx] = useState<number | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [draftOrders, setDraftOrders] = useState<DraftOrder[]>([]);
  const [draftListOpen, setDraftListOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [posFeedback, setPosFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  // Invoice Grid Add-Item search state & Sales Invoices filter state
  const [gridAddItemId, setGridAddItemId] = useState<string>('');
  const [invoiceSearch, setInvoiceSearch] = useState<string>('');
  const [invoicePayFilter, setInvoicePayFilter] = useState<'ALL' | PosPaymentMode>('ALL');
  const [viewInvoiceModal, setViewInvoiceModal] = useState<PosOrder | null>(null);
  const [printInvoiceOrder, setPrintInvoiceOrder] = useState<PosOrder | null>(null);

  useEffect(() => {
    fetchCustomersApi()
      .then((list) => setCustomers(list))
      .catch(() => {});
    fetchNextOrderTokenApi()
      .then((res) => {
        if (res?.tokenNo) setNextTokenPreview(res.tokenNo);
      })
      .catch(() => {});
  }, [orders.length]);

  // F10 Save / Bill shortcut in Invoice Grid mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F10' && posViewMode === 'GRID' && cart.length > 0) {
        e.preventDefault();
        handleBillClick();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posViewMode, cart, paymentMode]);

  const channelMeta = getChannelMeta(orderType);

  const handleChannelChange = (nextChannel: OrderChannel) => {
    const nextMeta = getChannelMeta(nextChannel);
    setOrderType(nextChannel);
    // Recalculate prices in cart cleanly from selected rateType base price + channel markup
    setCart((prev) =>
      prev.map((line) => {
        const baseMenu = menuItems.find((m) => m.id === line.itemId);
        const baseExtra = QUICK_EXTRAS.find((e) => e.id === line.itemId);
        const basePrice = baseMenu ? getBaseRateForType(baseMenu, rateType) : baseExtra?.price;
        if (basePrice === undefined) return line;
        return computeCartLineTotals({ ...line, price: basePrice + nextMeta.markupPerItem });
      })
    );
  };

  /* Rate Type selector commented out per outlet request
  const handleRateTypeChange = (nextRateType: RateType) => {
    setRateType(nextRateType);
    setCart((prev) =>
      prev.map((line) => {
        const baseMenu = menuItems.find((m) => m.id === line.itemId);
        if (!baseMenu) return line;
        const basePrice = getBaseRateForType(baseMenu, nextRateType);
        return computeCartLineTotals({ ...line, price: basePrice + channelMeta.markupPerItem });
      })
    );
  };
  */

  const filteredMenu = useMemo(() => {
    return menuItems.filter((item) => {
      if (selectedCategory !== 'Show All' && item.category !== selectedCategory) return false;
      if (
        searchQuery.trim() &&
        !item.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !item.sku.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const addToCart = (item: MasterItem) => {
    const available = getAvailableMenuStock(item, items, boms);
    if (item.isActive === false || available <= 0) return;

    const unitRate = getBaseRateForType(item, rateType) + channelMeta.markupPerItem;

    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === item.id);
      if (existing) {
        if (existing.qty >= available) return prev;
        return prev.map((c) =>
          c.itemId === item.id ? computeCartLineTotals({ ...c, qty: c.qty + 1 }) : c
        );
      }
      return [
        ...prev,
        computeCartLineTotals({
          itemId: item.id,
          name: item.name,
          unit: item.uom.sellUnit ?? item.uom.issueUnit,
          qty: 1,
          price: unitRate,
          discPct: 0,
          discAmt: 0,
          gstPct: item.gstPct,
          isVeg: Boolean(item.isVeg),
        }),
      ];
    });
  };

  const updateQty = (idx: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c, i) => (i === idx ? computeCartLineTotals({ ...c, qty: c.qty + delta }) : c))
        .filter((c) => c.qty > 0)
    );
  };

  const updateCartLineField = (idx: number, patch: Partial<PosOrderItem>) => {
    setCart((prev) =>
      prev.map((c, i) => (i === idx ? computeCartLineTotals({ ...c, ...patch }) : c))
    );
  };

  const removeLine = (idx: number) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  };

  const totalQty = cart.reduce((s, c) => s + c.qty, 0);
  const subtotal =
    Math.round(
      cart.reduce((s, c) => s + Math.max(0, c.price * c.qty - (c.discAmt ?? 0)), 0) * 100
    ) / 100;
  const gstTotal =
    Math.round(
      cart.reduce((s, c) => {
        const taxable = Math.max(0, c.price * c.qty - (c.discAmt ?? 0));
        const lineTax = c.taxAmt && c.taxAmt > 0 ? c.taxAmt : (taxable * c.gstPct) / 100;
        return s + lineTax;
      }, 0) * 100
    ) / 100;
  const effectiveBillDiscount =
    billDiscountPct > 0
      ? Math.round((((subtotal + gstTotal) * billDiscountPct) / 100) * 100) / 100
      : Math.max(0, billDiscountAmt);
  const grandTotal = Math.max(
    0,
    Math.round((subtotal + gstTotal - effectiveBillDiscount + roundOff) * 100) / 100
  );

  const contextualExtras = useMemo(
    () => getContextualExtras(cart, menuItems),
    [cart, menuItems]
  );

  const filteredInvoices = useMemo(() => {
    const q = invoiceSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (invoicePayFilter !== 'ALL' && o.paymentMode !== invoicePayFilter) return false;
      if (!q) return true;
      return (
        o.tokenNo.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q) ||
        (o.customerName ?? '').toLowerCase().includes(q) ||
        (o.customerPhone ?? '').toLowerCase().includes(q)
      );
    });
  }, [orders, invoicePayFilter, invoiceSearch]);

  const handleSaveDraft = () => {
    if (cart.length === 0) return;
    const savedAt = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const nextDraft: DraftOrder = {
      id: `DRF-${Date.now().toString().slice(-4)}`,
      savedAt,
      orderType,
      rateType,
      paymentMode,
      customerName,
      customerPhone,
      discountPct: billDiscountPct,
      discount: effectiveBillDiscount,
      roundOff,
      items: cart.map((line) => ({ ...line })),
      total: grandTotal,
    };
    setDraftOrders((prev) => [nextDraft, ...prev]);
    setCart([]);
    setBillDiscountPct(0);
    setBillDiscountAmt(0);
    setRoundOff(0);
    setEditingOrderId(null);
    setMobileCartOpen(false);
  };

  const handleResumeDraft = (draft: DraftOrder) => {
    setDraftOrders((prev) => {
      const remaining = prev.filter((d) => d.id !== draft.id);
      if (cart.length > 0) {
        const savedAt = new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        });
        return [
          {
            id: `DRF-${Date.now().toString().slice(-4)}`,
            savedAt,
            orderType,
            rateType,
            paymentMode,
            customerName,
            customerPhone,
            discountPct: billDiscountPct,
            discount: effectiveBillDiscount,
            roundOff,
            items: cart.map((line) => ({ ...line })),
            total: grandTotal,
          },
          ...remaining,
        ];
      }
      return remaining;
    });
    setOrderType(draft.orderType);
    setRateType(draft.rateType ?? 'Retail Rate');
    setPaymentMode(draft.paymentMode);
    setCustomerName(draft.customerName || 'Walk-in Customer');
    setCustomerPhone(draft.customerPhone || '');
    setBillDiscountPct(draft.discountPct ?? 0);
    setBillDiscountAmt(draft.discount ?? 0);
    setRoundOff(draft.roundOff ?? 0);
    setCart(draft.items.map((line) => ({ ...line })));
    setDraftListOpen(false);
  };

  const handleDeleteDraft = (draftId: string) => {
    setDraftOrders((prev) => prev.filter((d) => d.id !== draftId));
  };

  const handleCreateQuickCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) return;
    try {
      const created = await createPosCustomerApi(newCustName.trim(), newCustPhone.trim());
      setCustomers((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
      setCustomerName(created.name);
      setCustomerPhone(created.phone);
      setQuickAddCustOpen(false);
      setNewCustName('');
      setNewCustPhone('');
    } catch (err) {
      setPosFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to create customer.',
      });
    }
  };

  const handleEditExistingOrder = (ord: PosOrder) => {
    setPosFeedback(null);
    setEditingOrderId(ord.id);
    setOrderType(ord.orderType);
    setRateType((ord.rateType as RateType) || 'Retail Rate');
    setPaymentMode((ord.paymentMode as PosPaymentMode) || 'CASH');
    setCustomerName(ord.customerName || 'Walk-in Customer');
    setCustomerPhone(ord.customerPhone || '');
    setBillDiscountPct(ord.discountPct ?? 0);
    setBillDiscountAmt(ord.discount ?? 0);
    setRoundOff(ord.roundOff ?? 0);
    setCart(ord.items.map((line) => computeCartLineTotals({ ...line })));
    setPosViewMode('GRID');
  };

  const resetBillingForm = () => {
    setCart([]);
    setEditingOrderId(null);
    setBillDiscountPct(0);
    setBillDiscountAmt(0);
    setRoundOff(0);
    setCashTendered('');
    setShowCashModal(false);
    setMobileCartOpen(false);
  };

  const handlePlaceOrder = async (modeOverride?: PosPaymentMode) => {
    if (cart.length === 0) return;
    setPosFeedback(null);
    const chosenMode = modeOverride ?? paymentMode;
    const payload = {
      orderType,
      rateType,
      paymentMode: chosenMode,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      discountPct: billDiscountPct,
      discount: effectiveBillDiscount,
      roundOff,
      items: cart,
    };

    if (editingOrderId) {
      const res = await updatePosOrder(editingOrderId, payload);
      if (!res.ok) {
        setPosFeedback({ type: 'error', message: res.error ?? 'Failed to update invoice.' });
        return;
      }
      setPosFeedback({ type: 'success', message: `Invoice ${res.order?.tokenNo ?? editingOrderId} updated.` });
      resetBillingForm();
      return;
    }

    placePosOrder(payload);
    resetBillingForm();
  };

  const handleBillClick = () => {
    if (cart.length === 0) return;
    if (paymentMode === 'CASH') {
      setCashTendered('');
      setShowCashModal(true);
      return;
    }
    void handlePlaceOrder();
  };

  const getPortionChips = (item: MasterItem): string[] => {
    if (item.portionSummary?.trim()) {
      return item.portionSummary
        .split('+')
        .map((s) => s.replace(/Portioned CK\s+/i, '').trim())
        .filter(Boolean)
        .slice(0, 3);
    }
    const bom = boms.find((b) => b.targetItemId === item.id);
    if (!bom || bom.batchYieldQty <= 0 || bom.ingredients.length === 0) return [];
    return bom.ingredients.slice(0, 2).map((ing) => {
      const perServe = Math.round((ing.grossQty / bom.batchYieldQty) * 100) / 100;
      const shortName = ing.itemName.split(' ').slice(0, 2).join(' ');
      return `${perServe} ${ing.unit} ${shortName}`;
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Action Header + POS Mode Switcher (Touch POS | Invoice Grid POS | Sales Invoices) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {editingOrderId
                ? 'Counter POS · Editing Invoice'
                : posViewMode === 'INVOICES'
                  ? 'Sales Invoices & History'
                  : 'Counter POS & Sales Entry'}
            </h2>
            {nextTokenPreview && posViewMode !== 'INVOICES' && (
              <p className="text-[11px] font-semibold text-slate-500">
                Next Token / Inv: <span className="font-mono font-extrabold text-slate-800">{nextTokenPreview}</span>
                {editingOrderId && (
                  <button
                    type="button"
                    onClick={resetBillingForm}
                    className="ml-2 text-rose-600 hover:underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </p>
            )}
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setPosViewMode('TOUCH')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                posViewMode === 'TOUCH'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Touch POS
            </button>
            {/* Invoice Grid tab commented out per request
            <button
              type="button"
              onClick={() => setPosViewMode('GRID')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                posViewMode === 'GRID'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
              Invoice Grid
            </button>
            */}
            <button
              type="button"
              onClick={() => setPosViewMode('INVOICES')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                posViewMode === 'INVOICES'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              Sales Invoices ({orders.length})
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {effectiveAllowedSections.includes('tablet-order') && (
            <button
              onClick={() => setActiveSection('tablet-order')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B2B] px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#E5581C]"
            >
              <Tablet className="h-3.5 w-3.5" />
              Customer Tablets
            </button>
          )}
          {effectiveAllowedSections.includes('kds') && (
            <button
              onClick={() => setActiveSection('kds')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <QrCode className="h-3.5 w-3.5 text-slate-500" />
              QR &amp; KDS Orders
            </button>
          )}
          {draftOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setDraftListOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
            >
              <FileText className="h-3.5 w-3.5 text-amber-600" />
              Draft List ({draftOrders.length})
            </button>
          )}
        </div>
      </div>

      {posFeedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-bold ${
            posFeedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <span>{posFeedback.message}</span>
          <button type="button" onClick={() => setPosFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {posViewMode === 'INVOICES' ? (
        <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'UPI', 'CASH', 'CARD', 'CREDIT'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setInvoicePayFilter(mode)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    invoicePayFilter === mode
                      ? 'bg-[#111827] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={invoiceSearch}
                onChange={(e) => setInvoiceSearch(e.target.value)}
                placeholder="Search invoice/token no or customer..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-8 text-xs font-medium text-slate-800 focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Invoice / Token</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Channel &amp; Rate</th>
                  <th className="px-4 py-3">Payment Mode</th>
                  <th className="px-4 py-3 text-right">Total Amount</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-xs text-slate-400">
                      No matching sales invoices found.
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((ord) => (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 text-slate-600">{ord.createdAt}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono font-extrabold text-slate-900">{ord.tokenNo}</span>
                        {ord.status === 'VOIDED' && (
                          <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                            VOID
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{ord.customerName || 'Walk-in Customer'}</p>
                        {ord.customerPhone && (
                          <p className="text-[11px] text-slate-400">{ord.customerPhone}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-700">{ord.orderType}</span>
                        {ord.rateType && (
                          <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                            {ord.rateType}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            ord.paymentMode === 'CREDIT'
                              ? 'bg-rose-50 text-rose-700'
                              : ord.paymentMode === 'CASH'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-orange-50 text-[#FF6B2B]'
                          }`}
                        >
                          {ord.paymentMode}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-black text-slate-900 tabular-nums">
                        ₹{ord.grandTotal.toFixed(2)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewInvoiceModal(ord)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3 w-3" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintInvoiceOrder(ord)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <Printer className="h-3 w-3" />
                            Print
                          </button>
                          {ord.status !== 'VOIDED' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleEditExistingOrder(ord)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#FF6B2B]/40 bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-[#FF6B2B] hover:bg-orange-100"
                              >
                                <Edit2 className="h-3 w-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Void invoice ${ord.tokenNo}?`)) {
                                    void voidPosOrder(ord.id, 'Voided from Sales List', '1234');
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                              >
                                Void
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : posViewMode === 'GRID' ? (
        <div className="space-y-4 rounded-xl border border-[#E5E7EB] bg-white p-4">
          {/* POS-Suite360 POS.tsx Header Bar */}
          <div className="grid grid-cols-1 gap-3 border-b border-slate-100 pb-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="block text-[11px] font-bold text-slate-600">
                Customer Name
              </label>
              <div className="mt-1 flex gap-1.5">
                <select
                  value={customerName}
                  onChange={(e) => {
                    const name = e.target.value;
                    setCustomerName(name);
                    const found = customers.find((c) => c.name === name);
                    setCustomerPhone(found?.phone ?? '');
                  }}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900 focus:border-[#FF6B2B] focus:outline-none"
                >
                  <option value="Walk-in Customer">Walk-in Customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name} {c.phone ? `(${c.phone})` : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setQuickAddCustOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  title="Quick Add Customer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Rate Type commented out per outlet request
            <div>
              <label className="block text-[11px] font-bold text-slate-600">Rate Type</label>
              <select
                value={rateType}
                onChange={(e) => handleRateTypeChange(e.target.value as RateType)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900 focus:border-[#FF6B2B] focus:outline-none"
              >
                <option value="Retail Rate">Retail Rate</option>
                <option value="Wholesale Rate">Wholesale Rate</option>
                <option value="MRP">MRP</option>
              </select>
            </div>
            */}

            <div>
              <label className="block text-[11px] font-bold text-slate-600">Channel</label>
              <select
                value={orderType}
                onChange={(e) => handleChannelChange(e.target.value as OrderChannel)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900 focus:border-[#FF6B2B] focus:outline-none"
              >
                {ORDER_CHANNELS.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PosPaymentMode)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-900 focus:border-[#FF6B2B] focus:outline-none"
              >
                <option value="UPI">UPI</option>
                <option value="CASH">CASH</option>
                <option value="CARD">CARD</option>
                {/* <option value="CREDIT">CREDIT (Due)</option> */}
              </select>
            </div>
          </div>

          {/* Quick Add Product Row Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={gridAddItemId}
              onChange={(e) => {
                const selectedId = e.target.value;
                setGridAddItemId(selectedId);
                const found = menuItems.find((m) => m.id === selectedId);
                if (found) {
                  addToCart(found);
                  setGridAddItemId('');
                }
              }}
              className="h-10 min-w-[260px] flex-1 rounded-xl border-2 border-[#FF6B2B]/40 bg-orange-50/30 px-3 text-xs font-bold text-slate-900 focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
            >
              <option value="">+ Select Dish / Product to add to Invoice Grid...</option>
              {menuItems.map((m) => {
                const stk = getAvailableMenuStock(m, items, boms);
                return (
                  <option key={m.id} value={m.id} disabled={stk <= 0 || m.isActive === false}>
                    {m.sku} · {m.name} ({stk} avail) · ₹{getBaseRateForType(m, rateType)}
                  </option>
                );
              })}
            </select>
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={cart.length === 0}
              className="h-10 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Save Draft
            </button>
          </div>

          {/* POS-Suite360 Billing Grid */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[980px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">Item / Product</th>
                  <th className="px-3 py-2.5 text-center">Stock</th>
                  <th className="px-3 py-2.5 text-center">Unit</th>
                  <th className="w-20 px-2 py-2.5 text-right">Qty</th>
                  <th className="w-28 px-2 py-2.5 text-right">Rate (₹)</th>
                  <th className="w-20 px-2 py-2.5 text-right">Disc %</th>
                  <th className="w-24 px-2 py-2.5 text-right">Disc Amt</th>
                  <th className="w-16 px-2 py-2.5 text-right">Tax %</th>
                  <th className="w-20 px-2 py-2.5 text-right">Tax Amt</th>
                  <th className="w-28 px-3 py-2.5 text-right">Line Total</th>
                  <th className="w-10 px-2 py-2.5 text-center">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cart.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-10 text-center text-xs text-slate-400">
                      Select products from the dropdown above to build an invoice. Press F10 to Save/Bill.
                    </td>
                  </tr>
                ) : (
                  cart.map((line, idx) => {
                    const itemObj = menuItems.find((m) => m.id === line.itemId);
                    const avail = itemObj ? getAvailableMenuStock(itemObj, items, boms) : 0;
                    const belowCost = itemObj && itemObj.unitCost > 0 && line.price <= itemObj.unitCost;
                    const taxable = Math.max(0, line.price * line.qty - (line.discAmt ?? 0));
                    const taxAmt = line.taxAmt ?? Math.round(((taxable * line.gstPct) / 100) * 100) / 100;
                    const lineTotal = line.total ?? Math.round((taxable + taxAmt) * 100) / 100;
                    return (
                      <tr key={`${line.itemId}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 font-bold text-slate-400">{idx + 1}</td>
                        <td className="px-3 py-2">
                          <p className="font-bold text-slate-900">{line.name}</p>
                          {belowCost && (
                            <p className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
                              <AlertTriangle className="h-3 w-3" />
                              Below Cost (₹{itemObj.unitCost})
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center font-semibold text-slate-600 tabular-nums">
                          {itemObj ? avail : '—'}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {line.unit || itemObj?.uom.sellUnit || 'Portion'}
                          </span>
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={1}
                            value={line.qty}
                            onChange={(e) =>
                              updateCartLineField(idx, { qty: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="w-full rounded-lg border border-slate-200 px-2 py-1 text-right font-bold tabular-nums focus:border-[#FF6B2B] focus:outline-none"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={line.price}
                            onChange={(e) =>
                              updateCartLineField(idx, { price: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className={`w-full rounded-lg border px-2 py-1 text-right font-bold tabular-nums focus:border-[#FF6B2B] focus:outline-none ${
                              belowCost ? 'border-rose-400 bg-rose-50 text-rose-700' : 'border-slate-200'
                            }`}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step="any"
                            value={line.discPct ?? 0}
                            onChange={(e) =>
                              updateCartLineField(idx, {
                                discPct: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                                discAmt: 0,
                              })
                            }
                            className="w-full rounded-lg border border-slate-200 px-2 py-1 text-right font-bold tabular-nums"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={line.discAmt ?? 0}
                            onChange={(e) =>
                              updateCartLineField(idx, {
                                discPct: 0,
                                discAmt: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full rounded-lg border border-slate-200 px-2 py-1 text-right font-bold tabular-nums"
                          />
                        </td>
                        <td className="px-2 py-2 text-right font-semibold text-slate-600 tabular-nums">
                          {line.gstPct}%
                        </td>
                        <td className="px-2 py-2 text-right font-semibold text-slate-700 tabular-nums">
                          ₹{taxAmt.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-right font-black text-slate-900 tabular-nums">
                          ₹{lineTotal.toFixed(2)}
                        </td>
                        <td className="px-2 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            className="rounded p-1 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Grid Footer Totals + F10 Save */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500">Bill Disc %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  value={billDiscountPct}
                  onChange={(e) => {
                    setBillDiscountPct(Math.max(0, Number(e.target.value) || 0));
                    setBillDiscountAmt(0);
                  }}
                  className="mt-0.5 w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500">Bill Disc (₹)</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={billDiscountAmt}
                  onChange={(e) => {
                    setBillDiscountAmt(Math.max(0, Number(e.target.value) || 0));
                    setBillDiscountPct(0);
                  }}
                  className="mt-0.5 w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500">Round Off (₹)</label>
                <input
                  type="number"
                  step="any"
                  value={roundOff}
                  onChange={(e) => setRoundOff(Number(e.target.value) || 0)}
                  className="mt-0.5 w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right font-bold tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="text-right text-xs">
                <p className="text-slate-500">
                  Subtotal: <span className="font-bold text-slate-800">₹{subtotal.toFixed(2)}</span> · Tax:{' '}
                  <span className="font-bold text-slate-800">₹{gstTotal.toFixed(2)}</span>
                </p>
                <p className="text-lg font-black text-slate-900 tabular-nums">
                  Grand Total: ₹{grandTotal.toFixed(2)}
                </p>
              </div>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleBillClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-5 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#059669] disabled:opacity-50"
              >
                <Printer className="h-4 w-4" />
                {editingOrderId ? 'Update Invoice (F10)' : 'Save & Print Invoice (F10)'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Main 2-Column Touch POS Layout */}
      <div className="grid grid-cols-1 gap-4 pb-20 lg:grid-cols-12 lg:gap-5 lg:pb-0">
        {/* Left: Inline Category Tabs + Search & Product Grid */}
        <div className="space-y-3.5 rounded-xl border border-[#E5E7EB] bg-white p-3.5 sm:p-4 lg:col-span-7 xl:col-span-8">
          <div className="flex flex-col gap-2.5 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Inline Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'bg-[#FF6B2B] text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    {cat === 'Show All' ? 'All Items' : cat}
                  </button>
                );
              })}
            </div>

            {/* Inline Search Input */}
            <div className="relative w-full shrink-0 sm:w-60">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dish..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-8 pl-8 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  title="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Clean User-Friendly Product Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filteredMenu.map((item) => {
              const stock = getAvailableMenuStock(item, items, boms);
              const isInactive = item.isActive === false;
              const outOfStock = stock <= 0;
              const unavailable = isInactive || outOfStock;
              const inCartQty = cart
                .filter((c) => c.itemId === item.id)
                .reduce((s, c) => s + c.qty, 0);
              const portionChips = getPortionChips(item);

              return (
                <div
                  key={item.id}
                  onClick={() => !unavailable && addToCart(item)}
                  className={`group relative flex flex-col justify-between rounded-xl border p-3.5 transition ${
                    unavailable
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100/90 text-slate-400'
                      : inCartQty > 0
                        ? 'cursor-pointer border-[#FF6B2B] bg-orange-50/20 shadow-2xs'
                        : 'cursor-pointer border-[#E5E7EB] bg-white hover:border-[#FF6B2B] hover:shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`flex h-3.5 w-3.5 items-center justify-center rounded-xs border ${
                        unavailable
                          ? 'border-slate-300'
                          : item.isVeg
                            ? 'border-emerald-600'
                            : 'border-rose-600'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          unavailable
                            ? 'bg-slate-400'
                            : item.isVeg
                              ? 'bg-emerald-600'
                              : 'bg-rose-600'
                        }`}
                      />
                    </span>
                    {unavailable ? (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {isInactive ? 'Unavailable' : 'Out of Stock'}
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                        {stock} left
                      </span>
                    )}
                  </div>

                  <div className={`my-2 flex justify-center ${unavailable ? 'grayscale opacity-50' : ''}`}>
                    <DishArtwork
                      item={item}
                      className="h-24 w-24 sm:h-28 sm:w-28"
                    />
                  </div>

                  <div>
                    <p
                      className={`line-clamp-2 text-xs font-extrabold ${
                        unavailable ? 'text-slate-500' : 'text-slate-900'
                      }`}
                    >
                      {item.name}
                    </p>
                    {portionChips.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {portionChips.map((chip) => (
                          <span
                            key={chip}
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              unavailable
                                ? 'bg-slate-200/70 text-slate-400'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-2 flex items-center justify-between">
                      <div>
                        <span
                          className={`text-sm font-black tabular-nums ${
                            unavailable ? 'text-slate-400' : 'text-[#FF6B2B]'
                          }`}
                        >
                          ₹{((item.sellingPrice ?? 0) + channelMeta.markupPerItem).toFixed(0)}
                        </span>
                        {channelMeta.markupPerItem > 0 && (
                          <span className="ml-1 text-[10px] font-bold text-slate-400">
                            (+₹{channelMeta.markupPerItem})
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={unavailable}
                        className={`flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-xs font-extrabold text-white transition group-hover:scale-105 disabled:bg-slate-300 disabled:text-slate-500 disabled:group-hover:scale-100 ${
                          inCartQty > 0 ? 'bg-slate-900' : 'bg-[#FF6B2B]'
                        }`}
                      >
                        {inCartQty > 0 ? inCartQty : <Plus className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Viewport-Locked Order Panel on Desktop, Full-Height Drawer on Mobile/Tablet */}
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileCartOpen(false);
          }}
          className={
            mobileCartOpen
              ? 'fixed inset-0 z-50 flex flex-col justify-end bg-slate-900/50 backdrop-blur-xs lg:static lg:inset-auto lg:z-auto lg:col-span-5 lg:block lg:bg-transparent lg:backdrop-blur-none xl:col-span-4'
              : 'hidden lg:col-span-5 lg:block xl:col-span-4'
          }
        >
          <div className="flex max-h-[92vh] w-full flex-col rounded-t-2xl border border-[#E5E7EB] bg-white shadow-2xl lg:sticky lg:top-18 lg:h-[calc(100vh-5.5rem)] lg:max-h-[calc(100vh-5.5rem)] lg:overflow-hidden lg:rounded-none lg:shadow-none">
            {/* Pinned Order Header + Channel Selector */}
            <div className="shrink-0 border-b border-slate-100 px-3.5 pt-3 pb-2.5">
              <div className="mb-2 flex items-center justify-between lg:hidden">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Order &amp; Billing Summary
                </span>
                <button
                  type="button"
                  onClick={() => setMobileCartOpen(false)}
                  className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Order Type (Takeaway & Online Delivery ONLY) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Takeaway &amp; Delivery Channel
                  </p>
                  <span className="text-[10px] font-bold text-slate-400">
                    {cart.length} {cart.length === 1 ? 'dish' : 'dishes'} · {totalQty} qty
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleChannelChange('TAKEAWAY')}
                  className={`flex w-full items-center justify-center gap-1.5 border px-2.5 py-2 text-xs font-bold transition ${
                    orderType === 'TAKEAWAY'
                      ? 'border-[#111827] bg-[#111827] text-white'
                      : 'border-[#E5E7EB] bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <ChannelLogo channel="TAKEAWAY" size="sm" />
                  <span>Counter Takeaway Parcel</span>
                </button>
                <div className="grid grid-cols-1 gap-1.5 min-[360px]:grid-cols-3">
                  {ORDER_CHANNELS.slice(1).map((ch) => {
                    const active = orderType === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => handleChannelChange(ch.id)}
                        className={`flex min-w-0 flex-row items-center justify-between gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-bold transition min-[360px]:flex-col min-[360px]:justify-center min-[360px]:gap-0.5 min-[360px]:px-1.5 min-[360px]:py-1.5 2xl:flex-row 2xl:gap-1 ${
                          active
                            ? `${ch.borderColor} bg-slate-50 text-slate-900 ring-1 ring-inset ring-black/10`
                            : 'border-[#E5E7EB] bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <ChannelLogo channel={ch.id} size="sm" />
                          <span>{ch.label}</span>
                        </span>
                        <span className={`text-[10px] font-extrabold whitespace-nowrap ${ch.accentText}`}>
                          +₹{ch.markupPerItem}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 pt-1">
                <div className="flex min-w-0 items-center gap-2">
                  <ChannelLogo channel={orderType} size="md" />
                  <span className="truncate text-sm font-extrabold text-slate-900">
                    {orderType === 'TAKEAWAY'
                      ? 'Takeaway Parcel'
                      : `${channelMeta.label} · Online Delivery (+₹${channelMeta.markupPerItem}/item)`}
                  </span>
                </div>
                {cart.length > 0 && (
                  <button
                    onClick={() => setCart([])}
                    className="shrink-0 text-xs font-bold text-rose-600 hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Middle Cart Items List (Expands smoothly across viewport height) */}
            <div className="min-h-[140px] flex-1 space-y-1.5 overflow-y-auto px-3.5 py-2.5">
              {cart.length === 0 ? (
                <div className="flex h-full min-h-[120px] flex-col items-center justify-center text-center">
                  <ShoppingBag className="mb-1.5 h-6 w-6 text-slate-300" />
                  <p className="text-xs font-medium text-slate-400">
                    Tap dishes on the left to build order
                  </p>
                </div>
              ) : (
                cart.map((line, idx) => (
                  <div
                    key={`${line.itemId}-${idx}`}
                    className="rounded-none border border-[#E5E7EB] bg-[#FAFAFB] px-2.5 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <div className="hidden h-9 w-9 shrink-0 overflow-hidden border border-[#E5E7EB] bg-white sm:block">
                          <DishArtwork
                            item={menuItems.find((m) => m.id === line.itemId)}
                            {...getCartArtwork(line.itemId, menuItems)}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900">{line.name}</p>
                          <p className="text-[11px] font-bold text-[#FF6B2B] tabular-nums">
                            ₹{line.price.toFixed(2)} × {line.qty} = ₹
                            {(line.price * line.qty).toFixed(2)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          onClick={() => updateQty(idx, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          title="Decrease qty"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-5 text-center text-xs font-extrabold text-slate-900 tabular-nums">
                          {line.qty}
                        </span>
                        <button
                          onClick={() => updateQty(idx, 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FF6B2B] text-white"
                          title="Increase qty"
                        >
                          <Plus className="h-3 w-3" />
                        </button>

                        <button
                          onClick={() => {
                            setEditingNoteIdx(idx);
                            setNoteInput(line.customizationNote ?? '');
                          }}
                          title={line.customizationNote ? `Note: ${line.customizationNote}` : 'Add kitchen note'}
                          className={`ml-0.5 flex h-6 w-6 items-center justify-center rounded-lg border transition ${
                            line.customizationNote
                              ? 'border-amber-300 bg-amber-50 text-amber-700'
                              : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          <FileText className="h-3 w-3" />
                        </button>

                        <button
                          onClick={() => removeLine(idx)}
                          title="Remove item"
                          className="flex h-6 w-6 items-center justify-center rounded-full text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {line.customizationNote && (
                      <p className="mt-1 truncate rounded-sm bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                        Note: {line.customizationNote}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Pinned Bottom Checkout Footer: Extras, Totals, Payment Mode & Print Buttons */}
            <div className="shrink-0 border-t border-slate-200 bg-white px-3.5 py-2.5">
              {/* Contextual Single Extras based on selected food items */}
              {contextualExtras.length > 0 && (
                <div className="mb-2 border-b border-slate-100 pb-2">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Suggested Extras (1 Pc / Cup)
                  </p>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {contextualExtras.map((extra) => {
                      const available = extra.menuItem
                        ? getAvailableMenuStock(extra.menuItem, items, boms)
                        : getAvailableExtraStock(extra.id, items);
                      const inCart = cart.find((c) => c.itemId === extra.id)?.qty ?? 0;
                      const outOfStock = available <= 0 || inCart >= available;
                      return (
                        <button
                          key={extra.id}
                          type="button"
                          disabled={outOfStock}
                          onClick={() =>
                            setCart((prev) => {
                              const existing = prev.find((c) => c.itemId === extra.id);
                              if (existing) {
                                if (existing.qty >= available) return prev;
                                return prev.map((c) =>
                                  c.itemId === extra.id ? { ...c, qty: c.qty + 1 } : c
                                );
                              }
                              return [
                                ...prev,
                                {
                                  itemId: extra.id,
                                  name: extra.name,
                                  qty: 1,
                                  price: extra.price + channelMeta.markupPerItem,
                                  gstPct: extra.menuItem?.gstPct ?? 5,
                                  isVeg: extra.isVeg,
                                  customizationNote: 'Single Extra',
                                },
                              ];
                            })
                          }
                          className="shrink-0 border border-[#E5E7EB] bg-[#FAFAFB] px-2 py-1 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2B] hover:text-[#FF6B2B] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {extra.shortLabel} · ₹{extra.price}
                          {available <= 0 ? ' (Out)' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Customer compact bar (Rate Type commented out per request) */}
              <div className="mb-2.5 border-b border-slate-100 pb-2">
                <div className="flex gap-1.5">
                  <select
                    value={customerName}
                    onChange={(e) => {
                      const name = e.target.value;
                      setCustomerName(name);
                      const found = customers.find((c) => c.name === name);
                      setCustomerPhone(found?.phone ?? '');
                    }}
                    className="w-full truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-800 focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
                  >
                    <option value="Walk-in Customer">Walk-in Customer</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setQuickAddCustOpen(true)}
                    className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2 text-slate-600 hover:bg-slate-100"
                    title="Add Customer"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                  </button>
                </div>
                {/* Retail Rate dropdown commented out per outlet request
                <select
                  value={rateType}
                  onChange={(e) => handleRateTypeChange(e.target.value as RateType)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-800 focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
                >
                  <option value="Retail Rate">Retail Rate</option>
                  <option value="Wholesale Rate">Wholesale Rate</option>
                  <option value="MRP">MRP</option>
                </select>
                */}
              </div>

              {/* Totals Breakdown */}
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Sub total :</span>
                  <span className="font-bold text-slate-800 tabular-nums">
                    ₹{subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>GST :</span>
                  <span className="font-bold text-slate-800 tabular-nums">
                    ₹{gstTotal.toFixed(2)}
                  </span>
                </div>
                {effectiveBillDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount :</span>
                    <span className="font-bold tabular-nums">-₹{effectiveBillDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-100 pt-1 text-sm font-black text-slate-900">
                  <span>Total :</span>
                  <span className="tabular-nums">₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Counter Payment Mode Pills (UPI, CASH, CARD) */}
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaymentMode('UPI')}
                  className={`flex items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-[11px] font-bold transition ${
                    paymentMode === 'UPI'
                      ? 'border-[#FF6B2B] bg-orange-50 text-[#FF6B2B]'
                      : 'border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>UPI</span>
                  <UpiAppCircleBadges size="sm" showLabels={false} />
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('CASH')}
                  className={`flex items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-[11px] font-bold transition ${
                    paymentMode === 'CASH'
                      ? 'border-[#FF6B2B] bg-orange-50 text-[#FF6B2B]'
                      : 'border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Banknote className="h-3.5 w-3.5" />
                  <span>CASH</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('CARD')}
                  className={`flex items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-[11px] font-bold transition ${
                    paymentMode === 'CARD'
                      ? 'border-[#FF6B2B] bg-orange-50 text-[#FF6B2B]'
                      : 'border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>CARD</span>
                </button>
                {/* CREDIT payment mode button commented out per outlet request
                <button
                  type="button"
                  onClick={() => setPaymentMode('CREDIT')}
                  className={`flex items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-[11px] font-bold transition ${
                    paymentMode === 'CREDIT'
                      ? 'border-rose-500 bg-rose-50 text-rose-700'
                      : 'border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>CREDIT</span>
                </button>
                */}
              </div>

              {/* Bottom 4 Action Buttons */}
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button
                  disabled={cart.length === 0}
                  onClick={() => void handlePlaceOrder()}
                  className="rounded-xl bg-[#111827] py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400"
                >
                  KOT &amp; Print
                </button>
                <button
                  disabled={cart.length === 0}
                  onClick={handleSaveDraft}
                  className="rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Draft
                </button>
                <button
                  disabled={cart.length === 0}
                  onClick={handleBillClick}
                  className="rounded-xl bg-[#FF6B2B] py-2 text-xs font-bold text-white transition hover:bg-[#E5581C] disabled:bg-slate-200 disabled:text-slate-400"
                >
                  Bill &amp; Payment
                </button>
                <button
                  disabled={cart.length === 0}
                  onClick={handleBillClick}
                  className="flex items-center justify-center gap-1 rounded-xl bg-[#10B981] py-2 text-xs font-bold text-white transition hover:bg-[#059669] disabled:bg-slate-200 disabled:text-slate-400"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Bill &amp; Print
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile / Portrait Tablet Floating Bottom Bill Bar (< lg) */}
      {!mobileCartOpen && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-[#111827] px-4 py-2.5 text-white shadow-2xl lg:hidden">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <ChannelLogo channel={orderType} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold">
                  {totalQty > 0 ? `${totalQty} items · ₹${grandTotal.toFixed(2)}` : `${channelMeta.label} · Empty Order`}
                </p>
                <p className="text-[10px] text-slate-400">
                  {totalQty > 0 ? `Includes GST · ${paymentMode}` : 'Tap dishes above to add'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileCartOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#FF6B2B] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#E5581C]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {totalQty > 0 ? 'View Bill & Pay' : 'Order Panel'}
            </button>
          </div>
        </div>
      )}
        </>
      )}

      {/* Add Note Modal */}
      {editingNoteIdx !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-2xl">
            <h4 className="text-sm font-bold text-slate-900">Add Kitchen Note</h4>
            <input
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="e.g., Less spicy, extra chutney"
              className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#FF6B2B] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setEditingNoteIdx(null)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setCart((prev) =>
                    prev.map((c, i) =>
                      i === editingNoteIdx ? { ...c, customizationNote: noteInput } : c
                    )
                  );
                  setEditingNoteIdx(null);
                }}
                className="rounded-xl bg-[#FF6B2B] px-3 py-1.5 text-xs font-bold text-white"
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cash Tender & Balance Return Modal */}
      {showCashModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCashModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if ((Number(cashTendered) || 0) >= grandTotal) {
                handlePlaceOrder('CASH');
              }
            }}
            className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Banknote className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">Cash Payment</h4>
                  <p className="text-[11px] text-slate-500">Enter received amount &amp; check balance</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCashModal(false)}
                className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
                <span className="text-xs font-bold text-slate-600">Bill Total</span>
                <span className="text-base font-black text-slate-900 tabular-nums">
                  ₹{grandTotal.toFixed(2)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Cash Received (₹)</label>
                <input
                  autoFocus
                  type="text"
                  inputMode="decimal"
                  value={cashTendered}
                  onChange={(e) => {
                    if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) {
                      setCashTendered(e.target.value);
                    }
                  }}
                  placeholder={`e.g. ${Math.ceil(grandTotal)}`}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-lg font-black text-slate-900 tabular-nums focus:border-[#FF6B2B] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCashTendered(grandTotal.toFixed(2))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:border-[#FF6B2B] hover:bg-orange-50 hover:text-[#FF6B2B]"
                >
                  Exact ₹{grandTotal.toFixed(2)}
                </button>
                {[100, 200, 500, 1000, 2000]
                  .filter((note) => note >= grandTotal)
                  .slice(0, 3)
                  .map((note) => (
                    <button
                      key={note}
                      type="button"
                      onClick={() => setCashTendered(String(note))}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:border-[#FF6B2B] hover:bg-orange-50 hover:text-[#FF6B2B]"
                    >
                      ₹{note}
                    </button>
                  ))}
              </div>

              {cashTendered !== '' &&
                (() => {
                  const received = Number(cashTendered) || 0;
                  const diff = Math.round((received - grandTotal) * 100) / 100;
                  return (
                    <div
                      className={`flex items-center justify-between rounded-xl px-3.5 py-3 text-xs font-extrabold ${
                        diff >= 0
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-900 border border-amber-200'
                      }`}
                    >
                      <span>{diff >= 0 ? 'Balance to Return :' : 'Still Short by :'}</span>
                      <span className="text-base font-black tabular-nums">
                        ₹{Math.abs(diff).toFixed(2)}
                      </span>
                    </div>
                  );
                })()}
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowCashModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={(Number(cashTendered) || 0) < grandTotal}
                className="rounded-xl bg-[#10B981] px-5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#059669] disabled:bg-slate-200 disabled:text-slate-400"
              >
                Confirm &amp; Print Token
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Saved Draft Orders Modal */}
      {draftListOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setDraftListOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[82vh] w-full max-w-lg flex-col rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">
                  Saved Draft Orders ({draftOrders.length})
                </h4>
                <p className="text-[11px] text-slate-500">
                  Select a saved draft to restore it into the Counter POS cart.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDraftListOpen(false)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {draftOrders.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">No saved drafts.</p>
              ) : (
                draftOrders.map((draft) => {
                  const meta = getChannelMeta(draft.orderType);
                  const draftQty = draft.items.reduce((s, i) => s + i.qty, 0);
                  return (
                    <div
                      key={draft.id}
                      className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFB] p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ChannelLogo channel={draft.orderType} size="sm" />
                          <span className="text-xs font-extrabold text-slate-900">
                            {draft.id} · {meta.label}
                          </span>
                          <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                            {draft.savedAt}
                          </span>
                        </div>
                        <span className="text-xs font-black text-[#FF6B2B] tabular-nums">
                          {draftQty} items · ₹{draft.total.toFixed(2)}
                        </span>
                      </div>

                      <div className="mt-2 space-y-1 border-t border-slate-200/70 pt-2">
                        {draft.items.map((line, i) => (
                          <div
                            key={`${draft.id}-${line.itemId}-${i}`}
                            className="flex items-center justify-between text-[11px] text-slate-700"
                          >
                            <span className="truncate font-medium">
                              {line.name} × {line.qty}
                              {line.customizationNote ? ` (${line.customizationNote})` : ''}
                            </span>
                            <span className="ml-2 shrink-0 font-bold tabular-nums">
                              ₹{(line.price * line.qty).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleDeleteDraft(draft.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResumeDraft(draft)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B2B] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#E5581C]"
                        >
                          Load into POS
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Paper-Cut Token Receipt Modal (Auto on bill OR manual print from Sales Invoices) */}
      {(lastOrderToken || printInvoiceOrder) && (
        <TokenReceiptModal
          order={(printInvoiceOrder ?? lastOrderToken)!}
          onClose={() => {
            if (printInvoiceOrder) setPrintInvoiceOrder(null);
            else clearLastOrderToken();
          }}
          onOpenKds={() => {
            setPrintInvoiceOrder(null);
            clearLastOrderToken();
            setActiveSection('kds');
          }}
        />
      )}

      {/* Quick Add Customer Modal */}
      {quickAddCustOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setQuickAddCustOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={(e) => void handleCreateQuickCustomer(e)}
            className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl"
          >
            <h4 className="text-sm font-extrabold text-slate-900">Quick Add Customer</h4>
            <div className="mt-3 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700">Customer Name *</label>
                <input
                  required
                  autoFocus
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="Full name"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold focus:border-[#FF6B2B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Phone</label>
                <input
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="10-digit mobile"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold focus:border-[#FF6B2B] focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuickAddCustOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF6B2B] px-4 py-2 text-xs font-bold text-white"
              >
                Save Customer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Sales Invoice View Modal */}
      {viewInvoiceModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewInvoiceModal(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-xl rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">
                  Invoice {viewInvoiceModal.tokenNo}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {viewInvoiceModal.customerName || 'Walk-in Customer'} · {viewInvoiceModal.createdAt} ·{' '}
                  {viewInvoiceModal.paymentMode} ({viewInvoiceModal.rateType || 'Retail Rate'})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewInvoiceModal(null)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                    <th className="px-3 py-2">Item</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Rate</th>
                    <th className="px-3 py-2 text-right">Disc</th>
                    <th className="px-3 py-2 text-right">Tax</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewInvoiceModal.items.map((line, i) => (
                    <tr key={`${line.itemId}-${i}`}>
                      <td className="px-3 py-2 font-bold text-slate-800">{line.name}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{line.qty}</td>
                      <td className="px-3 py-2 text-right tabular-nums">₹{line.price.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">₹{(line.discAmt ?? 0).toFixed(2)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{line.gstPct}%</td>
                      <td className="px-3 py-2 text-right font-bold tabular-nums">
                        ₹{(line.total ?? line.price * line.qty).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs font-bold text-slate-700">
              <span>
                Discount: ₹{(viewInvoiceModal.discount ?? 0).toFixed(2)} · Round Off: ₹
                {(viewInvoiceModal.roundOff ?? 0).toFixed(2)}
              </span>
              <span className="text-base font-black text-slate-900">
                Total: ₹{viewInvoiceModal.grandTotal.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
