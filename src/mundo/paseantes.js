// El gentío: vecinos que van y vienen, charlan en corro y trabajan, además de los que Gente mueve de cerca. Dibujados en grupo, así que caben decenas.
// Si hay acero o un dragón encima corren a la puerta más próxima y no vuelven hasta que pasa.
import { hornea, Multitud } from '../personajes/multitud.js';
import { refugio } from './rutina.js';
import { despejados, escondite } from './sitio.js';
import { TIERRA, ANIMO } from '../cliente/datos/pueblo.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
const { sin, cos, max, min, abs, hypot: H, atan2 } = Math, dif = a => atan2(sin(a), cos(a)), azar = (a, b) => a + Math.random() * (b - a), CLIPS = ['anda', 'espera', 'habla1', 'escucha', 'acarrea', 'porta', 'barre', 'corre', 'refugia'], CUANTOS = { baja: 10, media: 20, alta: 32, ultra: 46 };
export class Paseantes {
  constructor(campo) { this.c = campo; this.g = []; this.cola = []; this.vivo = true; this.calma = 0; }
  async monta() {
    const c = this.c, G = c.gente, n0 = CUANTOS[ajustes.calidad === 'auto' ? ajustes.perfilAuto ?? 'media' : ajustes.calidad] ?? 20, n = G.rel === 'ruina' ? 4 : n0, R = c.rejilla; if (!R) return this;
    const P = this.P = despejados(c.z, R.puntos(Math.ceil(n * .8), 'gentio' + c.e.zona, { min: 5, max: 66, sep: 4.5 })); if (P.length < 4) return this;
    for (const [s, de] of [['m', 'vecino-'], ['f', 'vecina-']]) {
      const h = await hornea(de + G.casa, CLIPS, .028).catch(() => null); if (!this.vivo) return this; if (!h) continue; const m = new Multitud(h, n >> 1); m.sexo = s; m.l.forEach((f, i) => { // de cada cinco: dos en corro, dos de paseo y uno a lo suyo
        const p = P[(i * 3 + (i % 5 < 2 ? 0 : s === 'f' ? 1 : 2)) % P.length], corro = i % 5 < 2, a = s === 'm' ? 0 : Math.PI; f.of = corro ? 0 : i % 5 < 4 ? 1 : 2; f.sexo = s; f.i = i; f.casa = p.clone(); if (corro) { f.casa.x += sin(a) * .62; f.casa.z += cos(a) * .62; f.mira = a + Math.PI; } f.p.copy(f.casa); f.r = f.mira ?? azar(-3, 3); f.brio = azar(1, 1.35); f.esp = azar(0, 8); f.clip = 'espera'; f.t0 = i * 3.7; f.obra = i % 2 ? 'barre' : 'acarrea'; }); c.escena.add(m.m); this.g.push(m); }
    this.listo = true; return this;
  }
  /** Una ruta por cuadro como mucho: buscar camino cuesta y nadie tiene tanta prisa. */
  pide(f, p) { if (f.pide) return; f.pide = p; this.cola.push(f); }
  anda(f, v, dt) { let t = f.cam?.[f.k]; while (t && H(t.x - f.p.x, t.z - f.p.z) < .5) t = f.cam[++f.k]; if (!t) { f.cam = null; return false; } const x = t.x - f.p.x, z = t.z - f.p.z, L = H(x, z) || 1; f.p.x += x / L * v * dt; f.p.z += z / L * v * dt; f.r += dif(atan2(x, z) - f.r) * min(1, 7 * dt); return true; }
  avanza(dt) {
    if (!this.listo) return; const c = this.c, j = c.j.p, z = c.z, drag = c.drs.find(d => d.modo !== 'posado' && d.p.y - j.y < 40 && !c.j.monta), peligro = c.combate.activo ? c.combate.enemigos.find(e => e.pie)?.q ?? j : (this.alarma = max(0, (this.alarma ?? 0) - dt)) > 0 ? j : null; this.calma = peligro ? 14 : max(0, this.calma - dt); const oculta = !!c.gente.sinP; this.q = (this.q ?? 0) + 1;
    const f0 = this.cola.shift(); if (f0) { f0.cam = c.rejilla.camino(f0.p.x, f0.p.z, f0.pide.x, f0.pide.z); f0.k = 0; if (!f0.cam.length) f0.cam = null; f0.pide = null; }
    for (const m of this.g) { for (const f of m.l) {
      f.t0 += dt; const dj = H(f.p.x - j.x, f.p.z - j.z), susto = peligro && H(f.p.x - peligro.x, f.p.z - peligro.z) < 70 ? peligro : drag && H(f.p.x - drag.p.x, f.p.z - drag.p.z) < 32 ? drag.p : null; let clip = 'espera';
      if (susto && !f.huye) { f.huye = true; f.cam = null; const q = refugio(c.gente, { raiz: { position: f.p } }, susto); f.meta = q?.p ?? null; const r = q?.p ?? (c.gente.P && escondite(c.gente, f.p, susto)); if (r) this.pide(f, r); }
      if (f.huye) {
        if (!f.dentro) { if (f.cam || f.pide) { if (f.cam) { this.anda(f, 3.9, dt); clip = 'corre'; } else clip = 'refugia'; if (f.meta && H(f.meta.x - f.p.x, f.meta.z - f.p.z) < 1.8) f.dentro = true; } else clip = 'refugia'; }
        if (!susto && !this.calma) { f.huye = f.dentro = false; f.cam = null; f.esp = azar(1, 6); this.pide(f, f.casa); }
      } else if (this.habla === f) { f.r += dif(atan2(j.x - f.p.x, j.z - f.p.z) - f.r) * min(1, 6 * dt); clip = 'habla1'; if (dj > 5 || (this.rato -= dt) < 0) this.habla = null; }
      else if (f.cam) { clip = f.of === 2 && f.obra === 'acarrea' ? 'porta' : 'anda'; this.anda(f, f.brio, dt); }
      else if (!f.pide) {
        if (f.of === 0) { if (H(f.casa.x - f.p.x, f.casa.z - f.p.z) > 1) this.pide(f, f.casa); else { f.p.x += (f.casa.x - f.p.x) * min(1, 3 * dt); f.p.z += (f.casa.z - f.p.z) * min(1, 3 * dt); f.r += dif(f.mira - f.r) * min(1, 4 * dt); clip = ((this.q / 260 + f.i) | 0) % 2 === (f.sexo === 'm' ? 0 : 1) ? 'habla1' : 'escucha'; } }
        else if ((f.esp -= dt) < 0) { f.esp = f.of === 1 ? azar(3, 11) : f.obra === 'acarrea' ? azar(3, 7) : azar(14, 28); this.pide(f, f.of === 1 || Math.random() < .5 ? this.P[Math.random() * this.P.length | 0] : f.casa); } else clip = f.of === 2 ? f.obra : 'espera';
      }
      if (dj < .95 && dj > .01 && !f.dentro) { const jv = c.j.v, ux = (f.p.x - j.x) / dj, uz = (f.p.z - j.z) / dj, de = max(0, jv.x * ux + jv.z * uz), k = (.95 - dj) * 9 * dt; f.p.x += ux * k; f.p.z += uz * k; /* se hace a un lado; si le entras corriendo, sale trastabillando */ if (de > 1.2) { f.ix = ux * de * .8; f.iz = uz * de * .8; } if (dj < .55) { f.p.x = j.x + ux * .55; f.p.z = j.z + uz * .55; } }
      const cab = c.j.monta; if (cab?.tipo === 'caballo' && cab.v > 3 && dj < max(4, cab.v * .8)) { const fx = sin(cab.rumbo), fz = cos(cab.rumbo), x = f.p.x - cab.p.x, z = f.p.z - cab.p.z, de = x * fx + z * fz, la = x * fz - z * fx; if (de > -.5 && abs(la) < 1.2) { const s = la >= 0 ? 1 : -1; f.ix = fz * s * 3.8; f.iz = -fx * s * 3.8; } }
      if (f.ix || f.iz) { const v = H(f.ix, f.iz); f.p.x += f.ix * dt; f.p.z += f.iz * dt; const e = Math.exp(-4 * dt); f.ix *= e; f.iz *= e; if (v > .7) clip = v > 2.2 ? 'corre' : 'anda'; else if (v < .08) f.ix = f.iz = 0; } if (dj < 60 || (this.q + f.i) % 4 === 0) { z.empuja(f.p, .32); f.p.y += (z.suelo(f.p.x, f.p.z, f.p.y + .3) - f.p.y) * min(1, 12 * dt); }
      f.fuera = f.dentro || oculta; m.pon(f, clip);
    } m.avanza(dt); }
  }
  cerca(p) { let q = null, d = 2.3; if (this.listo && !this.c.gente.sinP) for (const m of this.g) for (const f of m.l) { const L = f.p.distanceTo(p); if (!f.huye && !f.fuera && L < d) { d = L; q = f; } } return q && { p: q.p, txt: q.sexo === 'f' ? 'Hablar con la vecina' : 'Hablar con el vecino', usa: () => this.saluda(q) }; }
  saluda(f) { const G = this.c.gente, l = [...(ANIMO[G.rel] ?? ANIMO.neutral)[1], ...TIERRA[G.casa] ?? []], t = l[(f.i + (f.dicho = (f.dicho ?? 0) + 1)) % l.length]; this.habla = f; this.rato = 5; f.cam = null; f.esp = azar(4, 8); G.ui.dice(f.sexo === 'f' ? 'Vecina' : 'Vecino', t, 5); }
  quita() { this.vivo = false; for (const m of this.g) m.quita(); }
}
