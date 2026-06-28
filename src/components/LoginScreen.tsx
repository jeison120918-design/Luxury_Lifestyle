/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../lib/AppContext';
import { dbAuth } from '../lib/db';
import { Lock, User, Eye, EyeOff, Sparkles, LogIn, AlertCircle } from 'lucide-react';

export const LoginScreen: React.FC = () => {
  const { setCurrentUser } = useApp();
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Simulate standard mobile responsive delay
    setTimeout(async () => {
      try {
        const user = await dbAuth.login(username, password);
        if (user) {
          setCurrentUser(user);
        } else {
          setError('Credenciales inválidas o usuario inactivo');
        }
      } catch (err) {
        setError('Error al iniciar sesión');
      } finally {
        setLoading(false);
      }
    }, 450);
  };

  const autofill = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setError('');
  };

  return (
    <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 bg-luxury-dark select-none">
      
      {/* Elegantly Floating Crest */}
      <div className="w-full max-w-sm flex flex-col items-center">
        <div className="relative mb-6">
          {/* Pulsing golden aura */}
          <div className="absolute inset-0 rounded-full bg-gold-500/10 blur-xl animate-pulse" />
          <div className="w-20 h-20 rounded-full border-2 border-gold-400 bg-luxury-black flex items-center justify-center shadow-lg relative">
            <span className="font-serif text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-b from-gold-100 via-gold-400 to-gold-700 select-none">
              LL
            </span>
          </div>
        </div>

        <h2 className="text-xl md:text-2xl font-serif text-center font-bold tracking-widest text-gold-100">
          INICIAR SESIÓN
        </h2>
        <p className="text-xs text-luxury-muted text-center tracking-wider uppercase mt-1">
          Punto de Venta Exclusivo
        </p>

        {/* Form Container */}
        <form onSubmit={handleLogin} className="w-full mt-8 space-y-5">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-950/40 border border-red-500/30 rounded-lg text-red-200 text-xs animate-shake">
              <AlertCircle className="h-4.5 w-4.5 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Username Input */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-semibold text-gold-300 tracking-wider uppercase block">
              Usuario
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-luxury-muted">
                <User className="h-4.5 w-4.5" />
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="Ingrese su usuario"
                className="w-full pl-10 pr-4 py-2.5 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-sm text-gold-50 focus:outline-none focus:ring-1 focus:ring-gold-400/40 transition-all font-sans"
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-semibold text-gold-300 tracking-wider uppercase block">
                Contraseña
              </label>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-luxury-muted">
                <Lock className="h-4.5 w-4.5" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Ingrese su contraseña"
                className="w-full pl-10 pr-10 py-2.5 bg-luxury-black border border-luxury-border focus:border-gold-400 rounded-lg text-sm text-gold-50 focus:outline-none focus:ring-1 focus:ring-gold-400/40 transition-all font-sans"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-luxury-muted hover:text-gold-300 transition-colors"
              >
                {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mt-2 bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 text-luxury-black font-semibold rounded-lg text-sm tracking-wider uppercase shadow-lg shadow-gold-500/10 hover:shadow-gold-500/20 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <div className="h-5 w-5 border-2 border-luxury-black border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <LogIn className="h-4.5 w-4.5 stroke-[2.5px]" />
                <span>Acceder al Sistema</span>
              </>
            )}
          </button>
        </form>

        {/* Demo Fast Access Buttons */}
        <div className="w-full mt-10 pt-6 border-t border-luxury-border/50 text-center">
          <span className="text-[10px] font-bold text-gold-300/60 tracking-wider uppercase block mb-3">
            Acceso Rápido Demo
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => autofill('admin', 'admin123')}
              className="px-3 py-2 bg-luxury-black hover:bg-luxury-black/80 border border-luxury-border rounded-lg text-xs text-gold-100 font-medium hover:border-gold-400/30 active:scale-95 transition-all cursor-pointer"
            >
              👑 Admin
            </button>
            <button
              onClick={() => autofill('empleado', 'empleado123')}
              className="px-3 py-2 bg-luxury-black hover:bg-luxury-black/80 border border-luxury-border rounded-lg text-xs text-gold-100 font-medium hover:border-gold-400/30 active:scale-95 transition-all cursor-pointer"
            >
              👤 Empleado
            </button>
          </div>
        </div>

        <div className="mt-8 text-center space-y-2">
          <p className="text-[9px] text-luxury-muted font-serif tracking-widest">
            SISTEMA DE SEGURIDAD SHA-256 CON SALTING ACTIVO
          </p>
          <p className="text-[10px] text-gold-400/80 font-bold tracking-wider font-mono">
            (CREADO POR J.F.B SYSTEM - 809-798-3301)
          </p>
        </div>
      </div>
    </div>
  );
};
