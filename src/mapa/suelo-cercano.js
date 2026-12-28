// Suelo fino bajo el dragón. Los sectores del mapa van en celdas de cientos de metros: sirven de lejos, pero al bajar hace falta ver la misma cota que se pisa.
// Las cotas van referidas al centro de cada manto (y la textura, a su resto de 10 km) para que a decenas de kilómetros del origen no falte precisión.
// Dos mantos concéntricos que siguen a quien vuela, levantados a ratos para no gastar un cuadro entero. La cota es siempre terrainHeightAtWorld: no inventa relieve.
import * as THREE from 'three';
import { terrainHeightAtWorld, terrainColor, landRegionAtMapPoint } from './mundo-terreno.js';
import { CAMINOS, RIOS } from './geografia.js';
import { mapToWorld, worldToMap } from './mundo-vuelo.js';
// El mismo trazado que dibujan los caminos y los ríos del mapa, en tramos cortos.
let TRAMOS; export const tramos = () => TRAMOS ??= [...CAMINOS.map(([, p]) => [p, 9, 0]), ...RIOS.map(([, p, w]) => [p, Math.max(12, w * 50), 1])].flatMap(([p, r, rio]) => { const c = new THREE.CatmullRomCurve3(p.map(([x, y]) => { const q = mapToWorld(x, y); return new THREE.Vector3(q.x, 0, q.z); })), n = Math.max(24, (p.length - 1) * 16), l = c.getSpacedPoints(n); return l.slice(1).map((b, i) => ({ ax: l[i].x, az: l[i].z, bx: b.x, bz: b.z, r, rio })); });
const TIERRA = new THREE.Color('#7a6c55'), AGUA = new THREE.Color('#2f5a66');
class Manto {
  constructor(lado, n, material, colorea) {
    this.lado = lado; this.n = n; this.paso = lado / n; this.colorea = colorea; const N = (n + 1) ** 2, ix = []; for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { const a = z * (n + 1) + x, b = a + 1, c = a + n + 1; ix.push(a, c, b, b, c, c + 1); }
    this.h = new Float32Array(N); this.agua = new Uint8Array(N); this.c = new Float32Array(N * 3); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setIndex(ix);
    this.m = new THREE.Mesh(g, material); this.m.name = 'Suelo_cercano_' + lado; this.m.receiveShadow = true; this.m.frustumCulled = false; this.m.visible = false; this.centro = new THREE.Vector2(1e9, 0); this.obra = null;
  }
  /** Avanza la labor `ms` milisegundos. Mientras tanto se sigue viendo el manto anterior. */
  sigue(x, z, ms) {
    const q = this.paso * Math.max(4, this.n >> 3), cx = Math.round(x / q) * q, cz = Math.round(z / q) * q; if (!this.obra && (cx !== this.centro.x || cz !== this.centro.y)) { this.obra = { cx, cz, i: 0 }; this.empieza?.(cx, cz, this.lado / 2); } const o = this.obra; if (!o) return;
    const t0 = performance.now(), L = this.n + 1, N = L * L, ox = o.cx - this.lado / 2, oz = o.cz - this.lado / 2; while (o.i < N) { const i = o.i++, X = ox + i % L * this.paso, Z = oz + (i / L | 0) * this.paso, h = terrainHeightAtWorld(X, Z); this.agua[i] = h == null ? 1 : 0; this.h[i] = h ?? -14; this.colorea(X, Z, this.h[i], h == null, this.c, i * 3); if ((i & 31) === 31 && performance.now() - t0 > ms) return; }
    const p = this.g.attributes.position, nr = this.g.attributes.normal; for (let i = 0; i < N; i++) { const a = i % L, b = i / L | 0, l = this.h[b * L + Math.max(0, a - 1)], r = this.h[b * L + Math.min(L - 1, a + 1)], u = this.h[Math.max(0, b - 1) * L + a], d = this.h[Math.min(L - 1, b + 1) * L + a], nx = (l - r) / (2 * this.paso), nz = (u - d) / (2 * this.paso), k = Math.hypot(nx, 1, nz), borde = a === 0 || b === 0 || a === L - 1 || b === L - 1; p.setXYZ(i, a * this.paso - this.lado / 2, this.h[i] - (borde ? this.paso * .6 : 0), b * this.paso - this.lado / 2); nr.setXYZ(i, nx / k, 1 / k, nz / k); }
    this.g.attributes.color.array.set(this.c); for (const k of ['position', 'normal', 'color']) this.g.attributes[k].needsUpdate = true; this.centro.set(o.cx, o.cz); const w = v => v - Math.round(v / 1e4) * 1e4; this.m.material.userData.origen.value.set(w(o.cx), 0, w(o.cz)); this.m.position.set(o.cx, 0, o.cz); this.m.updateMatrixWorld(); this.m.visible = true; this.obra = null; this.hueco.set(o.cx, o.cz, this.lado / 2 - this.paso * 1.2);
  }
}
export class SueloCercano {
  /** `lejano` es el material de los sectores: se le abre un hueco donde ya hay manto. */
  constructor(escena, lejano, { fino = 8, vias: malla } = {}) {
    this.u = [new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -1)]; const c = new THREE.Color(), muestra = vias => (X, Z, h, mar, a, i) => { this.tinta(c, X, Z, h, vias.l); a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; }; 
    const abre = (m, huecos) => { const antes = m.onBeforeCompile, clave = m.customProgramCacheKey?.() ?? ''; m.onBeforeCompile = (s, r) => { antes?.call(m, s, r); huecos.forEach((h, i) => { s.uniforms['hu' + i] = { value: h }; }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHu=(modelMatrix*vec4(position,1.)).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vHu;${huecos.map((_, i) => `uniform vec3 hu${i};`).join('')}`).replace('void main() {', `void main() {${huecos.map((_, i) => `if(max(abs(vHu.x-hu${i}.x),abs(vHu.y-hu${i}.y))<hu${i}.z)discard;`).join('')}`); }; m.customProgramCacheKey = () => clave + 'hueco' + huecos.length; m.needsUpdate = true; };
    const dobla = () => { const m = lejano.clone(), f = lejano.onBeforeCompile, k = lejano.customProgramCacheKey(), origen = { value: new THREE.Vector3() }; m.userData.origen = origen; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.uniforms.origen = origen; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 origen;').replace('vPa=position;', 'vPa=position+origen;'); }; m.customProgramCacheKey = () => k + 'cerca'; return m; }, cerca = dobla(), medio = dobla();
    abre(lejano, this.u); abre(medio, [this.u[0]]); for (const m of malla ?? []) abre(m, [this.u[0]]); this.mat = [cerca, medio]; const vias = [{ l: [] }, { l: [] }]; this.l = [new Manto(1024, Math.round(1024 / fino), cerca, muestra(vias[0])), new Manto(6144, 96, medio, muestra(vias[1]))]; this.l.forEach((q, i) => { q.empieza = (cx, cz, m) => { vias[i].l = tramos().filter(v => Math.min(v.ax, v.bx) - v.r * 2 < cx + m && Math.max(v.ax, v.bx) + v.r * 2 > cx - m && Math.min(v.az, v.bz) - v.r * 2 < cz + m && Math.max(v.az, v.bz) + v.r * 2 > cz - m); }; q.hueco = this.u[i]; escena.add(q.m); });
  }
  /** El color de la región, con el camino pisado y el agua del río encima. */
  tinta(c, x, z, h, vias) { const k = (x >> 6) * 73856 + (z >> 6); if (k !== this.kr) { this.kr = k; const m = worldToMap({ x, z }); this.my = m.y; this.reg = landRegionAtMapPoint(m.x, m.y) ?? 'tierras-sin-region'; } terrainColor(this.reg, h, this.my, c); for (const v of vias) { const dx = v.bx - v.ax, dz = v.bz - v.az, t = Math.max(0, Math.min(1, ((x - v.ax) * dx + (z - v.az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - v.ax - dx * t, z - v.az - dz * t); if (d < v.r * 1.6) c.lerp(v.rio ? AGUA : TIERRA, (v.rio ? .95 : .8) * (1 - THREE.MathUtils.smoothstep(d, v.r * .7, v.r * 1.6))); } }
  avanza(p, ms = 3) { this.l[0].sigue(p.x, p.z, ms); this.l[1].sigue(p.x, p.z, ms * .6); }
  quita() { for (const q of this.l) { q.m.removeFromParent(); q.g.dispose(); } for (const m of this.mat) m.dispose(); }
}
