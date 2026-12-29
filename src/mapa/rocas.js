// Peñas, canchales y farallones levantados por código. Cada costa y cada sierra lleva su piedra: negra en Rocadragón, ocre en Dorne, gris en las Islas del Hierro.
import * as THREE from 'three';
import { pena, matPena } from '../efectos/penas.js';
import { segun } from '../efectos/nivel.js';
import { NODOS } from './geografia.js';
import { terrainHeightAtWorld, landRegionAtMapPoint } from './mundo-terreno.js';
import { mapToWorld, worldToMap } from './mundo-vuelo.js';
import { tramos } from './suelo-cercano.js';
const azar = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, CLARO = NODOS.filter(n => n.zona).map(n => mapToWorld(n.x, n.y));
const PIEDRA = { rocadragon: '#3d3a3c', dorne: '#b0855a', occidente: '#94826a', hierro: '#5d6265', norte: '#7b7f82', valle: '#8b8d8f' };
export class Rocas {
  constructor(escena) {
    const n = this.n = segun({ baja: 90, media: 260, alta: 520 }), det = segun({ baja: 1, media: 2, alta: 3 }); this.radio = segun({ baja: 420, media: 640, alta: 900 }); this.paso = 31; this.c = new THREE.Vector2(1e9, 0); this.sitios = [];
    this.mat = matPena();
    this.l = [pena(3, det, false), pena(8, det, false), pena(5, det, true)].map(g => { const m = new THREE.InstancedMesh(g, this.mat, n); m.setColorAt(0, new THREE.Color()); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'rocas'; escena.add(m); return m; });
  }
  avanza(p, ms = 1.2) {
    if (!this.obra && Math.hypot(p.x - this.c.x, p.z - this.c.y) > 120) { const N = Math.ceil(this.radio / this.paso), R = this.radio + 60; this.obra = { N, cx: Math.round(p.x / this.paso), cz: Math.round(p.z / this.paso), i: 0, s: [], q: CLARO.filter(c => Math.hypot(c.x - p.x, c.z - p.z) < R + 300), v: tramos().filter(t => Math.min(t.ax, t.bx) < p.x + R && Math.max(t.ax, t.bx) > p.x - R && Math.min(t.az, t.bz) < p.z + R && Math.max(t.az, t.bz) > p.z - R) }; }
    const o = this.obra; if (!o) return; const L = o.N * 2 + 1, t0 = performance.now(), H = terrainHeightAtWorld; while (o.i < L * L) { const a = o.cx - o.N + o.i % L, b = o.cz - o.N + (o.i / L | 0); o.i++; if ((o.i & 15) === 0 && performance.now() - t0 > ms) return;
      const f = azar(a + 3, b + 9), x = (a + azar(a, b + 5) * .9) * this.paso, z = (b + azar(b, a + 2) * .9) * this.paso, d = Math.hypot(x - o.cx * this.paso, z - o.cz * this.paso); if (d > this.radio || o.q.some(c => Math.hypot(c.x - x, c.z - z) < 300)) continue; const y = H(x, z), g = azar(a * 7, b * 3);
      if (y == null) { if (f > .16) continue; const orilla = [[70, 0], [-70, 0], [0, 70], [0, -70]].some(([i, j]) => H(x + i, z + j) != null); if (!orilla) continue; const r = 4 + g * 7; o.s.push([2, x, -7, z, r, 9 + g * 22, d, f]); continue; }
      const pend = Math.max(Math.abs((H(x + 7, z) ?? y - 9) - y), Math.abs((H(x, z + 7) ?? y - 9) - y)) / 7; if (f > (pend > .45 ? .6 : pend > .22 ? .2 : .025) || o.v.some(t => { const dx = t.bx - t.ax, dz = t.bz - t.az, u = Math.max(0, Math.min(1, ((x - t.ax) * dx + (z - t.az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - t.ax - dx * u, z - t.az - dz * u) < t.r * 1.8 + 4; })) continue;
      const r = (pend > .3 ? 1.4 : .7) + g * g * (pend > .3 ? 5.5 : 2); o.s.push([f * 97 % 1 > .5 ? 1 : 0, x, y - r * .22, z, r, r * (.6 + g * .5), d, f]); }
    const cx = o.cx * this.paso, cz = o.cz * this.paso, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), E = new THREE.Vector3(), C = new THREE.Color(); o.s.sort((a, b) => a[6] - b[6]).splice(this.n); const n = [0, 0, 0], c = worldToMap({ x: cx, z: cz }), base = PIEDRA[landRegionAtMapPoint(c.x, c.y)];
    for (const [t, x, y, z, r, h, d, f] of o.s) { let co = base; if (!co) { const k = worldToMap({ x, z }); co = PIEDRA[landRegionAtMapPoint(k.x, k.y)] ?? '#86837d'; } const k = Math.min(1, (this.radio - d) / 80 + .1); M.compose(P.set(x - cx, y, z - cz), q.setFromEuler(e.set(t === 2 ? (f - .08) * .5 : f * 9, f * 61, t === 2 ? .04 : f * 5)), E.set(r * k, h * k, r * (.75 + f % .3) * k)); const m = this.l[t]; m.setMatrixAt(n[t], M); m.setColorAt(n[t]++, C.set(co).multiplyScalar(.85 + (f * 31 % 1) * .3)); }
    this.l.forEach((m, i) => { m.count = n[i]; m.position.set(cx, 0, cz); m.updateMatrixWorld(); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }); this.sitios = o.s; this.c.set(cx, cz); this.obra = null;
  }
  /** Peña a menos de `r` metros en planta y por debajo de su cima. */
  toca(x, y, z, r) { return this.sitios.some(s => Math.abs(s[1] - x) < r + s[4] && Math.abs(s[3] - z) < r + s[4] && y < s[2] + s[5] && Math.hypot(s[1] - x, s[3] - z) < r + s[4] * .8); }
  quita() { for (const m of this.l) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } this.mat.dispose(); }
}
