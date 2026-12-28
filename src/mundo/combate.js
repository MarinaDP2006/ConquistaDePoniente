// Acero: quién pega, quién para y quién acaba en el suelo. Nadie sangra a chorros; bastante tienen.
import * as THREE from 'three';
import * as A from '../personajes/armas.js';
import { recluta } from '../personajes/tropas.js';
import { FICHAS } from '../personajes/fichas.js';
import { fuerza, vidaMax } from '../cliente/nucleo/campana.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { son } from '../cliente/nucleo/audio.js';
const dif = a => Math.atan2(Math.sin(a), Math.cos(a)), am = THREE.MathUtils.damp, V = new THREE.Vector3(), azar = (a, b) => a + Math.random() * (b - a);
const EMP = new THREE.Euler(Math.PI / 2 + .3, 0, 0), E = o => () => A.espada(o);
/** El arma que cada cual desenvaina. Quien no aparece aquí manda a su escolta. */
export const ARMAS = {
  daemon: [E({ l: .88, w: .042, valyrio: 1, guarda: '#6d6f76', piedra: '#8a0d18' }), 1.1], ned: [E({ l: 1.1, w: .075, puno: .28, guardaL: .27, valyrio: 1, guarda: '#787c82' }), 1.25], jon: [E({ l: .92, w: .052, puno: .19, pomo: 'lobo', valyrio: 1, guarda: '#7d8188' }), 1.12], arya: [E({ l: .66, w: .02, puno: .11, guardaL: .08, guarda: '#aeb3b9' }), .92],
  tyrion: [A.hacha, .95], jaime: [E({ l: .88, w: .05, pomo: 'leon', guarda: '#d9a63e' }), 1.12], robert: [A.martillo, 1.35], stannis: [E({ l: .92, w: .052, guarda: '#b8862f' }), 1.05], renly: [E({ l: .86, guarda: '#d9a63e' }), 1], loras: [E({ l: .9, guarda: '#d9b750' }), 1.1], oberyn: [A.lanza, 1.15], arianne: [() => A.daga({ guarda: '#d9a63e' }), .85],
  euron: [A.hacha, 1.15], yara: [A.hacha, 1.08], theon: [E({ l: .84 }), .95], jonarryn: [E({ l: .86, guarda: '#c9ced4' }), .95], edmure: [E({ l: .86, guarda: '#b4bcc4' }), 1], brynden: [E({ l: .9, guarda: '#7d8188' }), 1.15],
};
export const pelea = id => id in ARMAS || !!FICHAS[id].generica;
const FUERZA = { bandido: [52, 8, 1], mercenario: [66, 10, 1], pirata: [58, 9, 1.05], salvaje: [66, 11, 1], clan: [66, 11, 1], espectro: [44, 9, .82], capadorada: [66, 10, 1], capablanca: [165, 15, 1.05], frey: [62, 10, 1], bolton: [66, 11, 1], guardia: [64, 10, 1], capitan: [150, 13, 1] }, CAMPEON = [390, 13, 1.1];
const datos = id => FUERZA[id] ?? FUERZA[id.split('-')[0]] ?? [110, 11, 1];

class Soldado {
  constructor(p, bando, o = {}) { const [v, d, vel] = o.campeon ? CAMPEON : datos(p.id); this.p = p; this.q = p.raiz.position; this.bando = bando; this.max = this.vida = v * (o.duro ?? 1); this.golpe = d; this.velo = vel; this.campeon = !!o.campeon; this.nombre = o.nombre; this.cd = azar(.6, 1.8); this.aturde = 0; this.lado = Math.random() < .5 ? -1 : 1; this.v = new THREE.Vector3(); this.pie = true; this.cae = 0; p.enGuardia = true; p.armada = true; this.r = p.raiz.rotation.y; }
}
export class Combate {
  constructor(campo) { this.c = campo; this.enemigos = []; this.aliados = []; this.escolta = []; this.combo = 0; this.reloj = 0; this.marca = 0; this.fuera = []; this.objetivos = []; const id = campo.yo.id; this.lucho = pelea(id); this.arma = this.lucho ? ARMAS[id] ?? [E({}), 1] : null; }
  get activo() { return this.enemigos.some(s => s.pie); }
  get vivos() { return this.enemigos.filter(s => s.pie).length; }
  /** Desenvaina: el arma pasa de la vaina a la mano. */
  empuna(si) { const y = this.c.yo; if (si === !!this.enMano || !this.lucho) return; if (si) { this.obj ??= this.arma[0](); if (!this.puesta) { y.enMano(this.obj, 'Right', EMP); this.puesta = true; } son.desenvaina(); } if (this.obj) this.obj.visible = si; y.guarda?.(si); y.enGuardia = y.armada = si; this.enMano = si; }
  async recluta(id, bando, p, o = {}) { const k = o.persona ?? await recluta(id); if (!this.c.escena || this.muerto) { k.quita(); return null; } k.raiz.position.copy(p); k.raiz.rotation.y = o.r ?? 0; if (!k.raiz.parent) this.c.escena.add(k.raiz); if (o.persona && ARMAS[id] && !o.persona.armaCombate) { o.persona.armaCombate = ARMAS[id][0](); k.enMano(o.persona.armaCombate, 'Right', EMP); k.guarda?.(true); } const n = this.c.e, dur = bando ? (o.escolta ? 1.8 : 1) + (n.mejoras.cuartel ?? 0) * .3 + this.c.nivel * .02 : (1 + Math.max(0, this.c.nivel - 1) * .035); const s = new Soldado(k, bando, { ...o, duro: (o.duro ?? 1) * dur }); (bando ? o.escolta ? this.escolta : this.aliados : this.enemigos).push(s); if (bando && o.escolta) this.aliados.push(s); return s; }
  suelta() { this.muerto = true; for (const s of [...this.enemigos, ...this.aliados, ...this.fuera]) if (!s.persona) s.p.quita(); this.enemigos = []; this.aliados = []; this.escolta = []; this.fuera = []; this.empuna(false); }
  licencia(solo) { this.c.gente?.suelta(true); for (const s of this.aliados) if (!s.local && (!solo || !s.escolta)) s.p.quita(); this.aliados = this.aliados.filter(s => s.local); this.escolta = []; this.c.j.escoltado = false; }
  // ---------- tus manos
  ataca(pesado) {
    const j = this.c.j, y = this.c.yo, e = this.c.e; if (this.gol || j.muerto || j.quieto || j.monta) return; const o = this.cerca(j.p, this.enemigos, 5.2, j.yaw); this.ult = 5; this.empuna(true);
    if (!this.lucho) { const b = this.cerca(j.p, this.enemigos, 26, j.yaw); if (b) { this.blanco = b; for (const s of this.aliados) if (s.pie) { s.objetivo = b; s.cd = Math.min(s.cd, .25); } y.haceGesto('explica'); son.orden(); this.c.alAviso?.('orden'); } this.gol = { t: 0, T: .7, hecho: true }; return; }
    const c = pesado ? 16 : 7; if (e.aguante < c) { son.no(); return; } e.aguante -= c; if (o) { j.rumbo = Math.atan2(o.q.x - j.p.x, o.q.z - j.p.z); j.lanza = Math.min(1.7, Math.max(0, o.q.distanceTo(j.p) - 1.5)); } else j.rumbo = j.yaw; const t = pesado ? 'pesado' : ['tajo', 'reves', 'estocada'][this.combo++ % 3]; y.golpe(t); this.gol = { t: 0, T: y.gp.T, pesado, hecho: false, cola: false }; this.comboT = 1.2; son.tajo(pesado);
  }
  esquiva() { const j = this.c.j, e = this.c.e; if (this.esq > 0 || e.aguante < 16 || j.quieto || !j.suelo) return; e.aguante -= 16; this.esq = .55; this.intocable = .34; j.esquiva(); this.c.yo.gp = null; this.gol = null; son.salto(); }
  cerca(p, l, max, yaw) { let m = null, d = max; for (const s of l) { if (!s.pie) continue; let q = s.q.distanceTo(p); if (yaw != null) q *= 1 + Math.abs(dif(Math.atan2(s.q.x - p.x, s.q.z - p.z) - yaw)) * .45; if (q < d) { d = q; m = s; } } return m; }
  /** Todo lo que cae dentro del arco del golpe. */
  arco(p, r, al, an) { return this.enemigos.filter(s => s.pie && s.q.distanceTo(p) < al && Math.abs(s.q.y - p.y) < 1.8 && Math.abs(dif(Math.atan2(s.q.x - p.x, s.q.z - p.z) - r)) < an); }
  dana(s, n, de, o = {}) {
    if (!s.pie) return; if (s.campeon && !o.fuego && s.bloqueaT > 0) { n *= .15; son.choque(); s.p.dl = .2; } else { s.p.dl = Math.min(1, .5 + n / 90); s.p.gp = n > 18 && !s.campeon ? null : s.p.gp; if (s.p.gp === null) s.dando = null; s.aturde = Math.max(s.aturde, s.campeon ? (n > 40 ? .5 : .12) : .38); if (!o.fuego) son.golpe(); if (de) { V.copy(s.q).sub(de).setY(0).normalize(); s.v.addScaledVector(V, s.campeon ? 1 : Math.min(5, 1.4 + n * .05)); } }
    s.vida -= n; s.visto = 4; if (s.vida <= 0) this.derriba(s);
  }
  derriba(s) { s.pie = false; s.vida = 0; s.dando = null; s.p.gp = null; s.p.vel = 0; if (s.campeon || s.rinde) { s.p.rinde = true; s.p.enGuardia = false; } else s.p.tendido = true; son.cuerpo(); this.alCaer?.(s); if (!s.campeon && !s.bando) s.cae = 6; if (s.bando) s.cae = this.lucho ? 16 : 11; }
  hiereme(n, s) {
    const c = this.c, j = c.j, e = c.e; if (this.intocable > 0 || j.muerto) return; const de = s?.q, fr = de ? Math.abs(dif(Math.atan2(de.x - j.p.x, de.z - j.p.z) - j.rumbo)) < 1.25 : false;
    if (this.bloq && fr && e.aguante > 4) { if (this.bloqT < .24 && s) { s.aturde = 1.3; s.p.dl = 1; s.p.gp = null; s.dando = null; son.desvio(); this.c.alAviso?.('desvio'); return; } e.aguante -= n * 1.1; n *= .12; son.choque(); c.yo.dl = .3; } else { son.golpe(); c.yo.dl = 1; } j.hiere(n * (this.amistoso ? .35 : 1)); if (this.amistoso && e.vida < 12) { e.vida = 12; this.alPerder?.(); }
  }
  // ---------- cada instante
  avanza(dt) {
    const c = this.c, j = c.j, y = c.yo, hay = this.activo; this.reloj += dt; this.esq = Math.max(0, (this.esq ?? 0) - dt); this.intocable = Math.max(0, (this.intocable ?? 0) - dt); this.comboT = Math.max(0, (this.comboT ?? 0) - dt); if (!this.comboT) this.combo = 0; if (hay) this.ult = 4; this.ult = Math.max(0, (this.ult ?? 0) - dt); j.enCombate = hay;
    this.bloq = !!this.quiereBloq && this.lucho && (!this.gol || this.gol.hecho) && !j.quieto && !j.monta && c.e.aguante > 3; this.bloqT = this.bloq ? (this.bloqT ?? 0) + dt : 0; y.bloquea = this.bloq; if (this.bloq) { this.ult = 4; j.rumbo += dif(j.yaw - j.rumbo) * (1 - Math.exp(-14 * dt)); } j.lento = this.bloq ? .5 : this.gol ? .25 : 1; if (this.bloq && !this.enMano) this.empuna(true); if (this.ult <= 0 && this.enMano && !this.fijo) this.empuna(false); else if (hay && this.lucho && !this.enMano && this.enemigos.some(s => s.pie && s.q.distanceTo(j.p) < 14)) this.empuna(true);
    const g = this.gol; if (g) { g.t += dt; if (!g.hecho && g.t > g.T * .46) { g.hecho = true; const al = (y.id === 'oberyn' ? 3.1 : 2.5) * (y.f.enano ? .9 : 1), d = (g.pesado ? 48 : 23) * this.arma[1] * fuerza(c.e) * (j.impulso ? 1.3 : 1) * azar(.92, 1.08), l = this.arco(j.p, j.rumbo, al, g.pesado ? 1.35 : 1.05); for (const s of l) this.dana(s, d, j.p); for (const o of this.objetivos) if (!o.roto && Math.hypot(o.p.x - j.p.x, o.p.z - j.p.z) < al + (o.r ?? .8) && Math.abs(dif(Math.atan2(o.p.x - j.p.x, o.p.z - j.p.z) - j.rumbo)) < 1.3) o.alGolpe(d); if (!l.length) this.c.gente?.golpe(j.p, j.rumbo, al, .8); if (l.length) { j.vibra = g.pesado ? .5 : .28; } } if (g.t > g.T * .92) this.gol = null; }
    if ((this.tf = (this.tf ?? 0) - dt) <= 0) { this.tf = .4; if (hay || this.aliados.length) c.rejilla.hacia(j.p.x, j.p.z); }
    { const v = Math.hypot(j.p.x - (this.xf ?? j.p.x), j.p.z - (this.zf ?? j.p.z)) / (dt || 1); this.xf = j.p.x; this.zf = j.p.z; this.rf ??= j.rumbo; if (v > .6) this.rf += dif(j.rumbo - this.rf) * (1 - Math.exp(-2.2 * dt)); } if (this.hubo && !hay) for (const s of this.aliados) s.vic = 3.5; this.hubo = hay;
    // turnos: como mucho dos atacan a la vez a la misma persona
    let turnos = 0; for (const s of this.enemigos) if (s.dando && s.objetivo === 'yo') turnos++;
    for (const s of [...this.enemigos, ...this.aliados]) this.mueve(s, dt, () => turnos < (ajustes.dificultad === 'dificil' ? 3 : 2) && (turnos++, true));
    for (let i = this.enemigos.length - 1; i >= 0; i--) { const s = this.enemigos[i]; if (!s.pie && !s.campeon && !s.persona && s.cae <= 0) { this.enemigos.splice(i, 1); s.p.quita(); } }
    if (this.escolta.length && !this.lucho) { const v = this.escolta.reduce((a, s) => a + Math.max(0, s.vida), 0) / this.escolta.reduce((a, s) => a + s.max, 0); c.e.vida = v * vidaMax(c.e); if (this.escolta.every(s => !s.pie) && !j.muerto) j.muere('Tu escolta ha caído. Te sacan de allí a rastras.'); }
  }
  separa(s, dt) { for (const o of [...this.enemigos, ...this.aliados]) { if (o === s || !o.pie) continue; const dx = s.q.x - o.q.x, dz = s.q.z - o.q.z, d = Math.hypot(dx, dz) || .01; if (d < 1.05) { s.q.x += dx / d * (1.05 - d) * dt * 5; s.q.z += dz / d * (1.05 - d) * dt * 5; } } const j = this.c.j.p, dx = s.q.x - j.x, dz = s.q.z - j.z, d = Math.hypot(dx, dz) || .01; if (d < .95 && !this.c.j.monta) { s.q.x += dx / d * (.95 - d); s.q.z += dz / d * (.95 - d); } }
  /** El hueco de cada escolta: cuña detrás de quien manda, capitanes delante. Si el hueco cae en una pared, se cierra la fila. */
  hueco(s) {
    const j = this.c.j, l = this.aliados.filter(a => a.pie && !(a.objetivo?.pie)), i = l.indexOf(s), f = (i >> 1) + 1, lado = i % 2 ? 1 : -1, r = this.rf = this.rf ?? j.rumbo, n = l.length === 1 ? 0 : lado * (.75 + f * .55), a = 1 + f * 1.15; s.fila = i; const o = s.hu ??= new THREE.Vector3();
    for (const k of [1, .5, 0]) { o.set(j.p.x - Math.sin(r) * a + Math.cos(r) * n * k, j.p.y, j.p.z - Math.cos(r) * a - Math.sin(r) * n * k); if (this.recto(j.p, o)) break; } return o;
  }
  mueve(s, dt, turno) {
    const c = this.c, j = c.j, z = c.z, p = s.p, q = s.q; s.visto = Math.max(0, (s.visto ?? 0) - dt); s.bloqueaT = Math.max(0, (s.bloqueaT ?? 0) - dt); p.bloquea = s.bloqueaT > 0;
    if (!s.pie) { if (!s.campeon && !s.persona) s.cae -= dt; if (!s.bando && !s.campeon && s.cae < 1.5) q.y -= dt * .35; if (s.bando && s.cae <= 0 && s.cae > -1) { if (!this.escolta.includes(s) || this.escolta.some(o => o.pie)) { s.pie = true; s.vida = s.max * .65; p.tendido = false; s.aturde = 1; } } p.vel = 0; p.anima(dt); return; }
    s.aturde = Math.max(0, s.aturde - dt); s.cd -= dt;
    // a quién
    let ob = null, op = null; if (s.quieto) { /* centinela: lo mueve el encargo */ return; }
    if (s.bando) { ob = s.objetivo?.pie ? s.objetivo : this.cerca(q, this.enemigos, c.tropa === 'conmigo' ? 9 : 34); if (c.tropa === 'conmigo' && ob && q.distanceTo(j.p) > 12) ob = null; if (!ob) s.objetivo = null; op = ob ? ob.q : j.monta ? j.p : this.hueco(s); }
    else { const al = this.cerca(q, this.aliados, 30), dj = q.distanceTo(j.p) + (this.lucho ? 0 : 400) + (j.monta ? 500 : 0), da = al ? q.distanceTo(al.q) + (s.objetivo === al ? -2 : 3) : 1e9; if (s.presa && s.presa.pie !== false) { ob = s.presa; op = s.presa.q; } else if (dj <= da) { ob = 'yo'; op = j.p; } else { ob = al; op = al.q; } s.objetivo = ob; }
    const dx = op.x - q.x, dz = op.z - q.z, d = Math.hypot(dx, dz), aObj = Math.atan2(dx, dz); let vx = 0, vz = 0, r = aObj; const sigue = s.bando && !ob, tope = sigue ? j.monta ? 4 + s.fila * .8 : .45 : s.campeon ? 2 : 1.75;
    if (s.dando) { const a = s.dando; a.t += dt; if (!a.hecho && a.t > a.T * .5) { a.hecho = true; if (ob && d < 2.5 && Math.abs(op.y - q.y) < 1.8) { const n = s.golpe * a.k * azar(.85, 1.15) * (s.bando ? (this.lucho ? 1.15 : 1.55) * fuerza(c.e) : 1 + (c.nivel - 1) * .02); if (ob === 'yo') this.hiereme(n, s); else if (ob.alGolpe) ob.alGolpe(n); else this.dana(ob, n, q); } } else if (!a.hecho && d > 1.3) { vx = Math.sin(r) * 1.7; vz = Math.cos(r) * 1.7; } if (a.t > a.T) s.dando = null; r = a.t < a.T * .5 ? aObj : s.r; }
    else if (s.aturde > 0) r = s.r; else if (d > (sigue ? tope : 3.4)) { const libre = d < 5 || this.recto(q, op), otro = ob && ob !== 'yo'; if (!libre && otro && (s.tF = (s.tF ?? 0) - dt) <= 0) { s.tF = .7; s.F = c.rejilla.hacia(op.x, op.z, s.F ?? new Int16Array(c.rejilla.flujo.length)); } const t = libre ? null : c.rejilla.paso(q, otro ? s.F : c.rejilla.flujo), a = t && Math.hypot(t.x - q.x, t.z - q.z) > .3 ? Math.atan2(t.x - q.x, t.z - q.z) : aObj, v = s.velo * (sigue ? Math.min(5.6, .4 + d * 1.35) : d > 9 ? 4.7 : 3); vx = Math.sin(a) * v; vz = Math.cos(a) * v; r = a; }
    else if (!sigue) { if (s.cd <= 0 && d < 3.4 && (ob !== 'yo' || turno())) { const pe = s.campeon && Math.random() < .32, k = pe ? 'pesado' : ['tajo', 'reves', 'estocada'][Math.random() * 3 | 0]; p.golpe(k); p.gp.T *= s.campeon ? 1.35 : 1.45; s.dando = { t: 0, T: p.gp.T, k: pe ? 1.9 : 1, hecho: false }; s.cd = s.campeon ? azar(.9, 1.9) : azar(1.3, 2.7); son.tajo(pe); } else { if (s.campeon && s.bloqueaT <= 0 && this.gol && !this.gol.hecho && ob === 'yo' && Math.random() < dt * 3.2) s.bloqueaT = .5; const dr = d - (s.cd < .4 ? 1.7 : 2.7), a = aObj + Math.PI / 2 * s.lado; vx = Math.sin(aObj) * dr * 1.5 + Math.sin(a) * .8; vz = Math.cos(aObj) * dr * 1.5 + Math.cos(a) * .8; if (Math.random() < dt * .4) s.lado *= -1; } }
    s.v.x = am(s.v.x, vx, 8, dt); s.v.z = am(s.v.z, vz, 8, dt); const ox = q.x, oz = q.z; q.x += s.v.x * dt; q.z += s.v.z * dt; this.separa(s, dt); z.empuja(q); const h = z.terr.y(q.x, q.z), hs = z.suelo(q.x, q.z, q.y); if (h < (z.d.agua ?? -1e9) - .4 || h - q.y > 2) { q.x = ox; q.z = oz; } else q.y = am(q.y, hs, 14, dt); const av = Math.hypot(q.x - ox, q.z - oz) / (dt || 1); if (av < .35 && Math.hypot(vx, vz) > 2) { s.lado *= Math.random() < dt * 2 ? -1 : 1; s.atasco = (s.atasco ?? 0) + dt; if (s.atasco > 3) { s.atasco = 0; const k = c.rejilla.celda(q.x, q.z); if (k >= 0) c.rejilla.pos(k, q); } } else s.atasco = 0;
    s.r += dif(r - s.r) * (1 - Math.exp(-9 * dt)); p.raiz.rotation.y = s.r; p.vel = Math.min(av, 5.5); p.enGuardia = !!ob; p.mira = null; const repliega = sigue && c.tropa === 'conmigo' && this.activo; if (sigue && av < .4) { s.r += dif((this.rf ?? j.rumbo) + (repliega ? (s.lado > 0 ? 1.1 : -1.1) : 0) - s.r) * (1 - Math.exp(-3 * dt)); p.raiz.rotation.y = s.r; } if (!ob && s.vic > 0) { s.vic -= dt; p.haz(s.fila % 3 === 1 ? 'ordena' : 'celebra'); } else p.haz(ob ? null : repliega ? av > .5 ? 'retirada' : 'escudo' : av > .7 && av < 3 ? 'marcha' : null); p.anima(dt);
  }
  /** ¿Se llega en línea recta sin dar con una pared? */
  recto(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 1.6), g = this.c.rejilla; for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n, k = g.i(Math.round((x - g.ix) / 1.6), Math.round((z - g.iz) / 1.6)); if (!(g.dist[k] >= 0)) return false; } return true; }
  /** Fuego de dragón: todo lo que hay en el cono de la boca. */
  quema(boca, dir, dt, { alcance = 1, cono = 1, dano = 1 } = {}) { for (const s of this.enemigos) { if (!s.pie) continue; V.copy(s.q).setY(s.q.y + 1).sub(boca); const L = V.length(); if (L < 46 * alcance && V.divideScalar(L).dot(dir) > 1 - (L < 14 ? .18 : .045) * cono) this.dana(s, (s.campeon ? 45 : 130) * dano * dt, null, { fuego: true }); } }
  /** Alas o garras que pasan: tumban a la tropa, y a quien manda solo le quitan la sonrisa. */
  sacude(p, r, dano, empuje, dado) { for (const s of this.enemigos) { if (!s.pie || dado?.has(s)) continue; V.copy(s.q).sub(p); const alto = -V.y; V.y = 0; const L = V.length(); if (L > r || alto > r * 1.3) continue; dado?.add(s); s.v.addScaledVector(V.divideScalar(L || 1), s.campeon ? empuje * .3 : empuje); this.dana(s, s.campeon ? dano * .5 : dano, null, { fuego: true }); s.aturde = Math.max(s.aturde, s.campeon ? .8 : 2.2); } }
}
