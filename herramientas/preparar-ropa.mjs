// Extrae de la malla base CC0 de MakeHuman las mallas auxiliares (mallas y falda) con las que se cosen las vestimentas.
// Uso: node herramientas/preparar-ropa.mjs <ruta a base.obj>
import fs from 'node:fs';
const obj = fs.readFileSync(process.argv[2], 'utf8').split('\n');
const uv = [], grupos = { 'helper-tights': [], 'helper-skirt': [], body: [] }; let g = null;
for (const l of obj) {
  if (l.startsWith('vt ')) uv.push(l.slice(3).trim().split(/\s+/).map(Number));
  else if (l.startsWith('g ')) g = grupos[l.slice(2).trim()] ?? null;
  else if (l.startsWith('f ') && g) g.push(l.slice(2).trim().split(/\s+/).map(t => t.split('/').map(n => +n - 1)));
}
const sal = {};
for (const [k, fs_] of Object.entries(grupos)) {
  if (k === 'body') continue;
  // Cuádruplos de índices de vértice MakeHuman (la forma y los pesos los pone el juego en ejecución).
  sal[k.replace('helper-', '')] = fs_.flatMap(f => (f.length === 3 ? [...f, f[2]] : f).map(v => v[0]));
}
fs.writeFileSync(new URL('../src/cliente/public/humanos/ropa.json', import.meta.url), JSON.stringify(sal));
for (const k in sal) console.log(k, sal[k].length / 4, 'caras', Math.min(...sal[k]), Math.max(...sal[k]));
