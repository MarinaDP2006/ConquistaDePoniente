import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
// El juego ya no se baja por la web: viaja entero en el instalador. Con Babylon.js dentro pesa más en disco; ningún trozo suelto puede crecer más que antes.
const limits = { jsTotal: 4_400_000, jsGzipTotal: 1_300_000, cssTotal: 350_000, cssGzipTotal: 100_000, jsChunkGzip: 400_000 };
const files = [];
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (/\.(?:js|css)$/i.test(entry.name)) {
      const data = await readFile(path);
      files.push({ path: relative(root, path), ext: entry.name.split('.').pop().toLowerCase(), raw: data.length, gzip: gzipSync(data).length });
    }
  }
}
try {
  await stat(root);
} catch {
  console.error('No existe dist/. Ejecuta npm run build antes de esta prueba.');
  process.exit(1);
}
await walk(root);
assert.ok(files.length, 'La compilación debe producir archivos JS o CSS.');
const sum = (ext, key) => files.filter(f => f.ext === ext).reduce((n, f) => n + f[key], 0);
const js = sum('js', 'raw'), jsGzip = sum('js', 'gzip');
const css = sum('css', 'raw'), cssGzip = sum('css', 'gzip');
console.log('Presupuesto de recursos de producción');
console.table([
  { recurso: 'JavaScript total', raw: js, gzip: jsGzip, limiteRaw: limits.jsTotal, limiteGzip: limits.jsGzipTotal },
  { recurso: 'CSS total', raw: css, gzip: cssGzip, limiteRaw: limits.cssTotal, limiteGzip: limits.cssGzipTotal },
]);
console.log('Archivos JS más pesados (gzip):');
console.table(files.filter(f => f.ext === 'js').sort((a, b) => b.gzip - a.gzip).slice(0, 8).map(f => ({ archivo: f.path, raw: f.raw, gzip: f.gzip })));
const failures = [];
if (js > limits.jsTotal) failures.push('JavaScript total supera el límite sin comprimir.');
if (jsGzip > limits.jsGzipTotal) failures.push('JavaScript total supera el límite gzip.');
if (css > limits.cssTotal) failures.push('CSS total supera el límite sin comprimir.');
if (cssGzip > limits.cssGzipTotal) failures.push('CSS total supera el límite gzip.');
for (const f of files.filter(f => f.ext === 'js' && f.gzip > limits.jsChunkGzip)) failures.push(`El chunk ${f.path} supera ${limits.jsChunkGzip} bytes gzip.`);
if (failures.length) {
  console.error('Presupuesto incumplido:\n- ' + failures.join('\n- '));
  process.exitCode = 1;
} else {
  console.log('Presupuesto de bundle superado. Esto no sustituye mediciones FPS en dispositivos reales.');
}
