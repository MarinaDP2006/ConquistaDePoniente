// El caballo de quien juega: acude cuando se le llama, se deja montar por el costado, va al paso, al trote y al galope, salta y no atraviesa nada.
// Vale igual en una fortaleza que en campo abierto: lo que cambia es el suelo que se le da. Quien monta lo ve como a cualquier otra montura (`j.monta`).
import * as THREE from 'three';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { pulsada, touchAxes } from '../cliente/nucleo/entrada.js';
import { vidaMax } from '../cliente/nucleo/campana.js';
import { son } from '../cliente/nucleo/audio.js';
import { sienta } from '../dragones/montura.js';
import { Caballo, CUADRA } from './caballo.js';
const { sin, cos, hypot: H, atan2, min, max, abs, PI } = Math, am = THREE.MathUtils.damp, cl = THREE.MathUtils.clamp, S = THREE.MathUtils.smoothstep, dif = a => atan2(sin(a), cos(a)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), EJE = V(0, 1, 0);
export const PASO = 1.7, TROTE = 4.6, GALOPE = 12.5;
/** Un caballo con los colores de la casa. `i`: cuál de los de su cuadra. */
export const criado = (casa, colores, i = 0) => new Caballo((CUADRA[casa] ?? CUADRA.tully)[i % 3], { color: colores?.color ?? '#5a4632', borde: colores?.claro ?? '#c9a24a' }, .97 + (i * .37 % 1) * .06);
/**
 * `suelo`: { cota(x, z, y) altura pisable; vale(x, z, y, v) si se puede ir ahí; empuja(p, r, dt) lo saca de los muros;
 *            camino(a, b)? puntos por los que ir; terreno(p) sobre qué pisa; }
 */
export class Corcel {
  tipo = 'caballo'; enTierra = true; lleva = null; trepa = null; modo = 'espera';
  constructor(caballo, suelo) { this.c = caballo; this.s = suelo; this.raiz = caballo.raiz; this.raiz.rotation.order = 'YXZ'; this.p = this.raiz.position; this.rumbo = this.raiz.rotation.y; this.v = 0; this.vy = 0; this.aire = false; this.pend = 0; this.t = 0; this.asiento = caballo.asiento; caballo.cota = (x, z) => { const l = (x - this.p.x) * sin(this.rumbo) + (z - this.p.z) * cos(this.rumbo), h = suelo.cota(x, z, this.p.y + .3); return h == null ? null : h - l * Math.tan(this.pend); }; }
  get vel() { return this.v; }
  pon(x, z, r, y) { this.p.set(x, y ?? this.s.cota(x, z, this.p.y) ?? 0, z); this.rumbo = this.raiz.rotation.y = r; this.v = this.vy = 0; this.aire = false; this.ruta = null; return this; }
  // ---------- moverse
  /** Un cuadro de marcha hacia `r` (o quieto si es null) a `vm`. Devuelve lo andado. */
  mueve(dt, r, vm, salta = false) {
    const p = this.p, s = this.s, d = r == null ? 0 : dif(r - this.rumbo), w = THREE.MathUtils.lerp(2.7, 1.15, min(1, this.v / GALOPE)); if (r != null && abs(d) > 1.2) vm = min(vm, this.v > 5 ? 3.4 : 1.1); const gi = r == null ? 0 : cl(d * 3.6, -w, w); this.gi = am(this.gi ?? 0, gi, 9, dt); this.rumbo = dif(this.rumbo + this.gi * dt);
    this.v = am(this.v, vm, vm > this.v ? 1.25 : 2.6, dt); if (this.v < .04 && !vm) this.v = 0; const ox = p.x, oz = p.z, L = this.v * dt, n = max(1, Math.ceil(L / .2)), fx = sin(this.rumbo), fz = cos(this.rumbo);
    for (let i = 0; i < n && L > 0; i++) { const x = p.x + fx * L / n, z = p.z + fz * L / n; if (s.vale(x, z, p.y, this.v)) { p.x = x; p.z = z; } else for (const a of [.45, -.45, .95, -.95]) { /* un tronco o una roca de frente: lo bordea */ const X = p.x + sin(this.rumbo + a) * L / n * .8, Z = p.z + cos(this.rumbo + a) * L / n * .8; if (s.vale(X, Z, p.y, this.v)) { p.x = X; p.z = Z; break; } } for (const k of [.95, 0, -.8]) { const q = this.q ??= V(); q.set(p.x + fx * k, p.y, p.z + fz * k); const a = q.x, b = q.z; s.empuja?.(q, this.v < 5 ? .36 : .46, dt / n); p.x += q.x - a; p.z += q.z - b; } }
    if (!L) for (const k of [.95, -.8]) { const q = this.q ??= V(); q.set(p.x + fx * k, p.y, p.z + fz * k); const a = q.x, b = q.z; s.empuja?.(q, .36, 0); p.x += q.x - a; p.z += q.z - b; }
    const an = H(p.x - ox, p.z - oz); if (dt && L > .004 && an < L * .55) this.v = am(this.v, an / dt, 9, dt); this.topa = L > .01 && an < L * .3;
    const g = s.cota(p.x, p.z, p.y) ?? p.y; if (salta && !this.aire) { this.vy = this.v > 3 ? 5.9 : 4.6; this.aire = true; this.y0 = p.y; son.casco?.(s.terreno?.(p), 1.4); } if (!this.aire && p.y - g > .9) { this.aire = true; this.vy = 0; this.y0 = p.y; }
    this.cayo = 0; if (this.aire) { this.vy -= 15 * dt; p.y += this.vy * dt; this.y0 = max(this.y0, p.y); if (p.y <= g && this.vy <= 0) { p.y = g; this.aire = false; this.cayo = this.y0 - g; son.cae?.(min(4, this.cayo + .8)); this.vy = 0; } } else p.y = am(p.y, g, 13, dt);
    const h1 = s.cota(p.x + fx * .85, p.z + fz * .85, p.y + .3) ?? g, h2 = s.cota(p.x - fx * .8, p.z - fz * .8, p.y + .3) ?? g; this.pend = am(this.pend, this.aire ? 0 : cl(atan2(h1 - h2, 1.65), -.45, .45), 7, dt); this.pinta(dt); return an;
  }
  pinta(dt) { const c = this.c; c.v = this.v; c.giro = this.gi ?? 0; c.salta = am(c.salta, this.aire ? cl(.55 + this.vy * .12, .15, 1) : 0, 9, dt); this.raiz.rotation.set(-this.pend, this.rumbo, 0); c.anima(dt); if (this.v > .5 && !this.aire) { const n = this.v < 2.1 ? 4 : this.v < 5.4 ? 2 : 3, f = Math.floor(c.fase * n); if (f !== this.fz) { this.fz = f; const L = this.oido ? this.oido.distanceTo(this.p) : 0; if (L < 40) son.casco?.(this.s.terreno?.(this.p), (.5 + min(1, this.v / 11) * .8) / (1 + (L / 9) ** 2)); } } }
  // ---------- por su cuenta
  /** Acude a quien llama y se queda a dos pasos de su costado. */
  llama(quien) { this.modo = 'viene'; this.fin = this.s.angosto?.(quien) ? this.s.aparte(quien) : null; /* bajo un arco no se planta: espera al lado */ this.a = this.fin ?? quien; this.ruta = this.s.camino?.(this.p, this.a) ?? null; this.tv = this.atasco = 0; this.c.pace = 0; son.relincha?.(.6); }
  avanza(dt, quien) {
    this.oido = quien; this.t += dt; if (this.modo === 'viene') { const q = this.a, dx = q.x - this.p.x, dz = q.z - this.p.z, D = H(dx, dz); this.tv += dt; if (D < (this.fin ? 1.3 : 2.9) || this.tv > 25) { const s = !this.fin && this.tv < 25 && this.s.angosto?.(this.p) && this.s.aparte(this.p); if (s) { this.a = this.fin = s; this.ruta = this.s.camino?.(this.p, s) ?? null; return this.mueve(dt, null, 0); } this.modo = 'espera'; this.t = 0; return this.mueve(dt, null, 0); }
      const l = this.ruta; while (l?.length && H(l[0].x - this.p.x, l[0].z - this.p.z) < 1.9) l.shift(); if (l && D < 7) l.length = 0; const m = l?.[0] ?? q, lejos = l?.length ? l.length * 1.6 + D * .3 : D; this.mueve(dt, atan2(m.x - this.p.x, m.z - this.p.z), D < 5 ? 1.6 : lejos < 13 ? 3.6 : 7.5);
      this.atasco = this.topa || this.v < .3 && this.tv > 2 ? this.atasco + dt : max(0, this.atasco - dt); if (this.atasco > 1.6) { this.atasco = 0; const s = this.s.junto?.(q); if (s) this.pon(s.x, s.z, atan2(q.x - s.x, q.z - s.z), s.y); } return; }
    // esperando: mira a quien tiene cerca, y si se aburre pace
    const L = quien ? H(quien.x - this.p.x, quien.z - this.p.z) : 99, c = this.c; c.miraA = am(c.miraA, L < 9 ? cl(dif(atan2(quien.x - this.p.x, quien.z - this.p.z) - this.rumbo), -1, 1) : 0, 2.5, dt); c.pace = am(c.pace, this.t > 9 && L > 3.2 && (this.t * .11 | 0) % 3 !== 2 ? 1 : 0, 1.4, dt); this.mueve(dt, null, 0);
    c.asiento?.riendas.tensa(null, null); if (!this.sueltos) { c.calza(null); this.sueltos = true; }
  }
  /** Lo que ocupa, para que nadie lo cruce a pie. */
  bultos() { const x = sin(this.rumbo), z = cos(this.rumbo); return [.95, .3, -.35, -.95].map(k => [this.p.x + x * k, this.p.z + z * k, .42]); }
  // ---------- quien monta
  costado(l, k = .92) { const r = this.rumbo; return V(this.p.x + cos(r) * l * k + sin(r) * .08, 0, this.p.z - sin(r) * l * k + cos(r) * .08); }
  monta(jug, ya = false) {
    const y = jug.persona; this.modo = 'montado'; this.sueltos = false; this.c.pace = 0; this.c.miraA = 0; jug.monta = this; jug.fija = null; jug.dist0 = jug.dist; jug.dist = max(jug.dist, 5.6); jug.v?.set(0, 0, 0); if (ya) { y.monta = true; this.coloca(jug); this.base(jug); return; }
    const p = y.raiz.position, l = sin(atan2(p.x - this.p.x, p.z - this.p.z) - this.rumbo) < 0 ? -1 : 1, a = this.costado(l), L = H(a.x - p.x, a.z - p.z); a.y = this.s.cota(a.x, a.z, p.y + .4) ?? p.y; this.trepa = { sube: true, l, t: 0, T: .78, de: p.clone(), a, anda: L > .25 ? L / 3.2 : 0, ta: 0 }; y.agacha = 0; this.base(jug);
  }
  /** Bajarse: por la izquierda si se puede. Devuelve el motivo si no hay sitio. */
  baja(jug) { if (this.trepa) return ''; if (this.v > 5.4) { this.frena = true; } for (const l of [1, -1]) { const a = this.costado(l), y = this.s.cota(a.x, a.z, this.p.y + .5); if (y == null || abs(y - this.p.y) > 1 || !this.s.vale(a.x, a.z, this.p.y, 0) || this.s.ocupado?.(a.x, a.z, y)) continue; a.y = y; this.trepa = { sube: false, l, t: 0, T: .62, a, anda: 0 }; son.cuero?.(); return ''; } return 'Aquí no hay sitio para poner el pie.'; }
  aterriza(jug) { return this.baja(jug); }
  escala(dt, jug) {
    const q = this.trepa, y = jug.persona, R = y.raiz; this.mueve(dt, null, 0); if (q.sube && q.ta < q.anda) { q.ta += dt; const u = min(1, q.ta / q.anda), r = atan2(q.a.x - q.de.x, q.a.z - q.de.z); R.position.lerpVectors(q.de, q.a, u); R.position.y = this.s.cota(R.position.x, R.position.z, R.position.y + .4) ?? R.position.y; R.rotation.set(0, r, 0); y.vel = 3.2; if (u >= 1) son.cuero?.(); return true; }
    if (!q.sube) { const a = this.costado(q.l), g = this.s.cota(a.x, a.z, this.p.y + .5); q.a.set(a.x, g ?? q.a.y, a.z); } q.t += dt; const u = min(1, q.t / q.T), k = q.sube ? u : 1 - u; y.monta = k > .45; if (y.haz) { const g = k > .02 && k <= .45 ? 'trepa' : null; if (g !== q.g) y.haz(q.g = g); }
    sienta(this.asiento, this.raiz, y); const P = R.position.clone(), Q = R.quaternion.clone(), h = S(k, .28, .86), v = S(k, .04, .62); R.position.set(THREE.MathUtils.lerp(q.a.x, P.x, h), THREE.MathUtils.lerp(q.a.y, P.y, v) + .2 * sin(PI * S(k, .3, .95)), THREE.MathUtils.lerp(q.a.z, P.z, h)); R.quaternion.setFromAxisAngle(EJE, this.rumbo - q.l * PI / 2).slerp(Q, S(k, .4, .92)); R.updateMatrixWorld(true); y.vel = 0; this.c.calza(k > .8 ? y : null);
    if (u < 1) return true; this.trepa = null; if (q.sube) return false; this.suelta(jug, q); return false;
  }
  suelta(jug, q) { const y = jug.persona, r = this.rumbo - q.l * PI / 2; jug.monta = null; y.monta = false; y.haz?.(null); y.raiz.rotation.set(0, r, 0); y.raiz.position.copy(q.a); jug.rumbo = r; jug.dist = min(6, jug.dist0 ?? 3.9); jug.suelo = true; jug.cae0 = q.a.y; this.modo = 'espera'; this.t = 0; this.sueltos = false; this.alSoltar?.(); }
  coloca(jug) { sienta(this.asiento, this.raiz, jug.persona); this.c.calza(jug.persona); }
  /** Dónde se despierta si se guarda la partida montado. */
  base(jug) { jug.base = { x: this.p.x, y: this.p.y, z: this.p.z, r: this.rumbo }; }
  /** Lo que se pide con las teclas, la palanca o los dedos: hacia dónde mira la cámara, como a pie. */
  guia(dt, yaw, quieto) {
    const mx = quieto ? 0 : (pulsada('izquierda') ? 1 : 0) - (pulsada('derecha') ? 1 : 0) - touchAxes.x, mz = quieto ? 0 : (pulsada('adelante') ? 1 : 0) - (pulsada('atras') ? 1 : 0) - touchAxes.y, m = min(1, H(mx, mz)); if (m < .08) { this.fijo = false; return this.mueve(dt, null, 0, this.pide()); }
    const corre = ajustes.correrFijo ? this.fijo : pulsada('correr'); return this.mueve(dt, yaw + atan2(mx, mz), this.marcha(m, corre), this.pide());
  }
  marcha(m, corre) { return corre ? this.tope ?? GALOPE : m < .62 ? PASO : TROTE; }
  pide() { const s = pulsada('saltar'), r = s && !this.sA; this.sA = s; return r; }
  vuela(dt, jug, cam) {
    const e = jug.e; if (this.trepa) { if (this.escala(dt, jug) || jug.monta) this.camara(dt, jug, cam); else jug.camara(dt, cam); return; }
    if (jug.pide?.salta) jug.pide.salta = 0; if (ajustes.correrFijo && jug.correOn) { this.fijo = !this.fijo; jug.correOn = false; } const an = this.guia(dt, jug.yaw, jug.quieto); jug.rumbo = this.rumbo; jug.recorrido += an; if (this.cayo > 7) jug.hiere((this.cayo - 6) * 8); this.coloca(jug); this.base(jug);
    e.aguante = min(100, e.aguante + dt * 14); jug.golpeado = max(0, (jug.golpeado ?? 0) - dt); if (!jug.golpeado) e.vida = min(vidaMax(e), e.vida + dt * 3); if (this.v > 6.5) this.arrolla?.(this.p, this.rumbo, this.v); this.camara(dt, jug, cam);
  }
  camara(dt, jug, cam) {
    const p = this.p, F = jug.foco, k = this.trepa ? 7 : 15; F.x = am(F.x, p.x, k, dt); F.z = am(F.z, p.z, k, dt); F.y = am(F.y, p.y, 9, dt); if (F.distanceTo(p) > 6) F.copy(p); const f = F.clone(); f.y += (this.alza ?? 2.25) * this.c.tam; const c = cos(jug.pitch), d = V(-sin(jug.yaw) * c, sin(jug.pitch), -cos(jug.yaw) * c); f.x -= cos(jug.yaw) * .35; f.z += sin(jug.yaw) * .35;
    const L = jug.zona?.libre?.(f, f.clone().addScaledVector(d, jug.dist)) ?? jug.dist; jug.distR = L < jug.distR ? L : am(jug.distR, L, 4, dt); cam.position.copy(f).addScaledVector(d, jug.distR); jug.vibra = max(0, jug.vibra - dt * 2.4); cam.lookAt(f.x, f.y + .06, f.z); jug.persona.raiz.visible = jug.distR > .9; const fo = ajustes.fov + (this.v > 8 && !ajustes.reducir ? 7 : 0); if (abs(cam.fov - fo) > .02) { cam.fov = am(cam.fov, fo, 3, dt); cam.updateProjectionMatrix(); }
  }
  // ---------- lo que un caballo no hace
  esquiva() { return false; }
  usaHabilidad() { return null; }
  quita() { this.c.quita(); }
}
