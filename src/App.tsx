/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Luxury Lifestyle POS — App nativa Android (Capacitor)
 * Sin simulador de frame: corre directamente en el dispositivo.
 *
 * FIX v3.1: Menú móvil corregido — "Caja" siempre visible para todos los roles.
 */

import React, { useState } from 'react';
import { AppProvider, useApp } from './lib/AppContext';
import { LoginScreen } from './components/LoginScreen';
import { Dashboard } from './components/Dashboard';
import { SalesScreen } from './components/SalesScreen';
import { InventoryScreen } from './components/InventoryScreen';
import { PurchasesScreen } from './components/PurchasesScreen';
import { ReportsScreen } from './components/ReportsScreen';
import { UsersScreen } from './components/UsersScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { CashClosingScreen } from './components/CashClosingScreen';
import { Sale } from './types';
import { dbAuth } from './lib/db';

import {
  LayoutDashboard, ShoppingCart, Package, Truck, BarChart3,
  Users, Settings as SettingsIcon, LogOut, Sparkles, Lock,
  ChevronUp
} from 'lucide-react';

function AppContent() {
  const {
    currentUser, setCurrentUser, activeTab, setActiveTab, deviceMode, lowStockCount,
    confirmConfig, closeConfirm, showConfirm
  } = useApp();

  const [selectedInvoice, setSelectedInvoice] = useState<Sale | null>(null);
  // Estado para controlar el menú "Más" en móvil
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const handleViewInvoiceFromDashboard = (sale: Sale) => {
    setSelectedInvoice(sale);
    setActiveTab('sales');
  };

  const handleLogout = () => {
    showConfirm({
      title: 'Cerrar Sesión',
      message: '¿Deseas cerrar la sesión activa del POS?',
      confirmText: 'Salir',
      isDanger: true,
      onConfirm: () => {
        dbAuth.logout();
        setCurrentUser(null);
      }
    });
  };

  // ── LOGIN ──────────────────────────────────────────────────────────────
  if (!currentUser) {
    return (
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-luxury-dark">
        <LoginScreen />
      </div>
    );
  }

  const isAllAccess = currentUser.role === 'Administrador';

  const menuItems = [
    {
      id: 'dashboard', label: 'Inicio', icon: LayoutDashboard,
      component: <Dashboard onViewInvoice={handleViewInvoiceFromDashboard} />,
      show: true
    },
    {
      id: 'sales', label: 'Ventas', icon: ShoppingCart,
      component: (
        <SalesScreen
          selectedInvoiceForView={selectedInvoice}
          onClearSelectedInvoice={() => setSelectedInvoice(null)}
        />
      ),
      show: true
    },
    {
      id: 'inventory', label: 'Stock', icon: Package,
      component: <InventoryScreen />,
      show: true,
      badge: lowStockCount > 0 ? lowStockCount : undefined
    },
    {
      id: 'cash', label: 'Caja', icon: Lock,
      component: <CashClosingScreen />,
      show: true
    },
    {
      id: 'purchases', label: 'Compras', icon: Truck,
      component: <PurchasesScreen />,
      show: isAllAccess
    },
    {
      id: 'reports', label: 'Reportes', icon: BarChart3,
      component: <ReportsScreen />,
      show: isAllAccess
    },
    {
      id: 'users', label: 'Personal', icon: Users,
      component: <UsersScreen />,
      show: isAllAccess
    },
    {
      id: 'settings', label: 'Ajustes', icon: SettingsIcon,
      component: <SettingsScreen />,
      show: isAllAccess
    },
  ];

  const activeMenuItem = menuItems.find(item => item.id === activeTab && item.show);
  const screenToRender = activeMenuItem ? activeMenuItem.component : menuItems[0].component;

  // ── Separar menú móvil: items fijos (siempre visibles) vs "Más" ──────
  const visibleItems = menuItems.filter(item => item.show);
  // Empleado: dashboard, ventas, stock, caja → 4 items fijos, no necesita "Más"
  // Admin: dashboard, ventas, stock, caja → 4 fijos + botón "Más" con el resto
  const FIXED_COUNT = 4;
  const fixedItems = visibleItems.slice(0, FIXED_COUNT);
  const moreItems = visibleItems.slice(FIXED_COUNT);
  const hasMoreItems = moreItems.length > 0;

  // ── FULLSCREEN / TABLET ────────────────────────────────────────────────
  if (deviceMode === 'fullscreen') {
    return (
      <div className="flex h-screen w-screen overflow-hidden bg-luxury-black">

        {/* Left Sidebar */}
        <aside className="w-60 bg-luxury-black border-r border-luxury-border/60 flex flex-col justify-between shrink-0 select-none">
          <div className="p-5 flex flex-col gap-6">

            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div className="h-7 w-7 rounded border border-gold-400 bg-luxury-card flex items-center justify-center">
                <span className="font-serif text-xs font-bold text-transparent bg-clip-text bg-gradient-to-r from-gold-100 to-gold-400">LL</span>
              </div>
              <span className="font-serif text-sm font-bold tracking-widest text-gold-100 uppercase">L. LIFESTYLE</span>
            </div>

            {/* User Badge */}
            <div className="p-3 bg-luxury-dark border border-luxury-border/40 rounded-xl flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-gold-950/40 border border-gold-800/40 flex items-center justify-center text-gold-300 font-bold font-serif">
                {currentUser.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[11px] text-gold-100 font-semibold truncate block">{currentUser.fullName}</span>
                <span className="text-[9px] text-gold-400/80 font-semibold uppercase tracking-wider block mt-0.5">{currentUser.role}</span>
              </div>
            </div>

            {/* Navigation */}
            <nav className="space-y-1">
              {visibleItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={idx}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs tracking-wider uppercase transition-all cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-gold-950/40 to-transparent border-l-2 border-gold-400 text-gold-200 font-semibold'
                        : 'text-luxury-muted hover:text-gold-200 hover:bg-luxury-card/30'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`h-4 w-4 ${isActive ? 'text-gold-400' : 'text-luxury-muted'}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="h-4 min-w-[18px] px-1 bg-amber-500 text-luxury-black font-mono font-bold text-[9px] rounded-full flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Logout */}
          <div className="p-5 border-t border-luxury-border/40 bg-luxury-dark/30 space-y-4">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400/80 hover:text-red-300 hover:bg-red-950/20 rounded-lg transition-all cursor-pointer font-semibold uppercase tracking-wider"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Salir del POS</span>
            </button>
            <div className="text-center pt-2 border-t border-luxury-border/20">
              <p className="text-[8.5px] text-gold-400/80 font-bold tracking-wider font-mono">CREADO POR J.F.B SYSTEM</p>
              <p className="text-[8px] text-gold-500/60 font-mono mt-0.5">809-798-3301</p>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-h-0 overflow-y-auto bg-luxury-dark">
          {screenToRender}
        </main>
      </div>
    );
  }

  // ── MOBILE / ANDROID ───────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-luxury-dark relative">

      {/* Top Header Bar */}
      <div className="h-11 bg-luxury-black border-b border-luxury-border/50 px-4 flex justify-between items-center select-none shrink-0 safe-area-top">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-gold-400" />
          <span className="font-serif text-[11px] font-bold tracking-widest text-gold-300 uppercase">LUXURY POS</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-bold font-mono text-gold-200 bg-gold-950 border border-gold-900 px-1.5 py-0.5 rounded uppercase">
            {currentUser.role}
          </span>
          <button
            onClick={handleLogout}
            className="text-[9px] font-bold uppercase text-red-400 border border-red-950/40 bg-red-950/10 px-1.5 py-0.5 rounded cursor-pointer"
          >
            Salir
          </button>
        </div>
      </div>

      {/* Scrollable Screen */}
      <div className="flex-1 overflow-y-auto min-h-0 pb-16">
        {screenToRender}
      </div>

      {/* Popup menú "Más" */}
      {moreMenuOpen && hasMoreItems && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setMoreMenuOpen(false)}
        >
          <div
            className="absolute bottom-16 right-0 left-0 bg-luxury-black border-t border-luxury-border/60 shadow-2xl z-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-4 divide-x divide-luxury-border/40">
              {moreItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={idx}
                    onClick={() => { setActiveTab(item.id); setMoreMenuOpen(false); }}
                    className={`flex flex-col items-center justify-center py-3 transition-all cursor-pointer ${
                      isActive ? 'text-gold-300 bg-gold-950/20' : 'text-luxury-muted hover:text-gold-200'
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${isActive ? 'text-gold-400' : ''}`} />
                    <span className="text-[8px] font-semibold tracking-wider uppercase mt-1">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation Bar */}
      <div
        className="absolute bottom-0 left-0 right-0 bg-luxury-black border-t border-luxury-border/60 flex justify-around items-center select-none z-30 safe-area-bottom"
        style={{ height: '56px' }}
      >
        {/* Items fijos: Inicio, Ventas, Stock, Caja */}
        {fixedItems.map((item, idx) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={idx}
              onClick={() => { setActiveTab(item.id); setMoreMenuOpen(false); }}
              className={`flex flex-col items-center justify-center flex-1 h-full transition-all duration-150 relative cursor-pointer ${
                isActive ? 'text-gold-300' : 'text-luxury-muted'
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? 'scale-110 text-gold-400' : ''}`} />
              <span className="text-[8px] font-semibold tracking-wider uppercase mt-0.5">{item.label}</span>
              {item.badge && (
                <span className="absolute top-1 right-2 h-3.5 min-w-[14px] px-0.5 bg-amber-500 text-luxury-black font-mono font-bold text-[8px] rounded-full flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Botón "Más" — solo si hay items extra (Admin) */}
        {hasMoreItems && (
          <button
            onClick={() => setMoreMenuOpen(!moreMenuOpen)}
            className={`flex flex-col items-center justify-center flex-1 h-full transition-all cursor-pointer relative ${
              moreItems.some(i => i.id === activeTab) ? 'text-gold-300' : 'text-luxury-muted'
            }`}
          >
            {moreMenuOpen
              ? <ChevronUp className="h-5 w-5 text-gold-400" />
              : <SettingsIcon className={`h-5 w-5 ${moreItems.some(i => i.id === activeTab) ? 'scale-110 text-gold-400' : ''}`} />
            }
            <span className="text-[8px] font-semibold tracking-wider uppercase mt-0.5">
              {moreItems.find(i => i.id === activeTab)?.label ?? 'Más'}
            </span>
          </button>
        )}
      </div>

      {/* Global Confirm Dialog */}
      {confirmConfig && confirmConfig.isOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] select-none">
          <div className="bg-luxury-card border-2 border-gold-400 rounded-2xl max-w-sm w-full p-6 shadow-2xl flex flex-col gap-4">
            <div className="text-center space-y-2">
              <h3 className="text-base font-serif font-bold text-gold-100 tracking-wider uppercase">{confirmConfig.title}</h3>
              <p className="text-xs text-luxury-muted leading-relaxed">{confirmConfig.message}</p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={closeConfirm}
                className="flex-1 py-2.5 bg-luxury-black border border-luxury-border hover:border-gold-400 text-luxury-muted font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all cursor-pointer"
              >
                {confirmConfig.cancelText || 'Cancelar'}
              </button>
              <button
                onClick={() => { confirmConfig.onConfirm(); closeConfirm(); }}
                className={`flex-1 py-2.5 font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                  confirmConfig.isDanger
                    ? 'bg-gradient-to-r from-red-600 to-red-800 text-white'
                    : 'bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black'
                }`}
              >
                {confirmConfig.confirmText || 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
