import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const r = p => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  root: r('./src/cliente'), base: './', publicDir: r('./src/cliente/public'),
  build: { outDir: r('./dist'), emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 1500 },
  server: { host: '0.0.0.0', port: 5173, fs: { allow: [r('.')] } },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
});
