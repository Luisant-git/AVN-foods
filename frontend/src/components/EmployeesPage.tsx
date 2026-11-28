import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Fingerprint,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';

export const EmployeesPage: React.FC = () => {
  const { employees, biometricLogs, leaves, syncBiometricDevices, updateLeaveStatus } = useErp();

  const [tab, setTab] = useState<'DIRECTORY' | 'BIOMETRIC' | 'LEAVES'>('DIRECTORY');
  const [deptFilter, setDeptFilter] = useState('All');
  const [syncing, setSyncing] = useState(false);

  const departments = ['All', 'Kitchen', 'Production', 'Service/Counter', 'Store', 'Admin'];
  const filteredEmployees = employees.filter(
    (e) => deptFilter === 'All' || e.department === deptFilter
  );

  const handleSync = () => {
    setSyncing(true);
    setTimeout(() => {
      syncBiometricDevices();
      setSyncing(false);
    }, 450);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Staff Directory, Biometric Attendance & Leaves
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Employee KYC profiles, automated biometric terminal punch sync, and leave/permission approvals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            {(
              [
                { id: 'DIRECTORY', label: 'Directory' },
                { id: 'BIOMETRIC', label: 'Biometric Sync' },
                {
                  id: 'LEAVES',
                  label: `Leaves (${leaves.filter((l) => l.status === 'PENDING').length})`,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  tab === t.id ? 'bg-white text-slate-900' : 'text-slate-500'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleSync}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Terminals'}
          </button>
        </div>
      </div>

      {tab === 'DIRECTORY' && (
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <div className="mb-4 flex flex-wrap gap-2">
            {departments.map((d) => (
              <button
                key={d}
                onClick={() => setDeptFilter(d)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  deptFilter === d
                    ? 'bg-[#FF5A1F] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredEmployees.map((emp) => (
              <div
                key={emp.id}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xs font-extrabold text-slate-800">
                      {emp.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)}
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{emp.name}</h3>
                      <p className="text-xs text-slate-500">
                        {emp.designation} · {emp.empCode}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      emp.todayStatus === 'PRESENT'
                        ? 'bg-emerald-50 text-emerald-700'
                        : emp.todayStatus === 'LATE'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {emp.todayStatus.replace('_', ' ')}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 rounded-xl bg-white p-3 text-[11px] text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Department</span>
                    <span className="font-bold text-slate-800">{emp.department}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Shift & Punch-In</span>
                    <span className="font-semibold text-slate-700 tabular-nums">
                      {emp.shift} ({emp.punchIn ?? 'Not punched'})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">KYC (Aadhaar / PAN)</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-700 tabular-nums">
                      <ShieldCheck
                        className={`h-3.5 w-3.5 ${
                          emp.kycVerified ? 'text-emerald-600' : 'text-amber-500'
                        }`}
                      />
                      {emp.aadhaarMasked} · {emp.panMasked}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Emergency</span>
                    <span className="font-medium text-slate-700">{emp.emergencyContact}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'BIOMETRIC' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-3 rounded-none border border-[#E5E7EB] bg-white p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Fingerprint className="h-4 w-4 text-[#FF5A1F]" />
              Connected Biometric Terminals
            </h3>
            {[
              { name: 'Central Kitchen Face-01', ip: '192.168.1.41', mode: 'Face + Palm' },
              { name: 'Front Counter Face-01', ip: '192.168.1.42', mode: 'Face AI' },
              { name: 'Store Gate Finger-02', ip: '192.168.1.45', mode: 'Fingerprint' },
            ].map((term) => (
              <div
                key={term.name}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div>
                  <p className="text-xs font-bold text-slate-800">{term.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {term.ip} · {term.mode}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Online
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-none border border-[#E5E7EB] bg-white p-5 lg:col-span-2">
            <h3 className="text-sm font-bold text-slate-900">Real-Time Punch Stream</h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase text-slate-400">
                    <th className="pb-2.5">Employee</th>
                    <th className="pb-2.5">Terminal</th>
                    <th className="pb-2.5">Mode</th>
                    <th className="pb-2.5 text-right">Punch Time</th>
                    <th className="pb-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {biometricLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5">
                        <p className="font-bold text-slate-800">{log.empName}</p>
                        <p className="text-[11px] text-slate-400">
                          {log.empCode} · {log.department}
                        </p>
                      </td>
                      <td className="py-2.5 text-slate-600">{log.terminalName}</td>
                      <td className="py-2.5">
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                          {log.mode}
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-bold text-slate-900 tabular-nums">
                        {log.punchTime} ({log.punchType})
                      </td>
                      <td className="py-2.5 text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                          <UserCheck className="h-3.5 w-3.5" />
                          Verified
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'LEAVES' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {leaves.map((lv) => (
            <div
              key={lv.id}
              className="flex flex-col justify-between rounded-none border border-[#E5E7EB] bg-white p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {lv.type.replace('_', ' ')}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      lv.status === 'APPROVED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : lv.status === 'REJECTED'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {lv.status}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-extrabold text-slate-900">{lv.empName}</h3>
                <p className="text-xs text-slate-500">{lv.department}</p>
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {lv.dateRange}
                </p>
                <p className="mt-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">
                  {lv.reason}
                </p>
              </div>

              {lv.status === 'PENDING' && (
                <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                  <button
                    onClick={() => updateLeaveStatus(lv.id, 'APPROVED')}
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    onClick={() => updateLeaveStatus(lv.id, 'REJECTED')}
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

