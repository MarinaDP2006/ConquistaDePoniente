// Saca los modelos del juego web a archivos que Unity sabe abrir.
// Uso: node herramientas/unity/exporta.mjs [nombres...]   (sin nombres, los tres dragones, todos los personajes y los lugares)
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from '../../pruebas/playwright.mjs';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), SALE = join(RAIZ, 'unity/Assets/Poniente/Modelos'), pide = process.argv.slice(2); process.chdir(RAIZ);
const HUESOS = [['peor', 'huesos', 'donde'], ['piel', 'piel', 'dondeP'], ['costura', 'costura', 'dondeC']], CLASES = [['Dragones', 'dragones.js', { peor: .02, costura: .08, piel: .02 }, HUESOS], ['Personajes', 'personas.js', { peor: .002, costura: .02, piel: .003 }, HUESOS], ['Lugares', 'lugares.js', { suelo: .02, sitio: .02, choque: .001, estatuas: .25 }, [['suelo', 'suelo', 'dondeS'], ['sitio', 'sitio', 'dondeSi'], ['choque', 'choques distintos', 'dondeCh', ''], ['estatuas', 'estatuas', 'dondeE']], 'vr']]; // metros: un dragón mide sesenta, una persona no llega a dos
const sirve = {}, servidor = async modo => { const s = sirve[modo] ??= await createServer({ mode: modo, server: { port: 0, host: '127.0.0.1', hmr: false }, cacheDir: join(RAIZ, `node_modules/.vite-unity${modo === 'vr' ? '-vr' : ''}`), logLevel: 'error' }); if (!s.httpServer.listening) await s.listen(); return s.resolvedUrls.local[0]; }; // los lugares salen de la versión de gafas, que ya va aligerada
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let mal = 0; const hechos = new Set();
try {
  const abre = async (archivo, u) => { const p = await b.newPage(); p.on('pageerror', e => { mal++; console.error('MAL', e.message); }); await p.route('**/vacia', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await p.goto(`${u}vacia`); return { p, mod: `/@fs${RAIZ}/herramientas/unity/${archivo}` }; };
  for (const [carpeta, archivo, tope, dice, modo = 'development'] of CLASES) {
    const u = await servidor(modo), una = await abre(archivo, u), ids = (await una.p.evaluate(async m => (await import(m)).IDS, una.mod)).filter(id => !pide.length || pide.includes(id)), donde = join(SALE, carpeta); if (ids.length) await mkdir(donde, { recursive: true });
    const trabaja = async ({ p, mod }) => {
      for (let id; id = ids.shift();) {
        hechos.add(id); let r; try { r = await p.evaluate(async ([m, id]) => (await import(m)).exporta(id), [mod, id]); } catch (e) { mal++; console.error(`MAL ${id}: ${e.message.slice(0, 600)}`); continue; }
        const glb = Buffer.from(r.glb, 'base64'); await writeFile(join(donde, `${id}.glb`), glb); await writeFile(join(donde, `${id}.json`), `${JSON.stringify(r.ficha, null, 2)}\n`); for (const [n, d] of Object.entries(r.texturas)) await writeFile(join(donde, `${id}_${n}.png`), Buffer.from(d, 'base64'));
        const v = r.revisa, ok = Object.keys(tope).every(k => v[k] < tope[k]); if (!ok) mal++;
        console.log(`${ok ? 'ok ' : 'MAL'} ${id}: ${(glb.length / 1048576).toFixed(1)} MB · ${r.ficha.mallas ? `${r.ficha.piezasEnLaWeb} piezas → ${r.ficha.mallas.length} · ` : ''}${r.ficha.vertices} vértices · ${r.ficha.triangulos} triángulos · ${r.ficha.movimientos.length ? `${r.ficha.movimientos.length} movimientos · ` : ''}${dice.map(([k, n, d, m = ' m']) => `${n} ${v[k]}${m} (${v[d]})`).join(' · ')}`);
      } await p.close();
    };
    await Promise.all([trabaja(una), ...(ids.length > 3 ? [trabaja(await abre(archivo, u)), trabaja(await abre(archivo, u))] : [])]); // tres a la vez: más no van más deprisa
  }
  for (const id of pide) if (!hechos.has(id)) { mal++; console.error(`MAL No conozco a «${id}»`); }
} finally { await b.close(); await Promise.all(Object.values(sirve).map(s => s.close())); }
if (mal) process.exit(1);
