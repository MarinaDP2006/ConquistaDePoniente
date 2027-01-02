// Caballos: el modelo `models/caballo.glb` (CC0, ver CREDITOS.md) con sus animaciones de parado, pacer, andar, trotar y correr. Aquí se decide cuál toca según la velocidad,
// se le pone el pelaje y los arreos, y los cascos se ajustan al suelo que haya debajo.
import { sombraJusta } from './recorte.js';
import * as THREE from 'three';
import { traeModelo, Mezcla } from './modelo.js';
const { sin, cos, max, min, abs, hypot: H, atan2, sqrt, PI } = Math, SS = THREE.MathUtils.smoothstep, L1 = THREE.MathUtils.lerp, am = THREE.MathUtils.damp, C = new THREE.Color(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Capas: pelo, vientre, extremos (patas, hocico) y crin. `calza`: blancas. */
export const PELAJES = {
  castano: { pelo: '#3f2416', vientre: '#523520', cabos: '#17100c', crin: '#120d0a', lucero: 1 },
  alazan: { pelo: '#5b3019', vientre: '#704a2c', cabos: '#452412', crin: '#7a4c2a', calza: 1, lucero: 1 },
  negro: { pelo: '#15120f', vientre: '#1c1815', cabos: '#0c0a09', crin: '#0a0908' },
  tordo: { pelo: '#6d6c6b', vientre: '#8b8985', cabos: '#2c2b2c', crin: '#c3c0b8', rueda: 1 },
  blanco: { pelo: '#aaa59b', vientre: '#b5b0a6', cabos: '#8f887e', crin: '#dcd8cf' },
  bayo: { pelo: '#7d6038', vientre: '#957a50', cabos: '#241a12', crin: '#1c140e', lucero: 1 },
};
/** Qué montan en cada casa, por delante la del señor. */
export const CUADRA = { stark: ['tordo', 'negro', 'castano'], lannister: ['alazan', 'blanco', 'bayo'], baratheon: ['negro', 'castano', 'bayo'], tyrell: ['blanco', 'castano', 'alazan'], martell: ['bayo', 'alazan', 'castano'], greyjoy: ['negro', 'tordo', 'castano'], arryn: ['blanco', 'tordo', 'bayo'], tully: ['castano', 'bayo', 'tordo'], targaryen: ['negro', 'blanco', 'castano'] };
// ---------- el modelo, una sola vez para todos
const MODELO = await traeModelo(`${import.meta.env.BASE_URL}models/caballo.glb`), PELO = await MODELO.foto('pelo', true), RELIEVE = await MODELO.foto('relieve'), HEBRA = await MODELO.foto('hebra', true);
const ORDEN = MODELO.huesos.map(h => h.k), PADRE = {}, R = {}; for (const { k, padre, p } of MODELO.huesos) { PADRE[k] = padre; R[k] = p.map((v, i) => v + (R[padre]?.[i] ?? 0)); }
const PATAS = ['ti', 'td', 'di', 'dd'].map((n, i) => [n, i % 2 ? -1 : 1, i > 1, [0, 1, 2, 3].map(j => R[n + j])]), NUM = Object.fromEntries(ORDEN.map((k, i) => [k, i]));
// ---------- pelaje
const mez = (a, b, k) => a.lerp(C.set(b), min(1, max(0, k))), hechas = new Map(), FONDO = .42, FONDO_CRIN = .3; /* lo clara que es, de media, cada foto: el color del pelaje cuenta con ello */
/** La misma malla para todos; cada pelaje solo pone su color en cada punto. */
function talla(q) {
  if (hechas.has(q)) return hechas.get(q); const c = PELAJES[q] ?? PELAJES.castano, o = {};
  for (const [k, g] of Object.entries(MODELO.mallas)) { const n = new THREE.BufferGeometry(), P = g.attributes.position, N = g.attributes.normal, K = new Float32Array(P.count * 3), T = new THREE.Color(); for (const a in g.attributes) n.setAttribute(a, g.attributes[a]); n.setIndex(g.index);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (k === 'crin') mez(T.set(c.crin), c.pelo, .12).multiplyScalar(1 / FONDO_CRIN);
      else if (k === 'ojo') T.set('#0b0705');
      else { const pata = y < .85 && abs(z) < .95, trasera = z < 0; mez(T.set(c.pelo), c.vientre, SS(-N.getY(i), .1, .8) * (pata ? 0 : 1)); if (c.rueda) { const m = sin(z * 21 + y * 9) * cos(y * 24 - z * 7 + x * 9); if (m > .3 && y > .95) mez(T, '#c9c7c2', (m - .3) * .8); }
        if (pata) mez(T, c.cabos, 1 - SS(y, .36, .74)); if (z > 1.3) mez(T, c.cabos, SS(z - y * .55, .78, 1) * .85); if (c.lucero && z > 1.24 && N.getZ(i) + N.getY(i) * .4 > .45) mez(T, '#d9d2c4', (1 - SS(abs(x), .022, .05)) * SS(y, 1.33, 1.42) * .9);
        if (pata && c.calza && (trasera || x > 0)) mez(T, '#cfc8bb', 1 - SS(y, .3, .36)); if (y < .1) mez(T, '#2a211a', 1 - SS(y, .06, .09)); T.multiplyScalar(1 / FONDO); }
      K[i * 3] = T.r; K[i * 3 + 1] = T.g; K[i * 3 + 2] = T.b; }
    n.setAttribute('color', new THREE.BufferAttribute(K, 3)); n.boundingSphere = new THREE.Sphere(V(0, 1, .1), 2.4); o[k] = n; }
  hechas.set(q, o); return o;
}
const PIELES = { piel: new THREE.MeshStandardMaterial({ name: 'pelo de caballo', vertexColors: true, map: PELO, normalMap: RELIEVE, roughness: .72 }), crin: new THREE.MeshStandardMaterial({ name: 'crin', vertexColors: true, map: HEBRA, roughness: .68, alphaTest: .45, side: THREE.DoubleSide }), ojo: new THREE.MeshStandardMaterial({ name: 'ojo de caballo', vertexColors: true, roughness: .12 }) };
// ---------- arreos
const cuero = new THREE.MeshStandardMaterial({ color: '#3a2114', roughness: .62 }), cueroO = new THREE.MeshStandardMaterial({ color: '#1d130d', roughness: .55 }), hierro = new THREE.MeshStandardMaterial({ color: '#8f8b84', roughness: .35, metalness: .9 });
/** El tronco medido en la propia malla: a cada `z`, lo que hay del eje a la piel en cada ángulo (0 arriba, PI abajo). De aquí salen la silla, la cincha y dónde caen las rodillas. */
const EJE_Y = 1.25, Z0 = -.88, DZ = .04, NZ = 44, NA = 32, TORSO = (() => { const g = MODELO.mallas.piel, P = g.attributes.position, I = g.index.array, t = new Float32Array(NZ * (NA + 1)); const A = [V(), V(), V()];
  for (let n = 0; n < I.length; n += 3) { for (let j = 0; j < 3; j++) A[j].fromBufferAttribute(P, I[n + j]); const za = min(A[0].z, A[1].z, A[2].z), zb = max(A[0].z, A[1].z, A[2].z);
    for (let k = max(0, Math.ceil((za - Z0) / DZ)); k < NZ && Z0 + k * DZ <= zb; k++) { const z = Z0 + k * DZ, c = []; for (let j = 0; j < 3; j++) { const a = A[j], b = A[(j + 1) % 3]; if ((a.z <= z) !== (b.z <= z)) { const u = (z - a.z) / (b.z - a.z); c.push([L1(a.x, b.x, u), L1(a.y, b.y, u) - EJE_Y]); } } if (c.length < 2 || c[0][0] + c[1][0] < -.002) continue;
      for (let q = 0; q <= 6; q++) { const x = max(0, L1(c[0][0], c[1][0], q / 6)), y = L1(c[0][1], c[1][1], q / 6), r = H(x, y), f = atan2(x, y) / PI * NA, tope = z > .75 ? .5 : .46; if (r > tope || f > NA * .62 && r > .36) continue; /* patas y cuello no cuentan */ for (const i of [Math.floor(f), Math.ceil(f)]) { const o = k * (NA + 1) + i; if (abs(i - f) < .75 && r > t[o]) t[o] = r; } } } }
  for (let p = 0; p < 40; p++) { let falta = 0; for (let k = 0; k < NZ; k++) for (let i = 0; i <= NA; i++) { const o = k * (NA + 1) + i; if (t[o]) continue; falta++; let s = 0, m = 0; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const kk = k + a, ii = i + b; if (kk >= 0 && kk < NZ && ii >= 0 && ii <= NA && t[kk * (NA + 1) + ii]) { s += t[kk * (NA + 1) + ii]; m++; } } if (m) t[o] = s / m; } if (!falta) break; }
  const s = t.slice(); for (let k = 1; k + 1 < NZ; k++) for (let i = 0; i <= NA; i++) { const o = k * (NA + 1) + i; s[o] = max(t[o], (t[o - NA - 1] + t[o] * 2 + t[o + NA + 1]) / 4); } return s; })();
const radio = (t, z) => { const f = min(NA, abs(t) / PI * NA), i = min(NA - 1, Math.floor(f)), g = min(NZ - 1.001, max(0, (z - Z0) / DZ)), k = Math.floor(g), T = (a, b) => TORSO[a * (NA + 1) + b]; return L1(L1(T(k, i), T(k, i + 1), f - i), L1(T(k + 1, i), T(k + 1, i + 1), f - i), g - k); };
/** Punto de la piel a `t` radianes de la línea del lomo, con `alza` de más. */
const enPiel = (t, z, alza = 0) => { const r = radio(t, z) + alza; return V(sin(t) * r, EJE_Y + cos(t) * r, z); };
/** El mismo punto, buscado por lo que se aparta del espinazo; pasado el flanco, cae a plomo. */
function lomoEn(x, z, alza = 0) { const X = abs(x), s = x < 0 ? -1 : 1; let a = 0, b = PI * .52; if (enPiel(b, z, alza).x < X) { const p = enPiel(b, z, alza); p.y -= (X - p.x) * 3.2; p.x = x; return p; } for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (enPiel(m, z, alza).x < X) a = m; else b = m; } const p = enPiel(b, z, alza); p.x = s * X; return p; }
/** Tira pegada al tronco a la altura `z(t)`, por el ángulo t. */
function manta(z0, z1, a0, alza, mat, filo) { const P = [], U = [], I = [], n = 26, m = 10; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const v = i / m, z = L1(z0, z1, v), t = (j / n * 2 - 1) * a0(v); const p = enPiel(t, z, alza); P.push(p.x, p.y, p.z); U.push(j / n, v); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const M = new THREE.Mesh(g, mat); M.castShadow = M.receiveShadow = true; if (filo) { const o = [], pn = (i, j) => new THREE.Vector3().fromArray(P, (i * (n + 1) + j) * 3); for (let j = 0; j <= n; j++) o.push(pn(0, j)); for (let i = 1; i <= m; i++) o.push(pn(i, n)); for (let j = n - 1; j >= 0; j--) o.push(pn(m, j)); for (let i = m - 1; i > 0; i--) o.push(pn(i, 0)); const f = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(o, true, 'catmullrom', .1), 120, .009, 5, true), filo); f.castShadow = true; M.add(f); } return M; }
/** Correa: lo que mide la piel en el plano que pasa por `p` con normal `n`, en `m` puntos, empezando por el lado `u`. */
function corte(p, n, u, alza = .006, m = 28, lejos = .5) { n.normalize(); u.addScaledVector(n, -u.dot(n)).normalize(); const w = V().crossVectors(n, u), g = MODELO.mallas.piel, P = g.attributes.position, I = g.index.array, r = new Float32Array(m), A = [V(), V(), V()], d = [0, 0, 0], c = V();
  for (let i = 0; i < I.length; i += 3) { for (let j = 0; j < 3; j++) d[j] = A[j].fromBufferAttribute(P, I[i + j]).sub(p).dot(n); if (d[0] > 0 === d[1] > 0 && d[1] > 0 === d[2] > 0) continue; const l = []; for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; if (d[j] > 0 !== d[k] > 0) l.push(A[j].clone().lerp(A[k], d[j] / (d[j] - d[k]))); } for (let q = 0; q <= 8; q++) { c.lerpVectors(l[0], l[1], q / 8); const x = c.dot(u), y = c.dot(w), R_ = H(x, y); if (R_ > lejos) continue; const o = (Math.round(atan2(y, x) / 2 / PI * m) + m) % m; r[o] = max(r[o], R_); } }
  const s = Array.from(r, (v, i) => v || (r[(i + 1) % m] + r[(i + m - 1) % m]) / 2); return s.map((v, i) => { const k = i / m * 2 * PI, q = max(v, (s[(i + 1) % m] + s[(i + m - 1) % m]) / 2) + alza; return p.clone().addScaledVector(u, cos(k) * q).addScaledVector(w, sin(k) * q); }); }
const tubo = (l, r, mat, n = 18, cierra = false) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map(p => p.isVector3 ? p : V(...p)), cierra), n, r, 6, cierra), mat); m.castShadow = true; return m; };
function silla(color, borde) {
  const g = new THREE.Group(), pa = new THREE.MeshStandardMaterial({ color, roughness: .95, side: THREE.DoubleSide }), fi = new THREE.MeshStandardMaterial({ color: borde, roughness: .5, metalness: .45 }), cu = cuero.clone(); cu.side = THREE.DoubleSide; const z = .1;
  g.add(manta(-.46, .47, v => 1.62 + .1 * sin(v * PI), .016, pa, fi), manta(-.2, .4, v => .62 + .82 * SS(v, .12, .5) * (1 - SS(v, .8, 1) * .35), .034, cu, cueroO));
  // asiento hundido entre el arzón y el borrén
  { const P = [], I = [], n = 14, m = 16; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const v = i / m, u = j / n * 2 - 1, zz = -.27 + v * .6, an = .16 + .055 * sin((1 - v) * PI * .8), b = lomoEn(0, zz).y + .045, alto = .135 * SS(1 - v, .72, 1) + .115 * SS(v, .8, 1) + .012; P.push(u * an, b + alto * (1 - u * u * .55) - u * u * .055, zz - (1 - v < .28 ? 0 : 0)); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); const M = new THREE.Mesh(q, cu); M.castShadow = true; g.add(M); }
  const yA = lomoEn(0, .33).y, yB = lomoEn(0, -.27).y; g.add(tubo([[-.17, yA + .01, .32], [-.1, yA + .13, .34], [0, yA + .175, .35], [.1, yA + .13, .34], [.17, yA + .01, .32]], .017, fi), tubo([[-.2, yB + .02, -.25], [-.13, yB + .15, -.28], [0, yB + .195, -.295], [.13, yB + .15, -.28], [.2, yB + .02, -.25]], .017, fi));
  // cincha, ceñida a la piel
  const cinta = (z, a, alza, an) => { const m = manta(z - an, z + an, () => a, alza, cu); g.add(m); }; cinta(.2, PI, .014, .035);
  g.add(tubo([-.34, -.45, -.56, -.67, -.76, -.83].map(q => enPiel(0, q, .02)), .012, cueroO)); // grupera
  return g;
}
/** El petral rodea el pecho y los hombros, que se mueven con las manos: lleva los mismos huesos que la piel que toca. */
let petral = null;
function pechera() { if (petral) return petral; const l = corte(V(0, 1.2, .5), V(0, 1, .1), V(1, 0, 0), .016, 36), ad = l.slice(1, 18).some(q => q.z > .7) ? l.slice(1, 18) : l.slice(19), s = ad[0].x > 0 ? 1 : -1, li = ad.map((q, i) => i && i + 1 < ad.length ? q.clone().multiplyScalar(2).add(ad[i - 1]).add(ad[i + 1]).divideScalar(4) : q), g = tubo([enPiel(s * 1.2, .3, .03), ...li.filter(q => q.z > .5), enPiel(-s * 1.2, .3, .03)], .014, cueroO, 64).geometry;
  const P = MODELO.mallas.piel.attributes, p = g.attributes.position, I = new Uint16Array(p.count * 4), W = new Float32Array(p.count * 4); const n = p.count / 7, w = Array.from({ length: n }, (_, c) => { const s = new Float32Array(ORDEN.length); for (let j = 0; j < P.position.count; j++) { const d = (P.position.getX(j) - p.getX(c * 7)) ** 2 + (P.position.getY(j) - p.getY(c * 7)) ** 2 + (P.position.getZ(j) - p.getZ(c * 7)) ** 2; if (d < .012) for (let q = 0; q < 4; q++) s[P.skinIndex.array[j * 4 + q]] += P.skinWeight.array[j * 4 + q] * (.012 - d) ** 2; } return s; });
  for (let i = 0; i < p.count; i++) { const c = Math.floor(i / 7), s = new Float32Array(ORDEN.length); for (let k = -2; k <= 2; k++) { const l = w[min(n - 1, max(0, c + k))]; for (let q = 0; q < s.length; q++) s[q] += l[q]; } const o = ORDEN.map((_, q) => q).sort((a, b) => s[b] - s[a]).slice(0, 4), T = o.reduce((a, q) => a + s[q], 0) || 1; o.forEach((q, j) => { I[i * 4 + j] = q; W[i * 4 + j] = s[q] / T; }); }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.boundingSphere = new THREE.Sphere(V(0, 1, .1), 2.4); return petral = g; }
/** De la nuca al belfo: por aquí se ponen la muserola, el ahogadero, las carrilleras y el bocado. */
const NUCA = V(0, 1.665, 1.325), BELFO = V(0, 1.27, 1.525), EJE_C = BELFO.clone().sub(NUCA).normalize(), anillo = (k, alza, gira = 0) => corte(NUCA.clone().lerp(BELFO, k), EJE_C.clone().applyAxisAngle(V(1, 0, 0), gira), V(1, 0, 0), alza, 28, .19), CARRILLO = [.14, .28, .44, .6, .8].map((k, i) => anillo(k, .01, i ? 0 : .3)), BOCADO = CARRILLO[4][0].clone();
function cabezada(borde) { const g = new THREE.Group(), fi = new THREE.MeshStandardMaterial({ color: borde, roughness: .4, metalness: .7 }); g.add(tubo(anillo(.6, .007), .0085, cueroO, 48, true), tubo(CARRILLO[0], .0085, cueroO, 48, true));
  for (const s of [-1, 1]) { const l = CARRILLO.map(a => { const q = a[0].clone(); q.x = abs(q.x) * s; return q; }); g.add(tubo(l, .0085, cueroO)); const a = new THREE.Mesh(new THREE.TorusGeometry(.028, .006, 6, 16), hierro); a.position.copy(l[4]); a.rotation.y = PI / 2; g.add(a); const b = new THREE.Mesh(new THREE.SphereGeometry(.016, 8, 6), fi); b.position.copy(l[1]); g.add(b); }
  g.position.set(...R.cabeza.map(v => -v)); return g; }
/** Estribo con su ación: se cuelga del pie de quien monta, esté donde esté. */
function estribo() { const g = new THREE.Group(), m = tubo([[-.055, 0, 0], [-.062, .05, 0], [-.03, .125, 0], [0, .14, 0], [.03, .125, 0], [.062, .05, 0], [.055, 0, 0], [0, -.006, 0]], .007, hierro, 30, true), s = new THREE.Mesh(new THREE.BoxGeometry(.11, .012, .05), hierro), a = new THREE.Mesh(new THREE.BoxGeometry(.026, 1, .006), cueroO); s.castShadow = a.castShadow = true; g.add(m, s); return { g, a }; }
/** Lo que avanza en un ciclo cada animación. La cadencia sale de la velocidad, así que los cascos no resbalan. */
const METROS = { andar: 1.8, trotar: 2.9, correr: 5 }, { parado, pacer, andar, trotar, correr } = MODELO.clips, PLIEGA = { true: [-.18, .95, 0], false: [-.62, 1.15, -.95] };
export class Caballo {
  /** `pelaje`: clave de PELAJES. `arreos`: { color, borde } o null, en pelo. */
  constructor(pelaje = 'castano', arreos = null, talla_ = 1) {
    this.raiz = new THREE.Group(); this.raiz.name = 'caballo'; this.raiz.scale.setScalar(talla_); this.tam = talla_; this.v = 0; this.giro = 0; this.fase = Math.random(); this.t = Math.random() * 60; this.g = 0; this.pace = 0; this.salta = 0; this.miraA = 0; this.cota = null;
    const b = this.b = {}; for (const k of ORDEN) { const q = b[k] = new THREE.Bone(), p = PADRE[k], [x, y, z] = R[k], o = p ? R[p] : [0, 0, 0]; q.position.set(x - o[0], y - o[1], z - o[2]); q.name = k; (p ? b[p] : this.raiz).add(q); }
    const T = talla(pelaje), m = this.piel = new THREE.SkinnedMesh(T.piel, PIELES.piel); this.mezcla = new Mezcla(b); this.raiz.add(m); this.raiz.updateMatrixWorld(true); m.bind(new THREE.Skeleton(ORDEN.map(k => b[k]))); m.castShadow = m.receiveShadow = true;
    this.crin = new THREE.SkinnedMesh(T.crin, PIELES.crin); this.crin.castShadow = this.crin.receiveShadow = true; const ojo = new THREE.SkinnedMesh(T.ojo, PIELES.ojo); for (const o of [this.crin, ojo]) { this.raiz.add(o); o.bind(m.skeleton, m.bindMatrix); }
    if (arreos) { const s = this.silla = silla(arreos.color, arreos.borde); s.position.set(...R.cuerpo.map(v => -v)); b.cuerpo.add(s); b.cabeza.add(cabezada(arreos.borde)); const pe = new THREE.SkinnedMesh(pechera(), cueroO); pe.castShadow = true; this.raiz.add(pe); pe.bind(m.skeleton, m.bindMatrix);
      const Y1 = lomoEn(0, .02).y + .062, a = this.asiento = new THREE.Group(); a.position.set(0, lomoEn(0, .02).y + .062 - R.cuerpo[1], .02); b.cuerpo.add(a); a.piel = (x, z, al = 0) => { const p = lomoEn(x, z + .02, .045 + al); p.y -= lomoEn(0, .02).y + .062; p.z = z; return p; }; a.flanco = .335; a.lejos = (x, y, z) => { const X = abs(x), Y = y + Y1 - EJE_Y; return H(X, Y) - radio(atan2(X, Y), z + .02) - .022; };
      this.est = [1, -1].map(l => { const e = estribo(); a.add(e.g, e.a); e.l = l; return e; }); a.riendas = this.riendas(); sombraJusta(s, .34); sombraJusta(b.cabeza, .34); sombraJusta(a, .34); }
  }
  /** Dos tiras del bocado a los puños (o al arzón, si no las lleva nadie), con su comba. */
  riendas() { const N = 14, ms = [1, -1].map(s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((N + 1) * 4 * 3), 3)); const I = []; for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; I.push(a, b, a + 4, b, b + 4, a + 4); } g.setIndex(I); const m = new THREE.Mesh(g, cueroO); m.frustumCulled = false; m.castShadow = true; this.raiz.add(m); return { m, s }; }), A = V(), B = V(), P = V();
    const o = { a: this.asiento, l: ms, manos: null, tensa: (i, d) => { this.raiz.updateMatrixWorld(true); for (const { m, s } of ms) { const mano = (o.manos ? s > 0 ? o.manos.i : o.manos.d : null) ?? (s > 0 ? i : d); this.raiz.worldToLocal(this.b.cabeza.localToWorld(A.set(s * abs(BOCADO.x), BOCADO.y - R.cabeza[1], BOCADO.z - R.cabeza[2]))); if (mano) this.raiz.worldToLocal(B.copy(mano)); else this.raiz.worldToLocal(this.b.cuerpo.localToWorld(B.set(s * .06, 1.74 - R.cuerpo[1], .4))); const p = m.geometry.attributes.position, c = (mano ? .07 : .16) + .02 * sin(this.t * 3 + s); for (let k = 0; k <= N; k++) { const u = k / N; P.lerpVectors(A, B, u); const q = 4 * u * (1 - u); P.y -= q * c; P.x += s * q * .1; /* rodea el cuello */ for (let j = 0; j < 4; j++) p.setXYZ(k * 4 + j, P.x + (j === 0 ? .004 : j === 2 ? -.004 : 0), P.y + (j === 1 ? .012 : j === 3 ? -.012 : 0), P.z); } p.needsUpdate = true; m.geometry.computeVertexNormals(); } } }; return o; }
  /** Los estribos van al pie de quien monta. */
  calza(y) { if (!this.est) return; for (const e of this.est) { let p; if (y?.h?.LeftFoot) { const f = y.h[e.l > 0 ? 'LeftFoot' : 'RightFoot'], t = y.h[e.l > 0 ? 'LeftToeBase' : 'RightToeBase'] ?? f; p = f.getWorldPosition(V()).lerp(t.getWorldPosition(V()), .72); this.asiento.worldToLocal(p); p.y -= .035; } else p = V(e.l * .335, -.7, .07); e.g.position.copy(p); e.g.rotation.y = 0; const o = this.asiento.piel(e.l * .235, .06, .01), d = p.clone().setY(p.y + .14); e.a.position.copy(o).add(d).multiplyScalar(.5); e.a.scale.y = o.distanceTo(d); e.a.quaternion.setFromUnitVectors(V(0, 1, 0), o.sub(d).normalize()); } }
  /** Un cuadro. `this.v` m/s; `this.giro` rad/s; `cota(x, z)`: suelo bajo cada casco, en mundo. */
  anima(dt) {
    const v = (this.va = am(this.va ?? this.v, this.v, 6, dt)) / this.tam, b = this.b, M = this.mezcla.vacia(); this.t += dt; const t = this.t, m = this.m = SS(v, .05, .6), tr = SS(v, 2.1, 3), co = SS(v, 5.4, 7.2), quieto = 1 - m, sa = this.salta, p = this.pace * quieto;
    // cada animación, con su peso; y el ciclo avanza lo que se anda, así que el casco se queda donde pisa
    const W = [[andar, m * (1 - tr)], [trotar, m * tr * (1 - co)], [correr, m * co]], L = L1(L1(METROS.andar, METROS.trotar, tr), METROS.correr, co); if (v > .05) this.fase = (this.fase + dt * v / L) % 1; const f = this.fase;
    if (quieto - p > .001) parado.suma(M, t / parado.dura % 1, quieto - p); if (p > .001) pacer.suma(M, t / pacer.dura % 1, p); for (const [c, w] of W) if (w > .001) c.suma(M, f, w); M.aplica(); this.hace = quieto > .5 ? p > .5 ? 'pacer' : 'parado' : co > .5 ? 'correr' : tr > .5 ? 'trotar' : 'andar';
    // por encima: la curva, a quién mira y el salto
    const lad = this.lad = am(this.lad ?? 0, this.giro * .3 + this.miraA * .45, 5, dt); this.cae = am(this.cae ?? 0, -this.giro * min(1, v / 8) * .16, 5, dt); b.cuerpo.rotateZ(this.cae); if (sa) b.cuerpo.rotateX(-sa * .22); b.cuello.rotateY(lad); b.cuello2.rotateY(lad * .8); b.cabeza.rotateY(lad * .6);
    const cr = cos(this.raiz.rotation.y), sr = sin(this.raiz.rotation.y), e = this.des ??= [0, 0, 0, 0];
    PATAS.forEach(([n, s, D, J], i) => { if (this.cota) { b.cuerpo.updateMatrix(); const P = this.menudillo(n).applyMatrix4(b.cuerpo.matrix), lx = P.x * this.tam, lz = P.z * this.tam, h = this.cota(this.raiz.position.x + cr * lx + sr * lz, this.raiz.position.z - sr * lx + cr * lz); if (h != null) e[i] = am(e[i], max(-.35, min(.35, (h - this.raiz.position.y) / this.tam)), 14, dt); }
      const y = e[i] * (1 - sa) + sa * (D ? .34 : .2); if (abs(y) > .003) this.pata(n, D, J, y, sa * (D ? .16 : -.34), sa * (D ? 1.1 : .5)); });
  }
  /** Dónde está el menudillo ahora mismo, en el tronco. */
  menudillo(n) { const b = this.b, q = this.q_ ??= V(); q.copy(b[n + 3].position); for (const i of [2, 1, 0]) q.applyQuaternion(b[n + i].quaternion).add(b[n + i].position); return q; }
  /** Sube (o baja) `y` metros el casco respecto a la animación, doblando la pata lo justo: escalones, cuestas y el salto. */
  pata(n, D, J, y, z, dobla) {
    const b = this.b, h = b[n + 0], q = this.menudillo(n).sub(h.position), pi = h.rotation.x + b[n + 1].rotation.x + b[n + 2].rotation.x + b[n + 3].rotation.x, lat = h.rotation.z, k = PLIEGA[D], S = (this.seg ??= {})[D] ??= [1, 2, 3].map(i => [J[i][1] - J[i - 1][1], J[i][2] - J[i - 1][2]]); q.y = min(-.35, q.y + y); q.z += z;
    const D0 = H(q.y, q.z), llega = f => { let a = 0, y = 0, z = 0; for (let i = 0; i < 3; i++) { a += k[i] * f; const c = cos(a), e = sin(a); y += S[i][0] * c - S[i][1] * e; z += S[i][0] * e + S[i][1] * c; } return [H(y, z), atan2(z, -y)]; };
    let a = -.2, c = 1.9; for (let i = 0; i < 14; i++) { const f = (a + c) / 2; if (llega(f)[0] > D0) a = f; else c = f; } const f = (a + c) / 2, an = -(atan2(q.z, -q.y) - llega(f)[1]); h.rotation.set(an + k[0] * f, 0, lat); b[n + 1].rotation.set(k[1] * f, 0, 0); b[n + 2].rotation.set(k[2] * f, 0, 0); b[n + 3].rotation.set(pi - an - (k[0] + k[1] + k[2]) * f + dobla, 0, 0);
  }
  quita() { this.raiz.removeFromParent(); this.piel.skeleton.dispose(); }
}
