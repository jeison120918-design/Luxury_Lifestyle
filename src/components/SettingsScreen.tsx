/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../lib/AppContext';
import { 
  Settings, Sliders, ShieldAlert, CheckCircle, Save, Landmark, 
  MapPin, Phone, MessageSquare, Receipt, Sparkles, LogOut, User as UserIcon, KeyRound,
  Download, Upload, Trash2, RefreshCw
} from 'lucide-react';
import { dbAuth } from '../lib/db';

export const SettingsScreen: React.FC = () => {
  const { 
    settings, updateSettings, currentUser, setCurrentUser, updateUser, users,
    exportSystemData, importSystemData, resetSystemData, showConfirm
  } = useApp();

  // Guard Clause: Only Administrators can modify configuration
  if (currentUser?.role !== 'Administrador') {
    return (
      <div className="flex-1 flex flex-col justify-center items-center p-8 text-center bg-luxury-dark select-none animate-fadeIn">
        <div className="w-16 h-16 rounded-full border border-red-500/30 bg-red-950/20 flex items-center justify-center text-red-400 mb-4 animate-pulse">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-serif font-bold text-gold-100 tracking-wider">
          ACCESO DENEGADO
        </h3>
        <p className="text-xs text-luxury-muted max-w-xs mt-2 leading-relaxed">
          Las configuraciones fiscales y de marca empresarial del punto de venta de alta gama solo están disponibles para el rol de <span className="text-gold-400 font-semibold">Administrador</span>.
        </p>
      </div>
    );
  }

  // Fields State
  const [businessName, setBusinessName] = useState<string>(settings.businessName);
  const [currencySymbol, setCurrencySymbol] = useState<string>(settings.currencySymbol);
  const [taxRate, setTaxRate] = useState<number>(settings.taxRate);
  const [address, setAddress] = useState<string>(settings.address);
  const [phone, setPhone] = useState<string>(settings.phone);
  const [ticketMessage, setTicketMessage] = useState<string>(settings.ticketMessage);

  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  // Admin Credentials State
  const [adminUsername, setAdminUsername] = useState<string>(currentUser?.username || '');
  const [adminFullName, setAdminFullName] = useState<string>(currentUser?.fullName || '');
  const [adminPassword, setAdminPassword] = useState<string>('');
  const [adminSavedSuccess, setAdminSavedSuccess] = useState<boolean>(false);

  // Handle Save Configurations
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();

    if (!businessName.trim()) {
      alert("Por favor ingrese el nombre comercial.");
      return;
    }

    updateSettings({
      businessName: businessName.trim(),
      logoUrl: '',
      currencySymbol: currencySymbol.trim(),
      taxRate: Number(taxRate),
      address: address.trim(),
      phone: phone.trim(),
      ticketMessage: ticketMessage.trim()
    });

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
    }, 3000);
  };

  // Handle Save Admin Credentials
  const handleSaveAdminCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!adminUsername.trim() || !adminFullName.trim()) {
      alert("Por favor rellene los campos obligatorios.");
      return;
    }

    // Check unique username (excluding current user)
    const usernameExists = users.some(u => u.username.toLowerCase() === adminUsername.trim().toLowerCase() && u.id !== currentUser.id);
    if (usernameExists) {
      alert(`El nombre de usuario "${adminUsername.trim()}" ya se encuentra registrado.`);
      return;
    }

    try {
      await updateUser(currentUser.id, {
        fullName: adminFullName.trim(),
        username: adminUsername.trim().toLowerCase()
      }, adminPassword ? adminPassword : undefined);

      setAdminPassword('');
      setAdminSavedSuccess(true);
      setTimeout(() => {
        setAdminSavedSuccess(false);
      }, 3000);
    } catch (err) {
      alert("Ocurrió un error al actualizar tus credenciales.");
    }
  };

  // Backup & Reset Handlers
  const handleExportData = () => {
    try {
      const dataStr = exportSystemData();
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `luxury_lifestyle_backup_${new Date().toISOString().slice(0, 10)}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    } catch (e) {
      alert("Error al exportar los datos.");
    }
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        const fileContent = event.target?.result as string;
        showConfirm({
          title: "Importar Base de Datos",
          message: "¿Estás absolutamente seguro de que deseas importar este archivo? Esto reemplazará toda tu base de datos actual.",
          confirmText: "Importar",
          isDanger: true,
          onConfirm: () => {
            const success = importSystemData(fileContent);
            if (success) {
              alert("Base de datos restaurada con éxito.");
              window.location.reload(); // Hard refresh to ensure everything updates cleanly
            } else {
              alert("Error: El archivo JSON de copia de seguridad no es válido o tiene un formato incorrecto.");
            }
          }
        });
      };
    }
  };

  const handleResetSystem = () => {
    const message = "¿Estás absolutamente seguro de que deseas vaciar por completo el sistema? Se borrarán todos los productos, categorías, ventas, compras y usuarios, iniciando desde cero (se conservará el usuario administrador por seguridad: admin / admin123).";
      
    showConfirm({
      title: "Restablecer Vacío",
      message: message,
      confirmText: "Iniciar Vacío",
      isDanger: true,
      onConfirm: () => {
        resetSystemData();
        alert("Sistema restablecido con éxito.");
        window.location.reload();
      }
    });
  };

  const handleLogout = () => {
    showConfirm({
      title: "Cerrar Sesión",
      message: "¿Deseas cerrar la sesión activa del POS?",
      confirmText: "Cerrar Sesión",
      isDanger: true,
      onConfirm: () => {
        dbAuth.logout();
        setCurrentUser(null);
      }
    });
  };

  return (
    <div className="flex-1 p-4 space-y-6 bg-luxury-dark select-none animate-fadeIn">
      
      {/* Page Title */}
      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-3">
        <div>
          <h3 className="text-lg font-serif font-bold text-gold-100 tracking-wider">
            CONFIGURACIÓN DEL NEGOCIO
          </h3>
          <p className="text-xs text-luxury-muted mt-0.5">
            Personalización de marca, parámetros de impuestos y pie de ticket
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 border border-red-900/50 bg-red-950/20 text-red-400 hover:bg-red-900/30 text-xs py-2 px-3.5 rounded-lg transition-all cursor-pointer font-semibold uppercase tracking-wider"
        >
          <LogOut className="h-4 w-4" />
          <span>Cerrar Sesión</span>
        </button>
      </div>

      {/* SETTINGS FORM CARD */}
      <div className="bg-luxury-card border border-luxury-border/60 rounded-xl overflow-hidden p-5">
        
        {savedSuccess && (
          <div className="mb-5 p-3.5 bg-green-950/30 border border-green-800 rounded-lg text-green-400 text-xs flex items-center gap-2 animate-fadeIn">
            <CheckCircle className="h-4.5 w-4.5 shrink-0" />
            <span>Configuración guardada y aplicada con éxito.</span>
          </div>
        )}

        <form onSubmit={handleSaveSettings} className="space-y-5 text-xs">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Business Name */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gold-300 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-gold-400" />
                <span>Nombre del Negocio (Marca)</span>
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
                placeholder="E.g. Luxury Boutique"
                className="w-full px-3 py-2.5 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none"
              />
            </div>

            {/* Currency Symbol & Tax Rate */}
            <div className="grid grid-cols-2 gap-3">
              
              {/* Currency Symbol */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gold-300 uppercase tracking-wider flex items-center gap-1">
                  <Landmark className="h-3.5 w-3.5 text-gold-400" />
                  <span>Símbolo de Moneda</span>
                </label>
                <input
                  type="text"
                  value={currencySymbol}
                  onChange={(e) => setCurrencySymbol(e.target.value)}
                  required
                  placeholder="$"
                  maxLength={5}
                  className="w-full px-3 py-2.5 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none font-mono font-bold"
                />
              </div>

              {/* Tax rate */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gold-300 uppercase tracking-wider flex items-center gap-1">
                  <Sliders className="h-3.5 w-3.5 text-gold-400" />
                  <span>Tasa de IVA (%)</span>
                </label>
                <input
                  type="number"
                  value={taxRate}
                  onChange={(e) => setTaxRate(Math.max(0, Number(e.target.value)))}
                  required
                  placeholder="16"
                  className="w-full px-3 py-2.5 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none font-mono"
                />
              </div>

            </div>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Address */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gold-300 uppercase tracking-wider flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-gold-400" />
                <span>Dirección del Establecimiento</span>
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Av. Campos Elíseos..."
                className="w-full px-3 py-2.5 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none"
              />
            </div>

            {/* Telephone */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gold-300 uppercase tracking-wider flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 text-gold-400" />
                <span>Teléfono de Contacto</span>
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+52 55..."
                className="w-full px-3 py-2.5 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none font-mono"
              />
            </div>

          </div>

          {/* Ticket Footer message */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-gold-300 uppercase tracking-wider flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5 text-gold-400" />
              <span>Mensaje del Ticket (Pie de página)</span>
            </label>
            <textarea
              value={ticketMessage}
              onChange={(e) => setTicketMessage(e.target.value)}
              rows={2}
              placeholder="Escribe un mensaje de agradecimiento..."
              className="w-full px-3 py-2.5 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none resize-none"
            />
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-3 border-t border-luxury-border/40">
            <button
              type="submit"
              className="px-5 py-3 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black font-bold uppercase tracking-wider rounded-lg shadow-md hover:scale-102 active:scale-98 transition-all cursor-pointer flex items-center gap-2"
            >
              <Save className="h-4.5 w-4.5 stroke-[2.5px]" />
              <span>Guardar Parámetros</span>
            </button>
          </div>

        </form>

      </div>

      {/* CREDENTIALS MANAGEMENT CARD */}
      <div className="bg-luxury-card border border-luxury-border/60 rounded-xl overflow-hidden p-5">
        <div className="mb-4 border-b border-luxury-border/50 pb-2 flex items-center gap-2">
          <UserIcon className="h-4.5 w-4.5 text-gold-400" />
          <h4 className="text-xs font-serif font-bold text-gold-100 tracking-widest uppercase">Perfil y Credenciales de Acceso</h4>
        </div>

        {adminSavedSuccess && (
          <div className="mb-5 p-3.5 bg-green-950/30 border border-green-800 rounded-lg text-green-400 text-xs flex items-center gap-2 animate-fadeIn">
            <CheckCircle className="h-4.5 w-4.5 shrink-0" />
            <span>Perfil y credenciales actualizadas con éxito.</span>
          </div>
        )}

        <form onSubmit={handleSaveAdminCredentials} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gold-300 uppercase tracking-wider">Nombre Completo</label>
              <input
                type="text"
                value={adminFullName}
                onChange={(e) => setAdminFullName(e.target.value)}
                required
                placeholder="Nombre del administrador"
                className="w-full px-3 py-2.5 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none"
              />
            </div>

            {/* Username */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-gold-300 uppercase tracking-wider">Nombre de Usuario</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gold-300/40 font-mono text-xs font-semibold">
                  @
                </span>
                <input
                  type="text"
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  required
                  placeholder="usuario_admin"
                  className="w-full pl-7 pr-3 py-2.5 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* New Password */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-gold-300 uppercase tracking-wider flex justify-between">
              <span>Nueva Contraseña / Clave (Opcional)</span>
              <span className="text-luxury-muted font-normal text-[8.5px]">Dejar vacío para mantener la actual</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-luxury-muted">
                <KeyRound className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Escribe la nueva contraseña si deseas cambiarla..."
                className="w-full pl-9 pr-3 py-2.5 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-3 border-t border-luxury-border/40">
            <button
              type="submit"
              className="px-5 py-3 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black font-bold uppercase tracking-wider rounded-lg shadow-md hover:scale-102 active:scale-98 transition-all cursor-pointer flex items-center gap-2"
            >
              <Save className="h-4.5 w-4.5 stroke-[2.5px]" />
              <span>Actualizar Credenciales</span>
            </button>
          </div>
        </form>
      </div>

      {/* COPIA DE SEGURIDAD Y REINICIO */}
      <div className="bg-luxury-card border border-luxury-border/60 rounded-xl overflow-hidden p-5 space-y-5">
        <div className="border-b border-luxury-border/50 pb-2 flex items-center gap-2">
          <RefreshCw className="h-4.5 w-4.5 text-gold-400 animate-spin-slow" />
          <h4 className="text-xs font-serif font-bold text-gold-100 tracking-widest uppercase">Copia de Seguridad y Restablecimiento</h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* Export / Import Section */}
          <div className="bg-luxury-black/30 p-4 border border-luxury-border/30 rounded-xl space-y-4 flex flex-col justify-between">
            <div>
              <h5 className="text-[10px] font-bold text-gold-300 uppercase tracking-wider flex items-center gap-1.5">
                <Download className="h-3.5 w-3.5 text-gold-400" />
                <span>Exportar / Importar Datos</span>
              </h5>
              <p className="text-[10.5px] text-luxury-muted mt-1.5 leading-relaxed">
                Descarga una copia completa de toda la información (productos, categorías, ventas, compras, usuarios y configuración) o restaura una copia previamente guardada.
              </p>
            </div>
            
            <div className="flex flex-wrap gap-2.5 pt-3 border-t border-luxury-border/20">
              {/* Export Button */}
              <button
                type="button"
                onClick={handleExportData}
                className="flex-1 min-w-[120px] px-3.5 py-2.5 bg-luxury-black border border-luxury-border/80 text-gold-300 hover:text-gold-100 hover:border-gold-400 font-bold rounded-lg transition-all flex items-center justify-center gap-2 text-[11px] uppercase tracking-wider cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Exportar</span>
              </button>

              {/* Import Button */}
              <label className="flex-1 min-w-[120px] px-3.5 py-2.5 bg-luxury-black border border-luxury-border/80 text-gold-300 hover:text-gold-100 hover:border-gold-400 font-bold rounded-lg transition-all flex items-center justify-center gap-2 text-[11px] uppercase tracking-wider cursor-pointer text-center">
                <Upload className="h-4 w-4 inline-block" />
                <span>Importar</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportData}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Reset Section */}
          <div className="bg-luxury-black/30 p-4 border border-red-950/20 rounded-xl space-y-4 flex flex-col justify-between">
            <div>
              <h5 className="text-[10px] font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                <Trash2 className="h-3.5 w-3.5 text-red-400" />
                <span>Restablecer Sistema</span>
              </h5>
              <p className="text-[10.5px] text-luxury-muted mt-1.5 leading-relaxed">
                Borra de forma irreversible toda la información para iniciar con el sistema completamente vacío desde cero (se conservará la configuración inicial y el usuario administrador).
              </p>
            </div>
            
            <div className="flex pt-3 border-t border-luxury-border/20">
              {/* Clean Reset Button */}
              <button
                type="button"
                onClick={handleResetSystem}
                className="w-full px-3.5 py-2.5 bg-red-950/20 border border-red-900/40 text-red-400 hover:bg-red-900/30 font-bold rounded-lg transition-all flex items-center justify-center gap-2 text-[11px] uppercase tracking-wider cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                <span>Iniciar Vacío</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Info card */}
      <div className="p-4 bg-luxury-black/30 border border-luxury-border/40 rounded-xl space-y-1">
        <h4 className="text-[10px] font-serif font-bold text-gold-300 tracking-widest uppercase flex items-center gap-1">
          <Receipt className="h-3.5 w-3.5" />
          <span>Configuración Activa de Facturación</span>
        </h4>
        <p className="text-[10.5px] text-luxury-muted leading-relaxed">
          Los parámetros aquí configurados son aplicados en tiempo real al generar los folios de venta en la terminal POS, afectando el cálculo impositivo, el encabezado de folio impreso, y el mensaje final de excelencia comercial.
        </p>
      </div>

    </div>
  );
};
