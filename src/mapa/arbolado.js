// Árboles y hierba de cerca, para que volar bajo o ir a pie no sea cruzar una mesa vacía. El bosque de lejos lo siembra mundo-terreno.js con las mismas manchas (BOSQUES).
import * as THREE from 'three';
import { arboleda } from '../mundo/paisaje.js';
import { BOSQUES, NODOS } from './geografia.js';
import { terrainHeightAtWorld } from './mundo-terreno.js';
import { mapToWorld, worldToMap } from './mundo-vuelo.js';
import { tramos } from './suelo-cercano.js';
import { espeso } from './campina.js';
const azar = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, CLARO = NODOS.filter(n => n.zona).map(n => mapToWorld(n.x, n.y));
/** Cuánto bosque hay en un punto del mapa: 1 dentro de una mancha, algo de soto fuera, casi nada en Dorne y en el hielo. */
function espesura(x, z) { const m = worldToMap({ x, z }); let k = m.y > 1580 ? .015 : m.y < 130 ? .03 : Math.hypot(m.x - 776, m.y - 1262) < 34 ? .006 : .17; for (const [cx, cy, rx, ry] of BOSQUES) { const d = Math.hypot((m.x - cx) / rx, (m.y - cy) / ry); if (d < 1.1) k = Math.max(k, d < .85 ? 1 : 1 - (d - .85) * 3.6); } return k; }
const HOJA = { pino: ['#2f4a35', '#3a5538', '#28422f'], roble: ['#b5391c', '#d0701f', '#d99f2e', '#9c2c1a', '#c9581d', '#7d7a30'], palmera: ['#7c8f42', '#8c9a4c', '#7c8f42'] };
const tipoDe = y => y < 690 ? 'pino' : y > 1580 ? 'palmera' : 'roble';
export class Arbolado {
  constructor(escena, { n = 700, radio = 620 } = {}) { this.escena = escena; this.n = n; this.radio = radio; this.paso = 17; this.c = new THREE.Vector2(1e9, 0); this.l = {}; this.obra = null; this.malla('roble'); /* así su material ya está listo al despegar */ }
  malla(tipo) { return this.l[tipo] ??= arboleda(tipo, [[0, 0, 0, 1]]).children.map(o => { const m = new THREE.InstancedMesh(o.geometry, o.material, this.n); if (o.material.alphaTest) m.setColorAt(0, new THREE.Color()); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.escena.add(m); return m; }); }
  /** `ms`: lo que puede gastar este cuadro. Se siembra a ratos y se cambia de golpe, con los de los bordes ya pequeños. */
  avanza(p, ms = 1.5) {
    if (!this.obra && Math.hypot(p.x - this.c.x, p.z - this.c.y) > 110) { const N = Math.ceil(this.radio / this.paso), cx = Math.round(p.x / this.paso), cz = Math.round(p.z / this.paso), R = this.radio + 60, q = CLARO.filter(c => Math.hypot(c.x - p.x, c.z - p.z) < R + 260), v = tramos().filter(t => Math.min(t.ax, t.bx) < p.x + R && Math.max(t.ax, t.bx) > p.x - R && Math.min(t.az, t.bz) < p.z + R && Math.max(t.az, t.bz) > p.z - R); this.obra = { N, cx, cz, i: 0, q, v, k: espesura(p.x, p.z), tipo: tipoDe(worldToMap(p).y - (terrainHeightAtWorld(p.x, p.z) > 185 ? 900 : 0) /* por encima, solo pinos */), s: [] }; }
    const o = this.obra; if (!o) return; const L = o.N * 2 + 1, t0 = performance.now(); while (o.i < L * L) { const a = o.cx - o.N + o.i % L, b = o.cz - o.N + (o.i / L | 0); o.i++; if ((o.i & 31) === 0 && performance.now() - t0 > ms) return;
      const x = (a + azar(a, b) * .9) * this.paso, z = (b + azar(b, a + 7) * .9) * this.paso, d = Math.hypot(x - o.cx * this.paso, z - o.cz * this.paso); if (d > this.radio) continue; const soto = .5 + .5 * Math.sin(x * .011 + Math.sin(z * .008) * 2) * Math.cos(z * .013 + Math.sin(x * .006) * 2); const monte = o.k > .03 && espeso(x, z); if (azar(a * 3 + 1, b * 5 + 2) > (o.k > .6 || monte ? .75 : o.k * (soto > .72 ? 2.2 : .3)) || this.libre?.(x, z) === false) continue; if (o.q.some(c => Math.hypot(c.x - x, c.z - z) < 285) || o.v.some(t => { const dx = t.bx - t.ax, dz = t.bz - t.az, u = Math.max(0, Math.min(1, ((x - t.ax) * dx + (z - t.az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - t.ax - dx * u, z - t.az - dz * u) < t.r * 1.7; })) continue;
      const y = terrainHeightAtWorld(x, z); if (y == null || y < -1 || y > 420 || Math.abs((terrainHeightAtWorld(x + 6, z) ?? 99) - y) > 4.5) continue; o.s.push([x, y - .3, z, d, .8 + azar(a + 11, b) * .8]); }
    const cx = o.cx * this.paso, cz = o.cz * this.paso, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), E = new THREE.Vector3(), C = new THREE.Color(); o.s.sort((a, b) => a[3] - b[3]).splice(this.n); this.borde = o.s.length >= this.n ? o.s.at(-1)[3] * .92 : this.radio * .9; for (const t in this.l) if (t !== o.tipo) for (const m of this.l[t]) m.count = 0;
    const l = this.malla(o.tipo); o.s.forEach(([x, y, z, d, s], i) => { const f = azar(x, z), k = s * Math.min(1, (this.radio - d) / 90 + .15); M.compose(P.set(x - cx, y, z - cz), q.setFromEuler(e.set((f - .5) * .08, f * 40, 0)), E.set(k, k * (.9 + f * .25), k)); for (const m of l) { m.setMatrixAt(i, M); if (m.instanceColor) m.setColorAt(i, C.set(HOJA[o.tipo][f * HOJA[o.tipo].length | 0]).multiplyScalar(.85 + f * .4)); } });
    for (const m of l) { m.count = o.s.length; m.position.set(cx, 0, cz); m.updateMatrixWorld(); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } this.sitios = o.s; this.tipo = o.tipo; this.c.set(cx, cz); this.obra = null;
  }
  /** ¿Hay un tronco o una copa a menos de `r` metros? */
  toca(x, z, r) { return !!this.sitios?.some(s => Math.abs(s[0] - x) < r && Math.abs(s[2] - z) < r && Math.hypot(s[0] - x, s[2] - z) < r); }
  /** Cota de la copa más alta a menos de `r` metros, o muy abajo si no hay ninguna. */
  copa(x, z, r) { let m = -1e9; for (const s of this.sitios ?? []) if (Math.abs(s[0] - x) < r && Math.abs(s[2] - z) < r) m = Math.max(m, s[1] + (this.tipo === 'pino' ? 11 : this.tipo === 'palmera' ? 8 : 7) * s[4]); return m; }
  quita() { for (const t in this.l) for (const m of this.l[t]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.dispose(); } }
}
