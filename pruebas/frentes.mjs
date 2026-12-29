// La guerra que sigue sola: rutas reales, encuentros, batallas, asedios y consecuencias guardables.
import assert from 'node:assert/strict';
import { ruta, en, esMar } from '../src/mapa/rutas.js';
import { Frentes, dueno, enemigos } from '../src/mapa/frentes.js';
import { NODOS } from '../src/mapa/geografia.js';
import { worldToMap, mapToWorld } from '../src/mapa/mundo-vuelo.js';
import { prepara } from '../src/cliente/nucleo/campana.js';
import { ORDEN } from '../src/cliente/datos/casas.js';
let t0 = performance.now(); const pr = [['invernalia', 'puertoblanco', false], ['rocacasterly', 'aguasdulces', false], ['altojardin', 'bastion', false], ['pyke', 'lannisport', true], ['rocadragon', 'tarth', true], ['puertoblanco', 'puertogaviota', true], ['antigua', 'lanzadelsol', true]];
for (const [a, b, naval] of pr) { const r = ruta(a, b, naval); assert.ok(r, `sin ruta de ${a} a ${b}`); let mal = 0, n = 0; for (let u = 0; u < r.L; u += 150) { const p = en(r, u), m = worldToMap(p); n++; if (esMar(m.x, m.y) !== naval) mal++; } assert.ok(mal / n < .03, `${a} a ${b}: ${mal} de ${n} puntos por donde no es`); console.log(`  bien  ${a} a ${b}: ${(r.L / 1000).toFixed(1)} km ${naval ? 'de mar' : 'de tierra'}`); }
assert.equal(ruta('pyke', 'invernalia', false), null, 'no se cruza el mar a pie'); console.log('rutas en', Math.round(performance.now() - t0), 'ms');
for (const casa of ORDEN) {
  const e = prepara({ casa, persona: 'x', zona: 'x', hechos: {}, recursos: { oro: 100, comida: 100, materiales: 100, influencia: 100, tropas: 100 }, visitados: [], tiempo: 0, mundo: { sem: 7000 + ORDEN.indexOf(casa) * 977, n: 0, t: 0, prox: 25, unidades: [], duenos: {} } }); const riv = ORDEN.find(c => c !== casa); e.reino[riv].est = 'guerra'; const f = new Frentes(e), n = {}; f.alOir(t => { n[t] = (n[t] ?? 0) + 1; }); assert.ok(e.mundo.unidades.length >= 14, casa + ': pocas columnas y flotas'); const t = performance.now(); for (let i = 0; i < 3600 * 4; i++) f.tic(.25, null); const ms = performance.now() - t;
  for (const u of e.mundo.unidades) assert.ok([u.x, u.z, u.u, u.fuerza].every(Number.isFinite), casa + ': unidad con números rotos'); assert.ok(n.batalla > 2 && n.fin > 1 && n.asedio > 1, casa + ': una hora sin guerra ' + JSON.stringify(n)); assert.ok(e.mundo.unidades.length <= 26, 'demasiadas'); const g = JSON.parse(JSON.stringify(e)); new Frentes(g).tic(1); assert.ok(enemigos(e, casa, riv)); assert.ok(Object.values(e.recursos).every(v => v >= 0));
  console.log(`  bien  ${casa}: ${JSON.stringify(n)}; ${Object.entries(e.mundo.duenos).map(x => x.join(' de ')).join(', ') || 'nadie pierde villas'}; ${JSON.stringify(e.mundo).length} bytes, ${(ms / 14400).toFixed(3)} ms por paso`); assert.equal(dueno(e, 'invernalia'), 'stark', 'una sede no cae sola');
}
// Cerca de cualquier base siempre puede haber un encuentro a la vista, por tierra o por mar.
{ const e = prepara({ casa: 'stark', persona: 'x', zona: 'x', hechos: {}, recursos: { oro: 1, comida: 1, materiales: 1, influencia: 1, tropas: 1 }, visitados: [], tiempo: 0 }), f = new Frentes(e); let n = 0; for (const b of NODOS.filter(n => n.base)) { const p = mapToWorld(b.x, b.y), u = f.provoca(p, 9000, false) ?? f.provoca(p, 9000, true); if (u) { n++; const q = f.pos(u[0]); assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 9500); } else console.log('  sin rivales cerca de', b.id); } assert.ok(n >= 7, 'hay encuentros cerca de ' + n + ' bases'); console.log('  bien  encuentros cerca de', n, 'bases'); }
console.log('Todo en orden');
