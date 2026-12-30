// Acariciar al dragón. Se camina hasta el costado del hocico que ofrece, la palma recorre la piel de verdad y él entorna los ojos y ronronea bajo.
// Vale en las bases y en mundo abierto; en VR no hace falta: allí la mano es la tuya (cliente/vr/agarre.js).
import * as THREE from 'three';
import { estira, girar as gira, puno } from '../personajes/clips.js';
import { pulsada, touchAxes } from '../cliente/nucleo/entrada.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = V(), H = V(), N = V(), X = V(), EJE = V(), QI = new THREE.Quaternion(), dif = a => Math.atan2(Math.sin(a), Math.cos(a)), DURA = 5.6, PASEO = 1.4, LEJOS = 8;
const hocico = (D, v) => { D.cabeza.updateWorldMatrix(true, false); return D.cabeza.localToWorld(v.set(0, 0, D.d.cabeza[2] * .8)); };
export const pideAndar = () => ['adelante', 'atras', 'izquierda', 'derecha', 'saltar', 'esquivar'].some(pulsada) || Math.hypot(touchAxes.x, touchAxes.y) > .25;
/** ¿Tiene la cabeza bajada y a tu alcance? */
export function ofrece(D, p, ya) { if (!((D.sa ?? 0) > .7)) return false; hocico(D, M); const e = D.cabeza.matrixWorld.elements, cae = Math.abs(e[9]) / (Math.hypot(e[8], e[9], e[10]) || 1); /* `ya`: para empezar, la cabeza ha de estar abajo, a nivel y ya parada */ if (Math.hypot(M.x - p.x, M.z - p.z) > LEJOS) return false; const h = M.y - p.y - 1.4; if (!ya) return Math.abs(h) < Math.max(2.6, (D.d.mimo ?? 0) + .8); const f = D.firme ??= { h, n: 0 }; f.n = Math.abs(h - f.h) < .02 && !D.gestoQ ? f.n + 1 : 0; f.h = h; return f.n > 12 && Math.abs(h) < (D.d.mimo ?? .7) && cae < .3; }
/** La piel de la cabeza y la quijada tal como está esculpida, cada una en sus medidas. Se saca una vez. */
function piel(D) {
  if (D.pielCabeza) return D.pielCabeza; const O = D.cabeza.userData.abs, B = D.mandibula.userData.abs, ib = D.cabeza.userData.i, im = D.mandibula.userData.i, l = [];
  D.raiz.traverse(m => { if (!m.isSkinnedMesh) return; const { position: P, skinIndex: I, skinWeight: W } = m.geometry.attributes; for (let i = 0; i < P.count; i++) { let w = 0, q = 0; for (let k = 0; k < 4; k++) { const b = I.getComponent(i, k); if (b === ib || b === im) w += W.getComponent(i, k); if (b === im) q += W.getComponent(i, k); } if (w > .7) { const m = q > .5, o = m ? B : O; l.push(P.getX(i) - o.x, P.getY(i) - o.y, P.getZ(i) - o.z, m ? 1 : 0); } } });
  return D.pielCabeza = new Float32Array(l);
}
/** Hasta dónde llega la piel hacia el lado `s` alrededor de la altura `y` y del largo `z`. `t`: cuánto se mira a cada lado. */
const ancho = (P, s, y, z, ty, tz, quijada) => { let x = -9; for (let i = 0; i < P.length; i += 4) if ((quijada || !P[i + 3]) && Math.abs(P[i + 1] - y) < ty && Math.abs(P[i + 2] - z) < tz && P[i] * s > x) x = P[i] * s; return x; };
/** Metros del punto `w` del mundo a la piel de su cabeza, con la quijada como la tenga. */
export function hastaPiel(D, w) { const P = piel(D); let d = 1e9; for (const [n, m] of [[D.cabeza, 0], [D.mandibula, 1]]) { n.updateWorldMatrix(true, false); const e = n.matrixWorld.elements, L = Math.hypot(e[0], e[1], e[2]) || 1, q = n.worldToLocal(X.copy(w)); let k = 1e9; for (let i = 0; i < P.length; i += 4) if (P[i + 3] === m) { const x = P[i] - q.x, y = P[i + 1] - q.y, z = P[i + 2] - q.z, r = x * x + y * y + z * z; if (r < k) k = r; } d = Math.min(d, Math.sqrt(k) * L); } return d; }
export class Caricia {
  /** `y`, la persona; `p`, donde está; `gira(r)`, hacia dónde mira; `cabe(x, z)`, si ahí se puede pisar. */
  constructor(D, y, p, { gira, cabe, son }) { Object.assign(this, { D, y, p, gira, cabe, son }); this.t = 0; this.w = 0; this.anda = 0; this.r = y.raiz.rotation.y; D.quieta = true; }
  /** La cabeza vista desde el suelo, en metros: `o`, su centro; `f`, hacia el hocico; `l`, hacia su izquierda. */
  marco() { const e = this.D.cabeza.matrixWorld.elements, L = Math.hypot(e[8], e[10]) || 1; return Object.assign(this.m ??= {}, { x: e[12], z: e[14], fx: e[8] / L, fz: e[10] / L }); }
  /** Punto del suelo a `a` metros hacia un lado y `b` hacia el hocico. */
  suelo(a, b, v) { const m = this.marco(); return v.set(m.x + m.fz * a + m.fx * b, this.p.y, m.z - m.fx * a + m.fz * b); }
  /** Qué trozo de hocico se acaricia: a la altura del pecho de quien acaricia, por el lado `s`, y donde menos estorban colmillos y púas. */
  elige(s) {
    const { D, p } = this, alto = this.y.alto ?? 1.75, quiere = alto * .76; this.s = s; D.mandibula.updateWorldMatrix(true, false); const m = this.marco();
    if (!this.Q) { const P = piel(D), Q = this.Q = new Float32Array(P.length); this.punta = 0; for (let i = 0; i < P.length; i += 4) { M.set(P[i], P[i + 1], P[i + 2]).applyMatrix4((P[i + 3] ? D.mandibula : D.cabeza).matrixWorld); const dx = M.x - m.x, dz = M.z - m.z; Q[i] = dx * m.fz - dz * m.fx; Q[i + 1] = M.y - p.y; Q[i + 2] = dx * m.fx + dz * m.fz; Q[i + 3] = P[i + 3]; this.punta = Math.max(this.punta, Q[i + 2]); } }
    const Q = this.Q; let mejor = 1e9; for (let f = .54; f <= .74; f += .045) {
      const z0 = this.punta * f; let a = 99, b = -99; for (let i = 0; i < Q.length; i += 4) if (!Q[i + 3] && Math.abs(Q[i + 2] - z0) < .12) { a = Math.min(a, Q[i + 1]); b = Math.max(b, Q[i + 1]); } /* por encima de los dientes y por debajo del lomo */ const Y = Math.min(b - (b - a) * .28, Math.max(a + (b - a) * .55, quiere)), x = ancho(Q, s, Y, z0, .09, .12), zp = z0 + s * .17 /* el hombro derecho, frente a la caricia */, bulto = ancho(Q, s, .92, zp, .88, .3, true), fuera = Math.max(bulto + .22, x + .43), pena = Math.max(0, fuera - x - .43) * 3 + Math.abs(Y - quiere) * .6; if (x > -9 && pena < mejor) { mejor = pena; Object.assign(this, { z0, Y, zp, fuera, junto: Math.max(bulto + .18, x + .38) }); }
    }
    this.ruta = []; for (let i = -6; i <= 6; i++) { const z = this.z0 + i * .033; this.ruta.push(V(ancho(Q, s, this.Y, z, .09, .12), this.Y, z)); } for (let i = 1; i < 13; i++) if (this.ruta[i].x < -8) this.ruta[i].x = this.ruta[i - 1].x; for (const q of this.ruta) { const y = q.y, x = (q.x + .035 /* el grueso de la palma */) * s; this.suelo(x, q.z, q).setY(p.y + y); D.cabeza.worldToLocal(q); }
  }
  /** Lo que abulta la cabeza a la altura de una persona, palmo a palmo y a cada lado; tras la nuca, el cuello. */
  silueta() { const Q = this.Q, W = new Map(); let nuca = 9; for (let i = 0; i < Q.length; i += 4) if (Q[i + 1] > .05 && Q[i + 1] < 1.75) { const k = Math.round(Q[i + 2] / .1), l = Q[i] < 0 ? -1 : 1; nuca = Math.min(nuca, k); for (let d = -3; d <= 3; d++) { const c = (k + d) * 2 + (l > 0 ? 1 : 0); W.set(c, Math.max(W.get(c) ?? 0, Math.abs(Q[i]))); } } return (l, h) => { const k = Math.round(h / .1); return k < nuca + 3 ? this.fuera + .1 : W.get(k * 2 + (l > 0 ? 1 : 0)) ?? (W.has(k * 2 + (l > 0 ? 0 : 1)) ? 0 : -9); }; }
  /** Si el hocico se le ha quedado encima, primero se aparta: dónde poner los pies. */
  sale(m) { const { p } = this, dx = p.x - m.x, dz = p.z - m.z, l = dx * m.fz - dz * m.fx, h = dx * m.fx + dz * m.fz - this.punta; if (h > .4 || Math.abs(l) > this.fuera - .1) return null; const q = V(p.x + m.fx * (.45 - h), p.y, p.z + m.fz * (.45 - h)); return !this.cabe || this.cabe(q.x, q.z) ? q : null; }
  /** El camino hasta su costado, casilla a casilla: ni por dentro de la cabeza ni a través de un tronco. */
  camina() {
    const { s } = this, m = { ...this.m }, sale = this.sale(m), p = sale ?? this.p, R = 26, U = .4, W = R * 2 + 1, y = p.y, a = this.suelo(this.fuera * s, this.zp, V()), bulto = this.silueta(), libre = new Map(), cabe = k => { if (!libre.has(k)) { const x = p.x + (k % W - R) * U, z = p.z + ((k / W | 0) - R) * U, dx = x - m.x, dz = z - m.z, l = dx * m.fz - dz * m.fx, h = dx * m.fx + dz * m.fz; libre.set(k, Math.abs(l) > bulto(l, h) + .27 && (!this.cabe || this.cabe(x, z))); } return libre.get(k); };
    const de = R * W + R, prev = new Map([[de, -1]]), cola = [de]; let fin = -1; for (let i = 0; i < cola.length; i++) { const k = cola[i], x = k % W, z = k / W | 0; if (Math.hypot(p.x + (x - R) * U - a.x, p.z + (z - R) * U - a.z) < U * 1.2) { fin = k; break; } for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X1 = x + dx, Z1 = z + dz, n = Z1 * W + X1; if (X1 < 0 || Z1 < 0 || X1 >= W || Z1 >= W || prev.has(n) || !cabe(n) || dx && dz && !(cabe(z * W + X1) && cabe(Z1 * W + x))) continue; prev.set(n, k); cola.push(n); } }
    if (fin < 0 || this.cabe && !this.cabe(a.x, a.z)) return false; const l = [a]; for (let k = prev.get(fin); k > 0 && k !== de; k = prev.get(k)) l.unshift(V(p.x + (k % W - R) * U, y, p.z + ((k / W | 0) - R) * U)); if (sale) l.unshift(sale); this.pasos = l; return true;
  }
  /** Antes de animar a la persona: acercarse hasta que el brazo llegue. Devuelve falso al acabar. */
  paso(dt) {
    const { D, p, y } = this; D.cabeza.updateWorldMatrix(true, false); if (!this.ruta) { const s = D.cabeza.worldToLocal(X.copy(p)).x < 0 ? -1 : 1; this.elige(s); if (!this.camina()) { this.elige(-s); if (!this.camina()) { this.fin = true; this.aviso = 'No hay sitio junto a su cabeza. Llámalo a un claro.'; } } } if (pideAndar() || !ofrece(D, p)) this.fin = true; y.vel = 0; let dx = 0, dz = 0;
    if (!this.llego && !this.fin) { const l = this.pasos; if (l.length === 1) this.suelo(this.fuera * this.s, this.zp, l[0]); /* la cabeza respira: el último paso la sigue */ while (l.length > 1 && Math.hypot(l[0].x - p.x, l[0].z - p.z) < .16) l.shift(); dx = l[0].x - p.x; dz = l[0].z - p.z; const d = Math.hypot(dx, dz), v = Math.min(PASEO * dt, d); this.anda += dt; if (l.length === 1 && d < .05) { if (!this.fino) { this.fino = true; this.Q = null; this.elige(this.s); /* la cabeza aún se acomodaba: se mide otra vez ya a su lado */ } else this.llego = true; } else if (this.anda > 16) this.fin = true; else if (d > 1e-4) { p.x += dx / d * v; p.z += dz / d * v; y.vel = PASEO; } this.cerca = l.length === 1 && d < .5; }
    if (this.llego && !this.fin) { if (this.lejos > .035) this.fuera = Math.max(this.junto, this.fuera - .25 * dt); /* el brazo se queda corto: medio palmo más cerca */ this.suelo(this.fuera * this.s, this.zp, M); const x = M.x - p.x, z = M.z - p.z, d = Math.hypot(x, z), v = d > .03 ? Math.min(.7 * dt, d - .02) : 0; /* si la cabeza se mece, un pasito con ella */ if (v) { p.x += x / d * v; p.z += z / d * v; y.vel = Math.min(.7, v / (dt || 1)); } }
    if (this.llego || this.cerca) { this.suelo(0, this.zp, M); dx = M.x - p.x; dz = M.z - p.z; } if (dx || dz) this.r += dif(Math.atan2(dx, dz) - this.r) * (1 - Math.exp(-6 * dt)); this.gira(this.r);
    if (this.llego && !this.fin && (this.t += dt) > DURA) this.fin = true; return !this.fin || this.w > .02;
  }
  /** Después de animar a los dos: la palma, sobre la piel. */
  mano(dt) {
    const { D, y } = this; if (!y.h?.RightArm || !this.ruta) return; this.w += ((this.llego && !this.fin ? 1 : 0) - this.w) * (1 - Math.exp(-(this.fin ? 7 : 4) * dt)); y.raiz.updateMatrixWorld(true);
    this.lazo = Math.max(1.6, Math.min(5.2, (this.lazo ?? 2.6) + Math.min(1.2, (.05 - (this.falta ?? .05)) * 40) * dt)); /* donde el brazo no alcanza, la caricia es más corta */ const u = 6 + this.lazo * Math.sin(this.t * 1.9), i = Math.min(11, u | 0); M.copy(this.ruta[i]).lerp(this.ruta[i + 1], u - i); D.cabeza.updateWorldMatrix(true, false); D.cabeza.localToWorld(M); if (this.w > .02) { /* si el brazo no basta, se inclina hacia él */ y.h.RightArm.getWorldPosition(H); const pide = Math.max(0, Math.min(.62, (H.distanceTo(M) - (y.alto ?? 1.75) * .29) * 1.5)); this.inclina = (this.inclina ?? 0) + (pide - (this.inclina ?? 0)) * (1 - Math.exp(-5 * dt)); if (this.inclina > .005) { EJE.set(Math.cos(y.raiz.rotation.y), 0, -Math.sin(y.raiz.rotation.y)); gira(y.h.Spine, QI.setFromAxisAngle(EJE, this.inclina * this.w)); } estira(y, 'Right', puno(y, 'Right', N).lerp(M, this.w)); }
    this.lejos = puno(y, 'Right', N).distanceTo(M) * this.w; this.falta = this.w > .95 ? puno(y, 'Right', N).distanceTo(M) : null; const toca = this.w > .7; if (toca && !this.toco) { this.toco = true; this.son?.gruñe?.(D.d.voz); } D.mimo = toca ? 1 : 0; y.mira = D.cabeza.localToWorld(H.set(0, 0, D.d.cabeza[2] * .55)).clone();
  }
  quita() { this.D.mimo = 0; this.D.quieta = false; this.y.vel = 0; }
}
