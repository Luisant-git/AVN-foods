import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChefHat,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { isCustomerOnlyHost } from '../lib/portals';

export type PolicyKey = 'about' | 'terms' | 'privacy' | 'refund' | 'contact';

export const LEGAL_POLICY_EVENT = 'avn-legal-policy-change';

export const BUSINESS_INFO = {
  brandName: 'AVNFOODCOURT — Pure Veg Takeaway Kitchen',
  tradeName: 'Restaurant Food & Drinks',
  email: 'support@restaurant.in',
  phone: '+91 98401 12233',
  address: 'Chennai Central Hub, Anna Salai, Chennai, Tamil Nadu - 600002',
  gstin: '33AABCR1234F1Z5',
  hours: 'Mon - Sun: 7:00 AM - 10:30 PM IST',
  updatedDate: 'December 2026',
};

export const POLICY_META: Array<{
  key: PolicyKey;
  path: string;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'about',
    path: '/about',
    label: 'About Us',
    shortDesc: '100% Pure Veg Centralized Kitchen crafting fresh South Indian takeaway meals.',
    icon: ChefHat,
  },
  {
    key: 'terms',
    path: '/terms',
    label: 'Terms & Conditions',
    shortDesc: 'Takeaway order acceptance, 100% Pure Veg standards & GST billing rules.',
    icon: FileText,
  },
  {
    key: 'privacy',
    path: '/privacy',
    label: 'Privacy Policy',
    shortDesc: 'OTP mobile verification privacy & PCI-DSS encrypted payment handling.',
    icon: ShieldCheck,
  },
  {
    key: 'refund',
    path: '/refund-policy',
    label: 'Return & Refund Policy',
    shortDesc: 'Pre-packing cancellations, wrong/missing item claims & 5-7 day refunds.',
    icon: RefreshCw,
  },
  {
    key: 'contact',
    path: '/contact',
    label: 'Contact Us',
    shortDesc: 'Registered outlet address, helpline +91 98401 12233 & support email.',
    icon: Mail,
  },
];

export function resolveLegalPolicyFromPath(pathname: string): PolicyKey | null {
  const norm = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (norm === '/about' || norm === '/about-us' || norm === '/tablet/about') {
    return 'about';
  }
  if (norm === '/terms' || norm === '/terms-and-conditions' || norm === '/tablet/terms') {
    return 'terms';
  }
  if (norm === '/privacy' || norm === '/privacy-policy' || norm === '/tablet/privacy') {
    return 'privacy';
  }
  if (
    norm === '/refund-policy' ||
    norm === '/return-policy' ||
    norm === '/tablet/refund-policy' ||
    norm === '/tablet/return-policy'
  ) {
    return 'refund';
  }
  if (norm === '/contact' || norm === '/contact-us' || norm === '/tablet/contact') {
    return 'contact';
  }
  return null;
}

export function navigateToLegalPolicy(key: PolicyKey | null) {
  const fallbackHome = isCustomerOnlyHost() ? '/' : '/tablet';
  const targetPath = key ? (POLICY_META.find((p) => p.key === key)?.path ?? '/terms') : fallbackHome;
  if (window.location.pathname !== targetPath) {
    window.history.pushState({}, '', targetPath);
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
  window.dispatchEvent(new CustomEvent(LEGAL_POLICY_EVENT, { detail: key }));
}

export const LegalPolicyCompactCards: React.FC<{
  onOpenPolicy: (key: PolicyKey) => void;
}> = ({ onOpenPolicy }) => {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6B7280]">
          Customer Policies &amp; Support
        </h2>
        <span className="text-[11px] font-semibold text-[#9CA3AF]">
          Select a page to read full policy details
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {POLICY_META.filter((p) => p.key !== 'about').map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onOpenPolicy(item.key)}
              className="group flex flex-col justify-between border border-[#E5E7EB] bg-white p-4 text-left transition hover:border-[#FF6B2B] hover:shadow-xs"
            >
              <div>
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-[#FF6B2B]">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="mt-3 text-xs font-extrabold text-[#111827] group-hover:text-[#FF6B2B]">
                  {item.label}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[#6B7280]">{item.shortDesc}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#FF6B2B]">
                Read Page <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const LegalPolicyStandalonePage: React.FC<{
  policyKey: PolicyKey;
  onSelectPolicy: (key: PolicyKey) => void;
  onBackHome: () => void;
}> = ({ policyKey, onSelectPolicy, onBackHome }) => {
  const activeMeta = POLICY_META.find((p) => p.key === policyKey) ?? POLICY_META[0];
  const ActiveIcon = activeMeta.icon;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FB] text-[#111827]">
      <header className="sticky top-0 z-30 border-b border-[#EED5C4] bg-[#FAE8DC]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2 text-xs font-extrabold text-[#111827] transition hover:border-[#FF6B2B] hover:text-[#FF6B2B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Customer Tablet
          </button>

          <div className="hidden items-center gap-2.5 sm:flex">
            <img src="/logo.png" alt={BUSINESS_INFO.tradeName} className="h-8 w-auto object-contain" />
            <span className="text-xs font-extrabold text-[#111827]">{BUSINESS_INFO.brandName}</span>
          </div>

          <button
            type="button"
            onClick={onBackHome}
            className="bg-[#FF6B2B] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#E5581C]"
          >
            Tablet Sign In
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        {/* Route Switcher Tabs */}
        <div className="flex flex-wrap gap-2">
          {POLICY_META.map((tab) => {
            const Icon = tab.icon;
            const active = policyKey === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelectPolicy(tab.key)}
                className={`inline-flex items-center gap-1.5 border px-3.5 py-2 text-xs font-extrabold transition ${
                  active
                    ? 'border-[#111827] bg-[#111827] text-white'
                    : 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#FF6B2B] hover:text-[#FF6B2B]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Dedicated Standalone Policy Content Card */}
        <article className="border border-[#E5E7EB] bg-white p-6 shadow-2xs sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-[#FF6B2B]">
                <ActiveIcon className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-black text-[#111827]">{activeMeta.label}</h1>
                <p className="mt-0.5 text-xs text-[#6B7280]">{BUSINESS_INFO.brandName}</p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-[#4B5563]">
              Updated {BUSINESS_INFO.updatedDate}
            </span>
          </div>

          <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#374151]">
            {policyKey === 'about' && (
              <>
                <p>
                  <strong>{BUSINESS_INFO.brandName}</strong> is a dedicated{' '}
                  <strong>100% Pure Vegetarian Centralized Kitchen &amp; Takeaway Outlet</strong>{' '}
                  serving freshly prepared South Indian tiffin, meals, bowls, and traditional degree
                  filter coffee.
                </p>
                <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                  <div className="border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                      Centralized Kitchen Quality
                    </h3>
                    <p className="mt-1.5 text-xs text-[#4B5563]">
                      Every batch of idlis, ghee ven pongal, veg dum biryani, sambar, and fresh
                      coconut chutney is cooked under standardized recipes in our Central Kitchen
                      and dispatched hot to our takeaway counter.
                    </p>
                  </div>
                  <div className="border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                      Fast Self-Service Takeaway
                    </h3>
                    <p className="mt-1.5 text-xs text-[#4B5563]">
                      Customers order directly on our in-store tablets with quick OTP verification,
                      pay securely via UPI or Cards, and collect packed parcels from the counter
                      using their live Token Number.
                    </p>
                  </div>
                </div>
                <ul className="list-disc space-y-2 pl-5 pt-2">
                  <li>
                    <strong>100% Pure Veg Kitchen:</strong> Strictly vegetarian ingredients, dedicated
                    vessels, and hygienic food-grade takeaway packaging.
                  </li>
                  <li>
                    <strong>Operating Hours:</strong> {BUSINESS_INFO.hours}
                  </li>
                  <li>
                    <strong>Location &amp; Support:</strong> {BUSINESS_INFO.address} ·{' '}
                    {BUSINESS_INFO.phone} ·{' '}
                    <a
                      href={`mailto:${BUSINESS_INFO.email}`}
                      className="font-bold text-[#FF6B2B] underline"
                    >
                      {BUSINESS_INFO.email}
                    </a>
                  </li>
                </ul>
              </>
            )}

            {policyKey === 'terms' && (
              <>
                <p>
                  Welcome to <strong>{BUSINESS_INFO.brandName}</strong> ({BUSINESS_INFO.tradeName}).
                  By placing a self-service takeaway order or accessing our Customer Ordering Tablet
                  portal, you agree to these Terms &amp; Conditions.
                </p>
                <ul className="list-disc space-y-2.5 pl-5">
                  <li>
                    <strong>100% Pure Vegetarian Takeaway Service:</strong> All food items, combos,
                    and beverages listed on the kiosk are strictly Pure Vegetarian, cooked in our
                    Centralized Kitchen, and packed exclusively for Takeaway Parcel collection at
                    the Outlet.
                  </li>
                  <li>
                    <strong>Pricing &amp; GST:</strong> All dish prices displayed are in Indian
                    Rupees (INR / ₹). Applicable GST (5% Restaurant Food Service GST or slab rate
                    shown at checkout) is itemized clearly on your bill and digital token receipt.
                  </li>
                  <li>
                    <strong>Order Acceptance &amp; Stock Availability:</strong> Orders are confirmed
                    upon successful payment authorization via UPI or Card. Menu availability
                    reflects live Central Kitchen stock; unavailable dishes are marked Out of Stock.
                  </li>
                  <li>
                    <strong>Counter Token Pickup:</strong> Collect packed parcels at our Outlet
                    Counter using your generated Token Number (e.g., T-101) once marked Ready on
                    the Token Display.
                  </li>
                  <li>
                    <strong>Allergen &amp; Presentation Notice:</strong> Menu photos represent
                    serving style. Please inform counter staff of dairy, ghee, or nut allergies
                    before placing your order.
                  </li>
                </ul>
              </>
            )}

            {policyKey === 'privacy' && (
              <>
                <p>
                  <strong>{BUSINESS_INFO.brandName}</strong> values your privacy and handles customer
                  data responsibly in line with applicable Indian data protection guidelines.
                </p>
                <ul className="list-disc space-y-2.5 pl-5">
                  <li>
                    <strong>Information Collected:</strong> When placing a self-service takeaway
                    order, we collect only your Name and 10-digit Mobile Number (verified via OTP)
                    to generate your token, show order status, and provide past order receipts.
                  </li>
                  <li>
                    <strong>Zero Storage of Payment Secrets:</strong> We never store your UPI PIN,
                    card number, CVV, or banking passwords. Digital payments are processed securely
                    over encrypted HTTPS/TLS via RBI-compliant payment infrastructure (Razorpay /
                    UPI networks).
                  </li>
                  <li>
                    <strong>Purpose of Use:</strong> Customer information is used strictly for order
                    preparation, token notification, GST invoicing, and resolving billing or refund
                    inquiries.
                  </li>
                  <li>
                    <strong>Data Confidentiality:</strong> We do not sell, rent, or distribute
                    customer phone numbers or purchase records to external third-party marketers.
                  </li>
                  <li>
                    <strong>Correction &amp; Removal Requests:</strong> You may request data
                    correction or deletion anytime by emailing{' '}
                    <a
                      href={`mailto:${BUSINESS_INFO.email}`}
                      className="font-bold text-[#FF6B2B] underline"
                    >
                      {BUSINESS_INFO.email}
                    </a>
                    .
                  </li>
                </ul>
              </>
            )}

            {policyKey === 'refund' && (
              <>
                <p>
                  Since dishes prepared by <strong>{BUSINESS_INFO.brandName}</strong> are freshly
                  cooked perishable food and beverages packed for takeaway, opened food parcels
                  cannot be returned after handover, except in the cases covered below:
                </p>
                <ul className="list-disc space-y-2.5 pl-5">
                  <li>
                    <strong>Order Cancellation:</strong> Orders may be cancelled at the Counter POS
                    only before kitchen packing begins. Once packed or collected, cancellation is not
                    available.
                  </li>
                  <li>
                    <strong>Eligible 100% Refund / Replacement Cases:</strong> You are eligible for a
                    full refund or fresh replacement if: (a) a paid dish goes out of stock before
                    handover, (b) an incorrect or missing item is packed (reported at the Counter
                    within 30 minutes of pickup with the receipt), or (c) your UPI/Card account was
                    debited twice or debited for a failed order.
                  </li>
                  <li>
                    <strong>Refund Settlement Timeline:</strong> Approved digital payment refunds
                    (UPI, Debit Card, Credit Card, NetBanking via Razorpay) are initiated promptly
                    and credited back to your original payment method within{' '}
                    <strong>5–7 business days</strong> based on your bank&apos;s processing cycle.
                  </li>
                </ul>
              </>
            )}

            {policyKey === 'contact' && (
              <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                <div className="flex items-start gap-3 border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B2B]" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B7280]">
                      Registered Outlet Address
                    </p>
                    <p className="mt-1 font-bold text-[#111827]">{BUSINESS_INFO.address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B2B]" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B7280]">
                      Customer Support &amp; Grievances
                    </p>
                    <p className="mt-1 font-bold text-[#111827]">{BUSINESS_INFO.phone}</p>
                    <a
                      href={`mailto:${BUSINESS_INFO.email}`}
                      className="text-xs font-bold text-[#FF6B2B] underline"
                    >
                      {BUSINESS_INFO.email}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3 border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B2B]" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B7280]">
                      Takeaway Operating Hours
                    </p>
                    <p className="mt-1 font-bold text-[#111827]">{BUSINESS_INFO.hours}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#6B7280]">
                      Merchant &amp; Tax Registration
                    </p>
                    <p className="mt-1 font-bold text-[#111827]">{BUSINESS_INFO.brandName}</p>
                    <p className="text-xs font-semibold text-[#4B5563]">
                      GSTIN: {BUSINESS_INFO.gstin}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </article>
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col justify-between gap-3 text-xs text-[#6B7280] sm:flex-row sm:items-center">
          <p className="font-bold text-[#111827]">
            © {new Date().getFullYear()} {BUSINESS_INFO.brandName} · GSTIN {BUSINESS_INFO.gstin}
          </p>
          <div className="flex flex-wrap gap-4 font-bold text-[#374151]">
            {POLICY_META.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => onSelectPolicy(p.key)}
                className={policyKey === p.key ? 'text-[#FF6B2B]' : 'hover:text-[#FF6B2B]'}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
