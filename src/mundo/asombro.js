// Lo que hace la gente cuando hay un dragón a la vista: levanta la cabeza, lo señala, le abre paso, hinca la rodilla o corre a casa.
// Solo pone gestos y pasos a la Gente que ya existe. Las batallas mandan sobre esto (guerra.js y gente.js).
import { DICE } from '../cliente/datos/pueblo.js';
import { murmullo, son } from '../cliente/nucleo/audio.js';
import { refugio } from './rutina.js';
const plano = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), dif = a => Math.atan2(Math.sin(a), Math.cos(a)), de = l => l[Math.random() * l.length | 0], azar = (a, b) => a + Math.random() * (b - a);
/** A menos de esto de un dragón en tierra, nadie se queda. */
const CERCA = 15, LEJOS = 34, VISTA = 95;
export class Asombro {
  constructor(g) { this.g = g; this.l = []; this.t = 0; this.voz = 0; }
  /** Los dragones que se ven, cuatro veces por segundo: dónde, a qué altura y si son de quien manda aquí. */
  mira(dt) {
    this.voz -= dt; if ((this.t -= dt) > 0) return; this.t = .25; const { g } = this, c = g.c, l = this.l; l.length = 0; if (c.dentro) return;
    for (const d of c.drs) if (d.d.raiz.visible !== false && (d.d.duerme ?? 0) < .5) l.push({ p: d.p, d, alto: d.p.y - (d.alt ?? 0) - c.z.terr.y(d.p.x, d.p.z), tierra: ['posado', 'espera'].includes(d.modo), propio: g.mandas || g.rel === 'aliada' });
    for (const j of c.guerra?.jinetes ?? []) if (!j.fuera && !j.bando) l.push({ p: j.d.p, d: j.d, alto: 30, tierra: false, propio: false });
    /* a una casa en guerra contigo le llega tu dragón: cuerno, una vez */
    const m = l.find(d => !d.propio && !d.tierra && d.alto < 60 && plano(d.p, c.j.p) < 70); if (m && !this.cuerno && g.rel === 'guerra' && !c.guerra?.viva && !g.tregua) { this.cuerno = true; son.cuerno(); g.ui.dice('Guardia', DICE.dragon.alerta, 4); } else if (!l.some(d => !d.propio)) this.cuerno = false;
  }
  di(k, l) { if (this.voz > 0 || plano(k.raiz.position, this.g.c.j.p) > 16) return; this.voz = azar(16, 30); const t = de(l); murmullo(t, k.f.sexo === 'f' ? 1.75 : 1); this.g.ui.dice(k.nombre, t, 3.5); }
  /** Le toca reaccionar a `k`. Devuelve cierto mientras lleve el mando de esta persona. */
  manda(k, dt) {
    const q = k.raiz.position, g = this.g; k.asC = (k.asC ?? azar(0, 3)) - dt; let D = null, m = 1e9; for (const d of this.l) { const e = plano(d.p, q); if (e < m) { m = e; D = d; } }
    let a = k.as; if (!D || m > VISTA) { if (a) this.deja(k); return false; }
    if (D.tierra && m < CERCA && a?.q !== 'aparta') { this.deja(k); const pt = this.hueco(k, D.p); if (pt) { g.ruta(k, pt); if (k.cam) { a = k.as = { q: 'aparta', a: pt, t: 9, s: k.pueblo ? .45 : 0 }; if (a.s) k.haz('susto'); this.di(k, DICE.dragon.aparta); } } }
    if (!a && k.asC <= 0) {
      const bajo = !D.tierra && D.alto < 45 && m < 45; if (!D.propio && k.pueblo && bajo) { k.asC = 30; this.di(k, DICE.dragon.miedo); g.huye(k, D.p); return true; }
      if (D.tierra ? m < LEJOS : true) { k.asC = azar(28, 60); const r = k.rasgo ?? .5, n = k.guardia ? (D.tierra ? 'firme' : 'otea') : D.tierra ? (g.rel === 'propia' && g.casa === 'targaryen' && r > .55 ? 'rodilla' : r > .3 ? 'otea' : 'senala') : g.rel === 'propia' && r > .72 ? 'celebra' : r > .35 ? 'alcielo' : 'otea'; a = k.as = { q: n, t: azar(5, 9) }; k.agacha = 0; this.di(k, g.rel === 'propia' ? n === 'rodilla' ? DICE.dragon.rodilla : DICE.dragon.gusto : DICE.dragon.pasmo); }
    }
    if (!a) return false; k.mira = D.p.clone(); if (D.tierra) k.mira.y += 2; a.t -= dt;
    if (a.q === 'aparta') { if (a.s > 0) { a.s -= dt; k.vel = 0; this.encara(k, D.p, dt, 7); if (a.s <= 0) k.haz(null); } else if (!g.anda(k, dt, m < 9 ? 3.2 : 2.1) || a.t < 0) { this.deja(k); k.asC = 1.2; k.ry = Math.atan2(D.p.x - q.x, D.p.z - q.z); } return true; }
    k.vel = 0; this.encara(k, D.p, dt, 4); k.haz(a.q === 'firme' ? null : a.q); if (a.t < 0) this.deja(k); return true;
  }
  encara(k, p, dt, v) { const q = k.raiz.position; k.raiz.rotation.y += dif(Math.atan2(p.x - q.x, p.z - q.z) - k.raiz.rotation.y) * Math.min(1, v * dt); k.ry = k.raiz.rotation.y; }
  deja(k) { if (!k.as) return; if (k.as.q === 'aparta') { k.cam = null; k.vel = 0; } k.as = null; k.haz(null); k.esp = azar(1, 5); }
  /** El sitio más a mano que no quede bajo el dragón. */
  hueco(k, p) { const q = k.raiz.position; let m = null, v = 1e9; for (const h of [...this.g.P, k.casa_]) { const e = plano(h, p); if (e < CERCA + 5) continue; const c = plano(h, q) + ((h.x - q.x) * (p.x - q.x) + (h.z - q.z) * (p.z - q.z) > 0 ? 25 : 0); if (c < v) { v = c; m = h; } } if (m) { /* cada cual en su hueco: no se amontonan */ const o = this.g.l.filter(x => x !== k && x.h).map(x => x.as?.a ?? x.raiz.position); m = this.g.c.rejilla.alrededor(m, 0, 5, 7).filter(h => plano(h, p) > CERCA + 2).sort((a, b) => plano(a, q) - plano(b, q)).find(h => o.every(x => plano(x, h) > 1.35)) ?? m; } return m ?? refugio(this.g, k, p)?.p; }
}
