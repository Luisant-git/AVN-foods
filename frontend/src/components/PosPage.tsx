import React, { useMemo, useState } from 'react';
import {
  Banknote,
  FileText,
  Minus,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingBag,
  Tablet,
  Trash2,
  X,
} from 'lucide-react';
import { getCartArtwork, getContextualExtras, QUICK_EXTRAS } from '../data/mockData';
import { useErp } from '../context/ErpContext';
import { MasterItem, OrderChannel, PosOrderItem } from '../types/erp';
import { DishArtwork } from './DishArtwork';
import { ChannelLogo, getChannelMeta, ORDER_CHANNELS, UpiAppCircleBadges } from './OrderChannelBadge';
import { TokenReceiptModal } from './TokenReceiptModal';

interface DraftOrder {
  id: string;
  savedAt: string;
  orderType: OrderChannel;
  paymentMode: 'UPI' | 'CASH';
  items: PosOrderItem[];
  total: number;
}

export const PosPage: React.FC = () => {
  const {
    items,
    placePosOrder,
    lastOrderToken,
    clearLastOrderToken,
    setActiveSection,
  } = useErp();

  const menuItems = useMemo(
    () => items.filter((i) => i.type === 'FINISHED_MENU' && i.isActive !== false),
    [items]
  );
  const categories = useMemo(
    () => ['Show All', ...Array.from(new Set(menuItems.map((i) => i.category)))],
    [menuItems]
  );

  const [selectedCategory, setSelectedCategory] = useState('Show All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<PosOrderItem[]>([]);
  const [orderType, setOrderType] = useState<OrderChannel>('DINE_IN');
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'CASH'>('UPI');
  const [editingNoteIdx, setEditingNoteIdx] = useState<number | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [draftOrders, setDraftOrders] = useState<DraftOrder[]>([]);
  const [draftListOpen, setDraftListOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const channelMeta = getChannelMeta(orderType);
  const isTakeawayOrder = orderType === 'TAKEAWAY' || channelMeta.markupPerItem > 0;

  const handleChannelChange = (nextChannel: OrderChannel) => {
    const nextMeta = getChannelMeta(nextChannel);
    setOrderType(nextChannel);
    // Recalculate prices in cart cleanly from base prices
    setCart((prev) =>
      prev.map((line) => {
        const baseMenu = menuItems.find((m) => m.id === line.itemId);
        const baseExtra = QUICK_EXTRAS.find((e) => e.id === line.itemId);
        const basePrice = baseMenu?.sellingPrice ?? baseExtra?.price;
        if (basePrice === undefined) return line;
        return { ...line, price: basePrice + nextMeta.markupPerItem };
      })
    );
  };

  const filteredMenu = useMemo(() => {
    return menuItems.filter((item) => {
      if (selectedCategory !== 'Show All' && item.category !== selectedCategory) return false;
      if (searchQuery.trim() && !item.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const addToCart = (item: MasterItem) => {
    const available = item.counterStock ?? 0;
    if (available <= 0) return;

    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === item.id);
      if (existing) {
        if (existing.qty >= available) return prev;
        return prev.map((c) => (c.itemId === item.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          qty: 1,
          price: (item.sellingPrice ?? 0) + channelMeta.markupPerItem,
          gstPct: item.gstPct,
          isVeg: Boolean(item.isVeg),
        },
      ];
    });
  };

  const updateQty = (idx: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c, i) => (i === idx ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const removeLine = (idx: number) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  };

  const totalQty = cart.reduce((s, c) => s + c.qty, 0);
  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const gstTotal =
    Math.round(cart.reduce((s, c) => s + (c.price * c.qty * c.gstPct) / 100, 0) * 100) / 100;
  const grandTotal = Math.round((subtotal + gstTotal) * 100) / 100;
  const contextualExtras = useMemo(
    () => getContextualExtras(cart, menuItems),
    [cart, menuItems]
  );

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
      paymentMode,
      items: cart.map((line) => ({ ...line })),
      total: grandTotal,
    };
    setDraftOrders((prev) => [nextDraft, ...prev]);
    setCart([]);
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
            paymentMode,
            items: cart.map((line) => ({ ...line })),
            total: grandTotal,
          },
          ...remaining,
        ];
      }
      return remaining;
    });
    setOrderType(draft.orderType);
    setPaymentMode(draft.paymentMode);
    setCart(draft.items.map((line) => ({ ...line })));
    setDraftListOpen(false);
  };

  const handleDeleteDraft = (draftId: string) => {
    setDraftOrders((prev) => prev.filter((d) => d.id !== draftId));
  };

  const handlePlaceOrder = (modeOverride?: 'UPI' | 'CASH') => {
    if (cart.length === 0) return;
    placePosOrder({
      orderType,
      paymentMode: modeOverride ?? paymentMode,
      items: cart,
    });
    setCart([]);
    setMobileCartOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Counter POS</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveSection('tablet-order')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B2B] px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#E5581C]"
          >
            <Tablet className="h-3.5 w-3.5" />
            Customer Tablets
          </button>
          <button
            onClick={() => setActiveSection('kds')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <QrCode className="h-3.5 w-3.5 text-slate-500" />
            QR &amp; KDS Orders
          </button>
          {/* Table Order button commented out — common self-service order flow */}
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

      {/* Main 2-Column POS Layout */}
      <div className="grid grid-cols-1 gap-4 pb-20 lg:grid-cols-12 lg:gap-5 lg:pb-0">
        {/* Left: Search, Category Pills & Product Grid */}
        <div className="space-y-3.5 rounded-none border border-[#E5E7EB] bg-white p-3.5 sm:p-4 lg:col-span-7 xl:col-span-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in products"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pr-4 pl-10 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'Show All' ? 'All Category' : c}
                </option>
              ))}
            </select>
          </div>

          {/* Horizontal Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-[#FF6B2B] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Crispy Product Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filteredMenu.map((item) => {
              const stock = item.counterStock ?? 0;
              const outOfStock = stock <= 0;

              return (
                <div
                  key={item.id}
                  onClick={() => !outOfStock && addToCart(item)}
                  className={`group relative flex cursor-pointer flex-col justify-between rounded-none border border-[#E5E7EB] bg-white p-3.5 transition hover:border-[#FF6B2B] ${
                    outOfStock ? 'cursor-not-allowed opacity-50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-3.5 w-3.5 items-center justify-center rounded-xs border ${
                        item.isVeg ? 'border-emerald-600' : 'border-rose-600'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                        }`}
                      />
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                      {stock} left
                    </span>
                  </div>

                  <div className="my-2 flex justify-center">
                    <DishArtwork
                      artworkKey={item.artworkKey}
                      imageUrl={item.imageUrl}
                      className="h-24 w-24 sm:h-28 sm:w-28"
                    />
                  </div>

                  <div>
                    <p className="line-clamp-2 text-xs font-bold text-slate-900">{item.name}</p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-extrabold text-[#FF6B2B] tabular-nums">
                          ₹{((item.sellingPrice ?? 0) + channelMeta.markupPerItem).toFixed(2)}
                        </span>
                        {channelMeta.markupPerItem > 0 && (
                          <span className="ml-1 text-[10px] font-bold text-slate-400">
                            (+₹{channelMeta.markupPerItem})
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={outOfStock}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FF6B2B] text-white transition group-hover:scale-105 disabled:bg-slate-200"
                      >
                        <Plus className="h-3.5 w-3.5" />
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

              {/* Order Type (5 Channels: Dine-In, Takeaway, Swiggy, Zomato, Zaroz) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Order Type
                  </p>
                  <span className="text-[10px] font-bold text-slate-400">
                    {cart.length} {cart.length === 1 ? 'dish' : 'dishes'} · {totalQty} qty
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ORDER_CHANNELS.slice(0, 2).map((ch) => {
                    const active = ch.id === 'TAKEAWAY' ? isTakeawayOrder : orderType === 'DINE_IN';
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => handleChannelChange(ch.id)}
                        className={`flex items-center justify-center gap-1.5 border px-2.5 py-1.5 text-xs font-bold transition ${
                          active
                            ? 'border-[#111827] bg-[#111827] text-white'
                            : 'border-[#E5E7EB] bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <ChannelLogo channel={ch.id} size="sm" />
                        <span>{ch.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {ORDER_CHANNELS.slice(2).map((ch) => {
                    const active = orderType === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => handleChannelChange(ch.id)}
                        className={`flex items-center justify-center gap-1 border px-1.5 py-1.5 text-[11px] font-bold transition ${
                          active
                            ? `${ch.borderColor} bg-slate-50 text-slate-900 ring-1 ring-inset ring-black/10`
                            : 'border-[#E5E7EB] bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <ChannelLogo channel={ch.id} size="sm" />
                        <span className="truncate">{ch.label}</span>
                        <span className={`text-[10px] font-extrabold ${ch.accentText}`}>
                          +₹{ch.markupPerItem}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Table selector commented out — common self-service order flow */}

              <div className="mt-2.5 flex items-center justify-between gap-2 pt-1">
                <div className="flex min-w-0 items-center gap-2">
                  <ChannelLogo channel={orderType} size="md" />
                  <span className="truncate text-sm font-extrabold text-slate-900">
                    {orderType === 'DINE_IN'
                      ? 'Dine-In Order'
                      : orderType === 'TAKEAWAY'
                      ? 'Takeaway Order'
                      : `${channelMeta.label} · Takeaway (+₹${channelMeta.markupPerItem}/item)`}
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
                    {contextualExtras.map((extra) => (
                      <button
                        key={extra.id}
                        type="button"
                        onClick={() =>
                          setCart((prev) => {
                            const existing = prev.find((c) => c.itemId === extra.id);
                            if (existing) {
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
                                gstPct: 5,
                                isVeg: extra.isVeg,
                                customizationNote: 'Single Extra',
                              },
                            ];
                          })
                        }
                        className="shrink-0 border border-[#E5E7EB] bg-[#FAFAFB] px-2 py-1 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2B] hover:text-[#FF6B2B]"
                      >
                        {extra.shortLabel} · ₹{extra.price}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Totals Breakdown */}
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Sub total :</span>
                  <span className="font-bold text-slate-800 tabular-nums">
                    ₹{subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>GST (5%) :</span>
                  <span className="font-bold text-slate-800 tabular-nums">
                    ₹{gstTotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-1 text-sm font-black text-slate-900">
                  <span>Total :</span>
                  <span className="tabular-nums">₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Counter Payment Mode Pills */}
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaymentMode('UPI')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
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
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                    paymentMode === 'CASH'
                      ? 'border-[#FF6B2B] bg-orange-50 text-[#FF6B2B]'
                      : 'border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Banknote className="h-4 w-4" />
                  <span>CASH</span>
                </button>
              </div>

              {/* Bottom 4 Action Buttons */}
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button
                  disabled={cart.length === 0}
                  onClick={() => handlePlaceOrder()}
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
                  onClick={() => handlePlaceOrder()}
                  className="rounded-xl bg-[#FF6B2B] py-2 text-xs font-bold text-white transition hover:bg-[#E5581C] disabled:bg-slate-200 disabled:text-slate-400"
                >
                  Bill &amp; Payment
                </button>
                <button
                  disabled={cart.length === 0}
                  onClick={() => handlePlaceOrder()}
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

      {/* Paper-Cut Token Receipt Modal */}
      {lastOrderToken && (
        <TokenReceiptModal
          order={lastOrderToken}
          onClose={clearLastOrderToken}
          onOpenKds={() => {
            clearLastOrderToken();
            setActiveSection('kds');
          }}
        />
      )}
    </div>
  );
};
