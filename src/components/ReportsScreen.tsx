/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../lib/AppContext';
import { 
  TrendingUp, Coins, Percent, FileText, ArrowUpRight, 
  ArrowDownRight, Landmark, Tag, AlertTriangle, ShieldX, Briefcase, Award, Loader2
} from 'lucide-react';
import { savePdfWithFeedback } from '../lib/pdfSaver';

export const ReportsScreen: React.FC = () => {
  const { sales, products, purchases, settings, currentUser } = useApp();
  const [isGenerating, setIsGenerating] = useState(false);

  // Guard Clause: Only Administrators can see advanced reports
  if (currentUser?.role !== 'Administrador') {
    return (
      <AccessDeniedPanel
        sales={sales}
        products={products}
        settings={settings}
        currentUser={currentUser}
      />
    );
  }

  // Currency Formatter
  const formatMoney = (val: number) => {
    return `${settings.currencySymbol}${val.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // 1. Core Calculations
  const completedSales = sales.filter(s => s.status === 'Completada');
  const cancelledSales = sales.filter(s => s.status === 'Cancelada');

  // Gross Revenue (Subtotal)
  const totalSubtotal = completedSales.reduce((sum, s) => sum + s.subtotal, 0);
  const totalDiscounts = completedSales.reduce((sum, s) => sum + s.discountAmount, 0);
  const totalTax = completedSales.reduce((sum, s) => sum + s.taxAmount, 0);
  const grossSales = completedSales.reduce((sum, s) => sum + s.total, 0);

  // Cost of Goods Sold (COGS) based on historic cost stored at time of sale
  const totalCOGS = completedSales.reduce((sum, sale) => {
    return sum + sale.items.reduce((itemSum, item) => itemSum + (item.purchasePrice * item.quantity), 0);
  }, 0);

  // Net Profit
  const netProfit = completedSales.reduce((saleProfit, sale) => {
    const saleCost = sale.items.reduce((itemSum, item) => itemSum + (item.purchasePrice * item.quantity), 0);
    const saleRevenueWithoutTax = sale.subtotal - sale.discountAmount;
    return saleProfit + Math.max(0, saleRevenueWithoutTax - saleCost);
  }, 0);

  const profitMarginPercent = totalSubtotal > 0 ? (netProfit / (totalSubtotal - totalDiscounts)) * 100 : 0;

  // Cancelled sales impact
  const totalLossFromCancellations = cancelledSales.reduce((sum, s) => sum + s.total, 0);

  // 3. Inventory Stats Calculations
  const totalProductsCount = products.length;
  const totalStockUnits = products.reduce((sum, p) => sum + p.stock, 0);
  const totalInventoryValueAtSalePrice = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const totalInventoryValueAtCostPrice = products.reduce((sum, p) => sum + (p.stock * p.purchasePrice), 0);
  const potentialInventoryProfit = Math.max(0, totalInventoryValueAtSalePrice - totalInventoryValueAtCostPrice);
  const lowStockProducts = products.filter(p => p.stock <= p.minStock);

  // 4. Download Premium PDF of Current Store General Status
  const downloadGeneralStatusPDF = async () => {
    if (isGenerating) return;
    setIsGenerating(true);

    try {
      const { default: jsPDF } = await import('jspdf');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const currency = settings.currencySymbol;

      const primaryGold = [204, 160, 48]; // #cca030
      const lightGold = [212, 175, 55]; // #d4af37
      const darkBlack = [12, 12, 14]; // #0c0c0e
      const logoBg = [20, 20, 22]; // #141416
      const lightGray = [250, 250, 250]; // #fafafa
      const cardBg = [252, 252, 252]; // #fcfcfc
      const borderGray = [229, 231, 235]; // #e5e7eb
      const textMuted = [156, 163, 175]; // #9ca3af
      const textDark = [17, 24, 39]; // #111827
      const textGray = [75, 85, 99]; // #4b5563

      // 1. Header Block
      pdf.setFillColor(darkBlack[0], darkBlack[1], darkBlack[2]);
      pdf.setDrawColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.setLineWidth(0.4);
      pdf.roundedRect(15, 15, 180, 32, 4, 4, 'FD');

      // Monogram Box
      pdf.setFillColor(logoBg[0], logoBg[1], logoBg[2]);
      pdf.roundedRect(22, 21, 12, 12, 2, 2, 'F');
      pdf.setFont('times', 'bold');
      pdf.setFontSize(15);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text('LL', 28, 29.5, { align: 'center' });

      // Titles
      pdf.setFont('times', 'bold');
      pdf.setFontSize(17);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text('LUXURY LIFESTYLE', 38, 27);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.5);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text('E L E G A N C I A   Q U E   S I E N T E', 38, 31.5);

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.setTextColor(255, 255, 255);
      pdf.text('REPORTE GENERAL DEL ESTADO DE LA TIENDA', 38, 38);

      // Metadata right column
      const todayDate = new Date();
      const reportDateStr = todayDate.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
      const reportTimeStr = todayDate.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8.5);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text('AUDITORÍA FINANCIERA', 188, 25, { align: 'right' });

      pdf.setFont('courier', 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(255, 255, 255);
      pdf.text(`Fecha: ${reportDateStr}`, 188, 31, { align: 'right' });
      pdf.text(`Hora: ${reportTimeStr}`, 188, 36, { align: 'right' });
      pdf.text(`Auditor: ${currentUser?.fullName || 'Administrador'}`, 188, 41, { align: 'right' });

      // 2. Section 1 Title: RESUMEN FINANCIERO (Ventas)
      let currentY = 54;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(darkBlack[0], darkBlack[1], darkBlack[2]);
      pdf.text('I. DESEMPEÑO FINANCIERO Y TRANSACCIONES', 15, currentY);

      pdf.setDrawColor(primaryGold[0], primaryGold[1], primaryGold[2]);
      pdf.setLineWidth(0.5);
      pdf.line(15, currentY + 1.5, 195, currentY + 1.5);

      // Three nice cards for financials
      currentY += 5;
      const cardW = 57;
      const cardH = 20;
      const cardGap = 4.5;

      // Card 1: Ingresos Brutos
      pdf.setFillColor(cardBg[0], cardBg[1], cardBg[2]);
      pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      pdf.setLineWidth(0.3);
      pdf.roundedRect(15, currentY, cardW, cardH, 2, 2, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7);
      pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.text('VENTAS BRUTAS', 19, currentY + 5.5);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
      pdf.text(`${currency}${grossSales.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 19, currentY + 11.5);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(6.5);
      pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
      pdf.text(`Subtotal: ${currency}${totalSubtotal.toLocaleString('es-MX', { maximumFractionDigits: 0 })} | IVA: ${currency}${totalTax.toLocaleString('es-MX', { maximumFractionDigits: 0 })}`, 19, currentY + 16.5);

      // Card 2: Costo de Ventas (COGS)
      pdf.setFillColor(cardBg[0], cardBg[1], cardBg[2]);
      pdf.roundedRect(15 + cardW + cardGap, currentY, cardW, cardH, 2, 2, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7);
      pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.text('COSTO DE VENTAS (COGS)', 15 + cardW + cardGap + 4, currentY + 5.5);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
      pdf.text(`${currency}${totalCOGS.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 15 + cardW + cardGap + 4, currentY + 11.5);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(6.5);
      pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
      pdf.text(`Descuentos otorgados: ${currency}${totalDiscounts.toLocaleString('es-MX', { maximumFractionDigits: 0 })}`, 15 + cardW + cardGap + 4, currentY + 16.5);

      // Card 3: Utilidad Neta (Net Profit)
      pdf.setFillColor(logoBg[0], logoBg[1], logoBg[2]);
      pdf.setDrawColor(primaryGold[0], primaryGold[1], primaryGold[2]);
      pdf.roundedRect(15 + (cardW + cardGap) * 2, currentY, cardW, cardH, 2, 2, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7);
      pdf.setTextColor(primaryGold[0], primaryGold[1], primaryGold[2]);
      pdf.text('UTILIDAD NETA ESTIMADA', 15 + (cardW + cardGap) * 2 + 4, currentY + 5.5);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(255, 255, 255);
      pdf.text(`${currency}${netProfit.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 15 + (cardW + cardGap) * 2 + 4, currentY + 11.5);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text(`Margen neto: ${profitMarginPercent.toFixed(1)}%`, 15 + (cardW + cardGap) * 2 + 4, currentY + 16.5);

      // Add sales overview items
      currentY += cardH + 4;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.5);
      pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
      
      const totalSalesCount = sales.length;
      const completedCount = completedSales.length;
      const cancelledCount = cancelledSales.length;

      pdf.text(`• Total de folios de venta generados: ${totalSalesCount}`, 17, currentY + 4);
      pdf.text(`• Ventas completadas con éxito: ${completedCount}`, 17, currentY + 8);
      if (cancelledCount > 0) {
        pdf.setTextColor(220, 38, 38); // Red
        pdf.text(`• Transacciones canceladas: ${cancelledCount} (Pérdida potencial: ${currency}${totalLossFromCancellations.toLocaleString('es-MX', { minimumFractionDigits: 2 })})`, 17, currentY + 12);
        pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
      } else {
        pdf.text(`• Transacciones canceladas: 0 (Operación impecable sin incidencias)`, 17, currentY + 12);
      }

      // 3. Section 2 Title: ESTADO DE INVENTARIO (Inventory)
      currentY += 19;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(darkBlack[0], darkBlack[1], darkBlack[2]);
      pdf.text('II. VALORIZACIÓN Y ESTADO DE INVENTARIOS', 15, currentY);

      pdf.setDrawColor(primaryGold[0], primaryGold[1], primaryGold[2]);
      pdf.line(15, currentY + 1.5, 195, currentY + 1.5);

      currentY += 5;
      // Let's create two equal-width cards for inventory values
      const invCardW = 87;
      const invCardH = 22;
      const invCardGap = 6;

      // Card 1: Inventory Cost Valuation
      pdf.setFillColor(cardBg[0], cardBg[1], cardBg[2]);
      pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      pdf.roundedRect(15, currentY, invCardW, invCardH, 2, 2, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7.5);
      pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.text('VALORACIÓN DE INVENTARIO AL COSTO (COMPRA)', 19, currentY + 6);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(12);
      pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
      pdf.text(`${currency}${totalInventoryValueAtCostPrice.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 19, currentY + 12.5);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7);
      pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
      pdf.text(`Artículos totales en almacén: ${totalStockUnits} pz`, 19, currentY + 17.5);

      // Card 2: Inventory Sale Valuation
      pdf.setFillColor(cardBg[0], cardBg[1], cardBg[2]);
      pdf.roundedRect(15 + invCardW + invCardGap, currentY, invCardW, invCardH, 2, 2, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7.5);
      pdf.setTextColor(primaryGold[0], primaryGold[1], primaryGold[2]);
      pdf.text('VALORACIÓN ESTIMADA A PRECIO DE VENTA', 15 + invCardW + invCardGap + 4, currentY + 6);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(12);
      pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
      pdf.text(`${currency}${totalInventoryValueAtSalePrice.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 15 + invCardW + invCardGap + 4, currentY + 12.5);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7);
      pdf.setTextColor(primaryGold[0], primaryGold[1], primaryGold[2]);
      pdf.text(`Utilidad latente esperada: ${currency}${potentialInventoryProfit.toLocaleString('es-MX', { maximumFractionDigits: 0 })}`, 15 + invCardW + invCardGap + 4, currentY + 17.5);

      // Details list below cards
      currentY += invCardH + 4;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.5);
      pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
      pdf.text(`• Gama de productos de lujo activos en catálogo: ${totalProductsCount} líneas de productos`, 17, currentY + 4);

      if (lowStockProducts.length > 0) {
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(217, 119, 6); // Amber
        pdf.text(`• ALERTA DE STOCK: Se detectan ${lowStockProducts.length} productos en stock mínimo o desabastecidos.`, 17, currentY + 8);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
      } else {
        pdf.text(`• Salud de Almacén: Todos los productos cuentan con niveles de stock óptimos sobre el mínimo razonable.`, 17, currentY + 8);
      }

      // 5. Signature and brand certificate
      currentY = Math.max(currentY + 20, 248);
      pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      pdf.setLineWidth(0.2);
      pdf.line(15, currentY, 195, currentY);

      // Signature line
      pdf.setDrawColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.line(75, currentY + 12, 135, currentY + 12);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
      pdf.text(currentUser?.fullName.toUpperCase() || 'ADMINISTRADOR GENERAL', 105, currentY + 16, { align: 'center' });
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.5);
      pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.text('Firma Autorizada y Sello Comercial', 105, currentY + 19.5, { align: 'center' });

      // Clean footer
      pdf.setFont('times', 'italic');
      pdf.setFontSize(10);
      pdf.setTextColor(primaryGold[0], primaryGold[1], primaryGold[2]);
      pdf.text('LUXURY LIFESTYLE — SISTEMA DE AUDITORÍA CERTIFICADO', 105, currentY + 27, { align: 'center' });

      // Guardado universal (navegador + APK)
      await savePdfWithFeedback(
        pdf,
        `Estado_General_Luxury_${reportDateStr.replace(/\//g, '-')}.pdf`,
        { openAfterSave: true, shareTitle: 'Estado General Luxury Lifestyle' }
      );
    } catch (err: any) {
      console.error('[ReportsScreen] Error generando PDF:', err);
      try {
        window.alert(
          'No se pudo generar el Estado General PDF.\n\nDetalle: ' +
          (err?.message || 'error desconocido')
        );
      } catch { /* noop */ }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex-1 p-4 space-y-6 bg-luxury-dark select-none animate-fadeIn">
      
      {/* Page Title & Print Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-lg font-serif font-bold text-gold-100 tracking-wider">
            ESTADÍSTICAS Y REPORTES
          </h3>
          <p className="text-xs text-luxury-muted mt-0.5">
            Auditoría financiera, márgenes comerciales e impacto de marca
          </p>
        </div>
        <button
          onClick={downloadGeneralStatusPDF}
          disabled={isGenerating}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-300 hover:to-gold-500 disabled:opacity-60 disabled:cursor-wait text-luxury-black font-bold text-xs uppercase tracking-wider rounded-lg shadow-md hover:scale-102 transition-all cursor-pointer shrink-0"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
              <span>Generando PDF...</span>
            </>
          ) : (
            <>
              <FileText className="h-4.5 w-4.5" />
              <span>Imprimir Estado General (PDF)</span>
            </>
          )}
        </button>
      </div>

      {/* CORE FINANCIALS GRID */}
      <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 gap-4">
        
        {/* Gross Revenue */}
        <div className="bg-luxury-card border border-luxury-border/60 p-4 rounded-xl relative overflow-hidden group">
          <div className="flex justify-between items-center text-[9px] text-luxury-muted font-bold tracking-wider uppercase">
            <span>Ventas Brutas</span>
            <TrendingUp className="h-4 w-4 text-gold-400" />
          </div>
          <div className="mt-4">
            <h4 className="text-lg font-mono font-bold text-gold-100">{formatMoney(grossSales)}</h4>
            <span className="text-[9px] text-luxury-muted block mt-1">
              Subtotal: {formatMoney(totalSubtotal)} • IVA: {formatMoney(totalTax)}
            </span>
          </div>
        </div>

        {/* Cost of Goods Sold (COGS) */}
        <div className="bg-luxury-card border border-luxury-border/60 p-4 rounded-xl relative overflow-hidden group">
          <div className="flex justify-between items-center text-[9px] text-luxury-muted font-bold tracking-wider uppercase">
            <span>Costo de Ventas (COGS)</span>
            <Briefcase className="h-4 w-4 text-gold-400" />
          </div>
          <div className="mt-4">
            <h4 className="text-lg font-mono font-bold text-gold-100">{formatMoney(totalCOGS)}</h4>
            <span className="text-[9px] text-luxury-muted block mt-1">
              Descuentos aplicados: {formatMoney(totalDiscounts)}
            </span>
          </div>
        </div>

        {/* Net Earnings / Ebitda */}
        <div className="bg-luxury-card border border-gold-400/40 p-4 rounded-xl relative overflow-hidden group shadow-lg shadow-gold-500/5">
          <div className="absolute top-0 right-0 h-16 w-16 bg-gradient-to-bl from-gold-500/5 to-transparent rounded-bl-full pointer-events-none" />
          <div className="flex justify-between items-center text-[9px] text-gold-300 font-bold tracking-wider uppercase">
            <span>Utilidad Neta</span>
            <Coins className="h-4 w-4 text-gold-400" />
          </div>
          <div className="mt-4">
            <h4 className="text-lg font-mono font-bold text-transparent bg-clip-text bg-gradient-to-r from-gold-300 via-gold-100 to-gold-400">
              {formatMoney(netProfit)}
            </h4>
            <span className="text-[9px] text-gold-300/70 font-semibold block mt-1 uppercase tracking-wider flex items-center gap-1">
              <Percent className="h-3 w-3" />
              Margen neto: {profitMarginPercent.toFixed(1)}%
            </span>
          </div>
        </div>

      </div>

      {/* WARNING NOTIFICATION IF CANCELLED SALES PRESENT */}
      {cancelledSales.length > 0 && (
        <div className="p-3 bg-red-950/20 border border-red-900/40 rounded-xl flex gap-2.5 items-center text-red-200 text-xs">
          <AlertTriangle className="h-4.5 w-4.5 text-red-400 shrink-0" />
          <p>
            Se registran <strong>{cancelledSales.length} folios cancelados</strong> que restaron un valor total de <strong>{formatMoney(totalLossFromCancellations)}</strong> en transacciones potenciales. El stock fue devuelto correctamente al inventario.
          </p>
        </div>
      )}

      {/* DETAILED ANALYSIS TABS AND TABLES */}
      <div className="grid grid-cols-1 gap-4">
        
        {/* Valorización de Inventario */}
        <div className="bg-luxury-card border border-luxury-border/60 rounded-xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-luxury-border/50 bg-luxury-black/30 flex items-center gap-2">
            <Landmark className="h-4.5 w-4.5 text-gold-400" />
            <h4 className="text-xs font-serif font-bold text-gold-100 tracking-widest uppercase">Valorización de Inventario</h4>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center py-1.5 border-b border-luxury-border/20 text-xs">
                <span className="text-luxury-muted">Líneas de Productos en Catálogo:</span>
                <span className="font-mono font-bold text-gold-100">{totalProductsCount}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-luxury-border/20 text-xs">
                <span className="text-luxury-muted">Unidades Físicas en Almacén:</span>
                <span className="font-mono font-bold text-gold-100">{totalStockUnits} pz</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-luxury-border/20 text-xs">
                <span className="text-luxury-muted">Valor de Inventario (Precio de Costo):</span>
                <span className="font-mono font-bold text-gold-100">{formatMoney(totalInventoryValueAtCostPrice)}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-luxury-border/20 text-xs">
                <span className="text-luxury-muted">Valor de Inventario (Precio de Venta):</span>
                <span className="font-mono font-bold text-gold-100">{formatMoney(totalInventoryValueAtSalePrice)}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 text-xs font-semibold">
                <span className="text-gold-400">Margen de Utilidad Latente:</span>
                <span className="font-mono font-bold text-gold-400">{formatMoney(potentialInventoryProfit)}</span>
              </div>
            </div>

            {lowStockProducts.length > 0 ? (
              <div className="p-2.5 bg-amber-950/20 border border-amber-900/30 rounded-lg text-amber-300 text-[10px] leading-relaxed flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                <span>Atención: Hay <strong>{lowStockProducts.length} productos</strong> con niveles por debajo del stock mínimo.</span>
              </div>
            ) : (
              <div className="p-2.5 bg-green-950/25 border border-green-900/30 rounded-lg text-green-300 text-[10px] leading-relaxed">
                ✓ Todos los artículos en catálogo poseen un stock saludable sobre el mínimo estipulado.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Decorative Statement signature */}
      <div className="p-4 bg-luxury-black/40 border border-luxury-border/30 rounded-xl text-center">
        <p className="text-[9px] text-luxury-muted font-mono tracking-widest uppercase">
          REPORTE GENERAL AUTORIZADO CON ESTADO DE PERSISTENCIA EN CONFORMIDAD CON NORMAS LOCALES
        </p>
      </div>

    </div>
  );
};

/* ─────────────────────────────────────────────────────────────────
 * AccessDeniedPanel
 *
 * Pantalla mostrada cuando el usuario NO es Administrador.
 * Antes: solo un mensaje de bloqueo. Ahora: además permite descargar
 * un "Resumen Operativo Básico" (sin costos ni márgenes confidenciales)
 * para que cualquier rol pueda generar un PDF de turno.
 * ───────────────────────────────────────────────────────────────── */
interface AccessDeniedProps {
  sales: any[];
  products: any[];
  settings: any;
  currentUser: any;
}

const AccessDeniedPanel: React.FC<AccessDeniedProps> = ({ sales, products, settings, currentUser }) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const downloadBasicReportPDF = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    try {
      const { default: jsPDF } = await import('jspdf');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const currency = settings.currencySymbol;

      const lightGold = [212, 175, 55];
      const darkBlack = [12, 12, 14];
      const logoBg = [20, 20, 22];
      const textDark = [17, 24, 39];
      const textMuted = [156, 163, 175];

      // Header
      pdf.setFillColor(darkBlack[0], darkBlack[1], darkBlack[2]);
      pdf.setDrawColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.setLineWidth(0.4);
      pdf.roundedRect(15, 15, 180, 32, 4, 4, 'FD');
      pdf.setFillColor(logoBg[0], logoBg[1], logoBg[2]);
      pdf.roundedRect(22, 21, 12, 12, 2, 2, 'F');
      pdf.setFont('times', 'bold');
      pdf.setFontSize(15);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text('LL', 28, 29.5, { align: 'center' });
      pdf.setFontSize(17);
      pdf.text('LUXURY LIFESTYLE', 38, 27);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.5);
      pdf.text('E L E G A N C I A   Q U E   S I E N T E', 38, 31.5);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.setTextColor(255, 255, 255);
      pdf.text('RESUMEN OPERATIVO DE TURNO', 38, 38);

      const today = new Date();
      const dateStr = today.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
      const timeStr = today.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(9);
      pdf.setTextColor(255, 255, 255);
      pdf.text(`Fecha: ${dateStr}`, 188, 31, { align: 'right' });
      pdf.text(`Hora: ${timeStr}`, 188, 36, { align: 'right' });
      pdf.text(`Cajero: ${currentUser?.fullName || '—'}`, 188, 41, { align: 'right' });

      // Cuerpo: solo info no-confidencial
      const completed = sales.filter((s: any) => s.status === 'Completada');
      const cancelled = sales.filter((s: any) => s.status === 'Cancelada');
      const gross = completed.reduce((sum: number, s: any) => sum + s.total, 0);
      const totalUnits = products.reduce((sum: number, p: any) => sum + p.stock, 0);

      let y = 60;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(darkBlack[0], darkBlack[1], darkBlack[2]);
      pdf.text('Indicadores operativos del turno', 15, y);
      pdf.setDrawColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.line(15, y + 1.5, 195, y + 1.5);

      y += 10;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
      pdf.text(`• Folios completados:      ${completed.length}`, 18, y);
      y += 7;
      pdf.text(`• Folios cancelados:       ${cancelled.length}`, 18, y);
      y += 7;
      pdf.text(`• Total cobrado (bruto):   ${currency}${gross.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 18, y);
      y += 7;
      pdf.text(`• Líneas de producto:      ${products.length}`, 18, y);
      y += 7;
      pdf.text(`• Unidades en almacén:     ${totalUnits} pz`, 18, y);

      y += 20;
      pdf.setFontSize(8);
      pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.text(
        'Este resumen no incluye márgenes, costos ni utilidades. Para auditoría completa consulta a un Administrador.',
        15, y, { maxWidth: 180 }
      );

      // Footer
      pdf.setFont('times', 'italic');
      pdf.setFontSize(10);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text('LUXURY LIFESTYLE — Resumen de Cajero', 105, 280, { align: 'center' });

      await savePdfWithFeedback(
        pdf,
        `Resumen_Turno_${dateStr.replace(/\//g, '-')}.pdf`,
        { openAfterSave: true, shareTitle: 'Resumen de Turno' }
      );
    } catch (err: any) {
      console.error('[AccessDeniedPanel] PDF error:', err);
      try {
        window.alert('No se pudo generar el PDF: ' + (err?.message || 'error desconocido'));
      } catch { /* noop */ }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center items-center p-8 text-center bg-luxury-dark select-none animate-fadeIn">
      <div className="w-16 h-16 rounded-full border border-red-500/30 bg-red-950/20 flex items-center justify-center text-red-400 mb-4 animate-pulse">
        <ShieldX className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-serif font-bold text-gold-100 tracking-wider">
        ACCESO DENEGADO
      </h3>
      <p className="text-xs text-luxury-muted max-w-xs mt-2 leading-relaxed">
        Los reportes financieros detallados contienen información comercial confidencial de alta gama y solo están disponibles para el rol de <span className="text-gold-400 font-semibold">Administrador</span>.
      </p>

      <div className="mt-8 pt-6 border-t border-luxury-border/30 max-w-sm">
        <p className="text-[10px] text-luxury-muted tracking-wider uppercase mb-3">
          Sin embargo, puedes descargar un resumen operativo de tu turno:
        </p>
        <button
          onClick={downloadBasicReportPDF}
          disabled={isGenerating}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-gold-400 to-gold-600 hover:from-gold-300 hover:to-gold-500 disabled:opacity-60 disabled:cursor-wait text-luxury-black font-bold text-xs uppercase tracking-wider rounded-lg shadow-md hover:scale-102 transition-all cursor-pointer mx-auto"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Generando PDF...</span>
            </>
          ) : (
            <>
              <FileText className="h-4 w-4" />
              <span>Descargar Resumen de Turno (PDF)</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
