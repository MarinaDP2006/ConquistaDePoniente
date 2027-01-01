// Quien se elige pasa ya vestido al mundo: tiene que quedar igual que si se cosiera de nuevo.
import { preview } from 'vite'; import { chromium } from './playwright.mjs';
const srv = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), url = `http://127.0.0.1:${srv.httpServer.address().port}/?prueba`, nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let mal = 0;
const casos = process.argv.slice(2); for (const [casa, quien] of (casos.length ? casos : ['stark:jon', 'arryn:lysa']).map(x => x.split(':'))) {
  const R = {};
  for (const via of ['nuevo', 'cedido']) {
    const cx = await nav.newContext({ viewport: { width: 740, height: 420 }, locale: 'es-ES' }), p = await cx.newPage(); p.setDefaultTimeout(60000); p.on('console', m => m.type() === 'error' && console.log(casa, via, 'CONSOLA', m.text().slice(0, 300))); p.on('pageerror', e => { mal++; console.log(casa, via, 'ERROR', e.message); });
    await p.goto(url); await p.waitForSelector('.menu-lista button');
    if (via === 'cedido') { await p.locator('.menu-lista button', { hasText: 'Jugar' }).first().click(); await p.waitForSelector('.etiqueta', { state: 'attached' }); if (casa !== 'stark') { await p.locator('.casas button', { hasText: new RegExp(casa, 'i') }).first().click(); await p.waitForTimeout(500); await p.waitForFunction(() => !document.querySelector('.carga') && document.querySelector('.etiqueta')); } await p.locator('.etiqueta').first().dispatchEvent('click'); await p.waitForTimeout(3500); }
    R[via] = await p.evaluate(async ([c, q]) => {
      await poniente.entra(poniente.nueva(c, q)); while (poniente.ocupado || document.querySelector('.carga')) await new Promise(r => setTimeout(r, 100));
      const k = poniente.campo; return [k.j.persona ?? k.j.pe ?? k.yo, ...k.npcs].filter(Boolean).map(x => { let m = 0, v = 0, t = 0; x.raiz.traverse(o => { if (o.isMesh) { m++; if (o.visible) v++; if (o.name !== 'de-lejos') /* la figura de lejos se rehace con la tela como esté en ese momento: se cuenta como malla, no por sus vértices */ t += o.geometry.attributes.position.count; } }); return { id: x.id, claves: Object.keys(x).sort().join(), planos: Object.fromEntries(Object.entries(x).filter(([a, b]) => ['boolean', 'string'].includes(typeof b))), m, v, t, esc: x.raiz.scale.x.toFixed(3), hijos: x.raiz.children.length }; }); }, [casa, quien]);
    await cx.close();
  }
  for (const [i, a] of R.nuevo.entries()) { const b = R.cedido[i]; const d = []; if (!b) d.push('falta'); else { for (const k of ['id', 'm', 'v', 't', 'esc', 'hijos']) if (a[k] !== b[k]) d.push(`${k}: ${a[k]} → ${b[k]}`); const A = new Set(a.claves.split(',')), B = new Set(b.claves.split(',')); for (const k of A) if (!B.has(k)) d.push('sin ' + k); for (const k of B) if (!A.has(k)) d.push('de más ' + k); for (const k in a.planos) if (a.planos[k] !== b.planos[k]) d.push(`${k}=${a.planos[k]} → ${b.planos[k]}`); } if (d.length) mal++; console.log(d.length ? '  MAL ' : '  bien ', casa, a.id, d.join(' | ')); }
}
console.log(mal, 'mal'); await nav.close(); await srv.close(); process.exit(mal ? 1 : 0);
