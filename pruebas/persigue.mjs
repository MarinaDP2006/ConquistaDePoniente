// Nadie se queda empujando un muro: enemigos soltados al azar en cada plaza alcanzan a quien está quieto. Uso: node pruebas/persigue.mjs [zona…]   URL0 usa un servidor ya abierto
import { chromium } from './playwright.mjs'; import { preview } from 'vite';
const ZONAS = process.argv.slice(2).length ? process.argv.slice(2) : ['rocacasterly', 'colmillodorado', 'invernalia', 'altojardin', 'desembarco', 'pyke'], N = 24, PUERTO = +(process.env.PUERTO ?? 4236);
let url = process.env.URL0; if (!url) { await preview({ preview: { port: PUERTO, host: '127.0.0.1' }, logLevel: 'error' }); url = `http://127.0.0.1:${PUERTO}/`; }
const n = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await n.newPage({ viewport: { width: 480, height: 270 } }), err = []; let mal = 0; p.on('pageerror', e => err.push(e.message));
await p.addInitScript(() => localStorage.setItem('poniente.ajustes', JSON.stringify({ calidad: 'personal', escala: 25, sombras: 'no', aa: 'no', pos: false, vegetacion: 'baja', fps: '0.3', pausaOculta: false })));
await p.goto(url + '?prueba'); const listo = () => p.waitForFunction(() => window.poniente && !poniente.ocupado && !document.querySelector('.carga'), null, { timeout: 90000 }); await listo();
for (const z of ZONAS) {
  await p.evaluate(z => { const e = poniente.nueva('lannister', 'jaime'); for (const i of [1, 2, 3, 4]) e.hechos['fin-p' + i] = true; e.zona = z; poniente.entra(e); }, z); await p.waitForTimeout(300); await listo();
  const r = await p.evaluate(async N => { const c = poniente.campo, k = c.combate, j = c.j, R = c.rejilla; poniente.motor.congela = true; poniente.motor.vista = null; k.hiereme = () => {}; let s0 = 11; const az = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647, sitios = R.orden.filter(q => R.dist[q] * 1.6 < 70), l = [];
    for (let i = 0; i < N; i++) { const a = R.pos(sitios[az() * sitios.length | 0]); let b; for (let t = 0; t < 400; t++) { b = R.pos(sitios[az() * sitios.length | 0]); if (b.distanceTo(a) > 6 && b.distanceTo(a) < 22) break; } j.coloca(a.x, a.z, 0); R.hacia(a.x, a.z); const s = await k.recluta('bandido', 0, b.clone()); let t = 0; while (t < 40 && Math.hypot(s.q.x - j.p.x, s.q.z - j.p.z) > 3.2) { k.avanza(.05); t += .05; } l.push(t); k.enemigos = []; s.p.quita(); }
    return { l, no: l.filter(t => t >= 40).length, peor: Math.max(...l.filter(t => t < 40)) }; }, N);
  if (r.no) mal++; console.log(r.no ? '  MAL  ' : '  bien ', `${z}: ${N - r.no} de ${N} te alcanzan; el más lento, en ${r.peor.toFixed(1)} s`);
}
if (err.length) { mal++; console.log('  MAL   errores: ' + [...new Set(err)].join(' | ').slice(0, 300)); } await n.close(); console.log(mal ? mal + ' mal' : 'todo bien'); process.exit(mal ? 1 : 0);
