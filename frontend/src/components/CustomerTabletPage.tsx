import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coffee,
  CreditCard,
  History,
  KeyRound,
  LogOut,
  Minus,
  Plus,
  PlusCircle,
  QrCode,
  Receipt,
  RotateCcw,
  Search,
  ShoppingBag,
  Smartphone,
  Star,
  Trash2,
  User,
  UserCheck,
  Utensils,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { getCartArtwork, getContextualExtras, QUICK_EXTRAS } from '../data/mockData';
import { useErp } from '../context/ErpContext';
import { getAvailableExtraStock, getAvailableMenuStock, isExtrasCategory } from '../lib/inventory';
import { fetchCustomerOrdersApi, sendCustomerOtpApi, setApiToken, verifyCustomerOtpApi } from '../lib/api';
import { MasterItem, PosOrder, PosOrderItem } from '../types/erp';
import { DishArtwork } from './DishArtwork';
import { ChannelLogo, UpiAppCircleBadges } from './OrderChannelBadge';
import { ThermalQrSvg, TokenReceiptModal } from './TokenReceiptModal';

export const CustomerTabletPage: React.FC = () => {
  const {
    items,
    boms,
    orders,
    placePosOrder,
    lastOrderToken,
    clearLastOrderToken,
    setActiveSection,
    effectiveAllowedSections,
    portalId,
    logout,
  } = useErp();

  const fallbackSection =
    portalId === 'tablet'
      ? null
      : (effectiveAllowedSections.find((s) => s !== 'tablet-order') ?? null);

  const menuItems = useMemo(
    () => items.filter((i) => i.type === 'FINISHED_MENU' && i.isVeg !== false),
    [items]
  );

  const categories = useMemo(() => {
    const dynamicCats = Array.from(
      new Set(menuItems.map((i) => i.category).filter((c) => Boolean(c) && !isExtrasCategory(c)))
    ).map((catName) => {
      const lower = catName.toLowerCase();
      const icon = lower.includes('bev') || lower.includes('drink') || lower.includes('coffee') || lower.includes('tea')
        ? Coffee
        : lower.includes('combo') || lower.includes('meal')
          ? UtensilsCrossed
          : Utensils;
      return { id: catName, label: catName, icon };
    });

    const hasPopular = menuItems.some((i) => Boolean(i.isBestseller));
    return [
      { id: 'ALL', label: 'All Menu', icon: UtensilsCrossed },
      ...(hasPopular ? [{ id: 'Popular', label: 'Popular', icon: Star }] : []),
      ...dynamicCats,
      { id: 'Extras', label: 'Extras', icon: PlusCircle },
    ];
  }, [menuItems]);

  // Customer OTP Sign-In state (shared across the 2 physical customer tablets)
  const [verifiedCustomer, setVerifiedCustomer] = useState<{ name: string; phone: string } | null>(
    null
  );
  const [loginName, setLoginName] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [otpStep, setOtpStep] = useState<'DETAILS' | 'OTP'>('DETAILS');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<PosOrderItem[]>([]);
  const [rightTab, setRightTab] = useState<'CART' | 'ORDERS'>('CART');
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'CARD'>('UPI');
  const [showUpiPayModal, setShowUpiPayModal] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [checkoutAfterAuth, setCheckoutAfterAuth] = useState(false);
  const [showCustomerMenu, setShowCustomerMenu] = useState(false);
  const [historyReceiptOrder, setHistoryReceiptOrder] = useState<PosOrder | null>(null);

  // Customization modal with quantity steppers
  const [customizingItem, setCustomizingItem] = useState<MasterItem | null>(null);
  const [selectedSpice, setSelectedSpice] = useState('');
  const [addonCounts, setAddonCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!categories.some((c) => c.id === selectedCategory)) {
      setSelectedCategory('ALL');
    }
  }, [categories, selectedCategory]);

  const filteredMenu = useMemo(() => {
    if (selectedCategory === 'Extras') return [];
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.sku.toLowerCase().includes(q)
        );
      }
      if (selectedCategory === 'ALL') return true;
      if (selectedCategory === 'Popular') return Boolean(item.isBestseller);
      return item.category === selectedCategory;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const menuExtras = useMemo(
    () => menuItems.filter((i) => isExtrasCategory(i.category)),
    [menuItems]
  );

  const filteredExtras = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return QUICK_EXTRAS.filter((ex) => {
      if (q) return ex.name.toLowerCase().includes(q);
      return true;
    });
  }, [searchQuery]);

  const filteredMenuExtras = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuExtras.filter((item) => {
      if (q) {
        return item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q);
      }
      return true;
    });
  }, [menuExtras, searchQuery]);

  const addExtraToCart = (extra: {
    id: string;
    name: string;
    price: number;
    isVeg: boolean;
    imageUrl?: string;
    menuItem?: MasterItem;
  }) => {
    const available = extra.menuItem
      ? getAvailableMenuStock(extra.menuItem, items, boms)
      : getAvailableExtraStock(extra.id, items);
    if (available <= 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === extra.id);
      if (existing) {
        if (existing.qty >= available) return prev;
        return prev.map((c) => (c.itemId === extra.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          itemId: extra.id,
          name: extra.name,
          qty: 1,
          price: extra.price,
          gstPct: extra.menuItem?.gstPct ?? 5,
          isVeg: extra.isVeg,
          customizationNote: 'Single Add-on',
        },
      ];
    });
  };

  const addQuick = (item: MasterItem, customNote?: string, addonExtraPrice = 0) => {
    const available = getAvailableMenuStock(item, items, boms);
    if (item.isActive === false || available <= 0) return;

    const unitPrice = (item.sellingPrice ?? 0) + addonExtraPrice;
    setCart((prev) => {
      const existing = prev.find(
        (c) => c.itemId === item.id && (c.customizationNote ?? '') === (customNote ?? '')
      );
      if (existing) {
        if (existing.qty >= available) return prev;
        return prev.map((c) =>
          c.itemId === item.id && (c.customizationNote ?? '') === (customNote ?? '')
            ? { ...c, qty: c.qty + 1 }
            : c
        );
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          qty: 1,
          price: unitPrice,
          gstPct: item.gstPct,
          isVeg: Boolean(item.isVeg),
          customizationNote: customNote,
        },
      ];
    });
  };

  const handleCardTap = (item: MasterItem) => {
    if (item.isActive === false || getAvailableMenuStock(item, items, boms) <= 0) return;
    if ((item.addons && item.addons.length > 0) || (item.spiceOptions && item.spiceOptions.length > 0)) {
      setCustomizingItem(item);
      setSelectedSpice(item.spiceOptions?.[0] ?? '');
      setAddonCounts({});
      return;
    }
    addQuick(item);
  };

  const updateQty = (idx: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((line, i) => (i === idx ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0)
    );
  };

  const getItemCountInCart = (id: string) =>
    cart.filter((c) => c.itemId === id).reduce((s, c) => s + c.qty, 0);

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const gstTotal =
    Math.round(cart.reduce((s, c) => s + (c.price * c.qty * c.gstPct) / 100, 0) * 100) / 100;
  const grandTotal = Math.round((subtotal + gstTotal) * 100) / 100;
  const totalQty = cart.reduce((s, c) => s + c.qty, 0);
  const contextualExtras = useMemo(
    () => getContextualExtras(cart, menuItems),
    [cart, menuItems]
  );

  const [remoteHistory, setRemoteHistory] = useState<PosOrder[]>([]);

  useEffect(() => {
    if (!verifiedCustomer) {
      setRemoteHistory([]);
      return;
    }
    let active = true;
    fetchCustomerOrdersApi(verifiedCustomer.phone)
      .then((list) => {
        if (active) setRemoteHistory(list);
      })
      .catch(() => {
        // fallback to context orders
      });
    return () => {
      active = false;
    };
  }, [verifiedCustomer, orders.length]);

  const customerHistory = useMemo(() => {
    if (!verifiedCustomer) return [];
    const localMatches = orders.filter((o) => o.customerPhone === verifiedCustomer.phone);
    const seen = new Set(localMatches.map((o) => o.id));
    return [...localMatches, ...remoteHistory.filter((o) => !seen.has(o.id))];
  }, [orders, remoteHistory, verifiedCustomer]);

  const handleReorder = (ord: PosOrder) => {
    setCart(ord.items.map((line) => ({ ...line })));
    setRightTab('CART');
  };

  const openOtpModal = (proceedCheckout: boolean) => {
    setCheckoutAfterAuth(proceedCheckout);
    setOtpStep('DETAILS');
    setAuthError('');
    setShowOtpModal(true);
  };

  const resetAuthForm = () => {
    setShowOtpModal(false);
    setCheckoutAfterAuth(false);
    setOtpStep('DETAILS');
    setLoginName('');
    setLoginPhone('');
    setOtpInput('');
    setGeneratedOtp('');
    setAuthError('');
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = loginName.trim();
    const cleanPhone = loginPhone.replace(/\D/g, '').slice(-10);
    if (cleanName.length < 2) {
      setAuthError('Please enter your name (at least 2 characters).');
      return;
    }
    if (cleanPhone.length !== 10) {
      setAuthError('Please enter a valid 10-digit mobile number.');
      return;
    }

    try {
      const res = await sendCustomerOtpApi(cleanName, cleanPhone);
      setGeneratedOtp(res.demoOtp);
    } catch {
      const demoCode = String(Math.floor(1000 + Math.random() * 9000));
      setGeneratedOtp(demoCode);
    }
    setOtpInput('');
    setAuthError('');
    setOtpStep('OTP');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = loginName.trim();
    const cleanPhone = loginPhone.replace(/\D/g, '').slice(-10);
    const entered = otpInput.trim();

    try {
      const res = await verifyCustomerOtpApi(cleanPhone, entered, cleanName);
      setApiToken(res.token);
      const profile = { name: res.customer.name, phone: res.customer.phone };
      setVerifiedCustomer(profile);
      const shouldCheckout = checkoutAfterAuth;
      resetAuthForm();
      if (shouldCheckout) {
        if (paymentMode === 'UPI') {
          setShowUpiPayModal(true);
        } else {
          finalizeOrder(profile);
        }
      }
      return;
    } catch (err) {
      if (entered !== generatedOtp) {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Invalid OTP. Please enter the 4-digit OTP sent to your mobile.'
        );
        return;
      }
    }

    const profile = { name: cleanName, phone: cleanPhone };
    setVerifiedCustomer(profile);
    const shouldCheckout = checkoutAfterAuth;
    resetAuthForm();
    if (shouldCheckout) {
      if (paymentMode === 'UPI') {
        setShowUpiPayModal(true);
      } else {
        finalizeOrder(profile);
      }
    }
  };

  const handleGuestCheckout = () => {
    resetAuthForm();
    if (paymentMode === 'UPI') {
      setShowUpiPayModal(true);
    } else {
      finalizeOrder(null);
    }
  };

  const handleCustomerLogout = () => {
    setVerifiedCustomer(null);
    setShowCustomerMenu(false);
    setCart([]);
    setShowUpiPayModal(false);
    resetAuthForm();
    setRightTab('CART');
  };

  const finalizeOrder = (customerOverride?: { name: string; phone: string } | null) => {
    if (cart.length === 0) return;
    const customer = customerOverride !== undefined ? customerOverride : verifiedCustomer;
    placePosOrder({
      orderType: 'TAKEAWAY',
      paymentMode,
      customerName: customer?.name,
      customerPhone: customer?.phone,
      items: cart,
    });
    setCart([]);
    setShowUpiPayModal(false);
  };

  const handlePayAndPlaceOrder = () => {
    if (cart.length === 0) return;
    if (!verifiedCustomer) {
      openOtpModal(true);
      return;
    }
    if (paymentMode === 'UPI') {
      setShowUpiPayModal(true);
      return;
    }
    finalizeOrder();
  };

  return (
    <div className="flex min-h-screen bg-[#1D2036] p-1.5 sm:p-4">
      <div className="flex w-full flex-col overflow-hidden rounded-2xl bg-[#F8F9FB] shadow-2xl sm:rounded-3xl lg:flex-row">
        {/* Responsive Navigation Rail (Horizontal Top Bar on Mobile/Tablet, Left Rail on Desktop) */}
        <aside className="flex w-full shrink-0 flex-row items-center justify-between gap-2 bg-[#21243D] px-3 py-2.5 text-white lg:w-24 lg:flex-col lg:px-2 lg:py-5">
          <div className="flex min-w-0 flex-1 flex-row items-center gap-2 lg:w-full lg:flex-none lg:flex-col lg:gap-5">
            {fallbackSection ? (
              <button
                type="button"
                onClick={() => setActiveSection(fallbackSection)}
                title="Exit Tablet Mode"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-slate-200 transition hover:bg-white/20 lg:h-10 lg:w-10"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={logout}
                title="Logout Customer Tablet"
                className="flex shrink-0 items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-2 text-[11px] font-bold text-white transition hover:border-rose-500 hover:bg-rose-600 lg:w-full lg:flex-col lg:py-2"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            )}

            <div className="flex min-w-0 flex-1 flex-row gap-1.5 overflow-x-auto py-0.5 lg:w-full lg:flex-none lg:flex-col lg:overflow-visible">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex shrink-0 flex-row items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold transition lg:w-full lg:flex-col lg:gap-1 lg:px-0 lg:py-2.5 ${
                      active
                        ? 'bg-[#FF6B2B] text-white shadow-md shadow-orange-500/20'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Customer Account Icon & Popover */}
          <div className="relative flex shrink-0 flex-col items-center">
            <button
              type="button"
              onClick={() => {
                if (!verifiedCustomer) {
                  openOtpModal(false);
                } else {
                  setShowCustomerMenu((open) => !open);
                }
              }}
              title={
                verifiedCustomer
                  ? `${verifiedCustomer.name} (•••• ${verifiedCustomer.phone.slice(-4)})`
                  : 'Sign in with Name & OTP'
              }
              className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition lg:h-11 lg:w-11 lg:rounded-2xl ${
                showCustomerMenu
                  ? 'border-[#FF6B2B] bg-[#FF6B2B] text-white shadow-md shadow-orange-500/25'
                  : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <User className="h-4 w-4 lg:h-5 lg:w-5" />
              {verifiedCustomer && (
                <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#21243D] bg-emerald-400" />
              )}
            </button>

            {verifiedCustomer && showCustomerMenu && (
              <div className="absolute top-full right-0 z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-4 text-left text-slate-900 shadow-2xl lg:top-auto lg:right-auto lg:bottom-0 lg:left-full lg:mt-0 lg:ml-3">
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <UserCheck className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-slate-900">
                        {verifiedCustomer.name}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        +91 {verifiedCustomer.phone}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCustomerMenu(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRightTab('ORDERS');
                      setShowCustomerMenu(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                  >
                    <History className="h-3.5 w-3.5 text-[#FF6B2B]" />
                    Order History ({customerHistory.length})
                  </button>
                  <button
                    type="button"
                    onClick={handleCustomerLogout}
                    className="flex w-full items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-100"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Center Menu Catalog */}
        <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                {selectedCategory === 'ALL'
                  ? 'All Menu Dishes'
                  : selectedCategory === 'Extras'
                    ? 'Extra Items & Sides'
                    : selectedCategory}
              </h1>
              <p className="text-xs text-slate-500">
                100% Pure Veg · Self-Service Takeaway Ordering · Pay via UPI or Card
              </p>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <div className="relative min-w-0 flex-1 sm:flex-none">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pure veg food..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs font-medium text-slate-800 focus:border-[#FF6B2B] focus:outline-none sm:w-56"
                />
              </div>

              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                <span className="flex h-3.5 w-3.5 items-center justify-center rounded-xs border border-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                </span>
                100% Pure Veg
              </span>
            </div>
          </div>

          {/* Menu Cards Grid */}
          <div className="mt-4 flex-1 overflow-y-auto px-0.5 py-1.5">
            {selectedCategory === 'Extras' ? (
              filteredMenuExtras.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-4">
                  {filteredMenuExtras.map((item) => {
                    const isInactive = item.isActive === false;
                    const availableQty = getAvailableMenuStock(item, items, boms);
                    const unavailable = isInactive || availableQty <= 0;
                    const countInCart = getItemCountInCart(item.id);
                    return (
                      <div
                        key={item.id}
                        onClick={() => !unavailable && handleCardTap(item)}
                        className={`group flex flex-col justify-between rounded-xl border p-3.5 transition ${
                          unavailable
                            ? 'cursor-not-allowed border-slate-200 bg-slate-100/90 text-slate-400'
                            : countInCart > 0
                              ? 'cursor-pointer border-[#FF6B2B] bg-white ring-1 ring-[#FF6B2B]/20'
                              : 'cursor-pointer border-slate-200 bg-white hover:border-[#FF6B2B]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="flex h-4 w-4 items-center justify-center rounded-xs border border-emerald-600">
                            <span className="h-2 w-2 rounded-full bg-emerald-600" />
                          </span>
                          {unavailable ? (
                            <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                              {isInactive ? 'Currently Unavailable' : 'Out of Stock'}
                            </span>
                          ) : availableQty <= 5 ? (
                            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              Only {availableQty} left
                            </span>
                          ) : null}
                        </div>

                        <div className={`my-2 flex items-center justify-center ${unavailable ? 'grayscale opacity-50' : ''}`}>
                          <DishArtwork item={item} className="h-28 w-28" />
                        </div>

                        <div>
                          <h3 className={`text-sm font-extrabold ${unavailable ? 'text-slate-500' : 'text-slate-900'}`}>
                            {item.name}
                          </h3>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {item.portionSummary || 'Single portion add-on'}
                          </p>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-3">
                          <span className="text-base font-black text-slate-900 tabular-nums">
                            ₹{(item.sellingPrice ?? 0).toLocaleString('en-IN')}
                          </span>
                          <button
                            type="button"
                            disabled={unavailable}
                            className="rounded-xl bg-[#FF6B2B] px-3.5 py-1.5 text-xs font-extrabold text-white disabled:bg-slate-200 disabled:text-slate-500"
                          >
                            {unavailable ? 'Out of Stock' : countInCart > 0 ? `+ Add (${countInCart})` : '+ Add'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-4">
                  {filteredExtras.map((extra) => {
                    const available = getAvailableExtraStock(extra.id, items);
                    const unavailable = available <= 0;
                    const count = getItemCountInCart(extra.id);
                    return (
                      <div
                        key={extra.id}
                        onClick={() => !unavailable && addExtraToCart(extra)}
                        className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                          unavailable
                            ? 'cursor-not-allowed border-slate-200 bg-slate-100/90 text-slate-400'
                            : 'cursor-pointer border-slate-200 bg-white hover:border-[#FF6B2B]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-xs border ${
                              unavailable
                                ? 'border-slate-300'
                                : extra.isVeg
                                  ? 'border-emerald-600'
                                  : 'border-rose-600'
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                unavailable
                                  ? 'bg-slate-400'
                                  : extra.isVeg
                                    ? 'bg-emerald-600'
                                    : 'bg-rose-600'
                              }`}
                            />
                          </span>
                          {unavailable ? (
                            <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                              Out of Stock
                            </span>
                          ) : available <= 5 ? (
                            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              Only {available} left
                            </span>
                          ) : count > 0 ? (
                            <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-extrabold text-[#FF6B2B]">
                              {count} in tray
                            </span>
                          ) : null}
                        </div>

                        <div className={`my-2 flex items-center justify-center ${unavailable ? 'grayscale opacity-50' : ''}`}>
                          <DishArtwork
                            artworkKey={getCartArtwork(extra.id, menuItems).artworkKey}
                            imageUrl={extra.imageUrl}
                            className="h-28 w-28"
                          />
                        </div>

                        <div>
                          <h3 className={`text-sm font-extrabold ${unavailable ? 'text-slate-500' : 'text-slate-900'}`}>
                            {extra.name}
                          </h3>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            Auto-deducts from live Kitchen / Store stock
                          </p>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-3">
                          <span className={`text-base font-black tabular-nums ${unavailable ? 'text-slate-400' : 'text-slate-900'}`}>
                            ₹{extra.price}
                          </span>
                          <button
                            type="button"
                            disabled={unavailable || count >= available}
                            className="rounded-xl bg-[#FF6B2B] px-3.5 py-1.5 text-xs font-extrabold text-white disabled:bg-slate-200 disabled:text-slate-500"
                          >
                            {unavailable ? 'Out of Stock' : count > 0 ? `+ Add (${count})` : '+ Add'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : filteredMenu.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
                <UtensilsCrossed className="h-9 w-9 text-slate-300" />
                <p className="mt-2.5 text-sm font-extrabold text-slate-800">
                  No menu dishes found
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {searchQuery.trim()
                    ? `No active dishes match "${searchQuery.trim()}".`
                    : 'No dishes available in this category yet.'}
                </p>
                {(searchQuery.trim() || selectedCategory !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('ALL');
                    }}
                    className="mt-3 rounded-xl bg-[#FF6B2B] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#E5581C]"
                  >
                    Show All Menu
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 xl:grid-cols-4">
                {filteredMenu.map((item) => {
                  const isInactive = item.isActive === false;
                  const availableQty = getAvailableMenuStock(item, items, boms);
                  const outOfStock = availableQty <= 0;
                  const unavailable = isInactive || outOfStock;
                  const countInCart = getItemCountInCart(item.id);
                  return (
                    <div
                      key={item.id}
                      onClick={() => !unavailable && handleCardTap(item)}
                      className={`group flex flex-col justify-between rounded-xl border p-3.5 transition ${
                        unavailable
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100/90 text-slate-400'
                          : countInCart > 0
                            ? 'cursor-pointer border-[#FF6B2B] bg-white ring-1 ring-[#FF6B2B]/20'
                            : 'cursor-pointer border-slate-200 bg-white hover:border-[#FF6B2B]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-xs border ${
                            unavailable
                              ? 'border-slate-300'
                              : item.isVeg
                                ? 'border-emerald-600'
                                : 'border-rose-600'
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              unavailable
                                ? 'bg-slate-400'
                                : item.isVeg
                                  ? 'bg-emerald-600'
                                  : 'bg-rose-600'
                            }`}
                          />
                        </span>
                        {unavailable ? (
                          <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {isInactive ? 'Currently Unavailable' : 'Out of Stock'}
                          </span>
                        ) : availableQty <= 5 ? (
                          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Only {availableQty} left
                          </span>
                        ) : null}
                        {/* Prep time mins hidden on dish cards
                        {!unavailable && (
                          <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                            ~{item.prepTimeMins ?? 3} min
                          </span>
                        )}
                        */}
                      </div>

                      <div className={`my-2 flex items-center justify-center ${unavailable ? 'grayscale opacity-50' : ''}`}>
                        <DishArtwork
                          item={item}
                          className="h-28 w-28"
                        />
                      </div>

                      <div>
                        <h3
                          className={`line-clamp-2 text-xs font-extrabold ${
                            unavailable ? 'text-slate-500' : 'text-slate-900'
                          }`}
                        >
                          {item.name}
                        </h3>
                        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          {item.category}
                        </p>
                        {item.portionSummary && (
                          <p className="mt-0.5 line-clamp-1 text-[10px] font-medium text-slate-400">
                            {item.portionSummary}
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between">
                          <span
                            className={`text-sm font-black tabular-nums ${
                              unavailable ? 'text-slate-400' : 'text-slate-900'
                            }`}
                          >
                            ₹{(item.sellingPrice ?? 0).toLocaleString('en-IN')}
                          </span>
                          <button
                            type="button"
                            disabled={unavailable}
                            onClick={(e) => {
                              e.stopPropagation();
                              addQuick(item);
                            }}
                            className="rounded-xl bg-[#FF6B2B] px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-[#E5581C] disabled:bg-slate-200 disabled:text-slate-500"
                          >
                            {unavailable
                              ? isInactive
                                ? 'Unavailable'
                                : 'Out of Stock'
                              : countInCart > 0
                                ? `+ Add (${countInCart})`
                                : '+ Add'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Order Summary Panel (Stacked cleanly below on mobile/portrait, drawer on desktop) */}
        <aside className="flex w-full shrink-0 flex-col border-t border-slate-200 bg-white p-4 sm:p-5 lg:w-88 lg:border-t-0 lg:border-l xl:w-96">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-1 rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setRightTab('CART')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-extrabold transition ${
                  rightTab === 'CART' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                }`}
              >
                My Order ({totalQty})
              </button>
              <button
                onClick={() => setRightTab('ORDERS')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-extrabold transition ${
                  rightTab === 'ORDERS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                }`}
              >
                History ({customerHistory.length})
              </button>
            </div>

            {cart.length > 0 && rightTab === 'CART' && (
              <button
                onClick={() => setCart([])}
                className="rounded-xl bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                title="Clear Tray"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          {rightTab === 'CART' ? (
            <>
              {/* Takeaway Order Type Badge */}
              <div className="mt-3.5 flex items-center justify-center gap-1.5 rounded-xl border border-[#111827] bg-[#111827] py-2 text-xs font-bold text-white">
                <ChannelLogo channel="TAKEAWAY" size="sm" />
                Takeaway Parcel
              </div>

              {/* Tray Items */}
              <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
                {cart.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <ShoppingBag className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-700">Your tray is empty</p>
                    <p className="mt-1 max-w-52 text-xs text-slate-400">
                      Tap any dish on the left to add it to your order
                    </p>
                  </div>
                ) : (
                  cart.map((line, idx) => (
                    <div
                      key={`${line.itemId}-${idx}`}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
                    >
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200/70 bg-white">
                        <DishArtwork
                          item={menuItems.find((m) => m.id === line.itemId)}
                          {...getCartArtwork(line.itemId, menuItems)}
                          className="h-full w-full"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-extrabold text-slate-900">
                          {line.name}
                        </p>
                        {line.customizationNote && (
                          <p className="truncate text-[10px] text-slate-500">
                            {line.customizationNote}
                          </p>
                        )}
                        <p className="mt-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
                          ₹{line.price * line.qty}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-1 py-0.5">
                        <button
                          onClick={() => updateQty(idx, -1)}
                          className="p-1 text-slate-500 hover:text-slate-900"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-4 text-center text-xs font-extrabold tabular-nums">
                          {line.qty}
                        </span>
                        <button
                          onClick={() => updateQty(idx, 1)}
                          className="p-1 text-slate-500 hover:text-slate-900"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Contextual 1-Tap Extras matched to dishes in tray */}
              {contextualExtras.length > 0 && (
                <div className="mt-3 border-t border-slate-100 pt-3">
                  <p className="text-[11px] font-bold text-slate-500">Add extras for your meal</p>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {contextualExtras.map((extra) => {
                      const available = extra.menuItem
                        ? getAvailableMenuStock(extra.menuItem, items, boms)
                        : getAvailableExtraStock(extra.id, items);
                      const inCart = getItemCountInCart(extra.id);
                      return (
                        <button
                          key={extra.id}
                          type="button"
                          disabled={available <= 0 || inCart >= available}
                          onClick={() => addExtraToCart(extra)}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-center text-[11px] font-bold text-slate-700 transition hover:border-[#FF6B2B] hover:bg-orange-50/70 hover:text-[#FF6B2B] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {extra.shortLabel}
                          <span className="block text-[10px] text-[#FF6B2B] tabular-nums">
                            {available <= 0 ? 'Out' : `₹${extra.price}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Payment Options: ONLY UPI (GPay / PhonePe / Paytm QR) & Card */}
              <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMode('UPI')}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-xs font-bold transition ${
                      paymentMode === 'UPI'
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-extrabold">
                      <QrCode
                        className={`h-3.5 w-3.5 ${
                          paymentMode === 'UPI' ? 'text-[#FF6B2B]' : 'text-slate-500'
                        }`}
                      />
                      UPI QR Pay
                    </span>
                    <UpiAppCircleBadges size="sm" showLabels={false} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMode('CARD')}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition ${
                      paymentMode === 'CARD'
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <CreditCard className="h-4 w-4" />
                    <span>Card Tap</span>
                  </button>
                </div>

                <div className="flex items-baseline justify-between text-xs text-slate-500">
                  <span>Total (incl. ₹{gstTotal.toFixed(0)} GST)</span>
                  <span className="text-2xl font-black text-slate-900 tabular-nums">
                    ₹{grandTotal.toFixed(0)}
                  </span>
                </div>

                <button
                  disabled={cart.length === 0}
                  onClick={handlePayAndPlaceOrder}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF6B2B] py-3.5 text-sm font-extrabold text-white shadow-md shadow-orange-500/20 transition hover:bg-[#E5581C] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
                >
                  {cart.length > 0
                    ? paymentMode === 'UPI'
                      ? `Show QR to Pay · ₹${grandTotal.toFixed(0)}`
                      : `Pay by Card · ₹${grandTotal.toFixed(0)}`
                    : 'Select Dishes to Order'}
                </button>
              </div>
            </>
          ) : (
            <div className="mt-4 flex flex-1 flex-col overflow-hidden">
              {!verifiedCustomer ? (
                <div className="flex h-full flex-col items-center justify-center px-3 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#FF6B2B]">
                    <History className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-bold text-slate-800">View Your Order History</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Sign in with your Name &amp; Mobile OTP to view past orders and 1-tap reorder.
                  </p>
                  <button
                    type="button"
                    onClick={() => openOtpModal(false)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B2B] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#E5581C]"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Sign In with OTP
                  </button>
                </div>
              ) : (
                <>
                  {customerHistory.length > 0 && (
                    <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                        <History className="h-3.5 w-3.5 text-[#FF6B2B]" />
                        {verifiedCustomer.name}&apos;s Orders
                      </span>
                      <span className="font-extrabold text-slate-900 tabular-nums">
                        Total ₹
                        {customerHistory
                          .filter((o) => o.status !== 'VOIDED')
                          .reduce((s, o) => s + o.grandTotal, 0)
                          .toFixed(0)}
                      </span>
                    </div>
                  )}

                  <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                    {customerHistory.length === 0 ? (
                      <div className="flex h-full flex-col items-center justify-center text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                          <History className="h-5 w-5" />
                        </div>
                        <p className="mt-3 text-sm font-bold text-slate-700">No order history yet</p>
                        <p className="mt-1 max-w-56 text-xs text-slate-400">
                          Orders placed by {verifiedCustomer.name} (+91 {verifiedCustomer.phone})
                          will be saved here with live token status &amp; 1-tap reorder.
                        </p>
                      </div>
                    ) : (
                      customerHistory.map((ord) => (
                        <div
                          key={ord.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-black text-slate-900 tabular-nums">
                                #{ord.tokenNo}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                                <Clock className="h-3 w-3" />
                                {ord.createdAt}
                              </span>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                ord.status === 'READY'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : ord.status === 'COLLECTED'
                                    ? 'bg-slate-200 text-slate-700'
                                    : ord.status === 'VOIDED'
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {ord.status === 'COLLECTED'
                                ? 'COMPLETED'
                                : ord.status === 'VOIDED'
                                  ? 'CANCELLED'
                                  : ord.status}
                            </span>
                          </div>

                          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                            <span>
                              {ord.orderType === 'TAKEAWAY' ? 'Takeaway Parcel' : 'Online Delivery'} ·{' '}
                              {ord.paymentMode}
                            </span>
                            <span className="font-extrabold text-slate-900 tabular-nums">
                              ₹{ord.grandTotal.toFixed(0)}
                            </span>
                          </div>

                          <p className="mt-2 border-t border-slate-200/70 pt-2 text-[11px] font-medium text-slate-700">
                            {ord.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                          </p>

                          <div className="mt-2.5 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleReorder(ord)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#FF6B2B] py-1.5 text-[11px] font-bold text-white transition hover:bg-[#E5581C]"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Reorder
                            </button>
                            <button
                              type="button"
                              onClick={() => setHistoryReceiptOrder(ord)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100"
                            >
                              <Receipt className="h-3 w-3" />
                              Receipt
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Dish Customization Modal */}
      {customizingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <DishArtwork
                  item={customizingItem}
                  className="h-16 w-16"
                />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {customizingItem.name}
                  </h3>
                  <p className="text-sm font-black text-[#FF6B2B]">
                    ₹{customizingItem.sellingPrice}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCustomizingItem(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {customizingItem.portionSummary && (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs">
                <span className="font-bold text-emerald-800">Includes by default: </span>
                <span className="font-semibold text-emerald-900">
                  {customizingItem.portionSummary}
                </span>
              </div>
            )}

            {customizingItem.spiceOptions && (
              <div className="mt-4">
                <p className="text-[11px] font-extrabold uppercase text-slate-400">Style</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {customizingItem.spiceOptions.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => setSelectedSpice(opt)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                        selectedSpice === opt
                          ? 'border-[#FF6B2B] bg-orange-50 text-[#FF6B2B]'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {customizingItem.addons && (
              <div className="mt-4">
                <p className="text-[11px] font-extrabold uppercase text-slate-400">
                  Add Extras (1 Pc / Cup)
                </p>
                <div className="mt-2 space-y-2">
                  {customizingItem.addons.map((addon) => {
                    const count = addonCounts[addon.id] ?? 0;
                    return (
                      <div
                        key={addon.id}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold ${
                          count > 0 ? 'border-[#FF6B2B] bg-orange-50/40' : 'border-slate-200'
                        }`}
                      >
                        <div>
                          <span className="text-slate-800">{addon.name}</span>
                          <span className="ml-1.5 text-[#FF6B2B] tabular-nums">
                            +₹{addon.price}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setAddonCounts((prev) => ({
                                ...prev,
                                [addon.id]: Math.max(0, (prev[addon.id] ?? 0) - 1),
                              }))
                            }
                            className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-4 text-center text-xs font-extrabold tabular-nums">
                            {count}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setAddonCounts((prev) => ({
                                ...prev,
                                [addon.id]: (prev[addon.id] ?? 0) + 1,
                              }))
                            }
                            className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#FF6B2B] text-white"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              onClick={() => {
                const chosenAddons = (customizingItem.addons ?? []).filter(
                  (a) => (addonCounts[a.id] ?? 0) > 0
                );
                const extra = chosenAddons.reduce(
                  (s, a) => s + a.price * (addonCounts[a.id] ?? 0),
                  0
                );
                const note = [
                  selectedSpice,
                  ...chosenAddons.map((a) => `+ ${addonCounts[a.id]}× ${a.name}`),
                ]
                  .filter(Boolean)
                  .join(' · ');
                addQuick(customizingItem, note, extra);
                setCustomizingItem(null);
              }}
              className="mt-5 w-full rounded-2xl bg-[#FF6B2B] py-3 text-sm font-extrabold text-white hover:bg-[#E5581C]"
            >
              Add to Order · ₹
              {(customizingItem.sellingPrice ?? 0) +
                (customizingItem.addons ?? []).reduce(
                  (s, a) => s + a.price * (addonCounts[a.id] ?? 0),
                  0
                )}
            </button>
          </div>
        </div>
      )}

      {/* Customer Name & OTP Modal (at Checkout or User Icon / History Sign-In) */}
      {showOtpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {checkoutAfterAuth ? 'Verify Name & Mobile to Pay' : 'Customer Sign In'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {checkoutAfterAuth
                    ? `Confirm your details with OTP for your ₹${grandTotal.toFixed(0)} order`
                    : 'Enter your name & mobile number to access your order history'}
                </p>
              </div>
              <button
                type="button"
                onClick={resetAuthForm}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {otpStep === 'DETAILS' ? (
              <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Customer Name</label>
                  <div className="relative mt-1.5">
                    <User className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={loginName}
                      onChange={(e) => {
                        setLoginName(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="e.g., Karthik S"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-10 text-sm font-semibold text-slate-900 focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">Mobile Number</label>
                  <div className="relative mt-1.5 flex items-center">
                    <Smartphone className="absolute left-3.5 h-4 w-4 text-slate-400" />
                    <span className="absolute left-9 text-xs font-extrabold text-slate-500">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={loginPhone}
                      onChange={(e) => {
                        setLoginPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                        setAuthError('');
                      }}
                      placeholder="10-digit mobile number"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-17 text-sm font-semibold text-slate-900 tabular-nums focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {authError && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF6B2B] py-3 text-sm font-extrabold text-white shadow-md shadow-orange-500/20 transition hover:bg-[#E5581C]"
                >
                  <KeyRound className="h-4 w-4" />
                  Send OTP
                </button>

                {checkoutAfterAuth && (
                  <button
                    type="button"
                    onClick={handleGuestCheckout}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    Skip &amp; Continue as Quick Guest
                  </button>
                )}
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-extrabold text-slate-900">{loginName.trim()}</p>
                    <p className="font-semibold text-slate-500 tabular-nums">+91 {loginPhone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep('DETAILS');
                      setAuthError('');
                    }}
                    className="font-bold text-[#FF6B2B] hover:underline"
                  >
                    Edit
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  <span>
                    SMS OTP sent · Demo OTP:{' '}
                    <strong className="font-black tracking-wider">{generatedOtp}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpInput(generatedOtp);
                      setAuthError('');
                    }}
                    className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                  >
                    Fill OTP
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Enter 4-Digit OTP
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setAuthError('');
                    }}
                    placeholder="••••"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 py-3 text-center text-2xl font-black tracking-[0.55em] text-slate-900 tabular-nums focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
                  />
                </div>

                {authError && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
                    {authError}
                  </p>
                )}

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={async () => {
                      const cleanName = loginName.trim();
                      const cleanPhone = loginPhone.replace(/\D/g, '').slice(-10);
                      setOtpInput('');
                      setAuthError('');
                      try {
                        const res = await sendCustomerOtpApi(cleanName, cleanPhone);
                        setGeneratedOtp(res.demoOtp);
                      } catch {
                        const nextCode = String(Math.floor(1000 + Math.random() * 9000));
                        setGeneratedOtp(nextCode);
                      }
                    }}
                    className="inline-flex items-center gap-1 font-bold text-slate-500 hover:text-slate-900"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Resend OTP
                  </button>
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF6B2B] py-3 text-sm font-extrabold text-white shadow-md shadow-orange-500/20 transition hover:bg-[#E5581C]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {checkoutAfterAuth ? 'Verify & Proceed to Pay' : 'Verify & View History'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* UPI Scan QR to Pay Modal (GPay / PhonePe / Paytm) */}
      {showUpiPayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 text-center shadow-2xl sm:p-6">
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-orange-50 px-2.5 py-1 text-[11px] font-extrabold text-[#FF6B2B]">
                {verifiedCustomer
                  ? `${verifiedCustomer.name} · •••• ${verifiedCustomer.phone.slice(-4)}`
                  : 'Quick Guest Order'}
              </span>
              <button
                onClick={() => setShowUpiPayModal(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3 className="mt-3 text-lg font-extrabold text-slate-900">Scan QR to Pay</h3>
            <p className="mt-1 text-3xl font-black text-slate-900 tabular-nums">
              ₹{grandTotal.toFixed(2)}
            </p>

            {/* Accepted UPI App Circular Badges */}
            <div className="mt-4">
              <UpiAppCircleBadges size="md" showLabels />
            </div>

            <div className="mx-auto my-5 inline-flex border-2 border-slate-200 bg-white p-3">
              <ThermalQrSvg
                payload={`upi://pay?pa=restaurant@okicici&pn=RestaurantFoodDrinks&am=${grandTotal.toFixed(
                  2
                )}&cu=INR`}
                className="h-44 w-44"
              />
            </div>

            <button
              type="button"
              onClick={() => finalizeOrder()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white transition hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              Payment Done · Generate Token
            </button>
          </div>
        </div>
      )}

      {/* Thermal Receipt & Token Confirmation (Auto-resets shared tablet when finishing new order) */}
      {(lastOrderToken || historyReceiptOrder) && (
        <TokenReceiptModal
          order={(lastOrderToken || historyReceiptOrder)!}
          onClose={() => {
            if (lastOrderToken) {
              clearLastOrderToken();
              handleCustomerLogout();
              return;
            }
            setHistoryReceiptOrder(null);
          }}
          primaryButtonLabel={lastOrderToken ? 'Done · Next Customer' : 'Close Receipt'}
        />
      )}
    </div>
  );
};
