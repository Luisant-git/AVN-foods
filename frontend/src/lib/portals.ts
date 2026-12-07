import { NavSection, UserRole } from '../types/erp';

export type PortalId = 'hub' | 'tablet' | 'pos' | 'kitchen' | 'store' | 'manager';

export interface PortalConfig {
  id: Exclude<PortalId, 'hub'>;
  path: string;
  aliases: string[];
  title: string;
  shortTitle: string;
  subtitle: string;
  defaultRole: UserRole;
  allowedRoles: UserRole[];
  defaultSection: NavSection;
  allowedSections: NavSection[];
  badgeClass: string;
}

export const PORTALS: PortalConfig[] = [
  {
    id: 'tablet',
    path: '/tablet',
    aliases: ['/tablet', '/customer-tablet', '/customer-tablets'],
    title: 'Customer Tablets',
    shortTitle: 'Customer Tablet',
    subtitle: 'Self-service customer ordering kiosk & OTP checkout',
    defaultRole: 'CUSTOMER_TABLET',
    allowedRoles: ['CUSTOMER_TABLET', 'SUPER_ADMIN'],
    defaultSection: 'tablet-order',
    allowedSections: ['tablet-order'],
    badgeClass: 'border-orange-200 bg-orange-50 text-[#FF6B2B]',
  },
  {
    id: 'pos',
    path: '/pos',
    aliases: ['/pos', '/counter-pos', '/counter'],
    title: 'Counter POS',
    shortTitle: 'Counter POS',
    subtitle: 'Counter billing, KDS queue, Token TV & order handoff',
    defaultRole: 'POS_CASHIER',
    allowedRoles: ['POS_CASHIER', 'SUPER_ADMIN'],
    defaultSection: 'pos',
    allowedSections: ['pos', 'kds', 'token-display'],
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  {
    id: 'kitchen',
    path: '/kitchen',
    aliases: ['/kitchen', '/central-kitchen', '/production'],
    title: 'Central Kitchen',
    shortTitle: 'Central Kitchen',
    subtitle: 'Batch production, yield tracking & counter dispatch',
    defaultRole: 'PRODUCTION_SUPERVISOR',
    allowedRoles: ['PRODUCTION_SUPERVISOR', 'SUPER_ADMIN'],
    defaultSection: 'production',
    allowedSections: ['production', 'dispatch'],
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  {
    id: 'store',
    path: '/store',
    aliases: ['/store', '/storekeeper', '/masters'],
    title: 'Store & Masters (Storekeeper)',
    shortTitle: 'Storekeeper',
    subtitle: 'Menu Master, Item Master & BOM, GRN, Stock Ledger & Expenses',
    defaultRole: 'STOREKEEPER',
    allowedRoles: ['STOREKEEPER', 'SUPER_ADMIN'],
    defaultSection: 'inventory',
    allowedSections: ['inventory', 'procurement', 'menu-master', 'kitchen-master', 'masters-bom', 'category-master', 'unit-master', 'gst-master', 'supplier-master', 'expenses'],
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-800',
  },
  {
    id: 'manager',
    path: '/manager',
    aliases: ['/manager', '/admin'],
    title: 'Restaurant Manager (Admin)',
    shortTitle: 'Restaurant Manager',
    subtitle: 'Full admin access over all menus, terminals & reports',
    defaultRole: 'SUPER_ADMIN',
    allowedRoles: ['SUPER_ADMIN'],
    defaultSection: 'overview',
    allowedSections: [
      'overview',
      'tablet-order',
      'pos',
      'kds',
      'token-display',
      'production',
      'dispatch',
      'menu-master',
      'kitchen-master',
      'masters-bom',
      'category-master',
      'unit-master',
      'gst-master',
      'supplier-master',
      'procurement',
      'inventory',
      'expenses',
      'reports',
    ],
    badgeClass: 'border-slate-900 bg-[#111827] text-white',
  },
];

const HUB_PORTAL: PortalConfig = {
  id: 'manager',
  path: '/',
  aliases: ['/'],
  title: 'Restaurant Sign In',
  shortTitle: 'ERP Portal',
  subtitle: 'Unified Restaurant POS, Central Kitchen & ERP',
  defaultRole: 'SUPER_ADMIN',
  allowedRoles: [
    'SUPER_ADMIN',
    'STOREKEEPER',
    'PRODUCTION_SUPERVISOR',
    'ACCOUNTS_ADMIN',
    'POS_CASHIER',
    'CUSTOMER_TABLET',
  ],
  defaultSection: 'overview',
  allowedSections: [
    'overview',
    'tablet-order',
    'pos',
    'kds',
    'token-display',
    'production',
    'dispatch',
    'menu-master',
    'kitchen-master',
    'masters-bom',
    'category-master',
    'unit-master',
    'gst-master',
    'supplier-master',
    'procurement',
    'inventory',
    'expenses',
    'reports',
  ],
  badgeClass: 'border-slate-900 bg-[#111827] text-white',
};

const CUSTOMER_ONLY_HOSTS = new Set(['avnfoodcourt.luisant.in', 'www.avnfoodcourt.luisant.in']);

export function isCustomerOnlyHost(): boolean {
  if (typeof window === 'undefined') return false;
  return CUSTOMER_ONLY_HOSTS.has(window.location.hostname.toLowerCase());
}

export const PORTAL_CHANGE_EVENT = 'avn-portal-change';

export function resolvePortalId(pathname: string): PortalId {
  if (isCustomerOnlyHost()) return 'tablet';
  const normalized = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (normalized === '/') return 'hub';
  const match = PORTALS.find((p) => p.aliases.includes(normalized));
  return match ? match.id : 'hub';
}

export function getPortalConfig(portalId: PortalId): PortalConfig {
  if (portalId === 'hub') {
    return HUB_PORTAL;
  }
  return PORTALS.find((p) => p.id === portalId) ?? HUB_PORTAL;
}

export function navigateToPortal(portalId: PortalId) {
  const effectivePortalId: PortalId = isCustomerOnlyHost() ? 'tablet' : portalId;
  const targetPath = isCustomerOnlyHost()
    ? '/'
    : effectivePortalId === 'hub'
      ? '/'
      : getPortalConfig(effectivePortalId).path;
  if (window.location.pathname !== targetPath) {
    window.history.pushState({}, '', targetPath);
  }
  window.dispatchEvent(new CustomEvent(PORTAL_CHANGE_EVENT, { detail: effectivePortalId }));
}

export function getPortalStorageKeys(portalId: PortalId) {
  return {
    auth: `erp_${portalId}_auth`,
    role: `erp_${portalId}_role`,
    section: `erp_${portalId}_section`,
    token: `erp_${portalId}_token`,
  };
}

