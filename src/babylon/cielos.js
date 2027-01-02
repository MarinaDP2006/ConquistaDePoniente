// La luz que viene de todas partes: el cielo de la escena, horneado en un cubo y filtrado por rugosidad. De él salen el relleno y los reflejos.
import { RawCubeTexture } from '@babylonjs/core/Materials/Textures/rawCubeTexture.js';
import { HDRFiltering } from '@babylonjs/core/Materials/Textures/Filtering/hdrFiltering.js';
import '@babylonjs/core/Materials/Textures/baseTexture.polynomial.js';
import * as THREE from 'three';
const N = 32, CARAS = [(u, v) => [1, -v, -u], (u, v) => [-1, -v, u], (u, v) => [u, 1, v], (u, v) => [u, -1, -v], (u, v) => [u, -v, 1], (u, v) => [-u, -v, -1]], su = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export class Ambiente {
  constructor(s) { this.s = s; this.q = ''; }
  sigue(esc) {
    const U = esc.userData.cielo?.mat?.uniforms, gris = c => { const l = c.r * .3 + c.g * .59 + c.b * .11; return [c.r + (l * 1.04 - c.r) * .5, c.g + (l - c.g) * .5, c.b + (l * .95 - c.b) * .5]; }, Q = esc.userData.cuarto, n = Q ? { r: .9, g: .9, b: .9 } : { r: .5, g: .48, b: .45 }, c = U ? ['alto', 'medio', 'bajo'].map(k => gris(U[k].value)) : [n, n, n].map(gris), sol = U?.sol.value, d = U?.d.value, clave = [...c.flat(), sol?.r ?? 0, d?.y ?? 0].map(x => x.toFixed(2)).join(); if (clave === this.q) return; this.q = clave;
    const caras = CARAS.map(f => { const a = new Float32Array(N * N * 4); for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) { const [x, y, z] = f((i + .5) / N * 2 - 1, (j + .5) / N * 2 - 1), L = Math.hypot(x, y, z), h = Math.max(0, y / L), m = su(0, .22, h), t = su(.12, .75, h), g = y < 0 ? 1 - .72 * Math.min(1, -y / L * 2.2) : 1, s = d ? Math.max(0, (x * d.x + y * d.y + z * d.z) / L) : 0, k = Math.pow(s, 60) * .35 + Math.pow(s, 8) * .14 + Math.pow(s, 400) * 4; for (let e = 0; e < 3; e++) { const v = c[2][e] + (c[1][e] - c[2][e]) * m; a[o + e] = (v + (c[0][e] - v) * t) * g + (sol ? [sol.r, sol.g, sol.b][e] * k : 0); } a[o + 3] = 1; } return a; });
    const t = new RawCubeTexture(this.s, caras, N, 5, 1, true, false, 3), viejo = this.t; t.gammaSpace = false; try { const f = new HDRFiltering(this.s.getEngine(), { hdrScale: 1, samples: 256 }); const hornea = f._prefilterInternal.bind(f); f._prefilterInternal = x => x._texture ? hornea(x) : x; /* si ya se ha salido de aquí, no hay nada que hornear */ f.prefilter(t).catch(x => console.warn('ambiente', x)); } catch (x) { console.warn('ambiente', x); } this.t = this.s.environmentTexture = t; viejo?.dispose();
  }
}
void THREE;
