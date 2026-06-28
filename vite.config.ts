import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    // Compatible con WebView Android estándar (no solo Chromium 90+)
    target: 'es2018',
    // Importante: NO partir jspdf/html2canvas en chunks separados.
    // El lazy import() de chunks falla en algunas WebView de Android cuando
    // Capacitor sirve los assets vía https://localhost. Mejor todo en un bundle.
    chunkSizeWarningLimit: 3000,
    // Sourcemaps off en producción para reducir peso
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        // Sin manualChunks → todo el código de la app va en un único bundle
        // y jspdf/html2canvas se resuelven dentro de él sin lazy-loading.
        // Esto resuelve los fallos de descarga de PDF e impresión en APK.
        manualChunks: undefined,
        inlineDynamicImports: false,
      }
    }
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
});
