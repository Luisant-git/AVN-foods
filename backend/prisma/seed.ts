import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const defaultPasswordHash = await bcrypt.hash('avn@123', 10);

  const roles = [
    {
      role: 'SUPER_ADMIN' as const,
      email: 'ragul@restaurant.in',
      personName: 'Ragul V',
      label: 'Owner / Super Admin',
      shortLabel: 'Owner',
      description: 'Full access across POS, Central Kitchen, Inventory, Masters & Finance.',
    },
    {
      role: 'STOREKEEPER' as const,
      email: 'anand.k@restaurant.in',
      personName: 'Anand K.',
      label: 'Central Storekeeper',
      shortLabel: 'Store',
      description: 'Purchase invoices, vendor GRN, UoM masters, and stock ledger control.',
    },
    {
      role: 'PRODUCTION_SUPERVISOR' as const,
      email: 'murugan.v@restaurant.in',
      personName: 'Chef Murugan',
      label: 'Kitchen Supervisor',
      shortLabel: 'Kitchen',
      description: 'Central kitchen batches, raw material issue, yield variance & counter dispatch.',
    },
    {
      role: 'ACCOUNTS_ADMIN' as const,
      email: 'priya.nair@restaurant.in',
      personName: 'Priya Nair',
      label: 'Accounts & Audit',
      shortLabel: 'Accounts',
      description: 'Vendor settlements, GST ledgers, cost margins, and day-end checks.',
    },
    {
      role: 'POS_CASHIER' as const,
      email: 'divya.s@restaurant.in',
      personName: 'Divya S.',
      label: 'Counter POS',
      shortLabel: 'Counter POS',
      description: 'High-speed counter billing, token generation, KOT & token display.',
    },
    {
      role: 'CUSTOMER_TABLET' as const,
      email: 'tablet@restaurant.in',
      personName: 'Tablet Kiosk',
      label: 'Customer Tablet',
      shortLabel: 'Customer Tablet',
      description: 'Self-service customer ordering kiosk & OTP checkout.',
    },
  ];

  for (const r of roles) {
    await prisma.staffUser.upsert({
      where: { role: r.role },
      update: {
        email: r.email,
        personName: r.personName,
        label: r.label,
        shortLabel: r.shortLabel,
        description: r.description,
      },
      create: {
        ...r,
        passwordHash: defaultPasswordHash,
      },
    });
  }

  const masterItems = [
    {
      id: 'M-01',
      sku: 'FIN-CHAP-01',
      name: 'Chappathi',
      description: 'Soft whole-wheat tawa chappathi cooked fresh from Central Kitchen semi-cooked batch',
      portionSummary: '1 Fresh Whole-Wheat Chappathi',
      type: 'FINISHED_MENU' as const,
      category: 'Individual Foods',
      prepMode: 'CK_DISPATCHED',
      counterStall: 'CK Takeaway & Delivery Counter',
      isActive: true,
      isBestseller: true,
      isVeg: true,
      purchaseUnit: 'Plate',
      issueUnit: 'Plate',
      sellUnit: 'Plate',
      purchaseToIssueFactor: 1,
      storeStock: 0,
      reorderLevel: 10,
      counterStock: 0,
      counterMinThreshold: 10,
      unitCost: 8.0,
      sellingPrice: 45,
      gstPct: 5,
      prepTimeMins: 2,
      artworkKey: 'thali',
    },
    // Central Kitchen Prep Master (Chappathi base)
    {
      id: 'SF-10',
      sku: 'SEMI-CHAP-10',
      name: 'Semi-Cooked Chappathi Trays',
      description: 'Pressed whole-wheat chappathis semi-cooked in Central Kitchen trays ready for outlet tawa finish',
      type: 'SEMI_FINISHED' as const,
      category: 'Steamed Tiffin',
      counterStall: 'CK Hot Bain-Marie',
      isVeg: true,
      purchaseUnit: 'Tray (50 Pcs)',
      issueUnit: 'Pcs',
      sellUnit: 'Pcs',
      purchaseToIssueFactor: 50,
      storeStock: 200,
      reorderLevel: 50,
      counterStock: 100,
      counterMinThreshold: 50,
      unitCost: 8,
      gstPct: 5,
    },
    // Raw Materials
    {
      id: 'RM-01',
      sku: 'RAW-RICE-01',
      name: 'Idli Rice (Parboiled)',
      type: 'RAW_MATERIAL' as const,
      category: 'Groceries',
      isVeg: true,
      purchaseUnit: 'Bag (50 Kg)',
      issueUnit: 'Kg',
      purchaseToIssueFactor: 50,
      storeStock: 240,
      reorderLevel: 100,
      unitCost: 52,
      gstPct: 0,
    },
    {
      id: 'RM-02',
      sku: 'RAW-URAD-02',
      name: 'Whole Urad Dal (Gota)',
      type: 'RAW_MATERIAL' as const,
      category: 'Groceries',
      isVeg: true,
      purchaseUnit: 'Bag (25 Kg)',
      issueUnit: 'Kg',
      purchaseToIssueFactor: 25,
      storeStock: 38,
      reorderLevel: 45,
      unitCost: 132,
      gstPct: 0,
    },
    {
      id: 'RM-03',
      sku: 'RAW-ONION-03',
      name: 'Red Onion (Grade A)',
      type: 'RAW_MATERIAL' as const,
      category: 'Vegetables',
      isVeg: true,
      purchaseUnit: 'Bag (40 Kg)',
      issueUnit: 'Kg',
      purchaseToIssueFactor: 40,
      storeStock: 52,
      reorderLevel: 60,
      unitCost: 34,
      gstPct: 0,
    },
    {
      id: 'SF-10',
      sku: 'SEMI-CHAP-10',
      name: 'Semi-Cooked Chappathi Trays',
      description: 'Pressed whole-wheat chappathis semi-cooked in Central Kitchen trays ready for outlet tawa finish',
      type: 'SEMI_FINISHED' as const,
      category: 'Steamed Tiffin',
      counterStall: 'CK Hot Bain-Marie',
      isVeg: true,
      purchaseUnit: 'Tray (50 Pcs)',
      issueUnit: 'Pcs',
      sellUnit: 'Pcs',
      purchaseToIssueFactor: 50,
      storeStock: 200,
      reorderLevel: 50,
      counterStock: 100,
      counterMinThreshold: 50,
      unitCost: 8,
      gstPct: 5,
    },
    {
      id: 'RM-04',
      sku: 'RAW-TOM-04',
      name: 'Country Tomatoes',
      type: 'RAW_MATERIAL' as const,
      category: 'Vegetables',
      isVeg: true,
      purchaseUnit: 'Crate (25 Kg)',
      issueUnit: 'Kg',
      purchaseToIssueFactor: 25,
      storeStock: 46,
      reorderLevel: 35,
      unitCost: 28,
      gstPct: 0,
    },
    {
      id: 'RM-05',
      sku: 'RAW-GHEE-05',
      name: 'Pure Cow Ghee (Aavin/Milky)',
      type: 'RAW_MATERIAL' as const,
      category: 'Dairy',
      isVeg: true,
      purchaseUnit: 'Tin (15 Kg)',
      issueUnit: 'Kg',
      purchaseToIssueFactor: 15,
      storeStock: 21,
      reorderLevel: 15,
      unitCost: 590,
      gstPct: 12,
    },
    {
      id: 'RM-06',
      sku: 'RAW-PACK-06',
      name: '3-Compartment Bagasse Meal Box',
      type: 'RAW_MATERIAL' as const,
      category: 'Packaging',
      isVeg: true,
      purchaseUnit: 'Carton (500 Pcs)',
      issueUnit: 'Pcs',
      purchaseToIssueFactor: 500,
      storeStock: 1250,
      reorderLevel: 600,
      unitCost: 6.4,
      gstPct: 18,
    },
    {
      id: 'RM-07',
      sku: 'RAW-POT-07',
      name: 'Farm Potatoes (Grade A)',
      type: 'RAW_MATERIAL' as const,
      category: 'Vegetables',
      isVeg: true,
      purchaseUnit: 'Bag (50 Kg)',
      issueUnit: 'Kg',
      purchaseToIssueFactor: 50,
      storeStock: 95,
      reorderLevel: 40,
      unitCost: 32,
      gstPct: 0,
    },
    {
      id: 'RM-08',
      sku: 'RAW-MILK-08',
      name: 'Fresh Farm Full-Cream Milk',
      type: 'RAW_MATERIAL' as const,
      category: 'Dairy',
      isVeg: true,
      purchaseUnit: 'Can (20 L)',
      issueUnit: 'Litre',
      purchaseToIssueFactor: 20,
      storeStock: 36,
      reorderLevel: 20,
      unitCost: 58,
      gstPct: 0,
    },
  ];

  // Clean out legacy non-veg or dine-in demo rows before re-seeding
  const legacyNonVegOrDineIn =
    (await prisma.masterItem.findFirst({
      where: {
        OR: [{ isVeg: false }, { sku: { in: ['FIN-DOSA-01', 'SEMI-BATT-01', 'FIN-CHKN-04'] } }],
      },
    })) ||
    (await prisma.posOrder.findFirst({ where: { orderType: { in: ['DINE_IN', 'SELF_SERVICE'] } } }));
  if (legacyNonVegOrDineIn) {
    await prisma.recipeBom.deleteMany({});
    await prisma.productionBatch.deleteMany({});
    await prisma.posOrder.deleteMany({});
    await prisma.masterCategory.deleteMany({});
  }

  for (const item of masterItems) {
    await prisma.masterItem.upsert({
      where: { id: item.id },
      update: item,
      create: item,
    });
  }

  // Recipe BOMs (100% Pure Veg Centralized Kitchen Raw -> Prep Vessels & Takeaway/Delivery Menu -> CK Lots + Packaging)
  const existingBomCount = await prisma.recipeBom.count();
  if (existingBomCount === 0) {
    const seededBoms = [
      {
        id: 'BOM-02',
        targetItemId: 'M-01',
        targetItemName: 'Chappathi',
        targetType: 'FINISHED_MENU' as const,
        batchYieldQty: 1,
        batchYieldUnit: 'Plate',
        expectedYieldPct: 100,
        ingredients: [
          { itemId: 'SF-10', itemName: 'Semi-Cooked Chappathi Trays', grossQty: 1, unit: 'Pcs', trimLossPct: 0, netQty: 1, costPerUnit: 8 },
        ],
      },
    ];

    for (const b of seededBoms) {
      await prisma.recipeBom.create({
        data: {
          id: b.id,
          targetItemId: b.targetItemId,
          targetItemName: b.targetItemName,
          targetType: b.targetType,
          batchYieldQty: b.batchYieldQty,
          batchYieldUnit: b.batchYieldUnit,
          expectedYieldPct: b.expectedYieldPct,
          ingredients: { create: b.ingredients },
        },
      });
    }
  }

  // Order sequence & initial sample KOT orders
  await prisma.orderSequence.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, lastToken: 105 },
  });

  const existingOrderCount = await prisma.posOrder.count();
  if (existingOrderCount === 0) {
    const sampleCustomers = [
      { phone: '9840112233', name: 'Arjun R' },
      { phone: '9840223344', name: 'Priya N' },
      { phone: '9876543210', name: 'Karthik S' },
    ];
    for (const c of sampleCustomers) {
      await prisma.customer.upsert({
        where: { phone: c.phone },
        update: { name: c.name },
        create: c,
      });
    }

    const sampleOrders = [
      {
        id: 'ORD-105',
        tokenNo: 'T-105',
        customerName: 'Arjun R',
        customerPhone: '9840112233',
        orderType: 'SWIGGY' as const,
        paymentMode: 'UPI' as const,
        status: 'PREPARING' as const,
        cashierName: 'Swiggy Integration',
        subtotal: 200,
        gstTotal: 10,
        grandTotal: 210,
        createdAt: new Date(Date.now() - 3 * 60000),
        items: [
          { itemId: 'M-03', name: 'Veg Dum Biryani Bowl', qty: 1, price: 155, gstPct: 5, isVeg: true },
          { itemId: 'M-09', name: 'Fresh Mint Lemon Cooler (Sealed Bottle)', qty: 1, price: 45, gstPct: 5, isVeg: true },
        ],
      },
      {
        id: 'ORD-104',
        tokenNo: 'T-104',
        customerName: 'Priya N',
        customerPhone: '9840223344',
        orderType: 'TAKEAWAY' as const,
        paymentMode: 'UPI' as const,
        status: 'PREPARING' as const,
        cashierName: 'Self-Service (Priya N)',
        subtotal: 300,
        gstTotal: 15,
        grandTotal: 315,
        createdAt: new Date(Date.now() - 5 * 60000),
        items: [
          { itemId: 'M-06', name: 'Executive Pure Veg Meals Box', qty: 1, price: 165, gstPct: 5, isVeg: true },
          { itemId: 'M-05', name: 'South Indian Tiffin Combo', qty: 1, price: 135, gstPct: 5, isVeg: true },
        ],
      },
      {
        id: 'ORD-103',
        tokenNo: 'T-103',
        orderType: 'ZOMATO' as const,
        paymentMode: 'UPI' as const,
        status: 'PREPARING' as const,
        cashierName: 'Zomato Partner',
        subtotal: 240,
        gstTotal: 12,
        grandTotal: 252,
        createdAt: new Date(Date.now() - 7 * 60000),
        items: [
          { itemId: 'M-02', name: 'Ven Pongal Bowl', qty: 2, price: 85, gstPct: 5, isVeg: true },
          { itemId: 'M-08', name: 'Kumbakonam Filter Coffee (Flask Pack)', qty: 2, price: 35, gstPct: 5, isVeg: true },
        ],
      },
      {
        id: 'ORD-102',
        tokenNo: 'T-102',
        customerName: 'Karthik S',
        customerPhone: '9876543210',
        orderType: 'TAKEAWAY' as const,
        paymentMode: 'UPI' as const,
        status: 'READY' as const,
        cashierName: 'Self-Service (Karthik S)',
        subtotal: 220,
        gstTotal: 11,
        grandTotal: 231,
        createdAt: new Date(Date.now() - 9 * 60000),
        readyAt: new Date(),
        items: [
          { itemId: 'M-01', name: 'Mini Sambar Idli Bowl', qty: 2, price: 75, gstPct: 5, isVeg: true },
          { itemId: 'M-08', name: 'Kumbakonam Filter Coffee (Flask Pack)', qty: 2, price: 35, gstPct: 5, isVeg: true },
        ],
      },
      {
        id: 'ORD-101',
        tokenNo: 'T-101',
        orderType: 'ZAROZ' as const,
        paymentMode: 'CARD' as const,
        status: 'READY' as const,
        cashierName: 'Zaroz Delivery',
        subtotal: 180,
        gstTotal: 9,
        grandTotal: 189,
        createdAt: new Date(Date.now() - 11 * 60000),
        readyAt: new Date(),
        items: [
          { itemId: 'M-04', name: 'Paneer Tikka Pulao Box', qty: 1, price: 180, gstPct: 5, isVeg: true },
        ],
      },
    ];

    for (const o of sampleOrders) {
      const cust = o.customerPhone
        ? await prisma.customer.findUnique({ where: { phone: o.customerPhone } })
        : null;
      await prisma.posOrder.create({
        data: {
          id: o.id,
          tokenNo: o.tokenNo,
          customerId: cust?.id,
          customerName: o.customerName,
          customerPhone: o.customerPhone,
          orderType: o.orderType,
          paymentMode: o.paymentMode,
          status: o.status,
          cashierName: o.cashierName,
          subtotal: o.subtotal,
          gstTotal: o.gstTotal,
          grandTotal: o.grandTotal,
          createdAt: o.createdAt,
          readyAt: o.readyAt,
          items: { create: o.items },
        },
      });
    }
  }

  // Central Kitchen Production Batches (Chappathi batch)
  const existingBatchCount = await prisma.productionBatch.count();
  if (existingBatchCount === 0) {
    await prisma.productionBatch.create({
      data: {
        id: 'B-01',
        batchCode: 'BATCH-CK-2701',
        targetItemId: 'SF-10',
        targetItemName: 'Semi-Cooked Chappathi Trays',
        plannedQty: 100,
        actualOutputQty: 100,
        unit: 'Pcs',
        expectedYieldPct: 100,
        actualYieldPct: 100.0,
        varianceQty: 0,
        varianceFlag: 'OK',
        status: 'DISPATCHED',
        supervisor: 'Chef Murugan',
        startedAt: '06:30 AM',
        dispatchedAt: '07:45 AM',
        counterName: 'Outlet',
      },
    });
  }

  // Procurement Invoices
  const existingPurchaseCount = await prisma.purchaseInvoice.count();
  if (existingPurchaseCount === 0) {
    await prisma.purchaseInvoice.create({
      data: {
        id: 'PO-101',
        invoiceNo: 'INV-KAV-8841',
        supplierName: 'Kaveri Agro & Grains Pvt Ltd',
        supplierGstin: '33AAACK4821M1Z5',
        date: '2026-11-27',
        paymentMode: 'CREDIT',
        paymentStatus: 'PENDING',
        subtotal: 24800,
        gstAmount: 0,
        grandTotal: 24800,
        items: {
          create: [
            { itemId: 'RM-01', itemName: 'Idli Rice (Parboiled)', qty: 300, unit: 'Kg', rate: 52, gstPct: 0, total: 15600 },
            { itemId: 'RM-02', itemName: 'Whole Urad Dal (Gota)', qty: 70, unit: 'Kg', rate: 131.4, gstPct: 0, total: 9200 },
          ],
        },
      },
    });

    await prisma.purchaseInvoice.create({
      data: {
        id: 'PO-102',
        invoiceNo: 'INV-FRM-3920',
        supplierName: 'Nilgiri Fresh Farm Produce',
        supplierGstin: '33AABCN1192D1Z2',
        date: '2026-11-27',
        paymentMode: 'UPI',
        paymentStatus: 'PAID',
        subtotal: 4920,
        gstAmount: 0,
        grandTotal: 4920,
        items: {
          create: [
            { itemId: 'RM-03', itemName: 'Red Onion (Grade A)', qty: 80, unit: 'Kg', rate: 34, gstPct: 0, total: 2720 },
            { itemId: 'RM-04', itemName: 'Country Tomatoes', qty: 78.5, unit: 'Kg', rate: 28, gstPct: 0, total: 2200 },
          ],
        },
      },
    });

    await prisma.purchaseInvoice.create({
      data: {
        id: 'PO-103',
        invoiceNo: 'INV-ECP-5190',
        supplierName: 'EcoPack Sustainable Solutions',
        supplierGstin: '33AADCE9902P1Z8',
        date: '2026-11-26',
        paymentMode: 'CASH',
        paymentStatus: 'PAID',
        subtotal: 9600,
        gstAmount: 1728,
        grandTotal: 11328,
        items: {
          create: [
            { itemId: 'RM-06', itemName: '3-Compartment Bagasse Meal Box', qty: 1500, unit: 'Pcs', rate: 6.4, gstPct: 18, total: 11328 },
          ],
        },
      },
    });
  }

  const existingExpenseCount = await prisma.expenseVoucher.count();
  if (existingExpenseCount === 0) {
    await prisma.expenseVoucher.createMany({
      data: [
        {
          id: 'EXP-01',
          voucherNo: 'VCH-2701',
          date: '2026-11-27',
          category: 'Commercial LPG',
          description: '4 x 19Kg Commercial HP Gas Cylinders refill',
          amount: 7480,
          paymentMode: 'UPI',
          paidBy: 'Anand K.',
          hasReceiptImage: true,
          approvalStatus: 'APPROVED',
        },
        {
          id: 'EXP-02',
          voucherNo: 'VCH-2702',
          date: '2026-11-27',
          category: 'Water Tanker',
          description: '12,000L RO Kitchen Utility Water Tanker',
          amount: 1600,
          paymentMode: 'CASH',
          paidBy: 'Anand K.',
          hasReceiptImage: true,
          approvalStatus: 'APPROVED',
        },
        {
          id: 'EXP-03',
          voucherNo: 'VCH-2703',
          date: '2026-11-27',
          category: 'Housekeeping',
          description: 'Food-grade sanitizer, scrubbers & floor disinfectant',
          amount: 1240,
          paymentMode: 'CASH',
          paidBy: 'Priya Nair',
          hasReceiptImage: true,
          approvalStatus: 'APPROVED',
        },
        {
          id: 'EXP-04',
          voucherNo: 'VCH-2704',
          date: '2026-11-26',
          category: 'Electricity / EB',
          description: 'Daily prorated commercial EB meter accrual',
          amount: 2150,
          paymentMode: 'BANK',
          paidBy: 'Priya Nair',
          hasReceiptImage: true,
          approvalStatus: 'APPROVED',
        },
        {
          id: 'EXP-05',
          voucherNo: 'VCH-2705',
          date: '2026-11-26',
          category: 'Equipment Maintenance',
          description: 'Wet grinder belt replacement & motor service',
          amount: 950,
          paymentMode: 'UPI',
          paidBy: 'Chef Murugan',
          hasReceiptImage: false,
          approvalStatus: 'PENDING',
        },
      ],
    });
  }

  // Categories, Units & GST Slabs Masters (100% Pure Veg, Combos & Individual Foods, Centralized Kitchen)
  if ((await prisma.masterCategory.count()) === 0) {
    await prisma.masterCategory.createMany({
      data: [
        { id: 'CAT-M1', name: 'Individual Foods', scope: 'MENU', description: 'Single Pure Veg dishes packed for Takeaway & Online Delivery' },
        { id: 'CAT-M2', name: 'Combos', scope: 'MENU', description: 'Complete Pure Veg combo boxes & thali meal parcels' },
        { id: 'CAT-M3', name: 'Beverages', scope: 'MENU', description: 'Thermal-flask coffee & sealed chilled cooler bottles' },
        { id: 'CAT-M4', name: 'Extras', scope: 'MENU', description: 'Single portion add-ons, extra idlis, chutney, sambar & ghee cups' },
        { id: 'CAT-K1', name: 'Steamed Tiffin', scope: 'KITCHEN', description: 'Steamed mini idlis & tiffin trays' },
        { id: 'CAT-K2', name: 'Bulk Tiffin', scope: 'KITCHEN', description: 'Ven pongal & khichdi thermal vessels' },
        { id: 'CAT-K3', name: 'Bulk Meals', scope: 'KITCHEN', description: 'Pure Veg rice, rasam & daily poriyal meal vessels' },
        { id: 'CAT-K4', name: 'Bulk Biryani', scope: 'KITCHEN', description: 'Pure Veg dum biryani handis & paneer pulao vessels' },
        { id: 'CAT-K5', name: 'Gravies', scope: 'KITCHEN', description: 'Sambar, veg kurma & pure veg base curries' },
        { id: 'CAT-K6', name: 'Chutneys', scope: 'KITCHEN', description: 'Coconut & kara chutney tubs' },
        { id: 'CAT-K7', name: 'Beverage Cans', scope: 'KITCHEN', description: 'Brewed coffee flasks & chilled cooler cans' },
        { id: 'CAT-R1', name: 'Groceries', scope: 'RAW_MATERIAL', description: 'Rice, dal, grains, oil & dry provisions' },
        { id: 'CAT-R2', name: 'Vegetables', scope: 'RAW_MATERIAL', description: 'Onions, tomatoes, potatoes & greens' },
        { id: 'CAT-R3', name: 'Dairy', scope: 'RAW_MATERIAL', description: 'Cow ghee, curd & fresh milk' },
        { id: 'CAT-R4', name: 'Spices', scope: 'RAW_MATERIAL', description: 'Whole spices, powders & seasonings' },
        { id: 'CAT-P1', name: 'Packaging', scope: 'PACKAGING', description: 'Takeaway & delivery eco meal boxes, containers & lids' },
        { id: 'CAT-P2', name: 'Packaging & Consumables', scope: 'PACKAGING', description: 'Delivery bags, spoons, tissues & cleaning supplies' },
      ],
    });
  }

  if ((await prisma.masterUnit.count()) === 0) {
    await prisma.masterUnit.createMany({
      data: [
        { id: 'UOM-1', name: 'Bag (50 Kg)', baseUnit: 'Kg', conversionFactor: 50, scope: 'STORE' },
        { id: 'UOM-2', name: 'Bag (25 Kg)', baseUnit: 'Kg', conversionFactor: 25, scope: 'STORE' },
        { id: 'UOM-3', name: 'Crate (25 Kg)', baseUnit: 'Kg', conversionFactor: 25, scope: 'STORE' },
        { id: 'UOM-4', name: 'Tin (15 Kg)', baseUnit: 'Kg', conversionFactor: 15, scope: 'STORE' },
        { id: 'UOM-5', name: 'Can (20 L)', baseUnit: 'Litre', conversionFactor: 20, scope: 'STORE' },
        { id: 'UOM-6', name: 'Carton (500 Pcs)', baseUnit: 'Pcs', conversionFactor: 500, scope: 'STORE' },
        { id: 'UOM-7', name: 'Tray (50 Pcs)', baseUnit: 'Pcs', conversionFactor: 50, scope: 'KITCHEN' },
        { id: 'UOM-8', name: 'Vessel (20 L)', baseUnit: 'Litre', conversionFactor: 20, scope: 'KITCHEN' },
        { id: 'UOM-9', name: 'Vessel (20 Kg)', baseUnit: 'Kg', conversionFactor: 20, scope: 'KITCHEN' },
        { id: 'UOM-10', name: 'Tub (10 Kg)', baseUnit: 'Kg', conversionFactor: 10, scope: 'KITCHEN' },
        { id: 'UOM-11', name: 'Handi (25 Kg)', baseUnit: 'Kg', conversionFactor: 25, scope: 'KITCHEN' },
        { id: 'UOM-12', name: 'Flask (10 L)', baseUnit: 'Litre', conversionFactor: 10, scope: 'KITCHEN' },
        { id: 'UOM-13', name: 'Plate', baseUnit: 'Plate', conversionFactor: 1, scope: 'MENU' },
        { id: 'UOM-14', name: 'Bowl', baseUnit: 'Bowl', conversionFactor: 1, scope: 'MENU' },
        { id: 'UOM-15', name: 'Meal', baseUnit: 'Meal', conversionFactor: 1, scope: 'MENU' },
        { id: 'UOM-16', name: 'Box', baseUnit: 'Box', conversionFactor: 1, scope: 'MENU' },
        { id: 'UOM-17', name: 'Cup', baseUnit: 'Cup', conversionFactor: 1, scope: 'MENU' },
        { id: 'UOM-18', name: 'Glass', baseUnit: 'Glass', conversionFactor: 1, scope: 'MENU' },
      ],
    });
  }

  if ((await prisma.masterGstSlab.count()) === 0) {
    await prisma.masterGstSlab.createMany({
      data: [
        { id: 'GST-0', label: '0% · Exempt / Unprocessed Grains & Produce', ratePct: 0, hsnSacCode: '1006', appliesTo: 'RAW_MATERIAL' },
        { id: 'GST-5', label: '5% · Restaurant Food & Beverage Service', ratePct: 5, hsnSacCode: '996331', appliesTo: 'MENU' },
        { id: 'GST-12', label: '12% · Ghee, Butter & Processed Foods', ratePct: 12, hsnSacCode: '0405', appliesTo: 'RAW_MATERIAL' },
        { id: 'GST-18', label: '18% · Packaging Boxes & Consumables', ratePct: 18, hsnSacCode: '3923', appliesTo: 'PACKAGING' },
      ],
    });
  }

  console.log('Seeded AVN-foods PostgreSQL database cleanly.');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

