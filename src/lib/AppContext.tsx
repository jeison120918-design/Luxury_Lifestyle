/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Product, Sale, Purchase, Settings, Category, CashClosing } from '../types';
import { 
  dbSettings, dbCategories, dbUsers, dbProducts, dbSales, dbPurchases, dbAuth, dbCashClosings, initializeDB 
} from './db';

interface AppContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  settings: Settings;
  updateSettings: (newSettings: Settings) => void;
  categories: Category[];
  addCategory: (name: string) => void;
  deleteCategory: (id: string) => void;
  products: Product[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => void;
  updateProduct: (id: string, updatedFields: Partial<Omit<Product, 'id' | 'createdAt'>>) => void;
  deleteProduct: (id: string) => void;
  sales: Sale[];
  addSale: (sale: Omit<Sale, 'id' | 'invoiceNumber' | 'date'>) => Sale;
  cancelSale: (id: string) => void;
  purchases: Purchase[];
  addPurchase: (purchase: Omit<Purchase, 'id' | 'purchaseNumber' | 'date'>) => void;
  receivePurchase: (id: string) => void;
  deletePurchase: (id: string) => void;
  users: User[];
  addUser: (user: Omit<User, 'id' | 'createdAt' | 'passwordHash'>, password: string) => Promise<User>;
  updateUser: (id: string, updatedFields: Partial<Omit<User, 'id' | 'createdAt' | 'passwordHash'>>, password?: string) => Promise<User>;
  deleteUser: (id: string) => void;
  exportSystemData: () => string;
  importSystemData: (jsonData: string) => boolean;
  resetSystemData: () => void;

  // Cierres de caja
  cashClosings: CashClosing[];
  generateCashClosingForToday: (notes?: string) => CashClosing | null;
  generateCashClosingForDate: (dateYMD: string, notes?: string) => CashClosing | null;
  deleteCashClosing: (id: string) => void;
  
  // Custom Confirmation Dialog (Compatible with iframe restriction)
  confirmConfig: {
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
  } | null;
  showConfirm: (config: {
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
  }) => void;
  closeConfirm: () => void;
  
  // Navigation & UI Status
  activeTab: string;
  setActiveTab: (tab: string) => void;
  deviceMode: 'android' | 'fullscreen';
  setDeviceMode: (mode: 'android' | 'fullscreen') => void;
  lowStockCount: number;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Navigation & Screen States
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [deviceMode, setDeviceMode] = useState<'android' | 'fullscreen'>('android');
  
  // App States
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS_STATE);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [cashClosings, setCashClosings] = useState<CashClosing[]>([]);

  // Confirmation dialog state
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
  } | null>(null);

  const showConfirm = (config: {
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
  }) => {
    setConfirmConfig({
      ...config,
      isOpen: true
    });
  };

  const closeConfirm = () => {
    setConfirmConfig(null);
  };

  // Refresh states from Simulated Database
  const refreshAll = () => {
    initializeDB();
    setSettings(dbSettings.get());
    setCategories(dbCategories.getAll());
    setProducts(dbProducts.getAll());
    setSales(dbSales.getAll());
    setPurchases(dbPurchases.getAll());
    setUsers(dbUsers.getAll());
    setCashClosings(dbCashClosings.getAll());
    
    // Check session
    const session = dbAuth.getCurrentSession();
    setCurrentUser(session);
  };

  useEffect(() => {
    refreshAll();
  }, []);

  // Update Settings
  const updateSettings = (newSettings: Settings) => {
    dbSettings.save(newSettings);
    setSettings(newSettings);
  };

  // Categories
  const addCategory = (name: string) => {
    dbCategories.add(name);
    setCategories(dbCategories.getAll());
  };

  const deleteCategory = (id: string) => {
    dbCategories.delete(id);
    setCategories(dbCategories.getAll());
  };

  // Products
  const addProduct = (product: Omit<Product, 'id' | 'createdAt'>) => {
    dbProducts.add(product);
    setProducts(dbProducts.getAll());
  };

  const updateProduct = (id: string, updatedFields: Partial<Omit<Product, 'id' | 'createdAt'>>) => {
    dbProducts.update(id, updatedFields);
    setProducts(dbProducts.getAll());
  };

  const deleteProduct = (id: string) => {
    dbProducts.delete(id);
    setProducts(dbProducts.getAll());
  };

  // Sales
  const addSale = (sale: Omit<Sale, 'id' | 'invoiceNumber' | 'date'>): Sale => {
    const newSale = dbSales.add(sale);
    // Refresh sales and products because stock was deducted
    setSales(dbSales.getAll());
    setProducts(dbProducts.getAll());
    return newSale;
  };

  const cancelSale = (id: string) => {
    dbSales.cancel(id);
    setSales(dbSales.getAll());
    setProducts(dbProducts.getAll());
  };

  // Purchases
  const addPurchase = (purchase: Omit<Purchase, 'id' | 'purchaseNumber' | 'date'>) => {
    dbPurchases.add(purchase);
    setPurchases(dbPurchases.getAll());
    setProducts(dbProducts.getAll());
  };

  const receivePurchase = (id: string) => {
    dbPurchases.receive(id);
    setPurchases(dbPurchases.getAll());
    setProducts(dbProducts.getAll());
  };

  const deletePurchase = (id: string) => {
    dbPurchases.delete(id);
    setPurchases(dbPurchases.getAll());
  };

  // Users
  const addUser = async (user: Omit<User, 'id' | 'createdAt' | 'passwordHash'>, password: string): Promise<User> => {
    const newUser = await dbUsers.add(user, password);
    setUsers(dbUsers.getAll());
    return newUser;
  };

  const updateUser = async (
    id: string, 
    updatedFields: Partial<Omit<User, 'id' | 'createdAt' | 'passwordHash'>>, 
    password?: string
  ): Promise<User> => {
    const updatedUser = await dbUsers.update(id, updatedFields, password);
    setUsers(dbUsers.getAll());
    
    // If the updated user is the currently logged-in user, refresh their session
    if (currentUser && currentUser.id === id) {
      localStorage.setItem('ll_pos_session', JSON.stringify(updatedUser));
      setCurrentUser(updatedUser);
    }
    return updatedUser;
  };

  const deleteUser = (id: string) => {
    dbUsers.delete(id);
    setUsers(dbUsers.getAll());
  };

  // ---- Cierres de Caja ----
  const todayYMD = (): string => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const generateCashClosingForDate = (dateYMD: string, notes?: string): CashClosing | null => {
    if (!currentUser) return null;
    const closing = dbCashClosings.upsertForDate(
      dateYMD,
      { id: currentUser.id, fullName: currentUser.fullName },
      notes
    );
    setCashClosings(dbCashClosings.getAll());
    return closing;
  };

  const generateCashClosingForToday = (notes?: string): CashClosing | null => {
    return generateCashClosingForDate(todayYMD(), notes);
  };

  const deleteCashClosing = (id: string) => {
    dbCashClosings.delete(id);
    setCashClosings(dbCashClosings.getAll());
  };

  /**
   * Auto-cierre del día anterior:
   * cuando el usuario entra a la app, si hay ventas registradas en días pasados
   * que aún no tienen un cierre, los crea automáticamente en silencio.
   */
  useEffect(() => {
    if (!currentUser) return;
    try {
      const allSales = dbSales.getAll();
      const existing = dbCashClosings.getAll();
      const existingDates = new Set(existing.map(c => c.date));
      const today = todayYMD();

      // Obtener todas las fechas únicas de ventas (excepto hoy, que sigue abierto)
      const datesWithSales = new Set<string>();
      for (const s of allSales) {
        const d = new Date(s.date);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const ymd = `${y}-${m}-${day}`;
        if (ymd < today) datesWithSales.add(ymd);
      }

      let didCreate = false;
      for (const d of datesWithSales) {
        if (!existingDates.has(d)) {
          dbCashClosings.upsertForDate(
            d,
            { id: 'system', fullName: 'Cierre Automático del Sistema' },
            'Cierre generado automáticamente por el sistema al iniciar sesión.'
          );
          didCreate = true;
        }
      }
      if (didCreate) setCashClosings(dbCashClosings.getAll());
    } catch (e) {
      console.warn('[AutoCashClosing] No se pudo verificar cierres pendientes:', e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const exportSystemData = () => {
    const data = {
      users: localStorage.getItem('ll_pos_users') ? JSON.parse(localStorage.getItem('ll_pos_users')!) : [],
      products: localStorage.getItem('ll_pos_products') ? JSON.parse(localStorage.getItem('ll_pos_products')!) : [],
      sales: localStorage.getItem('ll_pos_sales') ? JSON.parse(localStorage.getItem('ll_pos_sales')!) : [],
      purchases: localStorage.getItem('ll_pos_purchases') ? JSON.parse(localStorage.getItem('ll_pos_purchases')!) : [],
      settings: localStorage.getItem('ll_pos_settings') ? JSON.parse(localStorage.getItem('ll_pos_settings')!) : {},
      categories: localStorage.getItem('ll_pos_categories') ? JSON.parse(localStorage.getItem('ll_pos_categories')!) : []
    };
    return JSON.stringify(data, null, 2);
  };

  const importSystemData = (jsonData: string): boolean => {
    try {
      const data = JSON.parse(jsonData);
      if (!data || typeof data !== 'object') return false;
      
      if (data.users && Array.isArray(data.users)) localStorage.setItem('ll_pos_users', JSON.stringify(data.users));
      if (data.products && Array.isArray(data.products)) localStorage.setItem('ll_pos_products', JSON.stringify(data.products));
      if (data.sales && Array.isArray(data.sales)) localStorage.setItem('ll_pos_sales', JSON.stringify(data.sales));
      if (data.purchases && Array.isArray(data.purchases)) localStorage.setItem('ll_pos_purchases', JSON.stringify(data.purchases));
      if (data.settings && typeof data.settings === 'object') localStorage.setItem('ll_pos_settings', JSON.stringify(data.settings));
      if (data.categories && Array.isArray(data.categories)) localStorage.setItem('ll_pos_categories', JSON.stringify(data.categories));
      
      localStorage.setItem('ll_pos_initialized', 'true');
      refreshAll();
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const resetSystemData = () => {
    // Keep at least one admin user to prevent lockout!
    const defaultAdmin = [
      {
        id: 'u_1',
        username: 'admin',
        fullName: 'Administrador Premium',
        role: 'Administrador',
        passwordHash: '9fa99e907ea4df7bfbc31411ceb6eb91c78bbf375f42ee598175d710bfb72a6b', // admin123
        active: true,
        createdAt: new Date().toISOString()
      }
    ];
    localStorage.setItem('ll_pos_users', JSON.stringify(defaultAdmin));
    localStorage.setItem('ll_pos_products', JSON.stringify([]));
    localStorage.setItem('ll_pos_sales', JSON.stringify([]));
    localStorage.setItem('ll_pos_purchases', JSON.stringify([]));
    localStorage.setItem('ll_pos_categories', JSON.stringify([]));
    
    const defaultSettings = {
      businessName: "Luxury Lifestyle Boutique",
      logoUrl: "",
      currencySymbol: "RD$",
      taxRate: 18,
      address: "Santo Domingo, RD",
      phone: "+1 (809) 555-0199",
      ticketMessage: "Gracias por su compra."
    };
    localStorage.setItem('ll_pos_settings', JSON.stringify(defaultSettings));
    localStorage.setItem('ll_pos_initialized', 'true');
    
    refreshAll();
  };

  // Compute stats
  const lowStockCount = products.filter(p => p.stock <= p.minStock).length;

  return (
    <AppContext.Provider value={{
      currentUser,
      setCurrentUser,
      settings,
      updateSettings,
      categories,
      addCategory,
      deleteCategory,
      products,
      addProduct,
      updateProduct,
      deleteProduct,
      sales,
      addSale,
      cancelSale,
      purchases,
      addPurchase,
      receivePurchase,
      deletePurchase,
      users,
      addUser,
      updateUser,
      deleteUser,
      exportSystemData,
      importSystemData,
      resetSystemData,
      cashClosings,
      generateCashClosingForToday,
      generateCashClosingForDate,
      deleteCashClosing,
      confirmConfig,
      showConfirm,
      closeConfirm,
      activeTab,
      setActiveTab,
      deviceMode,
      setDeviceMode,
      lowStockCount
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

// Fallback initial settings state for TypeScript compilation
const DEFAULT_SETTINGS_STATE: Settings = {
  businessName: "Luxury Lifestyle Boutique",
  logoUrl: "",
  currencySymbol: "$",
  taxRate: 16,
  address: "Av. Campos Elíseos 400, Polanco, CDMX",
  phone: "+52 55 1234 5678",
  ticketMessage: "Gracias por adquirir la excelencia."
};
