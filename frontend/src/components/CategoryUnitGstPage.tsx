import React, { useMemo, useState } from 'react';
import { Percent, Plus, Scale, Search, Tag, Trash2, X } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { MasterCategory, MasterGstSlab, MasterUnit } from '../types/erp';

type MasterConfigTab = 'CATEGORIES' | 'UNITS' | 'GST';

const SCOPE_LABELS: Record<MasterCategory['scope'], { label: string; badge: string }> = {
  MENU: { label: 'Menu Dish', badge: 'bg-orange-50 text-orange-700 border-orange-200' },
  KITCHEN: { label: 'Central Kitchen', badge: 'bg-violet-50 text-violet-700 border-violet-200' },
  RAW_MATERIAL: { label: 'Raw Material', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  PACKAGING: { label: 'Packaging & Supplies', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
};

const UNIT_SCOPE_LABELS: Record<MasterUnit['scope'], string> = {
  ALL: 'All Modules',
  MENU: 'Menu Serving Unit',
  KITCHEN: 'Central Kitchen Batch',
  STORE: 'Store / Purchase Pack',
};

const GST_APPLIES_LABELS: Record<MasterGstSlab['appliesTo'], string> = {
  ALL: 'All Items',
  MENU: 'Customer Menu & POS',
  RAW_MATERIAL: 'Raw Materials',
  PACKAGING: 'Packaging & Supplies',
};

export const CategoryUnitGstPage: React.FC<{ mode?: MasterConfigTab }> = ({
  mode = 'CATEGORIES',
}) => {
  const {
    categories,
    units,
    gstSlabs,
    addMasterCategory,
    toggleMasterCategory,
    deleteMasterCategory,
    addMasterUnit,
    toggleMasterUnit,
    deleteMasterUnit,
    addGstSlab,
    toggleGstSlab,
    deleteGstSlab,
  } = useErp();

  const activeTab = mode;
  const [searchQuery, setSearchQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'ALL' | MasterCategory['scope']>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [formError, setFormError] = useState('');

  // Category Form
  const [catName, setCatName] = useState('');
  const [catScope, setCatScope] = useState<MasterCategory['scope']>('MENU');
  const [catDesc, setCatDesc] = useState('');

  // Unit Form
  const [unitName, setUnitName] = useState('');
  const [baseUnit, setBaseUnit] = useState('Kg');
  const [convFactor, setConvFactor] = useState(1);
  const [unitScope, setUnitScope] = useState<MasterUnit['scope']>('KITCHEN');

  // GST Form
  const [gstLabel, setGstLabel] = useState('');
  const [gstRate, setGstRate] = useState(5);
  const [hsnCode, setHsnCode] = useState('');
  const [gstAppliesTo, setGstAppliesTo] = useState<MasterGstSlab['appliesTo']>('MENU');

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

  const openAdd = () => {
    setFormError('');
    setCatName('');
    setCatDesc('');
    setUnitName('');
    setBaseUnit('Kg');
    setConvFactor(1);
    setGstLabel('');
    setGstRate(5);
    setHsnCode('');
    setShowAddModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (activeTab === 'CATEGORIES') {
      if (!catName.trim()) {
        setFormError('Enter a category name.');
        return;
      }
      const res = await addMasterCategory({
        name: catName.trim(),
        scope: catScope,
        description: catDesc.trim() || undefined,
        isActive: true,
      });
      if (!res.ok) {
        setFormError(res.error ?? 'Could not save category.');
        return;
      }
      setShowAddModal(false);
      return;
    }

    if (activeTab === 'UNITS') {
      if (!unitName.trim() || !baseUnit.trim()) {
        setFormError('Enter both pack/unit name and base unit.');
        return;
      }
      const res = await addMasterUnit({
        name: unitName.trim(),
        baseUnit: baseUnit.trim(),
        conversionFactor: Math.max(0.01, Number(convFactor) || 1),
        scope: unitScope,
        isActive: true,
      });
      if (!res.ok) {
        setFormError(res.error ?? 'Could not save unit.');
        return;
      }
      setShowAddModal(false);
      return;
    }

    if (!gstLabel.trim()) {
      setFormError('Enter a descriptive GST slab label.');
      return;
    }
    const res = await addGstSlab({
      label: gstLabel.trim(),
      ratePct: Math.max(0, Math.min(28, Number(gstRate) || 0)),
      hsnSacCode: hsnCode.trim() || undefined,
      appliesTo: gstAppliesTo,
      isActive: true,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Could not save GST slab.');
      return;
    }
    setShowAddModal(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            {activeTab === 'CATEGORIES' ? (
              <>
                <Tag className="h-4 w-4 text-[#FF5A1F]" />
                Category Master
              </>
            ) : activeTab === 'UNITS' ? (
              <>
                <Scale className="h-4 w-4 text-[#FF5A1F]" />
                Unit Master
              </>
            ) : (
              <>
                <Percent className="h-4 w-4 text-[#FF5A1F]" />
                GST Master
              </>
            )}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {activeTab === 'CATEGORIES'
              ? 'Manage Menu, Central Kitchen, Raw Material & Packaging categories used across item dropdowns.'
              : activeTab === 'UNITS'
                ? 'Manage container sizes, batch weights & serving units used in dropdowns across the ERP.'
                : 'Manage GST tax percentages and HSN/SAC codes used in item entry & procurement billing.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#E54D16]"
        >
          <Plus className="h-4 w-4" />
          {activeTab === 'CATEGORIES'
            ? 'Add Category'
            : activeTab === 'UNITS'
              ? 'Add Unit'
              : 'Add GST Slab'}
        </button>
      </div>

      {/* Focused KPI Cards */}
      {activeTab === 'CATEGORIES' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Categories</p>
            <p className="mt-1 text-2xl font-black text-slate-900 tabular-nums">{categories.length}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Configured across all masters</p>
          </div>
          <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Active in Dropdowns</p>
            <p className="mt-1 text-2xl font-black text-emerald-700 tabular-nums">
              {categories.filter((c) => c.isActive).length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Available when creating items</p>
          </div>
          <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Menu &amp; CK Groups</p>
            <p className="mt-1 text-2xl font-black text-slate-900 tabular-nums">
              {categories.filter((c) => c.scope === 'MENU' || c.scope === 'KITCHEN').length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Menu dishes &amp; Central Kitchen lots</p>
          </div>
        </div>
      )}

      {activeTab === 'UNITS' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Units</p>
            <p className="mt-1 text-2xl font-black text-slate-900 tabular-nums">{units.length}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Packs, vessels, trays &amp; serve units</p>
          </div>
          <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Active Units</p>
            <p className="mt-1 text-2xl font-black text-emerald-700 tabular-nums">
              {units.filter((u) => u.isActive).length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Ready in dropdown pickers</p>
          </div>
          <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">CK Batch Vessels</p>
            <p className="mt-1 text-2xl font-black text-slate-900 tabular-nums">
              {units.filter((u) => u.scope === 'KITCHEN').length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Trays, handis, flasks &amp; vessels</p>
          </div>
        </div>
      )}

      {activeTab === 'GST' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">GST Slabs</p>
            <p className="mt-1 text-2xl font-black text-slate-900 tabular-nums">{gstSlabs.length}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Standard tax brackets configured</p>
          </div>
          <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Active Tax Rates</p>
            <p className="mt-1 text-2xl font-black text-emerald-700 tabular-nums">
              {gstSlabs.filter((g) => g.isActive).length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Available in Item &amp; GRN dropdowns</p>
          </div>
          <div className="rounded-none border border-[#E5E7EB] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Menu Service Rate</p>
            <p className="mt-1 text-2xl font-black text-[#FF5A1F] tabular-nums">
              {gstSlabs.find((g) => g.appliesTo === 'MENU' && g.isActive)?.ratePct ?? 5}%
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Restaurant food &amp; beverage GST</p>
          </div>
        </div>
      )}

      {/* Main Table Card */}
      <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          {activeTab === 'CATEGORIES' ? (
            <div className="flex flex-wrap items-center gap-2">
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
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    scopeFilter === pill.id
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs font-bold text-slate-600">
              {activeTab === 'UNITS'
                ? 'Standard pack-to-issue conversion ratios and serving units'
                : 'GST tax percentages & HSN/SAC codes for POS billing and GRN'}
            </p>
          )}

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${activeTab.toLowerCase()}...`}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-8 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Categories Table */}
        {activeTab === 'CATEGORIES' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="pb-3">Category Name</th>
                  <th className="pb-3">Used In</th>
                  <th className="pb-3">Description</th>
                  <th className="pb-3 text-center">Status</th>
                  <th className="pb-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCategories.map((cat) => {
                  const meta = SCOPE_LABELS[cat.scope];
                  return (
                    <tr key={cat.id} className={cat.isActive ? 'hover:bg-slate-50/70' : 'opacity-60'}>
                      <td className="py-3 font-bold text-slate-900">{cat.name}</td>
                      <td className="py-3">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 text-slate-500">{cat.description || '—'}</td>
                      <td className="py-3 text-center">
                        <button
                          type="button"
                          onClick={() => void toggleMasterCategory(cat.id, !cat.isActive)}
                          className={`rounded-full px-3 py-1 text-[10px] font-bold transition ${
                            cat.isActive
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          {cat.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void deleteMasterCategory(cat.id)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete Category"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredCategories.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-slate-400">
                      No categories match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Units Table */}
        {activeTab === 'UNITS' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="pb-3">Pack / Batch / Serve Unit</th>
                  <th className="pb-3">Base Issue Unit</th>
                  <th className="pb-3 text-right">Conversion Factor</th>
                  <th className="pb-3">Module Scope</th>
                  <th className="pb-3 text-center">Status</th>
                  <th className="pb-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUnits.map((unit) => (
                  <tr key={unit.id} className={unit.isActive ? 'hover:bg-slate-50/70' : 'opacity-60'}>
                    <td className="py-3 font-bold text-slate-900">{unit.name}</td>
                    <td className="py-3 font-semibold text-slate-700">{unit.baseUnit}</td>
                    <td className="py-3 text-right font-bold text-slate-900 tabular-nums">
                      1 {unit.name} = {unit.conversionFactor} {unit.baseUnit}
                    </td>
                    <td className="py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        {UNIT_SCOPE_LABELS[unit.scope]}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <button
                        type="button"
                        onClick={() => void toggleMasterUnit(unit.id, !unit.isActive)}
                        className={`rounded-full px-3 py-1 text-[10px] font-bold transition ${
                          unit.isActive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {unit.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteMasterUnit(unit.id)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete Unit"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredUnits.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                      No units match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* GST Slabs Table */}
        {activeTab === 'GST' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="pb-3">GST Slab Description</th>
                  <th className="pb-3 text-right">Tax Rate</th>
                  <th className="pb-3">HSN / SAC Code</th>
                  <th className="pb-3">Applies To</th>
                  <th className="pb-3 text-center">Status</th>
                  <th className="pb-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGst.map((slab) => (
                  <tr key={slab.id} className={slab.isActive ? 'hover:bg-slate-50/70' : 'opacity-60'}>
                    <td className="py-3 font-bold text-slate-900">{slab.label}</td>
                    <td className="py-3 text-right font-black text-emerald-700 tabular-nums">
                      {slab.ratePct}%
                    </td>
                    <td className="py-3 font-mono text-[11px] font-semibold text-slate-600">
                      {slab.hsnSacCode || '—'}
                    </td>
                    <td className="py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                        {GST_APPLIES_LABELS[slab.appliesTo]}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <button
                        type="button"
                        onClick={() => void toggleGstSlab(slab.id, !slab.isActive)}
                        className={`rounded-full px-3 py-1 text-[10px] font-bold transition ${
                          slab.isActive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {slab.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteGstSlab(slab.id)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete GST Slab"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredGst.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                      No GST slabs match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                {activeTab === 'CATEGORIES'
                  ? 'Add New Category'
                  : activeTab === 'UNITS'
                    ? 'Add New Unit / Pack Conversion'
                    : 'Add New GST Slab'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {formError}
              </p>
            )}

            <div className="mt-4 space-y-3 text-xs">
              {activeTab === 'CATEGORIES' && (
                <>
                  <div>
                    <label className="block font-bold text-slate-700">Category Name</label>
                    <input
                      required
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder="e.g., Sweets & Desserts"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700">Where is this used?</label>
                    <select
                      value={catScope}
                      onChange={(e) => setCatScope(e.target.value as MasterCategory['scope'])}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    >
                      <option value="MENU">Menu Master (Sellable Dishes)</option>
                      <option value="KITCHEN">Kitchen Prep Master (Central Kitchen Bulk)</option>
                      <option value="RAW_MATERIAL">Item Master (Raw Materials)</option>
                      <option value="PACKAGING">Item Master (Packaging &amp; Supplies)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700">Description (optional)</label>
                    <input
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      placeholder="Short note on items under this category"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                </>
              )}

              {activeTab === 'UNITS' && (
                <>
                  <div>
                    <label className="block font-bold text-slate-700">
                      Unit / Container Name
                    </label>
                    <input
                      required
                      value={unitName}
                      onChange={(e) => setUnitName(e.target.value)}
                      placeholder="e.g., Tin (10 L) or Combo Box"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700">Base Issue Unit</label>
                      <select
                        value={baseUnit}
                        onChange={(e) => setBaseUnit(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      >
                        {['Kg', 'Litre', 'Pcs', 'Plate', 'Bowl', 'Meal', 'Box', 'Cup', 'Glass', 'Piece'].map(
                          (u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700">Qty Factor</label>
                      <input
                        type="number"
                        min={0.01}
                        step="0.01"
                        required
                        value={convFactor}
                        onChange={(e) => setConvFactor(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700">Used In Module</label>
                    <select
                      value={unitScope}
                      onChange={(e) => setUnitScope(e.target.value as MasterUnit['scope'])}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    >
                      <option value="KITCHEN">Central Kitchen Batch Vessel</option>
                      <option value="STORE">Store Purchase Pack</option>
                      <option value="MENU">Menu Serving Unit</option>
                      <option value="ALL">All Modules</option>
                    </select>
                  </div>
                </>
              )}

              {activeTab === 'GST' && (
                <>
                  <div>
                    <label className="block font-bold text-slate-700">GST Slab Label</label>
                    <input
                      required
                      value={gstLabel}
                      onChange={(e) => setGstLabel(e.target.value)}
                      placeholder="e.g., 5% · Restaurant Food Service"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700">GST Rate (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={28}
                        step="0.1"
                        required
                        value={gstRate}
                        onChange={(e) => setGstRate(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700">HSN / SAC Code</label>
                      <input
                        value={hsnCode}
                        onChange={(e) => setHsnCode(e.target.value)}
                        placeholder="e.g., 996331"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono font-semibold focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700">Applies To</label>
                    <select
                      value={gstAppliesTo}
                      onChange={(e) => setGstAppliesTo(e.target.value as MasterGstSlab['appliesTo'])}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    >
                      <option value="MENU">Customer Menu &amp; POS</option>
                      <option value="RAW_MATERIAL">Raw Materials</option>
                      <option value="PACKAGING">Packaging &amp; Supplies</option>
                      <option value="ALL">All Items</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF5A1F] px-5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#E54D16]"
              >
                Save to Master
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

