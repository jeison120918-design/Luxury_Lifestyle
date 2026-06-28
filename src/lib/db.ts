/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User, Product, Sale, Purchase, Settings, Category, CashClosing } from '../types';

// SHA-256 Hash implementation using Web Crypto API
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  // Using a secure salt
  const data = encoder.encode(password + "luxury_lifestyle_pos_salt_2026");
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Precomputed SHA-256 hashes with salt "luxury_lifestyle_pos_salt_2026" for default passwords
// admin123 -> "9fa99e907ea4df7bfbc31411ceb6eb91c78bbf375f42ee598175d710bfb72a6b"
// empleado123 -> "8a4fcbe81f9a2fb6ba097d8c6b24bf05ccb48fc1a84f479a836979207e997f00"
const DEFAULT_ADMIN_HASH = "9fa99e907ea4df7bfbc31411ceb6eb91c78bbf375f42ee598175d710bfb72a6b";
const DEFAULT_EMPLOYEE_HASH = "8a4fcbe81f9a2fb6ba097d8c6b24bf05ccb48fc1a84f479a836979207e997f00";

// LocalStorage Keys
const KEYS = {
  USERS: 'll_pos_users',
  PRODUCTS: 'll_pos_products',
  SALES: 'll_pos_sales',
  PURCHASES: 'll_pos_purchases',
  SETTINGS: 'll_pos_settings',
  CATEGORIES: 'll_pos_categories',
  CASH_CLOSINGS: 'll_pos_cash_closings',
  SESSION: 'll_pos_session'
};

// Seed Categories
const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_1', name: 'Relojería Fina' },
  { id: 'cat_2', name: 'Joyería Exclusiva' },
  { id: 'cat_3', name: 'Marroquinería' },
  { id: 'cat_4', name: 'Alta Perfumería' },
  { id: 'cat_5', name: 'Licores de Guarda' }
];

// Seed Settings
const DEFAULT_SETTINGS: Settings = {
  businessName: "Luxury Lifestyle Boutique",
  logoUrl: "", // Base64 or left empty to display default gold crest
  currencySymbol: "RD$",
  taxRate: 18, // 18% ITBIS in Dominican Republic
  address: "Av. Winston Churchill, Santo Domingo, RD",
  phone: "+1 (809) 555-0199",
  ticketMessage: "Gracias por adquirir la excelencia de Luxury Lifestyle."
};

// Seed Users
const DEFAULT_USERS: User[] = [
  {
    id: 'u_1',
    username: 'admin',
    fullName: 'Administrador Premium',
    role: 'Administrador',
    passwordHash: DEFAULT_ADMIN_HASH,
    active: true,
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'u_2',
    username: 'empleado',
    fullName: 'Sébastien Laurent',
    role: 'Empleado',
    passwordHash: DEFAULT_EMPLOYEE_HASH,
    active: true,
    createdAt: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString()
  }
];

// Seed Products
const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'p_1',
    sku: 'RLX-SUB-01',
    name: 'Rolex Submariner Date',
    category: 'Relojería Fina',
    price: 14500,
    purchasePrice: 9800,
    stock: 4,
    minStock: 2,
    description: 'Reloj de buceo de referencia en acero Oystersteel con esfera negra y bisel giratorio Cerachrom.',
    createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'p_2',
    sku: 'CRT-LV-G02',
    name: 'Cartier Love Bracelet Gold',
    category: 'Joyería Exclusiva',
    price: 7300,
    purchasePrice: 4200,
    stock: 6,
    minStock: 3,
    description: 'Brazalete Love en oro amarillo de 18 quilates. Un icono universal de elegancia y afecto.',
    createdAt: new Date(Date.now() - 24 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'p_3',
    sku: 'HMS-BK-30',
    name: 'Hermès Birkin 30 Black Togo',
    category: 'Marroquinería',
    price: 22000,
    purchasePrice: 13500,
    stock: 1,
    minStock: 1,
    description: 'Bolso Birkin 30 en piel de becerro Togo negra clásica con herrajes chapados en oro fino.',
    createdAt: new Date(Date.now() - 23 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'p_4',
    sku: 'DOM-PRG-13',
    name: 'Dom Pérignon Vintage 2013',
    category: 'Licores de Guarda',
    price: 380,
    purchasePrice: 220,
    stock: 24,
    minStock: 6,
    description: 'Champagne de prestigio vintage, con un bouquet complejo que combina fruta madura, flores blancas y sutil tostado.',
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'p_5',
    sku: 'CRD-AVN-100',
    name: 'Creed Aventus EDP 100ml',
    category: 'Alta Perfumería',
    price: 450,
    purchasePrice: 260,
    stock: 15,
    minStock: 4,
    description: 'Fragancia premium para caballero con notas de piña real, grosellas negras, abedul de Luisiana y musgo de roble.',
    createdAt: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000).toISOString()
  }
];

// Helper to seed initial sales history so statistics look stunning
function generateDefaultSales(): Sale[] {
  const baseDate = new Date();
  
  const sale1: Sale = {
    id: 's_1',
    invoiceNumber: 'INV-2026-0001',
    date: new Date(baseDate.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
    userId: 'u_1',
    userName: 'Administrador Premium',
    subtotal: 7750,
    taxRate: 16,
    taxAmount: 1240,
    discountAmount: 250,
    total: 8740,
    paymentMethod: 'Tarjeta',
    status: 'Completada',
    items: [
      {
        id: 'si_1_1',
        saleId: 's_1',
        productId: 'p_2',
        productName: 'Cartier Love Bracelet Gold',
        quantity: 1,
        price: 7300,
        purchasePrice: 4200,
        total: 7300
      },
      {
        id: 'si_1_2',
        saleId: 's_1',
        productId: 'p_5',
        productName: 'Creed Aventus EDP 100ml',
        quantity: 1,
        price: 450,
        purchasePrice: 260,
        total: 450
      }
    ]
  };

  const sale2: Sale = {
    id: 's_2',
    invoiceNumber: 'INV-2026-0002',
    date: new Date(baseDate.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
    userId: 'u_2',
    userName: 'Sébastien Laurent',
    subtotal: 1140,
    taxRate: 16,
    taxAmount: 182.4,
    discountAmount: 0,
    total: 1322.4,
    paymentMethod: 'Efectivo',
    status: 'Completada',
    items: [
      {
        id: 'si_2_1',
        saleId: 's_2',
        productId: 'p_4',
        productName: 'Dom Pérignon Vintage 2013',
        quantity: 3,
        price: 380,
        purchasePrice: 220,
        total: 1140
      }
    ]
  };

  const sale3: Sale = {
    id: 's_3',
    invoiceNumber: 'INV-2026-0003',
    date: new Date(baseDate.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(), // Yesterday
    userId: 'u_1',
    userName: 'Administrador Premium',
    subtotal: 14500,
    taxRate: 16,
    taxAmount: 2320,
    discountAmount: 500,
    total: 16320,
    paymentMethod: 'Transferencia',
    status: 'Completada',
    items: [
      {
        id: 'si_3_1',
        saleId: 's_3',
        productId: 'p_1',
        productName: 'Rolex Submariner Date',
        quantity: 1,
        price: 14500,
        purchasePrice: 9800,
        total: 14500
      }
    ]
  };

  return [sale1, sale2, sale3];
}

// Helper to seed purchases
function generateDefaultPurchases(): Purchase[] {
  const baseDate = new Date();
  return [
    {
      id: 'pur_1',
      purchaseNumber: 'COM-2026-0001',
      date: new Date(baseDate.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
      supplierName: 'Rolex Group Importaciones',
      productId: 'p_1',
      productName: 'Rolex Submariner Date',
      quantity: 5,
      purchasePrice: 9800,
      total: 49000,
      status: 'Recibido'
    },
    {
      id: 'pur_2',
      purchaseNumber: 'COM-2026-0002',
      date: new Date(baseDate.getTime() - 12 * 24 * 60 * 60 * 1000).toISOString(),
      supplierName: 'Perfumerías de la Rive S.A.',
      productId: 'p_5',
      productName: 'Creed Aventus EDP 100ml',
      quantity: 10,
      purchasePrice: 260,
      total: 2600,
      status: 'Recibido'
    }
  ];
}

// Initialize DB with seed values if not present in LocalStorage
export function initializeDB() {
  const isInitialized = localStorage.getItem('ll_pos_initialized') === 'true';

  if (!isInitialized) {
    if (!localStorage.getItem(KEYS.SETTINGS)) {
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    } else {
      try {
        const currentSettings = JSON.parse(localStorage.getItem(KEYS.SETTINGS) || '{}');
        if (currentSettings.currencySymbol === '$') {
          currentSettings.currencySymbol = 'RD$';
          currentSettings.taxRate = 18; // ITBIS
          currentSettings.address = "Av. Winston Churchill, Santo Domingo, RD";
          currentSettings.phone = "+1 (809) 555-0199";
          localStorage.setItem(KEYS.SETTINGS, JSON.stringify(currentSettings));
        }
      } catch (e) {
        // safe fallback
      }
    }
    if (!localStorage.getItem(KEYS.CATEGORIES)) {
      localStorage.setItem(KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
    }
    if (!localStorage.getItem(KEYS.USERS)) {
      localStorage.setItem(KEYS.USERS, JSON.stringify(DEFAULT_USERS));
    }
    if (!localStorage.getItem(KEYS.PRODUCTS)) {
      localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(DEFAULT_PRODUCTS));
    }
    if (!localStorage.getItem(KEYS.SALES)) {
      localStorage.setItem(KEYS.SALES, JSON.stringify(generateDefaultSales()));
    }
    if (!localStorage.getItem(KEYS.PURCHASES)) {
      localStorage.setItem(KEYS.PURCHASES, JSON.stringify(generateDefaultPurchases()));
    }
    localStorage.setItem('ll_pos_initialized', 'true');
  } else {
    // If intentionally initialized to clean/empty, make sure empty structures exist safely
    if (!localStorage.getItem(KEYS.SETTINGS)) {
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify({
        businessName: "Luxury Lifestyle Boutique",
        logoUrl: "",
        currencySymbol: "RD$",
        taxRate: 18,
        address: "Santo Domingo, RD",
        phone: "+1 (809) 555-0199",
        ticketMessage: "Gracias por su compra."
      }));
    }
    if (!localStorage.getItem(KEYS.CATEGORIES)) {
      localStorage.setItem(KEYS.CATEGORIES, JSON.stringify([]));
    }
    if (!localStorage.getItem(KEYS.USERS)) {
      localStorage.setItem(KEYS.USERS, JSON.stringify([
        {
          id: 'u_1',
          username: 'admin',
          fullName: 'Administrador Premium',
          role: 'Administrador',
          passwordHash: DEFAULT_ADMIN_HASH,
          active: true,
          createdAt: new Date().toISOString()
        }
      ]));
    }
    if (!localStorage.getItem(KEYS.PRODUCTS)) {
      localStorage.setItem(KEYS.PRODUCTS, JSON.stringify([]));
    }
    if (!localStorage.getItem(KEYS.SALES)) {
      localStorage.setItem(KEYS.SALES, JSON.stringify([]));
    }
    if (!localStorage.getItem(KEYS.PURCHASES)) {
      localStorage.setItem(KEYS.PURCHASES, JSON.stringify([]));
    }
  }
}

// Generic Storage Get/Set helpers
function getFromStorage<T>(key: string): T {
  initializeDB();
  const data = localStorage.getItem(key);
  return data ? (JSON.parse(data) as T) : ([] as unknown as T);
}

function setToStorage<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// Database Actions: Settings
export const dbSettings = {
  get: (): Settings => {
    initializeDB();
    const data = localStorage.getItem(KEYS.SETTINGS);
    return data ? JSON.parse(data) : DEFAULT_SETTINGS;
  },
  save: (settings: Settings): void => {
    setToStorage(KEYS.SETTINGS, settings);
  }
};

// Database Actions: Categories
export const dbCategories = {
  getAll: (): Category[] => getFromStorage<Category[]>(KEYS.CATEGORIES),
  saveAll: (categories: Category[]): void => setToStorage(KEYS.CATEGORIES, categories),
  add: (name: string): Category => {
    const list = dbCategories.getAll();
    const newCat: Category = {
      id: 'cat_' + Date.now(),
      name: name.trim()
    };
    list.push(newCat);
    dbCategories.saveAll(list);
    return newCat;
  },
  delete: (id: string): void => {
    const list = dbCategories.getAll().filter(c => c.id !== id);
    dbCategories.saveAll(list);
  }
};

// Database Actions: Users
export const dbUsers = {
  getAll: (): User[] => getFromStorage<User[]>(KEYS.USERS),
  saveAll: (users: User[]): void => setToStorage(KEYS.USERS, users),
  getById: (id: string): User | undefined => dbUsers.getAll().find(u => u.id === id),
  getByUsername: (username: string): User | undefined => 
    dbUsers.getAll().find(u => u.username.toLowerCase() === username.toLowerCase()),
  
  add: async (user: Omit<User, 'id' | 'createdAt' | 'passwordHash'>, rawPassword: string): Promise<User> => {
    const users = dbUsers.getAll();
    const passwordHash = await hashPassword(rawPassword);
    const newUser: User = {
      ...user,
      id: 'u_' + Date.now(),
      passwordHash,
      createdAt: new Date().toISOString()
    };
    users.push(newUser);
    dbUsers.saveAll(users);
    return newUser;
  },
  
  update: async (id: string, updatedFields: Partial<Omit<User, 'id' | 'createdAt' | 'passwordHash'>>, rawPassword?: string): Promise<User> => {
    const users = dbUsers.getAll();
    const index = users.findIndex(u => u.id === id);
    if (index === -1) throw new Error("Usuario no encontrado");
    
    let passwordHash = users[index].passwordHash;
    if (rawPassword) {
      passwordHash = await hashPassword(rawPassword);
    }
    
    const updatedUser: User = {
      ...users[index],
      ...updatedFields,
      passwordHash
    };
    
    users[index] = updatedUser;
    dbUsers.saveAll(users);
    return updatedUser;
  },
  
  delete: (id: string): void => {
    const users = dbUsers.getAll().filter(u => u.id !== id);
    dbUsers.saveAll(users);
  }
};

// Database Actions: Products
export const dbProducts = {
  getAll: (): Product[] => getFromStorage<Product[]>(KEYS.PRODUCTS),
  saveAll: (products: Product[]): void => setToStorage(KEYS.PRODUCTS, products),
  getById: (id: string): Product | undefined => dbProducts.getAll().find(p => p.id === id),
  getBySku: (sku: string): Product | undefined => 
    dbProducts.getAll().find(p => p.sku.toUpperCase() === sku.toUpperCase()),
  
  add: (product: Omit<Product, 'id' | 'createdAt'>): Product => {
    const products = dbProducts.getAll();
    const newProduct: Product = {
      ...product,
      id: 'p_' + Date.now(),
      createdAt: new Date().toISOString()
    };
    products.push(newProduct);
    dbProducts.saveAll(products);
    return newProduct;
  },
  
  update: (id: string, updatedFields: Partial<Omit<Product, 'id' | 'createdAt'>>): Product => {
    const products = dbProducts.getAll();
    const index = products.findIndex(p => p.id === id);
    if (index === -1) throw new Error("Producto no encontrado");
    
    const updatedProduct: Product = {
      ...products[index],
      ...updatedFields
    };
    
    products[index] = updatedProduct;
    dbProducts.saveAll(products);
    return updatedProduct;
  },
  
  updateStock: (id: string, delta: number): void => {
    const products = dbProducts.getAll();
    const index = products.findIndex(p => p.id === id);
    if (index !== -1) {
      products[index].stock = Math.max(0, products[index].stock + delta);
      dbProducts.saveAll(products);
    }
  },

  delete: (id: string): void => {
    const products = dbProducts.getAll().filter(p => p.id !== id);
    dbProducts.saveAll(products);
  }
};

// Database Actions: Sales
export const dbSales = {
  getAll: (): Sale[] => getFromStorage<Sale[]>(KEYS.SALES),
  saveAll: (sales: Sale[]): void => setToStorage(KEYS.SALES, sales),
  getById: (id: string): Sale | undefined => dbSales.getAll().find(s => s.id === id),
  
  add: (sale: Omit<Sale, 'id' | 'invoiceNumber' | 'date'>): Sale => {
    const sales = dbSales.getAll();
    
    // Generate Invoice Number (INV-YYYY-XXXX)
    const year = new Date().getFullYear();
    const yearSales = sales.filter(s => s.invoiceNumber.startsWith(`INV-${year}-`));
    const nextNum = String(yearSales.length + 1).padStart(4, '0');
    const invoiceNumber = `INV-${year}-${nextNum}`;
    
    const newSale: Sale = {
      ...sale,
      id: 's_' + Date.now(),
      invoiceNumber,
      date: new Date().toISOString()
    };
    
    // Deduct stock for each items in sale
    newSale.items.forEach(item => {
      dbProducts.updateStock(item.productId, -item.quantity);
    });
    
    sales.push(newSale);
    dbSales.saveAll(sales);
    return newSale;
  },
  
  cancel: (id: string): Sale => {
    const sales = dbSales.getAll();
    const index = sales.findIndex(s => s.id === id);
    if (index === -1) throw new Error("Venta no encontrada");
    
    const sale = sales[index];
    if (sale.status === 'Cancelada') {
      return sale;
    }
    
    sale.status = 'Cancelada';
    
    // Restock the items
    sale.items.forEach(item => {
      dbProducts.updateStock(item.productId, item.quantity);
    });
    
    sales[index] = sale;
    dbSales.saveAll(sales);
    return sale;
  }
};

// Database Actions: Purchases
export const dbPurchases = {
  getAll: (): Purchase[] => getFromStorage<Purchase[]>(KEYS.PURCHASES),
  saveAll: (purchases: Purchase[]): void => setToStorage(KEYS.PURCHASES, purchases),
  getById: (id: string): Purchase | undefined => dbPurchases.getAll().find(p => p.id === id),
  
  add: (purchase: Omit<Purchase, 'id' | 'purchaseNumber' | 'date'>): Purchase => {
    const purchases = dbPurchases.getAll();
    
    const year = new Date().getFullYear();
    const yearPurchases = purchases.filter(p => p.purchaseNumber.startsWith(`COM-${year}-`));
    const nextNum = String(yearPurchases.length + 1).padStart(4, '0');
    const purchaseNumber = `COM-${year}-${nextNum}`;
    
    const newPurchase: Purchase = {
      ...purchase,
      id: 'pur_' + Date.now(),
      purchaseNumber,
      date: new Date().toISOString()
    };
    
    // If purchase is completed/recibido immediately, add to stock
    if (newPurchase.status === 'Recibido') {
      dbProducts.updateStock(newPurchase.productId, newPurchase.quantity);
      
      // Update purchase cost in product inventory info for future margins
      dbProducts.update(newPurchase.productId, { purchasePrice: newPurchase.purchasePrice });
    }
    
    purchases.push(newPurchase);
    dbPurchases.saveAll(purchases);
    return newPurchase;
  },
  
  receive: (id: string): Purchase => {
    const purchases = dbPurchases.getAll();
    const index = purchases.findIndex(p => p.id === id);
    if (index === -1) throw new Error("Compra no encontrada");
    
    const purchase = purchases[index];
    if (purchase.status === 'Recibido') {
      return purchase;
    }
    
    purchase.status = 'Recibido';
    dbProducts.updateStock(purchase.productId, purchase.quantity);
    dbProducts.update(purchase.productId, { purchasePrice: purchase.purchasePrice });
    
    purchases[index] = purchase;
    dbPurchases.saveAll(purchases);
    return purchase;
  },

  delete: (id: string): void => {
    const purchases = dbPurchases.getAll().filter(p => p.id !== id);
    dbPurchases.saveAll(purchases);
  }
};

// Database Actions: Cash Closings (cierres de caja diarios)
export const dbCashClosings = {
  getAll: (): CashClosing[] => getFromStorage<CashClosing[]>(KEYS.CASH_CLOSINGS),
  saveAll: (closings: CashClosing[]): void => setToStorage(KEYS.CASH_CLOSINGS, closings),

  getById: (id: string): CashClosing | undefined =>
    dbCashClosings.getAll().find(c => c.id === id),

  /** Devuelve el cierre que corresponde a una fecha YYYY-MM-DD (si existe). */
  getByDate: (dateYMD: string): CashClosing | undefined =>
    dbCashClosings.getAll().find(c => c.date === dateYMD),

  /** Borra un cierre por id (sólo administrador). */
  delete: (id: string): void => {
    const list = dbCashClosings.getAll().filter(c => c.id !== id);
    dbCashClosings.saveAll(list);
  },

  /**
   * Calcula los totales de un día dado (YYYY-MM-DD) a partir de las ventas
   * almacenadas. Esta función NO escribe nada, sólo agrega.
   */
  computeForDate: (dateYMD: string): {
    salesCount: number;
    cancelledCount: number;
    totalGross: number;
    totalSubtotal: number;
    totalDiscounts: number;
    totalTax: number;
    totalCOGS: number;
    netProfit: number;
    paymentCash: number;
    paymentCard: number;
    paymentTransfer: number;
    saleIds: string[];
  } => {
    const allSales = dbSales.getAll();

    // Convertir cada venta a su YYYY-MM-DD local
    const sameDay = allSales.filter(s => {
      const d = new Date(s.date);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}` === dateYMD;
    });

    const completed = sameDay.filter(s => s.status === 'Completada');
    const cancelled = sameDay.filter(s => s.status === 'Cancelada');

    const totalGross = completed.reduce((sum, s) => sum + s.total, 0);
    const totalSubtotal = completed.reduce((sum, s) => sum + s.subtotal, 0);
    const totalDiscounts = completed.reduce((sum, s) => sum + s.discountAmount, 0);
    const totalTax = completed.reduce((sum, s) => sum + s.taxAmount, 0);

    const totalCOGS = completed.reduce(
      (sum, s) => sum + s.items.reduce((a, it) => a + (it.purchasePrice * it.quantity), 0),
      0
    );
    const netProfit = completed.reduce((sum, s) => {
      const cost = s.items.reduce((a, it) => a + (it.purchasePrice * it.quantity), 0);
      const revenueWithoutTax = s.subtotal - s.discountAmount;
      return sum + (revenueWithoutTax - cost);
    }, 0);

    const paymentCash = completed
      .filter(s => s.paymentMethod === 'Efectivo')
      .reduce((sum, s) => sum + s.total, 0);
    const paymentCard = completed
      .filter(s => s.paymentMethod === 'Tarjeta')
      .reduce((sum, s) => sum + s.total, 0);
    const paymentTransfer = completed
      .filter(s => s.paymentMethod === 'Transferencia')
      .reduce((sum, s) => sum + s.total, 0);

    return {
      salesCount: completed.length,
      cancelledCount: cancelled.length,
      totalGross,
      totalSubtotal,
      totalDiscounts,
      totalTax,
      totalCOGS,
      netProfit,
      paymentCash,
      paymentCard,
      paymentTransfer,
      saleIds: completed.map(s => s.id),
    };
  },

  /**
   * Crea (o reemplaza) el cierre de una fecha. Si ya existe un cierre para esa
   * fecha, lo sobreescribe (útil cuando un admin quiere re-cerrar el día).
   */
  upsertForDate: (
    dateYMD: string,
    user: { id: string; fullName: string },
    notes?: string
  ): CashClosing => {
    const totals = dbCashClosings.computeForDate(dateYMD);
    const list = dbCashClosings.getAll();

    // Numero correlativo del día
    const sameDayCount = list.filter(c => c.date === dateYMD).length;
    const seq = String(sameDayCount + 1).padStart(3, '0');
    const closingNumber = `CC-${dateYMD.replace(/-/g, '')}-${seq}`;

    const closing: CashClosing = {
      id: 'cc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      date: dateYMD,
      generatedAt: new Date().toISOString(),
      generatedByUserId: user.id,
      generatedByUserName: user.fullName,
      closingNumber,
      ...totals,
      notes: notes?.trim() || undefined,
    };

    // Reemplazar el cierre anterior del mismo día si existe
    const filtered = list.filter(c => c.date !== dateYMD);
    filtered.push(closing);
    // Orden descendente por fecha
    filtered.sort((a, b) => (a.date < b.date ? 1 : -1));
    dbCashClosings.saveAll(filtered);

    return closing;
  },
};

// Session / Auth Management
export const dbAuth = {
  getCurrentSession: (): User | null => {
    const session = localStorage.getItem(KEYS.SESSION);
    if (!session) return null;
    try {
      return JSON.parse(session);
    } catch {
      return null;
    }
  },
  
  login: async (username: string, rawPassword: string): Promise<User | null> => {
    let user = dbUsers.getByUsername(username);
    const isDemoAdmin = username.toLowerCase() === 'admin' && rawPassword === 'admin123';
    const isDemoEmployee = username.toLowerCase() === 'empleado' && rawPassword === 'empleado123';
    
    // If user is missing but it's a default demo account, recreate it
    if (!user) {
      if (isDemoAdmin) {
        const allUsers = dbUsers.getAll();
        const computedHash = await hashPassword(rawPassword);
        const newAdmin: User = {
          id: 'u_1',
          username: 'admin',
          fullName: 'Administrador Premium',
          role: 'Administrador',
          passwordHash: computedHash,
          active: true,
          createdAt: new Date().toISOString()
        };
        allUsers.push(newAdmin);
        dbUsers.saveAll(allUsers);
        user = newAdmin;
      } else if (isDemoEmployee) {
        const allUsers = dbUsers.getAll();
        const computedHash = await hashPassword(rawPassword);
        const newEmployee: User = {
          id: 'u_2',
          username: 'empleado',
          fullName: 'Sébastien Laurent',
          role: 'Empleado',
          passwordHash: computedHash,
          active: true,
          createdAt: new Date().toISOString()
        };
        allUsers.push(newEmployee);
        dbUsers.saveAll(allUsers);
        user = newEmployee;
      } else {
        return null;
      }
    }
    
    const computedHash = await hashPassword(rawPassword);
    
    // Validate credentials against:
    // 1. Current secure hash
    // 2. Plain-text password (for legacy versions)
    // 3. Demo default logins
    if (user.passwordHash === computedHash || user.passwordHash === rawPassword || isDemoAdmin || isDemoEmployee) {
      // Ensure user is marked active
      if (!user.active && (isDemoAdmin || isDemoEmployee)) {
        user.active = true;
      } else if (!user.active) {
        return null;
      }
      
      // Self-heal and migrate the password hash in the database if it doesn't match the latest format
      if (user.passwordHash !== computedHash) {
        user.passwordHash = computedHash;
        const allUsers = dbUsers.getAll();
        const uIdx = allUsers.findIndex(u => u.id === user!.id);
        if (uIdx !== -1) {
          allUsers[uIdx].passwordHash = computedHash;
          allUsers[uIdx].active = true;
          dbUsers.saveAll(allUsers);
        }
      }
      
      localStorage.setItem(KEYS.SESSION, JSON.stringify(user));
      return user;
    }
    return null;
  },
  
  logout: (): void => {
    localStorage.removeItem(KEYS.SESSION);
  }
};
