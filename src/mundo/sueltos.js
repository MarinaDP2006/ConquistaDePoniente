// Lo que no está clavado se mueve: barriles, cajas y cestos con su peso. Se empujan, se vuelcan, ruedan cuesta abajo, flotan, arden y se rompen, y a quien le venga encima uno rodando le duele.
// Cada cuerpo es rígido de verdad (masa, inercia y puntos de apoyo), pero solo se calcula mientras se mueve: quieto no cuesta nada.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materia } from '../cliente/nucleo/texturas.js';
import { son } from '../cliente/nucleo/audio.js';
import { llamas } from '../cliente/escenas/encargo.js';
import { MOVIL, GAFAS } from './recorte.js';
const { sin, cos, PI, hypot: H, max, min, abs, exp } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), azar = (a, b) => a + Math.random() * (b - a);
const caja = (w, h, d, x = 0, y = 0, z = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z).toNonIndexed(), torno = (l, n = 18) => new THREE.LatheGeometry(l.map(a => new THREE.Vector2(...a)), n).toNonIndexed();
/** m: kilos. r, h: radio y media altura. redondo: rueda. */
export const CLASE = {
  barril: { m: 34, r: .32, h: .45, redondo: true, vida: 70, hecho: () => ({ m: [torno([[0, -.41], [.25, -.41], [.25, -.45], [.27, -.45], [.315, -.16], [.33, 0], [.315, .16], [.27, .45], [.25, .45], [.25, .41], [0, .41]])], h: [[-.36, .286], [-.15, .322], [.15, .322], [.36, .286]].map(([y, r]) => torno([[r - .012, -.028], [r + .008, -.028], [r + .008, .028], [r - .012, .028]]).translate(0, y, 0)) }) },
  caja: { m: 26, r: .31, h: .3, vida: 45, hecho: () => ({ m: [caja(.54, .54, .54), ...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [caja(.07, .6, .07, a * .275, 0, b * .275), caja(.62, .07, .07, 0, a * .265, b * .275), caja(.07, .07, .62, a * .275, b * .265, 0)])), ...[-1, 1].map(a => caja(.6, .06, .02, 0, 0, a * .28, a * .76))], h: [-1, 1].flatMap(a => [-1, 1].map(b => caja(.09, .09, .012, a * .27, b * .26, .312))) }) },
  cesto: { m: 5, r: .27, h: .19, redondo: true, vida: 14, hecho: () => ({ l: [torno([[0, -.18], [.19, -.19], [.25, .02], [.27, .17], [.285, .19], [.27, .2], [.245, .17], [.225, .02], [.17, -.15], [0, -.15]], 20), new THREE.TorusGeometry(.24, .016, 6, 18, PI).translate(0, .17, 0).toNonIndexed()] }) },
  tabla: { m: 2, r: .05, h: .27, vida: 1e9, hecho: () => ({ m: [caja(.085, .54, .022)] }) },
};
let M; const telas = () => M ??= { m: new THREE.MeshStandardMaterial({ ...materia('tablas'), color: '#80603f', roughness: .95, metalness: 0 }), h: new THREE.MeshStandardMaterial({ color: '#3d3f42', roughness: .5, metalness: .8 }), l: new THREE.MeshStandardMaterial({ ...materia('lino'), color: '#a98a52', roughness: 1, metalness: 0 }) };
const PASO = 1 / 90, G = 9.8, T = V(), R = V(), N = V(0, 1, 0), J = V(), C = V(), A = V(), B = V(), D = V(), Q = new THREE.Quaternion(), QI = new THREE.Quaternion(), M4 = new THREE.Matrix4(), UNO = V(1, 1, 1), NADA = V(0, 0, 0);
class Cuerpo {
  constructor(k, x, y, z, ry = 0) {
    const c = CLASE[k]; Object.assign(this, { k, c, m: c.m, vida: c.vida, p: V(x, y + c.h, z), q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), v: V(), w: V(), duerme: true, quieto: 0, calor: 0, talla: 1, nodo: new THREE.Object3D() });
    // inercia de un cilindro o de un bloque, a lo largo y de través
    const { r, h, m } = c; this.iL = c.redondo ? .5 * m * r * r : m * (2 * r) ** 2 / 6; this.iT = c.redondo ? m * (3 * r * r + 4 * h * h) / 12 : m * ((2 * r) ** 2 + (2 * h) ** 2) / 12;
  }
  /** Eje largo en el mundo. */
  eje(o = A) { return o.set(0, 1, 0).applyQuaternion(this.q); }
  /** Inversa de la inercia aplicada a un vector del mundo. */
  inv(o) { QI.copy(this.q).invert(); o.applyQuaternion(QI); o.set(o.x / this.iT, o.y / this.iL, o.z / this.iT); return o.applyQuaternion(this.q); }
  /** Impulso (kg·m/s) en un punto del mundo. */
  impulso(j, en) { this.despierta(); this.v.addScaledVector(j, 1 / this.m); if (en) this.w.add(this.inv(B.copy(en).sub(this.p).cross(j))); const v = this.v.length(), w = this.w.length(); if (v > 13) this.v.multiplyScalar(13 / v); if (w > 16) this.w.multiplyScalar(16 / w); }
  despierta() { this.duerme = false; this.quieto = 0; }
  get tumbado() { return abs(this.eje().y) < .6; }
  /** Lo que levanta del suelo, según esté de pie o tumbado. */
  get alto() { const y = abs(this.eje().y); return this.c.h * y + this.c.r * Math.sqrt(max(0, 1 - y * y)); }
}
export class Sueltos {
  constructor(campo) {
    this.c = campo; this.l = []; this.tablas = []; this.mallas = {}; this.resto = 0; const z = campo.z, poco = MOVIL || GAFAS, n = poco ? 3 : 6;
    for (const [k, c] of Object.entries(CLASE)) for (const [mat, l] of Object.entries(c.hecho())) { const g = l.length > 1 ? mergeGeometries(l.map(q => { const o = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'uv']) o.setAttribute(a, q.attributes[a]); return o; })) : l[0], m = new THREE.InstancedMesh(g, telas()[mat], k === 'tabla' ? 28 : n * 2 + 2); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.name = 'suelto:' + k; z.escena.add(m); (this.mallas[k] ??= []).push(m); }
    for (const p of this.sitios(n)) for (const [i, k] of (p.i % 2 ? ['barril', 'barril', 'cesto'] : ['caja', 'barril', 'caja']).entries()) { const a = p.a + i * 2.1, x = p.x + sin(a) * (i ? .72 : 0), w = p.z + cos(a) * (i ? .72 : 0), y = z.suelo(x, w, p.y, .2), q = V(x, y, w); z.empuja(q, .4); if (H(q.x - x, q.z - w) > .3 || abs(y - p.y) > .25 || [0, 1, 2, 3, 4, 5].some(i => abs(z.suelo(q.x + sin(i * 1.047) * .42, q.z + cos(i * 1.047) * .42, y, .5) - z.suelo(q.x, q.z, y, .2)) > .07) || this.l.some(o => H(o.p.x - q.x, o.p.z - q.z) < .66)) continue; this.pon(k, q.x, z.suelo(q.x, q.z, y, .2), q.z, a); }
    this.pinta();
  }
  /** Rincones junto a un muro, lejos de puertas, de quien tiene su sitio y del camino de entrada. */
  sitios(n) {
    const c = this.c, z = c.z, R = c.rejilla, [ix, iz] = z.d.inicio, m = []; let s = 11; for (const ch of 'sueltos' + c.e.zona) s = s * 31 + ch.charCodeAt(0) >>> 0; const l = R.orden.filter(q => { const d = R.dist[q] * 1.6, a = R.ancho(q); return d > 7 && d < 60 && a >= 4 && a <= 6; }); if (!l.length) return m;
    const lejos = (p, q, d) => H(p.x - q.x, p.z - q.z) > d; for (let t = 0; t < 500 && m.length < n; t++) { s = s * 1664525 + 1013904223 >>> 0; const p = R.pos(l[(s >>> 8) % l.length]); if (!lejos(p, { x: ix, z: iz }, 5) || !m.every(q => lejos(p, q, 7)) || !z.puertas.every(q => lejos(p, q, (q.r ?? 2) + 2.6)) || c.npcs.some(k => !lejos(p, k.raiz.position, 2.6)) || (c.enseres?.l ?? []).some(x => !lejos(p, x.p, 2.4)) || z.establo && !lejos(p, z.establo.puerta, 6.5) || z.guaridas?.some(g => g.cartel && !lejos(p, g.cartel, 4))) continue; p.a = (s % 628) / 100; p.i = m.length; m.push(p); } return m;
  }
  pon(k, x, y, z, ry = 0) { const o = new Cuerpo(k, x, y, z, ry); this.c.z.escena.add(o.nodo); o.nodo.position.copy(o.p); o.nodo.quaternion.copy(o.q); (k === 'tabla' ? this.tablas : this.l).push(o); this.sucio = true; return o; }
  /** Puntos con los que se apoya. Un barril tumbado se apoya siempre en su generatriz más baja: por eso rueda liso. */
  apoyos(o) {
    const l = this.ap ??= Array.from({ length: 8 }, () => V()), { r, h, redondo } = o.c, a = o.eje(A); if (redondo) { D.copy(a).multiplyScalar(a.y).sub(N.set(0, 1, 0)); if (D.lengthSq() < 1e-4) D.set(1, 0, 0).applyQuaternion(o.q); D.normalize(); C.crossVectors(a, D); let i = 0; for (const s of [-1, 1]) for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) l[i++].copy(a).multiplyScalar(s * h).addScaledVector(D, u * r).addScaledVector(C, w * r); }
    else { const g = o.k === 'tabla' ? .011 : r; for (let i = 0; i < 8; i++) l[i].set(i & 1 ? r : -r, i & 2 ? h : -h, i & 4 ? g : -g).applyQuaternion(o.q); } return l;
  }
  paso(o, dt, sue) {
    const z = this.c.z, agua = z.d.agua ?? -1e9; o.v.y -= G * dt; o.p.addScaledVector(o.v, dt); const w = o.w.length(); if (w > 1e-4) { Q.setFromAxisAngle(D.copy(o.w).divideScalar(w), w * dt); o.q.premultiply(Q).normalize(); }
    if (o.p.y < agua + .1) { const hondo = min(1, (agua + .1 - o.p.y) / .5); o.v.y += (G + 9) * hondo * dt; const f = exp(-2.4 * dt); o.v.multiplyScalar(f); o.w.multiplyScalar(f); if (!o.moja) { o.moja = true; son.agua(); } }
    const l = this.apoyos(o); let toca = 0, sube = 0; for (let v = 0; v < 2; v++) for (const r of l) {
      const y = o.p.y + r.y, s = sue.y + sue.x * r.x + sue.z * r.z, d = s - y; if (d < 0) continue; if (!v) { toca++; sube = max(sube, d); } N.set(-sue.x, 1, -sue.z).normalize(); R.copy(r); C.crossVectors(o.w, R).add(o.v); const vn = C.dot(N); if (vn > 0) continue;
      T.crossVectors(R, N); o.inv(T).cross(R); const jn = -(1 + (vn < -1.2 ? .22 : 0)) * vn / (1 / o.m + max(0, T.dot(N))); if (!v && vn < -1.1) this.suena(o, -vn); this.da(o, J.copy(N).multiplyScalar(jn), R);
      C.crossVectors(o.w, R).add(o.v); C.addScaledVector(N, -C.dot(N)); const vt = C.length(); if (vt < 1e-4) continue; C.divideScalar(vt); T.crossVectors(R, C); o.inv(T).cross(R); this.da(o, J.copy(C).multiplyScalar(-min(vt / (1 / o.m + max(0, T.dot(C))), jn * .82 /* en adoquín y tierra el canto tropieza: por eso vuelca en vez de patinar */ + o.m * G * dt * .12)), R);
    }
    if (toca) { o.p.y += min(sube * .35, .05); const f = exp(-(o.k === 'tabla' ? 5 : o.c.redondo && o.tumbado ? .35 : 1.6) * dt); o.w.multiplyScalar(f); o.v.x *= exp(-.12 * dt); o.v.z *= exp(-.12 * dt); }
    return toca;
  }
  da(o, j, r) { o.v.addScaledVector(j, 1 / o.m); o.w.add(o.inv(B.crossVectors(r, j))); }
  /** Suelo e inclinación bajo un cuerpo: se mira una vez por fotograma. */
  suelo(o) { const z = this.c.z, y = o.p.y - o.alto, e = .22, f = (x, w) => z.suelo(x, w, y, .22), { x, z: w } = o.p, h = f(x, w), a = f(x + e, w), b = f(x - e, w), c = f(x, w + e), d = f(x, w - e), s = (p, q) => { const g = (p - q) / (2 * e); return abs(g) > 1.1 || abs(p - h) > .3 || abs(q - h) > .3 ? 0 : g; }; return { y: h, x: s(a, b), z: s(c, d) }; }
  muros(o) {
    const p = o.p, y = p.y - o.alto, r = o.tumbado ? min(.36, o.c.h) : o.c.r, a = T.set(p.x, y - .4, p.z); this.c.z.empuja(a, r, .4 + o.alto * 2); const x = a.x - p.x, z = a.z - p.z, L = H(x, z); if (L < 1e-4) return; p.x = a.x; p.z = a.z; const n = (o.v.x * x + o.v.z * z) / L; if (n < 0) { if (n < -1.4) { this.suena(o, -n); if (n < -7.5 && o.k !== 'tabla') { o.vida -= 30; if (o.vida <= 0) return this.rompe(o); } } o.v.x -= x / L * n * 1.3; o.v.z -= z / L * n * 1.3; o.w.multiplyScalar(.8); }
  }
  suena(o, v) { if (o.k === 'tabla' && v < 2) return; const t = performance.now(); if (t < (o.toc ?? 0)) return; o.toc = t + 130; son.leno?.({ k: min(1, v / 6) * (o.k === 'cesto' ? .35 : o.k === 'tabla' ? .4 : 1), hueco: o.k === 'barril', en: this.c.combate.oye(o.p) }); }
  /** Alguien topa con uno. `p`: sus pies; `vx, vz`: a qué va; `kg`: lo que pesa. Devuelve si ha tenido que ceder. */
  topa(p, vx, vz, { kg = 80, r = .3, cede = .55, alto = 1.6 } = {}) {
    let toca = false; for (const o of this.l) { const x = o.p.x - p.x, z = o.p.z - p.z, a = o.alto; if (abs(x) > 2 || abs(z) > 2 || o.p.y + a < p.y + .12 || o.p.y - a > p.y + alto) continue; let R2 = o.c.r + r; if (o.tumbado) { const e = o.eje(), k = abs(e.x * x + e.z * z) / (H(x, z) || 1); R2 = r + o.c.r + (o.c.h - o.c.r) * k * k; } const L = H(x, z); if (L >= R2) continue; const nx = L > 1e-3 ? x / L : 1, nz = L > 1e-3 ? z / L : 0, d = R2 - L, va = vx * nx + vz * nz, vb = o.v.x * nx + o.v.z * nz, c = o.m < 10 ? 0 : cede; p.x -= nx * d * c; p.z -= nz * d * c; o.p.x += nx * d * (1 - c); o.p.z += nz * d * (1 - c); toca ||= c > 0;
      const dv = va - vb; if (dv > .05) { const j = dv * (kg * o.m / (kg + o.m)) * (dv > 3 ? .85 : .5); /* corriendo se le da a la altura de la cadera y vuelca; andando se arrastra desde abajo */ o.impulso(J.set(nx * j, 0, nz * j), C.set(o.p.x - nx * o.c.r, min(o.p.y + a * (va > 3 ? .36 : -.35), p.y + 1), o.p.z - nz * o.c.r)); if (dv > 2.6) this.suena(o, dv); } else if (d > .01) o.despierta(); } return toca;
  }
  /** Un golpe de arma en arco. Devuelve a cuántos ha dado. */
  golpe(p, rumbo, al, ancho, n) { let c = 0; for (const o of [...this.l]) { const x = o.p.x - p.x, z = o.p.z - p.z, L = H(x, z); if (L > al + o.c.r * .6 || abs(o.p.y - p.y - .7) > 1.4) continue; const a = Math.atan2(x, z) - rumbo; if (abs(Math.atan2(sin(a), cos(a))) > ancho) continue; c++; this.hiere(o, n, x / (L || 1), z / (L || 1), n * 2.4); } return c; }
  hiere(o, n, x, z, f, en) { o.vida -= n; o.impulso(J.set(x, .28, z).multiplyScalar(min(f, 210) * min(1, o.m / 22)), en ?? C.set(o.p.x - x * o.c.r, o.p.y + o.alto * .5, o.p.z - z * o.c.r)); this.suena(o, 4 + n * .05); if (o.vida <= 0) this.rompe(o); }
  /** Una flecha que se clava: empuja lo suyo y se va con él. */
  flecha(P2, f) { for (const o of this.l) { T.copy(P2).sub(o.p); if (T.lengthSq() > .6) continue; T.applyQuaternion(QI.copy(o.q).invert()); if (abs(T.y) > o.c.h + .03 || (o.c.redondo ? H(T.x, T.z) : max(abs(T.x), abs(T.z))) > o.c.r + .03) continue; o.impulso(J.copy(f.v).multiplyScalar(f.tipo === 'lanza' ? .9 : .3), P2); this.suena(o, 3); o.vida -= f.n * .2; if (o.vida <= 0) { this.rompe(o); return null; } return o; } return undefined; }
  /** Onda: un dragón que se posa, un coletazo. */
  sacude(p, r, f, dano = 0) { for (const o of [...this.l, ...this.tablas]) { const x = o.p.x - p.x, z = o.p.z - p.z, L = H(x, z); if (L > r || abs(o.p.y - p.y) > r * 1.3) continue; const k = 1 - L / r; o.vida -= dano * k; if (o.vida <= 0) { this.rompe(o, x / (L || 1) * f * k, z / (L || 1) * f * k); continue; } o.impulso(J.set(x / (L || 1), .55, z / (L || 1)).multiplyScalar(f * k * o.m), C.set(o.p.x, o.p.y - o.alto * .5, o.p.z)); } }
  quema(b, dir, dt, { alcance = 1, cono = 1, dano = 1 } = {}) { for (const o of [...this.l]) { T.copy(o.p).sub(b); const L = T.length(); if (L > 62 * alcance || T.divideScalar(L || 1).dot(dir) < 1 - (L < 18 ? .2 : .055) * cono) continue; if (!o.arde && (o.calor += dt * dano) > (o.k === 'cesto' ? .15 : .4)) this.prende(o); if (L < 26) o.impulso(J.copy(dir).setY(.1).multiplyScalar(o.m * 7 * dt)); } }
  prende(o) { o.arde = 4.5; const g = o.k === 'cesto' ? .5 : .85; o.fuego = llamas(g); o.fuego.position.copy(o.p); this.c.z.escena.add(o.fuego); son.arde(); }
  rompe(o, vx = o.v.x, vz = o.v.z) {
    const i = this.l.indexOf(o); if (i < 0) return; this.l.splice(i, 1); for (const f of this.c.tiro?.clavadas ?? []) if (f.suelto === o) { f.suelto = null; this.c.tiro.cae(f); } o.nodo.removeFromParent(); o.fuego?.removeFromParent(); this.sucio = true; const en = this.c.combate.oye(o.p); son.astilla?.({ k: o.k === 'cesto' ? .4 : 1, en }); this.c.combate.polvo(o.p, 5);
    if (o.k !== 'cesto') for (let n = 0, m = o.k === 'barril' ? 7 : 6; n < m; n++) { const a = n / m * 2 * PI, t = this.pon('tabla', o.p.x + sin(a) * o.c.r * .7, o.p.y - .27, o.p.z + cos(a) * o.c.r * .7, a); t.v.set(vx * .6 + sin(a) * azar(.8, 2.4), azar(.8, 2.6), vz * .6 + cos(a) * azar(.8, 2.4)); t.w.set(azar(-7, 7), azar(-4, 4), azar(-7, 7)); t.duerme = false; t.queda = azar(9, 14); while (this.tablas.length > 28) this.quita(this.tablas[0]); }
    this.alRomper?.(o);
  }
  quita(t) { this.tablas.splice(this.tablas.indexOf(t), 1); t.nodo.removeFromParent(); this.sucio = true; }
  avanza(dt) {
    dt = min(dt, .1); const c = this.c, j = c.j, z = c.z, todos = [...this.l, ...this.tablas];
    // quien anda por ahí también los aparta; un caballo al galope, a coces
    if (j.monta?.tipo === 'caballo' && j.monta.v > .5) { const m = j.monta; for (const k of [.9, -.2]) this.topa(T0.set(m.p.x + sin(m.rumbo) * k, m.p.y, m.p.z + cos(m.rumbo) * k), sin(m.rumbo) * m.v, cos(m.rumbo) * m.v, { kg: 450, r: .45, cede: 0 }); }
    for (const d of c.drs ?? []) { if (d.p.distanceToSquared(j.p) > 6400) continue; if (d.modo === 'posado' || d.modo === 'espera' || d.enTierra) { if (!todos.some(o => H(o.p.x - d.p.x, o.p.z - d.p.z) < 14)) continue; for (const [b, r] of d.d.bultos()) for (const o of this.l) { const x = o.p.x - b.x, y = o.p.y - b.y, w = o.p.z - b.z, L = H(x, y, w), q = r + o.c.r; if (L < q && L > 1e-3) { o.despierta(); const k = H(x, w) || 1; o.p.x += x / k * (q - L); o.p.z += w / k * (q - L); o.v.x += x / k * 1.2; o.v.z += w / k * 1.2; } } continue; } const dy = d.p.y - j.p.y; if (dy > 14 || dy < -4) continue; for (const o of todos) { const x = o.p.x - d.p.x, w = o.p.z - d.p.z, L = H(x, w); if (L > 13 || L < .5) continue; const f = (1 - L / 13) ** 2 * 420 * dt * min(1, 1 - (dy - 6) / 8); if (f > 0) o.impulso(J.set(x / L * f, 0, w / L * f), C.set(o.p.x, o.p.y + o.alto * .6, o.p.z)); } }
    const cerca = this.l.filter(o => !o.duerme || (o.p.x - j.p.x) ** 2 + (o.p.z - j.p.z) ** 2 < 2500); if (cerca.length) for (const k of this.gentio()) { const q = k.p; for (const o of cerca) { const x = o.p.x - q.x, w = o.p.z - q.z; if (abs(x) > .75 || abs(w) > .75 || abs(o.p.y - q.y) > 1.3) continue; const L = H(x, w), n = o.c.r + .22, v = H(o.v.x, o.v.z), va = L ? -(o.v.x * x + o.v.z * w) / L : 0; if (L >= n + .06) continue; if (v > 2.6 && va > 1.8 && o.k !== 'cesto') this.arrolla(o, k, v); if (L < n) { o.despierta(); o.p.x += x / (L || 1) * (n - L); o.p.z += w / (L || 1) * (n - L); if (k.v > .3) { const f = min(1.2, k.v); o.v.x = max(abs(o.v.x), f) * Math.sign(x || 1) * abs(x / (L || 1)); o.v.z = max(abs(o.v.z), f) * Math.sign(w || 1) * abs(w / (L || 1)); } } } }
    let mueve = this.sucio; this.resto = min(this.resto + dt, PASO * 6); const n = Math.floor(this.resto / PASO); this.resto -= n * PASO;
    for (const o of todos) {
      if (o.queda != null && (o.queda -= dt) < 1) { o.talla = max(0, o.queda); mueve = true; if (o.queda <= 0) { this.quita(o); continue; } }
      if (o.arde) { o.arde -= dt; o.fuego.position.copy(o.p).y -= o.alto * .6; if (o.arde <= 0) { this.rompe(o); mueve = true; continue; } }
      if (o.duerme || !n) continue; mueve = true; const s = this.suelo(o); let toca = 0; for (let i = 0; i < n; i++) toca = this.paso(o, PASO, s) || toca; if (o.p.y < z.terr.y(o.p.x, o.p.z) - .4) { o.p.y = z.terr.y(o.p.x, o.p.z) + o.alto; o.v.y = 0; } this.muros(o); if (o.k !== 'tabla') for (const b of this.l) if (b !== o) this.par(o, b);
      if (toca && o.v.lengthSq() < .012 && o.w.lengthSq() < .05) { if ((o.quieto += dt) > .45) { o.duerme = true; o.v.copy(NADA); o.w.copy(NADA); } } else o.quieto = 0; if (o.moja && o.p.y < (z.d.agua ?? -1e9) + .3 && o.v.lengthSq() < .004) o.duerme = true;
    }
    if (mueve) this.pinta();
  }
  par(a, b) { const x = b.p.x - a.p.x, y = b.p.y - a.p.y, z = b.p.z - a.p.z, r = a.c.r + b.c.r + .02, L = H(x, y, z); if (L >= r || L < 1e-3) return; const nx = x / L, ny = y / L, nz = z / L, d = (r - L) / 2, dv = (a.v.x - b.v.x) * nx + (a.v.y - b.v.y) * ny + (a.v.z - b.v.z) * nz; a.p.x -= nx * d; a.p.z -= nz * d; b.p.x += nx * d; b.p.z += nz * d; b.despierta(); if (dv > 0) { const j = 1.25 * dv * a.m * b.m / (a.m + b.m); J.set(nx * j, ny * j, nz * j); C.copy(a.p).addScaledVector(T.set(nx, ny, nz), a.c.r); b.impulso(J, C); a.impulso(J.negate(), C); if (dv > 1.2) this.suena(a, dv); } }
  /** Todo el que pisa la plaza. */
  gentio() { const c = this.c, l = []; for (const k of c.gente?.l ?? []) { if (!k.raiz || k.tendido || !k.raiz.visible) continue; l.push({ k, p: k.raiz.position, v: k.vel ?? 0, de: 'gente' }); } for (const s of c.combate.enemigos) if (s.pie) l.push({ k: s, p: s.q, v: H(s.v?.x ?? 0, s.v?.z ?? 0), de: 'enemigo' }); for (const s of c.combate.aliados) if (s.pie) l.push({ k: s, p: s.q, v: H(s.v?.x ?? 0, s.v?.z ?? 0), de: 'aliado' }); return l; }
  arrolla(o, k, v) { const t = performance.now(); if (t < (k.k.arrolla_ ?? 0)) return; k.k.arrolla_ = t + 900; this.suena(o, v); if (k.de === 'gente') this.c.gente.peso?.empuja(k.k, o.v.x, o.v.z, v * .7, { cae: v > 4 }); else if (k.de === 'enemigo') { this.c.combate.dana(k.k, min(34, v * 5), o.p, { pesado: v > 5, arma: 'mazo' }); k.k.v?.addScaledVector(T.set(o.v.x, 0, o.v.z), .35); } o.v.x *= .45; o.v.z *= .45; }
  pinta() {
    this.sucio = false; for (const [k, ms] of Object.entries(this.mallas)) { let i = 0; for (const o of k === 'tabla' ? this.tablas : this.l) { if (o.k !== k) continue; o.nodo.position.copy(o.p); o.nodo.quaternion.copy(o.q); M4.compose(o.p, o.q, o.talla === 1 ? UNO : T.setScalar(max(.001, o.talla))); for (const m of ms) if (i < m.instanceMatrix.count) m.setMatrixAt(i, M4); i++; } for (const m of ms) { m.count = min(i, m.instanceMatrix.count); m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } }
  }
}
const T0 = V();
