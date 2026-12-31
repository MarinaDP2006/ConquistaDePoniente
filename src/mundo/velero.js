// El barco de quien juega: amarrado a su embarcadero, se sube a bordo, se lleva el timón y se navega por el agua honda, en la fortaleza y por todo el mar.
// Es otra montura (`j.monta`), como el caballo: cambia que pisa agua, que vira despacio y que se gobierna de pie, a popa.
import * as THREE from 'three';
import { son } from '../cliente/nucleo/audio.js';
import { Corcel } from './corcel.js';
import { Nave } from './naves.js';
import { Obra } from './obra.js';
const { sin, cos, hypot: H, atan2, min, max, abs, PI } = Math, am = THREE.MathUtils.damp, cl = THREE.MathUtils.clamp, S = THREE.MathUtils.smoothstep, dif = a => atan2(sin(a), cos(a)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const BOGA = 3.4, VELA = 8.5;
export class Velero extends Corcel {
  tipo = 'barco'; enTierra = true; alza = 2.9;
  /** `suelo`: { agua: cota del mar; hondo(x, z) si cabe la quilla; orilla(p, r) dónde poner el pie al bajar } */
  static async crea(casa, escena, suelo) {
    const n = await Nave.crea(casa, 'guardia-' + casa, escena), b = new Velero({ raiz: n.g, asiento: null, tam: 1.9, quita: () => n.quita(), calza() {} }, { cota: () => suelo.agua, ...suelo }); b.n = n;
    // quien manda ocupa el sitio del timonel, que pasa a vigilar a proa
    const l = n.rem.l.at(-2); l.p.set(-.55, n.tam + .12, n.Lm * .52); l.r = 0; const alto = n.tam * 1.5 + (n.casa === 'greyjoy' ? -.65 : 1.5); b.puesto = V(.18, alto, -n.Lm * .7);
    const m = new THREE.MeshStandardMaterial({ color: '#5b412b', roughness: .8 }), c = b.cana = new THREE.Group(), v = new THREE.Mesh(new THREE.CylinderGeometry(.035, .055, 2.1, 8).rotateX(PI / 2).translate(0, 0, .95), m), h = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 1.5, 8).translate(0, -.6, 0), m); v.castShadow = h.castShadow = true; c.add(v, h); c.position.set(-.15, alto + 1.02, -n.Lm * .7 - 1.45); n.g.add(c); return b;
  }
  pon(x, z, r) { this.p.set(x, this.s.agua, z); this.rumbo = r; this.v = 0; this.gi = 0; this.n.x = this.n.z = null; this.pinta(0); return this; }
  cabe(x, z, r) { const L = this.n.Lm, a = sin(r), b = cos(r); for (const k of [1.02, .5, 0, -.5, -.95]) for (const w of k > .9 ? [0] : [-1.9, 1.9]) if (!this.s.hondo(x + a * L * k + b * w, z + b * L * k - a * w)) return false; return true; }
  mueve(dt, r, vm) {
    const p = this.p, d = r == null ? 0 : dif(r - this.rumbo), w = .16 + .3 * min(1, this.v / 5); if (r != null && abs(d) > .9) vm = min(vm, 3.2); this.gi = am(this.gi ?? 0, r == null ? 0 : cl(d * 1.3, -w, w), 1.6, dt); this.v = am(this.v, vm, vm > this.v ? .55 : .42, dt); if (this.v < .05 && !vm) this.v = 0;
    const ru = dif(this.rumbo + this.gi * dt), x = p.x + sin(ru) * this.v * dt, z = p.z + cos(ru) * this.v * dt, ox = p.x, oz = p.z; this.topa = false; if (this.cabe(x, z, ru)) { p.x = x; p.z = z; this.rumbo = ru; } else if (this.cabe(p.x, p.z, ru)) { this.rumbo = ru; this.v = am(this.v, 0, 3, dt); this.topa = true; } else { this.topa = true; this.v = am(this.v, 0, 5, dt); if (r != null) this.zafa(dt, r); }
    if (this.topa && this.v > 2.4 && !this.golpe) { son.cae?.(1.2); this.golpe = true; } else if (!this.topa) this.golpe = false; this.pinta(dt); return H(p.x - ox, p.z - oz);
  }
  /** Tocó fondo de proa: a fuerza de remo recula y se despega, buscando el lado con más agua. */
  zafa(dt, r) { const p = this.p; for (const [k, g] of [[-1.3, 0], [-1, .16], [-1, -.16], [-.4, .3], [-.4, -.3], [1, .25], [1, -.25]]) { const ru = this.rumbo + g * dt, x = p.x + sin(ru) * k * dt, z = p.z + cos(ru) * k * dt; if (this.cabe(x, z, ru)) { p.x = x; p.z = z; this.rumbo = dif(ru); return; } } const m = this.sale?.(p); if (m) this.pon(m.x, m.z, m.r ?? r); }
  pinta(dt) { const p = this.p; this.n.pon(p.x, this.s.agua, p.z, this.rumbo, this.v, dt, { boga: this.modo === 'montado' ? cl(this.v / BOGA, .12, 1) : 0, cae: -(this.gi ?? 0) * this.v * .035 }); if (this.cana) this.cana.rotation.y = am(this.cana.rotation.y, -(this.gi ?? 0) * 1.5, 5, dt); if (this.v > .6 && dt) { this.ola = (this.ola ?? 0) + dt * (.35 + this.v * .05); if (this.ola > 1.25) { this.ola = 0; son.casco?.('agua', .35); } } }
  avanza(dt, quien) { this.oido = quien; this.mueve(dt, null, 0); }
  llama() { return false; }
  bultos() { return []; }
  /** Lejos o cerca de `q`, contando toda la eslora. */
  dista(q) { const a = sin(this.rumbo), b = cos(this.rumbo), u = cl((q.x - this.p.x) * a + (q.z - this.p.z) * b, -this.n.Lm, this.n.Lm); return H(q.x - this.p.x - a * u, q.z - this.p.z - b * u) - this.n.ma; }
  monta(jug, ya = false) {
    const y = jug.persona; this.modo = 'montado'; jug.monta = this; jug.fija = null; jug.dist0 = jug.dist; jug.dist = 25; jug.v?.set(0, 0, 0); y.agacha = 0; this.base(jug); this.amarre = y.raiz.position.clone(); if (ya) { y.haz?.('timon'); this.coloca(jug); return; } const p = y.raiz.position; this.trepa = { sube: true, t: 0, T: max(1.4, min(3.2, p.distanceTo(this.timon()) / 3.4)), de: p.clone() }; y.haz?.(null); son.cuero?.();
  }
  timon(v = V()) { this.raiz.updateMatrixWorld(true); return this.raiz.localToWorld(v.copy(this.puesto)); }
  /** Se baja al muelle o a una playa que quede a mano; en mitad del mar, no. */
  baja(jug) { if (this.trepa) return ''; const q = this.s.orilla(this.p, this.rumbo, this.n); if (!q) return 'Aquí solo hay agua. Arrima el barco a un muelle o a una playa para bajar.'; this.v = min(this.v, 1); this.trepa = { sube: false, t: 0, T: max(1.4, min(3.2, H(q.x - this.p.x, q.z - this.p.z) / 3.4)), de: V(q.x, q.y, q.z) }; jug.persona.haz?.(null); return ''; }
  escala(dt, jug) {
    const q = this.trepa, y = jug.persona, R = y.raiz; this.mueve(dt, null, 0); q.t += dt; const u = min(1, q.t / q.T), k = q.sube ? u : 1 - u, a = q.de, b = this.timon(), x = THREE.MathUtils.lerp(a.x, b.x, S(k, 0, 1)), z = THREE.MathUtils.lerp(a.z, b.z, S(k, 0, 1)); R.position.set(x, max(THREE.MathUtils.lerp(a.y, b.y, S(k, .1, .75)), min(a.y, b.y)) + .35 * sin(k * PI), z); R.rotation.set(0, atan2((q.sube ? 1 : -1) * (b.x - a.x), (q.sube ? 1 : -1) * (b.z - a.z)), 0); y.vel = 2.4;
    if (u < 1) return true; this.trepa = null; y.vel = 0; if (q.sube) { y.haz?.('timon'); this.coloca(jug); son.cuero?.(); return false; }
    const r = R.rotation.y; jug.monta = null; R.position.copy(a); jug.rumbo = r; jug.dist = min(6, jug.dist0 ?? 3.9); jug.suelo = true; jug.cae0 = a.y; this.modo = 'espera'; this.alSoltar?.(); return false;
  }
  coloca(jug) { const y = jug.persona; this.timon(y.raiz.position); y.raiz.quaternion.copy(this.raiz.quaternion); y.vel = 0; y.aire = 0; y.cercano = false; if (y.clip?.n !== 'timon') y.haz?.('timon'); }
  /** Si se guarda la partida navegando, se despierta donde se embarcó. */
  base(jug) { if (this.amarre) jug.base = { x: this.amarre.x, y: this.amarre.y, z: this.amarre.z, r: this.rumbo }; else jug.base ??= { x: jug.persona.raiz.position.x, y: jug.persona.raiz.position.y, z: jug.persona.raiz.position.z, r: this.rumbo }; }
  guia(dt, yaw, quieto) { this.tope ??= 14; return super.guia(dt, yaw, quieto); }
  marcha(m, corre) { return corre ? this.tope ?? 14 : m < .62 ? BOGA : VELA; }
  camara(dt, jug, cam) { jug.dist = min(max(jug.dist, 17), 40); super.camara(dt, jug, cam); }
}
/**
 * El embarcadero de una fortaleza con mar: sale de una orilla a la que se llega andando y acaba donde ya hay fondo para la quilla.
 * Devuelve { x, z, y } de la punta, { bx, bz, br } de donde duerme el barco, o null si aquí no hay costa que valga.
 */
export async function embarcadero(z, R) {
  const d = z.d, o = z.obra, agua = d.agua; if (agua == null) return null; const alt = (x, k) => z.terr.y(x, k), hondo = (x, k) => alt(x, k) < agua - 1.9 && !o.dentro(x, k, agua - .5); let mejor = null, nota = 1e9; const v = V(), y = agua + 1.15, libre = (x, k, h) => { if (alt(x, k) > agua + .7) return false; for (let q = agua + .6; q < h; q += 3) if (o.dentro(x, k, q)) return false; return true; };
  // dos pasadas: primero, una orilla baja con una rampa; si todo es acantilado, una escalera de andamio hasta el agua
  for (const alto of [false, true]) { for (const c of R.orden) {
    const h = R.y[c], D = R.dist[c] * 1.6; if (h > agua + (alto ? 64 : 4.2) || D * .1 + (h - agua) * .3 > nota || alto && D < 9) continue; R.pos(c, v); const x = v.x, k = v.z;
    for (let i = 0; i < 16; i++) { const a = i * PI / 8, u = sin(a), w = cos(a), fin = alto ? 46 : 26; let L = 0; for (let s = 2; s <= fin; s += 1.5) { const g = alt(x + u * s, k + w * s); if (g > h + .35 || o.dentro(x + u * s, k + w * s, max(g, alto ? h : agua + .6))) break; if (hondo(x + u * s, k + w * s) && hondo(x + u * (s + 4), k + w * (s + 4)) && (!alto || [-5, -2.5, 0, 2.5, 5].every(q => [1.1, 3, 5].every(e => libre(x + u * (s + e) + w * q, k + w * (s + e) - u * q, h))))) { L = s + (alto ? 1 : 3); break; } } if (!L || !alto && (h - y) / L > .34) continue;
      const n = D * .1 + L * .9 + (h - agua) * .3; if (n >= nota) continue; const P = L + (alto ? 7.6 : 0), px = x + u * P, pz = k + w * P; let bien = null; for (const l of [1, -1]) { const f = alto ? 8 : 3, bx = px + w * 5.6 * l + u * f, bz = pz - u * 5.6 * l + w * f; /* con escalera, la popa queda más allá del andamio */ let ok = !(o.naves ?? []).some(n => H(n.x - bx - u * 7, n.z - bz - w * 7) < 17); for (const s of [-8, 0, 8, 15, 24, 34]) for (const q of [-2.6, 2.6]) if (!hondo(bx + u * s + w * q, bz + w * s - u * q)) ok = false; if (ok) { bien = { bx: bx + u * 7, bz: bz + w * 7, l }; break; } } if (!bien) continue; nota = n; mejor = { x0: x, z0: k, h, a, L, px, pz, alto, ...bien }; }
  } if (mejor) break; }
  if (!mejor) return null; const { x0, z0, h, a, L, px, pz, bx, bz, l, alto } = mejor, u = sin(a), w = cos(a), P = new Obra(alt); P.tipo_ = 'embarcadero'; const en = (s, e) => [x0 + u * s + w * e, z0 + w * s - u * e], pilote = (s, e, q, r = .13, solido = true) => { const [X, Z] = en(s, e), f = min(alt(X, Z), agua) - .5; if (q <= f) return; P.mete('tablas', new THREE.CylinderGeometry(r * .8, r, q - f, 7), X, (q + f) / 2, Z); if (solido) P.chocaC(X, Z, r + .02, f, q); }, tabla = (mat, an, la, s, e, q) => { const [X, Z] = en(s, e); P.caja(mat, an, .16, la, X, q - .16, Z, a, { solido: false }); P.choca(X, Z, an / 2 + .03, la / 2 + .03, a, q - .34, q); /* sin rendijas: el pie no se cuela entre tabla y tabla */ };
  const baranda = (s0, e0, q0, s1, e1, q1) => { const [X0, Z0] = en(s0, e0), [X1, Z1] = en(s1, e1), Lb = H(X1 - X0, Z1 - Z0, q1 - q0), ll = H(X1 - X0, Z1 - Z0), ry = atan2(X1 - X0, Z1 - Z0), n = max(1, Math.round(ll / 1.8)); for (const e of [.95, .5]) P.mete('tablas', new THREE.BoxGeometry(.07, .09, Lb), (X0 + X1) / 2, (q0 + q1) / 2 + e, (Z0 + Z1) / 2, ry, -Math.asin((q1 - q0) / Lb)); for (let i = 0; i <= n; i++) { const t = i / n; P.mete('tablas', new THREE.BoxGeometry(.09, 1.05, .09), X0 + (X1 - X0) * t, q0 + (q1 - q0) * t + .5, Z0 + (Z1 - Z0) * t, ry); } for (let i = 0; i < n; i++) { const t = (i + .5) / n, q = q0 + (q1 - q0) * t; P.choca(X0 + (X1 - X0) * t, Z0 + (Z1 - Z0) * t, .05, ll / n / 2, ry, min(q0, q1, q) + .1 - .4, q + 1); } };
  if (!alto) { const n = Math.ceil((L + 1.2) / .6); for (let i = 0; i < n; i++) { const s = i * .6, q = THREE.MathUtils.lerp(h + .06, y, S(s + .3, 0, L * .92)); tabla(i % 5 ? 'tablas' : 'tablasGrises', 2.7, .57, s + .1, 0, q); if (i % 4 === 0) for (const e of [-1.25, 1.25]) pilote(s + .1, e, q + (i % 8 === 0 ? .85 : .02)); } }
  else {
    // pasarela a la altura del borde, tramos en zigzag de doce peldaños con su descansillo, y todo sobre pies derechos que bajan hasta el fondo
    const T = L + 2.4, n = max(1, Math.ceil((h - y) / 3.5)), sube = (h - y) / n, K = 12, hu = .56, me = K * hu / 2, carril = i => T + (i % 2 ? .98 : -.98); for (let s = 0; s < L + .4; s += .6) tabla(Math.round(s / .6) % 5 ? 'tablas' : 'tablasGrises', 2.2, .57, s, 0, h + .04); for (const g of [1, -1]) { baranda(0, 1.1 * g, h, L - 1.6, 1.1 * g, h); baranda(L - 1.6, 1.1 * g, h, L - 1.6, (me + 1.5) * g, h); } baranda(L + .3, -me, h, L + .3, me + 1.5, h); baranda(L - 1.6, me + 1.5, h, L + .3, me + 1.5, h); baranda(L - 1.6, -me - 1.5, h, T, -me - 1.5, h); baranda(T + .1, -me + .1, h, T + 1.95, -me + .1, h); for (let s = 3; s < L; s += 4) for (const e of [-1.05, 1.05]) pilote(s, e, h - .1, .12, false);
    const D = 1.5, lado = i => i % 2 ? 1 : -1; /* arriba se llega por el centro: un descansillo a todo lo largo reparte hasta el primer tramo */ for (let e = -me - D; e < me + D - .2; e += .6) { if (e + .3 < -me + .1) tabla('tablas', .57, 3.9, T, e + .3, h + .04); tabla('tablas', .57, 1.9, L - .6, e + .3, h + .04); }
    for (let i = 0; i < n; i++) { const q0 = h - sube * i, s = carril(i), g = -lado(i); /* baja hacia el lado contrario al descansillo del que sale */ const e0 = lado(i) * me; for (let j = 0; j < K; j++) { const q = q0 - sube * (j + 1) / K, e = e0 + g * hu * (j + .5); tabla(j % 4 ? 'tablas' : 'tablasGrises', hu + .03, 1.84, s, e, q + .02); } const E = g * (me + D / 2), q1 = q0 - sube; if (i < n - 1) { tabla('tablasGrises', D, 3.9, T, E, q1 + .02); baranda(T - 1.95, g * (me + D), q1, T + 1.95, g * (me + D), q1); } baranda(s + (i % 2 ? .95 : -.95), e0, q0, s + (i % 2 ? .95 : -.95), e0 + g * me * 2, q1); }
    for (const e of [-me - D + .1, -me, 0, me, me + D - .1]) for (const s of [T - 2.02, T + 2.02]) pilote(s, e, e && s > T || abs(e) > me ? h - .15 : h - .2, .15, true); baranda(T - 1.95, -me - D, h, T + 1.95, -me - D, h); baranda(T + 1.95, -me - D, h, T + 1.95, -me, h);
    for (let s = L; s < L + 9.6; s += .6) tabla(Math.round(s / .6) % 5 ? 'tablas' : 'tablasGrises', s < L + 5 ? 2 * (me + D) : 4.6, .57, s, 0, y);
  }
  P.caja('tablas', 4.4, .18, 4.2, px, y - .18, pz, a, { y0: y - .5 }); for (const [e, s] of [[-2, 1.9], [2, 1.9], [-2, -1.9], [2, -1.9]]) { const X = px + w * e + u * s, Z = pz - u * e + w * s, f = min(alt(X, Z), agua) - .4; P.cilindro('tablas', .14, .12, y + .9 - f, X, f, Z, { n: 8 }); P.mete('paja', new THREE.TorusGeometry(.17, .035, 6, 14).rotateX(PI / 2), X, y + .45, Z); }
  const F = [px - w * 1.7 * l + u * 1.5, pz + u * 1.7 * l + w * 1.5]; P.mete('tablas', new THREE.CylinderGeometry(.055, .07, 2.6, 7), F[0], y + 1.3, F[1]); P.mete('hierro', new THREE.BoxGeometry(.26, .34, .26), F[0], y + 2.68, F[1]); P.mete('hierro', new THREE.ConeGeometry(.24, .2, 4).rotateY(PI / 4), F[0], y + 2.95, F[1]); const fa = new THREE.Mesh(new THREE.BoxGeometry(.2, .24, .2), new THREE.MeshBasicMaterial({ color: '#ffb765' })); fa.position.set(F[0], y + 2.68, F[1]);
  P.mete('tablas', new THREE.CylinderGeometry(.34, .3, .9, 12), px - w * 1.6 * l - u * 1.2, y + .45, pz + u * 1.6 * l - w * 1.2); P.chocaC(px - w * 1.6 * l - u * 1.2, pz + u * 1.6 * l - w * 1.2, .36, y, y + .9); P.mete('paja', new THREE.TorusGeometry(.3, .06, 8, 20).rotateX(PI / 2), px - w * .9 * l - u * 1.5, y + .06, pz + u * .9 * l - w * 1.5);
  P.tipo_ = null; const g = await P.termina(); g.add(fa); g.name = 'embarcadero'; z.escena.add(g); for (const [i, c] of P.col.entries()) { c.id = `${z.id}:embarcadero:${i}`; o.col.push(c); o.anota(c); }
  return { x: px, z: pz, y, x0, z0, h, a, l, bx, bz, br: a, alto, grupo: g, mira: V(px, y, pz) };
}
