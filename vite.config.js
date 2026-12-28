import { defineConfig } from 'vite';
import { createHash } from 'node:crypto'; import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'; import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const r = p => fileURLToPath(new URL(p, import.meta.url));
/** Al construir, escribe sw.js con la lista exacta de archivos: así el juego se puede guardar entero y jugar sin red. */
const sinRed = () => ({ name: 'sin-red', apply: 'build', closeBundle() {
  const raiz = r('./dist'), l = readdirSync(raiz, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && f.name !== 'sw.js').map(f => join(f.parentPath, f.name)), suma = createHash('sha256'), lista = l.map(f => { suma.update(f).update(readFileSync(f)); return [relative(raiz, f).split(sep).join('/'), statSync(f).size]; });
  writeFileSync(join(raiz, 'sw.js'), readFileSync(r('./src/cliente/sw.js'), 'utf8').replace('__VERSION__', suma.digest('hex').slice(0, 12)).replace("'__LISTA__'", JSON.stringify(lista)));
} });
export default defineConfig({
  plugins: [sinRed()],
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
