// Las entrañas de Montedragón: la caverna donde viven los dragones, bajo la roca y no a la vista. Fuera solo hay una grieta y una repisa donde posarse.
// La montaña es de dos pisos: `suelo` (por dentro, lo que se pisa) y `monte` (por fuera, lo que se ve). `techado(x, z)` dice las dos cotas y el techo.
import * as THREE from 'three';
const { sin, cos, sqrt, max, min, abs, hypot: H } = Math, S = (x, a, b) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, L = (a, b, t) => a + (b - a) * t;
export const ENTRANAS = {
  repisa: [-64, -91, 26, 15], // x, z, cota y radio de la repisa
  boca: [-64, -119], tunel: [[-64, -109], [-62, -130], [-58, -154]], ancho: 10.5, sala: [-58, -178, 45, 33], fondo: 5,
  camas: { drogon: [-58, -193, 0], syrax: [-27, -178, -1.05], caraxes: [-89, -178, 1.05] }, // x, z, hacia dónde duerme
  sendero: [[0, 84, 16.4], [42, 80, 17], [76, 54, 17], [90, 16, 18], [92, -40, 18], [76, -84, 18.5], [32, -99, 21], [-18, -96, 24.6], [-50, -91, 26]],
};
const E = ENTRANAS;
/** 0 en el eje, 1 en la pared, más de 1 dentro de la roca. */
function hondo(x, z) {
  if (x < -120 || x > 5 || z > -104 || z < -220) return 9; let d = 1e9; for (let i = 0; i < 2; i++) { const [a, b] = E.tunel[i], [c, e] = E.tunel[i + 1], t = min(1, max(0, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); d = min(d, H(x - a - (c - a) * t, z - b - (e - b) * t)); }
  const w = 1 + .07 * sin(x * .37 + z * .21) + .05 * sin(z * .53 - x * .3), [sx, sz, A, F] = E.sala; return { t: d / E.ancho * w, s: H((x - sx) / A, (z - sz) / F) * w };
}
const f = (x, z) => { const h = hondo(x, z); return h === 9 ? 9 : min(h.t, h.s); }, piso = z => L(E.fondo, E.repisa[2], S(z, -168, -119));
const techo = (x, z) => { const q = hondo(x, z), h = q === 9 ? { t: 9, s: 9 } : q, n = .9 * sin(x * .6 + z * .23) * cos(z * .5) + .5 * sin(x * 1.3 - z * 1.1), p = piso(z); return max(p + 4.5 + 11.5 * sqrt(max(0, 1 - h.t * h.t)), h.s < 1.25 ? E.fondo + 6 + 19 * sqrt(max(0, 1 - h.s * h.s)) : 0) + n; };
/** Lo que se ve por fuera: la falda de siempre, con un espolón de roca donde se abre la grieta, la repisa y el sendero de los cuidadores. */
export function monte(y, x, z) {
  const [rx, rz, rc, rr] = E.repisa, d = max(0, abs(x - rx) - rr - 3, abs(z - rz + 4) - rr - 8); if (d < 26 && z > -122) y = L(y, rc, S(d, 26, 0)); if (z < -112 && z > -160) { const e = S(abs(x + 62 + 3 * sin(z * .3)), 40, 13) * S(z, -113.5, -118.5) * S(z, -160, -142); if (e) y = max(y, L(y, 48 + 3.5 * sin(x * .21 + 1) * cos(z * .17) + 1.4 * sin(x * .7) + S(z, -120, -140) * 7, e)); }
  let q = 1e9, h = 0; const P = E.sendero; for (let i = 0; i + 1 < P.length; i++) { const [a, b, c] = P[i], [e, g, k] = P[i + 1], t = min(1, max(0, ((x - a) * (e - a) + (z - b) * (g - b)) / ((e - a) ** 2 + (g - b) ** 2))), w = H(x - a - (e - a) * t, z - b - (g - b) * t); if (w < q) { q = w; h = L(c, k, t); } } return q < 10 ? L(y, h, S(q, 10, 3.2)) : y;
}
/** Lo que se pisa. */
export const cavado = (y, x, z) => f(x, z) < 1 ? piso(z) + .25 * sin(x * .5) * sin(z * .6) * S(f(x, z), 0, .5) : y;
/** ¿Hay montaña encima? Cota del monte, del techo y del suelo. */
export const techado = (d, x, z) => z < -115 && f(x, z) < 1.22 ? { monte: d.monte(x, z), techo: techo(x, z), suelo: piso(z) } : null;

/** Tapa la montaña por arriba y levanta la bóveda. Los solidos de la roca de encima van a la misma lista que las murallas. */
export function encierra(z, o) {
  const d = z.d, q = 1.5, X0 = -122, Z0 = -222, nx = 86, nz = 72, malla = (y, hay, cae) => { const p = [], u = [], c = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * q, k = Z0 + j * q; p.push(x, y(x, k), k); u.push(x * .14, k * .14); c.push(0); } const N = nx + 1; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * N + i, l = [a, a + 1, a + N, a + N + 1]; if (!l.some(v => hay(p[v * 3], p[v * 3 + 2])) || !l.every(v => p[v * 3 + 2] <= -118)) continue; cae ? ix.push(a, a + 1, a + N, a + 1, a + N + 1, a + N) : ix.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('cam', new THREE.Float32BufferAttribute(c, 1)); return g; };
  const fuera = new THREE.Mesh(malla((x, k) => d.monte(x, k) + (f(x, k) < 1.32 ? .3 : -.7), (x, k) => f(x, k) < 1.42, false), z.terr.mat); fuera.castShadow = fuera.receiveShadow = true; z.escena.add(fuera);
  const b = malla((x, k) => techo(x, k) - (f(x, k) > 1.15 ? 3 : 0), (x, k) => f(x, k) < 1.16, true); b.deleteAttribute('cam'); o.mete('rocaNegra', b, 0, 0, 0);
  // el labio de la grieta: del techo del túnel a la cara del monte
  { const p = [], u = [], ix = [], n = 26, m = 7; for (let i = 0; i <= n; i++) { const x = -64 + (i / n - .5) * E.ancho * 2.7, a = techo(x, -118) - (f(x, -118) > 1.1 ? 4 : 0), c = d.monte(x, -118) + .3; for (let j = 0; j <= m; j++) { const t = j / m; p.push(x + .5 * sin(j * 2 + i), L(a, c, t), -118 + sin(t * Math.PI) * (1.3 + .8 * sin(i * 1.7 + j)) + .3 * sin(i * 3.1)); u.push(x * .14, L(a, c, t) * .14); if (i < n && j < m) { const v = i * (m + 1) + j; ix.push(v, v + m + 1, v + 1, v + 1, v + m + 1, v + m + 2); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); o.mete('rocaNegra', g, 0, 0, 0); }
  // la roca de encima, como sólido
  let n = 0; for (let x = -118; x < 4; x += 8) for (let k = -216; k < -118; k += 8) { let a = 1e9, c = 0, hay = false; for (const i of [0, 2.7, 5.3, 8]) for (const j of [0, 2.7, 5.3, 8]) if (k + j <= -118 && f(x + i, k + j) < 1.1) { hay = true; a = min(a, techo(x + i, k + j)); c = max(c, d.monte(x + i, k + j)); } if (!hay) continue; const kz = min(8, -118 - k); o.choca(x + 4, k + kz / 2, 4, kz / 2, 0, max(a, piso(k) + 3.2), c); Object.assign(o.col.at(-1), { id: `${z.id}:techo:${n++}`, tipo: 'techo' }); }
  z.techado = (x, k) => techado(d, x, k);
}
/** Puntos de la pared, para quien necesite el contorno. */
export function contorno(n = 36) { const l = [], [sx, sz, A, F] = E.sala; for (let i = 0; i < n; i++) { const a = i / n * 6.28318; let r = .2; while (r < 1.4 && f(sx + sin(a) * A * r, sz + cos(a) * F * r) < .97) r += .02; l.push([sx + sin(a) * A * r, sz + cos(a) * F * r]); } return l; }
export const cotas = { piso, techo, hondo: f };
