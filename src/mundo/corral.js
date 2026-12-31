// Los animales de cada plaza: gallinas en los patios, perros que rondan, gatos junto a las puertas, ganado en los claros y aves encima. Nunca dentro de un muro ni en el agua.
import { Rebano, Bandada } from './animales.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { son } from '../cliente/nucleo/audio.js';
const { sin, cos, hypot: H, PI } = Math, CUANTO = { baja: .5, media: 1, alta: 1.3, ultra: 1.7 };
/** Qué se cría en cada tierra: [especie, cuántos, radio de querencia, desde, hasta]. */
const CRIA = {
  nieve: [['mastin', 3, 22, 8, 50], ['gallina', 7, 8, 10, 50], ['oveja', 9, 14, 40, 130], ['cabra', 4, 10, 30, 110]], volcan: [['mastin', 2, 20, 8, 50], ['gallina', 6, 7, 10, 50], ['cabra', 8, 14, 30, 130], ['gato', 3, 9, 8, 46]],
  montana: [['cabra', 10, 16, 20, 130], ['mastin', 2, 20, 8, 50], ['gallina', 6, 7, 10, 50], ['gato', 2, 9, 8, 46]], costa: [['perro', 3, 24, 8, 60], ['gallina', 9, 8, 10, 55], ['cabra', 5, 12, 30, 110], ['gato', 4, 9, 8, 50], ['cerdo', 3, 8, 24, 90]],
  desierto: [['cabra', 10, 16, 20, 130], ['perro', 3, 24, 8, 60], ['gallina', 7, 8, 10, 50], ['gato', 3, 9, 8, 50]], verde: [['perro', 3, 24, 8, 60], ['gallina', 10, 8, 10, 55], ['oveja', 11, 16, 40, 140], ['vaca', 5, 18, 50, 150], ['cerdo', 5, 9, 24, 90], ['gato', 3, 9, 8, 50]],
};
export class Corral {
  constructor(campo) {
    const z = campo.z, d = z.d, ag = d.agua ?? -1e9; this.c = campo; this.l = []; const k = CUANTO[ajustes.calidad === 'auto' ? ajustes.perfilAuto ?? 'media' : ajustes.calidad] ?? 1, suelo = (x, y) => { const t = z.terr.y(x, y); return t < ag + .6 || H(x, y) > 235 ? null : t; }, estorba = (p, r) => z.empuja(p, r, .8), [ix, iz] = d.inicio;
    const libre = (x, y, r) => { const t = suelo(x, y); if (t == null || z.obra.dentro(x, y, t)) return false; for (let i = 0; i < 6; i++) { const q = suelo(x + sin(i * 1.047) * r, y + cos(i * 1.047) * r); if (q == null || Math.abs(q - t) > r * .34) return false; } return true; };
    const sitio = (a, b, r) => { for (let i = 0; i < 90; i++) { const q = Math.random() * 2 * PI, R = a + Math.random() * (b - a), x = ix * .5 + sin(q) * R, y = iz * .5 + cos(q) * R; if (libre(x, y, r) && this.l.every(o => H(o.x - x, o.z - y) > 9)) return [x, y]; } return null; };
    for (const [q, n, rad, a, b] of CRIA[d.bioma] ?? CRIA.verde) { const N = Math.max(1, Math.round(n * k)), suelto = ['perro', 'mastin', 'gato'].includes(q), r = new Rebano(z.escena, q, N, { suelo, estorba }); let c = suelto ? null : sitio(a, b, Math.min(6, rad * .5)); if (!suelto && !c) { r.quita(); continue; } let vivos = 0; for (let i = 0; i < N; i++) { if (suelto) c = sitio(a, b, 2); if (c && r.pon(i, c[0], c[1], rad)) vivos++; } if (!vivos) { r.quita(); continue; } r.x = c?.[0] ?? 0; r.z = c?.[1] ?? 0; this.l.push(r); }
    const mar = d.agua != null, n = Math.round(14 * k); this.aves = new Bandada(z.escena, mar ? 'gaviota' : 'cuervo', n); const [ax, az] = mar ? this.orilla(d, ag) : [ix * .4, iz * .4]; this.aves.pon(ax, Math.max(ag, z.terr.y(ax, az)) + 12, az);
  }
  orilla(d, ag) { const T = this.c.z.terr; for (let R = 60; R < 220; R += 12) for (let i = 0; i < 24; i++) { const x = sin(i * .262) * R, z = cos(i * .262) * R; if (T.y(x, z) < ag - 1) return [x, z]; } return [d.inicio[0], d.inicio[1]]; }
  /** Un bicho se hace oír desde donde está: más bajo cuanto más lejos, y por su lado. */
  suena(k, p, f = 1) { const j = this.c.j, x = p.x - j.p.x, z = p.z - j.p.z, L = H(x, z), a = j.yaw ?? 0; if (L > 45 || this.c.dentro) return; son.bicho(k, [f * (1 - L / 45) ** 1.6, L > .5 ? (z * sin(a) - x * cos(a)) / L * .85 : 0]); }
  /** De vez en cuando, uno de los que hay cerca dice lo suyo. De noche callan casi todos. */
  charla(dt) {
    if ((this.tv = (this.tv ?? 3) - dt) > 0) return; const j = this.c.j.p, h = this.c.z.jornada?.h ?? 12, noche = h < 6 || h > 21; this.tv = (4 + Math.random() * 7) * (noche ? 3 : 1); let m = null, d = 34; for (const r of this.l) { if (noche && !r.perro && r.k !== 'gato') continue; const f = r.l[Math.random() * r.l.length | 0]; if (!f.c || f.tumba > .5) continue; const L = H(f.p.x - j.x, f.p.z - j.z) * (.6 + Math.random() * .8); if (L < d) { d = L; m = [r.k, f.p]; } } if (m) this.suena(...m, .75); else if (!noche && Math.random() < .4) son.bicho(this.aves.k, [.22, Math.random() * 1.6 - .8]);
  }
  avanza(dt) {
    const j = this.c.j.p, lucha = this.c.combate.activo, drag = this.c.drs.find(d => d.p.distanceTo(j) < 120 && d.modo !== 'posado' && d.p.y - j.y < 45), mi = drag ? { x: drag.p.x, z: drag.p.z, r: 46 } : lucha ? { x: j.x, z: j.z, r: 22 } : { x: j.x, z: j.z, r: this.c.yo.vel > 4 ? 4.5 : .9 };
    for (const r of this.l) if (H(r.x - j.x, r.z - j.z) < 170) { r.asusta ??= (k, p) => { const t = performance.now(); if (t > (this.susto ?? 0)) { this.susto = t + 1600; this.suena(k, p); } }; r.dice ??= (k, p) => this.suena(k, p, .9); r.avanza(dt, r.perro && mi.r < 2 ? { ...mi, r: 0 } : mi, lucha || drag || this.c.j.monta ? null : { x: j.x, z: j.z, corre: this.c.yo.vel > 4.4 }); } this.charla(dt); this.aves.avanza(dt);
  }
  quita() { for (const r of this.l) r.quita(); this.aves.quita(); }
}
