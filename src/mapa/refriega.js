// Tu propia batalla: se pide desde Acciones, en barco o a lomos de dragón, y la decides tú.
// Los dos bandos son unidades de `frentes.js` con las mismas figuras y naves que el resto de la guerra; aquí está lo que solo pasa si vas tú: dónde se
// plantan, las andanadas y embestidas de tu barco, lo que te devuelven, y quién gana.
import * as THREE from 'three';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { raton } from '../cliente/nucleo/entrada.js';
import { son } from '../cliente/nucleo/audio.js';
import { CASAS } from '../cliente/datos/casas.js';
import * as K from '../cliente/nucleo/campana.js';
import { terrainHeightAtWorld } from './mundo-terreno.js';
import { enemigos } from './frentes.js';
import { worldToMap } from './mundo-vuelo.js';
const { sin, cos, hypot: H, atan2, max, min, abs, PI } = Math, dif = a => atan2(sin(a), cos(a)), cl = THREE.MathUtils.clamp, ALCANCE = 165, COSTE = { tropas: 20 }, GOLPE = { facil: .6, normal: 1, dificil: 1.4 };
/** Contra quién se puede salir hoy: primero, las casas con guerra declarada. */
export const rivales = e => [...Object.keys(CASAS), 'trono'].filter(c => c !== e.casa && e.reino?.[c]?.est !== 'ruina' && enemigos(e, e.casa, c)).sort((a, b) => (e.reino[b]?.est === 'guerra') - (e.reino[a]?.est === 'guerra'));
/** «de la casa Lannister» o «del Trono de Hierro». */
export const bando = c => c === 'trono' ? 'del Trono de Hierro' : `de la casa ${CASAS[c].nombre}`;
export const alcanza = e => K.puede(e, COSTE);
export class Refriega {
  /** `v`: la vista del mundo. `naval`: con barco propio o, sin tierra llana cerca, desde el aire. */
  constructor(v) { this.v = v; this.naves = 0; this.casco = 1; this.carga = 1; this.olas = 0; this.cd = 3; this.vuelan = []; }
  get enBarco() { const v = this.v; return !!v.barco && v.corcel === v.barco && v.aCaballo && !v.barco.trepa; }
  get activa() { return !!this.mal; }
  /** Dónde está quien juega. */
  get yo() { const v = this.v; return this.enBarco ? v.barco.p : v.mundo.state.position; }
  hondo(x, z, R) { for (const r of [0, R * .5, R]) for (let k = 0; k < (r ? 8 : 1); k++) { const h = terrainHeightAtWorld(x + sin(k * .785) * r, z + cos(k * .785) * r); if (h != null && h > -6) return false; } return true; }
  llano(x, z, R) { const y = terrainHeightAtWorld(x, z); if (y == null || y < 1 || y > 130) return false; for (const r of [R * .5, R]) for (let k = 0; k < 8; k++) { const h = terrainHeightAtWorld(x + sin(k * .785) * r, z + cos(k * .785) * r); if (h == null || h < .5 || abs(h - y) > r * .14) return false; } return !this.v.tropieza(x, y + 3, z, R) ; }
  busca(vale, r0, r1) { const p = this.yo, r = this.enBarco ? this.v.barco.rumbo : this.v.mundo.state.heading; for (let R = r0; R < r1; R += 70) for (let i = 0; i < 28; i++) { const a = r + (i % 2 ? 1 : -1) * (i + 1 >> 1) * PI / 14, x = p.x + sin(a) * R, z = p.z + cos(a) * R; if (vale(x, z)) return { x, z, r: a + PI / 2 }; } return null; }
  /** Planta los dos bandos. Devuelve un texto si no puede. */
  empieza() {
    const v = this.v, e = v.estado, f = v.frentes; if (this.activa) return 'Ya estás en mitad de una batalla.'; const mar = this.enBarco; if (!mar && (v.jinetea || v.fase === 'pie')) return 'Para entrar en batalla hace falta un dragón en el aire o un barco con agua debajo.';
    const rival = rivales(e)[0]; if (!rival) return 'No tienes con quién pelear: no hay guerra declarada con nadie.'; if (!alcanza(e)) return `No te queda gente para otra batalla: ${K.falta(e, COSTE)}.`;
    let q = mar ? this.busca((x, z) => this.hondo(x, z, 110), 260, 1500) : this.busca((x, z) => this.llano(x, z, 46), 420, 2600), naval = mar; if (!q && !mar) { q = this.busca((x, z) => this.hondo(x, z, 110), 420, 3000); naval = true; } if (!q) return mar ? 'Aquí no caben dos flotas. Sal a mar abierto y vuelve a pedirla.' : 'Por aquí no hay campo llano ni mar donde formar. Aléjate un poco y vuelve a pedirla.';
    K.paga(e, COSTE); const u = (casa, lado, fuerza, naves) => ({ id: 'r' + f.m.n++, tipo: naval ? 'flota' : 'hueste', casa, fuerza, naves, lado, est: 'batalla', t: 0, T: 1e9, ref: true, vel: 0, x: q.x, z: q.z, r: q.r, lejos: 0, frente: { x: q.x, z: q.z, r: q.r } });
    const bien = this.bien = u(e.casa, 0, 100, 1), mal = this.mal = u(rival, 1, naval ? 155 : 190, 3); bien.con = mal.id; mal.con = bien.id; this.tope = mal.fuerza; this.sitio = q; this.naval = naval; this.casco = this.carga = 1; this.cd = 4; this.t = 0; f.m.unidades.push(bien, mal); v.vida.cd = 0; v.rumboSolo = false;
    v.destino = { nombre: 'La batalla', ...worldToMap(q), zona: null }; son.cuerno(); v.alAviso?.(mar ? `La flota ${bando(rival)} te espera. Cada pulsación suelta una andanada hacia donde miras; si vas a toda vela, la proa también cuenta.` : naval ? `La flota ${bando(rival)} ataca la tuya. Fuego sobre sus velas, y cuidado con las tuyas.` : `La hueste ${bando(rival)} choca con la tuya. Fuego sobre sus filas: las tuyas aguantan lo que pueden.`); return '';
  }
  /** Las naves enemigas que siguen a flote, de esta batalla o de cualquier otra contra tu casa. */
  blancos() { const e = this.v.estado, l = []; for (const w of this.v.vida.vistas.values()) if (w.u.tipo === 'flota' && w.u.casa !== e.casa && (w.u === this.mal || enemigos(e, e.casa, w.u.casa))) for (const n of w.l) if (!n.va && n.x != null) l.push([n, w]); return l; }
  apunta() { const p = this.v.barco.p, y = this.v.yawCam; let m = null, k = 1e9; for (const [n, w] of this.blancos()) { const d = H(n.x - p.x, n.z - p.z), a = abs(dif(atan2(n.x - p.x, n.z - p.z) - y)); if (d < ALCANCE && a < 1.05 && d * (1 + a) < k) { k = d * (1 + a); m = [n, w, d]; } } return m; }
  dispara() {
    this.carga = 0; const p = this.v.barco.p, y = this.v.yawCam, b = this.apunta(); son.andanada(.8); if (!b) { this.v.vida.salvas.tira(p, { x: p.x + sin(y) * 120, z: p.z + cos(y) * 120 }); return; }
    const [n, w, d] = b; this.v.vida.salvas.tira(p, n); this.vuelan.push({ t: 1.1 + d * .018, f: () => { if (n.va) return; son.casco?.('tablas', .6); this.v.vida.hiereNave(w, n, .34 * (1.25 - d / ALCANCE * .5)); } });
  }
  /** Lo que llega de vuelta. Un barco a toda vela es mal blanco; uno parado, excelente. */
  encaja(k) { this.casco = max(0, this.casco - k * (GOLPE[ajustes.dificultad] ?? 1)); this.v.sacude = max(this.v.sacude ?? 0, .5); son.casco?.('tablas', 1); if (this.casco < .35 && !this.aviso) { this.aviso = true; this.v.alAviso?.('El casco hace agua. Aléjate de sus flechas y no dejes de moverte.'); } }
  navega(dt) {
    const v = this.v, b = v.barco; this.carga = min(1, this.carga + dt / 2.4); if (raton.izq && this.carga >= 1) this.dispara(); this.choque = max(0, (this.choque ?? 0) - dt); let cerca = 1e9, quien = null;
    for (const [n, w] of this.blancos()) {
      const dx = n.x - b.p.x, dz = n.z - b.p.z, d = H(dx, dz); if (d < cerca) { cerca = d; quien = n; } const L = b.n.Lm, px = b.p.x + sin(b.rumbo) * L, pz = b.p.z + cos(b.rumbo) * L, u = cl((px - n.x) * sin(n.ry) + (pz - n.z) * cos(n.ry), -n.Lm, n.Lm), q = H(px - n.x - sin(n.ry) * u, pz - n.z - cos(n.ry) * u); /* la proa contra toda su eslora */
      if (q < n.ma + 1.6) { if (!this.choque && b.v > 5) { this.choque = 4; v.vida.hiereNave(w, n, .3 + b.v * .07); this.encaja(.06); son.naufragio?.(.5); v.alAviso?.('¡La proa le ha abierto el costado!'); } b.v *= Math.exp(-4 * dt); }
    }
    if (quien && cerca < ALCANCE && (this.cd -= dt) <= 0) { this.cd = 2.6 + Math.random() * 2.4; v.vida.salvas.tira(quien, b.p); son.andanada(.35); const q = quien; this.vuelan.push({ t: 1.1 + cerca * .018, f: () => { if (Math.random() < .9 - min(.55, b.v * .035) && !q.va) this.encaja(.085); } }); }
    if (!this.activa && cerca > 400) this.casco = min(1, this.casco + dt * .02);
  }
  avanza(dt) {
    for (const q of this.vuelan) if ((q.t -= dt) <= 0) { q.f(); q.ya = true; } this.vuelan = this.vuelan.filter(q => !q.ya); if (this.enBarco) this.navega(dt); if (!this.activa) return;
    const { bien, mal, v } = this; this.t += dt; const p = this.yo, d = H(p.x - this.sitio.x, p.z - this.sitio.z); if (d < 420) this.entro = true; if (v.destino?.nombre === 'La batalla' && d < 420) v.destino = null;
    if (this.entro || d < 900) { bien.fuerza -= dt * (this.naval ? .28 : .42) * (mal.fuerza / this.tope); if (!this.naval && mal.fuerza > 24) mal.fuerza -= dt * .2; /* solos la igualan; rematarla te toca a ti */ }
    const a = this.naval && [...v.vida.vistas.values()].find(w => w.u === mal), hundidas = a && a.l.length === mal.naves && a.l.every(n => n.va);
    if (hundidas || mal.fuerza <= 20) return this.acaba(true); if (this.casco <= 0) return this.acaba(false, 'Tu barco no aguanta más. La tripulación tapa las vías de agua y os retiráis.'); if (bien.fuerza <= 12) return this.acaba(false, 'Los tuyos ceden y se retiran.'); if (this.entro && d > 2600 || this.t > 900) return this.acaba(false, 'Te has alejado de la batalla y los tuyos la dan por perdida.');
  }
  acaba(gana, txt) {
    const { bien, mal, v } = this, e = v.estado, [g, c] = gana ? [bien, mal] : [mal, bien]; this.mal = this.bien = null; this.entro = this.aviso = false; if (v.destino?.nombre === 'La batalla') v.destino = null; if (this.casco <= 0) this.casco = .3;
    g.gana = 9; g.est = 'descansa'; c.est = 'retirada'; c.vel = c.tipo === 'hueste' ? 3.9 : 5; for (const u of [g, c]) { u.frente = null; u.fin = 30; } let l; if (gana) { e.fama.miedo = min(100, e.fama.miedo + 3); l = K.aplica(e, { oro: 45, influencia: 10, tropas: 12 }); son.logro(); } else { l = K.aplica(e, { influencia: -3 }); son.cuerno(); }
    v.alBatalla?.(gana, gana ? this.naval ? `Victoria. La flota ${bando(mal.casa)} se retira.` : `Victoria. La hueste ${bando(mal.casa)} se retira.` : txt, l);
  }
  /** Para el marcador: quién es el rival y cuánto le queda. */
  get rival() { return this.mal && { nombre: this.naval ? `Flota ${bando(this.mal.casa)}` : `Hueste ${bando(this.mal.casa)}`, k: cl((this.mal.fuerza - 20) / (this.tope - 20), 0, 1) }; }
  quita() { const f = this.v.frentes; f.m.unidades = f.m.unidades.filter(u => !u.ref); this.mal = this.bien = null; }
}
