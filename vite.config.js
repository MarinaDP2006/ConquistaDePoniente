import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const r = p => fileURLToPath(new URL(p, import.meta.url));

const servidorLocal = 'http://127.0.0.1:10000';

export default defineConfig({
  root: r('./src/cliente'),
  base: './',
  publicDir: r('./src/cliente/public'),
  build: {
    outDir: r('./dist'),
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // Three.js se sirve como chunk independiente para evitar un único paquete inicial enorme.
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three-vendor';
        }
      }
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    fs: { allow: [r('.')] },
    // En desarrollo, Vite sirve la web y reenvía API/WebSocket al servidor Node local.
    proxy: {
      '/api': { target: servidorLocal, changeOrigin: true },
      '/healthz': { target: servidorLocal, changeOrigin: true },
      '/ws': { target: 'ws://127.0.0.1:10000', ws: true }
    }
  },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true }
});
