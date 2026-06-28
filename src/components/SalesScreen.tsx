/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../lib/AppContext';
import { Product, Sale, SaleItem } from '../types';
import { 
  Search, Trash2, Plus, Minus, Receipt, History, CreditCard, 
  Wallet, Landmark, Tag, Check, CheckCircle, Printer, X, Eye, Ban, 
  Sparkles, Calculator, Coins, Barcode, Laptop, ArrowRightLeft, DollarSign, RefreshCw,
  Download, Share2, Send, Bluetooth
} from 'lucide-react';
import { 
  PrinterSize, buildReceiptBytes, connectBluetoothPrinter, printReceiptBytes 
} from '../lib/bluetoothPrinter';
import { savePdfWithFeedback } from '../lib/pdfSaver';

interface SalesScreenProps {
  selectedInvoiceForView: Sale | null;
  onClearSelectedInvoice: () => void;
}

export const SalesScreen: React.FC<SalesScreenProps> = ({ 
  selectedInvoiceForView, 
  onClearSelectedInvoice 
}) => {
  const { 
    products, categories, settings, sales, addSale, cancelSale, currentUser, showConfirm
  } = useApp();

  // Screen Tabs: 'pos' or 'history'
  const [subTab, setSubTab] = useState<'pos' | 'history'>('pos');
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');

  // Cart State
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'Efectivo' | 'Tarjeta' | 'Transferencia'>('Efectivo');
  const [customerName, setCustomerName] = useState<string>('');
  
  // Cash register tendered states (Calculadora de Cambio)
  const [cashReceived, setCashReceived] = useState<string>('');
  const [activeInput, setActiveInput] = useState<'cash' | 'discount'>('cash');

  // Mobile active panel toggle: 'catalog' or 'ticket'
  const [mobileView, setMobileView] = useState<'catalog' | 'ticket'>('catalog');

  // Active Completed Sale for Ticket Modal
  const [activeTicketSale, setActiveTicketSale] = useState<Sale | null>(null);
  const [modalMode, setModalMode] = useState<'ticket' | 'invoice'>('invoice');

  // Bluetooth Printer states
  const [printerSize, setPrinterSize] = useState<PrinterSize>('58mm');
  const [btDevice, setBtDevice] = useState<any>(null);
  const [btCharacteristic, setBtCharacteristic] = useState<any>(null);
  const [btStatus, setBtStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [btError, setBtError] = useState<string>('');

  // Initial cash float for the till drawer (Fondo de Caja)
  const baseCashFloat = 1000;

  // Monitor external requests to view invoices (e.g. from Dashboard)
  useEffect(() => {
    if (selectedInvoiceForView) {
      setActiveTicketSale(selectedInvoiceForView);
      setSubTab('history');
      onClearSelectedInvoice();
    }
  }, [selectedInvoiceForView]);

  // Format monetary value
  const formatMoney = (val: number) => {
    return `${settings.currencySymbol}${val.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Filtered Products
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Todos' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Cart operations
  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      alert("Lo sentimos, este producto de alta gama está agotado temporalmente.");
      return;
    }

    const existingIdx = cart.findIndex(item => item.product.id === product.id);
    if (existingIdx !== -1) {
      const currentQty = cart[existingIdx].quantity;
      if (currentQty >= product.stock) {
        alert(`Stock insuficiente. Solo quedan ${product.stock} unidades en inventario.`);
        return;
      }
      const newCart = [...cart];
      newCart[existingIdx].quantity += 1;
      setCart(newCart);
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  const updateCartQuantity = (productId: string, delta: number) => {
    const existingIdx = cart.findIndex(item => item.product.id === productId);
    if (existingIdx === -1) return;

    const newCart = [...cart];
    const item = newCart[existingIdx];
    const newQty = item.quantity + delta;

    if (newQty <= 0) {
      newCart.splice(existingIdx, 1);
    } else {
      if (newQty > item.product.stock) {
        alert(`Stock insuficiente. Solo quedan ${item.product.stock} unidades de este producto.`);
        return;
      }
      item.quantity = newQty;
    }
    setCart(newCart);
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountAmount(0);
    setCashReceived('');
    setCustomerName('');
  };

  // Calculations
  const cartSubtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  
  // Calculate tax
  const taxRateDecimal = settings.taxRate / 100;
  const rawSubtotalMinusDiscount = Math.max(0, cartSubtotal - discountAmount);
  const cartTaxAmount = rawSubtotalMinusDiscount * taxRateDecimal;
  const cartTotal = rawSubtotalMinusDiscount + cartTaxAmount;

  // Tender calculations
  const parsedCashReceived = parseFloat(cashReceived) || 0;
  const changeDue = parsedCashReceived > cartTotal ? parsedCashReceived - cartTotal : 0;
  const cashNeededLeft = cartTotal > parsedCashReceived ? cartTotal - parsedCashReceived : 0;

  // Real-time Estimated Cash in Till Drawer (Fondo + completed cash transactions)
  const getEstimatedCashInDrawer = () => {
    const cashSales = sales
      .filter(s => s.status === 'Completada' && s.paymentMethod === 'Efectivo')
      .reduce((sum, s) => sum + s.total, 0);
    return baseCashFloat + cashSales;
  };

  // Handle Checkout / Cobrar y Registrar en Caja
  const handleCheckout = () => {
    if (cart.length === 0) {
      alert("La caja registradora está vacía. Registre productos primero.");
      return;
    }

    if (paymentMethod === 'Efectivo' && parsedCashReceived < cartTotal) {
      alert(`Monto recibido insuficiente. Faltan ${formatMoney(cashNeededLeft)} para completar la transacción.`);
      return;
    }

    if (!currentUser) {
      alert("Debe iniciar sesión para operar la terminal de caja.");
      return;
    }

    const saleItems: SaleItem[] = cart.map(item => ({
      id: 'si_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      saleId: '', 
      productId: item.product.id,
      productName: item.product.name,
      quantity: item.quantity,
      price: item.product.price,
      purchasePrice: item.product.purchasePrice,
      total: item.product.price * item.quantity
    }));

    const newSale = addSale({
      userId: currentUser.id,
      userName: currentUser.fullName,
      customerName: customerName.trim() || 'Cliente General',
      subtotal: cartSubtotal,
      taxRate: settings.taxRate,
      taxAmount: cartTaxAmount,
      discountAmount: discountAmount,
      total: cartTotal,
      paymentMethod: paymentMethod,
      status: 'Completada',
      items: saleItems
    });

    // Clear and prompt simulated receipt
    clearCart();
    setActiveTicketSale(newSale);
  };

  // Prevent form submission reloads (search is dynamic as they type)
  const handleQuickSkuSubmit = (e: React.FormEvent) => {
    e.preventDefault();
  };

  // Numpad input handler
  const handleNumpadPress = (val: string) => {
    if (activeInput === 'cash') {
      if (val === 'C') {
        setCashReceived('');
      } else if (val === '.') {
        if (!cashReceived.includes('.')) {
          setCashReceived(cashReceived + '.');
        }
      } else {
        setCashReceived(cashReceived + val);
      }
    } else {
      if (val === 'C') {
        setDiscountAmount(0);
      } else if (val === '.') {
        // Discounts don't usually need decimals but supported
      } else {
        const currentStr = discountAmount.toString();
        const newVal = parseInt(currentStr === '0' ? val : currentStr + val) || 0;
        setDiscountAmount(newVal);
      }
    }
  };

  const addQuickCash = (amount: number) => {
    const current = parseFloat(cashReceived) || 0;
    setCashReceived((current + amount).toString());
  };

  const handlePrint = () => {
    window.print();
  };

  const downloadPDF = () => {
    if (!activeTicketSale) return;

    import('jspdf').then(async ({ default: jsPDF }) => {
      const pdf = new jsPDF('p', 'mm', 'a4');
      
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

      const currency = settings.currencySymbol;

      // 1. Header Box with rounded corners and double border effect style
      pdf.setFillColor(darkBlack[0], darkBlack[1], darkBlack[2]);
      pdf.setDrawColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.setLineWidth(0.4);
      pdf.roundedRect(15, 15, 180, 32, 4, 4, 'FD');

      // Logo Crest Background Box
      pdf.setFillColor(logoBg[0], logoBg[1], logoBg[2]);
      pdf.roundedRect(22, 21, 12, 12, 2, 2, 'F');

      // Logo Crest Text Monogram
      pdf.setFont('times', 'bold');
      pdf.setFontSize(15);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text('LL', 28, 29.5, { align: 'center' });

      // Brand Premium Title
      pdf.setFont('times', 'bold');
      pdf.setFontSize(18);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text('LUXURY LIFESTYLE', 38, 28);

      // Brand Luxury Subtitle
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.5);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text('E L E G A N C I A   Q U E   S I E N T E', 38, 33);

      // Invoice labels on the top right
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text('FACTURA', 188, 26, { align: 'right' });

      pdf.setFont('courier', 'bold');
      pdf.setFontSize(13);
      pdf.setTextColor(255, 255, 255);
      const folioText = activeTicketSale.invoiceNumber.replace('INV-', 'LL');
      pdf.text(`#${folioText}`, 188, 33, { align: 'right' });

      // 2. Customer Information Panel Row
      pdf.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
      pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      pdf.setLineWidth(0.3);
      pdf.roundedRect(15, 52, 180, 11, 2, 2, 'FD');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8.5);
      pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.text('CLIENTE:', 20, 59.5);

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
      const clientNameText = (activeTicketSale.customerName || 'Cliente General').toUpperCase();
      pdf.text(clientNameText, 38, 59.8);

      // 3. Metadata Cards Block (Fecha, Hora, Pago)
      const cardW = 57;
      const cardH = 13;
      const cardGap = 4.5;
      
      // Card 1: Fecha de Facturación
      pdf.setFillColor(cardBg[0], cardBg[1], cardBg[2]);
      pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      pdf.roundedRect(15, 68, cardW, cardH, 2, 2, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7.5);
      pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.text('FECHA', 19, 73);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
      const dateStr = new Date(activeTicketSale.date).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
      pdf.text(dateStr, 19, 78.5);

      // Card 2: Hora de Registro
      pdf.setFillColor(cardBg[0], cardBg[1], cardBg[2]);
      pdf.roundedRect(15 + cardW + cardGap, 68, cardW, cardH, 2, 2, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7.5);
      pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.text('HORA', 15 + cardW + cardGap + 4, 73);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
      const timeStr = new Date(activeTicketSale.date).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true });
      pdf.text(timeStr, 15 + cardW + cardGap + 4, 78.5);

      // Card 3: Método de Pago
      pdf.setFillColor(cardBg[0], cardBg[1], cardBg[2]);
      pdf.roundedRect(15 + (cardW + cardGap) * 2, 68, cardW, cardH, 2, 2, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7.5);
      pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.text('PAGO', 15 + (cardW + cardGap) * 2 + 4, 73);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
      pdf.text(activeTicketSale.paymentMethod.toUpperCase(), 15 + (cardW + cardGap) * 2 + 4, 78.5);

      // 4. Products Table
      let tableY = 87;
      pdf.setFillColor(primaryGold[0], primaryGold[1], primaryGold[2]);
      pdf.roundedRect(15, tableY, 180, 8.5, 2, 2, 'F');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(8.5);
      pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
      pdf.text('PRODUCTO', 20, tableY + 5.5);
      pdf.text('CANT.', 120, tableY + 5.5, { align: 'center' });
      pdf.text('PRECIO', 155, tableY + 5.5, { align: 'right' });
      pdf.text('SUBTOTAL', 188, tableY + 5.5, { align: 'right' });

      // Render items in table body
      let currentY = tableY + 8.5;
      pdf.setLineWidth(0.2);
      
      activeTicketSale.items.forEach((item) => {
        // Line break divider
        pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
        pdf.line(15, currentY + 11, 195, currentY + 11);

        // Product Name
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(10.5);
        pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
        pdf.text(item.productName, 20, currentY + 5);

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(6.5);
        pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
        pdf.text('LUXURY BOUTIQUE GOODS', 20, currentY + 8.5);

        // Quantities
        pdf.setFont('courier', 'bold');
        pdf.setFontSize(10);
        pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
        pdf.text(String(item.quantity), 120, currentY + 6, { align: 'center' });

        // Unit Pricing
        pdf.text(`${currency}${item.price.toFixed(2)}`, 155, currentY + 6, { align: 'right' });

        // Subtotal row
        pdf.setFont('courier', 'bold');
        pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
        pdf.text(`${currency}${(item.price * item.quantity).toFixed(2)}`, 188, currentY + 6, { align: 'right' });

        currentY += 11;
      });

      // 5. Invoice Summaries Calculation block
      currentY += 4;
      
      // Subtotal Text & value
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9.5);
      pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
      pdf.text('Subtotal:', 150, currentY, { align: 'right' });
      pdf.setFont('courier', 'bold');
      pdf.text(`${currency}${activeTicketSale.subtotal.toFixed(2)}`, 188, currentY, { align: 'right' });

      // Discount amount
      if (activeTicketSale.discountAmount > 0) {
        currentY += 5;
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(220, 38, 38); // Red
        pdf.text('Descuento:', 150, currentY, { align: 'right' });
        pdf.setFont('courier', 'bold');
        pdf.text(`-${currency}${activeTicketSale.discountAmount.toFixed(2)}`, 188, currentY, { align: 'right' });
      }

      // VAT Taxes
      currentY += 5;
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(textGray[0], textGray[1], textGray[2]);
      pdf.text(`IVA (${activeTicketSale.taxRate}%):`, 150, currentY, { align: 'right' });
      pdf.setFont('courier', 'bold');
      pdf.text(`${currency}${activeTicketSale.taxAmount.toFixed(2)}`, 188, currentY, { align: 'right' });

      // Big Bold Dark Card for Total
      currentY += 4;
      pdf.setFillColor(darkBlack[0], darkBlack[1], darkBlack[2]);
      pdf.setDrawColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.setLineWidth(0.3);
      pdf.roundedRect(115, currentY, 80, 11, 2, 2, 'FD');

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(lightGold[0], lightGold[1], lightGold[2]);
      pdf.text('TOTAL:', 121, currentY + 7.2);

      pdf.setFont('courier', 'bold');
      pdf.setFontSize(12.5);
      pdf.setTextColor(255, 255, 255);
      pdf.text(`${currency}${activeTicketSale.total.toFixed(2)}`, 188, currentY + 7.2, { align: 'right' });

      // 6. Premium Brand Footer
      pdf.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      pdf.setLineWidth(0.2);
      pdf.line(15, 268, 195, 268);

      pdf.setFont('times', 'italic');
      pdf.setFontSize(12.5);
      pdf.setTextColor(primaryGold[0], primaryGold[1], primaryGold[2]);
      const thanksName = activeTicketSale.customerName || 'Maria';
      pdf.text(`¡Gracias por su compra, ${thanksName}!`, 105, 276, { align: 'center' });

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.text('LUXURY LIFESTYLE — ELEGANCIA QUE SE SIENTE', 105, 282, { align: 'center' });

      // Guardado universal: navegador → descarga clásica;
      //                    APK Android → escribe en Documents/ y abre menú Compartir.
      await savePdfWithFeedback(
        pdf,
        `Factura_Luxury_${folioText}.pdf`,
        { openAfterSave: true, shareTitle: `Factura ${folioText}` }
      );
    }).catch((err) => {
      console.error('[downloadPDF] Error cargando jsPDF:', err);
      try {
        window.alert(
          'No se pudo generar el PDF: ' +
          (err?.message || 'error desconocido') +
          '\n\nVerifica que la app esté actualizada.'
        );
      } catch { /* noop */ }
    });
  };

  const sendWhatsApp = () => {
    if (!activeTicketSale) return;
    const clientName = activeTicketSale.customerName || 'Cliente';
    const invoiceNum = activeTicketSale.invoiceNumber;
    const totalAmount = formatMoney(activeTicketSale.total);
    const dateFormatted = new Date(activeTicketSale.date).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
    
    const msg = `*LUXURY LIFESTYLE* ✨\n\nEstimado/a *${clientName}*,\nAdjuntamos el detalle de su factura:\n\n*Factura:* #${invoiceNum}\n*Fecha:* ${dateFormatted}\n*Medio de Pago:* ${activeTicketSale.paymentMethod}\n*Total:* ${totalAmount}\n\n¡Gracias por su compra!\n_Elegancia que se siente_`;
    
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const handleConnectPrinter = async () => {
    setBtStatus('connecting');
    setBtError('');
    try {
      const conn = await connectBluetoothPrinter();
      setBtDevice(conn.device);
      setBtCharacteristic(conn.characteristic);
      setBtStatus('connected');
    } catch (err: any) {
      console.error(err);
      setBtStatus('error');
      
      let errMsg = err.message || 'Error de conexión';
      if (
        err.name === 'SecurityError' || 
        errMsg.toLowerCase().includes('permission') || 
        errMsg.toLowerCase().includes('disallowed') || 
        errMsg.toLowerCase().includes('policy') || 
        errMsg.toLowerCase().includes('not allowed')
      ) {
        errMsg = 'El acceso a Bluetooth está desactivado dentro del iframe de previsualización por políticas de seguridad de Google. Para poder conectar una impresora Bluetooth, por favor abre la aplicación en una pestaña nueva o ventana independiente con el enlace de arriba ("Shared App" o "Dev App").';
      }
      setBtError(errMsg);
    }
  };

  const handleDisconnectPrinter = () => {
    if (btDevice && btDevice.gatt?.connected) {
      btDevice.gatt.disconnect();
    }
    setBtDevice(null);
    setBtCharacteristic(null);
    setBtStatus('disconnected');
    setBtError('');
  };

  const handlePrintBluetooth = async () => {
    if (!activeTicketSale || !btCharacteristic) return;
    try {
      const bytes = buildReceiptBytes(activeTicketSale, printerSize, {
        businessName: settings.businessName,
        address: settings.address,
        phone: settings.phone,
        ticketMessage: settings.ticketMessage,
        currencySymbol: settings.currencySymbol,
      });
      await printReceiptBytes(btCharacteristic, bytes);
    } catch (err: any) {
      console.error(err);
      setBtStatus('error');
      setBtError(err.message || 'Error al imprimir');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-luxury-dark select-none">
      
      {/* Till Register Header (Caja Registradora Status Banner) */}
      <div className="bg-luxury-black border-b border-luxury-border/60 px-4 py-2 flex flex-wrap gap-4 justify-between items-center shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-gold-950/40 border border-gold-800/40 h-8 w-8 rounded-lg flex items-center justify-center text-gold-400">
            <Coins className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gold-400">Terminal de Caja #01</span>
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[8px] font-mono text-green-400 uppercase font-bold tracking-widest">EN SERVICIO</span>
            </div>
            <p className="text-[9px] text-luxury-muted font-sans mt-0.5">
              Cajero: <strong className="text-gold-200">{currentUser?.fullName}</strong> • Fondo Inicial: {formatMoney(baseCashFloat)}
            </p>
          </div>
        </div>

        {/* Real-time physical cash register drawer estimation */}
        <div className="flex gap-4 items-center">
          <div className="hidden sm:block text-right bg-luxury-card/30 border border-luxury-border/30 px-3 py-1 rounded-lg">
            <span className="text-[8px] font-bold text-luxury-muted uppercase tracking-wider block">Dinero Estimado en Gaveta</span>
            <span className="text-xs font-mono font-bold text-gold-200">
              {formatMoney(getEstimatedCashInDrawer())}
            </span>
          </div>

          <div className="flex gap-1.5 bg-luxury-black/60 p-1 rounded-lg border border-luxury-border/30">
            <button
              onClick={() => setSubTab('pos')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                subTab === 'pos'
                  ? 'bg-gradient-to-r from-gold-400 to-gold-600 text-luxury-black shadow-md shadow-gold-500/10 font-bold'
                  : 'text-luxury-muted hover:text-gold-200'
              }`}
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>Registrar Venta</span>
            </button>
            <button
              onClick={() => setSubTab('history')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                subTab === 'history'
                  ? 'bg-gradient-to-r from-gold-400 to-gold-600 text-luxury-black shadow-md shadow-gold-500/10 font-bold'
                  : 'text-luxury-muted hover:text-gold-200'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Cierres y Folios</span>
            </button>
          </div>
        </div>
      </div>

      {/* RENDER ACTIVE SCREEN GRID */}
      {subTab === 'pos' ? (
        /* ================= TERMINAL COBRO POS WORKSTATION ================= */
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          
          {/* Mobile View Toggle Bar (Only visible on mobile) */}
          <div className="lg:hidden flex bg-luxury-black/40 border-b border-luxury-border/30 p-2 gap-2 shrink-0 w-full">
            <button
              onClick={() => setMobileView('catalog')}
              className={`flex-1 py-1.5 rounded-lg text-center text-xs uppercase font-bold tracking-wider transition-all cursor-pointer ${
                mobileView === 'catalog'
                  ? 'bg-gold-950 border border-gold-400 text-gold-300 font-bold'
                  : 'text-luxury-muted hover:text-gold-200 bg-luxury-card/20 border border-luxury-border/20'
              }`}
            >
              Catálogo ({filteredProducts.length})
            </button>
            <button
              onClick={() => setMobileView('ticket')}
              className={`flex-1 py-1.5 rounded-lg text-center text-xs uppercase font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 relative cursor-pointer ${
                mobileView === 'ticket'
                  ? 'bg-gold-950 border border-gold-400 text-gold-300'
                  : 'text-luxury-muted hover:text-gold-200 bg-luxury-card/20 border border-luxury-border/20'
              }`}
            >
              <span>Ticket ({cart.reduce((sum, i) => sum + i.quantity, 0)})</span>
              {cart.length > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-pulse" />
              )}
            </button>
          </div>
          
          {/* LEFT PANEL: PRODUCT CATALOG & BARCODE SCAN SIMULATION */}
          <div className={`flex-1 flex flex-col min-h-0 border-r border-luxury-border/30 ${mobileView === 'catalog' ? 'flex' : 'hidden lg:flex'}`}>
            
            {/* Quick search by product name */}
            <div className="p-3 bg-luxury-black/30 flex flex-col gap-3 shrink-0 border-b border-luxury-border/30">
              {/* Name Search Form */}
              <form onSubmit={handleQuickSkuSubmit} className="w-full relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gold-400/70">
                  <Search className="h-4.5 w-4.5" />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar producto por nombre..."
                  className="w-full pl-9 pr-8 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-xs text-gold-100 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-luxury-muted hover:text-gold-300"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </form>

              {/* Category Horizontal Filter Buttons */}
              <div className="w-full flex gap-1.5 overflow-x-auto pb-1 no-scrollbar items-center">
                <button
                  onClick={() => setSelectedCategory('Todos')}
                  className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider shrink-0 transition-all cursor-pointer ${
                    selectedCategory === 'Todos'
                      ? 'bg-gold-950 border border-gold-400 text-gold-300 font-bold'
                      : 'bg-luxury-black border border-luxury-border text-luxury-muted hover:border-luxury-muted/50'
                  }`}
                >
                  Ver Todo
                </button>
                {categories.map((cat, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider shrink-0 transition-all cursor-pointer ${
                      selectedCategory === cat.name
                        ? 'bg-gold-950 border border-gold-400 text-gold-300'
                        : 'bg-luxury-black border border-luxury-border text-luxury-muted hover:border-luxury-muted/50'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Selector Scroll Grid */}
            <div className="flex-1 overflow-y-auto p-3 bg-luxury-black/10">
              {filteredProducts.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {filteredProducts.map((p, idx) => {
                    const isLowStock = p.stock <= p.minStock && p.stock > 0;
                    const isOutOfStock = p.stock === 0;

                    return (
                      <div
                        key={idx}
                        onClick={() => addToCart(p)}
                        className={`bg-luxury-card border rounded-xl p-3 flex items-center justify-between gap-3 relative overflow-hidden transition-all duration-150 active:scale-95 hover:scale-101 cursor-pointer select-none group ${
                          isOutOfStock 
                            ? 'border-luxury-border/30 opacity-40' 
                            : isLowStock
                            ? 'border-amber-900/60 hover:border-amber-500'
                            : 'border-luxury-border/60 hover:border-gold-400'
                        }`}
                      >
                        {/* Left Side: Product Identity */}
                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                          <div className="flex items-center gap-2 text-[9px] font-mono text-gold-400/60 tracking-wider uppercase mb-1">
                            <span>{p.category}</span>
                            <span>•</span>
                            <span className="font-semibold">{p.sku}</span>
                          </div>
                          
                          <h4 className="text-[12px] sm:text-sm text-gold-100 font-bold leading-snug group-hover:text-gold-300 transition-colors break-words">
                            {p.name}
                          </h4>

                          {/* Mobile-only stock / state indicators */}
                          <div className="flex items-center gap-1.5 mt-1.5 sm:hidden">
                            <span className="bg-gold-950/50 border border-gold-900/40 px-1.5 py-0.5 rounded text-[9px] font-mono text-gold-300">
                              {p.stock} pz disponibles
                            </span>
                            {isOutOfStock && (
                              <span className="bg-red-950/80 border border-red-500/30 text-red-400 font-mono font-bold text-[8px] px-1 py-0.5 rounded uppercase tracking-wider">
                                Sin Stock
                              </span>
                            )}
                            {isLowStock && !isOutOfStock && (
                              <span className="bg-amber-950/80 border border-amber-500/30 text-amber-400 font-mono font-bold text-[8px] px-1 py-0.5 rounded uppercase tracking-wider">
                                Bajo Stock
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Right Side: Price, Badges, and Stock */}
                        <div className="flex items-center gap-3 shrink-0">
                          {/* Desktop-only badges */}
                          <div className="hidden sm:flex flex-col items-end gap-1">
                            {isOutOfStock && (
                              <span className="bg-red-950/80 border border-red-500/30 text-red-400 font-mono font-bold text-[8px] px-1.5 py-0.5 rounded uppercase tracking-wider">
                                Sin Stock
                              </span>
                            )}
                            {isLowStock && !isOutOfStock && (
                              <span className="bg-amber-950/80 border border-amber-500/30 text-amber-400 font-mono font-bold text-[8px] px-1.5 py-0.5 rounded uppercase tracking-wider">
                                Bajo Stock
                              </span>
                            )}
                            <span className="bg-gold-950/50 border border-gold-900/50 px-1.5 py-0.5 rounded text-[10px] font-mono text-gold-300 font-bold">
                              {p.stock} pz
                            </span>
                          </div>

                          {/* Price Tag */}
                          <div className="text-right pl-2 border-l border-luxury-border/20 flex flex-col justify-center min-w-[75px]">
                            <span className="text-[8px] text-luxury-muted uppercase tracking-wider block">Precio</span>
                            <span className="text-xs sm:text-sm font-mono font-bold text-gold-200">
                              {formatMoney(p.price)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="h-full flex flex-col justify-center items-center text-center p-6 text-luxury-muted">
                  <p className="text-xs">No se encontraron productos coincidentes en la caja.</p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANEL: THERMAL RECEIPT TAPE SCROLL & NUMERIC CASHIER till */}
          <div className={`w-full lg:w-[420px] bg-luxury-black/50 flex flex-col shrink-0 border-t lg:border-t-0 border-luxury-border/40 overflow-hidden ${mobileView === 'ticket' ? 'flex' : 'hidden lg:flex'}`}>
            
            {/* PHYSICAL-STYLE THERMAL RECEIPT HEADER BAR */}
            <div className="p-3 border-b border-luxury-border/50 flex items-center justify-between bg-luxury-black/90">
              <div className="flex items-center gap-2">
                <Receipt className="h-4.5 w-4.5 text-gold-400" />
                <span className="text-xs font-serif font-bold tracking-widest text-gold-100 uppercase">TICKET DE COBRO</span>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-mono bg-gold-950 text-gold-300 px-2 py-0.5 rounded border border-gold-800 font-bold uppercase">
                  {cart.reduce((sum, i) => sum + i.quantity, 0)} Pzas
                </span>
                {cart.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="p-1 text-red-400 hover:text-red-300 hover:bg-red-950/20 rounded transition-colors"
                    title="Vaciar ticket"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* THERMAL PAPER TICKET SCROLL VIEWPORT */}
            <div className="flex-1 overflow-y-auto p-4 bg-zinc-950/50 flex flex-col relative">
              {/* Jagged paper top decorative border */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-repeat-x pointer-events-none" 
                   style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='6' viewBox='0 0 12 6'%3E%3Cpolygon points='0,6 6,0 12,6' fill='%23fafafa'/%3E%3C/svg%3E")` }} />

              <div className="bg-[#fafafa] text-zinc-900 p-4 rounded-b shadow-lg flex-1 font-mono text-[10px] leading-relaxed flex flex-col justify-between min-h-[180px] mt-1 text-left relative">
                
                {/* Paper body */}
                <div>
                  <div className="text-center pb-2.5 border-b border-dashed border-zinc-300">
                    <span className="text-[9px] tracking-wider text-zinc-500 block">ESTADO DE TRANSACCIÓN</span>
                    <span className="font-bold uppercase tracking-wider text-xs">{settings.businessName}</span>
                  </div>

                  {/* Registered items table list */}
                  <div className="py-2.5 space-y-1.5">
                    {cart.length > 0 ? (
                      cart.map((item, idx) => (
                        <div key={idx} className="group/item">
                          <div className="flex justify-between items-start gap-1">
                            <span className="font-bold shrink-0 min-w-[20px]">{item.quantity}x</span>
                            <span className="flex-1 truncate uppercase font-sans text-[9.5px] font-medium">{item.product.name}</span>
                            <span className="shrink-0 font-bold">{formatMoney(item.product.price * item.quantity)}</span>
                          </div>

                          {/* Quick interactive item tuner directly on physical receipt */}
                          <div className="flex justify-between items-center mt-1 pt-1 border-t border-dotted border-zinc-200 text-zinc-500 text-[8px] font-sans">
                            <span>SKU: {item.product.sku}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => updateCartQuantity(item.product.id, -1)}
                                className="bg-zinc-200 hover:bg-zinc-300 h-4 w-4 rounded flex items-center justify-center font-bold text-zinc-800 transition-colors"
                              >
                                -
                              </button>
                              <span className="font-mono text-zinc-800 font-bold">{item.quantity}</span>
                              <button
                                onClick={() => updateCartQuantity(item.product.id, 1)}
                                className="bg-zinc-200 hover:bg-zinc-300 h-4 w-4 rounded flex items-center justify-center font-bold text-zinc-800 transition-colors"
                              >
                                +
                              </button>
                              <button
                                onClick={() => removeFromCart(item.product.id)}
                                className="text-red-600 hover:text-red-800 ml-1.5 uppercase font-bold"
                              >
                                Quitar
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-8 text-center text-zinc-400 font-sans space-y-1.5">
                        <Coins className="h-6 w-6 mx-auto stroke-1 text-zinc-300" />
                        <p className="text-[10px] font-semibold text-zinc-500">Gaveta de Venta Vacía</p>
                        <p className="text-[9px] text-zinc-400">Registre artículos haciendo clic en el catálogo del personal para agregarlos al ticket de caja.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Totals roll */}
                {cart.length > 0 && (
                  <div className="border-t border-dashed border-zinc-400 pt-2.5 space-y-0.5 text-right font-mono text-[9.5px]">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Monto Subtotal:</span>
                      <span>{formatMoney(cartSubtotal)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-red-600 font-bold">
                        <span>Descuento Aplicado:</span>
                        <span>-{formatMoney(discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-zinc-500">IVA Aplicado ({settings.taxRate}%):</span>
                      <span>{formatMoney(cartTaxAmount)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-xs pt-1 border-t border-zinc-300 text-zinc-900">
                      <span>TOTAL A COBRAR:</span>
                      <span>{formatMoney(cartTotal)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* CASHIER TERMINAL CONTROL SYSTEM (MÉTODOS DE PAGO Y COBRADORA) */}
            <div className="p-3.5 bg-[#0e0e10] border-t border-luxury-border/60 space-y-3 px-4 shrink-0">
              
              {/* Customer input for Luxury Invoice */}
              <div className="space-y-1">
                <span className="text-[8.5px] font-bold text-gold-400/60 tracking-wider uppercase block">Cliente / Facturación (Para PDF)</span>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ej. MARIA"
                  className="w-full px-3 py-1.5 bg-luxury-black border border-luxury-border/60 focus:border-gold-400 rounded-lg text-xs text-gold-100 placeholder:text-luxury-muted focus:outline-none"
                />
              </div>

              {/* Payment Method selector */}
              <div className="space-y-1">
                <span className="text-[8.5px] font-bold text-gold-400/60 tracking-wider uppercase block">Medio de Pago Recibido</span>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => setPaymentMethod('Efectivo')}
                    className={`py-1.5 rounded-lg border text-[9.5px] font-bold uppercase tracking-wider flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                      paymentMethod === 'Efectivo'
                        ? 'bg-gold-950 border-gold-400 text-gold-300'
                        : 'bg-luxury-card/30 border-luxury-border text-luxury-muted hover:text-gold-200'
                    }`}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Efectivo</span>
                  </button>
                  
                  <button
                    onClick={() => setPaymentMethod('Tarjeta')}
                    className={`py-1.5 rounded-lg border text-[9.5px] font-bold uppercase tracking-wider flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                      paymentMethod === 'Tarjeta'
                        ? 'bg-gold-950 border-gold-400 text-gold-300'
                        : 'bg-luxury-card/30 border-luxury-border text-luxury-muted hover:text-gold-200'
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Tarjeta</span>
                  </button>

                  <button
                    onClick={() => setPaymentMethod('Transferencia')}
                    className={`py-1.5 rounded-lg border text-[9.5px] font-bold uppercase tracking-wider flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                      paymentMethod === 'Transferencia'
                        ? 'bg-gold-950 border-gold-400 text-gold-300'
                        : 'bg-luxury-card/30 border-luxury-border text-luxury-muted hover:text-gold-200'
                    }`}
                  >
                    <Landmark className="h-3.5 w-3.5" />
                    <span>Transf.</span>
                  </button>
                </div>
              </div>

              {/* DUAL CALCULATOR COMPONENT (PHONE KEYBOARD OPTIMIZED) */}
              <div className="pt-2 border-t border-luxury-border/30 space-y-2">
                
                {/* Numeric inputs and calculations */}
                <div className="grid grid-cols-2 gap-2">
                  
                  {/* Tender cash received field */}
                  {paymentMethod === 'Efectivo' ? (
                    <div className={`p-2 rounded-lg border transition-all ${
                      activeInput === 'cash' ? 'border-gold-400 bg-luxury-black' : 'border-luxury-border/50 bg-luxury-black/30'
                    }`}
                    onClick={() => setActiveInput('cash')}>
                      <div className="flex justify-between items-center text-[8px] font-bold uppercase text-gold-400/60 tracking-wider">
                        <span>Efectivo Recibido</span>
                        <span className="font-mono text-gold-300">Tendered</span>
                      </div>
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-xs font-mono font-bold text-gold-400">{settings.currencySymbol}</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={cashReceived}
                          onChange={(e) => setCashReceived(e.target.value)}
                          placeholder="0.00"
                          className="w-full bg-transparent text-right font-mono font-bold text-sm text-gold-50 focus:outline-none"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="p-2 rounded-lg border border-luxury-border/30 bg-luxury-black/10 text-center flex flex-col items-center justify-center h-[52px]">
                      <span className="text-[8px] font-bold uppercase text-luxury-muted tracking-wider block">Transacción Electrónica</span>
                      <span className="text-[9px] font-mono text-gold-300 font-semibold block mt-1 uppercase">Monto exacto registrado</span>
                    </div>
                  )}

                  {/* Discount active field */}
                  <div className={`p-2 rounded-lg border transition-all ${
                    activeInput === 'discount' ? 'border-gold-400 bg-luxury-black' : 'border-luxury-border/50 bg-luxury-black/30'
                  }`}
                  onClick={() => setActiveInput('discount')}>
                    <div className="flex justify-between items-center text-[8px] font-bold uppercase text-gold-400/60 tracking-wider">
                      <span>Descuento de Caja</span>
                      <span className="font-mono text-gold-300">Discount</span>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-xs font-mono font-bold text-gold-400">{settings.currencySymbol}</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={discountAmount === 0 ? '' : discountAmount.toString()}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setDiscountAmount(isNaN(val) ? 0 : val);
                        }}
                        placeholder="0"
                        className="w-full bg-transparent text-right font-mono font-bold text-sm text-gold-50 focus:outline-none"
                      />
                    </div>
                  </div>

                </div>

                {/* Change calculations block */}
                {paymentMethod === 'Efectivo' && cart.length > 0 && (
                  <div className="p-2 bg-luxury-black/40 border border-luxury-border/30 rounded-lg text-xs space-y-1">
                    {parsedCashReceived >= cartTotal ? (
                      <div className="flex justify-between items-center">
                        <span className="text-green-400 text-[10px] uppercase font-bold tracking-wider">Cambio a Devolver:</span>
                        <span className="font-mono font-bold text-green-300 text-sm">
                          {formatMoney(changeDue)}
                        </span>
                      </div>
                    ) : (
                      <div className="flex justify-between items-center">
                        <span className="text-amber-400 text-[10px] uppercase font-bold tracking-wider">Monto Restante:</span>
                        <span className="font-mono font-bold text-amber-300 text-sm">
                          {formatMoney(cashNeededLeft)}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Quick cash denomination shortcuts */}
                {paymentMethod === 'Efectivo' && (
                  <div className="grid grid-cols-4 gap-1">
                    {[50, 100, 200, 500].map((bill) => (
                      <button
                        key={bill}
                        type="button"
                        onClick={() => addQuickCash(bill)}
                        className="py-1 bg-luxury-card border border-luxury-border/50 hover:border-gold-400 rounded text-[9px] font-mono font-bold text-gold-300 transition-colors cursor-pointer"
                      >
                        +{bill}
                      </button>
                    ))}
                  </div>
                )}

              </div>

              {/* ACTION COBRAR Y ENTREGAR TICKET */}
              <button
                onClick={handleCheckout}
                disabled={cart.length === 0 || (paymentMethod === 'Efectivo' && parsedCashReceived < cartTotal)}
                className="w-full py-3 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black font-bold text-[11px] tracking-widest uppercase rounded-lg shadow-md shadow-gold-500/10 hover:shadow-gold-500/20 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <CheckCircle className="h-4.5 w-4.5 stroke-[2.5px]" />
                <span>
                  {paymentMethod === 'Efectivo' && parsedCashReceived >= cartTotal
                    ? `Registrar y Dar Cambio (${formatMoney(changeDue)})`
                    : `Cobrar Folio: ${formatMoney(cartTotal)}`}
                </span>
              </button>

            </div>
          </div>

        </div>
      ) : (
        /* ================= HISTORY INVOICE TAB ================= */
        <div className="flex-1 flex flex-col overflow-hidden p-4">
          <div className="bg-luxury-card border border-luxury-border/60 rounded-xl flex-1 flex flex-col min-h-0">
            
            {/* Table Header Controls */}
            <div className="p-4 border-b border-luxury-border/50 flex justify-between items-center bg-luxury-black/30">
              <h4 className="text-xs font-serif font-bold text-gold-100 tracking-widest uppercase">Historial de Turno y Folios</h4>
              <span className="text-[10px] font-mono text-luxury-muted">{sales.length} registros en total</span>
            </div>

            {/* List scroll container */}
            <div className="flex-1 overflow-y-auto">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-luxury-black/40 border-b border-luxury-border/40 text-[10px] text-gold-300/70 font-bold uppercase tracking-wider">
                      <th className="p-3 pl-4">Folio de Caja</th>
                      <th className="p-3">Hora de Registro</th>
                      <th className="p-3">Cajero</th>
                      <th className="p-3">Medio de Pago</th>
                      <th className="p-3 text-right">Monto Neto</th>
                      <th className="p-3 text-center">Estado</th>
                      <th className="p-3 text-center pr-4">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-luxury-border/20">
                    {sales.length > 0 ? (
                      sales.map((sale, i) => (
                        <tr key={i} className={`hover:bg-luxury-black/25 transition-colors ${
                          sale.status === 'Cancelada' ? 'opacity-55 line-through decoration-red-500/50' : ''
                        }`}>
                          <td className="p-3 pl-4 font-mono font-semibold text-gold-200">
                            {sale.invoiceNumber}
                          </td>
                          <td className="p-3 text-luxury-muted font-sans text-[11px]">
                            {new Date(sale.date).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="p-3 text-gold-100 font-medium">{sale.userName}</td>
                          <td className="p-3 text-luxury-muted font-sans text-[11px]">{sale.paymentMethod}</td>
                          <td className="p-3 text-right font-mono font-bold text-gold-100">
                            {formatMoney(sale.total)}
                          </td>
                          <td className="p-3 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider ${
                              sale.status === 'Completada'
                                ? 'bg-green-950/20 border-green-800 text-green-400'
                                : 'bg-red-950/20 border-red-800 text-red-400'
                            }`}>
                              {sale.status}
                            </span>
                          </td>
                          <td className="p-3 text-center pr-4">
                            <div className="flex justify-center items-center gap-1.5">
                              <button
                                onClick={() => setActiveTicketSale(sale)}
                                className="p-1 border border-gold-400/30 hover:border-gold-400 text-gold-300 hover:text-gold-200 rounded transition-colors cursor-pointer"
                                title="Reimprimir Ticket"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              {sale.status === 'Completada' && (
                                <button
                                  onClick={() => {
                                    showConfirm({
                                      title: "Cancelar Venta",
                                      message: `¿Está seguro de CANCELAR el folio de caja ${sale.invoiceNumber}? Esto devolverá los artículos al inventario y deducirá el arqueo.`,
                                      confirmText: "Anular Venta",
                                      isDanger: true,
                                      onConfirm: () => {
                                        cancelSale(sale.id);
                                      }
                                    });
                                  }}
                                  className="p-1 border border-red-900/40 hover:border-red-500 text-red-400 hover:text-red-300 rounded transition-colors cursor-pointer"
                                  title="Anular Transacción"
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-luxury-muted text-xs">
                          No hay folios de caja registrados en este turno.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ================= TICKET DE VENTA MODAL (SIMULADOR DE IMPRESORA / FACTURACIÓN LUXURY) ================= */}
      {activeTicketSale && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto select-none animate-fadeIn">
          <div className={`bg-[#0d0d0f] border border-gold-400/50 rounded-2xl w-full p-4 sm:p-5 relative shadow-2xl flex flex-col gap-4 transition-all duration-300 ${
            modalMode === 'invoice' ? 'max-w-2xl' : 'max-w-3xl'
          }`}>
            
            {/* Modal Header Tab Toggles */}
            <div className="flex justify-between items-center pb-3 border-b border-luxury-border/30 gap-2 shrink-0">
              <div className="flex bg-luxury-black/60 p-1 rounded-lg border border-luxury-border/30 gap-1">
                <button
                  onClick={() => setModalMode('invoice')}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    modalMode === 'invoice'
                      ? 'bg-gradient-to-r from-gold-400 to-gold-600 text-luxury-black'
                      : 'text-gold-300/80 hover:text-gold-100'
                  }`}
                >
                  Factura Luxury
                </button>
                <button
                  onClick={() => setModalMode('ticket')}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    modalMode === 'ticket'
                      ? 'bg-gradient-to-r from-gold-400 to-gold-600 text-luxury-black'
                      : 'text-gold-300/80 hover:text-gold-100'
                  }`}
                >
                  Ticket Térmico
                </button>
              </div>
              <button 
                onClick={() => setActiveTicketSale(null)}
                className="p-1.5 text-luxury-muted hover:text-gold-300 hover:bg-luxury-dark rounded-full transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Content Switcher */}
            {modalMode === 'invoice' ? (
              /* ================= LUXURY BRANDED DIGITAL INVOICE (A4 STYLE FOR DOWNLOAD) ================= */
              <div className="overflow-y-auto max-h-[70vh] p-1 bg-luxury-black/20 rounded-xl">
                <div 
                  id="luxury-invoice-pdf-capture"
                  className="bg-white text-zinc-900 p-6 sm:p-8 rounded-xl border border-zinc-200 font-sans shadow-md flex flex-col gap-5 text-left w-full select-text"
                >
                  {/* Luxury Branded Header */}
                  <div className="bg-[#0c0c0e] rounded-xl p-4 sm:p-5 border border-gold-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {/* Logo Crest */}
                      <div className="w-12 h-12 rounded-lg bg-[#141416] border border-gold-400/50 flex items-center justify-center text-gold-400 font-serif font-bold text-lg tracking-widest shrink-0 shadow-sm">
                        LL
                      </div>
                      <div>
                        <h2 className="font-serif font-semibold text-lg sm:text-xl text-gold-400 tracking-widest uppercase leading-none">
                          LUXURY LIFESTYLE
                        </h2>
                        <span className="text-[7.5px] font-mono tracking-widest text-gold-300/60 uppercase block mt-1">
                          elegancia que se siente
                        </span>
                      </div>
                    </div>
                    <div className="text-center sm:text-right">
                      <div className="text-gold-400 font-bold text-[10px] tracking-widest uppercase">
                        FACTURA
                      </div>
                      <div className="text-white font-mono text-sm sm:text-base font-bold tracking-wider mt-0.5">
                        #{activeTicketSale.invoiceNumber.replace('INV-', 'LL')}
                      </div>
                    </div>
                  </div>

                  {/* Customer Information Panel */}
                  <div className="border border-zinc-200 rounded-xl p-3 bg-[#fafafa] flex flex-col sm:flex-row sm:items-center gap-1">
                    <span className="text-[10px] font-bold text-zinc-400 tracking-wider uppercase shrink-0">
                      CLIENTE:
                    </span>
                    <span className="text-xs sm:text-sm text-zinc-900 font-extrabold tracking-wide uppercase">
                      {activeTicketSale.customerName || 'Cliente General'}
                    </span>
                  </div>

                  {/* Date & Invoice Metadata Tri-cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Fecha Block */}
                    <div className="border border-zinc-200/80 rounded-xl p-3 bg-[#fcfcfc] flex flex-col">
                      <span className="text-[8.5px] text-zinc-400 font-bold tracking-wider uppercase mb-1">Fecha</span>
                      <span className="text-xs sm:text-sm text-zinc-800 font-bold font-mono">
                        {new Date(activeTicketSale.date).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </span>
                    </div>
                    {/* Hora Block */}
                    <div className="border border-zinc-200/80 rounded-xl p-3 bg-[#fcfcfc] flex flex-col">
                      <span className="text-[8.5px] text-zinc-400 font-bold tracking-wider uppercase mb-1">Hora</span>
                      <span className="text-xs sm:text-sm text-zinc-800 font-bold font-mono">
                        {new Date(activeTicketSale.date).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: true })}
                      </span>
                    </div>
                    {/* Pago Block */}
                    <div className="border border-zinc-200/80 rounded-xl p-3 bg-[#fcfcfc] flex flex-col">
                      <span className="text-[8.5px] text-zinc-400 font-bold tracking-wider uppercase mb-1">Pago</span>
                      <span className="text-xs sm:text-sm text-zinc-900 font-extrabold uppercase">
                        {activeTicketSale.paymentMethod}
                      </span>
                    </div>
                  </div>

                  {/* High Fashion Invoice Items Table */}
                  <div className="mt-1 flex flex-col">
                    {/* Table Header Row (Mustard Yellow/Gold Theme) */}
                    <div className="bg-[#cca030] text-zinc-950 font-bold uppercase tracking-wider text-[9px] py-2.5 px-4 rounded-t-xl grid grid-cols-12 gap-2">
                      <span className="col-span-6 text-left">PRODUCTO</span>
                      <span className="col-span-2 text-center">CANT.</span>
                      <span className="col-span-2 text-right">PRECIO</span>
                      <span className="col-span-2 text-right">SUBTOTAL</span>
                    </div>

                    {/* Table Body rows */}
                    <div className="border-x border-b border-zinc-150 rounded-b-xl overflow-hidden divide-y divide-zinc-100">
                      {activeTicketSale.items.map((item, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-2 text-[11px] text-zinc-800 py-3.5 px-4 bg-white items-center">
                          <div className="col-span-6 flex flex-col text-left">
                            <span className="font-bold text-zinc-900 text-xs">{item.productName}</span>
                            <span className="text-[8.5px] text-zinc-400 font-mono tracking-wider uppercase mt-0.5">Luxury Boutique Goods</span>
                          </div>
                          <span className="col-span-2 text-center font-mono font-semibold text-zinc-600">
                            {item.quantity}
                          </span>
                          <span className="col-span-2 text-right font-mono font-semibold text-zinc-600">
                            {settings.currencySymbol}{item.price.toFixed(2)}
                          </span>
                          <span className="col-span-2 text-right font-mono font-bold text-zinc-900">
                            {settings.currencySymbol}{(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pricing summaries block */}
                  <div className="flex flex-col items-end gap-1.5 self-end w-full sm:w-64 pt-2">
                    <div className="flex justify-between w-full text-[11px] text-zinc-500 font-medium px-1">
                      <span>Subtotal:</span>
                      <span className="font-mono">{settings.currencySymbol}{activeTicketSale.subtotal.toFixed(2)}</span>
                    </div>
                    {activeTicketSale.discountAmount > 0 && (
                      <div className="flex justify-between w-full text-[11px] text-red-600 font-bold px-1">
                        <span>Descuento:</span>
                        <span className="font-mono">-{settings.currencySymbol}{activeTicketSale.discountAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between w-full text-[11px] text-zinc-500 font-medium px-1 pb-1">
                      <span>IVA ({activeTicketSale.taxRate}%):</span>
                      <span className="font-mono">{settings.currencySymbol}{activeTicketSale.taxAmount.toFixed(2)}</span>
                    </div>
                    
                    {/* Big Total Box with black background and gold border */}
                    <div className="bg-[#0c0c0e] rounded-xl px-5 py-3 text-white flex justify-between items-center w-full border border-gold-500/30 shadow-md">
                      <span className="text-gold-400 font-bold text-xs tracking-widest uppercase">
                        TOTAL:
                      </span>
                      <span className="text-white font-mono font-bold text-sm sm:text-base tracking-wider">
                        {settings.currencySymbol}{activeTicketSale.total.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Elegant Golden Message Footer */}
                  <div className="pt-6 border-t border-zinc-100 text-center flex flex-col items-center gap-1 mt-2">
                    <p className="text-[#cca030] font-serif font-bold text-xs italic tracking-wide">
                      ¡Gracias por su compra, {activeTicketSale.customerName || 'Maria'}!
                    </p>
                    <p className="text-[9.5px] font-sans tracking-widest text-zinc-400 uppercase">
                      LUXURY LIFESTYLE — Elegancia que se siente
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* ================= SIMULATED THERMAL PAPER TICKET & BLUETOOTH CONTROL PANEL ================= */
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 overflow-y-auto max-h-[75vh] p-1 select-text">
                
                {/* Left Column (Colspan 7): Simulated Ticket Preview */}
                <div className="md:col-span-7 flex flex-col items-center gap-3">
                  <div className="w-full flex justify-between items-center px-1">
                    <span className="text-[10px] text-gold-300 font-bold tracking-wider uppercase">Vista Previa del Ticket ({printerSize})</span>
                    <span className="text-[9px] text-luxury-muted font-mono">{printerSize === '58mm' ? '32' : '48'} caracteres/línea</span>
                  </div>

                  {/* Simulated Paper Roll Container */}
                  <div 
                    id="printable-ticket"
                    className={`bg-white text-zinc-900 p-5 rounded-lg border-2 border-gold-500 shadow-inner font-mono leading-relaxed relative flex flex-col text-left w-full transition-all duration-300 ${
                      printerSize === '58mm' ? 'max-w-[300px]' : 'max-w-[400px]'
                    }`}
                    style={{ fontSize: printerSize === '58mm' ? '10px' : '11px' }}
                  >
                    
                    <div className="text-center pb-4 border-b border-dashed border-zinc-400 flex flex-col items-center">
                      <div className="w-10 h-10 rounded-full border border-zinc-800 flex items-center justify-center mb-1 text-[13px] font-bold tracking-widest">
                        LL
                      </div>
                      <h3 className="font-bold text-xs uppercase tracking-wider">{settings.businessName}</h3>
                      <p className="text-[9px] text-zinc-600 font-sans">{settings.address}</p>
                      <p className="text-[9px] text-zinc-600 font-sans">Tel: {settings.phone}</p>
                    </div>

                    {/* Metadata */}
                    <div className="py-3 border-b border-dashed border-zinc-400 space-y-0.5 text-[9.5px]">
                      <div className="flex justify-between">
                        <span className="font-bold">FOLIO:</span>
                        <span>{activeTicketSale.invoiceNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>CLIENTE:</span>
                        <span className="uppercase font-bold">{activeTicketSale.customerName || 'Cliente General'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>FECHA:</span>
                        <span>{new Date(activeTicketSale.date).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>CAJERO:</span>
                        <span className="uppercase">{activeTicketSale.userName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>MÉTODO:</span>
                        <span className="uppercase font-bold">{activeTicketSale.paymentMethod}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>ESTADO:</span>
                        <span className="uppercase font-bold">{activeTicketSale.status}</span>
                      </div>
                    </div>

                    {/* Ticket Items */}
                    <div className="py-3 border-b border-dashed border-zinc-400 space-y-1">
                      <div className="grid grid-cols-12 font-bold pb-1 text-[9.5px] border-b border-zinc-300">
                        <span className="col-span-2">CANT</span>
                        <span className="col-span-6">CONCEPTO</span>
                        <span className="col-span-4 text-right">TOTAL</span>
                      </div>

                      {activeTicketSale.items.map((item, idx) => (
                        <div key={idx} className="grid grid-cols-12 text-[9px] pt-1">
                          <span className="col-span-2">{item.quantity} pz</span>
                          <span className="col-span-6 truncate font-sans">{item.productName}</span>
                          <span className="col-span-4 text-right font-bold">
                            {settings.currencySymbol}{(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Totals calculations block */}
                    <div className="py-3 text-[9.5px] space-y-0.5 self-end w-40 text-right">
                      <div className="flex justify-between">
                        <span>Subtotal:</span>
                        <span>{settings.currencySymbol}{activeTicketSale.subtotal.toFixed(2)}</span>
                      </div>
                      {activeTicketSale.discountAmount > 0 && (
                        <div className="flex justify-between text-zinc-600">
                          <span>Descuento:</span>
                          <span>-{settings.currencySymbol}{activeTicketSale.discountAmount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>IVA ({activeTicketSale.taxRate}%):</span>
                        <span>{settings.currencySymbol}{activeTicketSale.taxAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-xs pt-1 border-t border-zinc-400">
                        <span>TOTAL:</span>
                        <span>{settings.currencySymbol}{activeTicketSale.total.toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Message */}
                    <div className="pt-4 border-t border-dashed border-zinc-400 text-center text-[8.5px] font-sans leading-relaxed text-zinc-600">
                      <p>{settings.ticketMessage}</p>
                      <p className="mt-2 text-[7.5px] font-mono tracking-wider uppercase">TRANSACCIÓN REGISTRADA EN CAJA RESPONSABLE</p>
                    </div>
                  </div>
                </div>

                {/* Right Column (Colspan 5): Bluetooth Config Dashboard */}
                <div className="md:col-span-5 flex flex-col gap-4 bg-luxury-black/30 p-4 border border-luxury-border/30 rounded-xl justify-between">
                  
                  {/* Title & Bluetooth status */}
                  <div className="space-y-3.5">
                    <div className="flex items-center gap-2 pb-2 border-b border-luxury-border/20">
                      <Bluetooth className="h-4.5 w-4.5 text-gold-400 animate-pulse" />
                      <h4 className="text-[11px] font-bold tracking-widest text-gold-200 uppercase">Impresora Bluetooth</h4>
                    </div>

                    {/* Select size */}
                    <div className="space-y-1.5">
                      <label className="text-[9px] text-luxury-muted font-bold tracking-wider uppercase block">Ancho de Papel Térmico</label>
                      <div className="grid grid-cols-2 gap-2 bg-luxury-black/60 p-1 rounded-lg border border-luxury-border/30">
                        <button
                          type="button"
                          onClick={() => setPrinterSize('58mm')}
                          className={`py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                            printerSize === '58mm'
                              ? 'bg-gold-500 text-luxury-black'
                              : 'text-luxury-muted hover:text-white'
                          }`}
                        >
                          58mm (Estándar)
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrinterSize('80mm')}
                          className={`py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                            printerSize === '80mm'
                              ? 'bg-gold-500 text-luxury-black'
                              : 'text-luxury-muted hover:text-white'
                          }`}
                        >
                          80mm (Ancho)
                        </button>
                      </div>
                    </div>

                    {/* Connection Status Panel */}
                    <div className="space-y-2 bg-luxury-black/40 border border-luxury-border/20 p-3 rounded-lg">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-luxury-muted font-bold tracking-wider uppercase">Estado:</span>
                        <div className="flex items-center gap-1.5">
                          <span className={`inline-block w-2 h-2 rounded-full ${
                            btStatus === 'connected' ? 'bg-green-500 animate-pulse' :
                            btStatus === 'connecting' ? 'bg-amber-500 animate-pulse' :
                            btStatus === 'error' ? 'bg-red-500' : 'bg-zinc-500'
                          }`} />
                          <span className={`font-bold uppercase tracking-wide ${
                            btStatus === 'connected' ? 'text-green-400' :
                            btStatus === 'connecting' ? 'text-amber-400' :
                            btStatus === 'error' ? 'text-red-400' : 'text-zinc-400'
                          }`}>
                            {btStatus === 'connected' ? 'Conectado' :
                             btStatus === 'connecting' ? 'Buscando...' :
                             btStatus === 'error' ? 'Error' : 'Desconectado'}
                          </span>
                        </div>
                      </div>

                      {btDevice && (
                        <div className="text-[9.5px] font-mono text-gold-300/80 mt-1 flex justify-between items-center bg-luxury-black/60 px-2 py-1 rounded">
                          <span className="truncate">Disp: {btDevice.name || 'Genérico'}</span>
                          <button
                            type="button"
                            onClick={handleDisconnectPrinter}
                            className="text-red-400 hover:text-red-300 font-bold uppercase text-[8.5px] tracking-wider ml-2 cursor-pointer"
                          >
                            Quitar
                          </button>
                        </div>
                      )}

                      {btStatus === 'error' && btError && (
                        <p className="text-[8.5px] text-red-400 font-mono leading-tight mt-1 bg-red-950/20 p-1.5 border border-red-900/30 rounded">
                          {btError}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions Column */}
                  <div className="space-y-2 mt-4">
                    {btStatus !== 'connected' ? (
                      <button
                        type="button"
                        onClick={handleConnectPrinter}
                        disabled={btStatus === 'connecting'}
                        className="w-full py-2.5 bg-luxury-card hover:bg-luxury-black text-gold-400 hover:text-gold-200 border border-gold-400/40 hover:border-gold-300 font-bold text-[10px] tracking-widest uppercase rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
                      >
                        <Bluetooth className="h-4 w-4 shrink-0" />
                        <span>{btStatus === 'connecting' ? 'Buscando Impresora...' : 'Vincular Impresora'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handlePrintBluetooth}
                        className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-white font-bold text-[11px] tracking-widest uppercase rounded-lg shadow-lg hover:shadow-green-500/20 hover:scale-102 transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Printer className="h-4 w-4 shrink-0" />
                        <span>Imprimir por Bluetooth</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handlePrint}
                      className="w-full py-2.5 bg-luxury-card/50 hover:bg-luxury-card text-luxury-muted hover:text-gold-300 border border-luxury-border/40 hover:border-gold-500/30 font-bold text-[9.5px] tracking-widest uppercase rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Laptop className="h-3.5 w-3.5 shrink-0" />
                      <span>Imprimir con Sistema (Navegador)</span>
                    </button>
                    
                    <p className="text-[8px] text-center text-luxury-muted font-sans leading-tight pt-1">
                      Conecte impresoras térmicas ESC/POS de 58mm u 80mm vía Bluetooth BLE. Asegúrese de activar el Bluetooth en su dispositivo.
                    </p>
                  </div>

                </div>
              </div>
            )}

            {/* Impresora & Export Action Buttons */}
            {modalMode === 'invoice' && (
              <div className="flex flex-col sm:flex-row gap-2 justify-end mt-2 shrink-0">
                <button
                  onClick={sendWhatsApp}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-md transition-all cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>Enviar por WhatsApp</span>
                </button>
                <button
                  onClick={downloadPDF}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-gold-400 to-gold-600 text-luxury-black font-bold text-xs uppercase tracking-wider rounded-lg shadow-md hover:scale-102 transition-all cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Descargar Factura PDF</span>
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};
