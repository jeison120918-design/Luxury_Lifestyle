# 🔥 Luxury Lifestyle POS — Paquete Unificado v3

Este ZIP **fusiona** los tres parches anteriores y añade el módulo nuevo
de **Caja & Cierres**:

| Origen | Aporta |
|---|---|
| `Luxury_Lifestyle_POS_Nativo` | Proyecto base completo (React + Vite + Capacitor) |
| `Luxury_Lifestyle_FIX` (v1) | Configs corregidas (Vite, Capacitor, package, Bluetooth nativo, filtros) |
| `Luxury_Lifestyle_FIX_v2` | Helper universal `pdfSaver` + Factura PDF + Estado General PDF reparados en APK |
| **NUEVO en v3** | Módulo **Caja & Cierres** con cierres diarios automáticos, historial y PDF A4 |

---

## ✨ Lo NUEVO en v3

### 🔒 Módulo "Caja" — apartado único en el sistema

Aparece como una pestaña dedicada en el menú principal (icono de candado).
**Accesible por TODOS los roles** (Administrador y Empleado).

**Funcionalidades:**

1. **Cierre del día (manual o automático)**
   - Botón **"Cerrar caja del día"** que calcula y archiva en un instante
     todos los totales del día actual.
   - Si el día ya tiene cierre, ofrece **regenerar** con los datos más recientes.
   - Permite escribir **notas del cierre** (observaciones, sobrantes, faltantes).

2. **Cierres automáticos diarios**
   - Al iniciar sesión, el sistema revisa días pasados con ventas.
   - Si encuentra días sin cierre, los **cierra automáticamente en silencio**
     y los guarda en el historial marcados con la etiqueta `Auto`.
   - El usuario nunca pierde un cierre por olvido.

3. **Historial cronológico**
   - Tabla descendente por fecha con cada cierre.
   - Resumen visible: ventas completadas/canceladas, total bruto, utilidad neta.
   - Click para expandir y ver el desglose completo:
     subtotal, descuentos, impuestos, COGS, métodos de pago.

4. **Descarga PDF A4 — Cierre individual**
   - Cada cierre se descarga como **PDF en tamaño A4** (210 × 297 mm).
   - Diseño profesional con cabecera dorada, datos del negocio,
     bloque destacado con bruto + utilidad, desglose financiero,
     desglose por método de pago, sección de notas y dos firmas
     (Cajero / Administrador).
   - Pie de página con paginación, autoría y mensaje confidencial.

5. **Descarga PDF A4 — Estado General Consolidado**
   - Botón dedicado **"Descargar Estado General (PDF A4)"** dentro del módulo Caja.
   - Resumen ejecutivo completo del negocio:
     KPIs globales (ventas brutas, utilidad neta, ventas completadas/canceladas),
     resumen financiero (COGS, inversión en compras, valor de inventario a costo
     y a precio de venta), inventario (productos, unidades, bajo stock)
     e historial con los últimos 15 cierres.
   - Multi-página automática si el contenido lo requiere.

6. **Compatibilidad APK Android**
   - Usa el helper `savePdfWithFeedback` del FIX v2, así que el PDF
     se guarda correctamente en `Documentos/` y se abre el menú "Compartir".
   - En navegador → descarga directa normal.

7. **Permisos por rol**
   - **Administrador**: puede eliminar cierres manuales (los `Auto` están protegidos).
   - **Empleado**: puede generar cierres y descargarlos, pero NO eliminarlos.

8. **KPIs de últimos 30 días en pantalla**
   - Tarjetas con cantidad de cierres, ventas, bruto y utilidad.

---

## 📁 Estructura del paquete

```
Luxury_Lifestyle/
├── CAMBIOS_v3.md                       ← este archivo
├── README.md
├── codemagic.yaml
├── index.html
├── metadata.json
├── package.json                        ← actualizado en FIX v1
├── package-lock.json
├── tsconfig.json                       ← actualizado en FIX v1
├── vite.config.ts                      ← actualizado en FIX v1
├── capacitor.config.json               ← actualizado en FIX v1
├── public/favicon.svg
└── src/
    ├── App.tsx                         ← MODIFICADO (nueva pestaña "Caja")
    ├── index.css
    ├── main.tsx
    ├── types.ts                        ← MODIFICADO (interface CashClosing)
    ├── components/
    │   ├── CashClosingScreen.tsx       ← ★ NUEVO archivo
    │   ├── Dashboard.tsx
    │   ├── InventoryScreen.tsx
    │   ├── LoginScreen.tsx
    │   ├── PurchasesScreen.tsx
    │   ├── ReportsScreen.tsx           ← del FIX v2
    │   ├── SalesScreen.tsx             ← del FIX v2
    │   ├── SettingsScreen.tsx
    │   └── UsersScreen.tsx
    └── lib/
        ├── AppContext.tsx              ← MODIFICADO (CashClosing en estado + auto-cierre)
        ├── bluetoothPrinter.ts         ← del FIX v1
        ├── db.ts                       ← MODIFICADO (dbCashClosings)
        └── pdfSaver.ts                 ← del FIX v2
```

---

## 🚀 Cómo compilar

```bash
npm install
npm run build
npx cap sync android
cd android
./gradlew assembleRelease   # o assembleDebug
```

**Validado:**
* `tsc --noEmit` → 0 errores
* `npm run build` (Vite) → exitoso (~430 KB JS + ~390 KB jspdf)
* No se tocaron `vite.config.ts`, `package.json`, `capacitor.config.json`
  más allá de lo que ya hacía el FIX v1.
* No se modificaron permisos de Android — los mismos del FIX v1 (`Filesystem` y `Share`).

---

## 🧪 Cómo verificar el módulo Caja

1. Compila e instala el APK.
2. Inicia sesión (admin o empleado da igual).
3. En el menú: si estás en móvil, toca el botón **"Más"** hasta que aparezca **"Caja"**.
   En tablet/fullscreen aparece directamente con el icono de candado dorado.
4. Pulsa **"Cerrar caja del día"** → se genera el cierre y aparece en el historial.
5. Expande el cierre → pulsa **"Descargar PDF A4"** → en APK se abre el menú
   "Abrir/Compartir" con el archivo `Cierre_Caja_YYYY-MM-DD_CC-…pdf` guardado en `Documentos/`.
6. Pulsa **"Descargar Estado General (PDF A4)"** → idem, archivo
   `Estado_General_Luxury_YYYY-MM-DD.pdf`.
7. Cierra sesión, espera al día siguiente (o cambia la fecha del dispositivo)
   y vuelve a entrar → el cierre del día anterior aparecerá automáticamente
   marcado como **`Auto`**.

---

## 🆘 Troubleshooting

| Problema | Solución |
|---|---|
| El cierre no incluye una venta | La venta debe tener `status: 'Completada'` y haberse registrado en la fecha local del cierre. |
| El botón PDF no descarga en APK | Igual que con factura/Estado General: revisar permiso de almacenamiento. El helper `pdfSaver` usa `Directory.Documents` con fallback a `External`. |
| Quiero re-generar un cierre | Pulsa "Cerrar caja del día" otra vez. Si el día ya tenía cierre te pedirá confirmación para reemplazarlo con los datos actuales. |
| No quiero que se generen cierres automáticos | Comenta el `useEffect` etiquetado `[AutoCashClosing]` en `src/lib/AppContext.tsx`. |
| Quiero limitar Caja sólo a Administrador | En `src/App.tsx`, cambia `show: true` a `show: isAllAccess` en el menú `id: 'cash'`. |

---

## 🔐 Privacidad

Toda la data se guarda en `localStorage` (clave `ll_pos_cash_closings`).
Nada sale del dispositivo. Los PDFs se generan localmente con jsPDF, sin
servicios externos.

---

**CREADO POR J.F.B SYSTEM • 809-798-3301**
