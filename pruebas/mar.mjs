// El mar vivo: se nada y se bucea, hay peces y no árboles, los barcos flotan, el Muro llega de costa a costa y el tiempo sopla de verdad.
import assert from 'node:assert/strict';
import { chromium } from './playwright.mjs';
import { preview } from 'vite';
import { brazada, FLOTA } from '../src/mundo/nado.js';
import { MURO, enMuro, adarve } from '../src/mapa/muro.js';
import { repartoBosques, aguaEnMundo, terrainHeightAtWorld, LANDMARK_SITES } from '../src/mapa/mundo-terreno.js';
import { LUGARES } from '../src/mundo/lugares.js';
import { Pintor } from '../src/babylon/pintor.js';
import { ajustes } from '../src/cliente/nucleo/ajustes.js';
import { tiempo } from '../src/efectos/jornada.js';

// --- cuentas ---
{ const n = {}, q = { hay: false, agua: 0, piso: -20, aguante: 100 }; let b; for (let i = 0; i < 60; i++) b = brazada(n, 1 / 30, q); assert.ok(Math.abs(b.y + FLOTA) < .05, 'quieto, flota');
  for (let i = 0; i < 120; i++) b = brazada(n, 1 / 30, { ...q, baja: true }); assert.ok(b.y < -4 && n.bajo && b.gasta < 0, 'bucea y gasta aire'); const hondo = b.y;
  for (let i = 0; i < 90; i++) b = brazada(n, 1 / 30, { ...q, baja: true, aguante: 0 }); assert.ok(b.y > hondo + 3, 'sin aire sale a flote aunque insista'); }
{ let m = 0; for (let x = MURO.x0; x <= MURO.x1; x += 44) { assert.ok(enMuro(x, MURO.z) && adarve(x) > 180, 'el Muro no tiene huecos en ' + x); m++; } assert.ok(m > 400); for (const x of [MURO.x0 - 60, MURO.x1 + 60]) assert.ok(aguaEnMundo(x, MURO.z) != null, 'y muere en el mar'); }
{ let n = 0; for (const tipos of repartoBosques().values()) for (const sitios of tipos.values()) for (const [x, , z] of sitios) { const a = aguaEnMundo(x, z); assert.ok(a == null || terrainHeightAtWorld(x, z) > a, `un árbol en el agua, en ${x},${z}`); n++; } assert.ok(n > 1000, 'y hay bosques: ' + n); }
{ let n = 0; for (const s of LANDMARK_SITES) if (LUGARES[s.id].agua === 0) { const h = aguaEnMundo(s.x, s.z); assert.ok(h == null || h < terrainHeightAtWorld(s.x, s.z), s.id + ' se construye en seco'); n++; } assert.ok(n > 10); }
{ // las copias que se añaden después también tienen que llegar a la tarjeta: sin esto faltaba medio Muro
  const subidas = []; const m = { thinInstanceCount: 0, thinInstanceSetBuffer(k, a) { this.cabe = a.length / 16; this.thinInstanceCount = this.cabe; subidas.push([k, this.cabe]); }, thinInstanceBufferUpdated(k) { subidas.push([k, this.thinInstanceCount]); } }, im = { version: 0, array: new Float32Array(16 * 40) }, r = { m, o: { count: 10, instanceMatrix: im, instanceColor: null, geometry: { attributes: {} } } }, I = Pintor.prototype.instancias;
  I.call({}, r); assert.equal(m.thinInstanceCount, 10); im.version++; r.o.count = 30; I.call({}, r); assert.deepEqual(subidas.at(-1), ['matrix', 30]); im.version++; r.o.count = 5; I.call({}, r); r.o.count = 30; I.call({}, r); assert.deepEqual(subidas.at(-1), ['matrix', 30], 'al volver a crecer se suben enteras'); const k = subidas.length; I.call({}, r); assert.equal(subidas.length, k, 'y si nada cambia no se sube nada'); }
{ const d = ajustes.dia; ajustes.dia = 'ciclo'; const l = []; for (let t = 11; t < 120; t += .5) l.push(tiempo(t, { bioma: 'valle' })); assert.ok(Math.max(...l) > .9 && l.filter(v => v < .05).length > l.length / 3, 'hay tormentas y hay días de sol'); ajustes.dia = d; }
console.log('cuentas del mar: bien');

// --- en el juego ---
const sv = await preview({ configFile: new URL('../vite.config.js', import.meta.url).pathname, build: { outDir: new URL('../dist', import.meta.url).pathname }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await nav.newPage({ viewport: { width: 480, height: 270 } }), fallos = []; p.setDefaultTimeout(240000); p.on('pageerror', e => fallos.push(e.message)); p.on('console', m => m.type() === 'error' && fallos.push(m.text()));
await p.addInitScript(() => localStorage.setItem('poniente.ajustes', JSON.stringify({ calidad: 'personal', sombras: 'no', vegetacion: 'baja', aa: 'no', reflejos: 'no', pos: false, escala: 60, distancia: 80, pausaOculta: false, fluido: false, dia: 'fijo' }))); await p.goto(`http://127.0.0.1:${sv.httpServer.address().port}/?prueba`); await p.waitForFunction(() => window.poniente && !poniente.ocupado);
const corre = s => p.evaluate(s => { const m = poniente.motor; m.congela = true; for (let t = 0; t < s; t += 1 / 15) m.vista.avanza(1 / 15, m.cam); }, s), ve = f => p.evaluate(f);
await p.evaluate(() => { const e = poniente.nueva('greyjoy', 'yara'); e.hechos['fin-p1'] = true; e.zona = 'pyke'; poniente.entra(e); }); await p.waitForFunction(() => poniente.campo?.z.id === 'pyke' && !poniente.ocupado && !document.querySelector('.carga')); await p.evaluate(() => void poniente.sale()); await p.waitForFunction(() => poniente.vuelo && !poniente.ocupado);
await p.evaluate(() => { const v = poniente.vuelo, P = v.yo.raiz.position, x0 = P.x, z0 = P.z; poniente.motor.congela = true; for (let r = 60; r < 3000; r += 20) for (let a = 0; a < 6.28; a += .3) { const x = x0 + Math.sin(a) * r, z = z0 + Math.cos(a) * r; if (v.cota(x, z) < -12) return void P.set(x, -5, z); } throw new Error('no hay mar junto a Pyke'); });
await corre(1.5); let q = await ve(() => { const v = poniente.vuelo, m = v.peces.m; return { nada: v.pie.nada, y: v.yo.raiz.position.y, peces: m.count, e: v.estado.aguante }; }); assert.ok(q.nada, 'en lo hondo, nada'); assert.ok(q.y > -6.5 && q.y < -4, 'con la cabeza fuera: ' + q.y); assert.ok(q.peces > 0, 'hay peces'); const arriba = q.y;
await p.keyboard.down('KeyC'); await corre(3); q = await ve(() => { const v = poniente.vuelo; return { y: v.yo.raiz.position.y, e: v.estado.aguante, llueve: !!v.jornada.part?.visible, leyenda: [...document.querySelectorAll('.hud span')].some(n => n.textContent === 'bucear') }; }); await p.keyboard.up('KeyC'); assert.ok(q.y < arriba - 2, 'con agacharse, bucea'); assert.ok(q.e < 100, 'gasta aire');
await p.keyboard.down('Space'); await corre(4); await p.keyboard.up('Space'); q = await ve(() => poniente.vuelo.yo.raiz.position.y); assert.ok(Math.abs(q - arriba) < .9, 'con saltar, vuelve arriba: ' + q);
// a lomos de algo rápido la tela no se estira: la inclinación se sumaba cuadro a cuadro por encima de 30 m/s
q = await ve(() => { const y = poniente.vuelo.yo, T = y.av.tiron, a = y.raiz.position.clone(); y.monta = true; y.pegado = 1; for (let i = 0; i < 240; i++) { y.raiz.position.x += 1.5; y.anima(1 / 60); } y.raiz.position.copy(a); y.monta = false; y.pegado = 0; return T && T.value.toArray(); }); assert.ok(q && q.every(v => Math.abs(v) < .8), 'la falda del jinete se queda en su sitio: ' + q);
assert.deepEqual(fallos, []); await nav.close(); console.log('mar: todo bien'); process.exit(0);
