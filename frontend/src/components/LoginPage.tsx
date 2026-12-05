import React, { useEffect, useState } from 'react';
import {
  ChefHat,
  Eye,
  EyeOff,
  Heart,
  Lock,
  Mail,
  Package,
  ShieldCheck,
  Tablet,
  UtensilsCrossed,
} from 'lucide-react';
import { ROLE_DEFINITIONS } from '../data/mockData';
import { useErp } from '../context/ErpContext';
import { fetchRolesApi } from '../lib/api';
import { PortalConfig } from '../lib/portals';
import { UserRole } from '../types/erp';
import {
  BUSINESS_INFO,
  LegalPolicyCompactCards,
  navigateToLegalPolicy,
} from './LegalPoliciesSection';

const DEFAULT_ROLE_EMAILS: Record<UserRole, string> = {
  SUPER_ADMIN: 'ragul@restaurant.in',
  STOREKEEPER: 'anand.k@restaurant.in',
  PRODUCTION_SUPERVISOR: 'murugan.v@restaurant.in',
  ACCOUNTS_ADMIN: 'priya.nair@restaurant.in',
  POS_CASHIER: 'divya.s@restaurant.in',
  CUSTOMER_TABLET: 'tablet@restaurant.in',
};

const PORTAL_ICONS: Record<PortalConfig['id'], React.ComponentType<{ className?: string }>> = {
  tablet: Tablet,
  pos: UtensilsCrossed,
  kitchen: ChefHat,
  store: Package,
  manager: ShieldCheck,
};

export const LoginPage: React.FC = () => {
  const { login, portalId, activePortal } = useErp();

  const isHub = portalId === 'hub';
  const availableRoles = ROLE_DEFINITIONS.filter((r) => r.id !== 'ACCOUNTS_ADMIN');

  const [selectedRole, setSelectedRole] = useState<UserRole>(activePortal.defaultRole);
  const [roleEmails, setRoleEmails] = useState<Record<UserRole, string>>(DEFAULT_ROLE_EMAILS);
  const [identifier, setIdentifier] = useState(DEFAULT_ROLE_EMAILS[activePortal.defaultRole]);
  const [password, setPassword] = useState('avn@123');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    setSelectedRole(activePortal.defaultRole);
    setIdentifier(roleEmails[activePortal.defaultRole] ?? DEFAULT_ROLE_EMAILS[activePortal.defaultRole]);
    setAuthError('');
  }, [portalId, activePortal.defaultRole, roleEmails]);

  useEffect(() => {
    fetchRolesApi()
      .then((roles) => {
        const nextEmails = { ...DEFAULT_ROLE_EMAILS };
        for (const r of roles) {
          nextEmails[r.id] = r.email;
        }
        setRoleEmails(nextEmails);
      })
      .catch(() => {
        // fallback to default emails when offline
      });
  }, []);

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    setAuthError('');
    setIdentifier(roleEmails[role] ?? DEFAULT_ROLE_EMAILS[role]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSubmitting(true);
    const effectiveRole = isHub ? selectedRole : activePortal.defaultRole;
    const chosenRoleDef = ROLE_DEFINITIONS.find((r) => r.id === effectiveRole);
    const landingSection = isHub
      ? (chosenRoleDef?.allowedSections[0] ?? 'overview')
      : activePortal.defaultSection;
    const res = await login(effectiveRole, landingSection, {
      email: identifier.trim(),
      password,
    });
    setSubmitting(false);
    if (!res.ok) {
      setAuthError(res.error ?? 'Invalid credentials');
    }
  };

  const ActiveIcon = PORTAL_ICONS[activePortal.id];

  const loginCard = (
    <div className="w-full max-w-sm border border-[#E5E7EB] bg-white p-7 shadow-xs">
      {/* Logo */}
      <div className="flex flex-col items-center border-b border-[#F1F3F5] pb-5 text-center">
        <img
          src="/logo.png"
          alt="Restaurant Food & Drinks"
          className="h-20 w-auto object-contain"
        />
        {!isHub && (
          <>
            <div
              className={`mt-3 inline-flex items-center gap-1.5 border px-3 py-1 text-xs font-extrabold ${activePortal.badgeClass}`}
            >
              <ActiveIcon className="h-3.5 w-3.5" />
              <span>{activePortal.title}</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#6B7280]">{activePortal.subtitle}</p>
          </>
        )}
      </div>

      <h2 className="mt-5 text-center text-lg font-extrabold text-[#111827]">
        {isHub ? 'Sign In' : `${activePortal.shortTitle} Login`}
      </h2>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {isHub && availableRoles.length > 1 && (
          <div>
            <label className="block text-xs font-semibold text-[#374151]">Role</label>
            <select
              value={selectedRole}
              onChange={(e) => handleRoleChange(e.target.value as UserRole)}
              className="mt-1 w-full border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 text-xs font-semibold text-[#111827] focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
            >
              {availableRoles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#374151]">Email</label>
          <div className="relative mt-1">
            <Mail className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full border border-[#E5E7EB] bg-[#F9FAFB] py-2.5 pr-3 pl-9 text-xs font-semibold text-[#111827] focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#374151]">Password</label>
          <div className="relative mt-1">
            <Lock className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full border border-[#E5E7EB] bg-[#F9FAFB] py-2.5 pr-10 pl-9 text-xs font-semibold text-[#111827] focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((s) => !s)}
              className="absolute top-1/2 right-2.5 z-10 -translate-y-1/2 cursor-pointer rounded p-1 text-[#6B7280] transition hover:bg-slate-100 hover:text-[#111827]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {authError && (
          <p className="border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {authError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#FF6B2B] py-2.5 text-xs font-bold text-white transition hover:bg-[#E5581C] disabled:opacity-60"
        >
          {submitting ? 'Signing In...' : 'Sign In'}
        </button>
      </form>
    </div>
  );

  if (portalId === 'tablet') {
    /* Menu & Pricing showcase commented out per outlet request
    const featuredMenu = [
      {
        name: 'Mini Sambar Idli Bowl',
        desc: '10 Steamed Mini Idlis + Hot Sambar + Coconut Chutney',
        price: 75,
        img: '/dishes/idli.jpg',
        tag: 'Individual Foods',
      },
      {
        name: 'Ven Pongal Bowl',
        desc: '300g Ghee & Cashew Ven Pongal + Sambar & Chutney',
        price: 85,
        img: '/dishes/pongal.jpg',
        tag: 'Individual Foods',
      },
      {
        name: 'South Indian Tiffin Combo',
        desc: '6 Mini Idlis + 150g Ven Pongal + Sambar & Chutney',
        price: 135,
        img: '/dishes/thali.jpg',
        tag: 'Combos',
      },
      {
        name: 'Veg Dum Biryani Bowl',
        desc: '450g Seeraga Samba Veg Dum Biryani + Onion Raita + Kurma',
        price: 155,
        img: '/dishes/biryani.jpg',
        tag: 'Individual Foods',
      },
      {
        name: 'Executive Pure Veg Meals Box',
        desc: 'Rice, Sambar, Rasam, 2 Veg Sides, Curd & Sweet in Parcel Box',
        price: 165,
        img: '/dishes/paneer.jpg',
        tag: 'Combos',
      },
      {
        name: 'Kumbakonam Filter Coffee',
        desc: '150 ml Hot Brewed Degree Coffee in Thermal Cup',
        price: 35,
        img: '/dishes/coffee.jpg',
        tag: 'Beverages',
      },
    ];
    */

    return (
      <div className="min-h-screen bg-[#F6F7FB] text-[#111827]">
        {/* Clean Top Navigation Bar */}
        <header className="sticky top-0 z-30 border-b border-[#EED5C4] bg-[#FAE8DC]">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt={BUSINESS_INFO.tradeName}
                className="h-9 w-auto object-contain"
              />
              <div>
                <span className="block text-sm font-black tracking-tight text-[#111827]">
                  AVNFOODCOURT
                </span>
                <span className="block text-[10px] font-bold text-emerald-700">
                  ● 100% Pure Veg · Takeaway
                </span>
              </div>
            </div>

            <nav className="hidden items-center gap-7 text-xs font-bold text-[#4B5563] md:flex">
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="font-extrabold text-[#111827] transition hover:text-[#FF6B2B]"
              >
                Home
              </a>
              <button
                type="button"
                onClick={() => navigateToLegalPolicy('about')}
                className="transition hover:text-[#FF6B2B]"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => navigateToLegalPolicy('contact')}
                className="transition hover:text-[#FF6B2B]"
              >
                Contact
              </button>
            </nav>

            <a
              href="#kiosk-signin"
              className="shrink-0 rounded-full bg-[#FF6B2B] px-5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#E5581C]"
            >
              Tablet Sign In
            </a>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
          {/* Clean Hero Section matching Reference: Pure White Studio Plate + 2 Floating Cards on Left, Kiosk Login on Right */}
          <section className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs sm:p-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-700">
                  ● 100% Pure Veg · Takeaway Kitchen
                </span>
                <h1 className="text-2xl font-black tracking-tight text-[#111827] sm:text-3xl">
                  Fresh Pure Veg Tiffin &amp; Meals
                </h1>
                <p className="text-xs font-medium text-[#6B7280] sm:text-sm">
                  Open daily 7:00 AM – 10:30 PM · Hygienic Central Kitchen · Instant OTP &amp; UPI
                  / Card checkout.
                </p>
              </div>

              {/* Studio White-BG Overhead Plate + Overlapping Mini Cards */}
              <div className="relative mx-auto max-w-[430px] pt-2 pb-14">
                <img
                  src="/pure-veg-plate.jpg"
                  alt="Pure Veg South Indian Tiffin Platter"
                  className="mx-auto aspect-square w-full max-w-[360px] object-contain"
                />

                {/* Floating Card 1 */}
                <div className="absolute bottom-2 left-0 w-[168px] rounded-2xl border border-slate-100 bg-white p-2.5 shadow-xl sm:left-2 sm:w-[182px]">
                  <div className="overflow-hidden rounded-xl bg-slate-50">
                    <img
                      src="/dishes/idli.jpg"
                      alt="Mini Sambar Idli"
                      className="h-24 w-full object-cover"
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-1">
                    <p className="truncate text-xs font-extrabold text-[#111827]">Mini Sambar Idli</p>
                    <Heart className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  </div>
                </div>

                {/* Floating Card 2 */}
                <div className="absolute right-1 -bottom-1 w-[168px] rounded-2xl border border-slate-100 bg-white p-2.5 shadow-xl sm:right-4 sm:w-[182px]">
                  <div className="overflow-hidden rounded-xl bg-slate-50">
                    <img
                      src="/dishes/pongal.jpg"
                      alt="Ghee Ven Pongal"
                      className="h-24 w-full object-cover"
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-1">
                    <p className="truncate text-xs font-extrabold text-[#111827]">Ghee Ven Pongal</p>
                    <Heart className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  </div>
                </div>
              </div>
            </div>

            <div id="kiosk-signin" className="flex flex-col items-center lg:col-span-5 lg:items-end">
              <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-md">
                {loginCard}
              </div>
              <p className="mt-3 max-w-sm text-center text-[11px] font-semibold text-[#6B7280] lg:text-right">
                UPI (GPay, PhonePe, Paytm), Visa, Mastercard &amp; RuPay accepted.
              </p>
            </div>
          </section>

          {/* Policy Cards Section */}
          <div id="about-section">
            {/* Menu Showcase commented out per request */}
            <LegalPolicyCompactCards onOpenPolicy={navigateToLegalPolicy} />
          </div>
        </main>

        <footer className="border-t border-[#E5E7EB] bg-white px-4 py-6 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 text-xs text-[#6B7280] sm:flex-row sm:items-center">
            <div>
              <p className="font-extrabold text-[#111827]">
                © {new Date().getFullYear()} {BUSINESS_INFO.brandName}
              </p>
              <p className="mt-0.5 text-[11px]">
                {BUSINESS_INFO.address} · {BUSINESS_INFO.email} · {BUSINESS_INFO.phone}
              </p>
            </div>
            <div className="flex flex-wrap gap-4 font-bold text-[#374151]">
              <button
                type="button"
                onClick={() => navigateToLegalPolicy('terms')}
                className="hover:text-[#FF6B2B]"
              >
                Terms &amp; Conditions
              </button>
              <button
                type="button"
                onClick={() => navigateToLegalPolicy('privacy')}
                className="hover:text-[#FF6B2B]"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => navigateToLegalPolicy('refund')}
                className="hover:text-[#FF6B2B]"
              >
                Return &amp; Refund Policy
              </button>
              <button
                type="button"
                onClick={() => navigateToLegalPolicy('contact')}
                className="hover:text-[#FF6B2B]"
              >
                Contact Us
              </button>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] p-4">
      {loginCard}
    </div>
  );
};
