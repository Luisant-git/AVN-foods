import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, Tablet } from 'lucide-react';
import { ROLE_DEFINITIONS } from '../data/mockData';
import { useErp } from '../context/ErpContext';
import { UserRole } from '../types/erp';

export const LoginPage: React.FC = () => {
  const { login } = useErp();

  const [selectedRole, setSelectedRole] = useState<UserRole>('SUPER_ADMIN');
  const [identifier, setIdentifier] = useState('ragul@restaurant.in');
  const [password, setPassword] = useState('••••••••');
  const [showPassword, setShowPassword] = useState(false);

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    const meta = ROLE_DEFINITIONS.find((r) => r.id === role);
    if (meta) {
      const slug = meta.personName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/\.$/, '');
      setIdentifier(`${slug}@restaurant.in`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(selectedRole);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] p-4">
      <div className="w-full max-w-sm border border-[#E5E7EB] bg-white p-7">
        {/* Logo */}
        <div className="flex justify-center border-b border-[#F1F3F5] pb-5">
          <img
            src="/logo.png"
            alt="Restaurant Food & Drinks"
            className="h-28 w-auto object-contain"
          />
        </div>

        <h1 className="mt-5 text-center text-lg font-extrabold text-[#111827]">Sign In</h1>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#374151]">Role</label>
            <select
              value={selectedRole}
              onChange={(e) => handleRoleChange(e.target.value as UserRole)}
              className="mt-1 w-full border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5 text-xs font-semibold text-[#111827] focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
            >
              {ROLE_DEFINITIONS.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.personName} ({role.shortLabel})
                </option>
              ))}
            </select>
          </div>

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
                className="w-full border border-[#E5E7EB] bg-[#F9FAFB] py-2.5 pr-9 pl-9 text-xs font-semibold text-[#111827] focus:border-[#FF6B2B] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111827]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-[#FF6B2B] py-2.5 text-xs font-bold text-white transition hover:bg-[#E5581C]"
          >
            Sign In
          </button>
        </form>

        <div className="mt-4 border-t border-[#F1F3F5] pt-4">
          <button
            type="button"
            onClick={() => login('POS_CASHIER', 'tablet-order')}
            className="flex w-full items-center justify-center gap-2 border border-[#E5E7EB] bg-white py-2.5 text-xs font-bold text-[#111827] transition hover:bg-slate-50"
          >
            <Tablet className="h-3.5 w-3.5 text-[#FF6B2B]" />
            Customer Tablet Mode
          </button>
        </div>
      </div>
    </div>
  );
};
