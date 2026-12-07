import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle,
  ChevronDown,
  Edit,
  Eye,
  Grid,
  Maximize,
  Minimize,
  Percent,
  Scale,
  Search,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { MasterCategory, MasterGstSlab, MasterSupplier, MasterUnit } from '../types/erp';

type MasterConfigTab = 'CATEGORIES' | 'UNITS' | 'GST' | 'SUPPLIERS';

const INDIAN_STATES = [
  '01 - Jammu & Kashmir',
  '02 - Himachal Pradesh',
  '03 - Punjab',
  '04 - Chandigarh',
  '05 - Uttarakhand',
  '06 - Haryana',
  '07 - Delhi',
  '08 - Rajasthan',
  '09 - Uttar Pradesh',
  '10 - Bihar',
  '11 - Sikkim',
  '12 - Arunachal Pradesh',
  '13 - Nagaland',
  '14 - Manipur',
  '15 - Mizoram',
  '16 - Tripura',
  '17 - Meghalaya',
  '18 - Assam',
  '19 - West Bengal',
  '20 - Jharkhand',
  '21 - Odisha',
  '22 - Chhattisgarh',
  '23 - Madhya Pradesh',
  '24 - Gujarat',
  '25 - Daman & Diu',
  '26 - Dadra & Nagar Haveli',
  '27 - Maharashtra',
  '29 - Karnataka',
  '30 - Goa',
  '31 - Lakshadweep',
  '32 - Kerala',
  '33 - Tamil Nadu',
  '34 - Puducherry',
  '35 - Andaman & Nicobar Islands',
  '36 - Telangana',
  '37 - Andhra Pradesh',
  '38 - Ladakh',
];

const SCOPE_LABELS: Record<MasterCategory['scope'], { label: string; badge: string }> = {
  MENU: { label: 'Menu Dish', badge: 'bg-orange-50 text-orange-700 border-orange-200' },
  KITCHEN: { label: 'Central Kitchen', badge: 'bg-violet-50 text-violet-700 border-violet-200' },
  RAW_MATERIAL: { label: 'Raw Material', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  PACKAGING: { label: 'Packaging & Supplies', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
};

const UNIT_SCOPE_LABELS: Record<MasterUnit['scope'], string> = {
  ALL: 'All Modules',
  MENU: 'Menu Serving Unit',
  KITCHEN: 'Central Kitchen Batches',
  STORE: 'Store / Purchase Pack',
};

const GST_APPLIES_LABELS: Record<MasterGstSlab['appliesTo'], string> = {
  ALL: 'All Items',
  MENU: 'Customer Menu & POS',
  RAW_MATERIAL: 'Raw Materials',
  PACKAGING: 'Packaging & Supplies',
};

const SearchableStateDropdown: React.FC<{
  value: string;
  onChange: (value: string) => void;
}> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setSearch('');
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const filteredStates = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return INDIAN_STATES;
    return INDIAN_STATES.filter((s) => s.toLowerCase().includes(q));
  }, [search]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-left text-xs font-bold text-slate-900 transition hover:border-[#FF5A1F] focus:border-[#FF5A1F] focus:outline-none"
      >
        <span className={value ? 'truncate text-slate-900' : 'truncate text-slate-400'}>
          {value || '-- Select State --'}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 bg-slate-50 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search state or code (e.g. 33, Tamil)..."
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-7 pl-8 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#FF5A1F] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-52 overflow-y-auto divide-y divide-slate-50">
            {filteredStates.length === 0 ? (
              <p className="px-3 py-4 text-center text-[11px] text-slate-400">
                No matching states found
              </p>
            ) : (
              filteredStates.map((st) => {
                const isSelected = st === value;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      onChange(st);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition ${
                      isSelected
                        ? 'bg-orange-50 font-extrabold text-[#FF6B2B]'
                        : 'font-semibold text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{st}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 text-[#FF6B2B]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const CategoryUnitGstPage: React.FC<{ mode?: MasterConfigTab }> = ({
  mode = 'CATEGORIES',
}) => {
  const {
    categories,
    units,
    gstSlabs,
    suppliers,
    addMasterCategory,
    updateMasterCategory,
    toggleMasterCategory,
    deleteMasterCategory,
    addMasterUnit,
    updateMasterUnit,
    toggleMasterUnit,
    deleteMasterUnit,
    addGstSlab,
    updateGstSlab,
    toggleGstSlab,
    deleteGstSlab,
    addMasterSupplier,
    updateMasterSupplier,
    toggleMasterSupplier,
    deleteMasterSupplier,
  } = useErp();

  const activeTab = mode;
  const [searchQuery, setSearchQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'ALL' | MasterCategory['scope']>('ALL');
  const [isFullTable, setIsFullTable] = useState(false);
  const [formError, setFormError] = useState('');

  // Editing IDs
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingGstId, setEditingGstId] = useState<string | null>(null);
  const [viewingSupplier, setViewingSupplier] = useState<MasterSupplier | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    id: string;
    name: string;
    kind: MasterConfigTab;
  } | null>(null);

  // Category Form
  const [catName, setCatName] = useState('');
  const [catScope, setCatScope] = useState<MasterCategory['scope']>('MENU');
  const [catDesc, setCatDesc] = useState('');

  // Unit Form (POS Units.tsx parity: Unit Name, Short Code & Module Scope)
  const [unitName, setUnitName] = useState('');
  const [unitShortCode, setUnitShortCode] = useState('');
  const [unitScope, setUnitScope] = useState<MasterUnit['scope']>('ALL');

  // GST Form
  const [gstLabel, setGstLabel] = useState('');
  const [gstRate, setGstRate] = useState(5);
  const [hsnCode, setHsnCode] = useState('');
  const [gstAppliesTo, setGstAppliesTo] = useState<MasterGstSlab['appliesTo']>('MENU');

  // Supplier Form (POS Suppliers.tsx full parity)
  const [supName, setSupName] = useState('');
  const [supContactPerson, setSupContactPerson] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supGstin, setSupGstin] = useState('');
  const [supAddress, setSupAddress] = useState('');
  const [supState, setSupState] = useState('33 - Tamil Nadu');
  const [supOpeningBalance, setSupOpeningBalance] = useState<string>('');
  const [supOpeningType, setSupOpeningType] = useState<'Cr' | 'Dr'>('Cr');
  const [supAccountNo, setSupAccountNo] = useState('');
  const [supIfscCode, setSupIfscCode] = useState('');
  const [supBankBranch, setSupBankBranch] = useState('');

  const resetAllForms = () => {
    setFormError('');
    setEditingUnitId(null);
    setEditingSupplierId(null);
    setEditingCategoryId(null);
    setEditingGstId(null);
    setCatName('');
    setCatScope('MENU');
    setCatDesc('');
    setUnitName('');
    setUnitShortCode('');
    setUnitScope('ALL');
    setGstLabel('');
    setGstRate(5);
    setHsnCode('');
    setGstAppliesTo('MENU');
    setSupName('');
    setSupContactPerson('');
    setSupPhone('');
    setSupEmail('');
    setSupGstin('');
    setSupAddress('');
    setSupState('33 - Tamil Nadu');
    setSupOpeningBalance('');
    setSupOpeningType('Cr');
    setSupAccountNo('');
    setSupIfscCode('');
    setSupBankBranch('');
  };

  useEffect(() => {
    resetAllForms();
    setSearchQuery('');
    setIsFullTable(false);
  }, [activeTab]);

  const query = searchQuery.trim().toLowerCase();

  const filteredCategories = useMemo(
    () =>
      categories.filter((c) => {
        if (scopeFilter !== 'ALL' && c.scope !== scopeFilter) return false;
        if (!query) return true;
        return (
          c.name.toLowerCase().includes(query) ||
          (c.description ?? '').toLowerCase().includes(query) ||
          SCOPE_LABELS[c.scope].label.toLowerCase().includes(query)
        );
      }),
    [categories, scopeFilter, query]
  );

  const filteredUnits = useMemo(
    () =>
      units.filter((u) => {
        if (!query) return true;
        return (
          u.name.toLowerCase().includes(query) ||
          (u.shortCode ?? '').toLowerCase().includes(query) ||
          u.baseUnit.toLowerCase().includes(query) ||
          UNIT_SCOPE_LABELS[u.scope].toLowerCase().includes(query)
        );
      }),
    [units, query]
  );

  const filteredGst = useMemo(
    () =>
      gstSlabs.filter((g) => {
        if (!query) return true;
        return (
          g.label.toLowerCase().includes(query) ||
          String(g.ratePct).includes(query) ||
          (g.hsnSacCode ?? '').toLowerCase().includes(query)
        );
      }),
    [gstSlabs, query]
  );

  const filteredSuppliers = useMemo(
    () =>
      suppliers.filter((s) => {
        if (!query) return true;
        return (
          s.name.toLowerCase().includes(query) ||
          s.gstin.toLowerCase().includes(query) ||
          (s.phone ?? '').toLowerCase().includes(query) ||
          (s.contactPerson ?? '').toLowerCase().includes(query) ||
          (s.state ?? '').toLowerCase().includes(query)
        );
      }),
    [suppliers, query]
  );

  const handleSaveUnit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError('');
    if (!unitName.trim()) {
      setFormError('Unit Name is required.');
      return;
    }
    const existing = editingUnitId ? units.find((u) => u.id === editingUnitId) : undefined;
    const payload = {
      name: unitName.trim(),
      shortCode: unitShortCode.trim().toUpperCase() || undefined,
      baseUnit: existing?.baseUnit ?? (unitShortCode.trim() || unitName.trim()),
      conversionFactor: existing?.conversionFactor ?? 1,
      scope: unitScope,
      isActive: true,
    };
    const res = editingUnitId
      ? await updateMasterUnit(editingUnitId, payload)
      : await addMasterUnit(payload);
    if (!res.ok) {
      setFormError(res.error ?? 'Could not save unit.');
      return;
    }
    resetAllForms();
  };

  const handleEditUnit = (unit: MasterUnit) => {
    setIsFullTable(false);
    setFormError('');
    setEditingUnitId(unit.id);
    setUnitName(unit.name);
    setUnitShortCode(unit.shortCode ?? '');
    setUnitScope(unit.scope);
  };

  const handleSaveSupplier = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError('');
    if (!supName.trim()) {
      setFormError('Supplier Name is required.');
      return;
    }
    const payload = {
      name: supName.trim(),
      contactPerson: supContactPerson.trim() || undefined,
      phone: supPhone.trim() || undefined,
      email: supEmail.trim() || undefined,
      gstin: supGstin.trim().toUpperCase(),
      address: supAddress.trim() || undefined,
      state: supState.trim() || undefined,
      openingBalance: Number(supOpeningBalance) || 0,
      openingBalanceType: supOpeningType,
      accountNo: supAccountNo.trim() || undefined,
      ifscCode: supIfscCode.trim().toUpperCase() || undefined,
      bankBranch: supBankBranch.trim() || undefined,
      isActive: true,
    };
    const res = editingSupplierId
      ? await updateMasterSupplier(editingSupplierId, payload)
      : await addMasterSupplier(payload);
    if (!res.ok) {
      setFormError(res.error ?? 'Could not save supplier.');
      return;
    }
    resetAllForms();
  };

  const handleEditSupplier = (sup: MasterSupplier) => {
    setIsFullTable(false);
    setFormError('');
    setEditingSupplierId(sup.id);
    setSupName(sup.name);
    setSupContactPerson(sup.contactPerson ?? '');
    setSupPhone(sup.phone ?? '');
    setSupEmail(sup.email ?? '');
    setSupGstin(sup.gstin ?? '');
    setSupAddress(sup.address ?? '');
    setSupState(sup.state ?? '33 - Tamil Nadu');
    setSupOpeningBalance(sup.openingBalance ? String(sup.openingBalance) : '');
    setSupOpeningType(sup.openingBalanceType ?? 'Cr');
    setSupAccountNo(sup.accountNo ?? '');
    setSupIfscCode(sup.ifscCode ?? '');
    setSupBankBranch(sup.bankBranch ?? '');
  };

  // F10 keyboard save shortcut matching Pos-Suite360
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F10') {
        if (activeTab === 'UNITS') {
          e.preventDefault();
          void handleSaveUnit();
        } else if (activeTab === 'SUPPLIERS') {
          e.preventDefault();
          void handleSaveSupplier();
        } else if (activeTab === 'GST') {
          e.preventDefault();
          void handleSaveGst();
        } else if (activeTab === 'CATEGORIES') {
          e.preventDefault();
          void handleSaveCategory();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleSaveGst = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError('');
    if (!gstLabel.trim()) {
      setFormError('GST Slab Name / Description is required.');
      return;
    }
    const payload = {
      label: gstLabel.trim(),
      ratePct: Math.max(0, Math.min(28, Number(gstRate) || 0)),
      hsnSacCode: hsnCode.trim() || undefined,
      appliesTo: gstAppliesTo,
      isActive: true,
    };
    const res = editingGstId
      ? await updateGstSlab(editingGstId, payload)
      : await addGstSlab(payload);
    if (!res.ok) {
      setFormError(res.error ?? 'Could not save GST slab.');
      return;
    }
    resetAllForms();
  };

  const handleEditGst = (slab: MasterGstSlab) => {
    setIsFullTable(false);
    setFormError('');
    setEditingGstId(slab.id);
    setGstLabel(slab.label);
    setGstRate(slab.ratePct);
    setHsnCode(slab.hsnSacCode ?? '');
    setGstAppliesTo(slab.appliesTo);
  };

  const handleSaveCategory = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError('');
    if (!catName.trim()) {
      setFormError('Category Name is required.');
      return;
    }
    const payload = {
      name: catName.trim(),
      scope: catScope,
      description: catDesc.trim() || undefined,
      isActive: true,
    };
    const res = editingCategoryId
      ? await updateMasterCategory(editingCategoryId, payload)
      : await addMasterCategory(payload);
    if (!res.ok) {
      setFormError(res.error ?? 'Could not save category.');
      return;
    }
    resetAllForms();
  };

  const handleEditCategory = (cat: MasterCategory) => {
    setIsFullTable(false);
    setFormError('');
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
    setCatScope(cat.scope);
    setCatDesc(cat.description ?? '');
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    if (deleteConfirm.kind === 'UNITS') await deleteMasterUnit(deleteConfirm.id);
    else if (deleteConfirm.kind === 'SUPPLIERS') await deleteMasterSupplier(deleteConfirm.id);
    else if (deleteConfirm.kind === 'CATEGORIES') await deleteMasterCategory(deleteConfirm.id);
    else if (deleteConfirm.kind === 'GST') await deleteGstSlab(deleteConfirm.id);
    setDeleteConfirm(null);
  };

  // ── POS-Style 2-Column Split Layout for UNIT MASTER ──────────────────────
  if (activeTab === 'UNITS') {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Left Column: UNIT MASTER FORM (Pos-Suite360 Units.tsx parity) */}
        {!isFullTable && (
          <div className="flex flex-col overflow-hidden border border-[#E5E7EB] bg-white shadow-2xs lg:col-span-1">
            <div className="flex items-center justify-between bg-[#111827] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider">
                  {editingUnitId ? 'Edit Unit' : 'Unit Master Form'}
                </h2>
              </div>
              {editingUnitId && (
                <button
                  type="button"
                  onClick={resetAllForms}
                  className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold hover:bg-white/25"
                >
                  New
                </button>
              )}
            </div>

            <form onSubmit={handleSaveUnit} className="flex flex-col gap-3.5 p-4 text-xs">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-1 block font-bold text-slate-800">Unit Name *</label>
                <input
                  type="text"
                  required
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="e.g. Piece, Box, Kilogram, Litre, Bowl"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-800">
                  Short Code / Symbol
                </label>
                <input
                  type="text"
                  value={unitShortCode}
                  onChange={(e) => setUnitShortCode(e.target.value.toUpperCase())}
                  placeholder="e.g. PCS, BOX, KG, LTR, BAG"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold uppercase text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-800">Used In Module</label>
                <select
                  value={unitScope}
                  onChange={(e) => setUnitScope(e.target.value as MasterUnit['scope'])}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                >
                  <option value="ALL">All Modules</option>
                  <option value="STORE">Store / Purchase Pack</option>
                  <option value="KITCHEN">Central Kitchen Batches</option>
                  <option value="MENU">Menu Serving Unit</option>
                </select>
              </div>

              <button
                type="submit"
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B2B] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#E5581C]"
              >
                <CheckCircle className="h-4 w-4" />
                {editingUnitId ? 'UPDATE UNIT' : 'SAVE UNIT (F10)'}
              </button>

              {editingUnitId && (
                <button
                  type="button"
                  onClick={resetAllForms}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-500 py-2 text-xs font-bold text-white transition hover:bg-slate-600"
                >
                  CANCEL EDIT
                </button>
              )}
            </form>
          </div>
        )}

        {/* Right Column: UNIT LIST */}
        <div
          className={`${isFullTable ? 'lg:col-span-3' : 'lg:col-span-2'} flex flex-col overflow-hidden border border-[#E5E7EB] bg-white shadow-2xs`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3">
            <div className="flex items-center gap-2 text-slate-900">
              <Grid className="h-4 w-4 text-[#FF6B2B]" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider">Unit List</h2>
              <span className="rounded-full bg-[#111827] px-2 py-0.5 text-[10px] font-bold text-white">
                {filteredUnits.length} Units
              </span>
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search units / short code..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-7 pl-8 text-xs focus:border-[#FF5A1F] focus:outline-none sm:w-48"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsFullTable((v) => !v)}
                className="hidden items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-[#FF6B2B] hover:text-[#FF6B2B] lg:inline-flex"
              >
                {isFullTable ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                <span>{isFullTable ? 'Show Form' : 'View Full Table'}</span>
              </button>
            </div>
          </div>

          {/* Mobile Responsive Cards (Unit List) */}
          <div className="divide-y divide-slate-200 md:hidden">
            {filteredUnits.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">No units found.</p>
            ) : (
              filteredUnits.map((unit, idx) => (
                <div key={unit.id} className={`space-y-2 p-3.5 text-xs ${!unit.isActive ? 'opacity-60' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-400">#{idx + 1}</span>
                        <span className="font-extrabold text-slate-900">{unit.name}</span>
                        <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-slate-800">
                          {unit.shortCode || unit.baseUnit.toUpperCase()}
                        </span>
                      </div>
                      <span className="mt-1 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        {UNIT_SCOPE_LABELS[unit.scope]}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleMasterUnit(unit.id, !unit.isActive)}
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        unit.isActive
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {unit.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEditUnit(unit)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-white"
                    >
                      <Edit className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm({ id: unit.id, name: unit.name, kind: 'UNITS' })}
                      className="inline-flex items-center gap-1 rounded border border-[#EF4444] px-2.5 py-1 text-[11px] font-bold text-[#EF4444] hover:bg-[#EF4444] hover:text-white"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto p-4 md:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="w-10 px-2.5 py-2.5 text-center">#</th>
                  <th className="px-2.5 py-2.5">Unit Name</th>
                  <th className="px-2.5 py-2.5 text-center whitespace-nowrap">Short Code</th>
                  <th className="px-2.5 py-2.5">Module Scope</th>
                  <th className="px-2.5 py-2.5 text-center whitespace-nowrap">Status</th>
                  <th className="w-20 px-2.5 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredUnits.map((unit, idx) => (
                  <tr
                    key={unit.id}
                    className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'} hover:bg-orange-50/40 ${
                      !unit.isActive ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-2.5 py-2.5 text-center font-bold text-slate-500">{idx + 1}</td>
                    <td className="px-2.5 py-2.5 font-extrabold text-slate-900">{unit.name}</td>
                    <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                      <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider text-slate-800">
                        {unit.shortCode || unit.baseUnit.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        {UNIT_SCOPE_LABELS[unit.scope]}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void toggleMasterUnit(unit.id, !unit.isActive)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          unit.isActive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {unit.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                      <div className="flex justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditUnit(unit)}
                          title="Edit Unit"
                          className="rounded border border-slate-300 p-1 text-slate-700 transition hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-white"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({ id: unit.id, name: unit.name, kind: 'UNITS' })
                          }
                          title="Delete Unit"
                          className="rounded border border-[#EF4444] p-1 text-[#EF4444] transition hover:bg-[#EF4444] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredUnits.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                      No units found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
              <h3 className="text-sm font-extrabold text-slate-900">Confirm Delete</h3>
              <p className="mt-1.5 text-xs text-slate-600">
                Delete <strong>{deleteConfirm.name}</strong>? This action cannot be undone.
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmDelete()}
                  className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── POS-Style 2-Column Split Layout for SUPPLIER MASTER ──────────────────
  if (activeTab === 'SUPPLIERS') {
    return (
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Left Column: SUPPLIER MASTER FORM (Pos-Suite360 Suppliers.tsx parity) */}
        {!isFullTable && (
          <div className="flex flex-col overflow-hidden border border-[#E5E7EB] bg-white shadow-2xs xl:col-span-1">
            <div className="flex items-center justify-between bg-[#111827] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#FF6B2B]" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider">
                  {editingSupplierId ? 'Edit Supplier' : 'Supplier Master Form'}
                </h2>
              </div>
              {editingSupplierId && (
                <button
                  type="button"
                  onClick={resetAllForms}
                  className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold hover:bg-white/25"
                >
                  New
                </button>
              )}
            </div>

            <form onSubmit={handleSaveSupplier} className="flex flex-col gap-2.5 p-4 text-xs">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-1 block font-bold text-slate-800">Supplier Name *</label>
                <input
                  type="text"
                  required
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  placeholder="Enter Supplier / Company Name"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Contact Person</label>
                  <input
                    type="text"
                    value={supContactPerson}
                    onChange={(e) => setSupContactPerson(e.target.value)}
                    placeholder="e.g. Karthik"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#FF5A1F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-800">Mobile No *</label>
                  <input
                    type="text"
                    value={supPhone}
                    onChange={(e) => setSupPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs focus:border-[#FF5A1F] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Email Address</label>
                  <input
                    type="email"
                    value={supEmail}
                    onChange={(e) => setSupEmail(e.target.value)}
                    placeholder="vendor@company.in"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#FF5A1F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">GST Number</label>
                  <input
                    type="text"
                    value={supGstin}
                    onChange={(e) => setSupGstin(e.target.value.toUpperCase())}
                    placeholder="33AABCG1234K1Z8"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs uppercase focus:border-[#FF5A1F] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Complete Address</label>
                <textarea
                  rows={2}
                  value={supAddress}
                  onChange={(e) => setSupAddress(e.target.value)}
                  placeholder="Street, Market, City"
                  className="w-full resize-none rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#FF6B2B]">State *</label>
                <SearchableStateDropdown value={supState} onChange={setSupState} />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Opening Bal</label>
                  <input
                    type="number"
                    step="0.01"
                    value={supOpeningBalance}
                    onChange={(e) => setSupOpeningBalance(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs font-bold tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Type</label>
                  <select
                    value={supOpeningType}
                    onChange={(e) => setSupOpeningType(e.target.value as 'Cr' | 'Dr')}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold focus:border-[#FF5A1F] focus:outline-none"
                  >
                    <option value="Cr">Cr (Payable)</option>
                    <option value="Dr">Dr (Receivable)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Account No</label>
                  <input
                    type="text"
                    value={supAccountNo}
                    onChange={(e) => setSupAccountNo(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs focus:border-[#FF5A1F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">IFSC Code</label>
                  <input
                    type="text"
                    value={supIfscCode}
                    onChange={(e) => setSupIfscCode(e.target.value.toUpperCase())}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs uppercase focus:border-[#FF5A1F] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Bank Branch</label>
                <input
                  type="text"
                  value={supBankBranch}
                  onChange={(e) => setSupBankBranch(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B2B] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#E5581C]"
              >
                <CheckCircle className="h-4 w-4" />
                {editingSupplierId ? 'UPDATE SUPPLIER' : 'SAVE SUPPLIER (F10)'}
              </button>

              {editingSupplierId && (
                <button
                  type="button"
                  onClick={resetAllForms}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-500 py-2 text-xs font-bold text-white transition hover:bg-slate-600"
                >
                  CANCEL EDIT
                </button>
              )}
            </form>
          </div>
        )}

        {/* Right Column: SUPPLIER LIST */}
        <div
          className={`${isFullTable ? 'xl:col-span-3' : 'xl:col-span-2'} flex flex-col overflow-hidden border border-[#E5E7EB] bg-white shadow-2xs`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3">
            <div className="flex items-center gap-2 text-slate-900">
              <Building2 className="h-4 w-4 text-[#FF6B2B]" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider">Supplier List</h2>
              <span className="rounded-full bg-[#111827] px-2 py-0.5 text-[10px] font-bold text-white">
                {filteredSuppliers.length} Vendors
              </span>
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search supplier, GSTIN, mobile..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-7 pl-8 text-xs focus:border-[#FF5A1F] focus:outline-none sm:w-52"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsFullTable((v) => !v)}
                className="hidden items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-[#FF6B2B] hover:text-[#FF6B2B] xl:inline-flex"
              >
                {isFullTable ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                <span>{isFullTable ? 'Show Form' : 'View Full Table'}</span>
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Responsive Cards (Supplier List) */}
          <div className="divide-y divide-slate-200 lg:hidden">
            {filteredSuppliers.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">No suppliers registered yet.</p>
            ) : (
              filteredSuppliers.map((sup, idx) => (
                <div key={sup.id} className={`space-y-2 p-3.5 text-xs ${!sup.isActive ? 'opacity-60' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-extrabold text-slate-900">
                        <span className="mr-1.5 text-[11px] font-bold text-slate-400">#{idx + 1}</span>
                        {sup.name}
                      </p>
                      {sup.address && <p className="mt-0.5 text-[11px] text-slate-500">{sup.address}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleMasterSupplier(sup.id, !sup.isActive)}
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        sup.isActive
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {sup.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px]">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Contact</span>
                      <p className="font-semibold text-slate-800">{sup.contactPerson || '—'}</p>
                      {sup.phone && <p className="font-mono text-slate-500">{sup.phone}</p>}
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold uppercase text-slate-400">Opening Bal</span>
                      <p className="font-bold tabular-nums text-slate-800">
                        ₹{(sup.openingBalance ?? 0).toLocaleString('en-IN')}{' '}
                        <span className="text-[10px] text-slate-500">{sup.openingBalanceType || 'Cr'}</span>
                      </p>
                      <p className="font-mono text-[10px] text-slate-500">{sup.gstin || 'Unregistered'}</p>
                    </div>
                  </div>
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewingSupplier(sup)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
                    >
                      <Eye className="h-3 w-3" /> View
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditSupplier(sup)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-white"
                    >
                      <Edit className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm({ id: sup.id, name: sup.name, kind: 'SUPPLIERS' })}
                      className="inline-flex items-center gap-1 rounded border border-[#EF4444] px-2.5 py-1 text-[11px] font-bold text-[#EF4444] hover:bg-[#EF4444] hover:text-white"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto p-4 lg:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-2.5 py-2.5">#</th>
                  <th className="px-2.5 py-2.5">Supplier Name</th>
                  <th className="px-2.5 py-2.5">Mobile / Contact</th>
                  <th className="px-2.5 py-2.5">State &amp; GSTIN</th>
                  <th className="px-2.5 py-2.5 text-right whitespace-nowrap">Opening Bal</th>
                  <th className="px-2.5 py-2.5 text-center whitespace-nowrap">Status</th>
                  <th className="w-24 px-2.5 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredSuppliers.map((sup, idx) => (
                  <tr
                    key={sup.id}
                    className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'} hover:bg-orange-50/40 ${
                      !sup.isActive ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-2.5 py-2.5 font-bold text-slate-500">{idx + 1}</td>
                    <td className="px-2.5 py-2.5">
                      <p className="font-extrabold text-slate-900">{sup.name}</p>
                      {sup.address && <p className="text-[11px] text-slate-500">{sup.address}</p>}
                    </td>
                    <td className="px-2.5 py-2.5">
                      <p className="font-semibold text-slate-800">{sup.contactPerson || '—'}</p>
                      {sup.phone && <p className="font-mono text-[11px] text-slate-500">{sup.phone}</p>}
                    </td>
                    <td className="px-2.5 py-2.5">
                      <p className="text-[11px] font-semibold text-slate-700">{sup.state || '—'}</p>
                      <p className="font-mono text-[11px] text-slate-500">{sup.gstin || 'Unregistered'}</p>
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-bold tabular-nums text-slate-800 whitespace-nowrap">
                      ₹{(sup.openingBalance ?? 0).toLocaleString('en-IN')}{' '}
                      <span className="text-[10px] text-slate-500">{sup.openingBalanceType || 'Cr'}</span>
                    </td>
                    <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void toggleMasterSupplier(sup.id, !sup.isActive)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          sup.isActive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {sup.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                      <div className="flex justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingSupplier(sup)}
                          title="View Supplier"
                          className="rounded border border-slate-300 p-1 text-slate-600 transition hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditSupplier(sup)}
                          title="Edit Supplier"
                          className="rounded border border-slate-300 p-1 text-slate-700 transition hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-white"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({ id: sup.id, name: sup.name, kind: 'SUPPLIERS' })
                          }
                          title="Delete Supplier"
                          className="rounded border border-[#EF4444] p-1 text-[#EF4444] transition hover:bg-[#EF4444] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredSuppliers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-xs text-slate-400">
                      No suppliers registered yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* View Supplier Modal */}
        {viewingSupplier && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-extrabold text-slate-900">{viewingSupplier.name}</h3>
                <button
                  type="button"
                  onClick={() => setViewingSupplier(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Contact Person</span>
                  <p className="font-semibold text-slate-800">{viewingSupplier.contactPerson || '—'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Mobile</span>
                  <p className="font-mono font-semibold text-slate-800">{viewingSupplier.phone || '—'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Email</span>
                  <p className="font-semibold text-slate-800">{viewingSupplier.email || '—'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">GSTIN</span>
                  <p className="font-mono font-semibold text-slate-800">{viewingSupplier.gstin || 'Unregistered'}</p>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">State &amp; Address</span>
                  <p className="font-semibold text-slate-800">
                    {[viewingSupplier.state, viewingSupplier.address].filter(Boolean).join(' · ') || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">Bank Account</span>
                  <p className="font-mono font-semibold text-slate-800">{viewingSupplier.accountNo || '—'}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400">IFSC / Branch</span>
                  <p className="font-mono font-semibold text-slate-800">
                    {[viewingSupplier.ifscCode, viewingSupplier.bankBranch].filter(Boolean).join(' / ') || '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
              <h3 className="text-sm font-extrabold text-slate-900">Confirm Delete</h3>
              <p className="mt-1.5 text-xs text-slate-600">
                Delete supplier <strong>{deleteConfirm.name}</strong>?
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmDelete()}
                  className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── POS-Style 2-Column Split Layout for GST MASTER ───────────────────────
  if (activeTab === 'GST') {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Left Column: GST MASTER FORM (Pos-Suite360 Taxes.tsx parity) */}
        {!isFullTable && (
          <div className="flex flex-col overflow-hidden border border-[#E5E7EB] bg-white shadow-2xs lg:col-span-1">
            <div className="flex items-center justify-between bg-[#111827] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Percent className="h-4 w-4 text-[#FF6B2B]" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider">
                  {editingGstId ? 'Edit GST Slab' : 'GST Master Form'}
                </h2>
              </div>
              {editingGstId && (
                <button
                  type="button"
                  onClick={resetAllForms}
                  className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold hover:bg-white/25"
                >
                  New
                </button>
              )}
            </div>

            <form onSubmit={(e) => void handleSaveGst(e)} className="flex flex-col gap-3.5 p-4 text-xs">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-1 block font-bold text-slate-800">GST Slab Name *</label>
                <input
                  type="text"
                  required
                  value={gstLabel}
                  onChange={(e) => setGstLabel(e.target.value)}
                  placeholder="e.g. GST 5% · Restaurant Service"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <label htmlFor="gst-rate-input" className="font-bold text-slate-800">
                  Rate (%) *
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="gst-rate-input"
                    type="number"
                    min={0}
                    max={28}
                    step="0.01"
                    required
                    value={gstRate}
                    onChange={(e) => setGstRate(Number(e.target.value))}
                    placeholder="5"
                    className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-right text-xs font-bold tabular-nums text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                  />
                  <span className="text-xs font-bold text-slate-500">%</span>
                </div>
              </div>
              {/* HSN / SAC Code commented out per request
              <div>
                <label className="mb-1 block font-bold text-slate-800">HSN / SAC Code</label>
                <input
                  type="text"
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  placeholder="e.g. 996331"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>
              */}

              <div>
                <label className="mb-1 block font-bold text-slate-800">Applies To</label>
                <select
                  value={gstAppliesTo}
                  onChange={(e) => setGstAppliesTo(e.target.value as MasterGstSlab['appliesTo'])}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                >
                  <option value="MENU">Customer Menu &amp; POS</option>
                  <option value="RAW_MATERIAL">Raw Materials</option>
                  <option value="PACKAGING">Packaging &amp; Supplies</option>
                  <option value="ALL">All Items</option>
                </select>
              </div>

              <button
                type="submit"
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B2B] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#E5581C]"
              >
                <CheckCircle className="h-4 w-4" />
                {editingGstId ? 'UPDATE GST SLAB' : 'SAVE GST SLAB (F10)'}
              </button>

              {editingGstId && (
                <button
                  type="button"
                  onClick={resetAllForms}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-500 py-2 text-xs font-bold text-white transition hover:bg-slate-600"
                >
                  CANCEL EDIT
                </button>
              )}
            </form>
          </div>
        )}

        {/* Right Column: GST LIST */}
        <div
          className={`${isFullTable ? 'lg:col-span-3' : 'lg:col-span-2'} flex flex-col overflow-hidden border border-[#E5E7EB] bg-white shadow-2xs`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3">
            <div className="flex items-center gap-2 text-slate-900">
              <Grid className="h-4 w-4 text-[#FF6B2B]" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider">GST Slab List</h2>
              <span className="rounded-full bg-[#111827] px-2 py-0.5 text-[10px] font-bold text-white">
                {filteredGst.length} Slabs
              </span>
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search GST rate or label..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-7 pl-8 text-xs focus:border-[#FF5A1F] focus:outline-none sm:w-48"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsFullTable((v) => !v)}
                className="hidden items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-[#FF6B2B] hover:text-[#FF6B2B] lg:inline-flex"
              >
                {isFullTable ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
                <span>{isFullTable ? 'Show Form' : 'View Full Table'}</span>
              </button>
            </div>
          </div>

          {/* Mobile Responsive Cards (GST Slab List) */}
          <div className="divide-y divide-slate-200 md:hidden">
            {filteredGst.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No GST slabs found matching your search.
              </p>
            ) : (
              filteredGst.map((slab, idx) => (
                <div key={slab.id} className={`space-y-2 p-3.5 text-xs ${!slab.isActive ? 'opacity-60' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-400">#{idx + 1}</span>
                        <span className="font-extrabold text-slate-900">{slab.label}</span>
                        <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-black text-emerald-700">
                          {slab.ratePct}%
                        </span>
                      </div>
                      <span className="mt-1 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        {GST_APPLIES_LABELS[slab.appliesTo]}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleGstSlab(slab.id, !slab.isActive)}
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        slab.isActive
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {slab.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEditGst(slab)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-white"
                    >
                      <Edit className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConfirm({ id: slab.id, name: slab.label, kind: 'GST' })}
                      className="inline-flex items-center gap-1 rounded border border-[#EF4444] px-2.5 py-1 text-[11px] font-bold text-[#EF4444] hover:bg-[#EF4444] hover:text-white"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto p-4 md:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="w-10 px-2.5 py-2.5 text-center">#</th>
                  <th className="px-2.5 py-2.5">GST Slab Name</th>
                  <th className="px-2.5 py-2.5 text-center whitespace-nowrap">Rate (%)</th>
                  {/* <th className="px-2.5 py-2.5">HSN / SAC</th> */}
                  <th className="px-2.5 py-2.5">Applies To</th>
                  <th className="px-2.5 py-2.5 text-center whitespace-nowrap">Status</th>
                  <th className="w-20 px-2.5 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredGst.map((slab, idx) => (
                  <tr
                    key={slab.id}
                    className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'} hover:bg-orange-50/40 ${
                      !slab.isActive ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-2.5 py-2.5 text-center font-bold text-slate-500">{idx + 1}</td>
                    <td className="px-2.5 py-2.5 font-extrabold text-slate-900">{slab.label}</td>
                    <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-xs font-black text-emerald-700">
                        {slab.ratePct}%
                      </span>
                    </td>
                    {/* <td className="px-2.5 py-2.5 font-mono text-[11px] font-semibold text-slate-600">
                      {slab.hsnSacCode || '—'}
                    </td> */}
                    <td className="px-2.5 py-2.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        {GST_APPLIES_LABELS[slab.appliesTo]}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void toggleGstSlab(slab.id, !slab.isActive)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          slab.isActive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {slab.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                      <div className="flex justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditGst(slab)}
                          title="Edit GST Slab"
                          className="rounded border border-slate-300 p-1 text-slate-700 transition hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-white"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({ id: slab.id, name: slab.label, kind: 'GST' })
                          }
                          title="Delete GST Slab"
                          className="rounded border border-[#EF4444] p-1 text-[#EF4444] transition hover:bg-[#EF4444] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredGst.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                      No GST slabs found matching your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
              <h3 className="text-sm font-extrabold text-slate-900">Confirm Delete</h3>
              <p className="mt-1.5 text-xs text-slate-600">
                Delete GST slab <strong>{deleteConfirm.name}</strong>?
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmDelete()}
                  className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── POS-Style 2-Column Split Layout for CATEGORY MASTER ──────────────────
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Left Column: CATEGORY MASTER FORM */}
      {!isFullTable && (
        <div className="flex flex-col overflow-hidden border border-[#E5E7EB] bg-white shadow-2xs lg:col-span-1">
          <div className="flex items-center justify-between bg-[#111827] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-[#FF6B2B]" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider">
                {editingCategoryId ? 'Edit Category' : 'Category Master Form'}
              </h2>
            </div>
            {editingCategoryId && (
              <button
                type="button"
                onClick={resetAllForms}
                className="rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold hover:bg-white/25"
              >
                New
              </button>
            )}
          </div>

          <form onSubmit={(e) => void handleSaveCategory(e)} className="flex flex-col gap-3.5 p-4 text-xs">
            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700">
                {formError}
              </div>
            )}

            <div>
              <label className="mb-1 block font-bold text-slate-800">Category Name *</label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Sweets & Desserts"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-800">Used In *</label>
              <select
                value={catScope}
                onChange={(e) => setCatScope(e.target.value as MasterCategory['scope'])}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
              >
                <option value="MENU">Menu Dish</option>
                <option value="KITCHEN">Central Kitchen</option>
                <option value="RAW_MATERIAL">Raw Material</option>
                <option value="PACKAGING">Packaging &amp; Supplies</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-800">Description (optional)</label>
              <input
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Short note"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B2B] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#E5581C]"
            >
              <CheckCircle className="h-4 w-4" />
              {editingCategoryId ? 'UPDATE CATEGORY' : 'SAVE CATEGORY (F10)'}
            </button>

            {editingCategoryId && (
              <button
                type="button"
                onClick={resetAllForms}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-500 py-2 text-xs font-bold text-white transition hover:bg-slate-600"
              >
                CANCEL EDIT
              </button>
            )}
          </form>
        </div>
      )}

      {/* Right Column: CATEGORY LIST */}
      <div
        className={`${isFullTable ? 'lg:col-span-3' : 'lg:col-span-2'} flex flex-col overflow-hidden border border-[#E5E7EB] bg-white shadow-2xs`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3">
          <div className="flex items-center gap-2 text-slate-900">
            <Grid className="h-4 w-4 text-[#FF6B2B]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider">Category List</h2>
            <span className="rounded-full bg-[#111827] px-2 py-0.5 text-[10px] font-bold text-white">
              {filteredCategories.length} Categories
            </span>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search categories..."
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-7 pl-8 text-xs focus:border-[#FF5A1F] focus:outline-none sm:w-48"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsFullTable((v) => !v)}
              className="hidden items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-[#FF6B2B] hover:text-[#FF6B2B] lg:inline-flex"
            >
              {isFullTable ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
              <span>{isFullTable ? 'Show Form' : 'View Full Table'}</span>
            </button>
          </div>
        </div>

        {/* Scope Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3">
          {(
            [
              { id: 'ALL', label: `All (${categories.length})` },
              { id: 'MENU', label: 'Menu Dish' },
              { id: 'KITCHEN', label: 'Central Kitchen' },
              { id: 'RAW_MATERIAL', label: 'Raw Material' },
              { id: 'PACKAGING', label: 'Packaging & Supplies' },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setScopeFilter(pill.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                scopeFilter === pill.id
                  ? 'bg-[#111827] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Mobile Responsive Cards (Category List) */}
        <div className="divide-y divide-slate-200 md:hidden">
          {filteredCategories.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              No categories found matching your filter.
            </p>
          ) : (
            filteredCategories.map((cat, idx) => {
              const meta = SCOPE_LABELS[cat.scope];
              return (
                <div key={cat.id} className={`space-y-2 p-3.5 text-xs ${!cat.isActive ? 'opacity-60' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-400">#{idx + 1}</span>
                        <span className="font-extrabold text-slate-900">{cat.name}</span>
                      </div>
                      <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleMasterCategory(cat.id, !cat.isActive)}
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                        cat.isActive
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                  {cat.description && (
                    <p className="text-[11px] text-slate-500">{cat.description}</p>
                  )}
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEditCategory(cat)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-white"
                    >
                      <Edit className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteConfirm({ id: cat.id, name: cat.name, kind: 'CATEGORIES' })
                      }
                      className="inline-flex items-center gap-1 rounded border border-[#EF4444] px-2.5 py-1 text-[11px] font-bold text-[#EF4444] hover:bg-[#EF4444] hover:text-white"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="hidden overflow-x-auto p-4 md:block">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="w-10 px-2.5 py-2.5 text-center">#</th>
                <th className="px-2.5 py-2.5">Category Name</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">Used In</th>
                <th className="px-2.5 py-2.5">Description</th>
                <th className="px-2.5 py-2.5 text-center whitespace-nowrap">Status</th>
                <th className="w-20 px-2.5 py-2.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCategories.map((cat, idx) => {
                const meta = SCOPE_LABELS[cat.scope];
                return (
                  <tr
                    key={cat.id}
                    className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'} hover:bg-orange-50/40 ${
                      !cat.isActive ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-2.5 py-2.5 text-center font-bold text-slate-500">{idx + 1}</td>
                    <td className="px-2.5 py-2.5 font-extrabold text-slate-900">{cat.name}</td>
                    <td className="px-2.5 py-2.5 whitespace-nowrap">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5 text-slate-500">{cat.description || '—'}</td>
                    <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void toggleMasterCategory(cat.id, !cat.isActive)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                          cat.isActive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                      <div className="flex justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditCategory(cat)}
                          title="Edit Category"
                          className="rounded border border-slate-300 p-1 text-slate-700 transition hover:border-[#FF6B2B] hover:bg-[#FF6B2B] hover:text-white"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({ id: cat.id, name: cat.name, kind: 'CATEGORIES' })
                          }
                          title="Delete Category"
                          className="rounded border border-[#EF4444] p-1 text-[#EF4444] transition hover:bg-[#EF4444] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredCategories.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                    No categories found matching your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <h3 className="text-sm font-extrabold text-slate-900">Confirm Delete</h3>
            <p className="mt-1.5 text-xs text-slate-600">
              Delete category <strong>{deleteConfirm.name}</strong>?
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
