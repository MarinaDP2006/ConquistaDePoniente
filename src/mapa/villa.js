// Vida en las plazas fuertes vistas desde el aire o llegando a pie: vecinos por sus calles, corrillos, guardia en el camino y ronda.
// Andan por los caminos que cada lugar ya tiene trazados, sin atravesar muros, y se asustan si un dragón les pasa por encima.
import { hornea, Multitud } from '../personajes/multitud.js';
import { LUGARES } from '../mundo/lugares.js';
import { terrainHeightAtWorld } from './mundo-terreno.js';
const { sin, cos, max, min, abs, hypot: H, atan2, PI } = Math, dif = a => atan2(sin(a), cos(a)), azar = (a, b) => a + Math.random() * (b - a), PASO = 3;
const GENTE = ['anda', 'espera', 'cruzado', 'habla1', 'escucha', 'senala', 'corre', 'refugia'], GUARDIA = ['anda', 'vela', 'otea', 'senala', 'corre'];
export const CUANTOS = { baja: 14, media: 36, alta: 56, ultra: 80 };
/** Choque de un punto con los muros de un hito. */
const choca = (col, x, y, z, r) => col.some(c => { if (y + 1.8 < c.y0 || y + .5 > c.y1) return false; if (c.rad != null) return H(x - c.x, z - c.z) < c.rad + r; const dx = x - c.x, dz = z - c.z; return abs(dx * c.c - dz * c.s) < c.hx + r && abs(dx * c.s + dz * c.c) < c.hz + r; });
/** Tramos de camino transitables: puntos cada tres metros con su normal y el ancho libre a cada lado. */
export function tramos(id, hito) {
  const d = LUGARES[id], o = hito.objeto.position, sal = [], suelo = (x, z) => terrainHeightAtWorld(o.x + x, o.z + z), libre = (x, z) => { const y = suelo(x, z); return y != null && y > -3.4 && !choca(hito.colisiones, x, y - o.y, z, .7); };
  const mete = (l, w) => { let t = []; const cierra = () => { if (t.length > 5) sal.push(t); t = []; }; l.forEach(([x, z], i) => { const a = l[max(0, i - 1)], b = l[min(l.length - 1, i + 1)], k = H(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / k, nz = -(b[0] - a[0]) / k; if (H(x, z) > 215 || !libre(x, z)) return cierra(); const ancho = s => { let q = 0; while (q < w && libre(x + nx * s * (q + .5), z + nz * s * (q + .5))) q += .5; return q; }, y = suelo(x, z); if (t.length && abs(y - t.at(-1).y) > 2.6) cierra(); t.push({ x: o.x + x, z: o.z + z, y, nx, nz, i: ancho(-1), d: ancho(1) }); }); cierra(); };
  for (const [p, w] of d.caminos ?? []) { if (p.length === 2 && H(p[0][0] - p[1][0], p[0][1] - p[1][1]) < 1) { const R = max(3, w / 2 - 1.5), n = max(8, Math.round(2 * PI * R / PASO)); mete(Array.from({ length: n + 1 }, (_, i) => [p[0][0] + sin(i / n * 2 * PI) * R, p[0][1] + cos(i / n * 2 * PI) * R]), 1); continue; } const l = []; for (let i = 0; i + 1 < p.length; i++) { const L = H(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), n = max(1, Math.round(L / PASO)); for (let k = i ? 1 : 0; k <= n; k++) l.push([p[i][0] + (p[i + 1][0] - p[i][0]) * k / n, p[i][1] + (p[i + 1][1] - p[i][1]) * k / n]); } mete(l, w / 2 - .5); }
  return sal;
}
export class Villa {
  constructor(escena, id, hito, casa, cuantos) { Object.assign(this, { escena, id, hito, casa, vivo: true, grupos: [], alarma: 0 }); this.vias = tramos(id, hito); if (this.vias.length) this.puebla(cuantos); }
  async puebla(n) {
    const c = this.casa, g = max(4, Math.round(n * .3)), v = Math.ceil((n - g) / 2);
    for (const [quien, cuantos, clips] of [['guardia-' + (c === 'trono' ? 'capadorada' : c), g, GUARDIA], ['vecino-' + c, v, GENTE], ['vecina-' + c, n - g - v, GENTE]]) { const h = await hornea(quien === 'guardia-capadorada' ? 'capadorada' : quien, clips, .05).catch(() => null); if (!this.vivo) return; if (!h) continue; const m = new Multitud(h, cuantos); m.soldados = clips === GUARDIA; m.l.forEach((f, i) => this.coloca(f, i, m)); if (/^vecino/.test(quien)) this.hombres = m; this.escena.add(m.m); this.grupos.push(m); }
  }
  coloca(f, i, m) { f.clip = m.soldados ? 'vela' : 'espera';
    const peso = this.vias.map(l => l.length * (H(l[l.length >> 1].x - this.hito.objeto.position.x, l[l.length >> 1].z - this.hito.objeto.position.z) < 90 ? 2.4 : 1)); let q = Math.random() * peso.reduce((a, b) => a + b, 0), k = 0; while (k < peso.length - 1 && (q -= peso[k]) > 0) k++; f.v = this.vias[k]; f.s = m.soldados ? 1 : azar(.94, 1.04); f.lado = Math.random(); f.dir = Math.random() < .5 ? 1 : -1; f.u = azar(0, f.v.length - 1); f.brio = azar(.95, 1.3); f.y = null;
    if (m.soldados) { if (i < 4 || i % 3) { const l = this.vias.reduce((a, b) => b.length > a.length ? b : a); f.v = l; f.u = (l.length - 1) * min(1, .12 + (i >> 1) * .22); f.lado = i % 2; f.puesto = true; } } // de dos en dos, a cada lado del camino
    else if (this.hombres && i % 3 === 0 && this.hombres.l[i]) { const a = this.hombres.l[i]; Object.assign(f, { v: a.v, u: min(a.v.length - 1, a.u + .42), lado: a.lado, con: a }); a.con = f; a.casa = a.u; } // corrillos de dos, cara a cara
    f.casa = f.u;
  }
  sitio(f) { const l = f.v, i = min(l.length - 2, Math.floor(f.u)), t = f.u - i, a = l[i], b = l[i + 1], w = f.lado * 2 - 1, an = w < 0 ? min(a.i, b.i) : min(a.d, b.d), nx = a.nx + (b.nx - a.nx) * t, nz = a.nz + (b.nz - a.nz) * t; return { x: a.x + (b.x - a.x) * t + nx * w * an, z: a.z + (b.z - a.z) * t + nz * w * an, r: atan2(b.x - a.x, b.z - a.z), dentro: atan2(-nx * w, -nz * w) }; }
  avanza(dt, dragon, quieto) {
    this.t = (this.t ?? 0) + dt; for (const m of this.grupos) {
      m.l.forEach((f, i) => {
        const L = H(f.p.x - dragon.x, f.p.z - dragon.z), alto = dragon.y - f.p.y, cerca = f.y != null && !quieto && L < 75 && alto < 60, mira = L < 320 && alto < 260; if (cerca && !m.soldados) f.miedo = azar(7, 12); else f.miedo = max(0, (f.miedo ?? 0) - dt);
        let clip, v = 0; const l = f.v, fin = l.length - 1.01; if (f.miedo > 0) { const e = l[min(fin | 0, Math.round(f.u))], a = l[max(0, (f.u | 0) - 1)], b = l[min(l.length - 1, (f.u | 0) + 1)]; f.dir = H(b.x - dragon.x, b.z - dragon.z) > H(a.x - dragon.x, a.z - dragon.z) ? 1 : -1; v = e && !(f.u >= fin && f.dir > 0) && !(f.u <= 0 && f.dir < 0) ? 4.1 : 0; clip = v ? 'corre' : 'refugia'; }
        else if (f.puesto || f.con) { const d = f.casa - f.u; if (abs(d) > .12) { f.dir = Math.sign(d); v = 1.3; clip = 'anda'; } else clip = m.soldados ? mira && i % 2 ? 'senala' : (this.t / 9 + i | 0) % 3 ? 'vela' : 'otea' : mira && L < 200 ? 'senala' : (this.t / 5 | 0) % 2 === (m === this.hombres ? 1 : 0) ? 'habla1' : 'escucha'; }
        else { f.para = (f.para ?? azar(8, 40)) - dt; if (f.para < -6) f.para = azar(20, 60); if (f.para < 0) clip = mira ? 'senala' : m.soldados ? 'vela' : i % 2 ? 'cruzado' : 'espera'; else { v = f.brio; clip = 'anda'; if (f.u >= fin && f.dir > 0 || f.u <= 0 && f.dir < 0) f.dir *= -1; } }
        f.u = max(0, min(fin, f.u + f.dir * v * dt / PASO)); const q = this.sitio(f), nuevo = f.y == null; let ry = v ? q.r + (f.dir < 0 ? PI : 0) : f.con ? atan2(f.con.p.x - f.p.x, f.con.p.z - f.p.z)  : f.puesto ? q.r + PI : q.dentro; if (!v && clip === 'senala') ry = atan2(dragon.x - f.p.x, dragon.z - f.p.z);
        // al dar la vuelta se cruza la calle poco a poco: nadie se teletransporta de acera
        if (nuevo) { f.p.set(q.x, 0, q.z); f.r = ry; } else { const dx = q.x - f.p.x, dz = q.z - f.p.z, k = H(dx, dz), p = min(k, (max(v, .6) * 1.5) * dt); if (k > 1e-3) { f.p.x += dx / k * p; f.p.z += dz / k * p; } f.r += dif(ry - f.r) * min(1, 5 * dt); } if (nuevo || (i + (this.k ?? 0)) % 5 === 0) f.y = terrainHeightAtWorld(f.p.x, f.p.z) ?? f.p.y; f.p.y = nuevo ? f.y : f.p.y + (f.y - f.p.y) * min(1, 9 * dt); m.pon(f, clip);
      }); m.avanza(dt); } this.k = (this.k ?? 0) + 1;
  }
  quita() { this.vivo = false; for (const m of this.grupos) m.quita(); this.grupos = []; }
}
