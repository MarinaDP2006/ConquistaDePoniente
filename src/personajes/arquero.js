// El arco y la jabalina en las manos: cuerpo de perfil, brazo firme, cuerda a la mejilla. Las manos van donde está el arma, no al revés.
import * as THREE from 'three';
import * as A from './armas.js';
import { estira, girar, puno } from './clips.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), A_ = V(), B_ = V(), C_ = V(), D_ = V(), X_ = V(), U_ = V(), G_ = V(), S_ = V(), W_ = V(), sua = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b), dif = a => Math.atan2(Math.sin(a), Math.cos(a)), cl = THREE.MathUtils.clamp;
const REPOSO = .13, PALA = .72;
/** Arco con la cuerda de verdad: se quiebra por donde la coges y las palas ceden con ella. */
export function arco() {
  const g = A.arco(), palas = g.children[0], cu = g.children[1]; cu.removeFromParent(); g.name = 'arco';
  const p = palas.geometry.attributes.position, m = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = (p.getY(i) / PALA) ** 2; m[i * 3] = p.getX(i); m[i * 3 + 1] = p.getY(i) * (1 - .1 * k); m[i * 3 + 2] = p.getZ(i) + .17 * k; }
  palas.geometry.morphAttributes.position = [new THREE.BufferAttribute(m, 3)]; palas.updateMorphTargets(); palas.name = 'palas'; const h = new THREE.CylinderGeometry(.0014, .0014, 1, 5).translate(0, .5, 0); for (const n of ['cuerda1', 'cuerda-1']) { const o = new THREE.Mesh(h, cu.material); o.name = n; g.add(o); } tensa(g, 0); return g;
}
/** `t`: metros que se ha traído la cuerda desde su sitio. */
export function tensa(g, t) {
  const k = Math.min(1, t / .55); for (const o of g.children) { if (o.name === 'palas') o.morphTargetInfluences[0] = k; else if (o.name.startsWith('cuerda')) { const s = +o.name.slice(6); o.position.set(0, s * PALA * (1 - .1 * k), .1 + .17 * k); D_.set(0, 0, .1 + t).sub(o.position); const L = D_.length(); o.scale.y = L; o.quaternion.setFromUnitVectors(Y, D_.divideScalar(L)); } }
}
let GF, MF; /** Una flecha: la punta mira a +Y y el culatín está en el origen. */
export function flecha() {
  if (!GF) { const P = [], C = [], N = []; const mete = (g, c) => { g = g.index ? g.toNonIndexed() : g; const q = new THREE.Color(c); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(q.r, q.g, q.b); };
    mete(new THREE.CylinderGeometry(.0042, .0042, .72, 6).translate(0, .36, 0), '#a5814f'); mete(new THREE.ConeGeometry(.0095, .055, 4).scale(1, 1, .45).translate(0, .745, 0), '#8d949b'); for (let i = 0; i < 3; i++) mete(new THREE.PlaneGeometry(.022, .1).translate(.014, .085, 0).rotateY(i * 2.094), i ? '#d8d0c0' : '#7d2320');
    GF = new THREE.BufferGeometry(); GF.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); GF.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); GF.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); MF = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide }); }
  const m = new THREE.Mesh(GF, MF); m.castShadow = true; m.name = 'flecha'; return m;
}
export const jabalina = () => A.lanza({ l: 1.35, punta: '#8f9499' });
/** Pone `o`, colgado de donde esté, en ese punto y con ese giro del mundo; `k` lo mezcla con como estaba. */
function clava(o, p, q, k = 1) { const a = o.parent; a.updateWorldMatrix(true, false); W_.copy(p); a.worldToLocal(W_); a.getWorldQuaternion(Q2).invert(); Q2.multiply(q); o.position.lerp(W_, k); o.quaternion.slerp(Q2, k); }
/** El codo, hacia ese lado: gira el brazo sobre la línea del hombro a la mano, que no se mueve. */
function codo(p, L, hacia) { const u = p.h[L + 'Arm']; A_.setFromMatrixPosition(u.matrixWorld); puno(p, L, C_); C_.sub(A_).normalize(); B_.setFromMatrixPosition(p.h[L + 'ForeArm'].matrixWorld).sub(A_); B_.addScaledVector(C_, -B_.dot(C_)); W_.copy(hacia).addScaledVector(C_, -W_.copy(hacia).dot(C_)); if (B_.lengthSq() < 1e-6 || W_.lengthSq() < 1e-6) return; const a = Math.atan2(X_.crossVectors(B_, W_).dot(C_), B_.dot(W_)); girar(u, Q.setFromAxisAngle(C_, a)); }
/** El puño, con su hueco a lo largo de `eje`: así el arma no le atraviesa la palma. */
function agarra(p, L, eje) { const b = p.h[L + 'Hand']; b.updateWorldMatrix(true, false); X_.setFromMatrixColumn(M.multiplyMatrices(b.matrixWorld, p.agarre[L]), 1).normalize(); const a = X_.angleTo(eje); if (a > 1e-3) girar(b, Q.setFromUnitVectors(X_, eje).slerp(Q2.identity(), a > 1.2 ? 1 - 1.2 / a : 0)); }
const hombro = (p, L, v) => { const b = p.h[L + 'Arm']; b.updateWorldMatrix(true, false); return v.setFromMatrixPosition(b.matrixWorld); };
/** Tronco de perfil hacia `d`, con la cara al blanco. `w`, cuánto; `lado`, cuánto se vuelve. */
function perfila(p, d, w, lado) {
  const rel = cl(dif(Math.atan2(d.x, d.z) - p.raiz.rotation.y), -1.3, 1.3), tw = (rel - lado) * w, inc = -Math.asin(cl(d.y, -1, 1)) * w; U_.set(d.z, 0, -d.x).normalize(); if (U_.lengthSq() < .5) U_.set(1, 0, 0);
  p.raiz.updateWorldMatrix(true, false); for (const [b, k] of [['Spine', .28], ['Spine1', .36], ['Spine2', .36]]) girar(p.h[b], Q.setFromAxisAngle(Y, tw * k)); girar(p.h.Spine2, Q.setFromAxisAngle(U_, inc * .45)); const v = (lado * w), m = cl(v, -1.35, 1.35); girar(p.h.Neck, Q.setFromAxisAngle(Y, m * .42)); girar(p.h.Head, Q.setFromAxisAngle(Y, m * .5)); girar(p.h.Head, Q.setFromAxisAngle(U_, inc * .4));
}
/** Cuerpo de quien tira con arco. `s`: { arco, flecha, w: 0..1 apuntando, q: 0..1 cuerda, c: 0..1 poniendo la flecha }; `d`: hacia dónde sale. Deja en `s.culata` y `s.dir` de dónde parte. */
export function posaArco(p, s, d) {
  const g = s.arco, w = sua(s.w, 0, 1); if (!s.q0) s.q0 = [g.position.clone(), g.quaternion.clone()]; g.position.copy(s.q0[0]); g.quaternion.copy(s.q0[1]); if (w < .004) { tensa(g, 0); if (s.flecha) s.flecha.visible = false; return; }
  const k = g.scale.x; perfila(p, d, w, 1.12); hombro(p, 'Left', G_); p.h.Head.updateWorldMatrix(true, false); B_.setFromMatrixPosition(p.h.Head.matrixWorld); U_.set(d.z, 0, -d.x).normalize(); /* su izquierda */ X_.crossVectors(d, U_).normalize(); if (X_.y < 0) X_.negate();
  const mejilla = B_.clone().addScaledVector(d, .06 * p.alto / 1.75).addScaledVector(U_, -.055).addScaledVector(X_, .015 * p.alto / 1.75), R = (hombro(p, 'Left', A_).distanceTo(B_.setFromMatrixPosition(p.h.LeftForeArm.matrixWorld)) + B_.distanceTo(puno(p, 'Left', C_))) * .97;
  W_.copy(G_).sub(mejilla); const b = W_.dot(d), c = W_.lengthSq() - R * R, t = Math.max(.35, b + Math.sqrt(Math.max(0, b * b - c))), arr = REPOSO * k + (t - REPOSO * k) * s.q, em = mejilla.clone().addScaledVector(d, t), cu = em.clone().addScaledVector(d, -arr);
  // el brazo del arco
  puno(p, 'Left', S_); estira(p, 'Left', S_.lerp(em, w)); codo(p, 'Left', D_.copy(U_).multiplyScalar(-.6).addScaledVector(X_, -.8)); const alto = X_.crossVectors(d, U_).normalize(); if (alto.y < 0) alto.negate(); const arriba = alto.clone().addScaledVector(U_, -.16).normalize(); agarra(p, 'Left', arriba); puno(p, 'Left', S_); estira(p, 'Left', S_.copy(em).lerp(puno(p, 'Left', V()), 1 - w));
  puno(p, 'Left', em); if (w > .98) cu.copy(em).addScaledVector(d, -arr); const eje = V().crossVectors(arriba, W_.copy(d).negate()).normalize(), up = V().crossVectors(W_.copy(d).negate(), eje), q = new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(eje, up, W_.copy(d).negate())); clava(g, B_.copy(em).addScaledVector(d, -.03 * k), q, w);
  // la mano de la cuerda: a la aljaba a por otra, y vuelta
  const va = s.c < 1 ? sua(s.c, 0, .3) * (1 - sua(s.c, .45, .95)) : 0; if (va > 0 && s.aljaba) { s.aljaba.updateWorldMatrix(true, false); D_.set(0, .42, 0).applyMatrix4(s.aljaba.matrixWorld); S_.copy(cu).lerp(D_, va); } else S_.copy(cu); puno(p, 'Right', D_); S_.lerp(D_, 1 - w); estira(p, 'Right', S_); codo(p, 'Right', D_.copy(d).multiplyScalar(-1).addScaledVector(U_.set(d.z, 0, -d.x).normalize(), -.55).addScaledVector(X_.copy(Y), -.95 * s.q - .5 * va) /* el codo, atrás y afuera, a la altura del hombro: hacia arriba parecía un cuerno */); puno(p, 'Right', S_);
  const cogida = (s.c > .8 || s.c >= 1) && (w < .98 || S_.distanceTo(cu) < .12); tensa(g, cogida ? Math.max(0, arr / k - REPOSO) * w : 0);
  if (s.flecha) { s.flecha.visible = s.c > .32 && !s.vacia && p.raiz.visible; const o = s.flecha; if (o.visible) { const m = sua(s.c, .45, .95); D_.copy(S_).lerp(cu, S_.distanceTo(cu) < .09 ? m : 0); /* va en los dedos: no llega a la cuerda antes que ellos */ clava(o, D_, Q.setFromUnitVectors(Y, W_.copy(d).lerp(Y, (1 - m) * .8).normalize())); } }
  (s.culata ??= V()).copy(cu); if (p.av?.miembros) p.estorba();
}
/** La jabalina: al hombro, atrás, y el brazo que la suelta. `q`: cuánto se ha echado atrás; `l`: 0..1 el lanzamiento, o 0. */
export function posaLanza(p, s, d) {
  const g = s.lanza, w = sua(Math.max(s.w, s.l ? 1 : 0), 0, 1); if (!s.q0) s.q0 = [g.position.clone(), g.quaternion.clone()]; g.position.copy(s.q0[0]); g.quaternion.copy(s.q0[1]); if (w < .004) return;
  const l = s.l ? sua(s.l, 0, .32) * (1 - sua(s.l, .55, 1)) : 0, k = p.alto / 1.75; perfila(p, d, w, .95 * (1 - l) * (.45 + .55 * s.q) - .5 * l); hombro(p, 'Right', G_); U_.set(d.z, 0, -d.x).normalize(); X_.crossVectors(d, U_).normalize(); if (X_.y < 0) X_.negate();
  const m = V().copy(G_).addScaledVector(U_, -.12 * k).addScaledVector(X_, (.24 + .1 * l) * k).addScaledVector(d, (-.06 - .26 * s.q) * k * (1 - l) + .5 * l * k); { /* el asta, a un palmo de la cabeza: ni el pelo ni la capucha la tocan */ p.h.Head.updateWorldMatrix(true, false); const f = .24 * k + B_.setFromMatrixPosition(p.h.Head.matrixWorld).sub(m).dot(U_) * -1; if (f > 0) m.addScaledVector(U_, -f); } puno(p, 'Right', S_); estira(p, 'Right', S_.lerp(m, w)); codo(p, 'Right', D_.copy(U_).multiplyScalar(-1).addScaledVector(d, -.4).addScaledVector(Y, -.2)); agarra(p, 'Right', d); puno(p, 'Right', S_);
  Q.setFromUnitVectors(Y, d); clava(g, D_.copy(S_).addScaledVector(d, -.02), Q.clone(), w); hombro(p, 'Left', G_); U_.set(d.z, 0, -d.x).normalize(); const i = V().copy(G_).addScaledVector(d, (.52 - .5 * l) * k).addScaledVector(U_, .06 + .12 * l).addScaledVector(Y, .02 - .3 * l); puno(p, 'Left', D_); estira(p, 'Left', D_.lerp(i, w * (.5 + .5 * s.q))); (s.culata ??= V()).copy(S_); if (p.av?.miembros) p.estorba();
}
/** Aljaba al cinto, al lado de la mano que tira: bajo una capa o una melena no se ve ni estorba. */
export function aljaba(p) { const t = p.taller ?? p.molde?.taller, g = A.carcaj(); g.scale.setScalar(.92); g.name = 'aljaba'; if (!p.taller?.cuelga) { p.h.Hips.add(g); g.position.set(-.2, -.12, -.06); g.rotation.set(.35, 0, .12); } else p.taller.cuelga(g, 'Hips', t.punto(.1, -1.75, .085).add(V(0, -.14, 0)), new THREE.Euler(.32, 0, .1)); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
