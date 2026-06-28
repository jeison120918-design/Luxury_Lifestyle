/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../lib/AppContext';
import { Product } from '../types';
import { 
  Plus, Search, Edit, Trash2, AlertTriangle, Tag, Check, X, 
  FolderPlus, Filter, HelpCircle, Package, ArrowUpRight
} from 'lucide-react';

export const InventoryScreen: React.FC = () => {
  const { 
    products, categories, settings, addProduct, updateProduct, deleteProduct, 
    addCategory, deleteCategory, currentUser, showConfirm
  } = useApp();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [filterLowStock, setFilterLowStock] = useState<boolean>(false);

  // Modals visibility
  const [showProductModal, setShowProductModal] = useState<boolean>(false);
  const [showCategoryModal, setShowCategoryModal] = useState<boolean>(false);

  // Active editing product (null for adding, Product object for editing)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form Fields State
  const [sku, setSku] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [price, setPrice] = useState<number>(0);
  const [purchasePrice, setPurchasePrice] = useState<number>(0);
  const [stock, setStock] = useState<number>(0);
  const [minStock, setMinStock] = useState<number>(0);
  const [description, setDescription] = useState<string>('');

  // Category Form State
  const [newCatName, setNewCatName] = useState<string>('');

  // Currency Formatter
  const formatMoney = (val: number) => {
    return `${settings.currencySymbol}${val.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Filtered Products List
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Todos' || p.category === selectedCategory;
    const matchesLowStock = !filterLowStock || p.stock <= p.minStock;
    return matchesSearch && matchesCategory && matchesLowStock;
  });

  // Open Add Product Modal
  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setSku('');
    setName('');
    setCategory(categories[0]?.name || '');
    setPrice(0);
    setPurchasePrice(0);
    setStock(0);
    setMinStock(2);
    setDescription('');
    setShowProductModal(true);
  };

  // Open Edit Product Modal
  const handleOpenEditModal = (p: Product) => {
    setEditingProduct(p);
    setSku(p.sku);
    setName(p.name);
    setCategory(p.category);
    setPrice(p.price);
    setPurchasePrice(p.purchasePrice);
    setStock(p.stock);
    setMinStock(p.minStock);
    setDescription(p.description);
    setShowProductModal(true);
  };

  // Handle Save Product
  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();

    if (!sku.trim() || !name.trim()) {
      alert("Por favor rellene los campos obligatorios.");
      return;
    }

    // SKU Unique Validation (only for new products, or when modifying SKU)
    const skuExists = products.some(p => p.sku.toUpperCase() === sku.toUpperCase() && (!editingProduct || p.id !== editingProduct.id));
    if (skuExists) {
      alert(`El SKU "${sku.toUpperCase()}" ya se encuentra registrado para otro producto.`);
      return;
    }

    const productPayload = {
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      category,
      price: Number(price),
      purchasePrice: Number(purchasePrice),
      stock: Number(stock),
      minStock: Number(minStock),
      description: description.trim()
    };

    if (editingProduct) {
      updateProduct(editingProduct.id, productPayload);
    } else {
      addProduct(productPayload);
    }

    setShowProductModal(false);
  };

  // Handle Delete Product
  const handleDeleteProduct = (p: Product) => {
    if (currentUser?.role !== 'Administrador') {
      alert("Operación denegada. Solo los administradores pueden eliminar productos del inventario.");
      return;
    }

    showConfirm({
      title: "Eliminar Producto",
      message: `¿Estás seguro de que deseas eliminar permanentemente ${p.name}?`,
      confirmText: "Eliminar",
      isDanger: true,
      onConfirm: () => {
        deleteProduct(p.id);
      }
    });
  };

  // Handle Save Category
  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const catExists = categories.some(c => c.name.toLowerCase() === newCatName.trim().toLowerCase());
    if (catExists) {
      alert("La categoría ya existe.");
      return;
    }

    addCategory(newCatName.trim());
    setNewCatName('');
  };

  const handleDeleteCategory = (id: string, name: string) => {
    if (currentUser?.role !== 'Administrador') {
      alert("Operación denegada. Solo los administradores pueden eliminar categorías.");
      return;
    }

    const inUse = products.some(p => p.category === name);
    if (inUse) {
      alert("No se puede eliminar esta categoría porque hay productos vinculados a ella.");
      return;
    }

    showConfirm({
      title: "Eliminar Categoría",
      message: `¿Eliminar la categoría "${name}"?`,
      confirmText: "Eliminar",
      isDanger: true,
      onConfirm: () => {
        deleteCategory(id);
      }
    });
  };

  return (
    <div className="flex-1 p-4 flex flex-col min-h-0 bg-luxury-dark select-none">
      
      {/* Header and top buttons */}
      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-3 shrink-0 mb-4">
        <div>
          <h3 className="text-lg font-serif font-bold text-gold-100 tracking-wider">
            INVENTARIO DE PRODUCTOS
          </h3>
          <p className="text-xs text-luxury-muted mt-0.5">
            Alta gama • Control de existencias y costos
          </p>
        </div>

        {currentUser?.role === 'Administrador' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCategoryModal(true)}
              className="flex items-center gap-1.5 border border-gold-400/30 hover:border-gold-400 bg-gold-950/10 hover:bg-gold-950/40 text-gold-300 text-xs py-2 px-3.5 rounded-lg transition-all cursor-pointer font-semibold uppercase tracking-wider"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Categorías</span>
            </button>
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black font-bold text-xs py-2 px-3.5 rounded-lg shadow-md hover:scale-102 active:scale-98 transition-all cursor-pointer uppercase tracking-wider"
            >
              <Plus className="h-4 w-4" />
              <span>Agregar</span>
            </button>
          </div>
        )}
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="bg-luxury-card border border-luxury-border/60 p-3 rounded-xl flex flex-col sm:flex-row gap-3 items-center mb-4 shrink-0">
        {/* Search */}
        <div className="relative w-full sm:flex-1">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-luxury-muted">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre o SKU..."
            className="w-full pl-9 pr-4 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-xs text-gold-100 focus:outline-none focus:ring-1 focus:ring-gold-400/30 transition-all font-sans"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 justify-between sm:justify-start">
          <div className="flex items-center gap-1.5 text-xs text-luxury-muted">
            <Filter className="h-4 w-4 text-gold-400" />
            <span className="hidden xs:inline">Categoría:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-luxury-black border border-luxury-border rounded-lg text-xs text-gold-100 px-2 py-1.5 focus:outline-none focus:border-gold-400 transition-colors"
            >
              <option value="Todos">Todas las categorías</option>
              {categories.map((c, i) => (
                <option key={i} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-luxury-muted hover:text-gold-200 transition-colors">
            <input
              type="checkbox"
              checked={filterLowStock}
              onChange={(e) => setFilterLowStock(e.target.checked)}
              className="accent-gold-400 h-4 w-4"
            />
            <span className="font-semibold text-[11px] uppercase tracking-wide text-amber-500 flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5" />
              Bajo Stock
            </span>
          </label>
        </div>
      </div>

      {/* INVENTORY TABLE PANEL */}
      <div className="bg-luxury-card border border-luxury-border/60 rounded-xl flex-1 flex flex-col min-h-0 overflow-hidden">
        
        <div className="overflow-y-auto flex-1">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-luxury-black/50 border-b border-luxury-border/50 text-[10px] text-gold-300/70 font-bold uppercase tracking-wider">
                  <th className="p-3 pl-4">SKU</th>
                  <th className="p-3">Nombre</th>
                  <th className="p-3 hidden sm:table-cell">Categoría</th>
                  <th className="p-3 text-right hidden sm:table-cell">Costo Unit.</th>
                  <th className="p-3 text-right">Precio Venta</th>
                  <th className="p-3 text-center">Stock</th>
                  {currentUser?.role === 'Administrador' && (
                    <th className="p-3 text-center pr-4">Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-luxury-border/20">
                {filteredProducts.length > 0 ? (
                  filteredProducts.map((p, i) => {
                    const isLowStock = p.stock <= p.minStock;
                    return (
                      <tr key={i} className="hover:bg-luxury-black/25 transition-colors">
                        <td className="p-3 pl-4 font-mono font-bold text-gold-200">
                          {p.sku}
                        </td>
                        <td className="p-3">
                          <div>
                            <span className="text-gold-50 font-bold block">{p.name}</span>
                            {p.description && (
                              <span className="text-[10px] text-luxury-muted line-clamp-1 max-w-xs">{p.description}</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-luxury-muted hidden sm:table-cell">{p.category}</td>
                        <td className="p-3 text-right font-mono text-luxury-muted hidden sm:table-cell">
                          {formatMoney(p.purchasePrice)}
                        </td>
                        <td className="p-3 text-right font-mono text-gold-100 font-semibold">
                          {formatMoney(p.price)}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                            p.stock === 0
                              ? 'bg-red-950/30 border-red-800 text-red-400'
                              : isLowStock
                              ? 'bg-amber-950/30 border-amber-800 text-amber-500'
                              : 'bg-gold-950/20 border-gold-800 text-gold-400'
                          }`}>
                            {p.stock} pz
                          </span>
                        </td>
                        
                        {currentUser?.role === 'Administrador' && (
                          <td className="p-3 text-center pr-4">
                            <div className="flex justify-center items-center gap-1.5">
                              <button
                                onClick={() => handleOpenEditModal(p)}
                                className="p-1 border border-gold-400/30 hover:border-gold-400 text-gold-300 rounded transition-colors cursor-pointer"
                                title="Editar Artículo"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(p)}
                                className="p-1 border border-red-950/50 hover:border-red-500 text-red-400 rounded transition-colors cursor-pointer"
                                title="Eliminar permanentemente"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-luxury-muted text-xs">
                      No hay artículos registrados en el catálogo.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* ================= PRODUCT ADD / EDIT MODAL ================= */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto select-none animate-fadeIn">
          <div className="bg-luxury-card border border-gold-400 rounded-2xl max-w-md w-full p-5 relative shadow-2xl flex flex-col gap-4">
            
            <div className="flex justify-between items-center pb-2 border-b border-luxury-border/50">
              <h4 className="text-sm font-serif font-bold text-gold-100 tracking-wider">
                {editingProduct ? 'EDITAR PRODUCTO EXCLUSIVO' : 'REGISTRAR NUEVO ARTÍCULO'}
              </h4>
              <button 
                onClick={() => setShowProductModal(false)}
                className="p-1 text-luxury-muted hover:text-gold-300 rounded-full transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              
              {/* SKU & Category Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">SKU (Obligatorio)</label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    required
                    placeholder="E.g. RLX-SUB-01"
                    className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg font-mono text-gold-100 uppercase focus:outline-none"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Categoría</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none"
                  >
                    {categories.map((c, i) => (
                      <option key={i} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Product Name */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Nombre del Producto</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="E.g. Rolex Submariner Gold"
                  className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none"
                />
              </div>

              {/* Costs and Prices Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Costo de Adquisición ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    step="any"
                    value={purchasePrice || ''}
                    onChange={(e) => setPurchasePrice(Number(e.target.value))}
                    required
                    placeholder="Cost price"
                    className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg font-mono text-gold-100 focus:outline-none"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Precio de Venta ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    step="any"
                    value={price || ''}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    required
                    placeholder="Sale price"
                    className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg font-mono text-gold-100 focus:outline-none"
                  />
                </div>
              </div>

              {/* Stocks Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Stock Inicial (Piezas)</label>
                  <input
                    type="number"
                    value={stock}
                    onChange={(e) => setStock(Number(e.target.value))}
                    required
                    disabled={!!editingProduct} // In edit mode, update stock via purchases or manual inventory audits
                    placeholder="Quantity"
                    className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg font-mono text-gold-100 focus:outline-none disabled:opacity-50"
                  />
                  {editingProduct && (
                    <span className="text-[8px] text-luxury-muted block">Use módulo 'Compras' para agregar existencias.</span>
                  )}
                </div>
                
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Stock Mínimo (Alerta)</label>
                  <input
                    type="number"
                    value={minStock}
                    onChange={(e) => setMinStock(Number(e.target.value))}
                    required
                    placeholder="Minimum limit"
                    className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg font-mono text-gold-100 focus:outline-none"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Descripción del Artículo</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="Especificaciones o notas adicionales..."
                  className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none resize-none"
                />
              </div>

              {/* Form Buttons */}
              <div className="flex gap-2 justify-end pt-3 border-t border-luxury-border/40">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 border border-luxury-border text-gold-300/80 hover:text-gold-200 rounded-lg transition-colors cursor-pointer uppercase tracking-wider font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black font-bold uppercase tracking-wider rounded-lg shadow-md hover:scale-102 active:scale-98 transition-all cursor-pointer"
                >
                  Guardar
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ================= CATEGORY MANAGER MODAL ================= */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto select-none animate-fadeIn">
          <div className="bg-luxury-card border border-gold-400 rounded-2xl max-w-sm w-full p-5 relative shadow-2xl flex flex-col gap-4">
            
            <div className="flex justify-between items-center pb-2 border-b border-luxury-border/50">
              <div className="flex items-center gap-1.5 text-gold-400">
                <Tag className="h-4.5 w-4.5" />
                <h4 className="text-sm font-serif font-bold tracking-wider">GESTIONAR CATEGORÍAS</h4>
              </div>
              <button 
                onClick={() => setShowCategoryModal(false)}
                className="p-1 text-luxury-muted hover:text-gold-300 rounded-full transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Add Category Form */}
            <form onSubmit={handleAddCategory} className="flex gap-2 text-xs">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                required
                placeholder="Nueva línea..."
                className="flex-1 px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 bg-gold-400 text-luxury-black rounded-lg font-bold uppercase tracking-wider hover:bg-gold-300 active:scale-95 transition-all cursor-pointer flex items-center justify-center"
              >
                Crear
              </button>
            </form>

            {/* List scroll panel */}
            <div className="border border-luxury-border/50 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
              <ul className="divide-y divide-luxury-border/30 text-xs">
                {categories.map((cat, idx) => (
                  <li key={idx} className="p-2.5 flex items-center justify-between hover:bg-luxury-black/30 transition-colors">
                    <span className="text-gold-100 font-medium pl-1">{cat.name}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat.id, cat.name)}
                      className="text-red-400 hover:text-red-300 hover:bg-red-950/20 p-1.5 rounded transition-colors"
                      title="Eliminar categoría"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => setShowCategoryModal(false)}
                className="px-4 py-2 border border-luxury-border text-gold-300/80 hover:text-gold-200 rounded-lg transition-colors cursor-pointer uppercase tracking-wider font-semibold text-xs"
              >
                Cerrar
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
