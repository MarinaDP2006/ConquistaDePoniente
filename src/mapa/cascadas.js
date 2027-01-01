// Agua que cae de las sierras: torrentes que nacen en lo alto, siguen la ladera de verdad y acaban en una nube de agua pulverizada.
// Todo el lote es una malla y un material. Se busca a ratos el terreno que rodea a quien vuela y se cambia de golpe.
import * as THREE from 'three';
import { viento } from '../personajes/taller.js';
import { NODOS } from './geografia.js';
import { terrainHeightAtWorld as cota } from './mundo-terreno.js';
import { mapToWorld, worldToMap } from './mundo-vuelo.js';
const azar = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, PASO = 150, TRAMOS = 22;
// las Lágrimas de Alyssa caen junto al Nido de Águilas
const NIDO = (n => { const p = mapToWorld(n.x, n.y); return [p.x + 95, p.z - 150]; })(NODOS.find(n => n.id === 'nido'));
const baja = (x, z) => { const h = cota(x, z), e = 9; if (h == null) return null; const a = cota(x + e, z), b = cota(x - e, z), c = cota(x, z + e), d = cota(x, z - e); if (a == null || b == null || c == null || d == null) return null; return [(b - a) / (2 * e), (d - c) / (2 * e), h]; };
/** El camino del agua desde un punto alto, o nada si no cae lo bastante. */
export function torrente(x, z) {
  const l = []; let dx = 0, dz = 0; for (let i = 0; i < TRAMOS; i++) { const g = baja(x, z); if (!g) break; const m = Math.hypot(g[0], g[1]); if (m < .16 && i > 3 || m < .02) break; dx = dx * .55 + g[0] / m * .45; dz = dz * .55 + g[1] / m * .45; const k = Math.hypot(dx, dz) || 1; l.push([x, g[2], z, dx / k, dz / k, m]); x += dx / k * 11; z += dz / k * 11; }
  return l.length > 6 && l[0][1] - l.at(-1)[1] > 55 && Math.max(...l.map(p => p[5])) > .5 ? l : null;
}
/** Una tira de agua por los puntos `r`; `v` añade un vértice y `ancha(i)` da media anchura. */
export function tira(r, v, I, ancha) { let s = 0; r.forEach(([x, y, z, dx, dz, m], i) => { const an = ancha(i), f = Math.min(1, m), k = [-1, 0, 1].map(q => { const u = x - dz * q * an, w = z + dx * q * an; return v(u, Math.max(y - .8, cota(u, w) ?? y) + 1.1, w, q, s, f, 0); }); if (i) { const j = k[0] - 3; I.push(j, k[0], j + 1, j + 1, k[0], k[1], j + 1, k[1], j + 2, j + 2, k[1], k[2]); } s += 11 * Math.hypot(1, m); }); }
/** Agua pulverizada en el punto `p`, de `t` metros. */
export function niebla([x, y, z], t, v, I) { const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => v(x, y + t * .45, z, a, b, 0, t)); I.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
/** Monta la malla con lo que vayan añadiendo. */
export function lote() { const P = [], A = [], N = [], I = []; return { I, v: (x, y, z, ...a) => { P.push(x, y, z); N.push(0, 1, 0); A.push(...a); return P.length / 3 - 1; }, g() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('ag', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); return g; } }; }
export class Cascadas {
  constructor(escena, tope, radio) {
    this.tope = tope; this.radio = radio; this.c = new THREE.Vector2(1e9, 0); this.obra = null; this.l = [];
    const m = this.mat = new THREE.MeshStandardMaterial({ color: '#dbe8ea', roughness: .5, transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.onBeforeCompile = s => {
      s.uniforms.uT = viento; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 ag;varying vec4 vA;varying vec2 vS;').replace('#include <project_vertex>', 'vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);if(ag.w>0.)mvPosition.xy+=ag.xy*ag.w;gl_Position=projectionMatrix*mvPosition;vA=ag;vS=position.xz*.13;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vA;varying vec2 vS;uniform float uT;float hq(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float nq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hq(i),hq(i+vec2(1,0)),f.x),mix(hq(i+vec2(0,1)),hq(i+1.),f.x),f.y);}').replace('#include <color_fragment>', `#include <color_fragment>
        if(vA.w>0.){float d=length(vA.xy);diffuseColor.a=smoothstep(1.,.1,d+.55*(nq(vA.xy*2.3+vS+vec2(0.,-uT*.35))-.5))*.34;}else{float v=vA.y-uT*(5.+13.*vA.z),h=nq(vec2(vA.x*7.+vS.x*.2,v*.09))*.6+nq(vec2(vA.x*19.,v*.23))*.4,b=smoothstep(1.,.45,abs(vA.x)+.35*nq(vec2(vA.x*2.,v*.12)));
        diffuseColor.rgb*=mix(vec3(.16,.42,.46),vec3(1.),clamp(vA.z*1.1+h*.75-.2,0.,1.));diffuseColor.a=b*mix(.62,.96,h);}`); };
    const o = lote(); o.v(0, 0, 0, 0, 0, 0, 0); this.m = new THREE.Mesh(o.g(), m); this.m.name = 'cascadas'; this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 2; escena.add(this.m);
  }
  avanza(p, ms = .6) {
    if (!this.obra && Math.hypot(p.x - this.c.x, p.z - this.c.y) > 420) { const N = Math.ceil(this.radio / PASO); this.obra = { x: p.x, z: p.z, N, a: Math.round(p.x / PASO), b: Math.round(p.z / PASO), i: -1, l: [], seco: worldToMap(p).y > 1580 }; } const o = this.obra; if (!o) return;
    const L = o.N * 2 + 1, t0 = performance.now(); while (o.i < L * L) { const i = o.i++, a = o.a - o.N + i % L, b = o.b - o.N + (i / L | 0), [x, z] = i < 0 ? NIDO : [(a + azar(a, b)) * PASO, (b + azar(b, a + 3)) * PASO], d = Math.hypot(x - o.x, z - o.z); if (d < this.radio && !o.seco && (i < 0 || azar(a + 5, b * 3) < .5)) { const g = baja(x, z); if (g && g[2] > 60 && Math.hypot(g[0], g[1]) > .4) { const r = torrente(x, z); if (r && !o.l.some(q => Math.hypot(q[1][0][0] - r[0][0], q[1][0][2] - r[0][2]) < 240)) o.l.push([d, r]); } } if (performance.now() - t0 > ms) return; }
    // cada torrente se monta en su rato: todos a la vez serían un tirón
    if (!o.g) { o.l.sort((a, b) => a[0] - b[0]).splice(this.tope); o.g = lote(); o.k = 0; } const X = Math.round(o.x), Z = Math.round(o.z), { I } = o.g, v = (x, y, z, ...a) => o.g.v(x - X, y, z - Z, ...a);
    while (o.k < o.l.length) { const r = o.l[o.k++][1]; tira(r, v, I, i => 2.2 + 4.6 * i / r.length + azar(r[i][0], r[i][2]) * 1.4);
      // el agua se deshace en niebla donde más cae y al llegar abajo
      const q = r.reduce((a, b, i) => b[5] > r[a][5] ? i : a, 0); for (const i of [q, r.length - 1, r.length - 2]) niebla(r[i], 11 + azar(r[i][2], r[i][0]) * 9, v, I); if (performance.now() - t0 > ms) return; }
    const g = o.g.g(); this.m.geometry.dispose(); this.m.geometry = g; this.m.position.set(X, 0, Z); this.m.updateMatrixWorld(); this.m.visible = !!o.l.length; this.l = o.l.map(q => q[1]); this.c.set(o.x, o.z); this.obra = null;
  }
  quita() { this.m.removeFromParent(); this.m.geometry.dispose(); this.mat.dispose(); }
}
