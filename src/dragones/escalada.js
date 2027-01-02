// Subir a la silla y bajar de ella. Donde el ala está empinada se trepa con manos y botas agarradas a la piel de verdad; por el lomo se camina agachado,
// y al llegar se coge el arzón, se pasa la pierna por encima y se sienta uno. Cada apoyo se clava en un triángulo de la malla: si el dragón respira, va con él.
import * as THREE from 'three';
import { estira, girar } from '../personajes/clips.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), s = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp, UP = V(0, 1, 0), Q1 = new THREE.Quaternion(), M4 = new THREE.Matrix4(), PASO = 1.15, MONTA = .9, SENTADO = .53;

/** El trozo de piel por el que se sube: los triángulos cercanos al camino, para saber dónde se pone cada mano. */
class Piel {
  constructor(D, C, largo) {
    const pts = []; for (let i = 0, n = Math.ceil(largo / .4); i <= n; i++) pts.push(C.getPointAt(i / n)); this.m = []; D.raiz.updateMatrixWorld(true); const p = V();
    D.raiz.traverse(o => {
      if (!o.isSkinnedMesh || !o.visible) return; const g = o.geometry, n = g.attributes.position.count, r = { o, H: [], I: g.attributes.skinIndex, W: g.attributes.skinWeight, P: g.attributes.position, tri: [], v: new Map() }, cerca = new Uint8Array(n); this.huesos(r);
      for (let i = 0; i < n; i++) { this.lleva(r, i, p); for (const q of pts) if (q.distanceToSquared(p) < 1.5) { cerca[i] = 1; break; } }
      const ix = g.index, T = ix ? ix.count : n; for (let t = 0; t < T; t += 3) { const a = ix ? ix.getX(t) : t, b = ix ? ix.getX(t + 1) : t + 1, c = ix ? ix.getX(t + 2) : t + 2; if (cerca[a] && cerca[b] && cerca[c]) { r.tri.push(a, b, c); for (const v of [a, b, c]) if (!r.v.has(v)) r.v.set(v, V()); } } if (r.tri.length) this.m.push(r);
    });
  }
  huesos(r) { r.o.skeleton.bones.forEach((b, i) => (r.H[i] ??= new THREE.Matrix4()).multiplyMatrices(b.matrixWorld, r.o.skeleton.boneInverses[i]).multiply(r.o.bindMatrix)); }
  /** Dónde está ahora mismo el vértice `i`. */
  lleva(r, i, v) { const a = r.P.getX(i), b = r.P.getY(i), c = r.P.getZ(i); let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const w = r.W.getComponent(i, k); if (!w) continue; const e = r.H[r.I.getComponent(i, k)].elements; x += w * (e[0] * a + e[4] * b + e[8] * c + e[12]); y += w * (e[1] * a + e[5] * b + e[9] * c + e[13]); z += w * (e[2] * a + e[6] * b + e[10] * c + e[14]); } return v.set(x, y, z); }
  /** El asidero más cercano a `o` en la dirección `d` (hacia dentro) o en la contraria, a no más de `tope`. */
  busca(o, d, tope) {
    let mejor = tope, q = null; const e1 = V(), e2 = V(), h = V(), k = V(), t = V();
    for (const r of this.m) { this.huesos(r); for (const [i, v] of r.v) this.lleva(r, i, v); for (let j = 0; j < r.tri.length; j += 3) { const a = r.v.get(r.tri[j]), b = r.v.get(r.tri[j + 1]), c = r.v.get(r.tri[j + 2]); e1.subVectors(b, a); e2.subVectors(c, a); h.crossVectors(d, e2); const det = e1.dot(h); if (Math.abs(det) < 1e-10) continue; t.subVectors(o, a); const u = t.dot(h) / det; if (u < 0 || u > 1) continue; k.crossVectors(t, e1); const w = d.dot(k) / det; if (w < 0 || u + w > 1) continue; const l = Math.abs(e2.dot(k) / det); if (l < mejor) { mejor = l; q = { r, a: r.tri[j], b: r.tri[j + 1], c: r.tri[j + 2], u, w }; } } } return q;
  }
  donde(q, v) { const { r, u, w } = q, a = V(), b = V(); this.huesos(r); this.lleva(r, q.a, v); this.lleva(r, q.b, a).sub(v); this.lleva(r, q.c, b).sub(v); return v.addScaledVector(a, u).addScaledVector(b, w); }
}

/** El camino a `m` metros del suelo: punto, sentido, normal hacia fuera, izquierda y cuánto hay de trepar (1) o de andar (0). */
function tramo(q, m) {
  const C = q.C, u = x => Math.min(1, Math.max(0, x / q.L)), p = C.getPointAt(u(m)), t = C.getPointAt(u(Math.min(q.L1, m + .4))).sub(C.getPointAt(u(m - .4))); if (t.lengthSq() < 1e-6) t.set(0, 0, 1); t.normalize(); if (m < 0) p.addScaledVector(V(t.x, 0, t.z).normalize(), m);
  const pl = Math.hypot(t.x, t.z) || 1e-3, cuesta = Math.atan2(Math.max(0, t.y), pl), lado = V(t.z / pl, 0, -t.x / pl), n = V().crossVectors(t, lado).normalize(); return { p, t, n, lado, cuesta, r: Math.atan2(t.x, t.z), esc: s(cuesta, .5, .95) * s(m, 0, .7) };
}
/** El cuerpo a `en` metros del camino. No gira en seco donde el ala hace esquina: va por la media de lo que tiene detrás y delante. */
function cuerpo(q, en, k) {
  const cad = V(), av = V(), P = [-.6, -.36, -.12, .12, .36, .6]; let cuesta = 0, esc = 0;
  for (const d of P) { const x = Math.min(q.L1, Math.max(0, en + d)), h = tramo(q, x), sale = s(x, 0, .7); cad.add(h.p).addScaledVector(UP, L((.92 - .17 * sale) * k, 0, h.esc)).addScaledVector(h.t, .4 * k * h.esc).addScaledVector(h.n, .37 * k * h.esc); av.x += Math.sin(h.r); av.z += Math.cos(h.r); cuesta += h.cuesta; esc += h.esc; }
  cad.divideScalar(P.length); return { cad, av, cuesta: cuesta / P.length, esc: esc / P.length };
}
/** Lo que avanza por el camino en este cuadro. Manda lo que se mueve el cuerpo, no los pies: al pasar de trepar a andar no pega tirones. */
function zancada(q, k, dt) { const h = .1, a = Math.max(0, q.s - h), b = Math.min(q.L1, q.s + h), g = Math.max(.7, cuerpo(q, b, k).cad.distanceTo(cuerpo(q, a, k).cad) / (b - a)), v = 3.75 * L(.34, 1, s(Math.min(q.s, q.L1 - q.s), -.1, 1.1)); return v / g * dt; }
/** Coloca a `y` entre el suelo (`q.de`) y la silla donde ya está puesto. `q`: { t, T, de, sube, D, lado }. Devuelve cierto mientras dura. Después de animarlo hay que llamar a `aferra`. */
export function trepa(q, y, dt) {
  if (q.anda) { /* primero se camina hasta el costado; nadie se desliza por debajo del cuello */ const a = q.anda; a.t += dt; const v = Math.min(1, a.t / a.T), r = Math.atan2(q.de.x - a.de.x, q.de.z - a.de.z); y.raiz.position.lerpVectors(a.de, q.de, v); if (a.suelo) y.raiz.position.y = a.suelo(y.raiz.position.x, y.raiz.position.z, y.raiz.position.y + .4); y.raiz.quaternion.setFromAxisAngle(UP, r); y.monta = false; y.vel = a.v; if (v >= 1) { y.vel = 0; q.anda = null; q.llega?.(); } return true; }
  const silla = y.raiz.position.clone(), gs = y.raiz.quaternion.clone(), alto = y.alto ?? 1.75, hl = alto * SENTADO; q.C = q.D.rampa(q.lado, q.de, silla, q.piel ??= q.D.grosorRampa(q.lado, silla)); q.L = q.C.getLength();
  if (!q.Tp) { /* hasta dónde se anda: a un paso de la silla */ q.L1 = q.L; for (let m = q.L; m > q.L * .5; m -= .05) { const p = q.C.getPointAt(m / q.L); if (p.distanceTo(silla) >= .7) { q.L1 = m; break; } } q.Tp = THREE.MathUtils.clamp(q.L1 / 4.1, 1.2, 5.5); q.T = q.Tp + MONTA; }
  // `t` cuenta por tramos: mientras se recorre el ala va con los metros andados; en la silla, con el reloj
  const fase = q.sube ? q.t >= q.Tp : q.t < MONTA; if (q.s == null) q.s = q.sube ? 0 : q.L1; if (fase) { q.t += dt; q.s = q.L1; } else { q.s = THREE.MathUtils.clamp(q.s + (q.sube ? 1 : -1) * zancada(q, alto / 1.75, dt), 0, q.L1); const f = q.s / q.L1; q.t = f >= 1 && q.sube ? q.Tp : f <= 0 && !q.sube ? q.T : q.sube ? q.Tp * f : MONTA + q.Tp * (1 - f); }
  const ta = q.sube ? q.t : q.T - q.t, m = q.m = THREE.MathUtils.clamp((ta - q.Tp) / MONTA, 0, 1); q.Y = silla; q.G = gs;
  const k = alto / 1.75, c = q.tr = tramo(q, q.s), { cad, av, cuesta, esc } = cuerpo(q, q.s, k);
  cad.y += .025 * Math.sin(q.s / PASO * 4 * Math.PI) * (1 - m); const giro = new THREE.Quaternion().setFromEuler(new THREE.Euler(s(q.s, 0, .8) * L(.24, (Math.PI / 2 - cuesta) * .85, esc), Math.atan2(av.x, av.z), .05 * Math.sin(q.s / PASO * 2 * Math.PI) * esc, 'YXZ'));
  if (q.red && esc < 1 && m < 1) { /* al coronar el hombro el camino va por dentro del músculo: el cuerpo se levanta lo que la piel de verdad pida */ const a = q.red.busca(cad, UP, .75 * k), falta = a ? q.red.donde(a, V()).y + .5 * k - cad.y : 0; q.alza = L(q.alza ?? 0, Math.max(0, falta), 1 - Math.exp(-14 * dt)); cad.y += q.alza * (1 - esc); }
  if (m > 0) { const e = s(m, .12, .86); cad.lerp(V(0, hl, 0).applyQuaternion(gs).add(silla), e); cad.y += .3 * k * Math.sin(Math.PI * e); giro.slerp(gs, s(m, 0, .62)); }
  q.cad = cad.clone(); y.raiz.quaternion.copy(giro); y.raiz.position.copy(cad).sub(V(0, hl, 0).applyQuaternion(giro)); { const g = q.D.gestoQ; if (g?.n === 'monta' || g?.n === 'desmonta') g.espera = q.sube ? m < .9 : q.s > .5; } y.vel = 0; y.trepando = c.esc * (1 - m); y.monta = m > .6; y.haz?.(y.monta ? null : 'trepa'); return q.t < q.T;
}
const PATA = { Left: ['LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase'], Right: ['RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'] }, A = V(), B = V(), C = V(), T = V(), E = V();
/** El tobillo a su sitio: la rodilla se dobla lo justo y la cadera apunta. */
function planta(y, l, punto, punta) {
  const [a, b, c, d] = PATA[l].map(n => y.h[n]); if (!c) return; a.updateWorldMatrix(true, true);
  for (let i = 0; i < 2; i++) { A.setFromMatrixPosition(a.matrixWorld); B.setFromMatrixPosition(b.matrixWorld); C.setFromMatrixPosition(c.matrixWorld); const x = A.distanceTo(B), z = B.distanceTo(C), r = Math.min(A.distanceTo(punto), (x + z) * .99), va = A.clone().sub(B).normalize(), vc = C.clone().sub(B).normalize(); E.crossVectors(va, vc); if (E.lengthSq() > 1e-8) girar(b, Q1.setFromAxisAngle(E.normalize(), Math.acos(THREE.MathUtils.clamp((x * x + z * z - r * r) / (2 * x * z), -1, 1)) - va.angleTo(vc))); C.setFromMatrixPosition(c.matrixWorld); girar(a, Q1.setFromUnitVectors(C.sub(A).normalize(), E.copy(punto).sub(A).normalize())); }
  if (d && punta) { C.setFromMatrixPosition(c.matrixWorld); girar(c, Q1.setFromUnitVectors(d.getWorldPosition(E).sub(C).normalize(), punta)); }
}
/** Dónde toca ahora el miembro `i`: 0 y 1, botas; 2 y 3, manos. Van cruzados, como trepa cualquiera: mano izquierda con pie derecho. */
function apoyo(q, i, k, v) {
  const mano = i > 1, izq = i % 2 === 0, o = (i === 0 || i === 3 ? 0 : .5), f = q.s / PASO + o, n = Math.floor(f), x = f - n, w = s(x, .56, 1), lado = (izq ? 1 : -1) * (mano ? .21 : .13) * k;
  const de = n => { const m = (n - o + .5) * PASO + (mano ? .98 * k : 0), c = tramo(q, m), p = c.p.clone().addScaledVector(c.lado, lado), H = q.asas ??= new Map(), id = i * 1000 + n; if (m > .25 && !H.has(id)) { let h = null; for (const e of [1, .5, 0]) if (h = q.red.busca(E.copy(c.p).addScaledVector(c.lado, lado * e).clone(), c.n, .55)) break; H.set(id, h); } const h = H.get(id); return { p: h ? q.red.donde(h, V()) : p, n: c.n }; };
  const a = de(n), b = w > 0 ? de(n + 1) : a; v.p.copy(a.p).lerp(b.p, w); v.n.copy(a.n).lerp(b.n, w).normalize(); v.p.addScaledVector(v.n, Math.sin(Math.PI * w) * (mano ? .1 : .13) * k); return v;
}
/** En lo alto del ala el apoyo de delante cae al otro lado del canto, donde el brazo no llega: la mano se agarra a lo más cercano que tenga piel. */
function alcanza(q, y, l, k) {
  const h = y.h[l + 'Arm'].getWorldPosition(A), R = .6 * k, d = h.distanceTo(T); if (d <= R) return; const e = s(d, R, R * 1.25); let m = null, v = 1e9;
  for (const g of [.75, .5, .25, 0]) { const c = tramo(q, q.s + g * k), o = q.red.busca(B.copy(h).lerp(T, Math.min(1, R / d) * (.4 + .8 * g)), c.n, .9); if (!o) continue; const p = q.red.donde(o, V()).addScaledVector(c.n, .045 * k), x = Math.max(0, p.distanceTo(h) - R) * 3 + p.distanceTo(T); if (x < v) { v = x; m = p; } } if (m) T.lerp(m, e);
}
/** Después de animarlo: manos y botas a sus apoyos. */
export function aferra(q, y) {
  if (!q || q.anda || !q.C || !y.h?.LeftUpLeg || !y.agarre) return; const k = (y.alto ?? 1.75) / 1.75, m = q.m, c = q.tr, r = { p: V(), n: V() }, G = q.G; q.red ??= new Piel(q.D, q.C, q.L1); y.raiz.updateMatrixWorld(true);
  const pasa = q.lado < 0 ? 'Left' : 'Right', asiento = V(0, (y.alto ?? 1.75) * SENTADO, 0).applyQuaternion(G).add(q.Y), en = (x, a, z) => V(x, a, z).applyQuaternion(G).add(asiento), sg = q.lado < 0 ? -1 : 1;
  for (const i of [0, 1]) {
    const l = i ? 'Right' : 'Left', quita = l === pasa ? 1 - s(m, .66, .92) : 1 - s(m, .5, .78), w = s(q.s, .02, .3) * quita; if (w < .004) continue; apoyo(q, i, k, r); T.copy(r.p).addScaledVector(r.n, L(.09, .13, c.esc) * k); const punta = V().copy(c.t).multiplyScalar(L(1, .45, c.esc)).addScaledVector(r.n, -.75 * c.esc).normalize();
    if (m > 0 && l === pasa) { /* la pierna de fuera, por encima de la silla y al otro estribo */ const e = s(m, .1, .8), a = T.clone(), b = en(sg * .25, .95 * k, -.12), d = en(-sg * .55, -.45 * k, .1); T.copy(a).multiplyScalar((1 - e) ** 2).addScaledVector(b, 2 * e * (1 - e)).addScaledVector(d, e * e); punta.lerp(V(0, 0, 1).applyQuaternion(G), e).normalize(); }
    y.h[PATA[l][2]].getWorldPosition(C); planta(y, l, V().copy(C).lerp(T, w), w > .5 ? punta : null);
  }
  for (const i of [2, 3]) {
    const l = i > 2 ? 'Right' : 'Left', sube = c.esc * (1 - s(m, 0, .2)), coge = s(m, .04, .3) * (1 - s(m, .62, .85)), w = Math.max(sube, coge); if (w < .004) continue; if (coge > sube) T.copy(en((l === 'Left' ? 1 : -1) * (q.D.d.pelo ? .235 : .13), q.D.d.pelo ? -.03 : .3, q.D.d.pelo ? .67 : .5)); else { apoyo(q, i, k, r); T.copy(r.p).addScaledVector(r.n, .045 * k); alcanza(q, y, l, k); }
    y.h[l + 'Hand'].getWorldPosition(C); M4.multiplyMatrices(y.h[l + 'Hand'].matrixWorld, y.agarre[l]); C.setFromMatrixPosition(M4); estira(y, l, V().copy(C).lerp(T, w));
  }
}
