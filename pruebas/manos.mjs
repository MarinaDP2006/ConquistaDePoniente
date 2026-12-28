// Censo de manos: todo personaje, soldado y vecino tiene dos manos y diez dedos a la vista, con guante o sin él.
// Uso: node pruebas/manos.mjs [parte/de] — por ejemplo 1/2 y 2/2 para repartirlo en dos.
import { createRequire } from 'module'; import { execSync } from 'child_process'; import { fileURLToPath } from 'url'; import { createServer } from 'vite';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright'), [yo, de] = (process.argv[2] ?? '1/1').split('/').map(Number), raiz = fileURLToPath(new URL('..', import.meta.url));
const sv = await createServer({ server: { port: 5190 + yo, host: '127.0.0.1', hmr: false }, cacheDir: `node_modules/.vite-manos-${yo}`, logLevel: 'error' }); await sv.listen();
const url = sv.resolvedUrls.local[0], nav = await chromium.launch(), p = await nav.newPage(), err = []; p.setDefaultTimeout(120000); p.on('pageerror', e => err.push(e.message));
await p.route('**/censo', r => r.fulfill({ contentType: 'text/html', body: `<!doctype html><script type="module">import { FICHAS } from '/@fs${raiz}src/personajes/fichas.js'; import '/@fs${raiz}src/personajes/tropas.js'; import { Persona } from '/@fs${raiz}src/personajes/persona.js'; window.F = FICHAS; window.P = Persona;</script>` }));
await p.goto(url + 'censo'); await p.waitForFunction(() => window.P);
const ids = (await p.evaluate(() => Object.keys(F))).filter((_, i) => i % de === yo - 1); let mal = 0;
for (const id of ids) {
  const falta = await p.evaluate(async id => {
    const q = new P(id); await q.montar({ calidad: 'baja' }); const D = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'], c = {}; for (const L of ['Left', 'Right']) for (const d of D) c[L + 'Hand' + d] = 0;
    q.raiz.traverse(o => { if (!o.isSkinnedMesh || !o.visible) return; const g = o.geometry, I = g.attributes.skinIndex, W = g.attributes.skinWeight, ix = g.index, r = g.drawRange, n = o.skeleton.bones.map(b => b.name.replace('mixamorig:', '')), de = new Map(), cual = v => { if (!de.has(v)) { let m = 0; for (let k = 1; k < 4; k++) if (W.getComponent(v, k) > W.getComponent(v, m)) m = k; de.set(v, n[I.getComponent(v, m)]); } return de.get(v); };
      for (let i = r.start; i < Math.min(ix.count, r.start + r.count); i += 3) { const h = cual(ix.getX(i)); if (/Hand(Thumb|Index|Middle|Ring|Pinky)[23]/.test(h)) c[h.slice(0, -1)]++; } });
    const vacias = q.raiz.getObjectByName('body') ? [] : ['cuerpo']; q.quita?.(); return [...vacias, ...Object.entries(c).filter(([, v]) => v < 12).map(([k]) => k)];
  }, id).catch(e => ['no monta: ' + e.message.slice(0, 200)]);
  if (falta.length) { mal++; console.log('  MAL  ', id, falta.join(' ')); }
}
await nav.close(); await sv.close(); if (err.length) { mal++; console.log(err.slice(0, 5).join('\n')); }
console.log(mal ? mal + ' MAL' : `  bien  ${ids.length} personajes con sus dos manos y sus diez dedos\nTodo en orden`); process.exit(mal ? 1 : 0);
