# 🔧 Luxury Lifestyle POS — FIX v3.1

## Problema resuelto: "Caja no aparece en el menú"

### Causa raíz

En el menú móvil (Android) de la **v3**, el bottom nav mostraba hasta 5 botones
con un 6.º rotatorio ("Más"). La pestaña **Caja** quedaba en el índice 5 (base 0),
fuera del `slice(0, 4)` para empleados y dentro del ciclo rotatorio para admins
—lo que hacía que pareciera "invisible" o muy difícil de encontrar.

---

## Cambios en `src/App.tsx`

### Menú móvil — nueva lógica fija

| Posición | Ítem           | Visible para |
|----------|----------------|--------------|
| 1        | Inicio         | Todos        |
| 2        | Ventas         | Todos        |
| 3        | Stock          | Todos        |
| **4**    | **Caja**       | **Todos**    |
| 5 (Más)  | Compras, Reportes, Personal, Ajustes | Solo Admin |

- **Caja siempre en el bottom nav** — tanto para Administrador como Empleado.
- El botón **"Más"** ahora abre un **panel desplegable** con los ítems de admin
  (Compras, Reportes, Personal, Ajustes). Se cierra al tocar fuera o al elegir un ítem.
- El botón "Más" muestra el nombre del ítem activo si alguno del panel está seleccionado.
- Sin icono `MoreHorizontal` —usa `SettingsIcon` / `ChevronUp` según estado.

### Modo fullscreen/tablet
Sin cambios — el sidebar lateral ya mostraba todos los ítems correctamente.

---

## Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/App.tsx` | Menú móvil corregido (lógica fija + panel desplegable) |

## Archivos NO modificados (intactos del v3)

- `src/components/CashClosingScreen.tsx` — funcional, sin cambios
- `src/lib/AppContext.tsx` — funcional, sin cambios
- `src/lib/db.ts` — funcional, sin cambios
- `src/lib/pdfSaver.ts` — funcional, sin cambios
- `src/types.ts` — funcional, sin cambios
- `vite.config.ts`, `package.json`, `capacitor.config.json` — intactos

---

## Cómo compilar

```bash
npm install
npm run build
npx cap sync android
cd android
./gradlew assembleRelease
```

---

**CREADO POR J.F.B SYSTEM • 809-798-3301**
