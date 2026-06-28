/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../lib/AppContext';
import { Product, Sale } from '../types';
import { 
  TrendingUp, Package, AlertTriangle, Coins, ShoppingCart
} from 'lucide-react';

interface DashboardProps {
  onViewInvoice: (sale: Sale) => void;
}

export const Dashboard: React.FC<DashboardProps> = () => {
  const { sales, products, settings, lowStockCount, setActiveTab, currentUser } = useApp();

  // Compute stats
  const formatMoney = (val: number) => {
    return `${settings.currencySymbol}${val.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const completedSales = sales.filter(s => s.status === 'Completada');

  // Today's Sales
  const todayStr = new Date().toDateString();
  const salesToday = completedSales.filter(s => new Date(s.date).toDateString() === todayStr);
  const totalSalesToday = salesToday.reduce((sum, s) => sum + s.total, 0);

  // Total Revenue & Total Cost (COGS) & Profit Margin
  const totalRevenue = completedSales.reduce((sum, s) => sum + s.total, 0);
  
  // Calculate exact profit based on historic item costs saved at time of sale
  const totalProfit = completedSales.reduce((saleProfit, sale) => {
    const saleCost = sale.items.reduce((itemSum, item) => itemSum + (item.purchasePrice * item.quantity), 0);
    // Profit of this sale is: sale subtotal - sale cost - discounts (roughly total - tax - cost)
    // Actually, profit = subtotal - cost - discount. Let's do a accurate profit calculation:
    // Profit = Sum of (Item Price - Item Cost) * Quantity - Proportional discounts
    const itemsProfit = sale.items.reduce((itemSum, item) => itemSum + ((item.price - item.purchasePrice) * item.quantity), 0);
    // Deduct discount
    return saleProfit + Math.max(0, itemsProfit - sale.discountAmount);
  }, 0);

  const profitMarginPercent = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  // Active products & inventory value
  const totalStockItems = products.reduce((sum, p) => sum + p.stock, 0);
  const totalInventoryValue = products.reduce((sum, p) => sum + (p.price * p.stock), 0);

  // Handle Quick POS Button
  const handleGoToPOS = () => {
    setActiveTab('sales');
  };

  return (
    <div className="flex-1 p-5 space-y-6">
      
      {/* Elegantly Styled Welcome Header */}
      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-3">
        <div>
          <h3 className="text-lg font-serif font-bold text-gold-100 tracking-wider">
            BIENVENIDO, {currentUser?.fullName.toUpperCase() || 'USUARIO'}
          </h3>
          <p className="text-xs text-luxury-muted mt-0.5">
            Punto de venta activo • Rol: <span className="text-gold-400 font-semibold">{currentUser?.role || 'Empleado'}</span>
          </p>
        </div>
        <button
          onClick={handleGoToPOS}
          className="flex items-center gap-2 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black font-semibold text-xs py-2 px-4 rounded-lg shadow-md shadow-gold-500/10 hover:shadow-gold-500/20 hover:scale-102 active:scale-98 transition-all cursor-pointer tracking-wider uppercase"
        >
          <ShoppingCart className="h-4 w-4" />
          <span>Nueva Venta (POS)</span>
        </button>
      </div>

      {/* Grid of Key Performance Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Today's Sales */}
        <div className="bg-luxury-card border border-luxury-border/60 p-4 rounded-xl flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-16 w-16 bg-gradient-to-bl from-gold-500/5 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-luxury-muted font-bold tracking-wider uppercase">Ventas Hoy</span>
            <div className="h-7 w-7 rounded-lg bg-gold-950/40 border border-gold-800/40 flex items-center justify-center text-gold-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <h4 className="text-lg font-mono font-bold text-gold-100 tracking-tight">
              {formatMoney(totalSalesToday)}
            </h4>
            <span className="text-[9px] text-luxury-muted block mt-1">
              En {salesToday.length} transacciones
            </span>
          </div>
        </div>

        {/* Total Stocks */}
        <div className="bg-luxury-card border border-luxury-border/60 p-4 rounded-xl flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-16 w-16 bg-gradient-to-bl from-gold-500/5 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-luxury-muted font-bold tracking-wider uppercase">Unidades Stock</span>
            <div className="h-7 w-7 rounded-lg bg-gold-950/40 border border-gold-800/40 flex items-center justify-center text-gold-400">
              <Package className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <h4 className="text-lg font-mono font-bold text-gold-100 tracking-tight">
              {totalStockItems} pcs
            </h4>
            <span className="text-[9px] text-luxury-muted block mt-1">
              Valor: {formatMoney(totalInventoryValue)}
            </span>
          </div>
        </div>

        {/* Low Stock Warning */}
        <div 
          onClick={() => setActiveTab('inventory')}
          className={`bg-luxury-card border p-4 rounded-xl flex flex-col justify-between relative overflow-hidden group cursor-pointer transition-colors ${
            lowStockCount > 0 
              ? 'border-amber-950/60 hover:bg-amber-950/5' 
              : 'border-luxury-border/60'
          }`}
        >
          <div className="absolute top-0 right-0 h-16 w-16 bg-gradient-to-bl from-amber-500/5 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-luxury-muted font-bold tracking-wider uppercase">Alertas Stock</span>
            <div className={`h-7 w-7 rounded-lg flex items-center justify-center ${
              lowStockCount > 0 
                ? 'bg-amber-950/40 border border-amber-800 text-amber-400' 
                : 'bg-luxury-border/20 border border-luxury-border/50 text-luxury-muted'
            }`}>
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <h4 className={`text-lg font-mono font-bold tracking-tight ${lowStockCount > 0 ? 'text-amber-400' : 'text-gold-100'}`}>
              {lowStockCount} alertas
            </h4>
            <span className="text-[9px] text-luxury-muted block mt-1">
              {lowStockCount > 0 ? 'Requieren reabastecer' : 'Stock saludable'}
            </span>
          </div>
        </div>

        {/* Net Profits (Only admin can see exact, Employee sees general Sales) */}
        <div className="bg-luxury-card border border-luxury-border/60 p-4 rounded-xl flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 h-16 w-16 bg-gradient-to-bl from-gold-500/5 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-luxury-muted font-bold tracking-wider uppercase">
              {currentUser?.role === 'Administrador' ? 'Utilidad Neta' : 'Ventas Totales'}
            </span>
            <div className="h-7 w-7 rounded-lg bg-gold-950/40 border border-gold-800/40 flex items-center justify-center text-gold-400">
              <Coins className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4">
            <h4 className="text-lg font-mono font-bold text-gold-100 tracking-tight">
              {currentUser?.role === 'Administrador' ? formatMoney(totalProfit) : formatMoney(totalRevenue)}
            </h4>
            <span className="text-[9px] text-luxury-muted block mt-1">
              {currentUser?.role === 'Administrador' 
                ? `Margen comercial: ${profitMarginPercent.toFixed(1)}%` 
                : `${completedSales.length} transacciones registradas`}
            </span>
          </div>
        </div>

      </div>

    </div>
  );
};
