import React, { useState } from 'react';
import {
  // BarChart3,
  BookOpen,
  ChefHat,
  ChevronDown,
  ClipboardList,
  // CreditCard,
  // Fingerprint,
  // Grid2X2, // Tables module commented out for common order flow
  // IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorPlay,
  Package,
  // PanelLeft,
  // PanelTop,
  Receipt,
  // ShieldCheck,
  ShoppingBag,
  // Store,
  Tablet,
  Truck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ROLE_DEFINITIONS } from '../data/mockData';
import { useErp } from '../context/ErpContext';
import { NavSection } from '../types/erp';

interface NavGroup {
  group: string;
  items: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[];
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    logout,
    activeRole,
    roleDef,
    setActiveRole,
    activeSection,
    setActiveSection,
    orders,
    items,
    batches,
    apiError,
    clearApiError,
  } = useErp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [navLayout /* , setNavLayout */] = useState<'SIDEBAR' | 'TOPBAR'>('SIDEBAR');

  const preparingCount = orders.filter((o) => o.status === 'PREPARING').length;
  const lowStockCount = items.filter((i) => i.storeStock <= i.reorderLevel).length;
  const varianceAlerts = batches.filter((b) => b.varianceFlag !== 'OK').length;

  const navGroups: NavGroup[] = [
    {
      group: 'Overview',
      items: [{ id: 'overview', label: 'Command Center', icon: LayoutDashboard }],
    },
    {
      group: 'Front of House',
      items: [
        { id: 'tablet-order', label: 'Customer Tablets', icon: Tablet },
        { id: 'pos', label: 'Counter POS', icon: UtensilsCrossed },
        // { id: 'tables', label: 'Tables & Dining', icon: Grid2X2 }, // Commented out — common self-service order flow
        {
          id: 'kds',
          label: 'KDS & Token Queue',
          icon: ClipboardList,
          badge: preparingCount > 0 ? String(preparingCount) : undefined,
        },
        { id: 'token-display', label: 'Customer Token TV', icon: MonitorPlay },
      ],
    },
    {
      group: 'Central Kitchen',
      items: [
        {
          id: 'production',
          label: 'Production & Yield',
          icon: ChefHat,
          badge: varianceAlerts > 0 ? String(varianceAlerts) : undefined,
        },
        { id: 'dispatch', label: 'Counter Dispatch', icon: Truck },
      ],
    },
    {
      group: 'Store & Masters',
      items: [
        { id: 'menu-master', label: 'Menu Master', icon: BookOpen },
        { id: 'masters-bom', label: 'Item Master & BOM', icon: ShoppingBag },
        { id: 'procurement', label: 'Procurement & GRN', icon: Receipt },
        {
          id: 'inventory',
          label: 'Central Stock Ledger',
          icon: Package,
          badge: lowStockCount > 0 ? String(lowStockCount) : undefined,
        },
      ],
    },
    // {
    //   group: 'People & Expenses',
    //   items: [
    //     { id: 'employees', label: 'Staff & Biometrics', icon: Fingerprint },
    //     { id: 'expenses', label: 'Expenses & Petty Cash', icon: CreditCard },
    //   ],
    // },
    // {
    //   group: 'Finance & Governance',
    //   items: [
    //     { id: 'finance', label: 'Net Profit & Day-End', icon: IndianRupee },
    //     { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    //     { id: 'access', label: 'Roles & Permissions', icon: ShieldCheck },
    //   ],
    // },
  ];

  // Fullscreen tablet self-ordering mode for customers
  if (activeSection === 'tablet-order') {
    return <>{children}</>;
  }

  // Fullscreen kiosk mode for Customer Token Display (Clean Light Theme)
  if (activeSection === 'token-display') {
    return (
      <div className="min-h-screen bg-[#0F172A] text-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EAED] bg-white px-4 py-2 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Restaurant Food & Drinks"
              className="h-9 w-auto object-contain sm:h-11"
            />
            <div className="border-l border-[#E5E7EB] pl-3">
              <p className="text-xs font-extrabold tracking-tight text-[#111827] sm:text-sm">
                Self-Service Order Pickup
              </p>
              <p className="text-[11px] text-[#6B7280]">Live Order Token Status Board</p>
            </div>
          </div>
          <button
            onClick={() => setActiveSection('kds')}
            className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-bold text-[#111827] transition hover:bg-slate-50"
          >
            Exit Display Mode
          </button>
        </div>
        {children}
      </div>
    );
  }

  const renderVerticalNavGroups = () => (
    <nav className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-2">
      {navGroups.map((group) => {
        const visibleItems = group.items.filter((item) =>
          roleDef.allowedSections.includes(item.id)
        );
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.group}>
            <p className="mb-0.5 px-2.5 text-[11px] font-medium text-[#9CA3AF]">{group.group}</p>
            <div className="space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-none px-2.5 py-1.5 text-left text-[13px] transition-colors ${
                      active
                        ? 'border border-[#E5E7EB] bg-[#F5F6F8] font-semibold text-[#111827]'
                        : 'border border-transparent font-medium text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 ${active ? 'text-[#111827]' : 'text-[#6B7280]'}`}
                      />
                      {item.label}
                    </span>
                    {item.badge && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                          active ? 'bg-[#111827] text-white' : 'bg-[#1E293B] text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );

  const renderHeaderActions = () => (
    <div className="flex items-center gap-2">
      {/* Switch between Side Bar (Default) & Top Bar — commented out
      <button
        type="button"
        onClick={() => setNavLayout((mode) => (mode === 'SIDEBAR' ? 'TOPBAR' : 'SIDEBAR'))}
        title={navLayout === 'SIDEBAR' ? 'Switch to Top Bar' : 'Switch to Side Bar'}
        className="hidden items-center gap-1.5 border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111827] transition hover:bg-slate-50 lg:inline-flex"
      >
        {navLayout === 'SIDEBAR' ? (
          <>
            <PanelTop className="h-3.5 w-3.5 text-[#6B7280]" />
            <span>Top Bar</span>
          </>
        ) : (
          <>
            <PanelLeft className="h-3.5 w-3.5 text-[#6B7280]" />
            <span>Side Bar</span>
          </>
        )}
      </button>
      */}

      {roleDef.allowedSections.includes('tablet-order') && (
        <button
          onClick={() => setActiveSection('tablet-order')}
          className="hidden items-center gap-1.5 border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] transition hover:bg-slate-50 sm:inline-flex"
        >
          <Tablet className="h-3.5 w-3.5 text-[#FF6B2B]" />
          Customer Tablet
        </button>
      )}

      {roleDef.allowedSections.includes('pos') && activeSection !== 'pos' && (
        <button
          onClick={() => setActiveSection('pos')}
          className="hidden items-center gap-1.5 bg-[#FF6B2B] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#E5581C] sm:inline-flex"
        >
          <UtensilsCrossed className="h-3.5 w-3.5" />
          Open POS
        </button>
      )}

      {/* Role Switcher */}
      <div className="relative">
        <button
          onClick={() => setRoleDropdownOpen((o) => !o)}
          className="flex items-center gap-2 border border-[#E5E7EB] bg-white px-2.5 py-1 text-left transition hover:bg-slate-50"
        >
          <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
            {roleDef.personName
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)}
            <span className="absolute right-0 bottom-0 h-2 w-2 rounded-full border border-white bg-emerald-500" />
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-xs font-semibold text-slate-800">{roleDef.personName}</p>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        </button>

        {roleDropdownOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setRoleDropdownOpen(false)} />
            <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Switch User Role
              </p>
              <div className="space-y-1">
                {ROLE_DEFINITIONS.map((role) => {
                  const selected = role.id === activeRole;
                  return (
                    <button
                      key={role.id}
                      onClick={() => {
                        setActiveRole(role.id);
                        setRoleDropdownOpen(false);
                      }}
                      className={`flex w-full items-start justify-between rounded-xl px-3 py-2 text-left transition ${
                        selected
                          ? 'bg-orange-50 text-orange-900'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold">{role.label}</p>
                        <p className="text-[11px] text-slate-500">{role.personName}</p>
                      </div>
                      {selected && (
                        <span className="rounded-md bg-[#FF5A1F] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {navLayout === 'TOPBAR' && (
        <button
          onClick={logout}
          title="Logout"
          className="hidden items-center gap-1.5 border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4B5563] transition hover:bg-slate-50 hover:text-[#111827] sm:inline-flex"
        >
          <LogOut className="h-3.5 w-3.5 text-[#6B7280]" />
          <span>Logout</span>
        </button>
      )}
    </div>
  );

  const currentSectionLabel =
    navGroups.flatMap((g) => g.items).find((i) => i.id === activeSection)?.label ?? 'Dashboard';

  return (
    <div className={`flex min-h-screen bg-[#F8F9FB] ${navLayout === 'TOPBAR' ? 'flex-col' : ''}`}>
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar (Pinned full viewport height on Desktop so Logout always stays visible without scrolling) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-60 shrink-0 flex-col border-r border-[#E8EAED] bg-white transition-transform duration-200 ${
          navLayout === 'SIDEBAR' ? 'lg:sticky lg:top-0 lg:translate-x-0' : 'lg:hidden'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Brand Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#F1F3F5] px-4 py-1.5">
          <div className="flex flex-1 items-center justify-center">
            <img
              src="/logo.png"
              alt="Restaurant Food & Drinks"
              className="h-20 w-40 object-contain"
            />
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean Profile Row */}
        <div className="shrink-0 px-4 pt-3 pb-1.5">
          <div className="flex items-center gap-3">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF6B2B] text-xs font-extrabold text-white">
              {roleDef.personName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)}
              <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-[#111827]">{roleDef.personName}</p>
              <p className="truncate text-[11px] font-medium text-[#6B7280]">{roleDef.label}</p>
            </div>
          </div>
        </div>

        {renderVerticalNavGroups()}

        {/* Always-Visible Bottom Sign Out */}
        <div className="shrink-0 border-t border-[#E5E7EB] bg-white px-4 py-3">
          <button
            onClick={logout}
            className="flex w-full items-center gap-2.5 border-2 border-[#111827] bg-white px-3 py-2 text-sm font-black text-[#111827] transition hover:bg-[#111827] hover:text-white"
          >
            <LogOut className="h-4 w-4 stroke-[2.5]" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#E8EAED] bg-white">
          <div className="flex h-14 items-center justify-between px-4 lg:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              {navLayout === 'TOPBAR' ? (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveSection('overview')}
                    className="flex items-center text-left"
                  >
                    <img
                      src="/logo.png"
                      alt="Restaurant Food & Drinks"
                      className="h-10 w-auto object-contain"
                    />
                  </button>
                  {/* <div className="hidden items-center gap-2 border-l border-[#E5E7EB] pl-3 sm:flex">
                    <div className="flex h-6 w-6 items-center justify-center border border-emerald-200 bg-emerald-50 text-emerald-700">
                      <Store className="h-3 w-3" />
                    </div>
                    <div className="leading-tight">
                      <p className="text-xs font-bold text-slate-800">Chennai Central Hub</p>
                      <p className="flex items-center gap-1 text-[10px] font-medium text-emerald-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Shift Open · Counter #1
                      </p>
                    </div>
                  </div> */}
                </div>
              ) : (
                <span className="text-sm font-bold text-[#111827]">{currentSectionLabel}</span>
              )}
            </div>

            {renderHeaderActions()}
          </div>

          {/* Horizontal Grouped Top Navigation Strip (Desktop when TOPBAR mode is active) */}
          {navLayout === 'TOPBAR' && (
            <nav className="hidden items-end gap-3 overflow-x-auto border-t border-[#F1F3F5] bg-[#FAFAFB] px-4 py-2 lg:flex lg:px-6">
              {navGroups.map((group) => {
                const visibleItems = group.items.filter((item) =>
                  roleDef.allowedSections.includes(item.id)
                );
                if (visibleItems.length === 0) return null;

                return (
                  <div
                    key={group.group}
                    className="flex shrink-0 flex-col gap-1 border-r border-[#E5E7EB] pr-3 last:border-r-0 last:pr-0"
                  >
                    <span className="px-1 text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                      {group.group}
                    </span>
                    <div className="flex items-center gap-1">
                      {visibleItems.map((item) => {
                        const Icon = item.icon;
                        const active = activeSection === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => setActiveSection(item.id)}
                            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 text-xs transition ${
                              active
                                ? 'border border-[#111827] bg-[#111827] font-bold text-white'
                                : 'border border-transparent bg-white font-medium text-[#4B5563] hover:border-[#E5E7EB] hover:text-[#111827]'
                            }`}
                          >
                            <Icon
                              className={`h-3.5 w-3.5 ${
                                active ? 'text-[#FF6B2B]' : 'text-[#6B7280]'
                              }`}
                            />
                            <span>{item.label}</span>
                            {item.badge && (
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                                  active ? 'bg-[#FF6B2B] text-white' : 'bg-[#1E293B] text-white'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </nav>
          )}
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-3 sm:p-5 lg:p-7">
          {apiError && (
            <div className="mb-4 flex items-center justify-between gap-3 border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800">
              <span>{apiError}</span>
              <button
                type="button"
                onClick={clearApiError}
                className="border border-rose-300 bg-white px-2 py-0.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
              >
                Dismiss
              </button>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};

