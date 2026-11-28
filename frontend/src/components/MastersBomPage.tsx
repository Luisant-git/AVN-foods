import React, { useState } from 'react';
import { ImagePlus, Layers, Package, Plus, Scale, Trash2 } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { ItemType, MasterItem } from '../types/erp';
import { DishArtwork } from './DishArtwork';

export const MastersBomPage: React.FC = () => {
  const { items, boms, addMasterItem } = useErp();

  const [tab, setTab] = useState<'ITEMS' | 'BOM'>('ITEMS');
  const [typeFilter, setTypeFilter] = useState<'ALL' | ItemType>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [type, setType] = useState<ItemType>('RAW_MATERIAL');
  const [category, setCategory] = useState('Groceries');
  const [purchaseUnit, setPurchaseUnit] = useState('Bag (25 Kg)');
  const [issueUnit, setIssueUnit] = useState('Kg');
  const [factor, setFactor] = useState(25);
  const [unitCost, setUnitCost] = useState(60);
  const [sellingPrice, setSellingPrice] = useState(120);
  const [reorderLevel, setReorderLevel] = useState(25);
  const [imageUrl, setImageUrl] = useState<string>('');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const filteredItems = items.filter((i) => typeFilter === 'ALL' || i.type === typeFilter);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newItem: MasterItem = {
      id: `IT-${Date.now().toString().slice(-4)}`,
      sku: sku || `SKU-${Math.floor(100 + Math.random() * 899)}`,
      name,
      type,
      category,
      isVeg: true,
      uom: {
        purchaseUnit,
        issueUnit,
        sellUnit: type === 'FINISHED_MENU' ? 'Plate' : undefined,
        purchaseToIssueFactor: factor,
      },
      storeStock: reorderLevel * 2,
      reorderLevel,
      counterStock: type === 'FINISHED_MENU' ? 20 : undefined,
      counterMinThreshold: type === 'FINISHED_MENU' ? 15 : undefined,
      unitCost,
      sellingPrice: type === 'FINISHED_MENU' ? sellingPrice : undefined,
      gstPct: type === 'FINISHED_MENU' ? 5 : 0,
      imageUrl: imageUrl || undefined,
      artworkKey: type === 'FINISHED_MENU' ? 'thali' : undefined,
      counterStall: type === 'FINISHED_MENU' ? 'Main Meals Counter' : undefined,
      description: type === 'FINISHED_MENU' ? 'Freshly prepared counter menu item' : undefined,
    };

    addMasterItem(newItem);
    setShowAddModal(false);
    setName('');
    setSku('');
    setImageUrl('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Item Masters, UoM Conversions & BOM Recipes
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Manage Raw Materials, Semi-Finished gravies/batters, Finished Menu Items, and standardized recipe yields.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              onClick={() => setTab('ITEMS')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                tab === 'ITEMS' ? 'bg-white text-slate-900' : 'text-slate-500'
              }`}
            >
              Item Masters ({items.length})
            </button>
            <button
              onClick={() => setTab('BOM')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                tab === 'BOM' ? 'bg-white text-slate-900' : 'text-slate-500'
              }`}
            >
              BOM / Recipes ({boms.length})
            </button>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#E54D16]"
          >
            <Plus className="h-4 w-4" />
            Add Item
          </button>
        </div>
      </div>

      {tab === 'ITEMS' ? (
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'ALL', label: 'All Items' },
                { id: 'RAW_MATERIAL', label: 'Raw Materials' },
                { id: 'SEMI_FINISHED', label: 'Semi-Finished' },
                { id: 'FINISHED_MENU', label: 'Finished Menu' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setTypeFilter(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  typeFilter === f.id
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="pb-3">SKU & Item</th>
                  <th className="pb-3">Classification</th>
                  <th className="pb-3">UoM Conversion Matrix</th>
                  <th className="pb-3 text-right">Unit Cost</th>
                  <th className="pb-3 text-right">Selling Price</th>
                  <th className="pb-3 text-right">Store Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        {item.imageUrl || item.artworkKey ? (
                          <div className="h-9 w-9 shrink-0 overflow-hidden border border-[#E5E7EB] bg-white">
                            <DishArtwork
                              artworkKey={item.artworkKey}
                              imageUrl={item.imageUrl}
                              className="h-full w-full"
                            />
                          </div>
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#E5E7EB] bg-slate-50 text-slate-400">
                            <Package className="h-4 w-4" />
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-slate-900">{item.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {item.sku} · {item.category}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          item.type === 'RAW_MATERIAL'
                            ? 'bg-blue-50 text-blue-700'
                            : item.type === 'SEMI_FINISHED'
                            ? 'bg-violet-50 text-violet-700'
                            : 'bg-orange-50 text-[#FF5A1F]'
                        }`}
                      >
                        {item.type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 text-slate-600">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold">
                        <Scale className="h-3 w-3 text-slate-400" />
                        1 {item.uom.purchaseUnit} → {item.uom.purchaseToIssueFactor} {item.uom.issueUnit}
                        {item.uom.sellUnit ? ` → ${item.uom.sellUnit}` : ''}
                      </span>
                    </td>
                    <td className="py-3 text-right font-semibold text-slate-700 tabular-nums">
                      ₹{item.unitCost.toFixed(2)}/{item.uom.issueUnit}
                    </td>
                    <td className="py-3 text-right font-bold text-slate-900 tabular-nums">
                      {item.sellingPrice ? `₹${item.sellingPrice}` : '—'}
                    </td>
                    <td className="py-3 text-right font-extrabold text-slate-800 tabular-nums">
                      {item.storeStock} {item.uom.issueUnit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* BOM Cards */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {boms.map((bom) => {
            const totalBatchCost = bom.ingredients.reduce(
              (s, ing) => s + ing.grossQty * ing.costPerUnit,
              0
            );
            const costPerUnit = totalBatchCost / bom.batchYieldQty;
            const targetItem = items.find((i) => i.id === bom.targetItemId);
            const marginPct =
              targetItem?.sellingPrice && targetItem.sellingPrice > 0
                ? Math.round(((targetItem.sellingPrice - costPerUnit) / targetItem.sellingPrice) * 100)
                : null;

            return (
              <div
                key={bom.id}
                className="rounded-none border border-[#E5E7EB] bg-white p-5"
              >
                <div className="flex items-start justify-between border-b border-slate-100 pb-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#FF5A1F]">
                      <Layers className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{bom.targetItemName}</h3>
                      <p className="text-xs text-slate-500">
                        Batch Yield: {bom.batchYieldQty} {bom.batchYieldUnit} · Expected Yield:{' '}
                        <strong className="text-emerald-700">{bom.expectedYieldPct}%</strong>
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400">Std Cost / {bom.batchYieldUnit}</p>
                    <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                      ₹{costPerUnit.toFixed(2)}
                    </p>
                    {marginPct !== null && (
                      <span className="text-[11px] font-bold text-emerald-600">
                        {marginPct}% Gross Margin
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left text-xs">
                    <thead>
                      <tr className="text-[11px] font-bold uppercase text-slate-400">
                        <th className="pb-2">Ingredient</th>
                        <th className="pb-2 text-right">Gross Qty</th>
                        <th className="pb-2 text-right">Trim Loss %</th>
                        <th className="pb-2 text-right">Net Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {bom.ingredients.map((ing) => (
                        <tr key={ing.itemId}>
                          <td className="py-2 font-semibold text-slate-800">{ing.itemName}</td>
                          <td className="py-2 text-right tabular-nums">
                            {ing.grossQty} {ing.unit}
                          </td>
                          <td className="py-2 text-right font-semibold text-rose-600 tabular-nums">
                            {ing.trimLossPct}%
                          </td>
                          <td className="py-2 text-right font-bold text-slate-900 tabular-nums">
                            {ing.netQty} {ing.unit}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 backdrop-blur-xs sm:p-4">
          <form onSubmit={handleAddItem} className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <h3 className="text-base font-extrabold text-slate-900">Add Master Item</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Item Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Malabar Parotta / Coriander Leaves"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#FF5A1F] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-bold text-slate-700">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as ItemType)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  >
                    <option value="RAW_MATERIAL">Raw Material</option>
                    <option value="SEMI_FINISHED">Semi-Finished</option>
                    <option value="FINISHED_MENU">Finished Menu</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700">Category</label>
                  <input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <label className="font-bold text-slate-700">Purchase UoM</label>
                  <input
                    value={purchaseUnit}
                    onChange={(e) => setPurchaseUnit(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Issue UoM</label>
                  <input
                    value={issueUnit}
                    onChange={(e) => setIssueUnit(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Factor</label>
                  <input
                    type="number"
                    value={factor}
                    onChange={(e) => setFactor(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-bold text-slate-700">Unit Cost (₹)</label>
                  <input
                    type="number"
                    value={unitCost}
                    onChange={(e) => setUnitCost(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">
                    {type === 'FINISHED_MENU' ? 'Selling Price (₹)' : 'Reorder Level'}
                  </label>
                  {type === 'FINISHED_MENU' ? (
                    <input
                      type="number"
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                    />
                  ) : (
                    <input
                      type="number"
                      value={reorderLevel}
                      onChange={(e) => setReorderLevel(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                    />
                  )}
                </div>
              </div>

              {/* Item Image Upload */}
              <div>
                <label className="font-bold text-slate-700">Item Image</label>
                {imageUrl ? (
                  <div className="mt-1.5 flex items-center justify-between border border-[#E5E7EB] bg-[#FAFAFB] p-2.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={imageUrl}
                        alt="Preview"
                        className="h-14 w-14 border border-[#E5E7EB] bg-white object-cover"
                      />
                      <div>
                        <p className="font-bold text-slate-800">Image attached</p>
                        <p className="text-[11px] text-slate-500">Ready to display in catalog</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="inline-flex items-center gap-1 border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 border border-dashed border-slate-300 bg-[#FAFAFB] py-4 text-xs font-bold text-slate-600 transition hover:border-[#FF5A1F] hover:bg-orange-50/40 hover:text-[#FF5A1F]">
                    <ImagePlus className="h-4 w-4" />
                    <span>Upload Image (JPG, PNG, WEBP)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-bold text-white"
              >
                Save Item
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

