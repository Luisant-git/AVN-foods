import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  ImagePlus,
  Layers,
  Package,
  Pencil,
  Plus,
  Scale,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { isPackagingConsumable } from '../data/mockData';
import { uploadImageApi } from '../lib/api';
import { BomIngredient, ItemType, MasterItem, RecipeBom } from '../types/erp';
import { DishArtwork } from './DishArtwork';

export const MastersBomPage: React.FC<{ mode?: 'MENU' | 'KITCHEN' | 'ITEMS' }> = ({
  mode = 'ITEMS',
}) => {
  const {
    items,
    boms,
    categories,
    units,
    gstSlabs,
    addMasterItem,
    updateMasterItem,
    deleteMasterItem,
    addRecipeBom,
    deleteRecipeBom,
  } = useErp();

  const [tab, setTab] = useState<'ITEMS' | 'BOM'>('ITEMS');
  const [typeFilter, setTypeFilter] = useState<'ALL' | ItemType | 'PACKAGING'>('ALL');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState<string>('ALL');
  const [kitchenCategoryFilter, setKitchenCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBomModal, setShowBomModal] = useState(false);
  const [viewingItem, setViewingItem] = useState<MasterItem | null>(null);
  const [editingItem, setEditingItem] = useState<MasterItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MasterItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editPrice, setEditPrice] = useState(0);
  const [editCost, setEditCost] = useState(0);
  const [editStoreStock, setEditStoreStock] = useState(0);
  const [editCounterStock, setEditCounterStock] = useState(0);
  const [editCategory, setEditCategory] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [type, setType] = useState<ItemType>('RAW_MATERIAL');
  const [category, setCategory] = useState('Groceries');
  const [purchaseUnit, setPurchaseUnit] = useState('Bag (25 Kg)');
  const [issueUnit, setIssueUnit] = useState('Kg');
  const [factor, setFactor] = useState(25);
  const [unitCost, setUnitCost] = useState(60);
  const [sellingPrice, setSellingPrice] = useState(120);
  const [storeStock, setStoreStock] = useState(50);
  const [counterStock, setCounterStock] = useState(20);
  const [reorderLevel, setReorderLevel] = useState(25);
  const [gstPct, setGstPct] = useState(5);
  const [isVeg, setIsVeg] = useState(true);
  const [prepMode, setPrepMode] = useState<'LIVE_COUNTER' | 'CK_DISPATCHED'>('CK_DISPATCHED');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string>('');

  // New BOM Recipe modal state
  const targetCandidates = items.filter((i) => i.type === 'SEMI_FINISHED' || i.type === 'FINISHED_MENU');
  const ingredientCandidates = items.filter((i) => i.type === 'RAW_MATERIAL' || i.type === 'SEMI_FINISHED');
  const [bomTargetId, setBomTargetId] = useState(targetCandidates[0]?.id ?? '');
  const [bomYieldQty, setBomYieldQty] = useState(25);
  const [bomExpectedYieldPct, setBomExpectedYieldPct] = useState(95);
  const [bomRows, setBomRows] = useState<Array<{ itemId: string; grossQty: number; trimLossPct: number }>>([
    { itemId: ingredientCandidates[0]?.id ?? '', grossQty: 5, trimLossPct: 5 },
  ]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      try {
        const uploaded = await uploadImageApi(file.name, dataUrl);
        setImageUrl(uploaded.url);
      } catch {
        setImageUrl(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const menuDishes = items.filter((i) => i.type === 'FINISHED_MENU');
  const kitchenPrepItems = items.filter((i) => i.type === 'SEMI_FINISHED');
  const rawStoreItems = items.filter((i) => i.type === 'RAW_MATERIAL');
  const menuCategories = ['ALL', ...Array.from(new Set(menuDishes.map((i) => i.category)))];
  const kitchenCategories = [
    'ALL',
    ...Array.from(new Set(kitchenPrepItems.map((i) => i.category))),
  ];

  const baseList =
    mode === 'MENU' ? menuDishes : mode === 'KITCHEN' ? kitchenPrepItems : rawStoreItems;

  const query = searchQuery.trim().toLowerCase();
  const filteredItems = baseList.filter((i) => {
    if (mode === 'MENU') {
      if (menuCategoryFilter !== 'ALL' && i.category !== menuCategoryFilter) return false;
    } else if (mode === 'KITCHEN') {
      if (kitchenCategoryFilter !== 'ALL' && i.category !== kitchenCategoryFilter) return false;
    } else if (typeFilter === 'PACKAGING') {
      if (!isPackagingConsumable(i.category)) return false;
    } else if (typeFilter === 'RAW_MATERIAL') {
      if (i.type !== 'RAW_MATERIAL' || isPackagingConsumable(i.category)) return false;
    } else if (typeFilter !== 'ALL' && i.type !== typeFilter) {
      return false;
    }
    if (!query) return true;
    return (
      i.name.toLowerCase().includes(query) ||
      i.sku.toLowerCase().includes(query) ||
      i.category.toLowerCase().includes(query) ||
      i.type.toLowerCase().includes(query)
    );
  });
  const filteredBoms = boms.filter((bom) => {
    if (!query) return true;
    return (
      bom.targetItemName.toLowerCase().includes(query) ||
      bom.ingredients.some((ing) => ing.itemName.toLowerCase().includes(query))
    );
  });

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newItem: MasterItem = {
      id: `IT-${Date.now().toString().slice(-4)}`,
      sku: sku || `SKU-${Math.floor(100 + Math.random() * 899)}`,
      name,
      type,
      category,
      prepMode: type === 'FINISHED_MENU' ? prepMode : undefined,
      isVeg,
      isActive: true,
      uom: {
        purchaseUnit,
        issueUnit,
        sellUnit: type === 'FINISHED_MENU' ? issueUnit : undefined,
        purchaseToIssueFactor: factor,
      },
      storeStock,
      reorderLevel,
      counterStock: type === 'RAW_MATERIAL' ? undefined : counterStock,
      counterMinThreshold: type === 'RAW_MATERIAL' ? undefined : 15,
      unitCost,
      sellingPrice: type === 'FINISHED_MENU' ? sellingPrice : undefined,
      gstPct,
      imageUrl: imageUrl || undefined,
      artworkKey: type === 'FINISHED_MENU' ? 'thali' : undefined,
      counterStall:
        type === 'FINISHED_MENU'
          ? prepMode === 'CK_DISPATCHED'
            ? 'CK Hot Bain-Marie'
            : 'Outlet Serving Counter'
          : undefined,
      description:
        type === 'FINISHED_MENU'
          ? description.trim() || 'Freshly prepared counter menu item'
          : undefined,
    };

    void addMasterItem(newItem);
    setShowAddModal(false);
    setName('');
    setSku('');
    setDescription('');
    setImageUrl('');
  };

  const handleSaveBom = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetItem = targetCandidates.find((i) => i.id === bomTargetId) ?? targetCandidates[0];
    if (!targetItem) return;

    const validIngredients: BomIngredient[] = bomRows
      .filter((r) => r.itemId && r.grossQty > 0)
      .map((r) => {
        const ing = ingredientCandidates.find((i) => i.id === r.itemId)!;
        const netQty = Math.round(r.grossQty * (1 - r.trimLossPct / 100) * 100) / 100;
        return {
          itemId: ing.id,
          itemName: ing.name,
          grossQty: r.grossQty,
          unit: ing.uom.issueUnit,
          trimLossPct: r.trimLossPct,
          netQty,
          costPerUnit: ing.unitCost,
        };
      });

    if (validIngredients.length === 0) return;

    const newBom: RecipeBom = {
      id: `BOM-${Date.now().toString().slice(-4)}`,
      targetItemId: targetItem.id,
      targetItemName: targetItem.name,
      targetType: targetItem.type === 'SEMI_FINISHED' ? 'SEMI_FINISHED' : 'FINISHED_MENU',
      batchYieldQty: bomYieldQty,
      batchYieldUnit: targetItem.uom.issueUnit,
      expectedYieldPct: bomExpectedYieldPct,
      ingredients: validIngredients,
    };

    await addRecipeBom(newBom);
    setShowBomModal(false);
  };

  const applyTypeDefaults = (nextType: ItemType, isPackagingPreset = false) => {
    setType(nextType);
    if (nextType === 'FINISHED_MENU') {
      setCategory('Tiffin');
      setPurchaseUnit('Batch');
      setIssueUnit('Plate');
      setFactor(1);
      setGstPct(5);
      setUnitCost(30);
      setSellingPrice(95);
      setReorderLevel(15);
    } else if (nextType === 'SEMI_FINISHED') {
      setCategory('Bulk Tiffin');
      setPurchaseUnit('Vessel (20 Kg)');
      setIssueUnit('Kg');
      setFactor(20);
      setGstPct(0);
      setUnitCost(58);
      setReorderLevel(15);
    } else if (isPackagingPreset) {
      setCategory('Packaging & Consumables');
      setPurchaseUnit('Carton (500 Pcs)');
      setIssueUnit('Pcs');
      setFactor(500);
      setGstPct(18);
      setUnitCost(6);
      setReorderLevel(300);
    } else {
      setCategory('Groceries');
      setPurchaseUnit('Bag (25 Kg)');
      setIssueUnit('Kg');
      setFactor(25);
      setGstPct(0);
      setUnitCost(60);
      setReorderLevel(25);
    }
  };

  useEffect(() => {
    setShowAddModal(false);
    setTab('ITEMS');
    setTypeFilter('ALL');
    setMenuCategoryFilter('ALL');
    setKitchenCategoryFilter('ALL');
    setSearchQuery('');
    applyTypeDefaults(
      mode === 'MENU' ? 'FINISHED_MENU' : mode === 'KITCHEN' ? 'SEMI_FINISHED' : 'RAW_MATERIAL'
    );
  }, [mode]);

  if (showAddModal) {
    const activeCats = categories.filter((c) => c.isActive);
    const dynamicRaw = activeCats
      .filter((c) => c.scope === 'RAW_MATERIAL' || c.scope === 'PACKAGING')
      .map((c) => c.name);
    const dynamicKitchen = activeCats.filter((c) => c.scope === 'KITCHEN').map((c) => c.name);
    const dynamicMenu = activeCats.filter((c) => c.scope === 'MENU').map((c) => c.name);

    const typeCategories: Record<ItemType, string[]> = {
      RAW_MATERIAL: dynamicRaw.length > 0 ? dynamicRaw : ['Groceries', 'Vegetables', 'Dairy', 'Packaging', 'Spices'],
      SEMI_FINISHED: dynamicKitchen.length > 0 ? dynamicKitchen : ['Steamed Tiffin', 'Bulk Tiffin', 'Bulk Meals', 'Bulk Biryani', 'Gravies', 'Chutneys', 'Beverage Cans'],
      FINISHED_MENU: dynamicMenu.length > 0 ? dynamicMenu : ['Tiffin', 'Meals', 'Combos', 'Beverages', 'Snacks'],
    };

    const dynamicServeUnits = units
      .filter((u) => u.isActive && (u.scope === 'MENU' || u.scope === 'ALL'))
      .map((u) => u.baseUnit);
    const serveUnits =
      dynamicServeUnits.length > 0
        ? Array.from(new Set(dynamicServeUnits))
        : ['Plate', 'Bowl', 'Box', 'Cup', 'Glass', 'Meal', 'Piece'];

    const dynamicPackUnits = units
      .filter((u) => u.isActive && u.scope !== 'MENU')
      .map((u) => ({
        label: `1 ${u.name} → ${u.conversionFactor} ${u.baseUnit}`,
        p: u.name,
        i: u.baseUnit,
        f: u.conversionFactor,
      }));
    const uomPresets =
      dynamicPackUnits.length > 0
        ? dynamicPackUnits
        : [
            { label: '1 Tray (50 Pcs) → 50 Pcs', p: 'Tray (50 Pcs)', i: 'Pcs', f: 50 },
            { label: '1 Bag (25 Kg) → 25 Kg', p: 'Bag (25 Kg)', i: 'Kg', f: 25 },
            { label: '1 Vessel (20 L) → 20 Litre', p: 'Vessel (20 L)', i: 'Litre', f: 20 },
          ];
    const baseUnitsList = Array.from(
      new Set([
        ...units.filter((u) => u.isActive).map((u) => u.baseUnit),
        'Kg',
        'Litre',
        'Pcs',
        'Plate',
        'Bowl',
        'Meal',
        'Box',
        'Cup',
        'Glass',
      ])
    );
    const estMargin =
      type === 'FINISHED_MENU' && sellingPrice > 0
        ? Math.round(((sellingPrice - unitCost) / sellingPrice) * 100)
        : null;

    return (
      <form onSubmit={handleAddItem} className="space-y-5">
        {/* Clean Header Bar */}
        <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
              {mode === 'MENU'
                ? 'Back to Menu Master'
                : mode === 'KITCHEN'
                  ? 'Back to Kitchen Prep Master'
                  : 'Back to Item Master'}
            </button>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {mode === 'MENU'
                  ? 'Add New Menu Dish'
                  : mode === 'KITCHEN'
                    ? 'Add Single Prepared Item'
                    : 'Add Raw Material / Packaging'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {mode === 'MENU'
                  ? 'Add a Centralized-Kitchen dish served at Customer Tablets & Counter POS.'
                  : mode === 'KITCHEN'
                    ? 'Add bulk trays, gravies, and vessels cooked in the Central Kitchen and dispatched to Outlet.'
                    : 'Add supplier ingredients, groceries, or packaging & consumables.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#FF5A1F] px-5 py-2 text-xs font-bold text-white shadow-sm shadow-orange-500/20 hover:bg-[#E54D16]"
            >
              {mode === 'MENU'
                ? 'Save Menu Dish'
                : mode === 'KITCHEN'
                  ? 'Save Prepared Item'
                  : 'Save Item'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Left 2 Columns: Guided Colored Sections */}
          <div className="space-y-5 lg:col-span-2">
            {/* Step 1: Classification Picker (ONLY in ITEMS mode) */}
            {mode === 'ITEMS' && (
              <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
                <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    1. Select Item Classification
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
                  {(
                    [
                      {
                        id: 'RAW_MATERIAL' as const,
                        isPackaging: false,
                        title: 'Raw Material',
                        desc: 'Rice, vegetables, oil, dairy & spices bought from suppliers',
                        activeClass: 'border-blue-500 bg-blue-50/70 text-blue-900',
                        selected: type === 'RAW_MATERIAL' && !isPackagingConsumable(category),
                      },
                      {
                        id: 'RAW_MATERIAL' as const,
                        isPackaging: true,
                        title: 'Packaging & Consumables',
                        desc: 'Meal boxes, cups, covers, tissues & cleaning supplies',
                        activeClass: 'border-amber-500 bg-amber-50/70 text-amber-900',
                        selected: type === 'RAW_MATERIAL' && isPackagingConsumable(category),
                      },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.title}
                      type="button"
                      onClick={() => applyTypeDefaults(opt.id, opt.isPackaging)}
                      className={`rounded-xl border-2 p-3.5 text-left transition ${
                        opt.selected
                          ? opt.activeClass
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-extrabold">{opt.title}</p>
                      <p className="mt-1 text-[11px] opacity-80">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Basic Details */}
            <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
              <div className="border-b border-indigo-100 bg-indigo-50/60 px-5 py-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-900">
                  {mode === 'MENU'
                    ? '1. Dish Details'
                    : mode === 'KITCHEN'
                      ? '1. Prepared Item Details'
                      : '2. Basic Item Details'}
                </h3>
              </div>
              <div className="space-y-4 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700">
                      {mode === 'MENU' ? 'Dish Name' : 'Item Name'}{' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={
                        type === 'FINISHED_MENU'
                          ? 'e.g., Sambar Rice Bowl, Ven Pongal & Chutney'
                          : type === 'SEMI_FINISHED'
                            ? 'e.g., Steamed Mini Idli Trays, Ven Pongal Bulk Vessel'
                            : isPackagingConsumable(category)
                              ? 'e.g., 3-Compartment Bagasse Meal Box'
                              : 'e.g., Fresh Coriander Leaves'
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700">
                      SKU Code <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <input
                      value={sku}
                      onChange={(e) => setSku(e.target.value.toUpperCase())}
                      placeholder="Auto if empty"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs font-semibold text-slate-800 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-bold text-slate-700">Category (from Category Master)</label>
                    <select
                      value={typeCategories[type].includes(category) ? category : (typeCategories[type][0] ?? category)}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    >
                      {typeCategories[type].map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {type === 'FINISHED_MENU' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block font-bold text-slate-700">Dietary Preference</label>
                        <div className="mt-1 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setIsVeg(true)}
                            className={`rounded-xl border py-2 text-xs font-bold transition ${
                              isVeg
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                                : 'border-slate-200 bg-white text-slate-500'
                            }`}
                          >
                            ● Pure Veg
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsVeg(false)}
                            className={`rounded-xl border py-2 text-xs font-bold transition ${
                              !isVeg
                                ? 'border-rose-500 bg-rose-50 text-rose-800'
                                : 'border-slate-200 bg-white text-slate-500'
                            }`}
                          >
                            ▲ Non-Veg
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700">Serving Unit (from Unit Master)</label>
                        <select
                          value={serveUnits.includes(issueUnit) ? issueUnit : (serveUnits[0] ?? issueUnit)}
                          onChange={(e) => {
                            setIssueUnit(e.target.value);
                            setPurchaseUnit('Batch');
                            setFactor(1);
                          }}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                        >
                          {serveUnits.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {type === 'FINISHED_MENU' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block font-bold text-slate-700">Preparation &amp; Dispatch Flow</label>
                      <div className="mt-1 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPrepMode('CK_DISPATCHED')}
                          className={`rounded-xl border px-3 py-2 text-left text-[11px] font-bold transition ${
                            prepMode === 'CK_DISPATCHED'
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                              : 'border-slate-200 bg-white text-slate-500'
                          }`}
                        >
                          <div>CK Dispatched</div>
                          <div className="mt-0.5 text-[10px] font-normal opacity-80">
                            Cooked in Central Kitchen vessels &amp; portioned at Outlet
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrepMode('LIVE_COUNTER')}
                          className={`rounded-xl border px-3 py-2 text-left text-[11px] font-bold transition ${
                            prepMode === 'LIVE_COUNTER'
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                              : 'border-slate-200 bg-white text-slate-500'
                          }`}
                        >
                          <div>Outlet Assembled</div>
                          <div className="mt-0.5 text-[10px] font-normal opacity-80">
                            Assembled / poured fresh from CK containers
                          </div>
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700">
                        Short Menu Description <span className="font-normal text-slate-400">(shown on Tablets)</span>
                      </label>
                      <input
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="e.g., Slow-simmered CK ven pongal portioned hot from bain-marie"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Pack Conversion ONLY for Raw Material & Semi-Finished */}
            {mode !== 'MENU' && (
              <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
                <div className="border-b border-emerald-100 bg-emerald-50/60 px-5 py-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                    {mode === 'KITCHEN' ? '2. Batch Size & Measuring Unit' : '3. Units & Pack Conversion'}
                  </h3>
                </div>
                <div className="space-y-3 p-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block font-bold text-slate-700">
                        {mode === 'KITCHEN' ? 'Batch Vessel (from Unit Master)' : 'Pack Unit (from Unit Master)'}
                      </label>
                      <select
                        value={purchaseUnit}
                        onChange={(e) => {
                          const found = uomPresets.find((pr) => pr.p === e.target.value);
                          if (found) {
                            setPurchaseUnit(found.p);
                            setIssueUnit(found.i);
                            setFactor(found.f);
                          } else {
                            setPurchaseUnit(e.target.value);
                          }
                        }}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      >
                        {!uomPresets.some((pr) => pr.p === purchaseUnit) && purchaseUnit && (
                          <option value={purchaseUnit}>{purchaseUnit}</option>
                        )}
                        {uomPresets.map((pr) => (
                          <option key={pr.p} value={pr.p}>
                            {pr.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700">
                        {mode === 'KITCHEN' ? 'Single Unit (from Unit Master)' : 'Issue Unit (from Unit Master)'}
                      </label>
                      <select
                        value={issueUnit}
                        onChange={(e) => setIssueUnit(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      >
                        {!baseUnitsList.includes(issueUnit) && issueUnit && (
                          <option value={issueUnit}>{issueUnit}</option>
                        )}
                        {baseUnitsList.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700">
                        {mode === 'KITCHEN' ? 'Qty in 1 Batch' : 'Conversion Factor'}
                      </label>
                      <input
                        type="number"
                        min={0.01}
                        step="0.01"
                        value={factor}
                        onChange={(e) => setFactor(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                    <Scale className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>
                      1 <strong>{purchaseUnit || 'Pack'}</strong> ={' '}
                      <strong>
                        {factor} {issueUnit || 'Unit'}
                      </strong>{' '}
                      in Central Store Stock
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Cost, Pricing & Opening Stock */}
            <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
              <div className="flex items-center justify-between border-b border-orange-100 bg-orange-50/60 px-5 py-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-orange-950">
                  {mode === 'MENU'
                    ? '2. Menu Pricing & Counter Stock'
                    : mode === 'KITCHEN'
                      ? '3. Cost & Kitchen Stock'
                      : '4. Cost & Opening Store Stock'}
                </h3>
                {estMargin !== null && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    {estMargin}% Margin
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
                {type === 'FINISHED_MENU' && (
                  <div>
                    <label className="block font-bold text-slate-700">Selling Price (₹)</label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-orange-200 bg-orange-50/40 px-3 py-2 font-bold text-slate-900 tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700">
                    Cost per {issueUnit || 'Unit'} (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={unitCost}
                    onChange={(e) => setUnitCost(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700">GST % (from GST Master)</label>
                  <select
                    value={gstPct}
                    onChange={(e) => setGstPct(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                  >
                    {(gstSlabs.filter((g) => g.isActive).length > 0
                      ? gstSlabs.filter((g) => g.isActive)
                      : [
                          { id: '0', label: '0% Exempt', ratePct: 0 },
                          { id: '5', label: '5% Restaurant GST', ratePct: 5 },
                          { id: '12', label: '12% Processed GST', ratePct: 12 },
                          { id: '18', label: '18% Packaging GST', ratePct: 18 },
                        ]
                    ).map((slab) => (
                      <option key={slab.id} value={slab.ratePct}>
                        {slab.ratePct}% — {slab.label.replace(/^\d+%\s*·\s*/i, '')}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700">
                    {mode === 'KITCHEN' ? 'In Kitchen Stock' : 'Opening Store Stock'} ({issueUnit || 'Unit'})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={storeStock}
                    onChange={(e) => setStoreStock(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                  />
                </div>

                {type === 'FINISHED_MENU' && (
                  <div>
                    <label className="block font-bold text-slate-700">
                      Counter Ready Stock ({issueUnit || 'Unit'})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={counterStock}
                      onChange={(e) => setCounterStock(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700">
                    Min Reorder Alert ({issueUnit || 'Unit'})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={reorderLevel}
                    onChange={(e) => setReorderLevel(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Image Upload & Live Preview Card */}
          <div className="space-y-5">
            <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
              <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  {mode === 'MENU' ? 'Dish Photo & Preview' : 'Item Image & Preview'}
                </h3>
              </div>
              <div className="space-y-4 p-5">
                {imageUrl ? (
                  <div className="space-y-3">
                    <div className="aspect-square w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      <img
                        src={imageUrl}
                        alt="Item preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove Photo
                    </button>
                  </div>
                ) : (
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs font-bold text-slate-600 transition hover:border-[#FF5A1F] hover:bg-orange-50/40 hover:text-[#FF5A1F]">
                    <ImagePlus className="h-8 w-8 text-slate-400" />
                    <span>Upload Photo (JPG, PNG, WEBP)</span>
                    <span className="text-[11px] font-normal text-slate-400">
                      {mode === 'MENU'
                        ? 'Displayed on Customer Tablets & Counter POS'
                        : 'Displayed in Stock & Item Master'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                )}

                {/* Summary Preview */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-[#FF5A1F]" />
                    <p className="truncate font-extrabold text-slate-900">
                      {name.trim() || (mode === 'MENU' ? 'New Dish Name' : 'New Item Name')}
                    </p>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {category} · {type.replace('_', ' ')}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-2 text-[11px]">
                    <span className="font-semibold text-slate-600">
                      Cost: ₹{unitCost}/{issueUnit || 'Unit'}
                    </span>
                    {type === 'FINISHED_MENU' && (
                      <span className="font-extrabold text-[#FF5A1F]">Sell: ₹{sellingPrice}</span>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#FF5A1F] py-3 text-xs font-extrabold text-white shadow-sm shadow-orange-500/20 hover:bg-[#E54D16]"
                >
                  {mode === 'MENU' ? 'Save Menu Dish' : 'Save Master Item'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col justify-between gap-4 rounded-none border border-[#E5E7EB] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            {mode === 'MENU'
              ? 'Menu Master'
              : mode === 'KITCHEN'
                ? 'Kitchen Prep Master'
                : 'Item Master & BOM'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {mode === 'MENU'
              ? 'Manage sellable dishes and combos shown on Customer Tablets & Counter POS.'
              : mode === 'KITCHEN'
                ? 'Manage single food items & bases (Idly, Vada, Pongal, Batters, Gravies) used directly in Central Kitchen Production Entry.'
                : 'Manage Raw Materials, Packaging & standardized BOM Recipes (composing ingredients or single preps into combos).'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'ITEMS' && (
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                onClick={() => setTab('ITEMS')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  tab === 'ITEMS' ? 'bg-white text-slate-900' : 'text-slate-500'
                }`}
              >
                Raw &amp; Packaging ({rawStoreItems.length})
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
          )}
          {tab === 'ITEMS' || mode !== 'ITEMS' ? (
            <button
              onClick={() => {
                applyTypeDefaults(
                  mode === 'MENU'
                    ? 'FINISHED_MENU'
                    : mode === 'KITCHEN'
                      ? 'SEMI_FINISHED'
                      : 'RAW_MATERIAL'
                );
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#E54D16]"
            >
              <Plus className="h-4 w-4" />
              {mode === 'MENU'
                ? 'Add Menu Dish'
                : mode === 'KITCHEN'
                  ? 'Add Prepared Item'
                  : 'Add Item'}
            </button>
          ) : (
            <button
              onClick={() => {
                if (!bomTargetId && targetCandidates[0]) setBomTargetId(targetCandidates[0].id);
                if (bomRows.every((r) => !r.itemId) && ingredientCandidates[0]) {
                  setBomRows([{ itemId: ingredientCandidates[0].id, grossQty: 5, trimLossPct: 5 }]);
                }
                setShowBomModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#E54D16]"
            >
              <Plus className="h-4 w-4" />
              Add BOM Recipe
            </button>
          )}
        </div>
      </div>

      {tab === 'ITEMS' || mode !== 'ITEMS' ? (
        <div className="rounded-none border border-[#E5E7EB] bg-white p-5">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              {mode === 'MENU'
                ? menuCategories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setMenuCategoryFilter(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        menuCategoryFilter === cat
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {cat === 'ALL' ? `All Dishes (${menuDishes.length})` : cat}
                    </button>
                  ))
                : mode === 'KITCHEN'
                  ? kitchenCategories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setKitchenCategoryFilter(cat)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                          kitchenCategoryFilter === cat
                            ? 'bg-slate-900 text-white'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {cat === 'ALL' ? `All Items (${kitchenPrepItems.length})` : cat}
                      </button>
                    ))
                  : (
                      [
                        { id: 'ALL', label: `All Store Items (${rawStoreItems.length})` },
                        { id: 'RAW_MATERIAL', label: 'Raw Materials' },
                        { id: 'PACKAGING', label: 'Packaging & Consumables' },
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

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item name, code or category..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-8 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  title="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="pb-3">
                    {mode === 'MENU'
                      ? 'Dish & Code'
                      : mode === 'KITCHEN'
                        ? 'Prepared Food Item'
                        : 'Item & Code'}
                  </th>
                  <th className="pb-3">
                    {mode === 'MENU' ? 'Food Type' : mode === 'KITCHEN' ? 'Kitchen Type' : 'Category'}
                  </th>
                  <th className="pb-3">
                    {mode === 'MENU'
                      ? 'Serve Unit & GST'
                      : mode === 'KITCHEN'
                        ? 'Batch Size'
                        : 'Pack Conversion'}
                  </th>
                  <th className="pb-3 text-right">{mode === 'KITCHEN' ? 'Cost / Unit' : 'Unit Cost'}</th>
                  <th className="pb-3 text-right">
                    {mode === 'MENU' ? 'Selling Price' : 'Min Stock Alert'}
                  </th>
                  <th className="pb-3 text-right">
                    {mode === 'MENU'
                      ? 'Counter Stock'
                      : mode === 'KITCHEN'
                        ? 'Available Stock'
                        : 'Store Stock'}
                  </th>
                  <th className="pb-3 text-center">
                    {mode === 'MENU' ? 'Tablet / POS Status' : 'Status'}
                  </th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const isActive = item.isActive !== false;
                  return (
                  <tr
                    key={item.id}
                    className={isActive ? 'hover:bg-slate-50/70' : 'bg-slate-50/70 opacity-70'}
                  >
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                          <DishArtwork item={item} className="h-full w-full" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{item.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {item.sku} · {item.category}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      {mode === 'MENU' ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              item.isVeg !== false
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {item.isVeg !== false ? 'Pure Veg' : 'Non-Veg'}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              item.prepMode === 'CK_DISPATCHED'
                                ? 'bg-indigo-50 text-indigo-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {item.prepMode === 'CK_DISPATCHED' ? 'CK Sent' : 'Outlet Assembly'}
                          </span>
                        </div>
                      ) : (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            isPackagingConsumable(item.category)
                              ? 'bg-amber-50 text-amber-800'
                              : item.type === 'RAW_MATERIAL'
                                ? 'bg-blue-50 text-blue-700'
                                : item.category.startsWith('Bulk') || item.category === 'Steamed Tiffin'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-violet-50 text-violet-700'
                          }`}
                        >
                          {isPackagingConsumable(item.category)
                            ? 'Packaging & Supplies'
                            : item.type === 'RAW_MATERIAL'
                              ? 'Raw Material'
                              : item.category.startsWith('Bulk') || item.category === 'Steamed Tiffin'
                                ? 'CK Bulk Food'
                                : 'CK Base / Vessel'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-slate-600">
                      {mode === 'MENU' ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold">
                          Per {item.uom.sellUnit ?? item.uom.issueUnit} · GST {item.gstPct}%
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold">
                          <Scale className="h-3 w-3 text-slate-400" />
                          1 {item.uom.purchaseUnit} = {item.uom.purchaseToIssueFactor} {item.uom.issueUnit}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right font-semibold text-slate-700 tabular-nums">
                      ₹{item.unitCost.toFixed(2)}/{item.uom.issueUnit}
                    </td>
                    <td className="py-3 text-right font-bold text-slate-900 tabular-nums">
                      {mode === 'MENU'
                        ? item.sellingPrice
                          ? `₹${item.sellingPrice}`
                          : '—'
                        : `${item.reorderLevel} ${item.uom.issueUnit}`}
                    </td>
                    <td className="py-3 text-right font-extrabold text-slate-800 tabular-nums">
                      {mode === 'MENU' ? (
                        `${item.counterStock ?? item.storeStock} ${item.uom.sellUnit ?? item.uom.issueUnit}`
                      ) : mode === 'KITCHEN' ? (
                        <div>
                          <p>
                            {item.counterStock ?? item.storeStock} {item.uom.issueUnit}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-400">
                            CK Store: {item.storeStock} {item.uom.issueUnit}
                          </p>
                        </div>
                      ) : (
                        `${item.storeStock} ${item.uom.issueUnit}`
                      )}
                    </td>
                    <td className="py-3 text-center">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isActive}
                        onClick={() => void updateMasterItem(item.id, { isActive: !isActive })}
                        title={
                          isActive
                            ? 'Active: visible on Customer Tablets & Counter POS. Click to hide.'
                            : 'Inactive: hidden from Customer Tablets & Counter POS. Click to show.'
                        }
                        className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                          isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        <span
                          className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                            isActive ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                              isActive ? 'translate-x-3.5' : 'translate-x-0.5'
                            }`}
                          />
                        </span>
                        <span>{isActive ? 'Active' : 'Inactive'}</span>
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingItem(item)}
                          title="View Full Item Details"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            setEditCost(item.unitCost);
                            setEditPrice(item.sellingPrice ?? 0);
                            setEditStoreStock(item.storeStock);
                            setEditCounterStock(item.counterStock ?? 0);
                            setEditCategory(item.category);
                            setEditIsActive(item.isActive !== false);
                          }}
                          title="Edit Price, Stock & Status"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          title="Delete Item"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                      No items match your filter or search query.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* BOM Cards */
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-none border border-[#E5E7EB] bg-white px-5 py-3 sm:flex-row sm:items-center">
            <p className="text-xs font-bold text-slate-600">
              Showing {filteredBoms.length} of {boms.length} BOM recipes
            </p>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search recipe or ingredient..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-8 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  title="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredBoms.map((bom) => {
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
                  <div className="flex items-start gap-2.5 text-right">
                    <div>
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
                    <button
                      type="button"
                      onClick={() => void deleteRecipeBom(bom.id)}
                      title="Delete BOM Recipe"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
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
          {filteredBoms.length === 0 && (
            <div className="rounded-none border border-[#E5E7EB] bg-white py-10 text-center text-xs text-slate-400">
              No BOM recipes match your search query.
            </div>
          )}
        </div>
      )}

      {/* Add BOM Recipe Modal */}
      {showBomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4">
          <form
            onSubmit={handleSaveBom}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Create BOM Recipe</h3>
              <button
                type="button"
                onClick={() => setShowBomModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700">Target Prepared / Menu Item</label>
                <select
                  value={bomTargetId}
                  onChange={(e) => setBomTargetId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  {targetCandidates.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.name} ({it.type.replace('_', ' ')} · {it.uom.issueUnit})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Batch Yield Qty</label>
                  <input
                    type="number"
                    min={1}
                    step="0.5"
                    value={bomYieldQty}
                    onChange={(e) => setBomYieldQty(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Expected Yield %</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step="0.5"
                    value={bomExpectedYieldPct}
                    onChange={(e) => setBomExpectedYieldPct(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="font-bold text-slate-700">Recipe Ingredients</label>
                  <button
                    type="button"
                    onClick={() =>
                      setBomRows((prev) => [
                        ...prev,
                        { itemId: ingredientCandidates[0]?.id ?? '', grossQty: 2, trimLossPct: 0 },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3 w-3" />
                    Add Ingredient
                  </button>
                </div>

                <div className="space-y-2">
                  {bomRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2"
                    >
                      <select
                        value={row.itemId}
                        onChange={(e) =>
                          setBomRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, itemId: e.target.value } : r))
                          )
                        }
                        className="col-span-6 rounded-lg border border-slate-200 bg-white px-2 py-1.5"
                      >
                        {ingredientCandidates.map((ing) => (
                          <option key={ing.id} value={ing.id}>
                            {ing.name} ({ing.uom.issueUnit})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        step="0.1"
                        min={0.1}
                        value={row.grossQty}
                        onChange={(e) =>
                          setBomRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, grossQty: Number(e.target.value) } : r
                            )
                          )
                        }
                        title="Gross Qty"
                        placeholder="Qty"
                        className="col-span-3 rounded-lg border border-slate-200 bg-white px-2 py-1.5 tabular-nums"
                      />
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={80}
                        value={row.trimLossPct}
                        onChange={(e) =>
                          setBomRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, trimLossPct: Number(e.target.value) } : r
                            )
                          )
                        }
                        title="Trim Loss %"
                        placeholder="Loss%"
                        className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setBomRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev))
                        }
                        className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBomModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-bold text-white"
              >
                Save BOM Recipe
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Full Item Details Modal */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3.5">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
                  <DishArtwork item={viewingItem} className="h-full w-full" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">{viewingItem.name}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        viewingItem.isActive !== false
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {viewingItem.isActive !== false ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {viewingItem.sku} · {viewingItem.category} · {viewingItem.type.replace('_', ' ')}
                  </p>
                  {viewingItem.portionSummary && (
                    <p className="mt-1 text-[11px] font-medium text-slate-600">
                      {viewingItem.portionSummary}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {viewingItem.description && (
              <p className="mt-3 text-xs text-slate-600">{viewingItem.description}</p>
            )}

            {/* POS-Style Spec Breakdown Table */}
            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <th className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">UoM Matrix</th>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      1 {viewingItem.uom.purchaseUnit} → {viewingItem.uom.purchaseToIssueFactor}{' '}
                      {viewingItem.uom.issueUnit}
                      {viewingItem.uom.sellUnit ? ` → ${viewingItem.uom.sellUnit}` : ''}
                    </td>
                  </tr>
                  <tr>
                    <th className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">Unit Cost</th>
                    <td className="px-4 py-2.5 font-bold text-slate-900 tabular-nums">
                      ₹{viewingItem.unitCost.toFixed(2)} / {viewingItem.uom.issueUnit}
                    </td>
                  </tr>
                  <tr>
                    <th className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">Selling Price</th>
                    <td className="px-4 py-2.5 font-bold text-slate-900 tabular-nums">
                      {viewingItem.sellingPrice
                        ? `₹${viewingItem.sellingPrice} (GST ${viewingItem.gstPct}%)`
                        : 'Internal Use / Not Sold Directly'}
                    </td>
                  </tr>
                  <tr>
                    <th className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">Central Store Stock</th>
                    <td className="px-4 py-2.5 font-extrabold text-slate-900 tabular-nums">
                      {viewingItem.storeStock} {viewingItem.uom.issueUnit} (Reorder at{' '}
                      {viewingItem.reorderLevel} {viewingItem.uom.issueUnit})
                    </td>
                  </tr>
                  {viewingItem.counterStock !== undefined && (
                    <tr>
                      <th className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">Counter Stock</th>
                      <td className="px-4 py-2.5 font-bold text-slate-900 tabular-nums">
                        {viewingItem.counterStock} {viewingItem.uom.sellUnit ?? viewingItem.uom.issueUnit}
                        {viewingItem.counterStall ? ` · ${viewingItem.counterStall}` : ''}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {(() => {
              const linkedBom = boms.find((b) => b.targetItemId === viewingItem.id);
              if (!linkedBom) return null;
              return (
                <div className="mt-4 rounded-2xl border border-slate-200 p-3.5">
                  <p className="text-xs font-extrabold text-slate-900">
                    Standard BOM Recipe ({linkedBom.batchYieldQty} {linkedBom.batchYieldUnit} ·{' '}
                    {linkedBom.expectedYieldPct}% yield)
                  </p>
                  <div className="mt-2 space-y-1 text-xs text-slate-600">
                    {linkedBom.ingredients.map((ing) => (
                      <div key={ing.itemId} className="flex justify-between">
                        <span>{ing.itemName}</span>
                        <span className="font-bold text-slate-900 tabular-nums">
                          {ing.grossQty} {ing.unit} (Net {ing.netQty} {ing.unit})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = viewingItem;
                  setViewingItem(null);
                  setEditingItem(target);
                  setEditCost(target.unitCost);
                  setEditPrice(target.sellingPrice ?? 0);
                  setEditStoreStock(target.storeStock);
                  setEditCounterStock(target.counterStock ?? 0);
                  setEditCategory(target.category);
                  setEditIsActive(target.isActive !== false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-bold text-white hover:bg-[#E54D16]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Item
              </button>
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Edit Item Price & Stock Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await updateMasterItem(editingItem.id, {
                unitCost: editCost,
                category: editCategory,
                isActive: editIsActive,
                ...(editingItem.type === 'FINISHED_MENU'
                  ? { sellingPrice: editPrice, counterStock: editCounterStock }
                  : {}),
                storeStock: editStoreStock,
              });
              setEditingItem(null);
            }}
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-slate-900">Edit Item</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {editingItem.name} ({editingItem.sku})
            </p>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700">Category (from Category Master)</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                >
                  {Array.from(
                    new Set([
                      editCategory,
                      ...categories
                        .filter(
                          (c) =>
                            c.isActive &&
                            (editingItem.type === 'FINISHED_MENU'
                              ? c.scope === 'MENU'
                              : editingItem.type === 'SEMI_FINISHED'
                                ? c.scope === 'KITCHEN'
                                : c.scope === 'RAW_MATERIAL' || c.scope === 'PACKAGING')
                        )
                        .map((c) => c.name),
                    ])
                  )
                    .filter(Boolean)
                    .map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Unit Cost (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editCost}
                    onChange={(e) => setEditCost(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                  />
                </div>
                {editingItem.type === 'FINISHED_MENU' && (
                  <div>
                    <label className="font-bold text-slate-700">Selling Price (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={editPrice}
                      onChange={(e) => setEditPrice(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                    />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Store Stock ({editingItem.uom.issueUnit})</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editStoreStock}
                    onChange={(e) => setEditStoreStock(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                  />
                </div>
                {editingItem.type === 'FINISHED_MENU' && (
                  <div>
                    <label className="font-bold text-slate-700">Counter Stock</label>
                    <input
                      type="number"
                      step="1"
                      value={editCounterStock}
                      onChange={(e) => setEditCounterStock(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 tabular-nums"
                    />
                  </div>
                )}
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <div>
                  <p className="font-bold text-slate-800">Active on Customer Tablets &amp; POS</p>
                  <p className="text-[11px] text-slate-500">
                    Turn off to temporarily hide from ordering screens
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={editIsActive}
                  onChange={(e) => setEditIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#FF5A1F]"
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-bold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Item Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Delete Item Confirmation</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {deleteTarget.sku} · {deleteTarget.type.replace('_', ' ')}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50/70 p-3.5 text-xs text-slate-700">
              <p>
                Are you sure you want to permanently delete{' '}
                <strong className="font-extrabold text-slate-900">{deleteTarget.name}</strong>?
              </p>
              <p className="mt-1.5 text-[11px] text-rose-700">
                This will remove it from Customer Tablets, Counter POS, BOM recipes, and stock lists.
                If you only want to hide it temporarily, use the <strong>Active / Inactive</strong>{' '}
                toggle instead.
              </p>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  await deleteMasterItem(deleteTarget.id);
                  setDeleting(false);
                  setDeleteTarget(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? 'Deleting...' : 'Yes, Delete Item'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

