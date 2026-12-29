// Saca los modelos del juego web a archivos que Unity sabe abrir.  Uso: node herramientas/unity/exporta.mjs [drogon syrax caraxes]
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '../../pruebas/playwright.mjs';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), SALE = join(RAIZ, 'unity/Assets/Poniente/Modelos/Dragones'), pide = process.argv.slice(2); process.chdir(RAIZ);
const sv = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, cacheDir: join(RAIZ, 'node_modules/.vite-unity'), logLevel: 'error' }); await sv.listen();
const b = await chromium.launch(); let mal = 0;
try {
  const p = await b.newPage(), u = sv.resolvedUrls.local[0]; p.on('pageerror', e => { mal++; console.error('MAL', e.message); }); await p.route('**/vacia', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await p.goto(`${u}vacia`);
  const mod = `/@fs${RAIZ}/herramientas/unity/dragones.js`, ids = await p.evaluate(async m => (await import(m)).IDS, mod), quiere = pide.length ? pide : ids; for (const id of quiere) if (!ids.includes(id)) throw new Error(`No conozco al dragón «${id}». Hay: ${ids.join(', ')}`);
  await mkdir(SALE, { recursive: true });
  for (const id of quiere) {
    const r = await p.evaluate(async ([m, id]) => (await import(m)).exporta(id), [mod, id]), glb = Buffer.from(r.glb, 'base64'); await writeFile(join(SALE, `${id}.glb`), glb); await writeFile(join(SALE, `${id}.json`), `${JSON.stringify(r.ficha, null, 2)}\n`); for (const [n, d] of Object.entries(r.texturas)) await writeFile(join(SALE, `${id}_${n}.png`), Buffer.from(d, 'base64'));
    const ok = r.revisa.peor < .02 && r.revisa.costura < .08; if (!ok) mal++; // dos centímetros en un bicho de sesenta metros
    console.log(`${ok ? 'ok ' : 'MAL'} ${id}: ${(glb.length / 1048576).toFixed(1)} MB · ${r.ficha.vertices} vértices · ${r.ficha.triangulos} triángulos · ${r.ficha.huesos} huesos · ${r.ficha.movimientos.length} movimientos · se aparta ${r.revisa.peor} m (${r.revisa.donde}) · costura ${r.revisa.costura} m (${r.revisa.dondeC})`);
  }
} finally { await b.close(); await sv.close(); }
if (mal) process.exit(1);
