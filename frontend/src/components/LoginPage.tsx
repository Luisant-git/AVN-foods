import React, { useEffect, useState } from 'react';
import {
  ChefHat,
  Eye,
  EyeOff,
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
  const availableRoles = isHub
    ? ROLE_DEFINITIONS.filter((r) => r.id !== 'ACCOUNTS_ADMIN')
    : ROLE_DEFINITIONS.filter((r) => activePortal.allowedRoles.includes(r.id));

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
    const chosenRoleDef = ROLE_DEFINITIONS.find((r) => r.id === selectedRole);
    const landingSection = isHub
      ? (chosenRoleDef?.allowedSections[0] ?? 'overview')
      : activePortal.defaultSection;
    const res = await login(selectedRole, landingSection, {
      email: identifier.trim(),
      password,
    });
    setSubmitting(false);
    if (!res.ok) {
      setAuthError(res.error ?? 'Invalid credentials');
    }
  };

  const ActiveIcon = PORTAL_ICONS[activePortal.id];

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] p-4">
      <div className="w-full max-w-sm border border-[#E5E7EB] bg-white p-7">
        {/* Logo */}
        <div className="flex flex-col items-center border-b border-[#F1F3F5] pb-5 text-center">
          <img
            src="/logo.png"
            alt="Restaurant Food & Drinks"
            className="h-24 w-auto object-contain"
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

        <h1 className="mt-5 text-center text-lg font-extrabold text-[#111827]">
          {isHub ? 'Sign In' : `${activePortal.shortTitle} Login`}
        </h1>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {availableRoles.length > 1 && (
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

        {/* {(isHub || portalId === 'tablet') && (
          <div className="mt-4 border-t border-[#F1F3F5] pt-4">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void login('CUSTOMER_TABLET', 'tablet-order')}
              className="flex w-full items-center justify-center gap-2 border border-[#E5E7EB] bg-white py-2.5 text-xs font-bold text-[#111827] transition hover:bg-slate-50"
            >
              <Tablet className="h-3.5 w-3.5 text-[#FF6B2B]" />
              Customer Tablet Mode
            </button>
          </div>
        )} */}
      </div>
    </div>
  );
};
