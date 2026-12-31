// Los establos de cada fortaleza: tres plazas bajo techo, con pesebre, heno y abrevadero, en el llano más cercano a la entrada que esté libre.
import * as THREE from 'three';
import { CASAS } from '../cliente/datos/casas.js';
import { criado } from './corcel.js';
const { sin, cos, abs, hypot: H, max, PI } = Math, ANCHO = 2.7, HONDO = 4.4;
/** `estorba(x, z, r)`: sitios que ya son de otro. Devuelve { x, z, ry, y, puestos, centro } o null si no cabe. */
export function establo(o, d, camino = () => 0, estorba = () => false) {
  const [ix, iz] = d.inicio, R = 6.1, puestos = [[ix, iz, 6], ...(d.gente ?? []).map(([x, z]) => [x, z, 2.5])]; let mejor = null, nota = 1e9; const y0 = o.alt(ix, iz);
  for (let r = 13; r < 120; r += 2) { if (nota < r * .3) break; for (let i = 0; i < 36; i++) {
    const a = i / 36 * 2 * PI + r * .21, x = ix + sin(a) * r, z = iz + cos(a) * r, y = o.alt(x, z); if (H(x, z) > 205 || y < (d.agua ?? -1e9) + 1.2 || abs(y - y0) > 6 || camino(x, z) > .35 || puestos.some(([p, q, s]) => H(p - x, q - z) < s + R) || estorba(x, z, R)) continue;
    let m = 0; for (let j = 0; j < 12; j++) for (const k of [.5, 1]) m = max(m, abs(o.alt(x + sin(j * .524) * R * k, z + cos(j * .524) * R * k) - y)); if (m > .9) continue;
    if (o.col.some(c => c.y1 > y + .3 && c.y0 < y + 4.5 && H(c.x - x, c.z - z) < c.r + R + .4 && (c.rad || (() => { const u = x - c.x, v = z - c.z, p = abs(u * c.c - v * c.s) - c.hx, q = abs(u * c.s + v * c.c) - c.hz; return H(max(0, p), max(0, q)) < R; })()))) continue;
    const n = r * .3 + m * 5; if (n < nota) { nota = n; mejor = [x, z, y]; }
  } }
  if (!mejor) return null; const [x, z, y] = mejor, ry = Math.atan2(ix - x, iz - z), c = cos(ry), s = sin(ry), P = (a, b) => [x + a * c + b * s, z - a * s + b * c], W = ANCHO * 3; o.tipo_ = 'establo';
  const base = Math.min(...[-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => { const [p, q] = P(i * W / 2, j * HONDO / 2); return o.alt(p, q); }))) - .3, suelo = y + .06;
  const caja = (mat, w, h, f, a, yy, b, solido = true, r = 0) => { const [p, q] = P(a, b); o.caja(mat, w, h, f, p, suelo + yy, q, ry + r, { solido }); }, mete = (mat, g, a, yy, b, r = 0, rx = 0, rz = 0) => { const [p, q] = P(a, b); o.mete(mat, g, p, suelo + yy, q, ry + r, rx, rz); }, cil = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
  { const [p, q] = P(0, .2); o.caja('granitoOscuro', W + .5, suelo - base, HONDO + .8, p, base, q, ry); } // solera de losas, a ras del patio
  caja('tablas', W + .1, 2.3, .14, 0, 0, -HONDO / 2); for (let i = 0; i < 4; i++) { const a = (i - 1.5) * ANCHO; caja('tablas', .2, 3.4, .2, a, 0, -HONDO / 2 + .05); caja('tablas', .2, 2.75, .2, a, 0, HONDO / 2); for (const h of [.55, 1.05, 1.5]) caja('tablas', .09, .16, HONDO - .7, a, h, -.25, false); const [p, q] = P(a, -.25); o.choca(p, q, .09, HONDO / 2 - .35, ry, suelo, suelo + 1.7); caja('tablas', .12, .14, .9, a, 2.35, HONDO / 2 - .45, false, 0); }
  caja('tablas', W + .5, .2, .2, 0, 2.72, HONDO / 2, false); caja('tablas', W + .5, .2, .2, 0, 3.36, -HONDO / 2, false); mete(d.bioma === 'desierto' ? 'paja' : 'pizarra', new THREE.BoxGeometry(W + 1.1, .13, HONDO + 1.5), 0, 3.12, .05, 0, .148); for (let i = -4; i <= 4; i++) mete('tablas', new THREE.BoxGeometry(.1, .12, HONDO + 1.3), i * W / 8.4, 3, .05, 0, .148);
  const puestos2 = []; for (let i = 0; i < 3; i++) { const a = (i - 1) * ANCHO; caja('tablas', ANCHO - .3, .1, .5, a, .72, -HONDO / 2 + .36, false); caja('tablas', ANCHO - .3, .3, .07, a, .78, -HONDO / 2 + .62, false); mete('paja', new THREE.SphereGeometry(1, 14, 8).scale(1, .16, .24), a, .84, -HONDO / 2 + .34); mete('paja', new THREE.CircleGeometry(1.25, 20).rotateX(-PI / 2).scale(.95, 1, 1.5), a, .02, -.1); const [p, q] = P(a, .1); puestos2.push({ x: p, z: q, r: ry }); }
  // heno en balas, abrevadero de piedra con agua y el atadero
  for (const [a, h, b, r] of [[W / 2 + .95, 0, -1.1, .1], [W / 2 + 1.02, 0, -.2, -.12], [W / 2 + .95, .5, -.65, .3]]) mete('paja', new THREE.BoxGeometry(1.1, .5, .75), a, h + .25, b, r); { const [p, q] = P(W / 2 + .95, -.6); o.choca(p, q, .6, .95, ry, suelo, suelo + 1.05); }
  caja('granito', 2.3, .55, .8, -W / 2 - 1.45, 0, 1.2); mete('vidrio', new THREE.BoxGeometry(2, .03, .52), -W / 2 - 1.45, .54, 1.2); for (const a of [-1, 1]) mete('tablas', cil(.05, .06, 1.15), -W / 2 - 1.45 + a, .57, 2.5); mete('tablas', cil(.04, .04, 2.2), -W / 2 - 1.45, 1.05, 2.5, 0, 0, PI / 2); o.luces.push({ x: P(ANCHO / 2, HONDO / 2 + .12)[0], y: suelo + 2.2, z: P(ANCHO / 2, HONDO / 2 + .12)[1], luz: false }); o.tipo_ = undefined;
  const [px, pz] = P(0, HONDO / 2 + 1.6); return { x, z, y: suelo, ry, puestos: puestos2, puerta: new THREE.Vector3(px, o.alt(px, pz), pz), centro: [x, z, R] };
}
/** Los que viven en él. Devuelve { l, avanza(dt, p), saca(), mete(c), quita() }. */
export function pueblaEstablo(E, escena, casa, n = 3) {
  const col = CASAS[casa], l = E.puestos.slice(0, n).map((q, i) => { const c = criado(casa, col, i); c.raiz.rotation.order = 'YXZ'; c.raiz.position.set(q.x, E.y + .02, q.z); c.raiz.rotation.y = q.r; escena.add(c.raiz); c.anima(.02); c.asiento.riendas.tensa(null, null); c.calza(null); return { c, q, t: i * 7 }; });
  return { l, avanza(dt, p) { for (const h of l) { if (!h.c) continue; const L = H(p.x - h.q.x, p.z - h.q.z); h.c.raiz.visible = L < 120; if (L > 42) continue; h.t += dt; const c = h.c; c.miraA = THREE.MathUtils.damp(c.miraA, L < 10 ? THREE.MathUtils.clamp(Math.atan2(sin(Math.atan2(p.x - h.q.x, p.z - h.q.z) - h.q.r), cos(Math.atan2(p.x - h.q.x, p.z - h.q.z) - h.q.r)), -.8, .8) : .35 * sin(h.t * .13), 2, dt); c.anima(dt); } },
    /** El primero que haya, o el más cercano a `p`. */
    saca(p) { const v = l.filter(h => h.c).sort((a, b) => p ? H(a.q.x - p.x, a.q.z - p.z) - H(b.q.x - p.x, b.q.z - p.z) : 0)[0]; if (!v) return null; const c = v.c; v.c = null; return c; },
    mete(c) { const h = l.find(h => !h.c); if (!h) return false; h.c = c; c.v = c.va = 0; c.pace = c.salta = 0; c.cota = null; c.des = null; c.raiz.position.set(h.q.x, E.y + .02, h.q.z); c.raiz.rotation.set(0, h.q.r, 0); c.calza(null); c.raiz.visible = true; return true; },
    quita() { for (const h of l) h.c?.quita(); } };
}
