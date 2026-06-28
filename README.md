# Luxury Lifestyle POS — App Android Nativa

Sistema de Punto de Venta premium para boutiques de artículos de lujo. Construido con **React + Vite + Capacitor**, compilable para Android con **Codemagic CI/CD**.

## Stack Tecnológico

- **React 19** + **TypeScript** — UI reactiva
- **Tailwind CSS v4** — Diseño Black & Gold premium
- **Capacitor 8** — Wrapper nativo Android
- **LocalStorage** — Base de datos offline (sin servidor requerido)
- **Codemagic** — CI/CD para generar APK/AAB

---

## Credenciales por defecto

| Rol           | Usuario   | Contraseña    | Acceso                              |
|---------------|-----------|---------------|-------------------------------------|
| Administrador | `admin`   | `admin123`    | Total (ventas, inventario, reportes, usuarios, ajustes) |
| Empleado      | `empleado`| `empleado123` | Ventas POS + Inventario             |

---

## Módulos del sistema

- **Dashboard** — KPIs en tiempo real, ventas recientes, alertas de stock
- **Ventas POS** — Carrito táctil, descuentos, métodos de pago, recibo imprimible
- **Inventario** — CRUD de productos con SKU, categorías, stock mínimo
- **Compras** — Órdenes de compra a proveedores, recepción de mercancía
- **Reportes** — Ingresos, ganancia neta, top productos, gráficas de ventas
- **Personal** — Gestión de usuarios con roles y contraseñas SHA-256
- **Ajustes** — Nombre del negocio, moneda, tasa de impuesto, mensaje de ticket

---

## Compilar en Codemagic

### 1. Subir el proyecto a GitHub/GitLab/Bitbucket

```bash
git init
git add .
git commit -m "feat: Luxury Lifestyle POS v1.0 - app nativa Android"
git remote add origin https://github.com/TU_USUARIO/luxury-lifestyle-pos.git
git push -u origin main
```

### 2. Conectar en Codemagic

1. Ve a [codemagic.io](https://codemagic.io) → **Add application**
2. Selecciona tu repositorio
3. Codemagic detectará el `codemagic.yaml` automáticamente

### 3. Iniciar build

- Push a `main` dispara el workflow **Android Release**
- Push a `develop` o `feature/*` dispara **Android Debug**

### 4. Configurar firma (Release)

Para publicar en Google Play debes firmar el APK:

1. Genera un keystore: `keytool -genkey -v -keystore luxury.jks -alias luxury -keyalg RSA -keysize 2048 -validity 10000`
2. Convierte a base64: `base64 -i luxury.jks`
3. En Codemagic → **Environment variables**, agrega:
   - `CM_KEYSTORE` → base64 del keystore
   - `CM_KEYSTORE_PASS` → contraseña del keystore
   - `CM_KEY_ALIAS` → alias
   - `CM_KEY_PASS` → contraseña de la clave
4. Descomenta el bloque `Configure release signing` en `codemagic.yaml`

---

## Desarrollo local

```bash
npm install
npm run dev              # Servidor web en localhost:3000

# Si quieres correr en dispositivo Android físico:
npm run build
npx cap add android      # Solo la primera vez
npx cap sync android
npx cap open android     # Abre Android Studio
```

---

## Estructura del proyecto

```
src/
├── App.tsx                 # Enrutador principal (sin simulador)
├── main.tsx                # Entry point React
├── index.css               # Tema Black & Gold + safe areas
├── types.ts                # Tipos TypeScript globales
├── components/
│   ├── LoginScreen.tsx     # Autenticación SHA-256
│   ├── Dashboard.tsx       # Panel de control y KPIs
│   ├── SalesScreen.tsx     # POS táctil completo
│   ├── InventoryScreen.tsx # Gestión de productos
│   ├── PurchasesScreen.tsx # Órdenes de compra
│   ├── ReportsScreen.tsx   # Reportes y estadísticas
│   ├── UsersScreen.tsx     # Gestión de personal
│   └── SettingsScreen.tsx  # Configuración del sistema
└── lib/
    ├── AppContext.tsx       # Estado global React Context
    ├── db.ts               # CRUD LocalStorage (base de datos offline)
    └── bluetoothPrinter.ts # Driver impresora térmica Bluetooth ESC/POS
```

---

## Creado por

**J.F.B SYSTEM** · 📞 809-798-3301
