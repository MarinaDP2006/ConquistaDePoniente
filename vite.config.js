import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const r = p => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  root: r('./src/cliente'), base: './', publicDir: r('./src/cliente/public'),
  build: {
    outDir: r('./dist'), emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // Three.js se sirve como chunk independiente para evitar un único paquete inicial enorme.
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three-vendor';
        }
      }
    }
  },
  server: { host: '0.0.0.0', port: 5173, fs: { allow: [r('.')] } },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
});
