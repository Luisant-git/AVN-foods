import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Eye,
  ImagePlus,
  Layers,
  Package,
  Pencil,
  Plus,
  Scale,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { isPackagingConsumable } from '../data/mockData';
import { fetchNextItemBatchCodeApi, fetchNextItemCodeApi, uploadImageApi } from '../lib/api';
import { getAvailableMenuStock } from '../lib/inventory';
import { BomIngredient, ItemType, MasterItem, RecipeBom } from '../types/erp';
import {
  DishArtwork,
  findTitleMatchedArtworkSrc,
  inferArtworkKeyFromTitle,
} from './DishArtwork';

export const MastersBomPage: React.FC<{ mode?: 'MENU' | 'KITCHEN' | 'ITEMS' }> = ({
  mode = 'ITEMS',
}) => {
  const {
    items,
    boms,
    categories,
    units,
    gstSlabs,
    suppliers,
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
  const [bomTypeFilter, setBomTypeFilter] = useState<'ALL' | 'SEMI_FINISHED' | 'FINISHED_MENU'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBomModal, setShowBomModal] = useState(false);
  const [viewingItem, setViewingItem] = useState<MasterItem | null>(null);
  const [editingItem, setEditingItem] = useState<MasterItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MasterItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSku, setEditSku] = useState('');
  const [editBatchCode, setEditBatchCode] = useState('');
  const [editPurchaseUnit, setEditPurchaseUnit] = useState('');
  const [editIssueUnit, setEditIssueUnit] = useState('');
  const [editFactor, setEditFactor] = useState(1);
  const [editPrice, setEditPrice] = useState(0);
  const [editCost, setEditCost] = useState(0);
  const [editStoreStock, setEditStoreStock] = useState(0);
  const [editCounterStock, setEditCounterStock] = useState(0);
  const [editReorderLevel, setEditReorderLevel] = useState(0);
  const [editHsnCode, setEditHsnCode] = useState('');
  const [editGstPct, setEditGstPct] = useState(0);
  const [editDefaultSupplierId, setEditDefaultSupplierId] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPortionSummary, setEditPortionSummary] = useState('');
  const [editIsBestseller, setEditIsBestseller] = useState(false);
  const [editIsActive, setEditIsActive] = useState(true);
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [type, setType] = useState<ItemType>('RAW_MATERIAL');
  const [category, setCategory] = useState('');
  const [hsnCode, setHsnCode] = useState('');
  const [defaultSupplierId, setDefaultSupplierId] = useState('');
  const [purchaseUnit, setPurchaseUnit] = useState('');
  const [issueUnit, setIssueUnit] = useState('');
  const [factor, setFactor] = useState(0);
  const [formError, setFormError] = useState('');
  const [unitCost, setUnitCost] = useState(60);
  const [sellingPrice, setSellingPrice] = useState(120);
  const [storeStock, setStoreStock] = useState(50);
  const [counterStock, setCounterStock] = useState(20);
  const [reorderLevel, setReorderLevel] = useState(25);
  const [gstPct, setGstPct] = useState(5);
  const isVeg = true;
  const [prepMode] = useState<'LIVE_COUNTER' | 'CK_DISPATCHED'>('CK_DISPATCHED');
  const [description, setDescription] = useState('');
  const [portionSummary, setPortionSummary] = useState('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [showItemPickerModal, setShowItemPickerModal] = useState(false);
  const [pickerRowKey, setPickerRowKey] = useState<string | null>(null);
  const [pickerTab, setPickerTab] = useState<'KITCHEN' | 'PACKAGING'>('KITCHEN');
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerDraftIds, setPickerDraftIds] = useState<string[]>([]);
  const [kitchenBomRows, setKitchenBomRows] = useState<
    Array<{ itemId: string; qty: number; trimLossPct: number }>
  >([]);
  const [menuCompRows, setMenuCompRows] = useState<
    Array<{ key: string; itemId: string; qty: number; useSubUnit?: boolean; qtyDraft?: string }>
  >([]);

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
    if (bomTypeFilter !== 'ALL' && bom.targetType !== bomTypeFilter) return false;
    if (!query) return true;
    return (
      bom.targetItemName.toLowerCase().includes(query) ||
      bom.ingredients.some((ing) => ing.itemName.toLowerCase().includes(query))
    );
  });

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Item name is required.');
      return;
    }
    if (!category.trim()) {
      setFormError('Please add and select a Category from Category Master.');
      return;
    }
    if (type === 'FINISHED_MENU') {
      if (!issueUnit.trim()) {
        setFormError('Please add and select a Serving Unit from Unit Master.');
        return;
      }
    } else if (!issueUnit.trim()) {
      setFormError('Please add and select a Unit from Unit Master.');
      return;
    } else if (type === 'SEMI_FINISHED' && factor <= 0) {
      setFormError('Please enter Qty in 1 Batch greater than 0.');
      return;
    }

    const validComps =
      type === 'FINISHED_MENU'
        ? menuCompRows
            .map((r) => {
              const found = ingredientCandidates.find((i) => i.id === r.itemId);
              return found && r.qty > 0 ? { item: found, qty: r.qty } : null;
            })
            .filter((x): x is { item: MasterItem; qty: number } => x !== null)
        : [];

    const validKitchenRaws =
      type === 'SEMI_FINISHED'
        ? kitchenBomRows
            .map((r) => {
              const found = ingredientCandidates.find((i) => i.id === r.itemId);
              return found && r.qty > 0
                ? { item: found, qty: r.qty, trimLossPct: r.trimLossPct }
                : null;
            })
            .filter((x): x is { item: MasterItem; qty: number; trimLossPct: number } => x !== null)
        : [];

    const formatPortionQty = (qty: number, issueUnitLabel: string) => {
      if (/^kg$/i.test(issueUnitLabel) && qty < 1) {
        return `${Math.round(qty * 1000)}g`;
      }
      if (/^(l|ltr|litre|litres|liter|liters)$/i.test(issueUnitLabel) && qty < 1) {
        return `${Math.round(qty * 1000)}ml`;
      }
      return `${qty} ${issueUnitLabel}`;
    };

    const autoPortion =
      validComps.length > 0
        ? validComps
            .map((c) => `${formatPortionQty(c.qty, c.item.uom.issueUnit)} ${c.item.name}`)
            .join(' + ')
        : undefined;

    const computedKitchenCostPerUnit =
      validKitchenRaws.length > 0
        ? Math.round(
            (validKitchenRaws.reduce((s, r) => s + r.qty * r.item.unitCost, 0) /
              (factor > 0 ? factor : 1)) *
              100
          ) / 100
        : unitCost;

    const computedCostFromBom =
      type === 'FINISHED_MENU' && validComps.length > 0
        ? Math.round(validComps.reduce((s, c) => s + c.qty * c.item.unitCost, 0) * 100) / 100
        : type === 'SEMI_FINISHED'
          ? computedKitchenCostPerUnit
          : unitCost;

    const effectiveMenuStock = type === 'FINISHED_MENU' ? counterStock : storeStock;
    const effectiveCounterStock =
      type === 'RAW_MATERIAL' ? undefined : type === 'SEMI_FINISHED' ? storeStock : counterStock;
    const newItemId = `IT-${Date.now().toString().slice(-4)}`;

    const newItem: MasterItem = {
      id: newItemId,
      sku: sku || `SKU-${Math.floor(100 + Math.random() * 899)}`,
      name: name.trim(),
      type,
      category,
      batchCode: batchCode.trim() || undefined,
      hsnCode: hsnCode.trim() || undefined,
      defaultSupplierId: defaultSupplierId || undefined,
      prepMode: type === 'FINISHED_MENU' ? prepMode : undefined,
      isVeg,
      isActive: true,
      uom: {
        purchaseUnit: purchaseUnit || issueUnit,
        issueUnit,
        sellUnit: type === 'FINISHED_MENU' ? issueUnit : undefined,
        purchaseToIssueFactor: factor > 0 ? factor : 1,
      },
      storeStock: effectiveMenuStock,
      reorderLevel,
      counterStock: effectiveCounterStock,
      counterMinThreshold: type === 'RAW_MATERIAL' ? undefined : reorderLevel,
      unitCost: computedCostFromBom,
      sellingPrice:
        type === 'FINISHED_MENU' || type === 'SEMI_FINISHED'
          ? sellingPrice > 0
            ? sellingPrice
            : undefined
          : undefined,
      gstPct,
      imageUrl: imageUrl || undefined,
      artworkKey: type === 'FINISHED_MENU' ? inferArtworkKeyFromTitle(name.trim()) : undefined,
      counterStall: type === 'FINISHED_MENU' ? 'CK Takeaway & Delivery Counter' : undefined,
      portionSummary:
        type === 'FINISHED_MENU'
          ? portionSummary.trim() || autoPortion
          : undefined,
      description:
        type === 'FINISHED_MENU'
          ? description.trim() || 'Prepared at Central Kitchen for Takeaway & Online Delivery'
          : undefined,
    };

    const res = await addMasterItem(newItem);
    if (!res.ok) {
      setFormError(res.error ?? 'Failed to save item.');
      return;
    }
    if (type === 'FINISHED_MENU' && validComps.length > 0) {
      await addRecipeBom({
        id: `BOM-${Date.now().toString().slice(-4)}`,
        targetItemId: newItemId,
        targetItemName: newItem.name,
        targetType: 'FINISHED_MENU',
        batchYieldQty: 1,
        batchYieldUnit: issueUnit,
        expectedYieldPct: 96,
        ingredients: validComps.map((c) => ({
          itemId: c.item.id,
          itemName: c.item.name,
          grossQty: c.qty,
          unit: c.item.uom.issueUnit,
          trimLossPct: 0,
          netQty: c.qty,
          costPerUnit: c.item.unitCost,
        })),
      });
    } else if (res.ok && type === 'SEMI_FINISHED' && validKitchenRaws.length > 0) {
      await addRecipeBom({
        id: `BOM-${Date.now().toString().slice(-4)}`,
        targetItemId: newItemId,
        targetItemName: newItem.name,
        targetType: 'SEMI_FINISHED',
        batchYieldQty: factor > 0 ? factor : 1,
        batchYieldUnit: issueUnit,
        expectedYieldPct: 96,
        ingredients: validKitchenRaws.map((c) => ({
          itemId: c.item.id,
          itemName: c.item.name,
          grossQty: c.qty,
          unit: c.item.uom.issueUnit,
          trimLossPct: c.trimLossPct,
          netQty: Math.round(c.qty * (1 - c.trimLossPct / 100) * 100) / 100,
          costPerUnit: c.item.unitCost,
        })),
      });
    }

    setShowAddModal(false);
    setShowItemPickerModal(false);
    setPickerSearch('');
    setName('');
    setSku('');
    setBatchCode('');
    setHsnCode('');
    setDefaultSupplierId('');
    setDescription('');
    setPortionSummary('');
    setMenuCompRows([]);
    setKitchenBomRows([]);
    setImageUrl('');
  };

  const handleSaveBom = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetItem = targetCandidates.find((i) => i.id === bomTargetId) ?? targetCandidates[0];
    if (!targetItem) return;

    const isMenuTarget = targetItem.type === 'FINISHED_MENU';
    const validIngredients: BomIngredient[] = bomRows
      .filter((r) => r.itemId && r.grossQty > 0)
      .map((r) => {
        const ing = ingredientCandidates.find((i) => i.id === r.itemId)!;
        const lossPct = isMenuTarget ? 0 : r.trimLossPct;
        const netQty = Math.round(r.grossQty * (1 - lossPct / 100) * 100) / 100;
        return {
          itemId: ing.id,
          itemName: ing.name,
          grossQty: r.grossQty,
          unit: ing.uom.issueUnit,
          trimLossPct: lossPct,
          netQty,
          costPerUnit: ing.unitCost,
        };
      });

    if (validIngredients.length === 0) return;

    const newBom: RecipeBom = {
      id: `BOM-${Date.now().toString().slice(-4)}`,
      targetItemId: targetItem.id,
      targetItemName: targetItem.name,
      targetType: isMenuTarget ? 'FINISHED_MENU' : 'SEMI_FINISHED',
      batchYieldQty: isMenuTarget ? 1 : bomYieldQty,
      batchYieldUnit: targetItem.uom.issueUnit,
      expectedYieldPct: isMenuTarget ? 100 : bomExpectedYieldPct,
      ingredients: validIngredients,
    };

    await addRecipeBom(newBom);
    setShowBomModal(false);
  };

  /** Returns active Category Master names matching the item type (packaging prioritized when requested). */
  const getScopedCategories = (targetType: ItemType, isPackagingPreset = false) => {
    const activeCats = categories.filter((c) => c.isActive);
    if (targetType === 'FINISHED_MENU') {
      return activeCats.filter((c) => c.scope === 'MENU').map((c) => c.name);
    }
    if (targetType === 'SEMI_FINISHED') {
      return activeCats.filter((c) => c.scope === 'KITCHEN').map((c) => c.name);
    }
    const pkgCats = activeCats.filter((c) => c.scope === 'PACKAGING').map((c) => c.name);
    const rawCats = activeCats.filter((c) => c.scope === 'RAW_MATERIAL').map((c) => c.name);
    return isPackagingPreset ? [...pkgCats, ...rawCats] : [...rawCats, ...pkgCats];
  };

  /** Returns active Unit Master entries matching the item type's module scope. */
  const getScopedUnits = (targetType: ItemType) => {
    const activeUnits = units.filter((u) => u.isActive);
    if (targetType === 'FINISHED_MENU') {
      return activeUnits.filter((u) => u.scope === 'MENU' || u.scope === 'ALL');
    }
    if (targetType === 'SEMI_FINISHED') {
      return activeUnits.filter((u) => u.scope === 'KITCHEN' || u.scope === 'ALL');
    }
    return activeUnits.filter((u) => u.scope === 'STORE' || u.scope === 'ALL');
  };

  /** Builds Unit Master dropdown options for Raw Material / Kitchen Prep items. */
  const getUnitOptionsForType = (targetType: ItemType) =>
    getScopedUnits(targetType).map((u) => ({
      id: u.id,
      value: u.baseUnit || u.name,
      name: u.name,
      factor: u.conversionFactor > 0 ? u.conversionFactor : 1,
      label: u.shortCode ? `${u.name} (${u.shortCode})` : u.name,
    }));

  const findMatchingUnitOption = (
    opts: ReturnType<typeof getUnitOptionsForType>,
    pUnit: string,
    iUnit: string
  ) =>
    opts.find((o) => o.name === pUnit && o.value === iUnit) ??
    opts.find((o) => o.name.toLowerCase() === pUnit.toLowerCase()) ??
    opts.find((o) => o.value.toLowerCase() === iUnit.toLowerCase());

  const getNextFallbackBatchCode = (targetType: ItemType) => {
    const prefix =
      targetType === 'RAW_MATERIAL'
        ? 'BATCH-RM-'
        : targetType === 'FINISHED_MENU'
          ? 'BATCH-MN-'
          : 'BATCH-KP-';
    let maxNum = 0;
    for (const it of items) {
      const m = it.batchCode?.match(new RegExp(`^${prefix}(\\d+)$`, 'i'));
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    }
    return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
  };

  const handleAutoBatchCode = async (targetType: ItemType = type, forEdit = false) => {
    const fallback = getNextFallbackBatchCode(targetType);
    if (forEdit) {
      setEditBatchCode(fallback);
    } else {
      setBatchCode(fallback);
    }
    try {
      const res = await fetchNextItemBatchCodeApi(targetType);
      if (res.batchCode) {
        if (forEdit) setEditBatchCode(res.batchCode);
        else setBatchCode(res.batchCode);
      }
    } catch {
      // keep local incremented fallback
    }
  };

  const openEditModal = (item: MasterItem) => {
    setEditingItem(item);
    setEditName(item.name);
    setEditSku(item.sku);
    setEditBatchCode(item.batchCode ?? '');
    setEditPurchaseUnit(item.uom.purchaseUnit || item.uom.issueUnit);
    setEditIssueUnit(item.uom.issueUnit || item.uom.purchaseUnit);
    setEditFactor(item.uom.purchaseToIssueFactor > 0 ? item.uom.purchaseToIssueFactor : 1);
    setEditCost(item.unitCost);
    setEditPrice(item.sellingPrice ?? 0);
    setEditStoreStock(item.storeStock);
    setEditCounterStock(item.counterStock ?? item.storeStock);
    setEditReorderLevel(item.reorderLevel);
    setEditHsnCode(item.hsnCode ?? '');
    setEditGstPct(item.gstPct);
    setEditDefaultSupplierId(item.defaultSupplierId ?? '');
    setEditCategory(item.category);
    setEditDescription(item.description ?? '');
    setEditPortionSummary(item.portionSummary ?? '');
    setEditIsBestseller(Boolean(item.isBestseller));
    setEditIsActive(item.isActive !== false);
    setEditImageUrl(item.imageUrl ?? '');
    setEditError('');
    setEditSaving(false);
  };

  const handleAutoCode = async (targetType: ItemType = type) => {
    try {
      const res = await fetchNextItemCodeApi(targetType);
      if (res.code) setSku(res.code);
    } catch {
      const prefix =
        targetType === 'RAW_MATERIAL' ? 'RM-' : targetType === 'SEMI_FINISHED' ? 'SF-' : 'PRD-';
      const count = items.filter((i) => i.type === targetType).length + 1;
      setSku(`${prefix}${String(count).padStart(3, '0')}`);
    }
  };

  const applyTypeDefaults = (nextType: ItemType, isPackagingPreset = false) => {
    setFormError('');
    setType(nextType);
    setHsnCode('');
    setDefaultSupplierId('');
    void handleAutoCode(nextType);
    if (nextType === 'SEMI_FINISHED') {
      void handleAutoBatchCode('SEMI_FINISHED');
    } else {
      setBatchCode('');
    }
    const scopedCats = getScopedCategories(nextType, isPackagingPreset);
    const scopedUnits = getScopedUnits(nextType);

    if (nextType === 'FINISHED_MENU') {
      const menuGstSlab =
        gstSlabs.find((g) => g.isActive && g.appliesTo === 'MENU') ??
        gstSlabs.find((g) => g.isActive && g.ratePct === 5);
      setCategory(scopedCats[0] ?? '');
      setPurchaseUnit('Batch');
      setIssueUnit(scopedUnits[0]?.baseUnit ?? '');
      setFactor(1);
      setGstPct(menuGstSlab?.ratePct ?? 5);
      setSellingPrice(0);
      setCounterStock(0);
      setReorderLevel(10);
      setMenuCompRows([]);
      setUnitCost(0);
      setPortionSummary('');
    } else if (nextType === 'SEMI_FINISHED') {
      const defaultKitchenUnit = scopedUnits[0];
      const kitchenUnitLabel = defaultKitchenUnit?.baseUnit || defaultKitchenUnit?.name || '';
      const kitchenFactor =
        defaultKitchenUnit && defaultKitchenUnit.conversionFactor > 0
          ? defaultKitchenUnit.conversionFactor
          : 1;
      const kitchenGstSlab =
        gstSlabs.find((g) => g.isActive && g.ratePct === 5) ??
        gstSlabs.find((g) => g.isActive && g.appliesTo === 'MENU');
      setCategory(scopedCats[0] ?? '');
      setPurchaseUnit(defaultKitchenUnit?.name ?? kitchenUnitLabel);
      setIssueUnit(kitchenUnitLabel);
      setFactor(kitchenFactor);
      setGstPct(kitchenGstSlab?.ratePct ?? 5);
      setUnitCost(0);
      setSellingPrice(0);
      setStoreStock(0);
      setCounterStock(0);
      setReorderLevel(15);
      setKitchenBomRows([]);
    } else if (isPackagingPreset) {
      const pkgUnit =
        scopedUnits.find((u) => /carton|box|pack|pcs|piece/i.test(`${u.name} ${u.baseUnit}`)) ??
        scopedUnits[0];
      const pkgUnitLabel = pkgUnit?.baseUnit || pkgUnit?.name || '';
      setCategory(scopedCats[0] ?? '');
      setPurchaseUnit(pkgUnit?.name ?? pkgUnitLabel);
      setIssueUnit(pkgUnitLabel);
      setFactor(1);
      setGstPct(18);
      setUnitCost(0);
      setStoreStock(0);
      setReorderLevel(50);
    } else {
      const defaultStoreUnit = scopedUnits[0];
      const storeUnitLabel = defaultStoreUnit?.baseUnit || defaultStoreUnit?.name || '';
      setCategory(scopedCats[0] ?? '');
      setPurchaseUnit(defaultStoreUnit?.name ?? storeUnitLabel);
      setIssueUnit(storeUnitLabel);
      setFactor(1);
      setGstPct(0);
      setUnitCost(0);
      setStoreStock(0);
      setReorderLevel(10);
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
    const typeCategories: Record<ItemType, string[]> = {
      RAW_MATERIAL: getScopedCategories('RAW_MATERIAL', isPackagingConsumable(category)),
      SEMI_FINISHED: getScopedCategories('SEMI_FINISHED'),
      FINISHED_MENU: getScopedCategories('FINISHED_MENU'),
    };

    const serveUnits = Array.from(
      new Set(
        getScopedUnits('FINISHED_MENU')
          .map((u) => u.baseUnit || u.name)
          .filter(Boolean)
      )
    );

    const unitOptions = getUnitOptionsForType(type);
    const kitchenPrepCandidates = ingredientCandidates.filter((i) => i.type === 'SEMI_FINISHED');
    const packagingOnlyCandidates = ingredientCandidates.filter(
      (i) => i.type === 'RAW_MATERIAL' && isPackagingConsumable(i.category)
    );

    const openItemPicker = (targetRowKey: string | null = null) => {
      setPickerRowKey(targetRowKey);
      setPickerTab('KITCHEN');
      setPickerSearch('');
      setPickerDraftIds(menuCompRows.map((r) => r.itemId));
      setShowItemPickerModal(true);
    };

    const getUnitScale = (unitName: string) => {
      if (/^kg$/i.test(unitName)) {
        return {
          hasSubUnit: true,
          subLabel: 'g',
          baseLabel: 'Kg',
          multiplier: 1000,
          defaultBaseQty: 0.1,
        };
      }
      if (/^(l|ltr|litre|litres|liter|liters)$/i.test(unitName)) {
        return {
          hasSubUnit: true,
          subLabel: 'ml',
          baseLabel: unitName,
          multiplier: 1000,
          defaultBaseQty: 0.15,
        };
      }
      return {
        hasSubUnit: false,
        subLabel: unitName,
        baseLabel: unitName,
        multiplier: 1,
        defaultBaseQty: 1,
      };
    };

    const createRowForCandidate = (item: MasterItem) => {
      const scale = getUnitScale(item.uom.issueUnit);
      return {
        key: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemId: item.id,
        qty: scale.defaultBaseQty,
        useSubUnit: scale.hasSubUnit,
      };
    };

    const calcBomCost = menuCompRows.reduce((sum, r) => {
      const found = ingredientCandidates.find((i) => i.id === r.itemId);
      return found && r.qty > 0 ? sum + r.qty * found.unitCost : sum;
    }, 0);
    const updateMenuCompRows = (
      updater: (
        prev: Array<{
          key: string;
          itemId: string;
          qty: number;
          useSubUnit?: boolean;
          qtyDraft?: string;
        }>
      ) => Array<{
        key: string;
        itemId: string;
        qty: number;
        useSubUnit?: boolean;
        qtyDraft?: string;
      }>
    ) => {
      setMenuCompRows((prev) => {
        const next = updater(prev);
        const total = next.reduce((sum, r) => {
          const found = ingredientCandidates.find((i) => i.id === r.itemId);
          return found && r.qty > 0 ? sum + r.qty * found.unitCost : sum;
        }, 0);
        setUnitCost(next.length > 0 ? Math.round(total * 100) / 100 : 0);
        return next;
      });
    };

    const updateKitchenBomRows = (
      updater: (
        prev: Array<{ itemId: string; qty: number; trimLossPct: number }>
      ) => Array<{ itemId: string; qty: number; trimLossPct: number }>,
      factorOverride?: number
    ) => {
      const rawFactor = factorOverride ?? factor;
      const effectiveFactor = rawFactor > 0 ? rawFactor : 1;
      setKitchenBomRows((prev) => {
        const next = updater(prev);
        const total = next.reduce((sum, r) => {
          const found = ingredientCandidates.find((i) => i.id === r.itemId);
          return found && r.qty > 0 ? sum + r.qty * found.unitCost : sum;
        }, 0);
        setUnitCost(
          next.length > 0 && total > 0
            ? Math.round((total / effectiveFactor) * 100) / 100
            : 0
        );
        return next;
      });
    };

    return (
      <>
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
                    ? 'Add bulk trays, gravies, and batches cooked in the Central Kitchen and dispatched to Outlet.'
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
          {formError && (
            <div className="flex items-center gap-2 border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700 lg:col-span-3">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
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
              <div className="border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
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
                            ? 'e.g., Steamed Mini Idli Trays, Ven Pongal Bulk Batch'
                            : isPackagingConsumable(category)
                              ? 'e.g., 3-Compartment Bagasse Meal Box'
                              : 'e.g., Fresh Coriander Leaves'
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block font-bold text-slate-700">
                        {type === 'RAW_MATERIAL' ? 'Material Code *' : 'Product Code *'}
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleAutoCode(type)}
                        className="rounded bg-[#111827] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-slate-800"
                      >
                        Auto Code
                      </button>
                    </div>
                    <input
                      value={sku}
                      onChange={(e) => setSku(e.target.value.toUpperCase())}
                      placeholder="RM-001 / PRD-001"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs font-semibold text-slate-800 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block font-extrabold text-slate-800">
                      Category <span className="font-semibold text-slate-400">(Category Master)</span>
                    </label>
                    <select
                      value={typeCategories[type].includes(category) ? category : ''}
                      onChange={(e) => setCategory(e.target.value)}
                      disabled={typeCategories[type].length === 0}
                      className="mt-1.5 w-full cursor-pointer rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-sm font-extrabold text-slate-950 shadow-xs transition hover:border-[#FF5A1F] focus:border-[#FF5A1F] focus:ring-2 focus:ring-orange-500/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      {typeCategories[type].length === 0 ? (
                        <option value="">No categories in Category Master</option>
                      ) : (
                        typeCategories[type].map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  {type === 'RAW_MATERIAL' && (
                    <div>
                      <label className="block font-bold text-slate-700">
                        Default Supplier <span className="font-normal text-slate-400">(Supplier Master)</span>
                      </label>
                      <select
                        value={defaultSupplierId}
                        onChange={(e) => setDefaultSupplierId(e.target.value)}
                        className="mt-1.5 w-full cursor-pointer rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                      >
                        <option value="">-- Select Supplier (Optional) --</option>
                        {suppliers
                          .filter((s) => s.isActive)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  {type === 'SEMI_FINISHED' && (
                    <div>
                      <label className="block font-bold text-slate-700">
                        HSN Code <span className="font-normal text-slate-400">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={hsnCode}
                        onChange={(e) => setHsnCode(e.target.value)}
                        placeholder="e.g. 1006"
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-800 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}

                  {type === 'FINISHED_MENU' && (
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="block font-extrabold text-slate-800">
                          Serving Unit <span className="font-semibold text-slate-400">(Unit Master)</span>
                        </label>
                        <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                          ● 100% Pure Veg
                        </span>
                      </div>
                      <select
                        value={serveUnits.includes(issueUnit) ? issueUnit : ''}
                        onChange={(e) => {
                          setIssueUnit(e.target.value);
                          setPurchaseUnit('Batch');
                          setFactor(1);
                        }}
                        disabled={serveUnits.length === 0}
                        className="mt-1.5 w-full cursor-pointer rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-sm font-extrabold text-slate-950 shadow-xs transition hover:border-[#FF5A1F] focus:border-[#FF5A1F] focus:ring-2 focus:ring-orange-500/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        {serveUnits.length === 0 ? (
                          <option value="">No serving units in Unit Master</option>
                        ) : (
                          serveUnits.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  )}
                </div>

                {type !== 'SEMI_FINISHED' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block font-bold text-slate-700">
                        {type === 'FINISHED_MENU' ? 'SAC / HSN Code' : 'HSN Code'}{' '}
                        <span className="font-normal text-slate-400">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={hsnCode}
                        onChange={(e) => setHsnCode(e.target.value)}
                        placeholder={type === 'FINISHED_MENU' ? 'e.g. 996331' : 'e.g. 1006'}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs font-semibold text-slate-800 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      />
                    </div>
                    {type === 'FINISHED_MENU' && (
                      <div>
                        <label className="block font-bold text-slate-700">
                          Short Menu Description <span className="font-normal text-slate-400">(shown on Tablets)</span>
                        </label>
                        <input
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="e.g., Slow-simmered pure veg Central Kitchen combo packed hot"
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                )}

                {type === 'FINISHED_MENU' && (
                  <div>
                    <label className="block font-bold text-slate-700">
                      Portion / Combo Label{' '}
                      <span className="font-normal text-slate-400">(optional — auto-built from items below)</span>
                    </label>
                    <input
                      value={portionSummary}
                      onChange={(e) => setPortionSummary(e.target.value)}
                      placeholder="e.g., 6 Mini Idlis + 150g Ven Pongal + Sambar & Chutney"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-800 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Dish / Combo Items & Quantity per Serving (Auto Stock Deduction Link) */}
            {mode === 'MENU' && (
              <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 bg-emerald-50/70 px-5 py-3">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-950">
                      2. Items &amp; Qty per 1 {issueUnit || 'Plate'} (Auto Stock Reduction)
                    </h3>
                    <p className="mt-0.5 text-[11px] text-emerald-900/75">
                      Customer orders automatically reduce stock for these linked Kitchen Prep items.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openItemPicker(null)}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-emerald-600 bg-white px-3.5 py-2 text-xs font-extrabold text-emerald-800 shadow-xs transition hover:bg-emerald-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Select Kitchen Items
                  </button>
                </div>

                <div className="p-5">
                  {menuCompRows.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => openItemPicker(null)}
                      className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-[#FF5A1F] hover:bg-orange-50/30"
                    >
                      <Plus className="h-6 w-6 text-[#FF5A1F]" />
                      <span className="mt-1.5 text-xs font-extrabold text-slate-800">
                        Click to Select Kitchen Prep Items
                      </span>
                      <span className="mt-0.5 text-[11px] text-slate-500">
                        Pick 1 item for Individual foods or multiple items for Combos
                      </span>
                    </button>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="hidden grid-cols-12 gap-3 px-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 sm:grid">
                        <div className="col-span-6">Kitchen Prep Item</div>
                        <div className="col-span-3">Qty per 1 {issueUnit || 'Plate'}</div>
                        <div className="col-span-2 text-right">Item Cost</div>
                        <div className="col-span-1" />
                      </div>

                      {menuCompRows.map((row) => {
                        const mat = ingredientCandidates.find((i) => i.id === row.itemId);
                        const scale = getUnitScale(mat?.uom.issueUnit ?? 'Unit');
                        const useSub = scale.hasSubUnit && (row.useSubUnit ?? true);
                        const displayVal = useSub
                          ? Math.round(row.qty * scale.multiplier * 100) / 100
                          : row.qty;
                        const inputStr = row.qtyDraft !== undefined ? row.qtyDraft : String(displayVal);
                        const lineCost = mat ? Math.round(row.qty * mat.unitCost * 100) / 100 : 0;

                        return (
                          <div
                            key={row.key}
                            className="grid grid-cols-1 items-center gap-2.5 sm:grid-cols-12 sm:gap-3"
                          >
                            <div className="sm:col-span-6">
                              <button
                                type="button"
                                onClick={() => openItemPicker(row.key)}
                                className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border-2 border-slate-300 bg-white px-3 text-left transition hover:border-[#FF5A1F] focus:border-[#FF5A1F] focus:outline-none"
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  {mat && (
                                    <DishArtwork
                                      item={mat}
                                      className="h-6 w-6 shrink-0 rounded-md"
                                    />
                                  )}
                                  <span className="truncate text-xs font-extrabold text-slate-950">
                                    {mat?.name ?? 'Select Item'}
                                  </span>
                                </span>
                                <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold text-slate-500">
                                  {mat ? `₹${mat.unitCost}/${mat.uom.issueUnit}` : ''}
                                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                                </span>
                              </button>
                            </div>

                            <div className="sm:col-span-3">
                              <div className="flex h-10 overflow-hidden rounded-xl border-2 border-slate-300 bg-white focus-within:border-[#FF5A1F]">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={inputStr}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    if (!/^\d*\.?\d*$/.test(raw)) return;
                                    const num = parseFloat(raw);
                                    updateMenuCompRows((prev) =>
                                      prev.map((r) => {
                                        if (r.key !== row.key) return r;
                                        if (raw === '' || Number.isNaN(num)) {
                                          return { ...r, qty: 0, qtyDraft: raw };
                                        }
                                        const baseQty = useSub
                                          ? Math.round((num / scale.multiplier) * 10000) / 10000
                                          : num;
                                        return { ...r, qty: baseQty, qtyDraft: raw };
                                      })
                                    );
                                  }}
                                  onBlur={() =>
                                    updateMenuCompRows((prev) =>
                                      prev.map((r) => (r.key === row.key ? { ...r, qtyDraft: undefined } : r))
                                    )
                                  }
                                  className="w-full px-3 text-right text-sm font-black text-slate-950 tabular-nums focus:outline-none"
                                />
                                {scale.hasSubUnit ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateMenuCompRows((prev) =>
                                        prev.map((r) =>
                                          r.key === row.key
                                            ? { ...r, useSubUnit: !useSub, qtyDraft: undefined }
                                            : r
                                        )
                                      )
                                    }
                                    title="Switch unit (g/Kg or ml/Litre)"
                                    className="shrink-0 border-l border-slate-200 bg-slate-100 px-2.5 text-xs font-extrabold text-slate-800 hover:bg-slate-200"
                                  >
                                    {useSub ? scale.subLabel : scale.baseLabel} ⇄
                                  </button>
                                ) : (
                                  <span className="flex shrink-0 items-center border-l border-slate-200 bg-slate-50 px-2.5 text-xs font-extrabold text-slate-600">
                                    {scale.baseLabel}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:col-span-2 sm:justify-end">
                              <span className="text-[11px] font-semibold text-slate-400 sm:hidden">Cost</span>
                              <span className="text-sm font-black text-slate-900 tabular-nums">
                                ₹{lineCost.toFixed(2)}
                              </span>
                            </div>

                            <div className="flex justify-end sm:col-span-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateMenuCompRows((prev) => prev.filter((r) => r.key !== row.key))
                                }
                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                                title="Remove item"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {calcBomCost > 0 && (
                    <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-extrabold text-emerald-950">
                      <span>Total Cost per 1 {issueUnit || 'Plate'}</span>
                      <span className="text-sm font-black tabular-nums">₹{calcBomCost.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Single Unit Master selector for Raw Material / Packaging & Measuring Unit for Kitchen Prep */}
            {mode !== 'MENU' && (
              <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
                <div className="border-b border-emerald-100 bg-emerald-50/60 px-5 py-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                    {mode === 'KITCHEN' ? '2. Measuring Unit & Batch Qty' : '3. Unit (from Unit Master)'}
                  </h3>
                </div>
                <div className="space-y-3 p-5">
                  <div className={`grid grid-cols-1 gap-3 ${mode === 'KITCHEN' ? 'sm:grid-cols-3' : ''}`}>
                    <div>
                      <label className="block font-bold text-slate-700">
                        {mode === 'KITCHEN' ? 'Measuring Unit (from Unit Master) *' : 'Unit (from Unit Master) *'}
                      </label>
                      <select
                        value={findMatchingUnitOption(unitOptions, purchaseUnit, issueUnit)?.id ?? ''}
                        onChange={(e) => {
                          const found = unitOptions.find((o) => o.id === e.target.value);
                          const unitVal = found?.value ?? '';
                          setIssueUnit(unitVal);
                          setPurchaseUnit(found?.name ?? unitVal);
                          if (mode === 'ITEMS') {
                            setFactor(1);
                          } else if (mode === 'KITCHEN') {
                            const nextFactor = found?.factor ?? 1;
                            setFactor(nextFactor);
                            if (kitchenBomRows.some((r) => r.itemId && r.qty > 0)) {
                              updateKitchenBomRows((p) => p, nextFactor);
                            }
                          }
                        }}
                        disabled={unitOptions.length === 0}
                        className="mt-1.5 w-full cursor-pointer rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-sm font-extrabold text-slate-950 focus:border-[#FF5A1F] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        {unitOptions.length === 0 ? (
                          <option value="">No units in Unit Master</option>
                        ) : (
                          <>
                            {!unitOptions.some((o) => o.value === issueUnit) && (
                              <option value="">Select unit...</option>
                            )}
                            {unitOptions.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </>
                        )}
                      </select>
                    </div>

                    {mode === 'KITCHEN' && (
                      <>
                        <div>
                          <label className="block font-bold text-slate-700">
                            Qty in 1 Batch ({issueUnit || 'Unit'})
                          </label>
                          <input
                            type="number"
                            min={0.01}
                            step="any"
                            placeholder="1"
                            value={factor === 0 ? '' : factor}
                            onChange={(e) => {
                              const nextFactor = Math.max(0, Number(e.target.value) || 0);
                              setFactor(nextFactor);
                              if (nextFactor > 0 && kitchenBomRows.some((r) => r.itemId && r.qty > 0)) {
                                updateKitchenBomRows((p) => p, nextFactor);
                              }
                            }}
                            disabled={unitOptions.length === 0}
                            className="mt-1.5 w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-sm font-extrabold text-slate-950 placeholder:text-slate-400 tabular-nums focus:border-[#FF5A1F] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between">
                            <label className="block font-bold text-slate-700">
                              Default Batch No. <span className="font-normal text-slate-400">(Auto)</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => void handleAutoBatchCode('SEMI_FINISHED')}
                              className="rounded bg-[#111827] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-slate-800"
                            >
                              Auto
                            </button>
                          </div>
                          <input
                            type="text"
                            value={batchCode}
                            onChange={(e) => setBatchCode(e.target.value.toUpperCase())}
                            placeholder="BATCH-KP-001"
                            className="mt-1.5 w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-extrabold text-slate-950 focus:border-[#FF5A1F] focus:outline-none"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  {mode === 'KITCHEN' && (
                    <p className="text-[11px] font-medium text-slate-500">
                      Production Entry automatically pre-loads <strong>Qty in 1 Batch</strong> and continues sequentially from <strong>Default Batch No.</strong> (e.g. BATCH-KP-001 → BATCH-KP-002).
                    </p>
                  )}

                  {unitOptions.length === 0 && (
                    <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>
                        No active units found in Unit Master for this module. Add units under{' '}
                        <strong>Store &amp; Masters → Unit Master</strong> first.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Optional Raw Ingredients BOM for Kitchen Prep */}
            {mode === 'KITCHEN' && (() => {
              const storeRawOptions = items.filter(
                (i) => i.type === 'RAW_MATERIAL' && !isPackagingConsumable(i.category)
              );
              const totalBatchRawCost = kitchenBomRows.reduce((s, r) => {
                const found = storeRawOptions.find((m) => m.id === r.itemId);
                return found && r.qty > 0 ? s + r.qty * found.unitCost : s;
              }, 0);
              const autoUnitCost =
                factor > 0 && totalBatchRawCost > 0
                  ? Math.round((totalBatchRawCost / factor) * 100) / 100
                  : 0;

              return (
                <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                        3. Raw Ingredients per Batch <span className="font-semibold text-slate-400">(Optional BOM)</span>
                      </h3>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Link raw store groceries per {factor || 1} {issueUnit || 'Unit'} batch to auto-calculate unit cost &amp; load in Production Entry.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={storeRawOptions.length === 0}
                      onClick={() =>
                        updateKitchenBomRows((prev) => {
                          const nextMat =
                            storeRawOptions.find((m) => !prev.some((r) => r.itemId === m.id)) ??
                            storeRawOptions[0];
                          if (!nextMat) return prev;
                          return [...prev, { itemId: nextMat.id, qty: 1, trimLossPct: 0 }];
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border-2 border-slate-300 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-800 hover:border-[#FF5A1F] hover:text-[#FF5A1F] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Raw Ingredient
                    </button>
                  </div>

                  <div className="p-5">
                    {kitchenBomRows.length === 0 ? (
                      <p className="text-[11px] font-medium text-slate-400">
                        Optional: click &ldquo;Add Raw Ingredient&rdquo; if you want to set the recipe now.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-12 items-center gap-2 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <span className="col-span-6">Raw Material (Store)</span>
                          <span className="col-span-4 text-right">
                            Qty per {factor || 1} {issueUnit || 'Unit'} Batch
                          </span>
                          <span className="col-span-2 text-right">Est. Cost</span>
                        </div>
                        {kitchenBomRows.map((row, idx) => {
                          const mat = storeRawOptions.find((m) => m.id === row.itemId);
                          return (
                            <div key={idx} className="grid grid-cols-12 items-center gap-2">
                              <select
                                value={row.itemId}
                                onChange={(e) =>
                                  updateKitchenBomRows((prev) =>
                                    prev.map((r, i) => (i === idx ? { ...r, itemId: e.target.value } : r))
                                  )
                                }
                                className={`col-span-6 h-10 cursor-pointer rounded-xl border-2 border-slate-300 bg-white px-3 text-xs font-extrabold focus:border-[#FF5A1F] focus:outline-none ${
                                  row.itemId ? 'text-slate-950' : 'text-slate-400'
                                }`}
                              >
                                <option value="">Select Raw Material...</option>
                                {storeRawOptions.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name} (₹{m.unitCost}/{m.uom.issueUnit})
                                  </option>
                                ))}
                              </select>
                              <div className="col-span-4 flex h-10 overflow-hidden rounded-xl border-2 border-slate-300 bg-white focus-within:border-[#FF5A1F]">
                                <input
                                  type="number"
                                  min={0.01}
                                  step="any"
                                  placeholder="0"
                                  value={row.qty === 0 ? '' : row.qty}
                                  onChange={(e) =>
                                    updateKitchenBomRows((prev) =>
                                      prev.map((r, i) =>
                                        i === idx ? { ...r, qty: Math.max(0, Number(e.target.value) || 0) } : r
                                      )
                                    )
                                  }
                                  className="w-full px-2.5 text-right text-xs font-extrabold text-slate-950 placeholder:text-slate-400 tabular-nums focus:outline-none"
                                />
                                <span className="flex shrink-0 items-center border-l border-slate-200 bg-slate-50 px-2 text-[11px] font-bold text-slate-600">
                                  {mat?.uom.issueUnit || 'Unit'}
                                </span>
                              </div>
                              <div className="col-span-2 flex items-center justify-end gap-1.5">
                                <span className="text-[11px] font-bold text-slate-700 tabular-nums">
                                  {mat && row.qty > 0 ? `₹${(row.qty * mat.unitCost).toFixed(0)}` : '—'}
                                </span>
                                <button
                                  type="button"
                                  title="Remove ingredient"
                                  onClick={() =>
                                    updateKitchenBomRows((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                        {autoUnitCost > 0 && (
                          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-[11px] font-extrabold text-emerald-900">
                            <span>Auto-Calculated Cost / {issueUnit || 'Unit'}</span>
                            <span className="tabular-nums">₹{autoUnitCost.toFixed(2)}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Cost, Pricing & Opening Stock */}
            <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
              <div className="flex items-center justify-between border-b border-orange-100 bg-orange-50/60 px-5 py-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-orange-950">
                  {mode === 'MENU'
                    ? '3. Pricing, GST & Outlet Stock'
                    : mode === 'KITCHEN'
                      ? '4. Kitchen Cost, GST & Stock'
                      : '4. Cost, GST & Opening Store Stock'}
                </h3>
              </div>
              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
                {type === 'FINISHED_MENU' && (
                  <div>
                    <label className="block font-bold text-[#FF6B2B]">Selling Price (₹)</label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      placeholder="0"
                      value={sellingPrice === 0 ? '' : sellingPrice}
                      onChange={(e) => setSellingPrice(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-xl border border-orange-200 bg-orange-50/40 px-3 py-2 font-bold text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700">
                    {mode === 'MENU'
                      ? `Dish Making Cost (${issueUnit || 'Unit'}) (₹)`
                      : mode === 'KITCHEN'
                        ? `Unit Cost / Prep Rate (${issueUnit || 'Unit'}) (₹)`
                        : `Pur Rate / Cost (${issueUnit || 'Unit'}) (₹)`}
                  </label>
                  {(mode === 'MENU' && menuCompRows.some((r) => r.itemId && r.qty > 0)) ||
                  (mode === 'KITCHEN' && kitchenBomRows.some((r) => r.itemId && r.qty > 0)) ? (
                    <div className="mt-1 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 px-3 py-2 font-extrabold text-emerald-800 tabular-nums">
                      <span>₹{unitCost.toFixed(2)}</span>
                      <span className="text-[10px] font-bold uppercase text-emerald-700">
                        Auto from BOM
                      </span>
                    </div>
                  ) : (
                    <input
                      type="number"
                      min={0}
                      step="any"
                      placeholder="0"
                      value={unitCost === 0 ? '' : unitCost}
                      onChange={(e) => setUnitCost(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  )}
                  {mode === 'KITCHEN' && !kitchenBomRows.some((r) => r.itemId && r.qty > 0) && (
                    <p className="mt-1 text-[10px] font-medium text-slate-400">
                      Optional — auto-updates from real material cost ÷ yield when Production batch completes.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-extrabold text-slate-800">GST % (from GST Master)</label>
                  <select
                    value={gstPct}
                    onChange={(e) => setGstPct(Number(e.target.value))}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-sm font-extrabold text-slate-950 shadow-xs transition hover:border-[#FF5A1F] focus:border-[#FF5A1F] focus:ring-2 focus:ring-orange-500/15 focus:outline-none"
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

                {type !== 'FINISHED_MENU' && (
                  <div>
                    <label className="block font-bold text-slate-700">
                      {mode === 'KITCHEN' ? 'In Kitchen Stock' : 'Opening Stock'} ({issueUnit || 'Unit'})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      placeholder="0"
                      value={storeStock === 0 ? '' : storeStock}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        setStoreStock(val);
                        if (mode === 'KITCHEN') setCounterStock(val);
                      }}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                {type === 'FINISHED_MENU' && (() => {
                  const linkedPrepRows = menuCompRows.filter((r) => {
                    if (!r.itemId || r.qty <= 0) return false;
                    return kitchenPrepCandidates.some((k) => k.id === r.itemId);
                  });
                  const livePrepServings =
                    linkedPrepRows.length > 0
                      ? linkedPrepRows.reduce((minCap, r) => {
                          const prep = kitchenPrepCandidates.find((k) => k.id === r.itemId);
                          if (!prep) return minCap;
                          const avail = prep.counterStock ?? prep.storeStock;
                          return Math.min(minCap, Math.max(0, Math.floor(avail / r.qty)));
                        }, Number.POSITIVE_INFINITY)
                      : null;

                  return (
                    <div>
                      <label className="block font-bold text-slate-700">
                        {livePrepServings !== null
                          ? `Counter Stock (${issueUnit || 'Unit'})`
                          : `Opening / Counter Stock (${issueUnit || 'Unit'})`}
                      </label>
                      {livePrepServings !== null ? (
                        <div className="mt-1 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 px-3 py-2 font-extrabold text-emerald-800 tabular-nums">
                          <span>
                            {Number.isFinite(livePrepServings) ? livePrepServings : 0}{' '}
                            {issueUnit || 'Portions'}
                          </span>
                          <span className="text-[10px] font-bold uppercase text-emerald-700">
                            From Kitchen Stock
                          </span>
                        </div>
                      ) : (
                        <input
                          type="number"
                          min={0}
                          step="any"
                          placeholder="0"
                          value={counterStock === 0 ? '' : counterStock}
                          onChange={(e) => setCounterStock(Math.max(0, Number(e.target.value) || 0))}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                        />
                      )}
                      <p className="mt-1 text-[10px] font-medium text-slate-400">
                        {livePrepServings !== null
                          ? 'Automatically driven by linked Outlet Received Stock on each order.'
                          : 'POS stock tracks directly from this count unless Kitchen Prep items are linked above.'}
                      </p>
                    </div>
                  );
                })()}

                <div>
                  <label className="block font-bold text-slate-700">
                    Reorder Level ({issueUnit || 'Unit'})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    placeholder="0"
                    value={reorderLevel === 0 ? '' : reorderLevel}
                    onChange={(e) => setReorderLevel(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Summary & (for Menu only) Image Upload & Preview Card */}
          <div className="space-y-5">
            <div className="overflow-hidden rounded-none border border-[#E5E7EB] bg-white text-xs">
              <div className="border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  {mode === 'ITEMS'
                    ? 'Item Summary & Save'
                    : mode === 'MENU'
                      ? 'Dish Photo & Preview'
                      : 'Prepared Item Summary & Save'}
                </h3>
              </div>
              <div className="space-y-4 p-5">
                {/* Item Image & Preview commented out for Kitchen Prep (shown on Menu Master only) */}
                {mode === 'MENU' && (
                  imageUrl ? (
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
                  ) : (() => {
                    const matchedSrc = findTitleMatchedArtworkSrc(name);
                    return matchedSrc ? (
                      <div className="space-y-2.5">
                        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
                          <img
                            src={matchedSrc}
                            alt={name}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute bottom-2 left-2 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                            Matched for &ldquo;{name.trim()}&rdquo;
                          </span>
                        </div>
                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-[#FF5A1F] hover:bg-orange-50/40 hover:text-[#FF5A1F]">
                          <ImagePlus className="h-4 w-4 text-slate-500" />
                          <span>Upload Custom Photo (Optional)</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                    ) : (
                      <label className="flex aspect-square w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center transition hover:border-[#FF5A1F] hover:bg-orange-50/30">
                        <ImagePlus className="h-8 w-8 text-slate-400" />
                        <span className="mt-2 text-xs font-extrabold text-slate-700">
                          {mode === 'MENU' ? 'Upload Dish Photo' : 'Upload Item Image'}
                        </span>
                        <span className="mt-1 text-[11px] text-slate-400">
                          PNG or JPG · or enter a dish title to auto-match
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                    );
                  })()
                )}

                {/* Summary Preview */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-[#FF5A1F]" />
                    <p className="truncate font-extrabold text-slate-900">
                      {name.trim() ||
                        (mode === 'MENU'
                          ? 'New Dish Name'
                          : mode === 'KITCHEN'
                            ? 'New Prepared Item'
                            : 'New Raw Material / Item')}
                    </p>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {category} · {mode === 'KITCHEN' ? 'Kitchen Prep' : mode === 'MENU' ? 'Menu Dish' : 'Central Store'}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-2 text-[11px]">
                    <span className="font-semibold text-slate-600">
                      Cost: ₹{unitCost}/{issueUnit || 'Unit'}
                      {mode === 'KITCHEN' ? ` · Stock: ${storeStock}` : ''}
                    </span>
                    {(type === 'FINISHED_MENU' || type === 'SEMI_FINISHED') && sellingPrice > 0 && (
                      <span className="font-extrabold text-[#FF5A1F]">Sell: ₹{sellingPrice}</span>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#FF5A1F] py-3 text-xs font-extrabold text-white shadow-sm shadow-orange-500/20 hover:bg-[#E54D16]"
                >
                  {mode === 'MENU'
                    ? 'Save Menu Dish'
                    : mode === 'KITCHEN'
                      ? 'Save Prepared Item'
                      : 'Save Master Item'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Clean Item Picker Modal Popup for Menu Dish / Combo */}
      {showItemPickerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {pickerRowKey ? 'Change Kitchen Prep Item' : 'Select Kitchen Prep Items'}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {pickerRowKey
                    ? 'Tap any item to replace this row.'
                    : 'Tap one or more cooked Kitchen Prep items for this dish or combo.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowItemPickerModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 border-b border-slate-100 px-5 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickerTab('KITCHEN')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                    pickerTab === 'KITCHEN'
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Kitchen Prep ({kitchenPrepCandidates.length})
                </button>
                {packagingOnlyCandidates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPickerTab('PACKAGING')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                      pickerTab === 'PACKAGING'
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Takeaway Packaging ({packagingOnlyCandidates.length})
                  </button>
                )}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder={
                    pickerTab === 'KITCHEN'
                      ? 'Search Kitchen Prep (Idli, Sambar, Pongal, Biryani, Coffee)...'
                      : 'Search takeaway boxes or cups...'
                  }
                  className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs font-bold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-5">
              {(pickerTab === 'KITCHEN' ? kitchenPrepCandidates : packagingOnlyCandidates)
                .filter((cand) => {
                  const q = pickerSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    cand.name.toLowerCase().includes(q) ||
                    cand.category.toLowerCase().includes(q) ||
                    cand.uom.issueUnit.toLowerCase().includes(q)
                  );
                })
                .map((cand) => {
                  const isChecked = pickerRowKey
                    ? menuCompRows.find((r) => r.key === pickerRowKey)?.itemId === cand.id
                    : pickerDraftIds.includes(cand.id);
                  const liveStock =
                    cand.type === 'SEMI_FINISHED'
                      ? (cand.counterStock ?? cand.storeStock)
                      : cand.storeStock;

                  return (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() => {
                        if (pickerRowKey) {
                          const nextScale = getUnitScale(cand.uom.issueUnit);
                          updateMenuCompRows((prev) =>
                            prev.map((r) =>
                              r.key === pickerRowKey
                                ? {
                                    ...r,
                                    itemId: cand.id,
                                    qty: nextScale.defaultBaseQty,
                                    useSubUnit: nextScale.hasSubUnit,
                                    qtyDraft: undefined,
                                  }
                                : r
                            )
                          );
                          setShowItemPickerModal(false);
                        } else {
                          setPickerDraftIds((prev) =>
                            prev.includes(cand.id)
                              ? prev.filter((id) => id !== cand.id)
                              : [...prev, cand.id]
                          );
                        }
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left transition ${
                        isChecked
                          ? 'border-[#FF5A1F] bg-orange-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <DishArtwork item={cand} className="h-10 w-10 shrink-0 rounded-xl" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-slate-950">{cand.name}</p>
                          <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                            {cand.category} · Stock: {liveStock} {cand.uom.issueUnit}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span className="text-xs font-black text-slate-800 tabular-nums">
                          ₹{cand.unitCost}/{cand.uom.issueUnit}
                        </span>
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                            isChecked
                              ? 'border-[#FF5A1F] bg-[#FF5A1F] text-white'
                              : 'border-slate-300 bg-white text-transparent'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
            </div>

            {!pickerRowKey && (
              <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3.5">
                <span className="text-xs font-bold text-slate-600">
                  {pickerDraftIds.length} item{pickerDraftIds.length === 1 ? '' : 's'} selected
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowItemPickerModal(false)}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateMenuCompRows((prev) => {
                        const existingMap = new Map(prev.map((r) => [r.itemId, r]));
                        return pickerDraftIds
                          .map((id) => {
                            const existing = existingMap.get(id);
                            if (existing) return existing;
                            const found = ingredientCandidates.find((i) => i.id === id);
                            return found ? createRowForCandidate(found) : null;
                          })
                          .filter(
                            (
                              r
                            ): r is {
                              key: string;
                              itemId: string;
                              qty: number;
                              useSubUnit?: boolean;
                              qtyDraft?: string;
                            } => r !== null
                          );
                      });
                      setShowItemPickerModal(false);
                    }}
                    className="rounded-xl bg-[#FF5A1F] px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#E54D16]"
                  >
                    Apply Items ({pickerDraftIds.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      </>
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
                const defaultTarget =
                  targetCandidates.find((t) => t.type === 'SEMI_FINISHED') ?? targetCandidates[0];
                if (defaultTarget) {
                  setBomTargetId(defaultTarget.id);
                  if (defaultTarget.type === 'FINISHED_MENU') {
                    setBomYieldQty(1);
                    setBomExpectedYieldPct(100);
                    const firstPrep = items.find((i) => i.type === 'SEMI_FINISHED');
                    setBomRows(
                      firstPrep ? [{ itemId: firstPrep.id, grossQty: 1, trimLossPct: 0 }] : []
                    );
                  } else {
                    setBomYieldQty(defaultTarget.uom.purchaseToIssueFactor || 20);
                    setBomExpectedYieldPct(96);
                    const firstRaw = items.find(
                      (i) => i.type === 'RAW_MATERIAL' && !isPackagingConsumable(i.category)
                    );
                    setBomRows(
                      firstRaw ? [{ itemId: firstRaw.id, grossQty: 5, trimLossPct: 2 }] : []
                    );
                  }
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
                    {mode === 'MENU' ? 'SAC & Dietary' : 'HSN & Category'}
                  </th>
                  <th className="pb-3">
                    {mode === 'MENU' ? 'Serve Unit & GST' : 'Unit & GST'}
                  </th>
                  <th className="pb-3 text-right">
                    {mode === 'MENU' ? 'Making Cost' : 'Unit Cost'}
                  </th>
                  <th className="pb-3 text-right">
                    {mode === 'ITEMS' ? 'Reorder Level' : 'Selling Price'}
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
                        {mode !== 'ITEMS' && (
                          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                            <DishArtwork item={item} className="h-full w-full" />
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-slate-900">{item.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {mode === 'KITCHEN'
                              ? `${item.sku}${item.batchCode ? ` · ${item.batchCode}` : ''}`
                              : `${item.sku} · ${item.category}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      {mode === 'MENU' ? (
                        <div className="flex flex-col gap-0.5">
                          <span
                            className={`w-fit rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              item.isVeg !== false
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {item.isVeg !== false ? 'Pure Veg' : 'Non-Veg'}
                          </span>
                          {item.hsnCode && (
                            <span className="font-mono text-[10px] text-slate-500">
                              HSN: {item.hsnCode}
                            </span>
                          )}
                        </div>
                      ) : mode === 'KITCHEN' ? (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                          {item.category}
                        </span>
                      ) : (
                        <div className="flex flex-col gap-0.5">
                          <span
                            className={`w-fit rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              isPackagingConsumable(item.category)
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {isPackagingConsumable(item.category)
                              ? 'Packaging & Supplies'
                              : 'Raw Material'}
                          </span>
                          {item.hsnCode && (
                            <span className="font-mono text-[10px] text-slate-500">
                              HSN: {item.hsnCode} · GST {item.gstPct}%
                            </span>
                          )}
                        </div>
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
                          {item.uom.issueUnit} · GST {item.gstPct}%
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right font-semibold text-slate-700 tabular-nums">
                      ₹{item.unitCost.toFixed(2)}/{item.uom.issueUnit}
                    </td>
                    <td className="py-3 text-right font-bold text-slate-900 tabular-nums">
                      {mode === 'ITEMS'
                        ? `${item.reorderLevel} ${item.uom.issueUnit}`
                        : item.sellingPrice
                          ? `₹${item.sellingPrice}`
                          : '—'}
                    </td>
                    <td className="py-3 text-right font-extrabold text-slate-800 tabular-nums">
                      {mode === 'MENU'
                        ? `${getAvailableMenuStock(item, items, boms)} ${item.uom.sellUnit ?? item.uom.issueUnit}`
                        : mode === 'KITCHEN'
                          ? `${item.counterStock ?? item.storeStock} ${item.uom.issueUnit}`
                          : `${item.storeStock} ${item.uom.issueUnit}`}
                    </td>
                    <td className="py-3 text-center">
                      <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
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
                        {mode === 'MENU' && (
                          <button
                            type="button"
                            onClick={() =>
                              void updateMasterItem(item.id, { isBestseller: !item.isBestseller })
                            }
                            title={
                              item.isBestseller
                                ? 'Featured in Customer Tablet Popular tab. Click to remove.'
                                : 'Mark as Popular on Customer Tablet.'
                            }
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-bold transition ${
                              item.isBestseller
                                ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
                                : 'border-slate-200 bg-white text-slate-400 hover:border-amber-200 hover:text-amber-600'
                            }`}
                          >
                            <Star
                              className={`h-3 w-3 ${item.isBestseller ? 'fill-amber-400 text-amber-500' : ''}`}
                            />
                            <span>Popular</span>
                          </button>
                        )}
                      </div>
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
                          onClick={() => openEditModal(item)}
                          title="Edit Item Details, Unit, Rates & Stock"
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
          <div className="flex flex-col justify-between gap-3 rounded-none border border-[#E5E7EB] bg-white px-5 py-3.5 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'ALL', label: `All Recipes (${boms.length})` },
                  {
                    id: 'SEMI_FINISHED',
                    label: `Central Kitchen Prep (${boms.filter((b) => b.targetType === 'SEMI_FINISHED').length})`,
                  },
                  {
                    id: 'FINISHED_MENU',
                    label: `Menu & Combos (${boms.filter((b) => b.targetType === 'FINISHED_MENU').length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setBomTypeFilter(f.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    bomTypeFilter === f.id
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
            const costPerUnit = bom.batchYieldQty > 0 ? totalBatchCost / bom.batchYieldQty : 0;
            const targetItem = items.find((i) => i.id === bom.targetItemId);
            const isMenuRecipe = bom.targetType === 'FINISHED_MENU';

            return (
              <div
                key={bom.id}
                className="rounded-none border border-[#E5E7EB] bg-white p-5"
              >
                <div className="flex items-start justify-between border-b border-slate-100 pb-3.5">
                  <div className="flex items-center gap-3">
                    {targetItem ? (
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
                        <DishArtwork item={targetItem} className="h-full w-full" />
                      </div>
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#FF5A1F]">
                        <Layers className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-slate-900">{bom.targetItemName}</h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isMenuRecipe
                              ? 'bg-orange-50 text-[#FF5A1F]'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {isMenuRecipe ? 'Menu / Combo' : 'CK Kitchen Prep'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {isMenuRecipe ? (
                          <>Per 1 {bom.batchYieldUnit} · Auto-deducts Kitchen Prep &amp; Packaging</>
                        ) : (
                          <>
                            Batch Yield: {bom.batchYieldQty} {bom.batchYieldUnit} · Expected Yield:{' '}
                            <strong className="text-emerald-700">{bom.expectedYieldPct}%</strong>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 text-right">
                    <div>
                      <p className="text-[11px] text-slate-400">
                        Cost / {bom.batchYieldUnit}
                      </p>
                      <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                        ₹{costPerUnit.toFixed(2)}
                      </p>
                      {isMenuRecipe && targetItem?.sellingPrice ? (
                        <span className="text-[11px] font-bold text-[#FF5A1F]">
                          Sell: ₹{targetItem.sellingPrice}
                        </span>
                      ) : null}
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
                  <table className="w-full min-w-[400px] text-left text-xs">
                    <thead>
                      <tr className="text-[11px] font-bold uppercase text-slate-400">
                        <th className="pb-2">{isMenuRecipe ? 'Kitchen Prep / Packaging' : 'Raw Ingredient'}</th>
                        <th className="pb-2 text-right">{isMenuRecipe ? 'Qty Used' : 'Gross Qty'}</th>
                        {!isMenuRecipe && <th className="pb-2 text-right">Trim Loss %</th>}
                        <th className="pb-2 text-right">{isMenuRecipe ? 'Est. Cost' : 'Net Qty'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {bom.ingredients.map((ing) => (
                        <tr key={ing.itemId}>
                          <td className="py-2 font-semibold text-slate-800">{ing.itemName}</td>
                          <td className="py-2 text-right tabular-nums">
                            {ing.grossQty} {ing.unit}
                          </td>
                          {!isMenuRecipe && (
                            <td className="py-2 text-right font-semibold text-rose-600 tabular-nums">
                              {ing.trimLossPct}%
                            </td>
                          )}
                          <td className="py-2 text-right font-bold text-slate-900 tabular-nums">
                            {isMenuRecipe
                              ? `₹${(ing.grossQty * ing.costPerUnit).toFixed(2)}`
                              : `${ing.netQty} ${ing.unit}`}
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
              No BOM recipes match your filter or search query.
            </div>
          )}
        </div>
      )}

      {/* Add BOM Recipe Modal */}
      {showBomModal && (() => {
        const selectedTarget =
          targetCandidates.find((i) => i.id === bomTargetId) ?? targetCandidates[0];
        const isMenuTarget = selectedTarget?.type === 'FINISHED_MENU';
        const eligibleIngredients = isMenuTarget
          ? items.filter(
              (i) => i.type === 'SEMI_FINISHED' || (i.type === 'RAW_MATERIAL' && isPackagingConsumable(i.category))
            )
          : items.filter((i) => i.type === 'RAW_MATERIAL' && !isPackagingConsumable(i.category));
        const modalTotalCost = bomRows.reduce((sum, r) => {
          const found = eligibleIngredients.find((i) => i.id === r.itemId);
          return found && r.grossQty > 0 ? sum + r.grossQty * found.unitCost : sum;
        }, 0);
        const modalUnitCost =
          (isMenuTarget ? 1 : bomYieldQty) > 0
            ? modalTotalCost / (isMenuTarget ? 1 : bomYieldQty)
            : 0;

        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4">
          <form
            onSubmit={handleSaveBom}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Create BOM / Recipe</h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Link Raw Ingredients to Central Kitchen Prep, or Kitchen Prep to Menu Dishes &amp; Combos.
                </p>
              </div>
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
                <label className="block font-extrabold text-slate-800">
                  Target Dish or Kitchen Prep Item
                </label>
                <select
                  value={selectedTarget?.id ?? ''}
                  onChange={(e) => {
                    const nextTarget = targetCandidates.find((t) => t.id === e.target.value);
                    setBomTargetId(e.target.value);
                    if (nextTarget?.type === 'FINISHED_MENU') {
                      setBomYieldQty(1);
                      setBomExpectedYieldPct(100);
                      const firstPrep = items.find((i) => i.type === 'SEMI_FINISHED');
                      setBomRows(
                        firstPrep ? [{ itemId: firstPrep.id, grossQty: 1, trimLossPct: 0 }] : []
                      );
                    } else if (nextTarget) {
                      setBomYieldQty(nextTarget.uom.purchaseToIssueFactor || 20);
                      setBomExpectedYieldPct(96);
                      const firstRaw = items.find(
                        (i) => i.type === 'RAW_MATERIAL' && !isPackagingConsumable(i.category)
                      );
                      setBomRows(
                        firstRaw ? [{ itemId: firstRaw.id, grossQty: 5, trimLossPct: 2 }] : []
                      );
                    }
                  }}
                  className="mt-1.5 w-full cursor-pointer rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-xs font-extrabold text-slate-950 focus:border-[#FF5A1F] focus:outline-none"
                >
                  <optgroup label="Central Kitchen Prep Items (Raw Ingredients)">
                    {targetCandidates
                      .filter((it) => it.type === 'SEMI_FINISHED')
                      .map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.name} ({it.category} · {it.uom.issueUnit})
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Menu Dishes &amp; Combos (Kitchen Prep + Packaging)">
                    {targetCandidates
                      .filter((it) => it.type === 'FINISHED_MENU')
                      .map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.name} ({it.category} · {it.uom.issueUnit})
                        </option>
                      ))}
                  </optgroup>
                </select>
              </div>

              {!isMenuTarget && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700">
                      Batch Yield Qty ({selectedTarget?.uom.issueUnit ?? 'Unit'})
                    </label>
                    <input
                      type="number"
                      min={0.01}
                      step="any"
                      placeholder="0"
                      value={bomYieldQty === 0 ? '' : bomYieldQty}
                      onChange={(e) => setBomYieldQty(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 font-bold text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700">Expected Yield %</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      step="any"
                      placeholder="0"
                      value={bomExpectedYieldPct === 0 ? '' : bomExpectedYieldPct}
                      onChange={(e) => setBomExpectedYieldPct(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 font-bold text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="font-extrabold text-slate-800">
                    {isMenuTarget
                      ? `Items Used per 1 ${selectedTarget?.uom.issueUnit ?? 'Plate'}`
                      : 'Raw Ingredients per Batch'}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextUnused =
                        eligibleIngredients.find((ing) => !bomRows.some((r) => r.itemId === ing.id)) ??
                        eligibleIngredients[0];
                      if (!nextUnused) return;
                      setBomRows((prev) => [
                        ...prev,
                        { itemId: nextUnused.id, grossQty: 1, trimLossPct: 0 },
                      ]);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3 w-3" />
                    Add Item
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-12 items-center gap-2 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <span className={isMenuTarget ? 'col-span-8' : 'col-span-6'}>
                      {isMenuTarget ? 'Kitchen Base / Packaging' : 'Raw Ingredient'}
                    </span>
                    <span className="col-span-3 text-right">
                      {isMenuTarget ? 'Qty / Serving' : 'Batch Qty'}
                    </span>
                    {!isMenuTarget && <span className="col-span-2 text-right">Loss %</span>}
                    <span className="col-span-1" />
                  </div>
                  {bomRows.map((row, idx) => {
                    const selectedIng = eligibleIngredients.find((ing) => ing.id === row.itemId);
                    const ingUnit = selectedIng?.uom.issueUnit ?? '';
                    return (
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
                          className={`rounded-lg border-2 border-slate-300 bg-white px-2.5 py-2 text-xs font-extrabold text-slate-950 focus:border-[#FF5A1F] focus:outline-none ${
                            isMenuTarget ? 'col-span-8' : 'col-span-6'
                          }`}
                        >
                          {eligibleIngredients.map((ing) => (
                            <option key={ing.id} value={ing.id}>
                              {ing.name} (₹{ing.unitCost}/{ing.uom.issueUnit})
                            </option>
                          ))}
                        </select>
                        <div className="col-span-3 flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-[#FF5A1F]">
                          <input
                            type="number"
                            step="any"
                            min={0.01}
                            placeholder="0"
                            value={row.grossQty === 0 ? '' : row.grossQty}
                            onChange={(e) =>
                              setBomRows((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, grossQty: Math.max(0, Number(e.target.value) || 0) } : r
                                )
                              )
                            }
                            title={isMenuTarget ? 'Qty used per serving' : 'Batch Qty'}
                            className="w-full px-2 py-2 text-right font-bold text-slate-900 placeholder:text-slate-400 tabular-nums focus:outline-none"
                          />
                          {ingUnit && (
                            <span className="border-l border-slate-100 bg-slate-50 px-1.5 py-2 text-[10px] font-bold text-slate-500">
                              {ingUnit}
                            </span>
                          )}
                        </div>
                        {!isMenuTarget && (
                          <div className="col-span-2 flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-[#FF5A1F]">
                            <input
                              type="number"
                              step="any"
                              min={0}
                              max={80}
                              placeholder="0"
                              value={row.trimLossPct === 0 ? '' : row.trimLossPct}
                              onChange={(e) =>
                                setBomRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx ? { ...r, trimLossPct: Math.max(0, Number(e.target.value) || 0) } : r
                                  )
                                )
                              }
                              title="Trim / Peeling Loss %"
                              className="w-full px-1.5 py-2 text-right font-bold text-slate-900 placeholder:text-slate-400 tabular-nums focus:outline-none"
                            />
                            <span className="border-l border-slate-100 bg-slate-50 px-1.5 py-2 text-[10px] font-bold text-slate-500">
                              %
                            </span>
                          </div>
                        )}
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
                    );
                  })}
                </div>
              </div>

              {modalTotalCost > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-extrabold text-emerald-950">
                  <span>
                    Cost per 1 {selectedTarget?.uom.issueUnit ?? 'Unit'}
                    {!isMenuTarget && bomYieldQty > 0 && (
                      <span className="ml-1.5 font-semibold text-emerald-700">
                        (₹{modalTotalCost.toFixed(0)} batch ÷ {bomYieldQty}{' '}
                        {selectedTarget?.uom.issueUnit ?? 'Unit'})
                      </span>
                    )}
                  </span>
                  <span className="tabular-nums">₹{modalUnitCost.toFixed(2)}</span>
                </div>
              )}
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
        );
      })()}

      {/* View Full Item Details Modal */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3.5">
                {mode !== 'ITEMS' && (
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
                    <DishArtwork item={viewingItem} className="h-full w-full" />
                  </div>
                )}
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
                    {viewingItem.sku}
                    {viewingItem.batchCode ? ` · Batch: ${viewingItem.batchCode}` : ''} ·{' '}
                    {viewingItem.category} · {viewingItem.type.replace('_', ' ')}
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
                    <th className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">Pur Rate (Cost)</th>
                    <td className="px-4 py-2.5 font-bold text-slate-900 tabular-nums">
                      ₹{viewingItem.unitCost.toFixed(2)} / {viewingItem.uom.issueUnit}
                      {viewingItem.hsnCode ? ` · HSN: ${viewingItem.hsnCode}` : ''}
                    </td>
                  </tr>
                  <tr>
                    <th className="bg-slate-50 px-4 py-2.5 font-bold text-slate-600">
                      Selling Price &amp; GST
                    </th>
                    <td className="px-4 py-2.5 font-bold text-slate-900 tabular-nums">
                      {viewingItem.sellingPrice
                        ? `₹${viewingItem.sellingPrice} (GST ${viewingItem.gstPct}%)`
                        : `Internal Use · GST ${viewingItem.gstPct}%`}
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
                  openEditModal(target);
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

      {/* Edit Item Full Details, Unit Master, Tax & Stock Modal */}
      {editingItem && (() => {
        const editUnitOptions = getUnitOptionsForType(editingItem.type);
        const matchedEditUnit = findMatchingUnitOption(
          editUnitOptions,
          editPurchaseUnit,
          editIssueUnit
        );
        const editServeUnits = Array.from(
          new Set([
            editIssueUnit,
            ...getScopedUnits('FINISHED_MENU')
              .map((u) => u.baseUnit || u.name)
              .filter(Boolean),
          ])
        ).filter(Boolean);
        const currentUnitValue = editIssueUnit || editingItem.uom.issueUnit || 'Unit';
        const fallbackCustomUnitLabel =
          editPurchaseUnit && editPurchaseUnit !== editIssueUnit
            ? `${editPurchaseUnit} (${editIssueUnit})`
            : currentUnitValue;
        const editItemBom =
          editingItem.type === 'FINISHED_MENU'
            ? boms.find((b) => b.targetItemId === editingItem.id)
            : undefined;
        const editUsesKitchenBase = Boolean(
          editItemBom?.ingredients.some(
            (ing) => items.find((i) => i.id === ing.itemId)?.type === 'SEMI_FINISHED'
          )
        );
        const editLiveMenuServings =
          editingItem.type === 'FINISHED_MENU'
            ? getAvailableMenuStock(editingItem, items, boms)
            : 0;

        return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setEditError('');
              const trimmedName = editName.trim();
              const trimmedSku = editSku.trim().toUpperCase();
              if (!trimmedName) {
                setEditError('Item Name is required.');
                return;
              }
              if (!trimmedSku) {
                setEditError('SKU / Item Code is required.');
                return;
              }
              if (!currentUnitValue) {
                setEditError('Please select a Unit from Unit Master.');
                return;
              }
              if (editingItem.type === 'SEMI_FINISHED' && editFactor <= 0) {
                setEditError('Qty in 1 Batch must be greater than 0.');
                return;
              }

              setEditSaving(true);
              const res = await updateMasterItem(editingItem.id, {
                name: trimmedName,
                sku: trimmedSku,
                batchCode: editBatchCode.trim(),
                category: editCategory,
                hsnCode: editHsnCode.trim(),
                defaultSupplierId: editDefaultSupplierId,
                gstPct: editGstPct,
                uom: {
                  purchaseUnit: editPurchaseUnit || currentUnitValue,
                  issueUnit: currentUnitValue,
                  sellUnit:
                    editingItem.type === 'FINISHED_MENU'
                      ? currentUnitValue
                      : editingItem.uom.sellUnit,
                  purchaseToIssueFactor:
                    editingItem.type === 'SEMI_FINISHED'
                      ? editFactor
                      : editFactor > 0
                        ? editFactor
                        : 1,
                },
                unitCost: editCost,
                reorderLevel: editReorderLevel,
                isActive: editIsActive,
                ...(editingItem.type === 'FINISHED_MENU'
                  ? {
                      sellingPrice: editPrice,
                      description: editDescription.trim(),
                      portionSummary: editPortionSummary.trim(),
                      isBestseller: editIsBestseller,
                      imageUrl: editImageUrl,
                    }
                  : {}),
                ...(editingItem.type === 'SEMI_FINISHED'
                  ? {
                      sellingPrice: editPrice > 0 ? editPrice : 0,
                      counterStock: editCounterStock,
                      storeStock: editCounterStock,
                    }
                  : editingItem.type === 'FINISHED_MENU'
                    ? editUsesKitchenBase
                      ? {}
                      : {
                          counterStock: editCounterStock,
                          storeStock: editCounterStock,
                        }
                    : {
                        storeStock: editStoreStock,
                      }),
              });
              setEditSaving(false);
              if (!res.ok) {
                setEditError(res.error ?? 'Failed to save changes.');
                return;
              }
              setEditingItem(null);
            }}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
            {/* Pinned Modal Header */}
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-slate-900">Edit Item</h3>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                    {editingItem.type === 'FINISHED_MENU'
                      ? 'Menu Dish'
                      : editingItem.type === 'SEMI_FINISHED'
                        ? 'Kitchen Prep'
                        : 'Store Item'}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {editingItem.name} ({editingItem.sku})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Responsive Form Body */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 text-xs sm:px-6">
              {editError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              {/* Name & SKU */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-8">
                  <label className="block font-bold text-slate-700">
                    {editingItem.type === 'FINISHED_MENU' ? 'Dish Name *' : 'Item Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block font-bold text-slate-700">
                    {editingItem.type === 'RAW_MATERIAL' ? 'Material Code *' : 'Product Code *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editSku}
                    onChange={(e) => setEditSku(e.target.value.toUpperCase())}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono font-bold text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Category + Supplier / HSN Code / Serving Unit */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-bold text-slate-700">Category</label>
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

                {editingItem.type === 'RAW_MATERIAL' && (
                  <div>
                    <label className="font-bold text-slate-700">Default Supplier</label>
                    <select
                      value={editDefaultSupplierId}
                      onChange={(e) => setEditDefaultSupplierId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                    >
                      <option value="">-- None --</option>
                      {Array.from(
                        new Map(
                          [
                            ...suppliers.filter((s) => s.id === editDefaultSupplierId),
                            ...suppliers.filter((s) => s.isActive),
                          ].map((s) => [s.id, s])
                        ).values()
                      ).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {editingItem.type === 'SEMI_FINISHED' && (
                  <div>
                    <label className="font-bold text-slate-700">HSN Code</label>
                    <input
                      type="text"
                      value={editHsnCode}
                      onChange={(e) => setEditHsnCode(e.target.value)}
                      placeholder="e.g. 1006"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                {editingItem.type === 'FINISHED_MENU' && (
                  <div>
                    <label className="font-bold text-slate-700">Serving Unit (Unit Master)</label>
                    <select
                      value={editIssueUnit}
                      onChange={(e) => {
                        const nextUnit = e.target.value;
                        setEditIssueUnit(nextUnit);
                        setEditPurchaseUnit('Batch');
                        setEditFactor(1);
                      }}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                    >
                      {editServeUnits.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Unit (from Unit Master) + Qty in 1 Batch + Default Batch No. */}
              {editingItem.type !== 'FINISHED_MENU' && (
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/35 p-3.5">
                  <p className="mb-2.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-900">
                    {editingItem.type === 'SEMI_FINISHED'
                      ? 'Measuring Unit & Batch Plan'
                      : 'Unit & Batch Reference'}
                  </p>
                  <div
                    className={`grid grid-cols-1 gap-3 ${
                      editingItem.type === 'SEMI_FINISHED' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                    }`}
                  >
                    <div>
                      <label className="block font-bold text-slate-700">
                        {editingItem.type === 'SEMI_FINISHED'
                          ? 'Measuring Unit'
                          : 'Unit (from Unit Master)'}
                      </label>
                      <select
                        value={matchedEditUnit?.id ?? '__CURRENT__'}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '__CURRENT__') {
                            setEditPurchaseUnit(editingItem.uom.purchaseUnit || editingItem.uom.issueUnit);
                            setEditIssueUnit(editingItem.uom.issueUnit || editingItem.uom.purchaseUnit);
                            if (editingItem.type === 'SEMI_FINISHED') {
                              setEditFactor(
                                editingItem.uom.purchaseToIssueFactor > 0
                                  ? editingItem.uom.purchaseToIssueFactor
                                  : 1
                              );
                            }
                            return;
                          }
                          const found = editUnitOptions.find((o) => o.id === val);
                          if (!found) return;
                          setEditIssueUnit(found.value);
                          setEditPurchaseUnit(found.name);
                          if (editingItem.type === 'SEMI_FINISHED') {
                            setEditFactor(found.factor);
                          }
                        }}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                      >
                        {!matchedEditUnit && (
                          <option value="__CURRENT__">{fallbackCustomUnitLabel}</option>
                        )}
                        {editUnitOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {editingItem.type === 'SEMI_FINISHED' ? (
                      <>
                        <div>
                          <label className="block font-bold text-slate-700">
                            Qty in 1 Batch ({currentUnitValue})
                          </label>
                          <input
                            type="number"
                            min={0.01}
                            step="any"
                            value={editFactor === 0 ? '' : editFactor}
                            onChange={(e) => setEditFactor(Math.max(0, Number(e.target.value) || 0))}
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-slate-900 tabular-nums focus:border-[#FF5A1F] focus:outline-none"
                          />
                        </div>
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <label className="block font-bold text-slate-700">Default Batch No.</label>
                            <button
                              type="button"
                              onClick={() => void handleAutoBatchCode('SEMI_FINISHED', true)}
                              className="rounded bg-[#111827] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-slate-800"
                            >
                              Auto
                            </button>
                          </div>
                          <input
                            type="text"
                            value={editBatchCode}
                            onChange={(e) => setEditBatchCode(e.target.value.toUpperCase())}
                            placeholder="BATCH-KP-001"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono font-bold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                          />
                        </div>
                      </>
                    ) : (
                      <div>
                        <label className="block font-bold text-slate-700">Batch Number (Optional)</label>
                        <input
                          type="text"
                          value={editBatchCode}
                          onChange={(e) => setEditBatchCode(e.target.value.toUpperCase())}
                          placeholder="e.g. BATCH-RM-001"
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono font-semibold text-slate-900 focus:border-[#FF5A1F] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {editingItem.type !== 'SEMI_FINISHED' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="font-bold text-slate-700">
                      {editingItem.type === 'FINISHED_MENU' ? 'SAC / HSN Code' : 'HSN Code'}
                    </label>
                    <input
                      type="text"
                      value={editHsnCode}
                      onChange={(e) => setEditHsnCode(e.target.value)}
                      placeholder={editingItem.type === 'FINISHED_MENU' ? 'e.g. 996331' : 'e.g. 1006'}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700">GST %</label>
                    <select
                      value={editGstPct}
                      onChange={(e) => setEditGstPct(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold"
                    >
                      {Array.from(
                        new Set([
                          editGstPct,
                          ...gstSlabs.filter((g) => g.isActive).map((g) => g.ratePct),
                          0,
                          5,
                          12,
                          18,
                        ])
                      )
                        .sort((a, b) => a - b)
                        .map((r) => (
                          <option key={r} value={r}>
                            {r}%
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              )}

              <div
                className={
                  editingItem.type === 'SEMI_FINISHED'
                    ? 'grid grid-cols-1 gap-3 sm:grid-cols-3'
                    : editingItem.type === 'FINISHED_MENU'
                      ? 'grid grid-cols-2 gap-3'
                      : ''
                }
              >
                <div>
                  <label className="font-bold text-slate-700">
                    {editingItem.type === 'FINISHED_MENU'
                      ? `Making Cost (${currentUnitValue}) (₹)`
                      : editingItem.type === 'SEMI_FINISHED'
                        ? `Prep Rate (${currentUnitValue}) (₹)`
                        : `Pur Rate / Cost (${currentUnitValue}) (₹)`}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={editCost}
                    onChange={(e) => setEditCost(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                  />
                </div>
                {editingItem.type !== 'RAW_MATERIAL' && (
                  <div>
                    <label className="font-bold text-[#FF6B2B]">
                      Selling Price (₹){' '}
                      {editingItem.type === 'SEMI_FINISHED' && (
                        <span className="font-normal text-slate-400">(Opt)</span>
                      )}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={editPrice}
                      onChange={(e) => setEditPrice(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
                {editingItem.type === 'SEMI_FINISHED' && (
                  <div>
                    <label className="font-bold text-slate-700">GST %</label>
                    <select
                      value={editGstPct}
                      onChange={(e) => setEditGstPct(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold"
                    >
                      {Array.from(
                        new Set([
                          editGstPct,
                          ...gstSlabs.filter((g) => g.isActive).map((g) => g.ratePct),
                          0,
                          5,
                          12,
                          18,
                        ])
                      )
                        .sort((a, b) => a - b)
                        .map((r) => (
                          <option key={r} value={r}>
                            {r}%
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {editingItem.type === 'FINISHED_MENU' ? (
                  editUsesKitchenBase ? (
                    <div>
                      <label className="font-bold text-slate-700">
                        Counter Stock ({currentUnitValue})
                      </label>
                      <div className="mt-1 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 px-3 py-2 font-extrabold text-emerald-800 tabular-nums">
                        <span>{editLiveMenuServings}</span>
                        <span className="text-[10px] font-bold uppercase text-emerald-700">
                          From Kitchen Stock
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="font-bold text-slate-700">
                        Counter Stock ({currentUnitValue})
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={editCounterStock}
                        onChange={(e) => setEditCounterStock(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )
                ) : editingItem.type === 'SEMI_FINISHED' ? (
                  <div>
                    <label className="font-bold text-slate-700">
                      In Kitchen Stock ({currentUnitValue})
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editCounterStock}
                      onChange={(e) => setEditCounterStock(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="font-bold text-slate-700">
                      Store Stock ({currentUnitValue})
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editStoreStock}
                      onChange={(e) => setEditStoreStock(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
                <div>
                  <label className="font-bold text-slate-700">
                    Reorder Level ({currentUnitValue})
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={editReorderLevel}
                    onChange={(e) => setEditReorderLevel(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold tabular-nums focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {editingItem.type === 'FINISHED_MENU' && (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="font-bold text-slate-700">Short Menu Description</label>
                      <input
                        type="text"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="Shown on Customer Tablets"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700">Portion / Combo Label</label>
                      <input
                        type="text"
                        value={editPortionSummary}
                        onChange={(e) => setEditPortionSummary(e.target.value)}
                        placeholder="e.g. 2 Pcs + Sambar & Chutney"
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 focus:border-[#FF5A1F] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
                          <DishArtwork
                            item={{ ...editingItem, imageUrl: editImageUrl || undefined }}
                            className="h-full w-full"
                          />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">Dish Photo</p>
                          <p className="text-[10px] text-slate-500">
                            {editImageUrl ? 'Custom photo uploaded' : 'Using auto-matched dish artwork'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:border-[#FF5A1F] hover:text-[#FF5A1F]">
                          <span>{editImageUrl ? 'Change' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(ev) => {
                              const file = ev.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = async () => {
                                if (typeof reader.result !== 'string') return;
                                const dataUrl = reader.result;
                                try {
                                  const uploaded = await uploadImageApi(file.name, dataUrl);
                                  setEditImageUrl(uploaded.url);
                                } catch {
                                  setEditImageUrl(dataUrl);
                                }
                              };
                              reader.readAsDataURL(file);
                            }}
                          />
                        </label>
                        {editImageUrl && (
                          <button
                            type="button"
                            onClick={() => setEditImageUrl('')}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-100"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-amber-200 bg-amber-50/40 px-3 py-2">
                    <div>
                      <p className="font-bold text-slate-800">Popular / Bestseller on Tablets</p>
                      <p className="text-[11px] text-slate-500">
                        Show under Customer Tablet &ldquo;Popular&rdquo; tab
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={editIsBestseller}
                      onChange={(e) => setEditIsBestseller(e.target.checked)}
                      className="h-4 w-4 accent-[#FF5A1F]"
                    />
                  </label>
                </>
              )}

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <div>
                  <p className="font-bold text-slate-800">
                    {editingItem.type === 'FINISHED_MENU'
                      ? 'Active on Customer Tablets & POS'
                      : editingItem.type === 'SEMI_FINISHED'
                        ? 'Active in Central Kitchen & Outlet'
                        : 'Active in Store & Purchasing'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {editingItem.type === 'FINISHED_MENU'
                      ? 'Turn off to temporarily hide from ordering screens'
                      : editingItem.type === 'SEMI_FINISHED'
                        ? 'Turn off to pause this prepared item from production & dispatch'
                        : 'Turn off to hide from new POs & GRN invoices'}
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
            {/* Pinned Responsive Footer */}
            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-end sm:px-6">
              <button
                type="button"
                disabled={editSaving}
                onClick={() => setEditingItem(null)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 sm:w-auto sm:py-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="w-full rounded-xl bg-[#FF5A1F] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#E54D16] disabled:opacity-60 sm:w-auto sm:py-2"
              >
                {editSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
        );
      })()}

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

