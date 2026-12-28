// Guaridas y posaderos: el sitio, la roca y los metadatos (`Roost`). Quién va, cuándo y por qué lo decide quien lleve al dragón.
import * as THREE from 'three';
import { DRAGONES } from './dragon.js';
import { semilla } from '../cliente/nucleo/texturas.js';
const sin = Math.sin, cos = Math.cos, H = Math.hypot, T = 2 * Math.PI;
/** Lo que se cuenta de cada una. El Montedragón está lleno de cuevas de dragón (libros); el reparto y el aspecto son del juego. */
export const GUARIDAS = {
  drogon: { titulo: 'La guarida de Drogon', dice: 'Piedra fundida, huesos negros y ni una brizna de paja. Dobla la entrada hacia fuera: así se ve venir a la gente.', suelo: 'negra', resto: 'huesos' },
  syrax: { titulo: 'La guarida de Syrax', dice: 'La única con olor a cordero reciente. Come mejor que medio Poniente y duerme como quien lo sabe.', suelo: 'ocre', resto: 'nido' },
  caraxes: { titulo: 'La guarida de Caraxes', dice: 'La roca está pulida en espiral, de tanto enroscarse. Los arañazos llegan más arriba de lo que apetece mirar.', suelo: 'rojiza', resto: 'surcos' },
};
/** Medidas a escala de cada cuerpo: boca, fondo, alto y plaza de giro. */
export const medidas = id => { const d = DRAGONES[id], k = d.tam * d.grosor; return { ancho: Math.max(5.6 * k, 6.6 * d.tam), fondo: Math.max(8.4 * k, 7.4 * d.tam), alto: 7 * d.tam, plaza: 6.2 * d.tam }; };

/** Busca sitio en tierra firme, lejos de tejados, con cielo delante para llegar volando. */
function busca(z, o, id, ya) {
  const m = medidas(id), [ix, iz] = z.d.inicio, agua = z.d.agua ?? -1e9, R = m.ancho + 3, L = m.fondo + m.plaza * 2; let mejor = null, nota = 1e9;
  for (let i = 0; i < 1500; i++) {
    const r = 30 + 165 * Math.sqrt(i / 1500), a = i * 2.399963, x = ix * .5 + sin(a) * r, k = iz * .5 + cos(a) * r; if (H(x, k) > 200) continue; const y = o.alt(x, k); if (y < agua + 2.5 || z.camino(x, k) < 14 || ya.some(q => H(q.centro.x - x, q.centro.z - k) < 52)) continue;
    let mal = false, des = 0; for (let j = 0; j < 12 && !mal; j++) for (const q of [R * .55, R + 1]) { const X = x + sin(j * .5236) * q, Z = k + cos(j * .5236) * q; if (o.dentro(X, Z, o.alt(X, Z))) mal = true; des = Math.max(des, Math.abs(o.alt(X, Z) - y)); } if (mal || des > 9) continue;
    for (let j = 0; j < 16; j++) { const ry = j * T / 16, s = sin(ry), c = cos(ry); let n = 0, d = 0; for (let l = 4; l <= L; l += 4) for (const w of [-1, 0, 1]) { const X = x + s * l + c * w * m.plaza * .75, Z = k + c * l - s * w * m.plaza * .75, h = o.alt(X, Z); if (h < agua + .8 || o.dentro(X, Z, h) || H(X, Z) > 212) { n = 1e9; break; } d = Math.max(d, Math.abs(h - y)); } const v = n + d * 6 + des * 1.5 + Math.abs(r - 95) * .06; if (d < 4.6 && v < nota) { nota = v; mejor = [x, k, ry]; } }
  }
  return mejor;
}
/** Levanta las guaridas de estos dragones y devuelve sus Roost. Se llama antes de fundir la cantería. */
export function levanta(z, o, ids) {
  const l = []; for (const id of ids) { const s = z.d.guaridas?.[id]?.slice(0, 3) ?? busca(z, o, id, l); if (s) l.push(una(z, o, id, ...s)); } return l;
}
function una(z, o, id, x, k, ry) {
  const m = medidas(id), g = GUARIDAS[id], r = semilla(id.length * 97 + 11), s = sin(ry), c = cos(ry), P = (a, b) => [x + a * c + b * s, k - a * s + b * c], roca = { nieve: 'granito', desierto: 'rojiza', prado: 'granitoOscuro' }[z.d.bioma] ?? (z.d.bioma === 'volcan' ? 'rocaNegra' : 'roca'), Y = o.alt(x, k), id0 = `${z.id}:guarida:${id}`;
  // bóveda: media cúpula de roca abierta por delante, con la piel de fuera y la de dentro
  const bordes = []; const cascara = (e, f) => { const p = [], u = [], ix = [], n = 56, v = 18, b0 = .62; for (let j = 0; j <= v; j++) for (let i = 0; i <= n; i++) { const t = j / v * Math.PI / 2, ab = b0 * Math.sqrt(Math.max(0, 1 - (sin(t) / (.84 - e * .16)) ** 3.4)), a = ab + (T - 2 * ab) * i / n, su = cos(t) ** .5, bo = 1 + e * .34 + su * (.13 * sin(a * 5 + t * 3) * cos(t * 4 + a) + .07 * sin(a * 11 + t * 9) + .035 * sin(a * 23 - t * 17) + f * .12 * sin(a * 3 + 1)), lo = cos(t) ** .72, X = sin(a) * m.ancho * bo * lo, Z = cos(a) * m.fondo * bo * lo - m.fondo * .1, w = P(X, Z); p.push(w[0], Math.min(o.alt(...w), Y) - 1.2 + (m.alto * (1 + e * .3) * bo + 1.2) * sin(t) ** .9, w[1]); u.push(a * 1.7, t * 1.6); if (i < n && j < v) { const q = j * (n + 1) + i, w = q + n + 1; f ? ix.push(q, q + 1, w, q + 1, w + 1, w) : ix.push(q, w, q + 1, q + 1, w, w + 1); } } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.setIndex(ix); G.computeVertexNormals(); bordes.push([p, n, v]); return G; };
  o.mete(roca, cascara(1, 1), 0, 0, 0); o.mete(roca, cascara(0, 0), 0, 0, 0);
  { const [[a, n, v], [b]] = bordes, G = new THREE.BufferGeometry(), p = [], u = [], ix = [], q = 5; for (const i of [0, n]) for (let j = 0; j <= v; j++) for (let k = 0; k <= q; k++) { const f = k / q, w = (j * (n + 1) + i) * 3, h = 1 + .35 * sin(j * 2.3 + k * 1.7 + i) * sin(f * Math.PI); for (const e of [0, 1, 2]) p.push(b[w + e] + (a[w + e] - b[w + e]) * f + (e === 1 ? sin(f * Math.PI) * .5 * h : 0)); u.push(f * .8, j * .35); } for (const z0 of [0, (v + 1) * (q + 1)]) for (let j = 0; j < v; j++) for (let k = 0; k < q; k++) { const w = z0 + j * (q + 1) + k, x = w + q + 1; z0 ? ix.push(w, x, w + 1, w + 1, x, x + 1) : ix.push(w, w + 1, x, w + 1, x + 1, x); } G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.setIndex(ix); G.computeVertexNormals(); const G2 = G.clone(); G2.setIndex(ix.map((_, i) => ix[i - i % 3 + 2 - i % 3])); G2.computeVertexNormals(); o.mete(roca, G, 0, 0, 0); o.mete(roca, G2, 0, 0, 0); }
  const piedra = (mat, a, b, t, sy = 1, h = 0) => { const G = new THREE.SphereGeometry(t, 20, 14), v = G.attributes.position, w = r() * 9; for (let i = 0; i < v.count; i++) { const f = 1 + .2 * sin(v.getX(i) * 2.6 / t + w) * cos(v.getZ(i) * 2.9 / t) + .1 * sin(v.getY(i) * 6 / t + w) + .05 * sin(v.getX(i) * 11 / t + v.getZ(i) * 9 / t); v.setXYZ(i, v.getX(i) * f, v.getY(i) * f, v.getZ(i) * f); } G.computeVertexNormals(); const [X, Z] = P(a, b); o.mete(mat, G, X, o.alt(X, Z) + h, Z, r() * 6, 0, 0, 1, sy, 1); };
  const w0 = .62, ba = sin(w0) * m.ancho * 1.12, bz = cos(w0) * m.fondo * 1.12 - m.fondo * .1; for (const l of [-1, 1]) { piedra(roca, l * ba * 1.08, bz, 2.6 + r(), 1.7, .4); piedra(roca, l * ba * 1.3, bz - 3, 3.4, 1.5); piedra(roca, l * ba * 1.25, bz + 4, 1.5); piedra(roca, l * m.plaza * 1.05, bz + m.plaza * 1.2, 1 + r(), 1.4); }
  for (let i = 0; i < 7; i++) { const u = i / 6 * Math.PI, q = m.alto * 1.16; piedra(roca, cos(u) * ba * 1.12, bz - 1.2 - sin(u) * m.fondo * .34, 1.5 + r() * .8, 1, sin(u) * q + .2); }
  // colisión: el contorno, por tramos; la boca queda libre
  const n = 18; for (let i = 0; i < n; i++) { const a = w0 + (T - 2 * w0) * (i + .5) / n, q = da => P(sin(a + da) * m.ancho * 1.14, cos(a + da) * m.fondo * 1.14 - m.fondo * .1), d = (T - 2 * w0) / n / 2, A = q(-d), B = q(d); o.choca((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, m.ancho * .14, H(B[0] - A[0], B[1] - A[1]) / 2 + .3, Math.atan2(B[0] - A[0], B[1] - A[1]), Y - 3, Y + m.alto * .8); Object.assign(o.col.at(-1), { id: `${id0}:pared:${i}`, tipo: 'roca' }); }
  // dentro y delante: lo que cada cual deja a su paso
  if (g.resto === 'huesos') { for (let i = 0; i < 26; i++) { const a = r() * T, q = .35 + r() * .55, [X, Z] = P(sin(a) * m.ancho * q, cos(a) * m.fondo * q * .8), y = o.alt(X, Z); r() < .6 ? o.mete('hueso', new THREE.CapsuleGeometry(.07 + r() * .05, .7 + r() * 1.1, 3, 7), X, y + .1, Z, r() * 6, 0, Math.PI / 2) : o.mete('hueso', new THREE.TorusGeometry(.6 + r() * .5, .06, 6, 12, 2.4), X, y, Z, r() * 6); } }
  else if (g.resto === 'nido') { for (let i = 0; i < 90; i++) { const a = r() * T, q = .5 + r() * .12, [X, Z] = P(sin(a) * m.ancho * q * 1.2, cos(a) * m.fondo * q - m.fondo * .15); o.mete(i % 4 ? 'paja' : 'tablas', new THREE.CylinderGeometry(.05, .08, 2.4 + r() * 1.6, 5), X, o.alt(X, Z) + .25 + r() * .5, Z, a + Math.PI / 2 + ry + (r() - .5) * .7, 0, Math.PI / 2 + (r() - .5) * .3); } for (const a of [-1, 0, 1]) { const [X, Z] = P(a * 1.1, -m.fondo * .82); o.mete(['oro', 'marmol', 'ocre'][a + 1], new THREE.SphereGeometry(.42, 16, 12).scale(1, 1.35, 1), X, o.alt(X, Z) + .45, Z, a, .2); } }
  else for (let j = 0; j < 3; j++) for (let i = 0; i < 22; i++) { const a = i * .27 + j * 2.1, q = .28 + i * .022, [X, Z] = P(sin(a) * m.ancho * q, cos(a) * m.fondo * q * .8 - m.fondo * .1); o.mete('rocaNegra', new THREE.BoxGeometry(.22, .1, 1.15), X, o.alt(X, Z) + .02, Z, a + ry + Math.PI / 2); }
  for (let i = 0; i < 16; i++) { const [X, Z] = P((r() - .5) * m.plaza * 1.8, bz + 2 + r() * m.plaza * 1.7), q = new THREE.CircleGeometry(.8 + r() * 1.6, 9).rotateX(-Math.PI / 2); o.mete('rocaNegra', q, X, o.alt(X, Z) + .05, Z, r() * 6); } // suelo quemado de tanto posarse
  const v = (a, b) => { const [X, Z] = P(a, b); return new THREE.Vector3(X, o.alt(X, Z), Z); }, L = bz + m.plaza * 1.25;
  return { homeRoostId: id0, dragon: id, centro: new THREE.Vector3(x, Y, k), rumbo: ry, plataforma: { p: v(0, L), r: m.plaza }, umbral: v(0, bz + 1), cama: v(0, -m.fondo * .12), medidas: m, territoryRadius: 120, ocupado: false, titulo: g.titulo, dice: g.dice, cartel: v(ba * 1.7, bz + 3.4) };
}
/** Fuera de Rocadragón no hay cueva: un claro fijo donde descansar. */
export function posadero(z, o, id) { const s = busca(z, o, id, []); if (!s) return null; const [x, k] = s, p = new THREE.Vector3(x, o.alt(x, k), k); return { homeRoostId: `${z.id}:posadero:${id}`, dragon: id, centro: p, rumbo: s[2], plataforma: { p, r: 6.2 * DRAGONES[id].tam }, umbral: p, cama: p, medidas: medidas(id), territoryRadius: 90, ocupado: false, abierta: true }; }
