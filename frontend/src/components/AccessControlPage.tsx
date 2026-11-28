import React from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { ROLE_DEFINITIONS } from '../data/mockData';
import { useErp } from '../context/ErpContext';

export const AccessControlPage: React.FC = () => {
  const { activeRole, setActiveRole } = useErp();

  return (
    <div className="space-y-6">
      <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
        <h2 className="text-base font-extrabold text-slate-900">User Roles & Access Control</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Module access permissions configured per operational role.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ROLE_DEFINITIONS.map((role) => {
          const isCurrent = activeRole === role.id;
          return (
            <div
              key={role.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition ${
                isCurrent ? 'border-[#FF5A1F] ring-2 ring-[#FF5A1F]/15' : 'border-slate-200/80'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${role.badgeColor}`}>
                    {role.shortLabel}
                  </span>
                  <ShieldCheck className="h-4 w-4 text-slate-400" />
                </div>
                <h3 className="mt-3 text-sm font-extrabold text-slate-900">{role.label}</h3>
                <p className="mt-0.5 text-xs font-semibold text-slate-500">
                  User: {role.personName}
                </p>
                <p className="mt-2 text-xs text-slate-600">{role.description}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {role.allowedSections.map((sec) => (
                    <span
                      key={sec}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600"
                    >
                      {sec}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setActiveRole(role.id)}
                disabled={isCurrent}
                className={`mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
                  isCurrent
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {isCurrent ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Currently Active
                  </>
                ) : (
                  'Switch to Role'
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

