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
      label: 'POS Cashier',
      shortLabel: 'Cashier',
      description: 'High-speed counter billing, token generation, KOT & customer tablet handoff.',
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
      sku: 'FIN-DOSA-01',
      name: 'Ghee Roast Masala Dosa',
      description: 'Crispy golden roast dosa with pure cow ghee, potato masala & 3 fresh chutneys',
      portionSummary: '1 Dosa + Masala + Sambar & 3 Chutneys',
      type: 'FINISHED_MENU' as const,
      category: 'Tiffin',
      counterStall: 'South Tiffin Counter',
      isBestseller: true,
      isVeg: true,
      purchaseUnit: 'Batch',
      issueUnit: 'Plate',
      sellUnit: 'Plate',
      purchaseToIssueFactor: 1,
      storeStock: 64,
      reorderLevel: 20,
      counterStock: 42,
      counterMinThreshold: 25,
      unitCost: 29.5,
      sellingPrice: 95,
      gstPct: 5,
      prepTimeMins: 4,
      artworkKey: 'dosa',
      spiceOptions: ['Classic', 'Podi Roast', 'Extra Crisp'],
      addons: [
        { id: 'ad-ghee', name: 'Extra Cow Ghee', price: 20 },
        { id: 'ad-gravy-dosa', name: 'Extra Sambar / Gravy', price: 25 },
        { id: 'ad-vada', name: 'Extra 1 Medu Vada', price: 25 },
      ],
    },
    {
      id: 'M-02',
      sku: 'FIN-IDLI-02',
      name: 'Mini Idli & Medu Vada Combo',
      description: 'Steamed fluffy button idlis tossed with sambar, paired with crispy medu vada',
      portionSummary: '8 Mini Idlis + 1 Medu Vada + Sambar & Chutney',
      type: 'FINISHED_MENU' as const,
      category: 'Tiffin',
      counterStall: 'South Tiffin Counter',
      isBestseller: true,
      isVeg: true,
      purchaseUnit: 'Batch',
      issueUnit: 'Plate',
      sellUnit: 'Plate',
      purchaseToIssueFactor: 1,
      storeStock: 78,
      reorderLevel: 25,
      counterStock: 56,
      counterMinThreshold: 30,
      unitCost: 22.0,
      sellingPrice: 75,
      gstPct: 5,
      prepTimeMins: 3,
      artworkKey: 'idli',
      spiceOptions: ['Regular Sambar', 'Ghee Podi Toss'],
      addons: [
        { id: 'ad-extra-idli', name: 'Extra 1 Idli', price: 20 },
        { id: 'ad-extra-gravy', name: 'Extra Sambar / Gravy', price: 25 },
        { id: 'ad-chutney', name: 'Extra Kara Chutney', price: 15 },
      ],
    },
    {
      id: 'M-03',
      sku: 'FIN-MEAL-03',
      name: 'Executive South Indian Thali',
      description: 'Steamed ponni rice, sambar, rasam, poriyal, kootu, curd, appalam & sweet',
      portionSummary: 'Rice + Sambar + Rasam + 2 Veg Sides + Curd + 1 Sweet',
      type: 'FINISHED_MENU' as const,
      category: 'Meals',
      counterStall: 'Main Meals Counter',
      isBestseller: true,
      isVeg: true,
      purchaseUnit: 'Batch',
      issueUnit: 'Meal',
      sellUnit: 'Meal',
      purchaseToIssueFactor: 1,
      storeStock: 48,
      reorderLevel: 20,
      counterStock: 18,
      counterMinThreshold: 25,
      unitCost: 54.0,
      sellingPrice: 165,
      gstPct: 5,
      prepTimeMins: 5,
      artworkKey: 'thali',
      spiceOptions: ['Standard Meal', 'No Onion/Garlic'],
      addons: [
        { id: 'ad-meal-gravy', name: 'Extra Sambar / Gravy Cup', price: 25 },
        { id: 'ad-sweet', name: 'Extra Gulab Jamun', price: 25 },
        { id: 'ad-buttermilk', name: 'Spiced Buttermilk', price: 30 },
      ],
    },
    {
      id: 'M-04',
      sku: 'FIN-CHKN-04',
      name: 'Chettinad Chicken Biryani Bowl',
      description: 'Aromatic seeraga samba chicken biryani served hot with onion raita & salna',
      portionSummary: '1 Full Bowl (450g) + 3 Chicken Pcs + Raita & Salna',
      type: 'FINISHED_MENU' as const,
      category: 'Combos',
      counterStall: 'Biryani & Grill Box',
      isBestseller: true,
      isVeg: false,
      purchaseUnit: 'Batch',
      issueUnit: 'Bowl',
      sellUnit: 'Bowl',
      purchaseToIssueFactor: 1,
      storeStock: 35,
      reorderLevel: 15,
      counterStock: 29,
      counterMinThreshold: 20,
      unitCost: 78.0,
      sellingPrice: 220,
      gstPct: 5,
      prepTimeMins: 4,
      artworkKey: 'biryani',
      spiceOptions: ['Medium Spice', 'Chettinad Hot'],
      addons: [
        { id: 'ad-salna', name: 'Extra Chicken Gravy / Salna', price: 40 },
        { id: 'ad-egg', name: 'Boiled Masala Egg', price: 25 },
        { id: 'ad-chkn', name: '2 Pcs Chicken 65', price: 65 },
      ],
    },
    {
      id: 'M-05',
      sku: 'FIN-PANR-05',
      name: 'Paneer Tikka Pulao Box',
      description: 'Char-grilled malai paneer cubes over fragrant jeera pulao with mint dip',
      portionSummary: '1 Box (400g) + 5 Paneer Cubes + Mint Dip',
      type: 'FINISHED_MENU' as const,
      category: 'Combos',
      counterStall: 'Biryani & Grill Box',
      isBestseller: false,
      isVeg: true,
      purchaseUnit: 'Batch',
      issueUnit: 'Box',
      sellUnit: 'Box',
      purchaseToIssueFactor: 1,
      storeStock: 30,
      reorderLevel: 12,
      counterStock: 24,
      counterMinThreshold: 15,
      unitCost: 62.0,
      sellingPrice: 180,
      gstPct: 5,
      prepTimeMins: 4,
      artworkKey: 'paneer',
      spiceOptions: ['Mild', 'Smoky Spicy'],
      addons: [{ id: 'ad-dip', name: 'Extra Mint Mayo Dip', price: 20 }],
    },
    {
      id: 'M-06',
      sku: 'FIN-PONG-06',
      name: 'Ven Pongal & Coconut Chutney',
      description: 'Slow-simmered ghee & black pepper pongal served with fresh coconut chutney',
      portionSummary: '1 Bowl (300g) + Sambar & Coconut Chutney',
      type: 'FINISHED_MENU' as const,
      category: 'Tiffin',
      counterStall: 'South Tiffin Counter',
      isBestseller: false,
      isVeg: true,
      purchaseUnit: 'Batch',
      issueUnit: 'Plate',
      sellUnit: 'Plate',
      purchaseToIssueFactor: 1,
      storeStock: 40,
      reorderLevel: 15,
      counterStock: 11,
      counterMinThreshold: 18,
      unitCost: 19.0,
      sellingPrice: 65,
      gstPct: 5,
      prepTimeMins: 2,
      artworkKey: 'pongal',
      spiceOptions: ['Classic Pepper Ghee'],
      addons: [{ id: 'ad-vada2', name: 'Add 1 Medu Vada', price: 30 }],
    },
    {
      id: 'M-07',
      sku: 'FIN-COFF-07',
      name: 'Kumbakonam Filter Coffee',
      description: 'Freshly brewed degree decoction with frothy farm milk in traditional brass cup',
      portionSummary: '1 Brass Cup (150 ml)',
      type: 'FINISHED_MENU' as const,
      category: 'Beverages',
      counterStall: 'Beverage Bar',
      isBestseller: true,
      isVeg: true,
      purchaseUnit: 'Litre',
      issueUnit: 'Cup',
      sellUnit: 'Cup',
      purchaseToIssueFactor: 8,
      storeStock: 110,
      reorderLevel: 30,
      counterStock: 88,
      counterMinThreshold: 40,
      unitCost: 9.5,
      sellingPrice: 35,
      gstPct: 5,
      prepTimeMins: 1,
      artworkKey: 'coffee',
      spiceOptions: ['Regular Sugar', 'Less Sugar', 'No Sugar'],
    },
    {
      id: 'M-08',
      sku: 'FIN-LIME-08',
      name: 'Fresh Mint Lemon Cooler',
      description: 'Chilled hand-pressed lime cooler infused with garden mint & rock salt',
      portionSummary: '1 Tall Glass (300 ml)',
      type: 'FINISHED_MENU' as const,
      category: 'Beverages',
      counterStall: 'Beverage Bar',
      isBestseller: false,
      isVeg: true,
      purchaseUnit: 'Litre',
      issueUnit: 'Glass',
      sellUnit: 'Glass',
      purchaseToIssueFactor: 4,
      storeStock: 55,
      reorderLevel: 20,
      counterStock: 36,
      counterMinThreshold: 20,
      unitCost: 11.0,
      sellingPrice: 45,
      gstPct: 5,
      prepTimeMins: 2,
      artworkKey: 'cooler',
      spiceOptions: ['Sweet & Salt', 'Masala Mint'],
    },
    // Semi-Finished
    {
      id: 'SF-01',
      sku: 'SEMI-BATT-01',
      name: 'Fermented Idli / Dosa Batter',
      type: 'SEMI_FINISHED' as const,
      category: 'Batters',
      isVeg: true,
      purchaseUnit: 'Tub (25 Kg)',
      issueUnit: 'Kg',
      sellUnit: 'Kg',
      purchaseToIssueFactor: 25,
      storeStock: 68,
      reorderLevel: 30,
      unitCost: 42,
      gstPct: 0,
    },
    {
      id: 'SF-02',
      sku: 'SEMI-SAMB-02',
      name: 'Tiffin Sambar Base Gravy',
      type: 'SEMI_FINISHED' as const,
      category: 'Gravies',
      isVeg: true,
      purchaseUnit: 'Vessel (20 L)',
      issueUnit: 'Litre',
      sellUnit: 'Litre',
      purchaseToIssueFactor: 20,
      storeStock: 44,
      reorderLevel: 20,
      unitCost: 58,
      gstPct: 0,
    },
    {
      id: 'SF-03',
      sku: 'SEMI-CHTN-03',
      name: 'Fresh Coconut Chutney Paste',
      type: 'SEMI_FINISHED' as const,
      category: 'Sauces',
      isVeg: true,
      purchaseUnit: 'Tub (10 Kg)',
      issueUnit: 'Kg',
      sellUnit: 'Kg',
      purchaseToIssueFactor: 10,
      storeStock: 16,
      reorderLevel: 12,
      unitCost: 85,
      gstPct: 0,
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
  ];

  for (const item of masterItems) {
    await prisma.masterItem.upsert({
      where: { id: item.id },
      update: item,
      create: item,
    });
  }

  // Recipe BOMs
  const existingBomCount = await prisma.recipeBom.count();
  if (existingBomCount === 0) {
    await prisma.recipeBom.create({
      data: {
        id: 'BOM-01',
        targetItemId: 'SF-01',
        targetItemName: 'Fermented Idli / Dosa Batter',
        targetType: 'SEMI_FINISHED',
        batchYieldQty: 50,
        batchYieldUnit: 'Kg',
        expectedYieldPct: 96,
        ingredients: {
          create: [
            { itemId: 'RM-01', itemName: 'Idli Rice (Parboiled)', grossQty: 28, unit: 'Kg', trimLossPct: 2, netQty: 27.44, costPerUnit: 52 },
            { itemId: 'RM-02', itemName: 'Whole Urad Dal (Gota)', grossQty: 7, unit: 'Kg', trimLossPct: 1, netQty: 6.93, costPerUnit: 132 },
          ],
        },
      },
    });

    await prisma.recipeBom.create({
      data: {
        id: 'BOM-02',
        targetItemId: 'M-01',
        targetItemName: 'Ghee Roast Masala Dosa',
        targetType: 'FINISHED_MENU',
        batchYieldQty: 100,
        batchYieldUnit: 'Plates',
        expectedYieldPct: 95,
        ingredients: {
          create: [
            { itemId: 'SF-01', itemName: 'Fermented Idli / Dosa Batter', grossQty: 18, unit: 'Kg', trimLossPct: 3, netQty: 17.46, costPerUnit: 42 },
            { itemId: 'RM-03', itemName: 'Red Onion (Grade A)', grossQty: 8, unit: 'Kg', trimLossPct: 14, netQty: 6.88, costPerUnit: 34 },
            { itemId: 'RM-05', itemName: 'Pure Cow Ghee', grossQty: 2.2, unit: 'Kg', trimLossPct: 2, netQty: 2.15, costPerUnit: 590 },
            { itemId: 'SF-02', itemName: 'Tiffin Sambar Base Gravy', grossQty: 12, unit: 'Litre', trimLossPct: 4, netQty: 11.52, costPerUnit: 58 },
          ],
        },
      },
    });

    await prisma.recipeBom.create({
      data: {
        id: 'BOM-03',
        targetItemId: 'M-03',
        targetItemName: 'Executive South Indian Thali',
        targetType: 'FINISHED_MENU',
        batchYieldQty: 60,
        batchYieldUnit: 'Meals',
        expectedYieldPct: 94,
        ingredients: {
          create: [
            { itemId: 'RM-01', itemName: 'Ponni / Idli Rice', grossQty: 12, unit: 'Kg', trimLossPct: 2, netQty: 11.76, costPerUnit: 52 },
            { itemId: 'SF-02', itemName: 'Tiffin Sambar Base Gravy', grossQty: 15, unit: 'Litre', trimLossPct: 3, netQty: 14.55, costPerUnit: 58 },
            { itemId: 'RM-04', itemName: 'Country Tomatoes', grossQty: 6, unit: 'Kg', trimLossPct: 10, netQty: 5.4, costPerUnit: 28 },
            { itemId: 'RM-06', itemName: '3-Compartment Meal Box', grossQty: 60, unit: 'Pcs', trimLossPct: 0, netQty: 60, costPerUnit: 6.4 },
          ],
        },
      },
    });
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
        orderType: 'TAKEAWAY' as const,
        paymentMode: 'UPI' as const,
        status: 'PREPARING' as const,
        cashierName: 'Self-Service (Arjun R)',
        subtotal: 265,
        gstTotal: 13.25,
        grandTotal: 278.25,
        createdAt: new Date(Date.now() - 3 * 60000),
        items: [
          { itemId: 'M-04', name: 'Chettinad Chicken Biryani Bowl', qty: 1, price: 220, gstPct: 5, isVeg: false },
          { itemId: 'M-08', name: 'Fresh Mint Lemon Cooler', qty: 1, price: 45, gstPct: 5, isVeg: true },
        ],
      },
      {
        id: 'ORD-104',
        tokenNo: 'T-104',
        customerName: 'Priya N',
        customerPhone: '9840223344',
        orderType: 'DINE_IN' as const,
        paymentMode: 'UPI' as const,
        status: 'PREPARING' as const,
        cashierName: 'Ragul V',
        subtotal: 405,
        gstTotal: 20.25,
        grandTotal: 425.25,
        createdAt: new Date(Date.now() - 5 * 60000),
        items: [
          { itemId: 'M-03', name: 'Executive South Indian Thali', qty: 2, price: 165, gstPct: 5, isVeg: true },
          { itemId: 'M-02', name: 'Mini Idli & Medu Vada Combo', qty: 1, price: 75, gstPct: 5, isVeg: true },
        ],
      },
      {
        id: 'ORD-103',
        tokenNo: 'T-103',
        orderType: 'DINE_IN' as const,
        paymentMode: 'CASH' as const,
        status: 'PREPARING' as const,
        cashierName: 'Ragul V',
        subtotal: 200,
        gstTotal: 10,
        grandTotal: 210,
        createdAt: new Date(Date.now() - 7 * 60000),
        items: [
          { itemId: 'M-06', name: 'Ven Pongal & Coconut Chutney', qty: 2, price: 65, gstPct: 5, isVeg: true },
          { itemId: 'M-07', name: 'Kumbakonam Filter Coffee', qty: 2, price: 35, gstPct: 5, isVeg: true },
        ],
      },
      {
        id: 'ORD-102',
        tokenNo: 'T-102',
        customerName: 'Karthik S',
        customerPhone: '9876543210',
        orderType: 'DINE_IN' as const,
        paymentMode: 'UPI' as const,
        status: 'READY' as const,
        cashierName: 'Self-Service (Karthik S)',
        subtotal: 260,
        gstTotal: 13,
        grandTotal: 273,
        createdAt: new Date(Date.now() - 9 * 60000),
        readyAt: new Date(),
        items: [
          { itemId: 'M-01', name: 'Ghee Roast Masala Dosa', qty: 2, price: 95, gstPct: 5, isVeg: true },
          { itemId: 'M-07', name: 'Kumbakonam Filter Coffee', qty: 2, price: 35, gstPct: 5, isVeg: true },
        ],
      },
      {
        id: 'ORD-101',
        tokenNo: 'T-101',
        orderType: 'TAKEAWAY' as const,
        paymentMode: 'CARD' as const,
        status: 'READY' as const,
        cashierName: 'Ragul V',
        subtotal: 180,
        gstTotal: 9,
        grandTotal: 189,
        createdAt: new Date(Date.now() - 11 * 60000),
        readyAt: new Date(),
        items: [
          { itemId: 'M-05', name: 'Paneer Tikka Pulao Box', qty: 1, price: 180, gstPct: 5, isVeg: true },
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

  // Central Kitchen Production Batches
  const existingBatchCount = await prisma.productionBatch.count();
  if (existingBatchCount === 0) {
    await prisma.productionBatch.create({
      data: {
        id: 'B-01',
        batchCode: 'BATCH-CK-2701',
        targetItemId: 'M-01',
        targetItemName: 'Ghee Roast Masala Dosa',
        plannedQty: 120,
        actualOutputQty: 116,
        unit: 'Plates',
        expectedYieldPct: 95,
        actualYieldPct: 92.8,
        varianceQty: -4,
        varianceFlag: 'OK',
        status: 'DISPATCHED',
        supervisor: 'Chef Murugan',
        startedAt: '06:15 AM',
        dispatchedAt: '07:45 AM',
        counterName: 'South Tiffin Counter',
        issuedMaterials: {
          create: [
            { itemId: 'SF-01', itemName: 'Fermented Batter', unit: 'Kg', grossWeight: 21.5, trimWastage: 0.7, netConsumed: 20.8, cost: 873.6 },
            { itemId: 'RM-03', itemName: 'Red Onion (Grade A)', unit: 'Kg', grossWeight: 9.6, trimWastage: 1.4, netConsumed: 8.2, cost: 326.4 },
            { itemId: 'RM-05', itemName: 'Pure Cow Ghee', unit: 'Kg', grossWeight: 2.6, trimWastage: 0.05, netConsumed: 2.55, cost: 1534 },
          ],
        },
      },
    });

    await prisma.productionBatch.create({
      data: {
        id: 'B-02',
        batchCode: 'BATCH-CK-2702',
        targetItemId: 'M-03',
        targetItemName: 'Executive South Indian Thali',
        plannedQty: 100,
        actualOutputQty: 86,
        unit: 'Meals',
        expectedYieldPct: 94,
        actualYieldPct: 81.9,
        varianceQty: -14,
        varianceFlag: 'CRITICAL',
        status: 'COMPLETED',
        supervisor: 'Chef Murugan',
        startedAt: '10:30 AM',
        counterName: 'Main Meals Counter',
        issuedMaterials: {
          create: [
            { itemId: 'RM-01', itemName: 'Idli / Ponni Rice', unit: 'Kg', grossWeight: 20.0, trimWastage: 1.6, netConsumed: 18.4, cost: 1040 },
            { itemId: 'SF-02', itemName: 'Tiffin Sambar Base', unit: 'Litre', grossWeight: 25.0, trimWastage: 2.1, netConsumed: 22.9, cost: 1450 },
            { itemId: 'RM-04', itemName: 'Country Tomatoes', unit: 'Kg', grossWeight: 10.5, trimWastage: 1.9, netConsumed: 8.6, cost: 294 },
          ],
        },
      },
    });

    await prisma.productionBatch.create({
      data: {
        id: 'B-03',
        batchCode: 'BATCH-CK-2703',
        targetItemId: 'M-06',
        targetItemName: 'Ven Pongal & Coconut Chutney',
        plannedQty: 80,
        actualOutputQty: 0,
        unit: 'Plates',
        expectedYieldPct: 95,
        actualYieldPct: 0,
        varianceQty: 0,
        varianceFlag: 'OK',
        status: 'IN_PROGRESS',
        supervisor: 'Chef Senthil',
        startedAt: '02:10 PM',
        counterName: 'South Tiffin Counter',
        issuedMaterials: {
          create: [
            { itemId: 'RM-01', itemName: 'Idli Rice', unit: 'Kg', grossWeight: 10.0, trimWastage: 0.2, netConsumed: 9.8, cost: 520 },
            { itemId: 'RM-05', itemName: 'Pure Cow Ghee', unit: 'Kg', grossWeight: 1.8, trimWastage: 0.02, netConsumed: 1.78, cost: 1062 },
          ],
        },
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

