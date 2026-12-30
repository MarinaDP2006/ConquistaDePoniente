// Saca los modelos del juego web a archivos que Unity sabe abrir.
// Uso: node herramientas/unity/exporta.mjs [nombres...]   (sin nombres, los tres dragones y todos los personajes)
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '../../pruebas/playwright.mjs';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), SALE = join(RAIZ, 'unity/Assets/Poniente/Modelos'), pide = process.argv.slice(2); process.chdir(RAIZ);
const CLASES = [['Dragones', 'dragones.js', { peor: .02, costura: .08, piel: .02 }], ['Personajes', 'personas.js', { peor: .002, costura: .02, piel: .003 }]]; // metros: un dragón mide sesenta, una persona no llega a dos
const sv = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, cacheDir: join(RAIZ, 'node_modules/.vite-unity'), logLevel: 'error' }); await sv.listen();
const b = await chromium.launch(); let mal = 0; const hechos = new Set();
try {
  const u = sv.resolvedUrls.local[0];
  const abre = async archivo => { const p = await b.newPage(); p.on('pageerror', e => { mal++; console.error('MAL', e.message); }); await p.route('**/vacia', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await p.goto(`${u}vacia`); return { p, mod: `/@fs${RAIZ}/herramientas/unity/${archivo}` }; };
  for (const [carpeta, archivo, tope] of CLASES) {
    const una = await abre(archivo), ids = (await una.p.evaluate(async m => (await import(m)).IDS, una.mod)).filter(id => !pide.length || pide.includes(id)), donde = join(SALE, carpeta); if (ids.length) await mkdir(donde, { recursive: true });
    const trabaja = async ({ p, mod }) => {
      for (let id; id = ids.shift();) {
        hechos.add(id); let r; try { r = await p.evaluate(async ([m, id]) => (await import(m)).exporta(id), [mod, id]); } catch (e) { mal++; console.error(`MAL ${id}: ${e.message.slice(0, 600)}`); continue; }
        const glb = Buffer.from(r.glb, 'base64'); await writeFile(join(donde, `${id}.glb`), glb); await writeFile(join(donde, `${id}.json`), `${JSON.stringify(r.ficha, null, 2)}\n`); for (const [n, d] of Object.entries(r.texturas)) await writeFile(join(donde, `${id}_${n}.png`), Buffer.from(d, 'base64'));
        const v = r.revisa, ok = v.peor < tope.peor && v.costura < tope.costura && v.piel < tope.piel; if (!ok) mal++;
        console.log(`${ok ? 'ok ' : 'MAL'} ${id}: ${(glb.length / 1048576).toFixed(1)} MB · ${r.ficha.mallas ? `${r.ficha.piezasEnLaWeb} piezas → ${r.ficha.mallas.length} · ` : ''}${r.ficha.vertices} vértices · ${r.ficha.triangulos} triángulos · ${r.ficha.movimientos.length} movimientos · huesos ${v.peor} m (${v.donde}) · piel ${v.piel} m (${v.dondeP}) · costura ${v.costura} m (${v.dondeC})`);
      } await p.close();
    };
    await Promise.all([trabaja(una), ...(ids.length > 3 ? [trabaja(await abre(archivo)), trabaja(await abre(archivo))] : [])]); // tres a la vez: más no van más deprisa
  }
  for (const id of pide) if (!hechos.has(id)) { mal++; console.error(`MAL No conozco a «${id}»`); }
} finally { await b.close(); await sv.close(); }
if (mal) process.exit(1);
