import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { resume } from './src/cliente/idiomas/huella.js';

const r = p => fileURLToPath(new URL(p, import.meta.url));

const servidorLocal = 'http://127.0.0.1:10000';

// `descarga.json`: la lista de archivos con su tamaño y su huella, para poner al día a quien tiene el juego guardado.
function listaDeDescarga() {
  let salida;
  return {
    name: 'lista-de-descarga', apply: 'build',
    configResolved(c) { salida = resolve(c.root, c.build.outDir); },
    closeBundle() {
      const ficheros = readdirSync(salida, { recursive: true, withFileTypes: true }).filter(d => d.isFile()).map(d => join(d.parentPath, d.name)).map(f => { const b = readFileSync(f); return [relative(salida, f).split(sep).join('/'), b.length, createHash('sha256').update(b).digest('hex')]; }).filter(([f]) => !['sw.js', 'descarga.json'].includes(f)).sort((a, b) => a[0] < b[0] ? -1 : 1);
      const version = createHash('sha256').update(JSON.stringify(ficheros)).digest('hex').slice(0, 12);
      writeFileSync(join(salida, 'descarga.json'), JSON.stringify({ version, fecha: new Date().toISOString(), programa: 1 /* lo que tiene que saber hacer el programa instalado: ver escritorio/actualiza.cjs */, bytes: ficheros.reduce((n, f) => n + f[1], 0), ficheros }));
    }
  };
}

// El diccionario se escribe con las frases en español y viaja con sus huellas: la mitad de peso para quien juega en inglés.
const inglesLigero = { name: 'ingles-ligero', enforce: 'pre', transform: { filter: { id: /[\\/]idiomas[\\/]en\.json$/ }, handler: t => JSON.stringify(resume(JSON.parse(t))) } };

export default defineConfig({
  plugins: [inglesLigero, listaDeDescarga()],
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
        // Los textos de la campaña van aparte del código, y lo que comparten con el menú, aparte de los textos: el menú no los arrastra.
        codeSplitting: {
          groups: [
            { name: 'three-vendor', test: /[\\/]node_modules[\\/]three[\\/]/, priority: 3 },
            { name: 'reino', test: /[\\/](?:datos[\\/]casas|mapa[\\/]geografia)\.js$/, priority: 2 },
            { name: 'historia', test: /[\\/]datos[\\/](?:cronicas|misiones|voces|rivales)\.js$/, priority: 1 }
          ]
        }
      }
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    fs: { allow: [r('.')] },
    // En desarrollo, Vite sirve la web y reenvía la API al servidor Node local.
    proxy: {
      '/api': { target: servidorLocal, changeOrigin: true },
      '/healthz': { target: servidorLocal, changeOrigin: true }
    }
  },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true }
});
