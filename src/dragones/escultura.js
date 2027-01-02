// Escultura: carne y hueso como una sola superficie. Cada músculo es un volumen, se funden entre sí y de ahí sale la malla, sin costuras.
import * as THREE from 'three';
import { ruidoPeriodico } from '../cliente/nucleo/texturas.js';
const { smoothstep: S, lerp: L, clamp: C } = THREE.MathUtils, H = Math.hypot, rN = ruidoPeriodico(5);
/** Unión y corte suaves. */
export const une = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, quita = (a, b, k) => -une(-a, b, k);
const elip = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = H(a, b, d); return (k - 1) * Math.min(r[0], r[1], r[2]) * (k > 1 ? 1 : 1); };
let hU = 0; // último avance a lo largo de un hueso, 0..1
const cana = (x, y, z, a, b, r0, r1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = hU = C((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return H(px - bx * h, py - by * h, pz - bz * h) - L(r0, r1, h); };

/** Malla de la superficie campo = 0 en una rejilla de pasos desiguales («surface nets»). Solo mira los bloques por donde pasa. */
function* malla(campo, X, Y, Z) {
  const nx = X.length, ny = Y.length, nz = Z.length, F = new Float32Array(nx * ny * nz).fill(NaN), I = new Int32Array(nx * ny * nz).fill(-1), B = 5, at = (i, j, k) => { const q = (k * ny + j) * nx + i; let v = F[q]; if (v !== v) v = F[q] = campo(X[i], Y[j], Z[k]); return v; }, p = [], ix = [], act = [];
  for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) { const i1 = Math.min(i + B, nx - 1), j1 = Math.min(j + B, ny - 1), k1 = Math.min(k + B, nz - 1), R = H(X[i1] - X[i], Y[j1] - Y[j], Z[k1] - Z[k]) / 2; if (Math.abs(campo((X[i] + X[i1]) / 2, (Y[j] + Y[j1]) / 2, (Z[k] + Z[k1]) / 2)) < R * 1.35 + .05) act.push([i, j, k, i1, j1, k1]); } yield;
  const v = new Float32Array(8); let n9 = 0;
  for (const [i0, j0, k0, i1, j1, k1] of act) { if (++n9 % 24 === 0) yield; for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) { v[c] = at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2)); if (v[c] < 0) m |= 1 << c; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (let a = 0; a < 8; a++) for (let e = 1; e < 8; e <<= 1) { const b = a | e; if (b === a || (m >> a & 1) === (m >> b & 1)) continue; const t = v[a] / (v[a] - v[b]); x += (a & 1) + (e === 1 ? t : 0); y += (a >> 1 & 1) + (e === 2 ? t : 0); z += (a >> 2) + (e === 4 ? t : 0); n++; }
    I[(k * ny + j) * nx + i] = p.length / 3; p.push(L(X[i], X[i + 1], x / n), L(Y[j], Y[j + 1], y / n), L(Z[k], Z[k + 1], z / n));
  } }
  const id = (i, j, k) => I[(k * ny + j) * nx + i], cara = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (s) ix.push(a, b, c, a, c, d); else ix.push(a, c, b, a, d, c); };
  for (const [i0, j0, k0, i1, j1, k1] of act) for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { if (id(i, j, k) < 0) continue; const f = at(i, j, k) < 0;
    if (j && k && f !== at(i + 1, j, k) < 0) cara(id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k), f); if (i && k && f !== at(i, j + 1, k) < 0) cara(id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1), f); if (i && j && f !== at(i, j, k + 1) < 0) cara(id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k), f); }
  return { p, ix };
}
/** Eje con paso `f` cerca del centro que se abre hasta `g` hacia los extremos. */
const eje = (a, b, f, g, fin) => { const l = [0]; let x = 0; while (x < b) { x += L(f, g, S(x, fin, fin * 2.4)); l.push(x); } x = 0; while (x > a) { x -= L(f, g, S(-x, fin, fin * 2.4)); l.unshift(x); } return l; };

/**
 * Cuerpo entero y mandíbula de un dragón en postura de reposo.
 * o: { d, radio(z), alto(z), z0, z1, H (inicio de la cabeza), detalle }
 */
function* esculpe({ d, radio, alto, z0, z1, H: Hc, detalle }) {
  const g = d.grosor, to = d.torso, W = d.envergadura, pt = d.pata, sg = Math.sqrt(g), nT = 1500, Tr = new Float32Array(nT + 1), Ta = new Float32Array(nT + 1); for (let i = 0; i <= nT; i++) { const z = L(z0, z1, i / nT); Tr[i] = radio(z); Ta[i] = alto(z); }
  const tab = (T, z) => { const q = (z - z0) / (z1 - z0) * nT, i = Math.min(nT - 1, q | 0); return T[i] + (T[i + 1] - T[i]) * (q - i); }, [hx, hyy, hz] = d.cabeza, hy = .1;
  // --- puntos de anclaje, los mismos que los huesos
  const hom = [.62 * g, .5, 1.25], med = [L(.62, d.brazo[0], .5) * W, .68, L(1.25, d.brazo[1], .5) + .08], cod = [d.brazo[0] * W, .62, d.brazo[1]], cad = [.5 * g, -.25, -1.35 * to], rod = [.72 * g, -.25 - .9 * pt, -1.35 * to + .5], pie = [.74 * g, -.25 - 1.7 * pt, -1.35 * to - .15], gem = [L(rod[0], pie[0], .34), L(rod[1], pie[1], .34), L(rod[2], pie[2], .34) - .1], m = d.musculo ?? 1, rm = d.perfil[1] / .66;
  const tronco = (x, y, z) => { const q = C(z, z0, z1), r = tab(Tr, q), rx = r * .92, pe = y < 0 ? 1 + .13 * S(q, -1.2, .6) * (1 - S(q, 1.6, 2.6)) : 1, ry = r * tab(Ta, q) * pe, yy = y + .02, k = H(x / rx, yy / ry), sn = k ? x / rx / k : 0, cs = k ? yy / ry / k : 0, cu = S(q, 2, 3.2) * (1 - S(q, Hc - .7, Hc)), ver = 1 + Math.cos(q * 15);
    const f = 1 + cu * .034 * Math.cos(cs * 7.6 - 1.2) + .035 * ver * Math.max(0, cs) ** 6 + .022 * Math.sin(q * 7.5 + cs * 2.4) * S(sn, .45, .85) * S(q, -1.3, -.5) * (1 - S(q, .7, 1.5)) + S(-cs, .62, .8) * .032 * (1 - ((q * 2.9 % 1 + 1) % 1)); return (k / f - 1) * Math.min(rx, ry) + Math.abs(z - q); };
  const fb = d.fuerte ?? 1, brazo = (x, y, z) => { let a = cana(x, y, z, hom, med, .56 * sg * m * fb, .4 * sg * m * fb), h = hU * .5; const b = cana(x, y, z, med, cod, .4 * sg * m * fb, .235 * sg * fb); if (b < a) h = .5 + hU * .5; a = une(a, b, .1); a = une(a, elip(x, y, z, [L(hom[0], med[0], .75), .52, L(hom[2], med[2], .75) - .12], [.66, .33 * m * fb, .3 * m * fb]), .16); hU = h; return a; };
  const pata = (x, y, z) => { const a = cana(x, y, z, cad, rod, .56 * rm * m, .25 * sg), h1 = hU, b = une(cana(x, y, z, rod, gem, .25 * sg, .235 * sg * m), cana(x, y, z, gem, pie, .225 * sg * m, .12 * sg), .1); const h2 = C((rod[1] - y) / (rod[1] - pie[1]), 0, 1); let r = une(a, elip(x, y, z, [L(cad[0], rod[0], .45) + .05, L(cad[1], rod[1], .5), L(cad[2], rod[2], .5) + .1], [.27 * m, .52 * pt, .36 * m]), .16); hU = b < a ? 1 + h2 : h1; return une(r, b, .1); };
  // --- cráneo y quijada, en medidas de cabeza (x lado, y alto, z hacia el hocico)
  // `romo`: cabeza de salamandra, ancha y redonda, sin aristas: hocico corto, ojos enormes y ni una cresta
  const mo = d.romo ?? 0, li = 1 - mo, TW = mo ? [[-.34, .17], [-.2, .31], [0, .36], [.15, .37], [.3, .36], [.45, .325], [.6, .3], [.8, .275], [1, .245], [1.15, .19], [1.22, .15]] : [[-.34, .16], [-.2, .3], [0, .345], [.15, .35], [.3, .32], [.45, .255], [.6, .215], [.8, .185], [1, .172], [1.15, .16], [1.22, .145]], TT = mo ? [[-.34, .2], [-.1, .32], [.12, .35], [.3, .335], [.45, .295], [.6, .262], [.8, .225], [1, .185], [1.12, .14], [1.22, .08]] : [[-.34, .2], [-.1, .33], [.12, .355], [.3, .32], [.45, .245], [.6, .2], [.8, .165], [1, .155], [1.12, .16], [1.22, .125]], lee = (T, z) => { let i = 0; while (i < T.length - 2 && z > T[i + 1][0]) i++; const [a, A] = T[i], [b, B] = T[i + 1]; return L(A, B, S(z, a, b)); };
  const ok = d.ojazo ?? 1, ol = d.ollar ?? 1, OL = d.romo ? [.12, .06, 1.17] : [.168, .085, 1.12], ojo = mo ? [.318, .135, .4] : [.272, .13, .285], alarga = Math.min(hx, hyy, hz);
  const craneo = (X, Y, Zz) => { const x = X / hx, y = (Y - hy) / hyy, z = (Zz - Hc) / hz, q = C(z, -.3, 1.21), w = lee(TW, q), t = lee(TT, q), lab = -.075 - .035 * li * S(q, .95, 1.3) + .03 * Math.sin(q * 7) * S(q, .3, .6), ym = (t + lab) / 2, ry = (t - lab) / 2, pw = 2.35, k = (Math.abs(x / w) ** pw + Math.abs((y - ym) / ry) ** pw) ** (1 / pw); const mr = Math.min(w, ry); let r = (H(k, (z - q) / mr) - 1) * mr;
    if (r > .55) return r * alarga;
    r = une(r, elip(x, y, z, [.31, -.04, -.08], [.12, .2, .22]), .1); // carrillo
    if (li) r = une(r, cana(x, y, z, [.335, .03, .02], [.21, -.005, .62], .055, .035), .07); // pómulo
    if (li) r = une(r, cana(x, y, z, [.03, .14, 1.02], [.07, .25, .5], .03, .05), .09); if (li) { r = une(r, cana(x, y, z, [.335, .215, .16], [.165, .235, .54], .078, .05), .04); r = une(r, cana(x, y, z, [.3, .215, .12], [.33, .2, -.12], .075, .05), .08); } else r = une(r, cana(x, y, z, [.27, .285, .2], [.2, .27, .56], .045, .03), .09); // arista nasal y ceja
    r = quita(r, elip(x, y, z, [.38 + mo * .03, ojo[1], ojo[2] + .015], [.135 * ok ** .5, .07 * ok ** .8, .15 * ok ** .5]), .05); // cuenca
    { const ex = x - ojo[0], ey = y - ojo[1], ez = z - ojo[2], bo = H(ex, ey, ez) - .062 * ok, ra = (mo ? .047 : d.mirada ?? .022) * ok - Math.abs(ey + .006 + ez * (mo ? .3 : .12)) - Math.max(0, Math.abs(ez) - .03) * .5; r = une(r, Math.max(bo, x > .2 ? ra : -1), .022); } // párpados
    if (li) r = une(r, elip(x, y, z, [.098, .115, 1.12], [.078, .075, .13]), .05); r = quita(r, elip(x, y, z, OL, [.05 * ol, .036 * ol, .062 * ol]), .02); // ollar
    r = une(r, cana(x, y, z, [w * .86, lab + .025, q], [w * .86, lab + .025, q + .001], .034, .034), .045); // labio
    r = quita(r, elip(x, y, z, [0, lab - .015, .62], [.155, .075, .66]), .035); // paladar
    if (li && z > .2) r += .009 * Math.sin(z * 30 + x * 9) * S(y, .05, .16) * (1 - S(z, .9, 1.1)); r += .02 * li * (rN(z * .5 + 2, y * .7 + x * .6, 7, 2) - .5) + .006 * li * Math.sin(z * 46) * S(z, .35, .5) * (1 - S(Math.abs(y - lab - .03), .02, .06)); return r * alarga; };
  const TJ = mo ? [[-.2, .28], [0, .32], [.2, .315], [.45, .295], [.7, .265], [.95, .225], [1.1, .18], [1.16, .14]] : [[-.2, .27], [0, .3], [.2, .275], [.45, .225], [.7, .185], [.95, .168], [1.12, .145], [1.16, .13]], TB = mo ? [[-.2, -.22], [0, -.27], [.2, -.265], [.45, -.245], [.7, -.225], [1, -.2], [1.1, -.185], [1.16, -.165]] : [[-.2, -.24], [0, -.3], [.2, -.29], [.45, -.25], [.7, -.225], [1, -.225], [1.14, -.235], [1.16, -.225]];
  const quijada = (X, Y, Zz) => { const x = X / hx, y = (Y - hy) / hyy, z = (Zz - Hc) / hz, q = C(z, -.12, 1.15 + .045 * mo), w = lee(TJ, q), b = lee(TB, q), t = -.105 - .03 * li * S(q, .95, 1.24) + .03 * Math.sin(q * 7) * S(q, .3, .6), ym = (t + b) / 2, ry = (t - b) / 2, pw = 2.3, k = (Math.abs(x / w) ** pw + Math.abs((y - ym) / ry) ** pw) ** (1 / pw); const mr = Math.min(w, ry); let r = (H(k, (z - q) / mr) - 1) * mr; if (r > .4) return r * alarga;
    r = une(r, elip(x, y, z, [.255, -.19, .02], [.1, .12, .24]), .08); r = une(r, cana(x, y, z, [w * .86, t - .012, q], [w * .86, t - .012, q + .001], .03, .03), .04); if (li) r = une(r, elip(x, y, z, [0, -.215, 1.12], [.1, .055, .1]), .05); r = quita(r, elip(x, y, z, [0, t + .02, .68], [.135, .085, .55]), .03); r = une(r, elip(x, y, z, [0, t - .035 + .02 * Math.sin(z * 5), .62], [.075, .028, .42]), .02); return r * alarga; };
  // --- todo junto
  const torso = (x, y, z) => { let r = tronco(x, y, z); if (z > -.4 && z < 3 && x < 3) { r = une(r, elip(x, y, z, [.5 * g, .5, .95], [.5 * g, .4 * m, .95]), .3); r = une(r, elip(x, y, z, [.36 * g, -.5 * d.perfil[3], .85], [.42 * g, .42 * m, .85]), .2); } if (z < 1 && z > -4.5 * to) r = une(r, elip(x, y, z, [.42 * g, .1, -1.5 * to], [.42 * g, .44 * m, .9]), .3); return r; };
  const todo = (X, y, z) => { const x = Math.abs(X); let r = z > z1 + .6 ? 9 : torso(x, y, z); if (z > -1.5 && z < 3) r = une(r, brazo(x, y, z), .26); if (z < .8 && z > -4 * to) r = une(r, pata(x, y, z), .24); if (z > Hc - 1.4) r = une(r, craneo(x, y, z), .14); return r; };
  // --- rejilla: fina en la cabeza y alrededor del eje, ancha donde sobra
  const f = 1 / detalle, zs = []; for (let z = z0 - .15; z < Hc + 1.5 * hz;) { zs.push(z); z += f * L(z < zs[0] + 3 ? .07 : 0.09, .027, S(z, Hc - .75, Hc - .3)); }
  const xm = Math.min(cod[0] + .3, 9), Xs = eje(-xm, xm, .036 * f, .11 * f, .5 * Math.max(1, hx)), Ys = eje(pie[1] - .25, 1.75, .034 * f, .08 * f, .52 * hyy), A = yield* malla(todo, Xs, Ys, zs), zq = []; for (let z = Hc - .35 * hz; z < Hc + 1.4 * hz; z += .026 * f) zq.push(z); const J = yield* malla((X, y, z) => quijada(Math.abs(X), y, z), eje(-.42 * hx, .42 * hx, .024 * f, .024 * f, 9), Array.from({ length: Math.ceil(.42 * hyy / (.022 * f)) + 1 }, (_, i) => hy - .4 * hyy + i * .022 * f), zq);
  // normales y sombra de los pliegues, medidas en la propia escultura
  const viste = function* (M, F, e) { const n = M.p.length / 3, N = M.n = new Float32Array(n * 3), O = M.ao = new Float32Array(n); for (let i = 0; i < n; i++) { if (i % 500 === 499) yield; const x = M.p[i * 3], y = M.p[i * 3 + 1], z = M.p[i * 3 + 2], h = z > Hc - .6 ? e * .5 : e, a = F(x + h, y, z) - F(x - h, y, z), b = F(x, y + h, z) - F(x, y - h, z), c = F(x, y, z + h) - F(x, y, z - h), l = H(a, b, c) || 1; N[i * 3] = a / l; N[i * 3 + 1] = b / l; N[i * 3 + 2] = c / l; let o = 0, p = z > Hc - .5 ? [.05, .13] : [.12, .34]; for (const q of p) o += C(1 - F(x + a / l * q, y + b / l * q, z + c / l * q) / q, 0, 1) * .5; O[i] = 1 - o * .85; } };
  yield* viste(A, todo, .04); yield* viste(J, (X, y, z) => quijada(Math.abs(X), y, z), .024); yield;
  const cimas = Array.from({ length: 241 }, (_, i) => { const z = L(z0, z1, i / 240); let a = 0, b = 2.4; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (torso(0, m, z) < 0) a = m; else b = m; } return a; });
  return { ollar: [...OL, ol], cima: z => { const q = C((z - z0) / (z1 - z0), 0, 1) * 240, i = Math.min(239, q | 0); return L(cimas[i], cimas[i + 1], q - i); }, r: z => tab(Tr, C(z, z0, z1)), cuerpo: A, quijada: J, mide: (X, y, z) => { const x = Math.abs(X), t = torso(x, y, z), b = z > -1.5 && z < 3 ? brazo(x, y, z) : 9, hb = hU, p = z < .8 && z > -4 * to ? pata(x, y, z) : 9; return { t, b, hb, p, hp: hU }; }, ojo };
}
const cache = new Map();
/** La misma escultura sirve a todas las copias del dragón. */
const corre = it => { let r; do r = it.next(); while (!r.done); return r.value; };
export const deCache = (k, o) => { if (!cache.has(k)) cache.set(k, corre(esculpe(o))); return cache.get(k); };
/** Lo mismo sin que se note: a ratos de seis milésimas, soltando el hilo entre uno y otro. Quien lo necesite antes, lo termina de golpe. */
export async function aRatos(k, o, cede) { const it = esculpe(o); for (;;) { if (cache.has(k)) return; const t = performance.now(); let r; do r = it.next(); while (!r.done && performance.now() - t < 6); if (r.done) { if (!cache.has(k)) cache.set(k, r.value); return; } await cede(); } }

/** Piel: escama menuda en los pliegues, escamones con surco en cuello, hombros y lomo, y placas en V por la panza; todo proyectado sobre el cuerpo en reposo, así no hay costuras ni estirones. `mz` = [cuerno (negativo: panza), placa, humedad]. */
export function visteMaterial(mat, tx, d, tp) {
  const q = d.cuero ?? {}, surco = new THREE.Color(q.surco ?? '#1a0d08');
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tE: { value: tx.map }, tN: { value: tx.normalMap }, esc: { value: d.escama }, tP: { value: tp.map }, tQ: { value: tp.normalMap }, cS: { value: surco }, kP: { value: new THREE.Vector4(q.hondo ?? .8, q.talla ?? .42, q.panza ?? 2.4, q.lustre ?? .3) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mz;varying vec3 vMz,vB,vNb;varying mat3 vM;').replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\nvMz=mz;vB=position;vNb=normal;\n#ifdef USE_SKINNING\nvM=normalMatrix*mat3(skinMatrix);\n#else\nvM=normalMatrix;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vMz,vB,vNb;varying mat3 vM;uniform sampler2D tE,tN,tP,tQ;uniform float esc;uniform vec3 cS;uniform vec4 kP;vec3 gN;float gR;
float rz(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float rd(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rz(i),rz(i+vec3(1,0,0)),f.x),mix(rz(i+vec3(0,1,0)),rz(i+vec3(1,1,0)),f.x),f.y),mix(mix(rz(i+vec3(0,0,1)),rz(i+vec3(1,0,1)),f.x),mix(rz(i+vec3(0,1,1)),rz(i+vec3(1,1,1)),f.x),f.y),f.z);}
float capa(sampler2D E,sampler2D N,vec3 p,vec3 w,float k,float f,inout vec3 n){vec2 a=p.yz*k,b=p.xz*k,c=p.xy*k;vec3 A=texture2D(N,a).xyz*2.-1.,B=texture2D(N,b).xyz*2.-1.,D=texture2D(N,c).xyz*2.-1.;n+=f*(w.x*vec3(0.,A.x,A.y)+w.y*vec3(B.x,0.,B.y)+w.z*vec3(D.x,D.y,0.));return dot(w,vec3(texture2D(E,a).g,texture2D(E,b).g,texture2D(E,c).g));}`)
      .replace('#include <map_fragment>', `vec3 nb=normalize(vNb),w=pow(abs(nb),vec3(5.));w/=w.x+w.y+w.z;vec3 pb=vB+.05*vec3(rd(vB*2.3),rd(vB*2.3+7.),rd(vB*2.3+19.)),dn=vec3(0.);float cu=max(vMz.x,0.),pz=smoothstep(.25,.6,-vMz.x+(rd(vB*2.6)-.5)*.16),pl=smoothstep(.2,.7,vMz.y+(rd(vB*1.7)-.5)*.4)*(1.-pz),hu=vMz.z,ma=rd(vB*.9)*.6+rd(vB*3.1)*.4,pie=1.-cu,se=pie*(1.-hu);
float t1=capa(tE,tN,pb,w,1.25*esc,(1.-pl*.55)*(1.-pz*.45)*.85*pie*(1.-hu*.8),dn),t2=capa(tP,tQ,pb+3.,w,kP.y,pl*1.25*se,dn),t3=capa(tE,tN,pb,w,4.6,.45*pie,dn);
// placas de la panza: tejas en V, cada una monta sobre la siguiente
float zv=vB.z*kP.z+abs(vB.x)*kP.z*.55+.12*rd(vB*3.),fv=fract(zv),av=1.-smoothstep(.12,.5,fwidth(zv)),jv=smoothstep(0.,.1,fv)*smoothstep(1.,.9,fv);jv=mix(.72,jv,av);dn.z+=pz*se*av*((fv-.55)*.75+(1.-smoothstep(0.,.1,fv))*.8);
float hue=mix(t1*1.25,t2,pl);hue=mix(hue,jv*(.62+.22*rz(vec3(floor(zv)))+.34*t1),pz);float to=mix(clamp(hue,0.,1.),.62,hu*.7);
vec3 viva=diffuseColor.rgb;viva=mix(viva*(.62+.62*to),mix(cS,viva*(.82+.42*to),smoothstep(.12,.62,to)),kP.x*se*max(max(pl,pz),.35));diffuseColor.rgb=mix(diffuseColor.rgb,viva,pie)*mix(1.,.62+.7*ma,pie*(1.-hu*.6))*mix(1.,.88+.24*t3,pie);
float ve=rd(vec3(vB.xy*26.,vB.z*2.2))*.6+rd(vB*vec3(60.,60.,5.))*.4;diffuseColor.rgb*=mix(1.,.28+.8*ve,cu);dn+=cu*.35*(vec3(rd(vB*40.),rd(vB*40.+5.),0.)-.5);gN=normalize(nb+dn);gR=mix(mix(.95-(.3+kP.w*max(pl,pz))*to,.5+.3*ve,cu),.22,hu);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gR*roughness,.12,1.);').replace('#include <normal_fragment_maps>', 'normal=normalize(vM*gN)*(gl_FrontFacing?1.:-1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ /* panza, axilas y bajo la quijada: lo que mira al suelo apenas ve cielo */ float ab=inverseTransformDirection(normal,viewMatrix).y; reflectedLight.indirectDiffuse*=mix(.34,1.,smoothstep(-.8,.5,ab)); }');
  }; mat.customProgramCacheKey = () => 'piel-dragon2'; return mat;
}
/** Membrana: piel fina que deja pasar el sol por detrás. */
export function traslucida(mat, k = .5) {
  mat.onBeforeCompile = s => { s.uniforms.kT = { value: k }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float kT;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\nreflectedLight.directDiffuse+=diffuseColor.rgb*(.35+diffuseColor.rgb*1.8)*directionalLights[0].color*max(0.,-dot(normal,directionalLights[0].direction))*kT*RECIPROCAL_PI;\n#endif'); }; mat.customProgramCacheKey = () => 'membrana-dragon'; return mat;
}
export { rN as ruido };
