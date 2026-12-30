// La escolta de quien no es soldado de oficio: dos de los suyos, siempre. En la calle los mueve el combate; aquí, donde no se pelea (bajo techo y en campo abierto).
import * as THREE from 'three';
import { recluta } from '../personajes/tropas.js';
import { apartaDeLaVista, formacionEscolta } from './escolta.js';
const { sin, cos, atan2, hypot: H, exp, max, min } = Math, dif = a => atan2(sin(a), cos(a));
export class Escolta {
  /** `suelo(x, z, y)`: cota que se pisa. `empuja(p)`: saca de las paredes. `pisa(x, z)`: si se puede estar ahí. */
  constructor(casa, escena, { suelo, empuja, pisa, n = 2 }) { this.casa = casa; this.escena = escena; this.suelo = suelo; this.empuja = empuja; this.pisa = pisa; this.n = n; this.l = []; this.vivo = true; this.rf = null; }
  /** Llegan andando desde detrás, no brotan del suelo. */
  async llega(p, r, lejos = 2) {
    this.rf = r; for (let i = 0; i < this.n; i++) { const k = await recluta('guardia-' + this.casa); if (!this.vivo) { k.quita(); return this; } const l = i % 2 ? 1 : -1; let x = p.x - sin(r) * lejos + cos(r) * l, z = p.z - cos(r) * lejos - sin(r) * l; if (this.pisa && !this.pisa(x, z)) { x = p.x; z = p.z; } k.raiz.position.set(x, this.suelo(x, z, p.y + .5), z); k.raiz.rotation.y = r; k.pisa = (x, z, y) => this.suelo(x, z, y); k.cercano = true; k.raiz.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.escena.add(k.raiz); this.l.push({ k, l, r, v: 0 }); } return this;
  }
  avanza(dt, p, r, vel = 0, yaw = null) {
    if (this.rf == null) this.rf = r; if (vel > .5) this.rf += dif(r - this.rf) * (1 - exp(-2.4 * dt));
    for (const s of this.l) {
      const q = s.k.raiz.position, R = this.rf, ox = q.x, oz = q.z, h = formacionEscolta(p.x, p.z, R, 1.6, .3)[s.l < 0 ? 0 : 1], { x: tx, z: tz } = yaw == null ? h : apartaDeLaVista(h, p, yaw, s.l), dx = tx - q.x, dz = tz - q.z, d = H(dx, dz), quiere = d > .45 ? min(5.6, .5 + d * 1.5) : 0; s.v += (quiere - s.v) * (1 - exp(-7 * dt));
      if (d > .1) { const x = q.x + dx / d * min(d, s.v * dt), z = q.z + dz / d * min(d, s.v * dt); if (!this.pisa || this.pisa(x, z)) { q.x = x; q.z = z; } else if (this.pisa(x, q.z)) q.x = x; else if (this.pisa(q.x, z)) q.z = z; }
      for (const o of [p, ...this.l.filter(o => o !== s).map(o => o.k.raiz.position)]) { const a = q.x - o.x, b = q.z - o.z, e = H(a, b) || .01; if (e < .85) { q.x += a / e * (.85 - e) * min(1, 8 * dt); q.z += b / e * (.85 - e) * min(1, 8 * dt); } }
      this.empuja?.(q); if (d > 24) { q.x = tx; q.z = tz; if (this.pisa && !this.pisa(tx, tz)) { q.x = p.x; q.z = p.z; } } q.y += (this.suelo(q.x, q.z, q.y + .3) - q.y) * min(1, 14 * dt); if (Math.abs(q.y - p.y) > 6) q.y = this.suelo(q.x, q.z, p.y + .5);
      const av = min(5.6, H(q.x - ox, q.z - oz) / (dt || 1)), anda = av > .5; s.r += dif((anda ? atan2(q.x - ox, q.z - oz) : R + s.l * .5) - s.r) * (1 - exp(-(anda ? 9 : 3) * dt)); s.k.raiz.rotation.y = s.r; s.k.vel = max(0, av); s.k.haz(av > .7 && av < 3 ? 'marcha' : anda ? null : 'espera'); s.k.anima(dt);
    }
  }
  quita() { this.vivo = false; for (const s of this.l) s.k.quita(); this.l = []; }
}
