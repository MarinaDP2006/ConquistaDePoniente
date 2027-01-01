// La silla de cada dragón, cosida a su lomo: sudadero, asiento hondo con respaldo, pomo con dos asas, estribos, cinchas, escala de cuerda y riendas
// atadas al cuello y a la silla, que pasan de verdad por las manos. Nada en la cabeza. Drogon va a pelo: ni silla ni riendas. Medidas en metros de jinete (`m`) sobre un cuerpo medido vértice a vértice: nada flota ni se clava.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materia } from '../cliente/nucleo/texturas.js';
import { estira } from '../personajes/clips.js';
const { PI, sin, cos, abs, min, max, hypot, floor } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (v, a, b) => min(b, max(a, v)), S = THREE.MathUtils.smoothstep, NB = 48, ALZA = .2; // lo que el armazón levanta el asiento, para que las rodillas doblen
/** Cómo es la de cada uno. Syrax: regia, respaldo calado y dorados. Caraxes: tosca, con pieles. */
const ESTILOS = {
  syrax: { cuero: '#6b3f22', borde: '#c79a4a', manta: '#7c2a22', acolcha: '#8d5a34', metal: '#c9983f', brillo: .32, respaldo: 'calado' },
  caraxes: { cuero: '#46291c', borde: '#2b1a13', manta: '#4d3a2c', acolcha: '#5b3324', metal: '#6b5f55', brillo: .55, respaldo: 'pieles' },
  canibal: { cuero: '#211d1c', borde: '#3f4a38', manta: '#1a1b1a', acolcha: '#33302c', metal: '#4b4d4a', brillo: .5, respaldo: 'pieles' }, // sin adornos: quien lo monta no va de visita
};
/** Junta piezas del mismo material, con su color por vértice y la veta del cuero a escala de jinete. */
class Taller {
  constructor(u, veta = 2.4) { this.u = u; this.veta = veta; this.cuero = []; this.metal = []; }
  mete(g, color, metal) {
    if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals(); const n = g.attributes.position.count, p = g.attributes.position, q = g.attributes.normal, c = new Float32Array(n * 3), t = new Float32Array(n * 2), k = new THREE.Color(color), e = this.veta / this.u;
    for (let i = 0; i < n; i++) { const a = abs(q.getX(i)), b = abs(q.getY(i)), d = abs(q.getZ(i)); t[i * 2] = (a > b && a > d ? p.getZ(i) : p.getX(i)) * e; t[i * 2 + 1] = (b > a && b > d ? p.getZ(i) : p.getY(i)) * e; c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', p); o.setAttribute('normal', q); o.setAttribute('uv', new THREE.BufferAttribute(t, 2)); o.setAttribute('color', new THREE.BufferAttribute(c, 3)); this[metal ? 'metal' : 'cuero'].push(o);
  }
  tubo(l, r, color, metal, seg = 8, cierra = false) { this.mete(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l, cierra), l.length * 3, r, seg, cierra), color, metal); }
  /** Correa plana que sigue `l`; `n` es hacia dónde mira en cada punto. */
  cinta(l, n, ancho, grueso, color, cierra = false) {
    const p = [], ix = [], N = l.length, K = 4; for (let i = 0; i < N; i++) { const a = l[cierra ? (i + N - 1) % N : max(0, i - 1)], b = l[cierra ? (i + 1) % N : min(N - 1, i + 1)], t = b.clone().sub(a), w = t.cross(n[i]).normalize().multiplyScalar(ancho / 2), g = n[i].clone().multiplyScalar(grueso); for (const [s, h] of [[-1, 0], [-1, 1], [1, 1], [1, 0]]) p.push(l[i].x + w.x * s + g.x * h, l[i].y + w.y * s + g.y * h, l[i].z + w.z * s + g.z * h); }
    for (let i = 0; i < (cierra ? N : N - 1); i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + (k + 1) % K, c = (i + 1) % N * K + k, d = (i + 1) % N * K + (k + 1) % K; ix.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const h = g.toNonIndexed(); h.computeVertexNormals(); this.mete(h, color);
  }
  /** Superficie de una rejilla de puntos. */
  malla(f, nu, nv, color) { const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p.push(q.x, q.y, q.z); if (i < nu && j < nv) { const a = j * (nu + 1) + i; ix.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); this.mete(g, color); }
  aro(q, r, gr, giro = [0, 0, 0], color, arco = PI * 2) { const g = new THREE.TorusGeometry(r, gr, 6, 16, arco); g.rotateX(giro[0]); g.rotateY(giro[1]); g.rotateZ(giro[2]); g.translate(q.x, q.y, q.z); this.mete(g, color, true); }
  en(padre, M) { const l = []; for (const k of ['cuero', 'metal']) if (this[k].length) { const o = new THREE.Mesh(mergeGeometries(this[k]), M[k]); o.castShadow = o.receiveShadow = true; padre.add(o); l.push(o); } return l; }
}
/** Mide el cuerpo en reposo: a qué distancia del eje está la piel, por ángulo (0 arriba, + hacia +x), en la rodaja `z`, contando solo los huesos dados. */
function medidor(D) {
  const s = D.cuerpo.children.find(o => o.isSkinnedMesh), { position: p, skinIndex: si, skinWeight: sw } = s.geometry.attributes, caja = new Map(), PZ = .04; for (let i = 0; i < p.count; i++) { const k = floor(p.getZ(i) / PZ); let l = caja.get(k); if (!l) caja.set(k, l = []); l.push(i); }
  return (z, banda, huesos, y0, justo = .62) => {
    const H = new Set(huesos.map(b => b.userData.i)), l = Array.from({ length: NB }, () => []); for (let c = floor((z - banda) / PZ); c <= floor((z + banda) / PZ); c++) for (const i of caja.get(c) ?? []) { let w = 0; for (let k = 0; k < 4; k++) if (H.has(si.getComponent(i, k))) w += sw.getComponent(i, k); if (w < justo) continue; const x = p.getX(i), y = p.getY(i) - y0; l[((Math.atan2(x, y) / PI / 2 * NB + NB * 1.5) | 0) % NB].push(hypot(x, y)); }
    const r = l.map(v => v.length ? v.sort((a, b) => a - b)[min(v.length - 1, v.length * .85 | 0)] : 0); if (!r.some(Boolean)) return null; for (let i = 0; i < NB; i++) { const k = NB - 1 - i, m = max(r[i], r[k]); r[i] = r[k] = m; } const lleno = r.map(Boolean);
    for (let i = 0; i < NB; i++) if (!r[i]) { let a = 1, b = 1; while (!lleno[(i - a + NB) % NB]) a++; while (!lleno[(i + b) % NB]) b++; r[i] = (r[(i - a + NB) % NB] * b + r[(i + b) % NB] * a) / (a + b); }
    for (let v = 0; v < 2; v++) { const q = r.slice(); for (let i = 0; i < NB; i++) r[i] = (q[(i + NB - 1) % NB] + q[i] * 2 + q[(i + 1) % NB]) / 4; }
    return { y0, z, lleno, en: a => { const u = a / PI / 2 * NB + NB * 1.5 - .5, i = floor(u), f = u - i; return r[(i + NB) % NB] * (1 - f) + r[(i + 1) % NB] * f; } };
  };
}
const pone = (m, a, mas = 0) => V(sin(a) * (m.en(a) + mas), m.y0 + cos(a) * (m.en(a) + mas), m.z), radial = a => V(sin(a), cos(a), 0);
/** Riendas: una tira por lado, del collar alto del cuello a la silla, pasando por las anillas y por la mano. Se rehacen en cada fotograma sin crear nada. */
const NR = 44, K0 = V(), K1 = V(), INV = new THREE.Matrix4();
class Riendas {
  constructor(asiento, mat, pasos, u) { this.a = asiento; this.pasos = pasos; this.u = u; this.manos = null; this.l = [1, -1].map(s => { const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NR * 12), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(NR * 12), 3)); for (let i = 0; i < NR - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; ix.push(a, a + 4, b, b, a + 4, b + 4); } g.setIndex(ix); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = true; m.name = 'rienda'; asiento.add(m); return { s, m, c: new THREE.CatmullRomCurve3(Array.from({ length: pasos.length + 3 }, () => V()), false, 'centripetal') }; }); }
  /** `i` y `d`: las manos, en el mundo. Siempre acaba atada al asa del pomo; sin mano, cuelga de ella. */
  tensa(i, d) {
    INV.copy(this.a.matrixWorld).invert(); for (const { s, m, c } of this.l) {
      const P = c.points, mano = this.manos ? this.manos[s > 0 ? 'i' : 'd'] : s > 0 ? i : d; this.pasos.forEach((q, k) => P[k].set(q.p.x * s, q.p.y, q.p.z).applyMatrix4(q.b.matrixWorld).applyMatrix4(INV)); const n_ = P.length, a = P[n_ - 4], e = P[n_ - 3], f = P[n_ - 2], z = P[n_ - 1].copy(this.asa); z.x *= s; if (mano) f.copy(mano).applyMatrix4(INV); else { f.lerpVectors(a, z, .85); f.y -= .06 * this.u; } e.lerpVectors(a, f, .55); e.y -= mano ? .05 * this.u : .1 * this.u;
      const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, w = .017 * this.u, h = .006 * this.u; for (let k = 0; k < NR; k++) { c.getPoint(k / (NR - 1), K0); c.getPoint(min(1, k / (NR - 1) + .01), K1); K1.sub(K0); const L = hypot(K1.x, K1.z) || 1, ax = K1.z / L, az = -K1.x / L; for (let q = 0; q < 4; q++) { const x = q === 0 || q === 3 ? -1 : 1, y = q < 2 ? 1 : -1; p.setXYZ(k * 4 + q, K0.x + ax * h * x, K0.y + w * y, K0.z + az * h * x); n.setXYZ(k * 4 + q, ax * x * .9, y * .43, az * x * .9); } } p.needsUpdate = n.needsUpdate = true;
    }
  }
}
/** Alto del respaldo a cada lado del centro (`x` de 0 a 1), en metros. */
const COPETE = { calado: x => .3 + .3 * cos(x * PI / 2) ** .7 + .07 * max(0, 1 - x * 5), pieles: x => .27 + .17 * cos(x * PI / 2) ** .5 };
/** Respaldo alto, abarquillado hacia los riñones. Devuelve la función que lleva (x de -1 a 1, y en metros, z hacia atrás) a su sitio. */
function respaldo(T, E, m, z0) {
  const top = COPETE[E.respaldo], calado = E.respaldo === 'calado', u = T.u, dobla = (x, y, z) => { const w = .21 + .075 * S(y, 0, .22) - .03 * S(y, .3, .6), X = x * w; return m(X, y - .15, z0 - z - y * .1 + X * X * 2.8); };
  const chapa = (hasta, color) => { for (const z of [0, .04]) T.malla((i, j) => { const x = i * 2 - 1; return dobla(x, j * (hasta(abs(x)) + .12 + ALZA) - .12 - ALZA, z); }, 24, 12, color); }; if (calado) chapa(x => .27 + .05 * cos(x * PI / 2), E.cuero); else chapa(top, E.cuero);
  const orla = (f, r, color, metal, a = 1) => { const l = []; for (let k = -16; k <= 16; k++) l.push(dobla(k / 16 * a, f(abs(k / 16)), .02)); T.tubo(l, r * u, color, metal, 7); }; orla(top, .02, calado ? E.metal : E.borde, calado); for (const s of [-1, 1]) T.tubo([-.1 - ALZA, -.05, .1, top(1)].map(y => dobla(s, y, .02)), .02 * u, calado ? E.metal : E.borde, calado, 7);
  if (calado) { // la greca de Syrax: volutas y alas de forja entre el cuero y el arco, con luz de por medio
    orla(x => .28 + .05 * cos(x * PI / 2), .013, E.metal, true); const hilo = (l, r = .0085) => { for (const s of [-1, 1]) T.tubo(l.map(([x, y]) => dobla(x * s, y, .02)), r * u, E.metal, true, 6); };
    for (let k = 0; k < 5; k++) { const x = .06 + k * .19, b = .29 + .04 * cos(x * PI / 2), t = top(x); hilo([[x, b], [x + .09, b + (t - b) * .3], [x + .02, b + (t - b) * .65], [x - .03, t]]); hilo([[x + .1, b], [x, b + (t - b) * .35], [x + .07, b + (t - b) * .7], [x + .13, top(min(1, x + .13))]]); } for (let k = 0; k < 4; k++) { const x = .16 + k * .19, y = (.3 + top(x)) / 2 + .02; hilo(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI * 3, r = 1 - i / 10; return [x + cos(a) * .07 * r, y + sin(a) * .045 * r]; }), .0065); }
    T.mete(new THREE.OctahedronGeometry(.035 * u, 0).translate(...dobla(0, top(0) + .035, .02).toArray()), '#8e1a1c', true);
  }
  // acolchado de los riñones, en gajos con su botón
  const alto = calado ? .25 : .34; for (let k = -2; k <= 2; k++) for (const h of [0, 1]) { const q = new THREE.SphereGeometry(1, 12, 10), v = q.attributes.position, A = alto / 2 * (h ? 1 - .12 * k * k / 2 : 1); for (let i = 0; i < v.count; i++) { const c = dobla(k * .36 + v.getX(i) * .19, .03 + h * alto / 2 + A / 2 + v.getY(i) * A * .54, -.03 * v.getZ(i)); v.setXYZ(i, c.x, c.y, c.z); } q.deleteAttribute('normal'); T.mete(q, E.acolcha); }
  for (let k = -2; k <= 3; k++) T.mete(new THREE.SphereGeometry(.011 * u, 7, 6).translate(...dobla((k - .5) * .36, .03 + alto / 2, -.012).toArray()), E.metal, true);
  if (E.respaldo === 'pieles') for (const s of [-1, 1]) T.tubo([dobla(s * .95, .02, .07), dobla(s * .2, .27, .08), dobla(-s * .45, .47, .07)], .02 * u, '#b9a888', false, 7); // dos huesos cruzados y atados por detrás
  return dobla;
}
/** Mechones de piel cruda sobre la silla de Caraxes. */
function pelo(T, puntos, largo, tono) { let k = 0; const p = [], c = V(), t = V(); for (const [q, n, cae] of puntos) for (let j = 0; j < 3; j++) { const a = (k++ * 2.39996) % (PI * 2), L = largo * (.6 + (k * .618 % 1) * .7); c.set(cos(a), 0, sin(a)).multiplyScalar(.022 * T.u); t.copy(n).multiplyScalar(.55).addScaledVector(cae, .8).addScaledVector(c, 14 / T.u).normalize().multiplyScalar(L); const w = V(-c.z, 0, c.x).multiplyScalar(.8), o = q.clone().add(c); p.push(o.x - w.x, o.y, o.z - w.z, o.x + w.x, o.y, o.z + w.z, o.x + t.x, o.y + t.y, o.z + t.z, o.x + w.x, o.y, o.z + w.z, o.x - w.x, o.y, o.z - w.z, o.x + t.x, o.y + t.y, o.z + t.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); T.mete(g, tono); }
/** En dragón se va con el estribo corto: el lomo es ancho, el muslo va al frente y el pie bajo la rodilla, para aguantar picados y virajes. */
const CORTO = { up: 1.3, pz: .28 };
/** Cómo van las piernas de quien monta, como se enseña en picadero: muslo y rodilla pegados al costado, espinilla colgando por su sitio, talón bajo la cadera y más bajo que la punta, puntera al frente.
 *  `lejos(x, y, z)`: metros que separan un punto de la piel (negativo, dentro). `c`: la cadera izquierda; `m` y `e`: muslo y espinilla. Devuelve dónde caen rodilla y tobillo. */
export function piernas(lejos, c, m, e, { up: alza = .74, pz = .05 } = {}) {
  const K = [0, 0, 0], F = [0, 0, 0], roza = (x, y, z, r, f = 40) => { const d = lejos(x, y, z) - r; return d < 0 ? d * d * f * 30 - d * f * .2 : 0; }, arrima = (x, y, z, r) => min(.5, max(0, lejos(x, y, z) - r));
  const nota = ([up, sp, at, la]) => {
    const cs = cos(sp); K[0] = c.x + m * sin(sp); K[1] = c.y - m * cs * cos(up); K[2] = c.z + m * cs * sin(up); const cl = cos(la); F[0] = K[0] + e * sin(la); F[1] = K[1] - e * cl * cos(at); F[2] = K[2] - e * cl * sin(at); const mx = (i, t, A, B) => A[i] + (B[i] - A[i]) * t, C0 = [c.x, c.y, c.z]; let k = 0;
    for (const [t, r] of [[.5, .01], [.75, .035]]) /* la carne del muslo cede contra la silla */ k += roza(mx(0, t, C0, K), mx(1, t, C0, K), mx(2, t, C0, K), r); k += roza(...K, .045); for (const t of [.3, .6]) k += roza(mx(0, t, K, F), mx(1, t, K, F), mx(2, t, K, F), .058); k += roza(...F, .05) + roza(F[0], F[1] - .05, F[2] + .13, .045);
    return k + arrima(...K, .05) * 2.2 + arrima(mx(0, .5, K, F), mx(1, .5, K, F), mx(2, .5, K, F), .058) * 1.6 + arrima(...F, .05) * .5 + (F[2] - c.z - pz) ** 2 * 3.4 + (up - alza) ** 2 * .5 + sp * sp * .55 + max(0, up + at - 1.75) ** 2 * 3 + (la < -.28 ? (la + .28) ** 2 * 8 : 0) + max(0, F[0] - K[0]) ** 2 * 6; };
  let v = null, k = 1e9; for (let up = .3; up < 1.56; up += .14) for (let sp = .04; sp < 1.2; sp += .12) for (let at = -.3; at < 1.2; at += .2) for (let la = -.5; la < .7; la += .16) { const q = [up, sp, at, la], n = nota(q); if (n < k) { k = n; v = q; } }
  for (let p = .08; p > .004; p *= .6) for (let w = 0; w < 3; w++) for (let i = 0; i < 4; i++) for (const s of [-p, p]) { const q = v.slice(); q[i] += s; const n = nota(q); if (n < k) { k = n; v = q; } } nota(v);
  return { k, a: v, rodilla: [...K], pie: [...F] };
}
/** De esas posiciones a los giros de cada hueso (YXZ), contando con hacia dónde apuntan en reposo. */
const MB = new THREE.Matrix4(), marco = (d, b) => { const y = d.clone().normalize().negate(), x = y.clone().cross(b).normalize(), z = x.clone().cross(y); return new THREE.Quaternion().setFromRotationMatrix(MB.makeBasis(x, y, z)); }, angulos = q => { const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); return [e.x, e.y, e.z]; };
function postura(y, c, p) {
  const o = n => new THREE.Vector3().setFromMatrixPosition(y.reposo[n]), A = o('LeftUpLeg'), B = o('LeftLeg'), D = o('LeftFoot'), fr = V(0, 0, 1), K = V(...p.rodilla), F = V(...p.pie), t = K.clone().sub(c), s = F.clone().sub(K), ade = t.clone().normalize().sub(s.clone().normalize()); if (ade.lengthSq() < .01) ade.copy(fr); // la rodilla apunta hacia donde dobla
  const W1 = marco(t, ade).multiply(marco(B.clone().sub(A), fr).invert()), W2 = marco(s, ade).multiply(marco(D.clone().sub(B), fr).invert()), W3 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.1, .16, 0, 'YXZ'));
  return { m: angulos(W1), e: angulos(W1.clone().invert().multiply(W2)), p: angulos(W2.clone().invert().multiply(W3)).map(v => C(v, -.75, .75)) };
}
/** Ensilla al dragón. `dos`: silla larga, con sitio detrás. Devuelve el asiento: su origen es la cadera de quien lleva las riendas. */
export function ensilla(D, dos = false) {
  const d = D.d, u = 1 / d.tam, E = ESTILOS[D.id],  mide = medidor(D), O = D.pecho.userData.abs, tronco = [D.pecho, D.cadera, D.cuello[0], ...E ? [] : [D.cuello[1]]], z0 = O.z + (E ? -.35 : .68 /* a pelo, en el arranque del cuello y por delante de las alas */), a = new THREE.Group(); a.name = 'montura';
  // el lomo, medido por rodajas bajo toda la silla
  const atras = dos || !E ? 1.36 : .74, NS = 9, zs = Array.from({ length: NS }, (_, i) => z0 + (.62 - (.62 + atras) * i / (NS - 1)) * u), lomo = zs.map(z => mide(z, .16, tronco, 0, .56)); for (let i = 0; i < NS; i++) lomo[i] ??= lomo.find(Boolean);
  const cima = lomo[4].en(0), Y0 = E ? lomo.reduce((m, r) => max(m, r.en(0)), cima) + (.27 + ALZA) * u : mide(z0, .1, tronco, 0, .56).en(0) + .15 * u /* el vientre, sobre las escamas */; a.position.set(0, Y0 - O.y, z0 - O.z);
  const sesos0 = z => z > .5 || z < -atras + .1 ? 0 : .6, m = (x, y, z) => V(x * u, y * u, z * u), radio = (an, zm) => { const t = C((.62 - zm) / (.62 + atras) * (NS - 1), 0, NS - 1.001), i = floor(t); return lomo[i].en(an) * (1 - t + i) + lomo[i + 1].en(an) * (t - i); }, piel = (xm, zm, mas = 0) => { let an = 0; for (let k = 0; k < 5; k++) an = Math.asin(C(xm * u / radio(an, zm), -.95, .95)); const r = radio(an, zm) + mas * u; return V(sin(an) * r, cos(an) * r - Y0, zm * u); };
  const pielM = (x, z, h) => piel(x, z, h).multiplyScalar(d.tam); a.dos = dos; a.corto = true; a.piel = pielM; const lejos = a.lejos = (x, y, z) => { const X = x * u, Y = y * u + Y0; return (hypot(X, Y) - radio(Math.atan2(X, Y), z)) * d.tam - (E && abs(x) < sesos0(z) ? .05 : 0); }; if (!E) { /* sin silla ni nada que se le parezca: se va sobre su propia piel. Quien guía se coge a dos púas de la cresta; quien va detrás, a las escamas */ const s = D.cuerpo.children.find(o => o.isSkinnedMesh), P = s.geometry.attributes.position, de = q => { let k = 0, c = 9; for (let i = 0; i < P.count; i++) { const e = hypot(P.getX(i) - q.x, P.getY(i) - q.y, P.getZ(i) - q.z); if (e < c) { c = e; k = i; } } return k; }, lo = (x, z) => de(piel(x, z).add(a.position).add(O));
    a.piel_ = { s, i: [lo(0, .55), lo(0, 0), lo(0, -.6), ...D.asas.map(de), lo(.15, -.46), lo(-.15, -.46)] }; a.riendas = { manos: null, tensa() {} }; D.pecho.add(a); return a; }
  const tc = materia('cuero'), M = { cuero: new THREE.MeshStandardMaterial({ ...tc, vertexColors: true, roughness: 1, metalness: 0, side: 2 }), metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: E.brillo, metalness: .85, envMapIntensity: 1.3 }) }, MR = new THREE.MeshStandardMaterial({ color: E.cuero, roughness: .8 });
  const T = new Taller(u), zF = .5, zB = -atras + .1, sesos = z => .57 + .15 * S(z, zF, .1) - .1 * S(z, -.1, zB); // media anchura del sudadero
  // sudadero y su ribete
  const manta = (h, mas) => (i, j) => { const z = zF + (zB - zF) * j, w = sesos(z) * (1 - .34 * max(0, abs(j - .5) * 2) ** 5) * h; return piel((i * 2 - 1) * w, z, mas); }; const f1 = manta(1, .035); T.malla(f1, 16, 18, E.manta); T.malla(manta(.86, .055), 16, 18, E.cuero);
  const ribete = []; for (let k = 0; k <= 18; k++) ribete.push(f1(0, k / 18)); for (let k = 1; k <= 8; k++) ribete.push(f1(k / 8, 1)); for (let k = 17; k >= 0; k--) ribete.push(f1(1, k / 18)); for (let k = 7; k > 0; k--) ribete.push(f1(k / 8, 0)); T.tubo(ribete, .017 * u, E.borde, false, 6, true);
  // asiento: hondo en medio, sube hacia el pomo y el respaldo, y sus faldones bajan hasta el sudadero
  const silla = (zc, delante, detras, pomo) => { T.malla((i, j) => { const z = delante + (detras - delante) * j, x = i * 2 - 1, t = abs(x), yc = -.115 + pomo * S(z, .1, delante) ** 1.4 + .07 * S(z, -.08, detras), wt = .13 + .06 * S(z, .18, -.1); if (t < .56) { const q = t / .56; return m(Math.sign(x) * q * wt, yc - .03 * q * q, z + zc); } const q = (t - .56) / .44, b = piel(Math.sign(x) * (.32 + .05 * sin(j * PI)), z + zc, .06), c = m(Math.sign(x) * wt, yc - .03, z + zc); const h = q * (1 - .72 * S(z, -.04, .14)); /* por delante el faldón es corto: por ahí baja la pierna */ return c.lerp(b, h).add(m(Math.sign(x) * .045 * sin(h * PI), .015 * sin(h * PI), 0)); }, 26, 16, E.cuero); const g = new THREE.SphereGeometry(1, 18, 10); g.scale(.15 * u, .03 * u, .2 * u); g.translate(0, -.112 * u, (zc - .06) * u); T.mete(g, E.acolcha); }; silla(0, .4, -.3, .17); if (dos) silla(-.66, .2, -.3, .07);
  const zR = dos ? -1.02 : -.34, dob = respaldo(T, E, m, zR);
  // pomo: cuerno central y dos asas a las que agarrarse
  T.tubo([m(0, -.06, .36), m(0, .06, .4), m(0, .15, .44), m(0, .2, .5)], .045 * u, E.cuero, false, 10); T.mete(new THREE.SphereGeometry(.058 * u, 14, 10).scale(1, .75, 1.1).translate(0, .215 * u, .52 * u), E.metal, true);
  for (const s of [-1, 1]) { const l = [m(s * .1, -.02, .36), m(s * .17, .1, .4), m(s * .2, .19, .41), m(s * .15, .255, .43), m(s * .04, .2, .46)]; T.tubo(l, .017 * u, E.metal, true, 8); T.tubo([m(s * .172, .11, .402), m(s * .2, .165, .41), m(s * .19, .215, .418)], .025 * u, E.borde, false, 8); }
  // rodilleras, arciones y estribos
  for (const s of [-1, 1]) for (const zc of dos ? [0, -.68] : [0]) {
    const pt = piernas(lejos, V(.09, -.04, zc - .02), .43, .42, CORTO).pie, q = piel(s * .36, .16 + zc, .07); if (!zc) { const g = new THREE.CapsuleGeometry(.04 * u, .1 * u, 4, 10); const A = m(s * .15, .02, .3), Bq = piel(s * .33, .3, .07), dq = Bq.clone().sub(A).normalize(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dq)); A.lerp(Bq, .2); g.translate(A.x, A.y + .02 * u, A.z); T.mete(g, E.acolcha); }
    const base = m(s * (pt[0] + .02), pt[1] + .07, pt[2] + .07); T.cinta([q, q.clone().lerp(base, .5).add(m(s * .03, .02, 0)), base], [radial(s * .5), radial(s * .6), radial(s * .7)], .06 * u, .008 * u, E.cuero); const e = base.clone().add(m(0, -.075, 0)); T.aro(e, .085 * u, .009 * u, [0, 0, 0], E.metal); T.mete(new THREE.BoxGeometry(.13 * u, .014 * u, .07 * u).translate(e.x, e.y - .08 * u, e.z), E.metal, true);
    // cadena que ata al jinete a la silla
    if (!zc) { const A = piel(s * .33, -.14, .1), B = m(s * .17, .02, -.06); for (let k = 0; k <= 7; k++) { const p = A.clone().lerp(B, k / 7); p.y -= sin(k / 7 * PI) * .05 * u; T.aro(p, .021 * u, .0055 * u, [k % 2 ? PI / 2 : 0, .7 * s, .4], E.metal); } }
  }
  // cinchas al cuerpo entero, con hebillas; y el petral, por delante de las alas
  const pasa = (r, an, ancho, mas = .02) => { if (!r) return; const l = [], n = []; for (let i = 0; i < 48; i++) { const q = -PI + i / 48 * PI * 2; l.push(pone(r, q, mas).sub(V(0, Y0, z0))); n.push(radial(q)); } T.cinta(l, n, ancho * u, .014 * u, E.cuero, true); for (const s of an) { const p = pone(r, s, mas + .02 * u).sub(V(0, Y0, z0)), g = new THREE.TorusGeometry(ancho * .62 * u, .011 * u, 5, 4, PI * 2).rotateZ(PI / 4).rotateX(-PI / 2).rotateZ(-s); g.translate(p.x, p.y, p.z); T.mete(g, E.metal, true); } };
  for (const z of [z0 - .3 * u - .12, z0 - atras * u - .02]) pasa(mide(z, .2, tronco, 0, .42), [-.75, .75], .11, .035); const cu0 = D.cuello[0], petral = mide(2.32, .16, [D.pecho, ...D.cuello.slice(0, 3)], .05); pasa(petral, [-.4, .4], .09, .03);
  if (petral) for (const s of [-1, 1]) { const l = [], n = []; for (let i = 0; i <= 8; i++) { const t = i / 8, zi = z0 + zF * .1 * u, z = zi + (2.32 - zi) * t, r = mide(z, .2, tronco, .05 * t, .42) ?? petral, an = s * (.12 + .28 * t); l.push(pone(r, an, .015 + .03 * t).setZ(z).sub(V(0, Y0, z0))); n.push(radial(an)); } T.cinta(l, n, .06 * u, .012 * u, E.cuero); }
  // escala de cuerda por el costado izquierdo, para subir
  { const zc = -.36, L = [-.13, .13].map(o => { const l = []; for (let i = 0; i <= 12; i++) { const an = .3 + i / 12 * 1.45, r = radio(an, zc + o) + .07 * u; l.push(V(sin(an) * r, cos(an) * r - Y0, (zc + o) * u)); } T.tubo(l, .011 * u, '#8a7350', false, 5); return l; }); for (let i = 3; i <= 12; i += 1) T.tubo([L[0][i], L[0][i].clone().lerp(L[1][i], .5), L[1][i]], .014 * u, '#6a5136', false, 6); }
  if (E.respaldo === 'pieles') { const abajo = V(0, -1, 0), l = []; for (let i = 0; i <= 26; i++) { const x = (i / 26 * 2 - 1) * .3; for (let k = 0; k < 3; k++) l.push([dob(x / .3, COPETE.pieles(abs(x / .3)) - k * .04, .045), V(0, .35, -1), abajo]); } for (let j = 0; j <= 16; j++) for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const z = zF + (zB - zF) * j / 16, x = s * (sesos(z) * (.98 - k * .075)); l.push([piel(x, z, .05), radial(s * .5), V(s, -.8, 0)]); } pelo(T, l, .13 * u, '#7b6650'); }
  T.en(a, M); D.pecho.add(a);
  // collares del cuello: por sus anillas corre la rienda
  const pasos = [], N = D.cuello.length, col = new Set([floor(N * .66), floor(N * .36)]); for (let i = floor(N * .66); i > 0; i--) { const b = D.cuello[i], q = b.userData.abs, r = mide(q.z + .02, .16, D.cuello.slice(max(0, i - 2), i + 3), q.y); if (!r) continue; const p = pone(r, .95, .035).sub(q); pasos.push({ b, p }); if (!col.has(i)) continue; const K = new Taller(u), l = [], n = []; for (let k = 0; k < 36; k++) { const t = -PI + k / 36 * PI * 2; l.push(pone(r, t, .014).sub(q)); n.push(radial(t)); } K.cinta(l, n, .08 * u + .02, .014, E.cuero, true); for (const s of [-1, 1]) K.aro(V(p.x * s, p.y, p.z), .045, .01, [0, 0, 0], E.metal); K.en(b, M); }
  a.riendas = new Riendas(a, MR, pasos, u); a.riendas.asa = m(.2, .19, .41); return a;
}
const PELO = Array.from({ length: 7 }, () => V()), QT = new THREE.Quaternion(), EX = V(1, 0, 0);
/** Lleva a quien monta a su silla, con la inclinación del dragón. `detras`: el segundo sitio. */
export function sienta(asiento, raiz, y, detras = false) {
  raiz.updateMatrixWorld(true); const u = 1 / raiz.scale.x, q = asiento.getWorldQuaternion(new THREE.Quaternion()), a = asiento.localToWorld(V(0, detras ? .02 * u : 0, detras ? -.68 * u : -.02 * u)); y.raiz.quaternion.copy(q); y.raiz.position.copy(a).add(V(0, -(y.alto * .53), 0).applyQuaternion(q)); y.vel = 0; y.aire = 0;
  if (y.h?.LeftUpLeg && y.pata?.de !== asiento) { y.raiz.updateMatrixWorld(true); const k = raiz.scale.x, [c, r, t] = ['LeftUpLeg', 'LeftLeg', 'LeftFoot'].map(n => asiento.worldToLocal(y.h[n].getWorldPosition(V())).multiplyScalar(k)); if (y.av?.silla) y.av.silla.value.y = ALZA; const p = piernas(asiento.lejos, c, c.distanceTo(r), r.distanceTo(t), asiento.corto ? CORTO : undefined); y.pata = { de: asiento, ...p, ...postura(y, c, p) }; }
  y.pegado = asiento.piel_ && !detras ? 1 : 0; if (y.monta) mece(asiento, raiz, y, q);
  if (asiento.piel_) { /* la piel se mueve con el cuello: el cuerpo se tiende sobre ella tal como está ahora mismo, y las manos van donde están las púas */
    const { s, i } = asiento.piel_, P = PELO.map((v, k) => s.localToWorld(s.getVertexPosition(i[k], v))), w = y.pegado, [F, M, A] = P.map(v => asiento.worldToLocal(v.clone()));
    if (w > .01) { const h = max(M.y, (F.y + A.y) / 2) + .03 * u, e = V(0, h, M.z); a.lerp(asiento.localToWorld(e), w); y.raiz.quaternion.multiply(QT.setFromAxisAngle(EX, Math.atan2(A.y - F.y, F.z - A.z) * w)); y.raiz.position.copy(a).add(V(0, -(y.alto * .53), 0).applyQuaternion(y.raiz.quaternion)); }
    if (y.monta && y.h?.LeftHand) { y.raiz.updateMatrixWorld(true); ['Left', 'Right'].forEach((l, k) => estira(y, l, P[3 + k + (detras ? 2 : 0)])); }
  }
  if (y.monta && !y.colgadas) enfunda(asiento, y, u, detras);
  const R = asiento.riendas; if (!R || detras || asiento.piel_) return; y.raiz.updateMatrixWorld(true); const coge = y.monta && y.h?.LeftHand; R.tensa(coge ? puño(y.h.LeftHand, y.h.LeftHandMiddle1, PI_) : null, coge ? puño(y.h.RightHand, y.h.RightHandMiddle1, PD) : null);
}
/** Lo que la silla le hace a quien va encima: cuánto se inclina (y él lo compensa) y cuánto sube y baja con cada aletazo, con la inercia de un cuerpo de verdad. */
function mece(asiento, raiz, y, q) {
  const v = y.vaiven ??= { x: 0, z: 0, y: 0, c: 0, vy: 0, h: null, t: performance.now() }, dt = Math.min(.05, Math.max(0, y.t - (v.r ?? y.t))); v.r = y.t; if (dt <= 0) return;
  const D = V(0, 0, 1).applyQuaternion(q), L = V(1, 0, 0).applyQuaternion(q), pic = Math.asin(Math.max(-1, Math.min(1, D.y))), al = Math.asin(Math.max(-1, Math.min(1, L.y))), k = 1 - Math.exp(-5 * dt), c = (a, b) => Math.max(-b, Math.min(b, a));
  v.x += (c(pic * .75, .55) - v.x) * k; v.z += (c(-al * .3, .3) - v.z) * k; v.c += (c(-al * .6, .5) - v.c) * k;
  const h = asiento.getWorldPosition(D).y - raiz.position.y, ac = v.h == null ? 0 : c((h - v.h) / dt, 8); v.h = h; const w = v.vh ?? ac; v.vh = ac; v.vy += (-(v.y) * 90 - v.vy * 11 - c((ac - w) / dt, 60) * .22) * dt; v.y = c(v.y + v.vy * dt, .3);
}
/** Con el acero al cinto o a la espalda no hay quien se siente: al montar, las armas van tumbadas al costado de la silla, detrás de la pierna. `suelta` las devuelve a su sitio. */
function enfunda(asiento, y, u, detras) {
  y.colgadas = []; const caja = new THREE.Box3(), pz = new THREE.Box3();
  for (const [i, o] of (y.taller?.vainas ?? []).entries()) {
    const casa = { o, de: o.parent, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }; o.removeFromParent(); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); o.updateMatrixWorld(true); caja.makeEmpty(); o.traverse(m => { if (m.isMesh) caja.union(pz.setFromObject(m)); });
    const s = i % 2 ? -1 : 1, x = s * (.5 + (i >> 1) * .14 + (detras ? .16 : 0)), l = caja.max.y - caja.min.y, z0 = .3 - (detras ? .5 : 0), z1 = z0 - l, A = asiento.piel(x, z0, 0).clone(), B = asiento.piel(x * 1.05, z1, 0).clone(), d = B.clone().sub(A).normalize(); let sube = 0;
    for (let k = 0; k <= 10; k++) { const p = A.clone().lerp(B, k / 10); for (const e of [-.05, 0, .05]) sube = Math.max(sube, asiento.piel(p.x + e, p.z, 0).y - p.y); }
    // plana contra el costado: el ancho de la cruz sigue la caída del lomo
    const f = asiento.piel(x + .08, (z0 + z1) / 2, 0).clone().sub(asiento.piel(x - .08, (z0 + z1) / 2, 0)).normalize(), n = new THREE.Vector3().crossVectors(d, f).normalize(); f.crossVectors(n, d).normalize(); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, d, new THREE.Vector3().crossVectors(f, d)));
    if (asiento.flanco) { /* en un caballo el costado cae a plomo: la vaina va de canto contra él, del borrén hacia el anca */ const a = V(s * (asiento.flanco + (i >> 1) * .05), -.17, -.13), e = V(0, -.3, -.95).normalize(); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, e.z, -e.y), e, V(1, 0, 0))); o.position.copy(a).addScaledVector(e, -caja.min.y); asiento.add(o); y.colgadas.push(casa); continue; }
    o.scale.setScalar(u); o.position.copy(A).addScaledVector(d, -caja.min.y); o.position.y += sube + .035 + Math.max(caja.max.z, -caja.min.z); o.position.multiplyScalar(u); asiento.add(o); y.colgadas.push(casa);
  }
  y.descuelga = () => { for (const c of y.colgadas ?? []) { c.o.position.copy(c.p); c.o.quaternion.copy(c.q); c.o.scale.copy(c.s); c.de.add(c.o); } y.colgadas = null; };
}
const PI_ = V(), PD = V(), Q0 = V(), puño = (mano, dedo, v) => { mano.getWorldPosition(v); if (dedo) v.lerp(dedo.getWorldPosition(Q0), .85); return v; };
