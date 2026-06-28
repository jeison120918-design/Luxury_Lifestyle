/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cierres de Caja — Apartado único del sistema.
 *
 * Funcionalidades:
 *  • Generación AUTOMÁTICA del cierre del día actual (botón "Cerrar caja del día").
 *  • Cierres de días pasados se generan automáticamente al iniciar la app
 *    (ver AppContext).
 *  • Historial cronológico (descendente) de cierres con totales del día.
 *  • Descarga individual del cierre en PDF tamaño A4.
 *  • Descarga del Estado General consolidado en PDF tamaño A4.
 *  • Vista por rol: Administrador ve todo; Empleado ve cierres pero no puede eliminar.
 */

import React, { useState, useMemo } from 'react';
import { useApp } from '../lib/AppContext';
import type { CashClosing } from '../types';
import { savePdfWithFeedback } from '../lib/pdfSaver';
import {
  CalendarDays, Download, FileText, Lock, Trash2,
  TrendingUp, ShieldCheck, ChevronDown, ChevronUp, Sparkles
} from 'lucide-react';

export const CashClosingScreen: React.FC = () => {
  const {
    cashClosings, generateCashClosingForToday, deleteCashClosing,
    settings, currentUser, sales, products, purchases, showConfirm
  } = useApp();

  const isAdmin = currentUser?.role === 'Administrador';
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingGeneral, setIsGeneratingGeneral] = useState(false);
  const [generatingPdfId, setGeneratingPdfId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notes, setNotes] = useState<string>('');

  const formatMoney = (val: number) =>
    `${settings.currencySymbol} ${val.toLocaleString('es-MX', {
      minimumFractionDigits: 2, maximumFractionDigits: 2,
    })}`;

  const formatLongDate = (ymd: string) => {
    const [y, m, d] = ymd.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('es-MX', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    });
  };

  const sortedClosings = useMemo(
    () => [...cashClosings].sort((a, b) => (a.date < b.date ? 1 : -1)),
    [cashClosings]
  );

  const todayYMD = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const todayAlreadyClosed = sortedClosings.some(c => c.date === todayYMD);

  // ─── Resumen agregado de los últimos 30 días ───
  const summary30 = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const cutoffYMD = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
    const recent = sortedClosings.filter(c => c.date >= cutoffYMD);
    return {
      count: recent.length,
      gross: recent.reduce((s, c) => s + c.totalGross, 0),
      profit: recent.reduce((s, c) => s + c.netProfit, 0),
      sales: recent.reduce((s, c) => s + c.salesCount, 0),
    };
  }, [sortedClosings]);

  // ─── Acción: cerrar caja del día ───
  const handleCloseToday = () => {
    if (!currentUser) return;
    const action = () => {
      setIsGenerating(true);
      try {
        const closing = generateCashClosingForToday(notes);
        if (!closing) {
          alert('No se pudo generar el cierre. Verifica que tengas sesión iniciada.');
        } else {
          setNotes('');
          alert(`Cierre del día generado correctamente.\n\nNúmero: ${closing.closingNumber}`);
        }
      } catch (e: any) {
        alert('Error al generar el cierre: ' + (e?.message || e));
      } finally {
        setIsGenerating(false);
      }
    };

    if (todayAlreadyClosed) {
      showConfirm({
        title: 'Re-generar cierre de hoy',
        message: 'Ya existe un cierre para el día de hoy. ¿Deseas reemplazarlo con los datos más recientes?',
        confirmText: 'Regenerar',
        onConfirm: action,
      });
    } else {
      action();
    }
  };

  // ─── Helpers de dibujo PDF ───
  const drawHeaderA4 = (pdf: any, title: string, subtitle: string) => {
    const primaryGold: [number, number, number] = [204, 160, 48];
    const darkBlack: [number, number, number] = [12, 12, 14];
    const textMuted: [number, number, number] = [156, 163, 175];

    // Fondo cabecera
    pdf.setFillColor(...darkBlack);
    pdf.rect(0, 0, 210, 38, 'F');

    // Barra dorada decorativa
    pdf.setFillColor(...primaryGold);
    pdf.rect(0, 38, 210, 1.2, 'F');

    // Logo / monograma
    pdf.setDrawColor(...primaryGold);
    pdf.setLineWidth(0.6);
    pdf.roundedRect(12, 8, 22, 22, 2, 2, 'D');
    pdf.setFont('times', 'bold');
    pdf.setFontSize(14);
    pdf.setTextColor(...primaryGold);
    pdf.text('LL', 23, 22, { align: 'center' });

    // Nombre del negocio
    pdf.setFont('times', 'bold');
    pdf.setFontSize(16);
    pdf.setTextColor(...primaryGold);
    pdf.text(settings.businessName || 'Luxury Lifestyle Boutique', 40, 16);

    // Title & Subtitle
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.setTextColor(255, 255, 255);
    pdf.text(title.toUpperCase(), 40, 23);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(...textMuted);
    pdf.text(subtitle, 40, 28);

    // Datos de contacto a la derecha
    pdf.setFontSize(7.5);
    pdf.setTextColor(...textMuted);
    pdf.text(settings.address || '', 198, 14, { align: 'right' });
    pdf.text(settings.phone || '', 198, 18, { align: 'right' });
    pdf.text('Emitido: ' + new Date().toLocaleString('es-MX'), 198, 22, { align: 'right' });
  };

  const drawFooterA4 = (pdf: any, pageNum: number, totalPages: number) => {
    const textMuted: [number, number, number] = [120, 120, 120];
    const primaryGold: [number, number, number] = [204, 160, 48];

    pdf.setDrawColor(...primaryGold);
    pdf.setLineWidth(0.3);
    pdf.line(15, 285, 195, 285);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7);
    pdf.setTextColor(...textMuted);
    pdf.text('CREADO POR J.F.B SYSTEM • 809-798-3301', 15, 290);
    pdf.text(`Página ${pageNum} de ${totalPages}`, 195, 290, { align: 'right' });
    pdf.text('Documento confidencial — Luxury Lifestyle POS', 105, 290, { align: 'center' });
  };

  // ─── Descarga: PDF A4 de un cierre individual ───
  const downloadClosingPDF = async (closing: CashClosing) => {
    setGeneratingPdfId(closing.id);
    try {
      const { default: jsPDF } = await import('jspdf');
      const pdf = new jsPDF('p', 'mm', 'a4');

      const primaryGold: [number, number, number] = [204, 160, 48];
      const cardBg: [number, number, number] = [252, 252, 252];
      const borderGray: [number, number, number] = [229, 231, 235];
      const textDark: [number, number, number] = [17, 24, 39];
      const textMuted: [number, number, number] = [110, 115, 125];
      const successGreen: [number, number, number] = [16, 122, 87];
      const dangerRed: [number, number, number] = [180, 35, 45];

      drawHeaderA4(
        pdf,
        'Cierre de Caja Diario',
        `${closing.closingNumber}  •  ${formatLongDate(closing.date)}`
      );

      // Caja con datos generales del cierre
      let y = 48;
      pdf.setFillColor(...cardBg);
      pdf.setDrawColor(...borderGray);
      pdf.roundedRect(15, y, 180, 22, 2, 2, 'FD');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.setTextColor(...textMuted);
      pdf.text('GENERADO POR', 20, y + 6);
      pdf.text('FECHA Y HORA DE GENERACIÓN', 110, y + 6);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(...textDark);
      pdf.text(closing.generatedByUserName, 20, y + 12);
      pdf.text(new Date(closing.generatedAt).toLocaleString('es-MX'), 110, y + 12);

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.setTextColor(...textMuted);
      pdf.text('NÚMERO DE CIERRE', 20, y + 17);
      pdf.text('VENTAS PROCESADAS', 110, y + 17);

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      pdf.setTextColor(...textDark);
      pdf.text(closing.closingNumber, 20 + 30, y + 17);
      pdf.text(
        `${closing.salesCount} completadas / ${closing.cancelledCount} canceladas`,
        110 + 35, y + 17
      );

      // ─── Bloque grande con TOTAL BRUTO + UTILIDAD NETA ───
      y = 76;
      pdf.setFillColor(15, 15, 18);
      pdf.roundedRect(15, y, 180, 30, 2, 2, 'F');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.setTextColor(...primaryGold);
      pdf.text('TOTAL BRUTO DEL DÍA', 25, y + 9);
      pdf.text('UTILIDAD NETA DEL DÍA', 115, y + 9);

      pdf.setFont('times', 'bold');
      pdf.setFontSize(20);
      pdf.setTextColor(...primaryGold);
      pdf.text(formatMoney(closing.totalGross), 25, y + 22);
      pdf.setTextColor(closing.netProfit >= 0 ? 240 : 255, closing.netProfit >= 0 ? 240 : 200, closing.netProfit >= 0 ? 240 : 200);
      pdf.text(formatMoney(closing.netProfit), 115, y + 22);

      // ─── Desglose financiero ───
      y = 114;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(...textDark);
      pdf.text('Desglose Financiero', 15, y);
      pdf.setDrawColor(...primaryGold);
      pdf.setLineWidth(0.5);
      pdf.line(15, y + 1.5, 75, y + 1.5);

      const rows: Array<[string, string, [number, number, number]]> = [
        ['Subtotal (sin impuestos)', formatMoney(closing.totalSubtotal), textDark],
        ['Descuentos otorgados', '- ' + formatMoney(closing.totalDiscounts), dangerRed],
        [`Impuesto (ITBIS ${settings.taxRate}%)`, formatMoney(closing.totalTax), textDark],
        ['Costo de mercancía vendida (COGS)', '- ' + formatMoney(closing.totalCOGS), dangerRed],
        ['Utilidad neta calculada', formatMoney(closing.netProfit), closing.netProfit >= 0 ? successGreen : dangerRed],
      ];

      y += 8;
      pdf.setFontSize(9);
      for (const [label, value, color] of rows) {
        pdf.setDrawColor(...borderGray);
        pdf.line(15, y + 4, 195, y + 4);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(...textDark);
        pdf.text(label, 17, y + 1);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(...color);
        pdf.text(value, 193, y + 1, { align: 'right' });
        y += 6;
      }

      // ─── Desglose por método de pago ───
      y += 8;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(...textDark);
      pdf.text('Métodos de Pago', 15, y);
      pdf.setDrawColor(...primaryGold);
      pdf.line(15, y + 1.5, 60, y + 1.5);
      y += 8;

      const payRows: Array<[string, number]> = [
        ['Efectivo', closing.paymentCash],
        ['Tarjeta', closing.paymentCard],
        ['Transferencia', closing.paymentTransfer],
      ];

      for (const [label, val] of payRows) {
        const pct = closing.totalGross > 0 ? (val / closing.totalGross) * 100 : 0;
        pdf.setDrawColor(...borderGray);
        pdf.line(15, y + 4, 195, y + 4);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9);
        pdf.setTextColor(...textDark);
        pdf.text(label, 17, y + 1);
        pdf.setTextColor(...textMuted);
        pdf.text(`${pct.toFixed(1)}%`, 130, y + 1);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(...textDark);
        pdf.text(formatMoney(val), 193, y + 1, { align: 'right' });
        y += 6;
      }

      // ─── Notas ───
      if (closing.notes) {
        y += 8;
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(10);
        pdf.setTextColor(...textDark);
        pdf.text('Notas del cierre', 15, y);
        pdf.setDrawColor(...primaryGold);
        pdf.line(15, y + 1.5, 60, y + 1.5);
        y += 7;
        pdf.setFont('helvetica', 'italic');
        pdf.setFontSize(9);
        pdf.setTextColor(...textDark);
        const lines = pdf.splitTextToSize(closing.notes, 180);
        pdf.text(lines, 15, y);
        y += lines.length * 5;
      }

      // ─── Firma & sello ───
      y = Math.max(y + 15, 240);
      pdf.setDrawColor(...textMuted);
      pdf.setLineWidth(0.4);
      pdf.line(25, y, 90, y);
      pdf.line(120, y, 185, y);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(...textMuted);
      pdf.text('Cajero / Responsable', 57, y + 4, { align: 'center' });
      pdf.text('Supervisor / Administrador', 152, y + 4, { align: 'center' });

      drawFooterA4(pdf, 1, 1);

      await savePdfWithFeedback(
        pdf,
        `Cierre_Caja_${closing.date}_${closing.closingNumber}.pdf`,
        { openAfterSave: true, shareTitle: `Cierre ${closing.closingNumber}` }
      );
    } catch (e: any) {
      alert('No se pudo generar el PDF del cierre.\n\n' + (e?.message || e));
      console.error(e);
    } finally {
      setGeneratingPdfId(null);
    }
  };

  // ─── Descarga: Estado General Consolidado PDF A4 ───
  const downloadGeneralStatePDF = async () => {
    setIsGeneratingGeneral(true);
    try {
      const { default: jsPDF } = await import('jspdf');
      const pdf = new jsPDF('p', 'mm', 'a4');

      const primaryGold: [number, number, number] = [204, 160, 48];
      const cardBg: [number, number, number] = [252, 252, 252];
      const borderGray: [number, number, number] = [229, 231, 235];
      const textDark: [number, number, number] = [17, 24, 39];
      const textMuted: [number, number, number] = [110, 115, 125];
      const successGreen: [number, number, number] = [16, 122, 87];

      drawHeaderA4(
        pdf,
        'Estado General Consolidado',
        'Resumen ejecutivo del negocio — inventario, ventas, compras y utilidad'
      );

      // ─── Métricas globales ───
      const completed = sales.filter(s => s.status === 'Completada');
      const cancelled = sales.filter(s => s.status === 'Cancelada');
      const grossSales = completed.reduce((s, x) => s + x.total, 0);
      const totalCOGS = completed.reduce(
        (s, x) => s + x.items.reduce((a, it) => a + it.purchasePrice * it.quantity, 0),
        0
      );
      const netProfit = completed.reduce((s, x) => {
        const cost = x.items.reduce((a, it) => a + it.purchasePrice * it.quantity, 0);
        return s + ((x.subtotal - x.discountAmount) - cost);
      }, 0);
      const totalProductsCount = products.length;
      const totalStockUnits = products.reduce((s, p) => s + p.stock, 0);
      const inventoryAtCost = products.reduce((s, p) => s + p.stock * p.purchasePrice, 0);
      const inventoryAtSale = products.reduce((s, p) => s + p.stock * p.price, 0);
      const lowStock = products.filter(p => p.stock <= p.minStock).length;
      const totalPurchasesValue = purchases.reduce((s, p) => s + p.total, 0);

      let y = 48;
      // Tarjetas KPI
      const kpis: Array<[string, string, [number, number, number]]> = [
        ['Ventas Brutas', formatMoney(grossSales), primaryGold],
        ['Utilidad Neta', formatMoney(netProfit), netProfit >= 0 ? successGreen : [180, 35, 45]],
        ['Ventas Completadas', String(completed.length), textDark],
        ['Ventas Canceladas', String(cancelled.length), textDark],
      ];

      const cardW = 42; const cardH = 22; const gap = 4;
      kpis.forEach((kpi, i) => {
        const x = 15 + (cardW + gap) * i;
        pdf.setFillColor(...cardBg);
        pdf.setDrawColor(...borderGray);
        pdf.roundedRect(x, y, cardW, cardH, 1.5, 1.5, 'FD');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7);
        pdf.setTextColor(...textMuted);
        pdf.text(kpi[0].toUpperCase(), x + 3, y + 6);
        pdf.setFont('times', 'bold');
        pdf.setFontSize(12);
        pdf.setTextColor(...kpi[2]);
        pdf.text(kpi[1], x + 3, y + 16);
      });

      // ─── Sección financiera ───
      y += cardH + 10;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(...textDark);
      pdf.text('Resumen Financiero', 15, y);
      pdf.setDrawColor(...primaryGold);
      pdf.line(15, y + 1.5, 75, y + 1.5);
      y += 8;

      const finRows: Array<[string, string]> = [
        ['Costo de mercancía vendida (COGS)', formatMoney(totalCOGS)],
        ['Inversión en compras a proveedores', formatMoney(totalPurchasesValue)],
        ['Valor de inventario actual (a costo)', formatMoney(inventoryAtCost)],
        ['Valor de inventario actual (a precio de venta)', formatMoney(inventoryAtSale)],
        ['Utilidad potencial del inventario', formatMoney(Math.max(0, inventoryAtSale - inventoryAtCost))],
      ];
      pdf.setFontSize(9);
      for (const [label, val] of finRows) {
        pdf.setDrawColor(...borderGray);
        pdf.line(15, y + 4, 195, y + 4);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(...textDark);
        pdf.text(label, 17, y + 1);
        pdf.setFont('helvetica', 'bold');
        pdf.text(val, 193, y + 1, { align: 'right' });
        y += 6;
      }

      // ─── Inventario ───
      y += 8;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(...textDark);
      pdf.text('Inventario', 15, y);
      pdf.setDrawColor(...primaryGold);
      pdf.line(15, y + 1.5, 45, y + 1.5);
      y += 8;
      const invRows: Array<[string, string]> = [
        ['Productos registrados', String(totalProductsCount)],
        ['Unidades totales en stock', String(totalStockUnits)],
        ['Productos con bajo stock', String(lowStock)],
      ];
      pdf.setFontSize(9);
      for (const [label, val] of invRows) {
        pdf.setDrawColor(...borderGray);
        pdf.line(15, y + 4, 195, y + 4);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(...textDark);
        pdf.text(label, 17, y + 1);
        pdf.setFont('helvetica', 'bold');
        pdf.text(val, 193, y + 1, { align: 'right' });
        y += 6;
      }

      // ─── Historial de cierres recientes ───
      y += 8;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(...textDark);
      pdf.text('Historial de Cierres (últimos 15)', 15, y);
      pdf.setDrawColor(...primaryGold);
      pdf.line(15, y + 1.5, 90, y + 1.5);
      y += 8;

      // Header tabla
      pdf.setFillColor(15, 15, 18);
      pdf.rect(15, y - 4, 180, 7, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8);
      pdf.setTextColor(...primaryGold);
      pdf.text('FECHA', 17, y);
      pdf.text('CIERRE', 50, y);
      pdf.text('VENTAS', 90, y);
      pdf.text('BRUTO', 130, y, { align: 'right' });
      pdf.text('UTILIDAD', 192, y, { align: 'right' });
      y += 5;

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(...textDark);
      const last15 = sortedClosings.slice(0, 15);
      for (const c of last15) {
        if (y > 270) {
          drawFooterA4(pdf, 1, 2);
          pdf.addPage();
          drawHeaderA4(pdf, 'Estado General Consolidado (cont.)', 'Continuación del historial');
          y = 50;
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(8);
        }
        pdf.setDrawColor(...borderGray);
        pdf.line(15, y + 2.5, 195, y + 2.5);
        pdf.text(c.date, 17, y);
        pdf.text(c.closingNumber, 50, y);
        pdf.text(String(c.salesCount), 90, y);
        pdf.text(formatMoney(c.totalGross), 130, y, { align: 'right' });
        const profitColor: [number, number, number] = c.netProfit >= 0 ? successGreen : [180, 35, 45];
        pdf.setTextColor(profitColor[0], profitColor[1], profitColor[2]);
        pdf.text(formatMoney(c.netProfit), 192, y, { align: 'right' });
        pdf.setTextColor(...textDark);
        y += 5;
      }

      if (last15.length === 0) {
        pdf.setFont('helvetica', 'italic');
        pdf.setTextColor(...textMuted);
        pdf.text('Aún no hay cierres registrados.', 17, y);
      }

      const totalPages = pdf.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        drawFooterA4(pdf, i, totalPages);
      }

      const dateStr = new Date().toISOString().slice(0, 10);
      await savePdfWithFeedback(
        pdf,
        `Estado_General_Luxury_${dateStr}.pdf`,
        { openAfterSave: true, shareTitle: 'Estado General Consolidado' }
      );
    } catch (e: any) {
      alert('No se pudo generar el PDF del Estado General.\n\n' + (e?.message || e));
      console.error(e);
    } finally {
      setIsGeneratingGeneral(false);
    }
  };

  // ─── Render ───
  return (
    <div className="p-4 md:p-6 space-y-5 select-none">

      {/* Header del módulo */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-serif text-lg md:text-2xl font-bold text-gold-200 tracking-wider uppercase flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-gold-400" />
            Caja & Cierres
          </h1>
          <p className="text-[10px] md:text-xs text-luxury-muted mt-1 tracking-wide">
            Cierres diarios automáticos · Historial completo · Reportes PDF A4
          </p>
        </div>
        <span className="text-[9px] md:text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded border border-gold-800 text-gold-300 bg-gold-950/30">
          Módulo Exclusivo
        </span>
      </div>

      {/* KPIs últimos 30 días */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPI title="Cierres (30d)" value={String(summary30.count)} />
        <KPI title="Ventas (30d)" value={String(summary30.sales)} />
        <KPI title="Bruto (30d)" value={formatMoney(summary30.gross)} highlight />
        <KPI title="Utilidad (30d)" value={formatMoney(summary30.profit)} highlight={summary30.profit >= 0} negative={summary30.profit < 0} />
      </div>

      {/* Acción: Cierre del día */}
      <div className="rounded-xl border border-gold-800/40 bg-gradient-to-br from-luxury-card to-luxury-dark p-4 md:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-gold-400" />
          <h2 className="font-serif text-sm md:text-base font-bold text-gold-100 tracking-wider uppercase">
            Cierre del Día — {new Date().toLocaleDateString('es-MX', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
          </h2>
          {todayAlreadyClosed && (
            <span className="text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded bg-green-950/40 border border-green-800/60 text-green-300">
              Ya cerrado
            </span>
          )}
        </div>

        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notas del cierre (opcional): observaciones, faltantes, sobrantes…"
          className="w-full bg-luxury-black border border-luxury-border/60 rounded-lg px-3 py-2 text-xs text-gold-100 placeholder:text-luxury-muted focus:outline-none focus:border-gold-500"
        />

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={handleCloseToday}
            disabled={isGenerating}
            className="flex-1 min-w-[180px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black font-bold text-[11px] uppercase tracking-wider cursor-pointer hover:opacity-95 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {isGenerating ? 'Generando cierre…' : todayAlreadyClosed ? 'Regenerar cierre del día' : 'Cerrar caja del día'}
          </button>

          <button
            onClick={downloadGeneralStatePDF}
            disabled={isGeneratingGeneral}
            className="flex-1 min-w-[180px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border-2 border-gold-700 text-gold-200 font-bold text-[11px] uppercase tracking-wider hover:bg-gold-950/30 cursor-pointer disabled:opacity-50"
          >
            <FileText className="h-4 w-4" />
            {isGeneratingGeneral ? 'Generando PDF…' : 'Descargar Estado General (PDF A4)'}
          </button>
        </div>
      </div>

      {/* Historial de cierres */}
      <div className="space-y-2">
        <h2 className="font-serif text-sm md:text-base font-bold text-gold-100 tracking-wider uppercase flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-gold-400" />
          Historial de Cierres
          <span className="text-[10px] font-mono text-luxury-muted ml-1">({sortedClosings.length})</span>
        </h2>

        {sortedClosings.length === 0 && (
          <div className="rounded-xl border border-luxury-border/40 bg-luxury-card p-6 text-center">
            <p className="text-xs text-luxury-muted">
              Aún no se han generado cierres de caja. Pulsa <strong className="text-gold-300">"Cerrar caja del día"</strong> para crear el primero.
            </p>
          </div>
        )}

        {sortedClosings.map(c => (
          <div key={c.id} className="rounded-xl border border-luxury-border/50 bg-luxury-card overflow-hidden">

            {/* Resumen colapsable */}
            <button
              onClick={() => setExpandedId(expandedId === c.id ? null : c.id)}
              className="w-full flex items-center justify-between gap-3 p-3 md:p-4 hover:bg-luxury-dark/40 transition cursor-pointer text-left"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="h-10 w-10 md:h-12 md:w-12 rounded-lg bg-gold-950/40 border border-gold-800/60 flex items-center justify-center shrink-0">
                  <CalendarDays className="h-5 w-5 text-gold-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] md:text-sm font-bold text-gold-200 capitalize">
                      {formatLongDate(c.date)}
                    </span>
                    <span className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-luxury-black border border-gold-900 text-gold-300">
                      {c.closingNumber}
                    </span>
                    {c.generatedByUserId === 'system' && (
                      <span className="text-[8px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-950/40 border border-blue-800/60 text-blue-300">
                        Auto
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[10px] text-luxury-muted flex-wrap">
                    <span>{c.salesCount} ventas</span>
                    <span>·</span>
                    <span>{c.cancelledCount} canceladas</span>
                    <span>·</span>
                    <span>Por {c.generatedByUserName}</span>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-sm md:text-base font-bold font-serif text-gold-300">
                  {formatMoney(c.totalGross)}
                </div>
                <div className={`text-[10px] font-bold ${c.netProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {c.netProfit >= 0 ? '+' : ''}{formatMoney(c.netProfit)}
                </div>
              </div>

              <div className="shrink-0">
                {expandedId === c.id
                  ? <ChevronUp className="h-4 w-4 text-gold-400" />
                  : <ChevronDown className="h-4 w-4 text-luxury-muted" />}
              </div>
            </button>

            {/* Detalles expandidos */}
            {expandedId === c.id && (
              <div className="border-t border-luxury-border/50 px-3 md:px-4 py-3 space-y-3 bg-luxury-dark/30">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[10px]">
                  <Detail label="Subtotal" value={formatMoney(c.totalSubtotal)} />
                  <Detail label="Descuentos" value={formatMoney(c.totalDiscounts)} />
                  <Detail label="Impuesto" value={formatMoney(c.totalTax)} />
                  <Detail label="COGS" value={formatMoney(c.totalCOGS)} />
                  <Detail label="Efectivo" value={formatMoney(c.paymentCash)} />
                  <Detail label="Tarjeta" value={formatMoney(c.paymentCard)} />
                  <Detail label="Transferencia" value={formatMoney(c.paymentTransfer)} />
                  <Detail label="Bruto Total" value={formatMoney(c.totalGross)} bold />
                </div>

                {c.notes && (
                  <div className="text-[10px] text-luxury-muted italic border-l-2 border-gold-800 pl-2">
                    "{c.notes}"
                  </div>
                )}

                <div className="flex gap-2 flex-wrap pt-1">
                  <button
                    onClick={() => downloadClosingPDF(c)}
                    disabled={generatingPdfId === c.id}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 text-luxury-black font-bold text-[10px] uppercase tracking-wider cursor-pointer hover:opacity-90 disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {generatingPdfId === c.id ? 'Generando PDF…' : 'Descargar PDF A4'}
                  </button>

                  {isAdmin && c.generatedByUserId !== 'system' && (
                    <button
                      onClick={() => showConfirm({
                        title: 'Eliminar cierre',
                        message: `¿Eliminar el cierre ${c.closingNumber}? Esta acción no se puede deshacer. Las ventas del día NO se borran, solo el documento de cierre.`,
                        confirmText: 'Eliminar',
                        isDanger: true,
                        onConfirm: () => deleteCashClosing(c.id),
                      })}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg border border-red-900/60 text-red-400 hover:bg-red-950/30 font-bold text-[10px] uppercase tracking-wider cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Sub-componentes ───
const KPI: React.FC<{ title: string; value: string; highlight?: boolean; negative?: boolean }> = ({
  title, value, highlight, negative,
}) => (
  <div className={`rounded-xl border p-3 ${
    highlight
      ? 'border-gold-700 bg-gradient-to-br from-gold-950/30 to-luxury-card'
      : 'border-luxury-border/50 bg-luxury-card'
  }`}>
    <div className="text-[9px] uppercase tracking-widest text-luxury-muted font-bold">{title}</div>
    <div className={`mt-1 text-sm md:text-base font-bold font-serif ${
      negative ? 'text-red-400' : 'text-gold-200'
    }`}>{value}</div>
  </div>
);

const Detail: React.FC<{ label: string; value: string; bold?: boolean }> = ({ label, value, bold }) => (
  <div className="bg-luxury-black/60 border border-luxury-border/40 rounded-lg p-2">
    <div className="text-[8px] uppercase tracking-wider text-luxury-muted font-bold">{label}</div>
    <div className={`mt-0.5 text-[11px] ${bold ? 'font-bold text-gold-200' : 'text-gold-100'}`}>{value}</div>
  </div>
);
