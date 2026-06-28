/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../lib/AppContext';
import { User, UserRole } from '../types';
import { 
  Plus, ShieldAlert, Edit, Trash2, User as UserIcon, Lock, 
  CheckCircle, X, Shield, KeyRound, AlertTriangle
} from 'lucide-react';

export const UsersScreen: React.FC = () => {
  const { users, addUser, updateUser, deleteUser, currentUser, showConfirm } = useApp();

  // Modal Visibility
  const [showModal, setShowModal] = useState<boolean>(false);

  // Active editing user (null for adding, User object for editing)
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Form Fields State
  const [fullName, setFullName] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [role, setRole] = useState<UserRole>('Empleado');
  const [active, setActive] = useState<boolean>(true);

  // Guard Clause: Only Administrators can access this panel
  if (currentUser?.role !== 'Administrador') {
    return (
      <div className="flex-1 flex flex-col justify-center items-center p-8 text-center bg-luxury-dark select-none animate-fadeIn">
        <div className="w-16 h-16 rounded-full border border-red-500/30 bg-red-950/20 flex items-center justify-center text-red-400 mb-4 animate-pulse">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-serif font-bold text-gold-100 tracking-wider">
          ACCESO RESTRINGIDO
        </h3>
        <p className="text-xs text-luxury-muted max-w-xs mt-2 leading-relaxed">
          La gestión de accesos, contraseñas y roles del personal es un panel restringido exclusivamente para el rol de <span className="text-gold-400 font-semibold">Administrador</span>.
        </p>
      </div>
    );
  }

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditingUser(null);
    setFullName('');
    setUsername('');
    setPassword('');
    setRole('Empleado');
    setActive(true);
    setShowModal(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (user: User) => {
    setEditingUser(user);
    setFullName(user.fullName);
    setUsername(user.username);
    setPassword(''); // Leave password empty (only fill if changing)
    setRole(user.role);
    setActive(user.active);
    setShowModal(true);
  };

  // Handle Save User
  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim() || !username.trim()) {
      alert("Por favor rellene los campos obligatorios.");
      return;
    }

    // Password is required for new users
    if (!editingUser && !password) {
      alert("Por favor ingrese una contraseña para el nuevo usuario.");
      return;
    }

    // Check unique username
    const usernameExists = users.some(u => u.username.toLowerCase() === username.trim().toLowerCase() && (!editingUser || u.id !== editingUser.id));
    if (usernameExists) {
      alert(`El nombre de usuario "${username.trim()}" ya se encuentra registrado.`);
      return;
    }

    try {
      const userPayload = {
        fullName: fullName.trim(),
        username: username.trim().toLowerCase(),
        role,
        active
      };

      if (editingUser) {
        await updateUser(editingUser.id, userPayload, password ? password : undefined);
      } else {
        await addUser(userPayload, password);
      }
      setShowModal(false);
    } catch (err) {
      alert("Ocurrió un error al guardar el usuario.");
    }
  };

  // Handle Delete User
  const handleDeleteUser = (user: User) => {
    if (user.id === currentUser.id) {
      alert("Operación inválida. No puedes eliminar tu propia cuenta de administrador en sesión.");
      return;
    }

    showConfirm({
      title: "Eliminar Personal",
      message: `¿Estás seguro de que deseas eliminar permanentemente la cuenta de ${user.fullName}?`,
      confirmText: "Eliminar",
      isDanger: true,
      onConfirm: () => {
        deleteUser(user.id);
      }
    });
  };

  return (
    <div className="flex-1 p-4 flex flex-col min-h-0 bg-luxury-dark select-none">
      
      {/* Header and top controls */}
      <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-3 mb-4 shrink-0">
        <div>
          <h3 className="text-lg font-serif font-bold text-gold-100 tracking-wider">
            GESTIÓN DE PERSONAL Y ROLES
          </h3>
          <p className="text-xs text-luxury-muted mt-0.5">
            Administración de credenciales, roles y accesos al sistema
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="flex items-center gap-1.5 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black font-bold text-xs py-2 px-3.5 rounded-lg shadow-md hover:scale-102 active:scale-98 transition-all cursor-pointer uppercase tracking-wider animate-fadeIn"
        >
          <Plus className="h-4 w-4" />
          <span>Registrar Personal</span>
        </button>
      </div>

      {/* USERS LIST DIRECTORY */}
      <div className="bg-luxury-card border border-luxury-border/60 rounded-xl flex-1 flex flex-col min-h-0 overflow-hidden">
        
        <div className="p-4 border-b border-luxury-border/50 flex justify-between items-center bg-luxury-black/30">
          <div className="flex items-center gap-1.5">
            <Shield className="h-4.5 w-4.5 text-gold-400" />
            <h4 className="text-xs font-serif font-bold text-gold-100 tracking-widest uppercase">Directorio de Colaboradores</h4>
          </div>
          <span className="text-[10px] font-mono text-luxury-muted">{users.length} usuarios activos</span>
        </div>

        <div className="overflow-y-auto flex-1">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-luxury-black/50 border-b border-luxury-border/50 text-[10px] text-gold-300/70 font-bold uppercase tracking-wider">
                  <th className="p-3 pl-4">Colaborador</th>
                  <th className="p-3">Nombre de Usuario</th>
                  <th className="p-3">Rol del Sistema</th>
                  <th className="p-3">Registro</th>
                  <th className="p-3 text-center">Estado</th>
                  <th className="p-3 text-center pr-4">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-luxury-border/20">
                {users.map((user, i) => {
                  const isCurrent = user.id === currentUser.id;
                  return (
                    <tr key={i} className="hover:bg-luxury-black/25 transition-colors">
                      <td className="p-3 pl-4">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-gold-950/40 border border-gold-800/40 flex items-center justify-center text-gold-300 text-xs font-bold font-serif">
                            {user.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="text-gold-50 font-bold block">
                              {user.fullName} {isCurrent && <span className="text-[9px] text-gold-400 font-mono font-normal tracking-normal">(Tú)</span>}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 font-mono text-gold-100">@{user.username}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border uppercase tracking-wider ${
                          user.role === 'Administrador'
                            ? 'bg-amber-950/20 border-amber-800 text-amber-400'
                            : 'bg-gold-950/20 border-gold-800 text-gold-400'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="p-3 text-luxury-muted font-sans text-[11px]">
                        {new Date(user.createdAt).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${
                          user.active
                            ? 'bg-green-950/20 border-green-800 text-green-400'
                            : 'bg-red-950/20 border-red-800 text-red-400'
                        }`}>
                          {user.active ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      
                      <td className="p-3 text-center pr-4">
                        <div className="flex justify-center items-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditModal(user)}
                            className="p-1 border border-gold-400/30 hover:border-gold-400 text-gold-300 rounded transition-colors cursor-pointer"
                            title="Editar Perfil / Contraseña"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          
                          <button
                            onClick={() => handleDeleteUser(user)}
                            disabled={isCurrent}
                            className={`p-1 border text-red-400 rounded transition-colors ${
                              isCurrent 
                                ? 'opacity-30 border-luxury-border/30 cursor-not-allowed' 
                                : 'border-red-950/50 hover:border-red-500 cursor-pointer'
                            }`}
                            title={isCurrent ? "No puedes eliminarte a ti mismo" : "Eliminar Colaborador"}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* ================= USER ADD / EDIT MODAL ================= */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto select-none animate-fadeIn">
          <div className="bg-luxury-card border border-gold-400 rounded-2xl max-w-sm w-full p-5 relative shadow-2xl flex flex-col gap-4">
            
            <div className="flex justify-between items-center pb-2 border-b border-luxury-border/50">
              <div className="flex items-center gap-1.5 text-gold-400">
                <Shield className="h-4.5 w-4.5" />
                <h4 className="text-sm font-serif font-bold tracking-wider uppercase">
                  {editingUser ? 'EDITAR COLABORADOR' : 'REGISTRAR COLABORADOR'}
                </h4>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="p-1 text-luxury-muted hover:text-gold-300 rounded-full transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
              
              {/* Full Name */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Nombre Completo (Obligatorio)</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="E.g. Sébastien Laurent"
                  className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none"
                />
              </div>

              {/* Username */}
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Nombre de Usuario (Para acceder)</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gold-300/40 font-mono text-xs font-semibold">
                    @
                  </span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder="E.g. sebastien"
                    className="w-full pl-6 pr-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">
                    {editingUser ? 'Cambiar Contraseña (Opcional)' : 'Contraseña de Acceso'}
                  </label>
                  {editingUser && (
                    <span className="text-[8px] text-luxury-muted block">Solo si desea restablecer</span>
                  )}
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-luxury-muted">
                    <KeyRound className="h-4 w-4" />
                  </span>
                  <input
                    type="text" // Shown as raw input for easy management in back-office modal
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required={!editingUser} // Required only when adding new
                    placeholder={editingUser ? "Sin cambios" : "Contraseña inicial..."}
                    className="w-full pl-9 pr-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Role & Status Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Rol de Sistema</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none"
                  >
                    <option value="Empleado">Empleado</option>
                    <option value="Administrador">Administrador</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gold-300 uppercase tracking-wider">Estado de Acceso</label>
                  <select
                    value={active ? 'true' : 'false'}
                    onChange={(e) => setActive(e.target.value === 'true')}
                    className="w-full px-3 py-2 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-gold-100 focus:outline-none"
                  >
                    <option value="true">Activo / Permitido</option>
                    <option value="false">Inactivo / Bloqueado</option>
                  </select>
                </div>
              </div>

              {/* Self lockout protection warning */}
              {editingUser && editingUser.id === currentUser.id && role === 'Empleado' && (
                <div className="p-2.5 bg-red-950/20 border border-red-800 rounded-lg flex gap-2 items-center text-red-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
                  <span>Si cambias tu propio rol a Empleado, perderás el acceso a este panel de administración de inmediato.</span>
                </div>
              )}

              {/* Form Buttons */}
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
                  Guardar
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
