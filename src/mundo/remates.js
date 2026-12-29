// Lo que distingue un edificio de una caja con tejado: porches, buhardillas, aleros, contraventanas, garitas, contrafuertes y galerías de madera.
// Nada de esto cambia por dónde se anda: lo que baja al suelo lleva su propio bulto y se aparta de la puerta.
import * as THREE from 'three';
const { sin, cos, PI, hypot, atan2, max, min } = Math, F = { solido: false };
/** Azar propio de cada edificio, para no mover el de la zona. */
const dado = (x, z) => { let s = (Math.abs(x * 73.1 + z * 191.7) * 10 | 0) % 2147483646 + 1; return () => (s = s * 48271 % 2147483647) / 2147483647; };
export function rematesCasa(o, { mat, teja, x, z, ry, w, d, h, t, b, H, vigas, puerta, techo, tejas }) {
  const r = dado(x, z), c = cos(ry), s = sin(ry), P = (a, q) => [x + a * c + q * s, z - a * s + q * c], pieza = (m, W, A, D, a, y, q, op = {}) => { const [X, Z] = P(a, q); o.caja(m, W, A, D, X, y, Z, ry + (op.g ?? 0), { ...F, ...op }); }, suelo = b + 1.5, humilde = vigas || mat === 'encalado', an = atan2(H + .35, w / 2 + .5);
  if (techo === 'aguas') {
    pieza('tablas', .3, .2, d + 1.15, 0, t + H - .02, 0); // cumbrera
    for (const l of [-1, 1]) for (const f of [-1, 1]) { const L = hypot(w / 2 + .5, H + .35), g = new THREE.BoxGeometry(L, .3, .09); g.rotateZ(-l * an); g.translate(l * (w / 4 + .25), H / 2 - .16, f * (d / 2 + .5)); o.mete('tablas', g, x, t, z, ry); }
    const n = max(3, Math.round(d / 1.1)); for (const l of [-1, 1]) for (let i = 0; i <= n; i++) pieza('tablas', .62, .13, .12, l * (w / 2 + .26), t - .33, -d / 2 + d * i / n); // canes del alero
    if (w > 7.5) for (const l of [-1, 1]) for (let i = 0, m = d > 13 ? 2 : 1; i < m; i++) { if (r() < .25) continue; const q = m === 2 ? (i ? .24 : -.24) * d : (r() - .5) * d * .3, a = l * w * .27, y = t + H * (1 - Math.abs(a) / (w / 2)) - .35; // buhardillas
      pieza(humilde ? 'encalado' : mat, 1.5, 1.45, 1.35, a, y, q); const g = new THREE.CylinderGeometry(.01, .95, .75, 4, 1); g.rotateY(PI / 4); const [X, Z] = P(a + l * .1, q); o.mete(teja, g, X, y + 1.8, Z, ry, 0, 0, 1.35, 1, 1.25); { const [u, v] = P(a + l * .77, q); o.ventana(u, y + .78, v, ry + l * PI / 2, .7, .9); } }
    { const [X, Z] = P(0, d / 2 + .02); if (H > 3) { o.ventana(X, t + H * .38, Z, ry, .7, 1.1); } }
  }
  if (puerta) {
    const gr = w > 12 ? 1.5 : 1, A = suelo + 3.02 * gr, W = 1.7 * gr;
    if (humilde || w < 9) { for (const l of [-1, 1]) { pieza('tablas', .16, A - suelo, .16, l * (W - .1), suelo, d / 2 + 1.55); const [X, Z] = P(l * (W - .1), d / 2 + 1.55); o.chocaC?.(X, Z, .12, suelo, A); pieza('tablas', .13, .13, 1.6, l * (W - .1), A - .12, d / 2 + .8); const L = W * 1.17, g = new THREE.BoxGeometry(L, .13, 2.05); g.rotateZ(-l * .5); g.translate(l * W * .53, .46, 0); { const [X, Z] = P(0, d / 2 + .95); o.mete(teja, g, X, A, Z, ry); } } pieza('tablas', W * 2 + .1, .14, .14, 0, A - .12, d / 2 + 1.55); pieza('tablas', .12, .9, .12, 0, A, d / 2 + 1.55); }
    else { // portada de piedra: pilastras, arco de descarga y frontón
      for (const l of [-1, 1]) { pieza(mat, .6, A - suelo + .5, .75, l * (W + .1), suelo, d / 2 + .38); pieza(mat, .78, .3, .92, l * (W + .1), A + .4, d / 2 + .38); pieza(mat, .8, .45, .95, l * (W + .1), suelo, d / 2 + .38); }
      const f = new THREE.Shape([[-W - .7, 0], [W + .7, 0], [0, 1.7 * gr]].map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(f, { depth: .7, bevelEnabled: false }); g.translate(0, 0, -.35); const [X, Z] = P(0, d / 2 + .38); o.mete(mat, g, X, A + .7, Z, ry); for (const l of [-1, 1]) o.antorcha(...P(l * (W + .1), d / 2 + .92), suelo + 2.5);
    }
  }
  if (!humilde && h > 7) for (const l of [-1, 1]) for (let i = 1, n = Math.floor(d / 5); i < n; i++) { const q = -d / 2 + d * i / n; pieza(mat, .7, (t - b) * .72, .8, l * (w / 2 + .3), b, q); const [X, Z] = P(l * (w / 2 + .02), q); o.talud(mat, .6, 1.2, .8, X, b + (t - b) * .72, Z, ry + (l < 0 ? PI : 0)); } // contrafuertes
}
export function rematesTorre(o, { mat, teja, x, z, r, h, t, suelo, techo }) {
  const q = dado(x, z), R = r * .93; if (r < 2.6 || h < 10) return; const a0 = q() * 6.28;
  if (r > 3.2 && techo !== 'puas' && h > 13) { // garita colgada con su tejadillo
    const a = a0, k = R * 1.06, X = x + sin(a) * k, Z = z + cos(a) * k, m = r * .27, y = t - 5.2; o.cono(mat, m, 2.4, X, y, Z, 14); { const g = new THREE.CylinderGeometry(m, .06, 2.2, 14); o.mete(mat, g, X, y - 1.1, Z); } o.cilindro(mat, m, m, 5.6, X, y, Z, { ...F, n: 16 }); o.cilindro(mat, m * 1.14, m * 1.14, .35, X, y + 5.4, Z, { ...F, n: 16 }); o.cono(teja ?? 'pizarra', m * 1.3, m * 3, X, y + 5.7, Z, 16); for (const e of [-.6, 0, .6]) o.ventana(X + sin(a + e) * m, y + 3.1, Z + cos(a + e) * m, a + e, .2, 1.2);
  }
  if (q() < .55 && techo === 'almenas') { // cadalso: galería de madera para tirar cosas a quien llama sin avisar
    const n = 5, a1 = a0 + 2.4, k = R * 1.13 + .45; for (let i = 0; i < n; i++) { const a = a1 + i * 1.5 / R, X = x + sin(a) * k, Z = z + cos(a) * k; o.caja('tablas', 1.62, 1.9, .1, X + sin(a) * .5, t + .5, Z + cos(a) * .5, a, F); o.caja('tablas', 1.62, .12, 1.2, X, t + .45, Z, a, F); o.mete('tablas', new THREE.BoxGeometry(1.7, .1, 1.75), X, t + 2.75, Z, a, .32); for (const l of [-.7, .7]) o.mete('tablas', new THREE.BoxGeometry(.13, 1.7, .13), X + cos(a) * l - sin(a) * .1, t - .25, Z - sin(a) * l - cos(a) * .1, a, .62); }
  }
  { const n = r > 5 ? 6 : 4; for (let i = 0; i < n; i++) { const a = a0 + .8 + i / n * 6.283, k = r * 1.06 + .16 * r ** .5 + .28; const y = suelo - 2.5, A = 2.5 + min(4.4, h * .24); if (o.antorcha && (o.puertasDe?.(x, z, a))) continue; o.caja(mat, .85, A, .75, x + sin(a) * k, y, z + cos(a) * k, a, F); const e = new THREE.CylinderGeometry(.01, .6, 1.1, 4, 1); e.rotateY(PI / 4); o.mete(mat, e, x + sin(a) * k, y + A + .5, z + cos(a) * k, a); } } // estribos del pie
}
/** Contraventanas de tablas, abiertas de par en par, en las casas de la gente. */
export function contraventanas(o, x, y, z, ry, w, h) { const c = cos(ry), s = sin(ry); for (const l of [-1, 1]) { const g = new THREE.BoxGeometry(w * .52, h * .98, .05); o.mete('tablas', g, x + l * (w * 1.02) * c + s * .12, y, z - l * (w * 1.02) * s + c * .12, ry + l * .12); for (const k of [-.3, .3]) o.mete('hierro', new THREE.BoxGeometry(w * .46, .05, .07), x + l * (w * 1.02) * c + s * .13, y + k * h, z - l * (w * 1.02) * s + c * .13, ry + l * .12); } }
