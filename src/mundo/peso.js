// El peso de los cuerpos: quien recibe un empellón da un traspié, quien ve venir un caballo salta a un lado, quien no lo ve rueda y se levanta, y el viento de unas alas descoloca a cualquiera.
// Nadie muere aquí: de eso ya se ocupan las guerras.
import { son } from '../cliente/nucleo/audio.js';
import { DICE } from '../cliente/datos/pueblo.js';
const { sin, cos, hypot: H, atan2, min, max, abs, exp } = Math, dif = a => atan2(sin(a), cos(a)), azar = (a, b) => a + Math.random() * (b - a);
/** Velocidad a la que un traspié deja de ser un traspié (m/s). */
export const TUMBA = 3.1;
const crio = k => k.f?.nino || k.alto < 1.35;
export class Peso {
  constructor(campo) { this.c = campo; this.queja = 0; }
  /** Un cuerpo recibe un impulso de `f` m/s hacia (x, z). Los críos se apartan, pero ni caen ni encajan golpes. */
  empuja(k, x, z, f, { cae = false } = {}) {
    if (!k?.raiz || k.tendido && !k.rueda_) return; const L = H(x, z) || 1, i = k.ip ??= { x: 0, z: 0 }, m = crio(k) ? min(f, 1.4) : f; i.x += x / L * m; i.z += z / L * m; const v = H(i.x, i.z), t = 6.5; if (v > t) { i.x *= t / v; i.z *= t / v; }
    if (crio(k)) return; const q = k.raiz.position; k.encaja?.(min(1, .25 + f * .16), { x: q.x - x, z: q.z - z });
    if (cae && !k.rueda_) { k.rueda_ = azar(2.1, 3.2); k.tendido = true; k.caida = 2; k.caidaL = Math.random() < .5 ? 1 : -1; /* de costado, que es como rueda quien se protege */ k.cam = null; k.haz?.(null); son.cae(1.6); }
  }
  /** Mueve lo que quede de impulso. Devuelve si ese cuerpo está ocupado en no caerse (o en levantarse). */
  lleva(k, dt) {
    if (k.rueda_ > 0 && (k.rueda_ -= dt) <= 0) { k.rueda_ = 0; k.tendido = false; k.sacude = 1.3; }
    const i = k.ip, v = i ? H(i.x, i.z) : 0; if (v > .06) {
      const q = k.raiz.position, z = this.c.z, n = max(1, Math.ceil(v * dt / .15)); for (let a = 0; a < n; a++) { q.x += i.x * dt / n; q.z += i.z * dt / n; z.empuja(q, .28); } q.y += (z.suelo(q.x, q.z, q.y) - q.y) * min(1, 12 * dt); const e = exp(-(k.rueda_ ? 2.6 : 4.2) * dt); i.x *= e; i.z *= e;
      if (!k.tendido) k.vel = v; // los pies buscan el suelo mientras el cuerpo se va
      if (v > .9 || k.rueda_) return true;
    } else if (i) k.ip = null;
    if (k.rueda_ > 0) { k.vel = 0; return true; } if (k.sacude > 0) { k.sacude -= dt; k.vel = 0; k.haz?.('susto'); if (k.sacude <= 0) k.haz?.(null); return true; } return false;
  }
  protesta(k, l) { if (this.queja > 0 || !l || crio(k)) return; this.queja = 9; this.c.ui?.dice(k.nombre ?? 'Vecino', l[Math.random() * l.length | 0], 3); }
  /** Chocar corriendo contra alguien: los dos lo notan. `vx, vz`: a qué ibas. */
  choca(k, vx, vz) {
    const v = H(vx, vz), t = performance.now(); if (v < 3.4 || t < (k.choque_ ?? 0)) return false; k.choque_ = t + 900; const q = k.raiz.position, p = this.c.j.p, x = q.x - p.x, z = q.z - p.z, L = H(x, z) || 1, de = max(0, (x * vx + z * vz) / L); if (de < 2) return false;
    // sale despedido hacia donde ibas, un poco de lado: nadie choca de frente perfecto
    if (this.c.gente.l.includes(k)) this.empuja(k, x / L + vx / v * .8, z / L + vz / v * .8, de * .5); else if (!crio(k)) k.encaja?.(.5, p); /* los de tu casa no se mueven de su sitio: aguantan y te miran */ son.golpe({ arma: 'mazo', sobre: 'cuero', k: .35 }); this.c.yo.encaja?.(.3, q); this.protesta(k, DICE.empellon); return true;
  }
  avanza(dt) {
    this.queja = max(0, this.queja - dt); const c = this.c, j = c.j, h = j.monta; if (c.dentro) return; const l = c.gente?.l ?? [];
    if (h?.tipo === 'caballo' && h.v > 3.2) { const fx = sin(h.rumbo), fz = cos(h.rumbo); for (const k of l) this.caballo(k, h, fx, fz); }
    for (const d of c.drs ?? []) { if (d.enTierra || d.modo === 'posado' || d.modo === 'espera') continue; const dy = d.p.y - j.p.y; if (dy > 9 || dy < -4) continue; for (const k of l) { const q = k.raiz?.position; if (!q || k.sol || k.tendido) continue; const x = q.x - d.p.x, z = q.z - d.p.z, L = H(x, z); if (L > 13 || L < .5 || abs(q.y - d.p.y) > 11) continue; this.sopla(k, x / L, z / L, (1 - L / 13) * 9 * dt); } }
  }
  /** El aire de unas alas: empuja sin pegar. */
  sopla(k, x, z, f) { const i = k.ip ??= { x: 0, z: 0 }; i.x += x * f; i.z += z * f; const v = H(i.x, i.z); if (v > 2.6) { i.x *= 2.6 / v; i.z *= 2.6 / v; } }
  /** Un caballo que viene: quien lo ve salta a un lado; a quien pilla de espaldas y al galope, lo arrolla. */
  caballo(k, h, fx, fz) {
    const q = k.raiz?.position; if (!q || k.sol || k.tendido || abs(q.y - h.p.y) > 1.6) return; const x = q.x - h.p.x, z = q.z - h.p.z, de = x * fx + z * fz, la = x * fz - z * fx; if (de < -.6 || de > max(3, h.v * .75) || abs(la) > 1.15) return;
    const t = performance.now(), s = la >= 0 ? 1 : -1, ve = crio(k) || cos(dif(atan2(-x, -z) - k.raiz.rotation.y)) > -.25;
    if (ve && de > 1.3 && !(t < (k.salto_ ?? 0))) { k.salto_ = t + 1100; const i = k.ip ??= { x: 0, z: 0 }, f = 4.4; i.x += fz * s * f; i.z += -fx * s * f; k.haz?.('susto'); this.protesta(k, DICE.caballo); return; }
    if (de < 1.5 && abs(la) < .75 && !(t < (k.choque_ ?? 0))) { k.choque_ = t + 1500; if (h.v > 6.5 && !crio(k)) { this.empuja(k, fx + fz * s * .5, fz - fx * s * .5, h.v * .5, { cae: true }); h.v *= .72; this.protesta(k, DICE.arrollado); this.c.gente.atropello?.(k); } else this.empuja(k, fx * .4 + fz * s, fz * .4 - fx * s, 2.4); }
  }
}
