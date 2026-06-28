/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'Administrador' | 'Empleado';

export interface User {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  passwordHash: string; // Stored securely
  active: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;         // Sale price
  purchasePrice: number; // Cost of acquisition
  stock: number;
  minStock: number;      // Threshold for low stock alert
  description: string;
  imageUrl?: string;
  createdAt: string;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  date: string;          // ISO Date string
  userId: string;
  userName: string;
  customerName?: string;  // Customer name
  subtotal: number;
  taxRate: number;       // e.g. 0.16 (16%)
  taxAmount: number;
  discountAmount: number;
  total: number;
  paymentMethod: 'Efectivo' | 'Tarjeta' | 'Transferencia';
  status: 'Completada' | 'Cancelada';
  items: SaleItem[];
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  productName: string;
  quantity: number;
  price: number;         // Sale price at the moment of sale
  purchasePrice: number; // Cost at the moment of sale (for exact net profit calculation)
  total: number;
}

export interface Purchase {
  id: string;
  purchaseNumber: string;
  date: string;
  supplierName: string;
  productId: string;
  productName: string;
  quantity: number;
  purchasePrice: number; // Cost per unit
  total: number;
  status: 'Recibido' | 'Pendiente';
}

export interface Settings {
  businessName: string;
  logoUrl: string;       // Empty or base64 or URL
  currencySymbol: string; // e.g. "$", "€", "MXN$"
  taxRate: number;       // default tax rate (e.g., 16 for 16%)
  address: string;
  phone: string;
  ticketMessage: string;
}

export interface Category {
  id: string;
  name: string;
}

/**
 * Cierre de Caja Diario.
 * Se genera UNA vez por día calendario (YYYY-MM-DD). El sistema lo crea
 * automáticamente la primera vez que se entra al módulo en un nuevo día,
 * y también puede regenerarse manualmente. Queda en historial inmutable.
 */
export interface CashClosing {
  id: string;
  /** Fecha del cierre en formato YYYY-MM-DD (zona horaria local). */
  date: string;
  /** Marca temporal ISO de cuando se generó. */
  generatedAt: string;
  /** Usuario que generó el cierre. */
  generatedByUserId: string;
  generatedByUserName: string;

  /** Número correlativo legible: CC-YYYYMMDD-### */
  closingNumber: string;

  /** Cantidad de ventas COMPLETADAS del día. */
  salesCount: number;
  /** Cantidad de ventas CANCELADAS del día. */
  cancelledCount: number;

  /** Totales monetarios del día. */
  totalGross: number;       // Total bruto cobrado (Completadas)
  totalSubtotal: number;
  totalDiscounts: number;
  totalTax: number;
  totalCOGS: number;        // Costo de ventas
  netProfit: number;        // Utilidad neta del día

  /** Desglose por método de pago (sólo ventas completadas). */
  paymentCash: number;
  paymentCard: number;
  paymentTransfer: number;

  /** IDs de las ventas incluidas (para trazabilidad). */
  saleIds: string[];

  /** Notas opcionales que el cajero quiera dejar en el cierre. */
  notes?: string;
}
