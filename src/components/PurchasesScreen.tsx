/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../lib/AppContext';
import { Purchase } from '../types';
import { 
  Plus, Calendar, PlusCircle, Check, Trash2, X, ShoppingCart, 
  Truck, ArrowRight, CornerDownRight, ShieldAlert
} from 'lucide-react';

export const PurchasesScreen: React.FC = () => {
  const { 
    purchases, products, settings, addPurchase, receivePurchase, deletePurchase, currentUser, showConfirm
  } = useApp();

  // Modal Visibility
  const [showModal, setShowModal] = useState<boolean>(false);

  // Form Fields State
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [purchasePrice, setPurchasePrice] = useState<number>(0);
  const [status, setStatus] = useState<'Recibido' | 'Pendiente'>('Recibido');

  // Currency Formatter
  const formatMoney = (val: number) => {
    return `${settings.currencySymbol}${val.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Open Add Modal
  const handleOpenAddModal = () => {
    setSelectedProductId(products[0]?.id || '');
    // Pre-populate the cost price based on selected product cost
    const firstProd = products[0];
    setPurchasePrice(firstProd ? firstProd.purchasePrice : 0);
    setQuantity(1);
    setStatus('Recibido');
    setShowModal(true);
  };

  // Handle Product selection change to update default cost basis
  const handleProductChange = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = products.find(p => p.id === prodId);
    if (prod) {
      setPurchasePrice(prod.purchasePrice);
    }
  };

  // Save Purchase transaction
  const handleSavePurchase = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedProductId) {
      alert("Por favor rellene los campos obligatorios.");
      return;
    }

    const selectedProduct = products.find(p => p.id === selectedProductId);
    if (!selectedProduct) return;

    addPurchase({
      supplierName: 'Adquisición Directa',
      productId: selectedProductId,
      productName: selectedProduct.name,
      quantity: Number(quantity),
      purchasePrice: Number(purchasePrice),
      total: Number(quantity) * Number(purchasePrice),
      status: status
    });

    setShowModal(false);
  };

  // Handle Complete pending purchase
  const handleCompletePurchase = (p: Purchase) => {
    if (currentUser?.role !== 'Administrador') {
      alert("Operación denegada. Solo los administradores pueden registrar entradas de almacén.");
      return;
    }

    showConfirm({
      title: "Completar Compra",
      message: `¿Marcar folio ${p.purchaseNumber} como RECIBIDO? Esto añadirá ${p.quantity} unidades al stock del producto.`,
      confirmText: "Recibir",
      isDanger: false,
      onConfirm: () => {
        receivePurchase(p.id);
      }
    });
  };

  // Handle Delete Purchase log
  const handleDeletePurchase = (p: Purchase) => {
    if (currentUser?.role !== 'Administrador') {
      alert("Operación denegada. Solo los administradores pueden borrar registros de reabastecimiento.");
      return;
    }

    showConfirm({
      title: "Eliminar Registro",
      message: `¿Estás seguro de eliminar el registro ${p.purchaseNumber}? Esto NO restará las unidades del stock si ya fueron agregadas.`,
      confirmText: "Eliminar",
      isDanger: true,
      onConfirm: () => {
        deletePurchase(p.id);
      }
    });
  };

  return (
    <div className="flex-1 p-4 flex flex-col min-h-0 bg-luxury-dark select-none">
      
      {/* Header and top controls */}
      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-3 mb-4 shrink-0">
        <div>
          <h3 className="text-lg font-serif font-bold text-gold-100 tracking-wider">
            COMPRAS A PROVEEDORES
          </h3>
          <p className="text-xs text-luxury-muted mt-0.5">
            Adquisiciones, reabastecimiento y control de costos de entrada
          </p>
        </div>

        {currentUser?.role === 'Administrador' && (
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black font-bold text-xs py-2 px-3.5 rounded-lg shadow-md hover:scale-102 active:scale-98 transition-all cursor-pointer uppercase tracking-wider"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva Compra</span>
          </button>
        )}
      </div>

      {/* ADMIN LEVEL NOTICE */}
      {currentUser?.role !== 'Administrador' && (
        <div className="mb-4 p-3 bg-amber-950/20 border border-amber-800/40 rounded-xl flex gap-2 items-start text-amber-200 text-xs">
          <ShieldAlert className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Acceso Restringido:</strong> Su cuenta actual tiene el rol de <span className="text-gold-400">Empleado</span>. Puede consultar el historial de órdenes, pero solo el administrador puede registrar nuevas adquisiciones, actualizar costos y autorizar entradas de mercancía.
          </p>
        </div>
      )}

      {/* PURCHASES LOG LIST PANEL */}
      <div className="bg-luxury-card border border-luxury-border/60 rounded-xl flex-1 flex flex-col min-h-0 overflow-hidden">
        
        <div className="p-4 border-b border-luxury-border/50 flex justify-between items-center bg-luxury-black/30">
          <div className="flex items-center gap-1.5">
            <Truck className="h-4.5 w-4.5 text-gold-400" />
            <h4 className="text-xs font-serif font-bold text-gold-100 tracking-widest uppercase">Historial de Adquisiciones</h4>
          </div>
          <span className="text-[10px] font-mono text-luxury-muted">{purchases.length} registros</span>
        </div>

        <div className="overflow-y-auto flex-1">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-luxury-black/50 border-b border-luxury-border/50 text-[10px] text-gold-300/70 font-bold uppercase tracking-wider">
                  <th className="p-3 pl-4">Folio</th>
                  <th className="p-3 hidden sm:table-cell">Fecha</th>
                  <th className="p-3">Producto</th>
                  <th className="p-3 text-center">Cant.</th>
                  <th className="p-3 text-right hidden sm:table-cell">Costo Unit.</th>
                  <th className="p-3 text-right">Total</th>
                  <th className="p-3 text-center">Estado</th>
                  {currentUser?.role === 'Administrador' && (
                    <th className="p-3 text-center pr-4">Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-luxury-border/20">
                {purchases.length > 0 ? (
                  purchases.map((pur, i) => (
                    <tr key={i} className="hover:bg-luxury-black/25 transition-colors">
                      <td className="p-3 pl-4 font-mono font-bold text-gold-200">
                        {pur.purchaseNumber}
                      </td>
                      <td className="p-3 text-luxury-muted font-sans text-[11px] hidden sm:table-cell">
                        {new Date(pur.date).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </td>
                      <td className="p-3 text-gold-50 truncate max-w-[130px]" title={pur.productName}>
                        {pur.productName}
                      </td>
                      <td className="p-3 text-center font-mono font-bold text-gold-100">
                        {pur.quantity} pz
                      </td>
                      <td className="p-3 text-right font-mono text-luxury-muted hidden sm:table-cell">
                        {formatMoney(pur.purchasePrice)}
                      </td>
                      <td className="p-3 text-right font-mono text-gold-100 font-semibold">
                        {formatMoney(pur.total)}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider ${
                          pur.status === 'Recibido'
                            ? 'bg-green-950/20 border-green-800 text-green-400'
                            : 'bg-amber-950/20 border-amber-800 text-amber-400'
                        }`}>
                          {pur.status}
                        </span>
                      </td>

                      {currentUser?.role === 'Administrador' && (
                        <td className="p-3 text-center pr-4">
                          <div className="flex justify-center items-center gap-1.5">
                            {pur.status === 'Pendiente' && (
                              <button
                                onClick={() => handleCompletePurchase(pur)}
                                className="p-1 border border-green-700/60 hover:border-green-400 bg-green-950/10 text-green-400 rounded transition-colors cursor-pointer"
                                title="Marcar como Recibido"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeletePurchase(pur)}
                              className="p-1 border border-red-950/50 hover:border-red-500 text-red-400 rounded transition-colors cursor-pointer"
                              title="Eliminar Registro"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-luxury-muted text-xs">
                      No se han registrado compras o reabastecimientos.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* ================= REGISTER PURCHASE MODAL ================= */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto select-none animate-fadeIn">
          <div className="bg-luxury-card border border-gold-400 rounded-2xl max-w-sm w-full p-5 relative shadow-2xl flex flex-col gap-4">
            
            <div className="flex justify-between items-center pb-2 border-b border-luxury-border/50">
              <div className="flex items-center gap-1.5 text-gold-400">
                <Truck className="h-4.5 w-4.5" />
                <h4 className="text-sm font-serif font-bold tracking-wider">REGISTRAR COMPRA</h4>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="p-1 text-luxury-muted hover:text-gold-300 rounded-full transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleSavePurchase} className="space-y-4 text-xs">
              
              {/* Select Product */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Artículo a Reabastecer</label>
                <select
                  value={selectedProductId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none"
                >
                  {products.map((p, i) => (
                    <option key={i} value={p.id}>[{p.sku}] - {p.name}</option>
                  ))}
                </select>
              </div>

              {/* Cost & Qty Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Costo Unitario ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    step="any"
                    value={purchasePrice || ''}
                    onChange={(e) => setPurchasePrice(Number(e.target.value))}
                    required
                    placeholder="0.00"
                    className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg font-mono text-gold-100 focus:outline-none"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Cantidad (Piezas)</label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    required
                    placeholder="1"
                    className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg font-mono text-gold-100 focus:outline-none"
                  />
                </div>
              </div>

              {/* Status Selector */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Estado de Recepción</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStatus('Recibido')}
                    className={`py-2 rounded-lg border text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      status === 'Recibido'
                        ? 'bg-green-950/20 border-green-800 text-green-400 font-bold'
                        : 'bg-luxury-black border-luxury-border text-luxury-muted'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Recibido</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus('Pendiente')}
                    className={`py-2 rounded-lg border text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      status === 'Pendiente'
                        ? 'bg-amber-950/20 border-amber-800 text-amber-400 font-bold'
                        : 'bg-luxury-black border-luxury-border text-luxury-muted'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Pendiente</span>
                  </button>
                </div>
                <span className="text-[8px] text-luxury-muted block mt-1.5 leading-relaxed">
                  *<strong>Recibido</strong> añade existencias al almacén al instante. <strong>Pendiente</strong> requiere autorización manual posterior.
                </span>
              </div>

              {/* Subtotal Preview */}
              <div className="bg-luxury-black/60 p-3 rounded-lg border border-luxury-border flex justify-between items-center">
                <span className="text-[9px] font-bold text-gold-400/60 uppercase tracking-wider">Monto Total de Compra</span>
                <span className="font-mono text-sm text-gold-200 font-bold">
                  {formatMoney(Number(quantity) * Number(purchasePrice))}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 justify-end pt-2 border-t border-luxury-border/40">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-luxury-border text-gold-300/80 hover:text-gold-200 rounded-lg transition-colors cursor-pointer uppercase font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black font-bold uppercase tracking-wider rounded-lg shadow-md hover:scale-102 active:scale-98 transition-all cursor-pointer"
                >
                  Confirmar
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
