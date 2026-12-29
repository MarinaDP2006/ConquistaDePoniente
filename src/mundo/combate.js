// Acero: quién pega, quién para y quién acaba en el suelo. Nadie sangra a chorros; bastante tienen.
import * as THREE from 'three';
import * as A from '../personajes/armas.js';
import { recluta } from '../personajes/tropas.js';
import { FICHAS } from '../personajes/fichas.js';
import { fuerza, vidaMax } from '../cliente/nucleo/campana.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { son, tension } from '../cliente/nucleo/audio.js';
import { Particulas, ASCUA, POLVO } from '../efectos/particulas.js';
import { debeLlevarEscolta } from './escolta.js';
import { Estela } from '../efectos/estela.js';
const dif = a => Math.atan2(Math.sin(a), Math.cos(a)), am = THREE.MathUtils.damp, V = new THREE.Vector3(), azar = (a, b) => a + Math.random() * (b - a);
const EMP = new THREE.Euler(Math.PI / 2 + .3, 0, 0), E = o => () => A.espada(o);
/** El arma que cada cual desenvaina. Quien no aparece aquí manda a su escolta. */
export const ARMAS = {
  daemon: [E({ l: .88, w: .042, valyrio: 1, guarda: '#6d6f76', piedra: '#8a0d18' }), 1.1], ned: [E({ l: 1.1, w: .075, puno: .28, guardaL: .27, valyrio: 1, guarda: '#787c82' }), 1.25], jon: [E({ l: .92, w: .052, puno: .19, pomo: 'lobo', valyrio: 1, guarda: '#7d8188' }), 1.12], arya: [E({ l: .66, w: .02, puno: .11, guardaL: .08, guarda: '#aeb3b9' }), .92],
  tyrion: [A.hacha, .95], jaime: [E({ l: .88, w: .05, pomo: 'leon', guarda: '#d9a63e' }), 1.12], robert: [A.martillo, 1.35], stannis: [E({ l: .92, w: .052, guarda: '#b8862f' }), 1.05], renly: [E({ l: .86, guarda: '#d9a63e' }), 1], loras: [E({ l: .9, guarda: '#d9b750' }), 1.1], oberyn: [A.lanza, 1.15], arianne: [() => A.daga({ guarda: '#d9a63e' }), .85],
  euron: [A.hacha, 1.15], yara: [A.hacha, 1.08], theon: [E({ l: .84 }), .95], jonarryn: [E({ l: .86, guarda: '#c9ced4' }), .95], edmure: [E({ l: .86, guarda: '#b4bcc4' }), 1], brynden: [E({ l: .9, guarda: '#7d8188' }), 1.15],
};
/** Cómo suena lo que empuña cada cual, y lo que lleva puesto quien lo recibe. */
const TIPO = { tyrion: 'hacha', euron: 'hacha', yara: 'hacha', robert: 'mazo', oberyn: 'punta', arya: 'fino', arianne: 'fino' }, sobre = id => /^espectro/.test(id) ? 'hueso' : /^(capa|capitan)/.test(id) || FICHAS[id]?.soldado ? 'placa' : /^(bandido|mercenario|pirata|clan|salvaje|frey)/.test(id) || FICHAS[id]?.sexo === 'f' ? 'cuero' : 'malla';
const empuña = p => { let t = 'filo'; p.h?.RightHand.traverse(o => { if (o.name === 'hacha') t = 'hacha'; if (o.name === 'lanza') t = 'punta'; }); return t; };
const garganta = id => /^espectro/.test(id) ? azar(56, 68) : FICHAS[id]?.sexo === 'f' ? azar(195, 225) : azar(98, 148);
export const pelea = id => id in ARMAS || !!FICHAS[id].generica;
const FUERZA = { bandido: [52, 8, 1], mercenario: [66, 10, 1], pirata: [58, 9, 1.05], salvaje: [66, 11, 1], clan: [66, 11, 1], espectro: [44, 9, .82], capadorada: [66, 10, 1], capablanca: [165, 15, 1.05], frey: [62, 10, 1], bolton: [66, 11, 1], guardia: [64, 10, 1], capitan: [150, 13, 1] }, CAMPEON = [390, 13, 1.1];
const COMBO = ['tajo', 'reves', 'bajo', 'estocada', 'giro'], TROPA = ['tajo', 'reves', 'estocada', 'bajo', 'alto', 'tajo'], uno = l => l[Math.random() * l.length | 0], CHISPA = new THREE.Color('#ffd79a'), AVISO = new THREE.Color('#ff5a2a'), TIERRA = new THREE.Color('#6f6350');
const datos = id => FUERZA[id] ?? FUERZA[id.split('-')[0]] ?? [110, 11, 1];

class Soldado {
  constructor(p, bando, o = {}) { const [v, d, vel] = o.campeon ? CAMPEON : datos(p.id); this.p = p; this.q = p.raiz.position; this.bando = bando; this.max = this.vida = v * (o.duro ?? 1); this.golpe = d; this.velo = vel; this.campeon = !!o.campeon; this.nombre = o.nombre; this.fija = !!o.fija; this.cd = azar(.6, 1.8); this.aturde = 0; this.lado = Math.random() < .5 ? -1 : 1; this.v = new THREE.Vector3(); this.pie = true; this.cae = 0; p.enGuardia = true; p.armada = true; this.r = p.raiz.rotation.y; this.sobre = sobre(p.id); this.arma = TIPO[p.id] ?? empuña(p); this.tono = garganta(p.id); this.abierto = 0; this.paraT = azar(0, 2); }
}
export class Combate {
  constructor(campo) { this.c = campo; this.enemigos = []; this.aliados = []; this.escolta = []; this.combo = 0; this.reloj = 0; this.marca = 0; this.fuera = []; this.objetivos = []; const id = campo.yo.id; this.lucho = pelea(id); this.arma = this.lucho ? ARMAS[id] ?? [E({}), 1] : null; this.tipo = TIPO[id] ?? 'filo'; this.tono = garganta(id); this.lenta = 0; }
  /** Cuánto se oye algo desde donde estás, y por qué lado. */
  oye(q) { const j = this.c.j, x = q.x - j.p.x, z = q.z - j.p.z, d = Math.hypot(x, z); return [d > 48 ? 0 : 1 / (1 + (Math.max(0, d - 2.5) / 9) ** 1.6), -Math.sin(Math.atan2(x, z) - (j.yaw ?? 0)) * Math.min(1, d / 4) * .85]; }
  get activo() { return this.enemigos.some(s => s.pie); }
  get vivos() { return this.enemigos.filter(s => s.pie).length; }
  /** Desenvaina: el arma pasa de la vaina a la mano. */
  empuna(si) { const y = this.c.yo; if (si === !!this.enMano || !this.lucho) return; if (si) { this.obj ??= this.arma[0](); if (!this.puesta) { y.enMano(this.obj, 'Right', EMP); this.puesta = true; } son.desenvaina(); } if (this.obj) this.obj.visible = si; y.guarda?.(si); y.enGuardia = y.armada = si; this.enMano = si; }
  async recluta(id, bando, p, o = {}) { const k = o.persona ?? await recluta(id); if (!this.c.escena || this.muerto) { k.quita(); return null; } k.raiz.position.copy(p); k.raiz.rotation.y = o.r ?? 0; if (!k.raiz.parent) this.c.escena.add(k.raiz); if (o.persona && ARMAS[id] && !o.persona.armaCombate) { o.persona.armaCombate = ARMAS[id][0](); k.enMano(o.persona.armaCombate, 'Right', EMP); k.guarda?.(true); } const n = this.c.e, dur = bando ? (o.fija ? this.lucho ? 1.8 : 4.4 : o.escolta ? 1.8 : 1) + (n.mejoras.cuartel ?? 0) * .3 + this.c.nivel * .02 : (1 + Math.max(0, this.c.nivel - 1) * .035); const s = new Soldado(k, bando, { ...o, duro: (o.duro ?? 1) * dur }); (bando ? o.escolta ? this.escolta : this.aliados : this.enemigos).push(s); if (bando && o.escolta) this.aliados.push(s); return s; }
  suelta() { this.muerto = true; tension(0); this.q?.quita(); this.es?.quita(); this.q = this.es = null; for (const s of [...this.enemigos, ...this.aliados, ...this.fuera]) if (!s.persona) s.p.quita(); this.enemigos = []; this.aliados = []; this.escolta = []; this.fuera = []; this.empuna(false); }
  licencia(solo) { this.c.gente?.suelta(true); for (const s of this.aliados) if (!s.local && !s.fija && (!solo || !s.escolta)) s.p.quita(); this.aliados = this.aliados.filter(s => s.local || s.fija); this.escolta = this.escolta.filter(s => s.fija); this.rehace(); this.c.j.escoltado = false; }
  /** La escolta de siempre vuelve a su sitio, entera y en pie. */
  rehace() { for (const s of this.escolta) if (s.fija) { if (!s.pie) { s.pie = true; s.p.tendido = false; s.cae = 0; } s.vida = s.max; s.objetivo = null; s.dando = null; } }
  /** Dos de los suyos que no se separan de quien no empuña armas. Quien es soldado va solo. */
  acompana() { if (!debeLlevarEscolta(this.c.e.persona, FICHAS[this.c.e.persona])) return; return this.fijando ??= (async () => { try { const j = this.c.j, l = this.c.rejilla.alrededor(j.p, 1.4, 5, 2); for (let i = this.escolta.filter(s => s.fija).length; i < 2; i++) await this.recluta('guardia-' + this.c.e.casa, 1, l[i] ?? j.p.clone(), { escolta: true, fija: true, r: j.rumbo }); } finally { this.fijando = null; } })(); }
  // ---------- lo que salta cuando el acero da con algo
  saltan(p, n = 10, alto = 1.25) { if (!this.c.escena) return; this.q ??= new Particulas(this.c.z.escena, 160); for (let i = 0; i < n; i++) this.q.nace(ASCUA, p.x, p.y + alto, p.z, azar(-3.2, 3.2), azar(.3, 3.4), azar(-3.2, 3.2), azar(.18, .5), azar(.02, .045), CHISPA, p.y); }
  polvo(p, n = 6) { if (!this.c.escena) return; this.q ??= new Particulas(this.c.z.escena, 160); for (let i = 0; i < n; i++) this.q.nace(POLVO, p.x + azar(-.4, .4), p.y + .15, p.z + azar(-.4, .4), azar(-1.2, 1.2), azar(.1, .6), azar(-1.2, 1.2), azar(.7, 1.3), azar(.5, .9), TIERRA, p.y); }
  /** Un destello en el puño de quien levanta el arma para descargar con todo. */
  brilla(p) { if (!this.c.escena || !p.h) return; this.q ??= new Particulas(this.c.z.escena, 160); const m = p.h.RightHand.getWorldPosition(V); for (let i = 0; i < 6; i++) this.q.nace(ASCUA, m.x, m.y + .2, m.z, azar(-.5, .5), azar(.5, 1.6), azar(-.5, .5), azar(.35, .6), azar(.05, .09), AVISO); }
  /** Entre dos: el punto medio, a la altura del pecho. */
  cruce(a, b) { return V.copy(a).lerp(b, .5); }
  // ---------- tus manos
  ataca(pesado) {
    const j = this.c.j, y = this.c.yo, e = this.c.e; if (this.gol || j.muerto || j.quieto || j.monta) return; const o = this.cerca(j.p, this.enemigos, 5.2, j.yaw); this.ult = 5; this.empuna(true);
    if (!this.lucho) { const b = this.cerca(j.p, this.enemigos, 26, j.yaw); if (b) { this.blanco = b; for (const s of this.aliados) if (s.pie) { s.objetivo = b; s.cd = Math.min(s.cd, .25); } y.haceGesto('explica'); son.pulsa(); this.c.alAviso?.('orden'); } this.gol = { t: 0, T: .7, hecho: true }; return; }
    const c = pesado ? 16 : 7; if (e.aguante < c) { son.no(); return; } e.aguante -= c; if (o) { j.rumbo = Math.atan2(o.q.x - j.p.x, o.q.z - j.p.z); j.lanza = Math.min(1.7, Math.max(0, o.q.distanceTo(j.p) - 1.5)); } else j.rumbo = j.yaw; const n = pesado ? (this.pes = (this.pes ?? 0) + 1) : this.combo++, t = pesado ? n % 2 ? 'pesado' : 'alto' : y.id === 'oberyn' ? ['estocada', 'reves', 'giro', 'estocada', 'bajo'][n % 5] : COMBO[n % 5], fin = !pesado && n % 5 === 4; y.golpe(t); this.gol = { t: 0, T: y.gp.T, pesado, fin, hecho: false, cola: false }; this.comboT = 1.2; son.tajo(pesado, { arma: this.tipo }); 
  }
  esquiva() { const j = this.c.j, e = this.c.e; if (this.esq > 0 || e.aguante < 16 || j.quieto || !j.suelo) return; e.aguante -= 16; this.esq = .55; this.intocable = .34; j.esquiva(); this.c.yo.gp = null; this.gol = null; son.salto(); }
  cerca(p, l, max, yaw) { let m = null, d = max; for (const s of l) { if (!s.pie) continue; let q = s.q.distanceTo(p); if (yaw != null) q *= 1 + Math.abs(dif(Math.atan2(s.q.x - p.x, s.q.z - p.z) - yaw)) * .45; if (q < d) { d = q; m = s; } } return m; }
  /** Todo lo que cae dentro del arco del golpe. */
  arco(p, r, al, an) { return this.enemigos.filter(s => s.pie && s.q.distanceTo(p) < al && Math.abs(s.q.y - p.y) < 1.8 && Math.abs(dif(Math.atan2(s.q.x - p.x, s.q.z - p.z) - r)) < an); }
  /** ¿Te para el golpe? Solo de frente, en guardia y sin estar ya pegando; con escudo, más. Un golpe fuerte no se para: rompe la guardia. */
  para(s, de) {
    if (s.campeon || s.aturde > 0 || s.abierto > 0 || s.paraT > 0 || s.dando || !s.p.enGuardia || s.sobre === 'hueso' || Math.abs(dif(Math.atan2(de.x - s.q.x, de.z - s.q.z) - s.r)) > 1) return false;
    if (Math.random() > (s.p.esc ? .36 : .18) * ({ facil: .4, dificil: 1.4 }[ajustes.dificultad] ?? 1)) return false;
    s.paraT = azar(2.2, 3.6); s.bloqueaT = .5; s.cd = Math.min(s.cd, .5); s.p.encaja(.2, de); this.c.yo.encaja(.22, s.q); this.clava(.05, s); son.choque({ arma: this.tipo, sobre: s.p.esc ? 'escudo' : '', en: this.oye(s.q) }); this.saltan(this.cruce(s.q, de), 12); this.c.alAviso?.('parado'); return true;
  }
  /** El instante del impacto: quien pega y quien recibe se quedan clavados un parpadeo. */
  clava(t, s) { this.c.yo.hielo = t; if (s) s.p.hielo = t; }
  dana(s, n, de, o = {}) {
    if (!s.pie) return; const mio = !!de && de === this.c.j.p, suyo = de && !mio, en = this.oye(s.q);
    if (suyo && !o.fuego && !s.campeon && s.aturde <= 0 && !s.dando && Math.random() < .3) { s.bloqueaT = .4; s.p.encaja(.15, de); this.saltan(this.cruce(s.q, de), 7); s.p.esc ? son.choque({ sobre: 'escudo', en }) : Math.random() < .5 ? son.traba({ en }) : son.choque({ en }); return; }
    if (mio && !o.pesado && !o.fin && this.para(s, de)) return;
    const rompe = mio && o.pesado && s.bloqueaT > 0; if (rompe) { s.bloqueaT = 0; s.aturde = Math.max(s.aturde, .95); s.paraT = 3; son.quiebra(en); this.saltan(this.cruce(s.q, de), 20); this.c.alAviso?.('quiebra'); if (s.campeon) n *= .7; }
    if (mio && s.abierto > 0) { n *= 1.8; s.abierto = 0; this.clava(.11, s); this.saltan(s.q, 14, 1.3); this.c.j.vibra = .6; } else if (mio) this.clava(o.pesado || o.fin ? .085 : .045, s);
    if (s.campeon && !o.fuego && s.bloqueaT > 0) { n *= .15; son.choque({ arma: o.arma, en }); s.p.encaja(.2, de); this.saltan(this.cruce(s.q, de ?? s.q), 14); }
    else { s.p.encaja(.5 + n / 90, de); if (!o.fuego) this.saltan(s.q, 4, 1.3); s.p.gp = n > 18 && !s.campeon ? null : s.p.gp; if (s.p.gp === null) s.dando = null; s.aturde = Math.max(s.aturde, s.campeon ? (n > 40 ? .5 : .12) : .38); if (!o.fuego) { son.golpe({ arma: o.arma ?? 'filo', sobre: s.sobre, k: .75 + n / 90, en });  } if (de) { V.copy(s.q).sub(de).setY(0).normalize(); s.v.addScaledVector(V, s.campeon ? 1 : Math.min(5, 1.4 + n * .05)); } }
    s.vida -= n; s.visto = 4; if (s.vida <= 0) { this.derriba(s, de); if (mio && !this.activo && !ajustes.reducir) this.lenta = .6; }
  }
  derriba(s, de) {
    s.pie = false; s.vida = 0; s.dando = null; s.p.gp = null; s.p.vel = 0; const en = this.oye(s.q); if (s.campeon || s.rinde) { s.p.rinde = true; s.p.enGuardia = false; } else { if (de) { const a = dif(Math.atan2(de.x - s.q.x, de.z - s.q.z) - s.p.raiz.rotation.y); s.p.caida = Math.abs(a) < .8 ? 0 : Math.abs(a) > 2.2 ? 1 : 2; s.p.caidaL = Math.sign(a) || 1; } s.p.tendido = true; this.polvo(s.q);  }
    son.cuerpo({ sobre: s.sobre, suelo: this.c.j.terreno(), en }); this.alCaer?.(s); if (!s.campeon && !s.bando) s.cae = 6; if (s.bando) s.cae = this.lucho ? 16 : 11;
  }
  hiereme(n, s) {
    const c = this.c, j = c.j, e = c.e; if (this.intocable > 0 || j.muerto) return; const de = s?.q, fr = de ? Math.abs(dif(Math.atan2(de.x - j.p.x, de.z - j.p.z) - j.rumbo)) < 1.25 : false, en = s && this.oye(s.q);
    if (this.bloq && fr && e.aguante > 4) { if (this.bloqT < .24 && s) { s.aturde = 1.3; s.abierto = 1.5; s.p.encaja(1, j.p); s.p.gp = null; s.dando = null; this.clava(.09, s); son.desvio(); this.saltan(this.cruce(j.p, s.q), 22); this.c.alAviso?.('desvio'); return; } e.aguante -= n * 1.1; n *= .12; Math.random() < .4 ? son.traba({ en }) : son.choque({ arma: s?.arma, en }); if (s) this.saltan(this.cruce(j.p, s.q), 12); c.yo.encaja(.3, de); } else { son.golpe({ arma: s?.arma, sobre: sobre(c.e.persona) }); c.yo.encaja(1, de); } j.hiere(n * (this.amistoso ? .35 : 1)); if (this.amistoso && e.vida < 12) { e.vida = 12; this.alPerder?.(); }
  }
  // ---------- cada instante
  avanza(dt) {
    this.q?.paso(dt); { const o = this.obj; if (o?.visible && this.gol) this.es ??= new Estela(this.c.z.escena, o); this.es?.paso(dt, !!this.gol && !this.c.dentro && this.gol.t > this.gol.T * .26 && this.gol.t < this.gol.T * .72); }
    const c = this.c, j = c.j, y = c.yo, hay = this.activo; this.reloj += dt; this.esq = Math.max(0, (this.esq ?? 0) - dt); this.intocable = Math.max(0, (this.intocable ?? 0) - dt); this.comboT = Math.max(0, (this.comboT ?? 0) - dt); if (!this.comboT) this.combo = 0; if (hay) this.ult = 4; this.ult = Math.max(0, (this.ult ?? 0) - dt); j.enCombate = hay; tension(hay ? this.enemigos.some(s => s.pie && s.campeon) ? 2 : 1 : 0);
    this.bloq = !!this.quiereBloq && this.lucho && (!this.gol || this.gol.hecho) && !j.quieto && !j.monta && c.e.aguante > 3; this.bloqT = this.bloq ? (this.bloqT ?? 0) + dt : 0; y.bloquea = this.bloq; if (this.bloq) { this.ult = 4; j.rumbo += dif(j.yaw - j.rumbo) * (1 - Math.exp(-14 * dt)); } j.lento = this.bloq ? .5 : this.gol ? .25 : 1; if (this.bloq && !this.enMano) this.empuna(true); if (this.ult <= 0 && this.enMano && !this.fijo) this.empuna(false); else if (hay && this.lucho && !this.enMano && this.enemigos.some(s => s.pie && s.q.distanceTo(j.p) < 14)) this.empuna(true);
    const g = this.gol; if (g) { g.t += dt; if (!g.hecho && g.t > g.T * .46) { g.hecho = true; const al = (y.id === 'oberyn' ? 3.1 : 2.5) * (y.f.enano ? .9 : 1), d = (g.pesado ? 56 : 28) * this.arma[1] * fuerza(c.e) * (g.fin ? 1.5 : 1) * (j.impulso ? 1.3 : 1) * azar(.92, 1.08), l = this.arco(j.p, j.rumbo, al, g.fin ? 3.2 : g.pesado ? 1.35 : 1.05); for (const s of l) this.dana(s, d, j.p, { pesado: g.pesado, fin: g.fin, arma: this.tipo }); for (const o of this.objetivos) if (!o.roto && Math.hypot(o.p.x - j.p.x, o.p.z - j.p.z) < al + (o.r ?? .8) && Math.abs(dif(Math.atan2(o.p.x - j.p.x, o.p.z - j.p.z) - j.rumbo)) < 1.3) o.alGolpe(d); if (!l.length) this.c.gente?.golpe(j.p, j.rumbo, al, .8); if (l.length) { j.vibra = g.pesado ? .5 : .28; } } if (g.t > g.T * .92) this.gol = null; }
    if ((this.tf = (this.tf ?? 0) - dt) <= 0) { this.tf = .4; if (hay || this.aliados.some(s => s.pie && s.q.distanceTo(j.p) > 7)) c.rejilla.hacia(j.p.x, j.p.z); }
    { const v = Math.hypot(j.p.x - (this.xf ?? j.p.x), j.p.z - (this.zf ?? j.p.z)) / (dt || 1); this.xf = j.p.x; this.zf = j.p.z; this.rf ??= j.rumbo; if (v > .6) this.rf += dif(j.rumbo - this.rf) * (1 - Math.exp(-2.2 * dt)); } if (this.hubo && !hay) for (const s of this.aliados) s.vic = 3.5; this.hubo = hay;
    // turnos: como mucho dos atacan a la vez a la misma persona
    let turnos = 0; for (const s of this.enemigos) if (s.dando && s.objetivo === 'yo') turnos++;
    for (const s of [...this.enemigos, ...this.aliados]) this.mueve(s, dt, () => turnos < (ajustes.dificultad === 'dificil' ? 3 : 2) && (turnos++, true));
    for (let i = this.enemigos.length - 1; i >= 0; i--) { const s = this.enemigos[i]; if (!s.pie && !s.campeon && !s.persona && s.cae <= 0) { this.enemigos.splice(i, 1); s.p.quita(); } }
    if (!this.lucho && this.escolta.length) { j.escoltado = hay; if (!hay) { const u = Math.max(.05, c.e.vida / vidaMax(c.e)); for (const s of this.escolta) if (s.pie) s.vida = Math.max(1, s.max * Math.min(1, u)); } } if (this.escolta.length && !this.lucho && hay) { const v = this.escolta.reduce((a, s) => a + Math.max(0, s.vida), 0) / this.escolta.reduce((a, s) => a + s.max, 0); c.e.vida = v * vidaMax(c.e); if (this.escolta.every(s => !s.pie) && !j.muerto) j.muere('Tu escolta ha caído. Te sacan de allí a rastras.'); }
  }
  separa(s, dt) { for (const o of [...this.enemigos, ...this.aliados]) { if (o === s || !o.pie) continue; const dx = s.q.x - o.q.x, dz = s.q.z - o.q.z, d = Math.hypot(dx, dz) || .01; if (d < 1.05) { s.q.x += dx / d * (1.05 - d) * dt * 5; s.q.z += dz / d * (1.05 - d) * dt * 5; } } const j = this.c.j.p, dx = s.q.x - j.x, dz = s.q.z - j.z, d = Math.hypot(dx, dz) || .01; if (d < .95 && !this.c.j.monta) { s.q.x += dx / d * (.95 - d); s.q.z += dz / d * (.95 - d); } }
  /** El hueco de cada escolta: cuña detrás de quien manda, capitanes delante. Si el hueco cae en una pared, se cierra la fila. */
  hueco(s) {
    const j = this.c.j, l = this.aliados.filter(a => a.pie && !(a.objetivo?.pie)), i = l.indexOf(s), f = (i >> 1) + 1, lado = i % 2 ? 1 : -1, r = this.rf = this.rf ?? j.rumbo, n = l.length === 1 ? 0 : lado * (.75 + f * .55), a = 1 + f * 1.15; s.fila = i; const o = s.hu ??= new THREE.Vector3();
    for (const k of [1, .5, 0]) { o.set(j.p.x - Math.sin(r) * a + Math.cos(r) * n * k, j.p.y, j.p.z - Math.cos(r) * a - Math.sin(r) * n * k); if (this.recto(j.p, o)) break; } return o;
  }
  mueve(s, dt, turno) {
    const c = this.c, j = c.j, z = c.z, p = s.p, q = s.q; s.visto = Math.max(0, (s.visto ?? 0) - dt); s.bloqueaT = Math.max(0, (s.bloqueaT ?? 0) - dt); p.bloquea = s.bloqueaT > 0; s.abierto = Math.max(0, s.abierto - dt); s.paraT = Math.max(0, s.paraT - dt);
    if (!s.pie) { if (!s.campeon && !s.persona) s.cae -= dt; if (!s.bando && !s.campeon && s.cae < 1.5) q.y -= dt * .35; if (s.bando && s.cae <= 0 && s.cae > -1) { if (!this.escolta.includes(s) || this.escolta.some(o => o.pie)) { s.pie = true; s.vida = s.max * .65; p.tendido = false; s.aturde = 1; } } p.vel = 0; p.anima(dt); return; }
    s.aturde = Math.max(0, s.aturde - dt); s.cd -= dt;
    // a quién
    let ob = null, op = null; if (s.quieto) { /* centinela: lo mueve el encargo */ return; }
    if (s.bando) { ob = s.objetivo?.pie ? s.objetivo : this.cerca(q, this.enemigos, c.tropa === 'conmigo' ? 9 : 34); if (c.tropa === 'conmigo' && ob && q.distanceTo(j.p) > 12) ob = null; if (s.fija && this.duelo) ob = null; /* un duelo es de dos */ if (!ob) s.objetivo = null; if (s.fija && !ob && j.monta) return this.aguarda(s, dt); op = ob ? ob.q : j.monta ? j.p : this.hueco(s); if (s.fija && !ob && q.distanceTo(op) > 46) { q.copy(op); s.v.set(0, 0, 0); } }
    else { const al = this.duelo ? null : this.cerca(q, this.aliados, 30), dj = q.distanceTo(j.p) + (this.lucho ? 0 : 400) + (j.monta ? 500 : 0), da = al ? q.distanceTo(al.q) + (s.objetivo === al ? -2 : 3) : 1e9; if (s.presa && s.presa.pie !== false) { ob = s.presa; op = s.presa.q; } else if (dj <= da) { ob = 'yo'; op = j.p; } else { ob = al; op = al.q; } s.objetivo = ob; }
    const dx = op.x - q.x, dz = op.z - q.z, d = Math.hypot(dx, dz), aObj = Math.atan2(dx, dz); let vx = 0, vz = 0, r = aObj; const sigue = s.bando && !ob, tope = sigue ? j.monta ? 4 + s.fila * .8 : .45 : s.campeon ? 2 : 1.75;
    if (s.dando) { const a = s.dando; a.t += dt; if (!a.hecho && a.t > a.T * .5) { a.hecho = true; if (ob && d < 2.5 && Math.abs(op.y - q.y) < 1.8) { const n = s.golpe * a.k * azar(.85, 1.15) * (s.bando ? (s.fija && !this.lucho ? 3 : this.lucho ? 1.15 : 1.55) * fuerza(c.e) : 1 + (c.nivel - 1) * .02); if (ob === 'yo') this.hiereme(n, s); else if (ob.alGolpe) ob.alGolpe(n); else this.dana(ob, n, q, { arma: s.arma }); } } else if (!a.hecho && d > 1.3) { vx = Math.sin(r) * 1.7; vz = Math.cos(r) * 1.7; } if (a.t > a.T) s.dando = null; r = a.t < a.T * .5 ? aObj : s.r; }
    else if (s.aturde > 0) r = s.r; else if (d > (sigue ? tope : 3.4)) { const libre = d < 5 || this.recto(q, op), otro = ob && ob !== 'yo'; if (!libre && otro && (s.tF = (s.tF ?? 0) - dt) <= 0) { s.tF = .7; s.F = c.rejilla.hacia(op.x, op.z, s.F ?? new Int16Array(c.rejilla.flujo.length)); } const t = libre ? null : c.rejilla.paso(q, otro ? s.F : c.rejilla.flujo), a = (t && Math.hypot(t.x - q.x, t.z - q.z) > .3 ? Math.atan2(t.x - q.x, t.z - q.z) : aObj) + (s.rodea > 0 ? s.rodeo * 1.35 : 0), v = s.velo * (sigue ? Math.min(5.6, .4 + d * 1.35) : d > 9 ? 4.7 : 3); vx = Math.sin(a) * v; vz = Math.cos(a) * v; r = a; }
    else if (!sigue) { if (s.cd <= 0 && d < 3.4 && (ob !== 'yo' || turno())) { const pe = s.campeon && Math.random() < .32, k = pe ? uno(['pesado', 'alto', 'giro']) : s.campeon ? uno(COMBO) : p.esc && Math.random() < .28 ? 'empuje' : Math.random() < .08 ? 'patada' : uno(TROPA); p.golpe(k); p.gp.T *= s.campeon ? 1.35 : 1.45; s.dando = { t: 0, T: p.gp.T, k: pe ? 1.9 : 1, hecho: false }; s.cd = s.campeon ? azar(.9, 1.9) : azar(1.3, 2.7); const en = this.oye(q); if (pe) {  this.brilla(p); } else { son.tajo(false, { arma: s.arma, en });  } } else { if (s.campeon && s.bloqueaT <= 0 && this.gol && !this.gol.hecho && ob === 'yo' && Math.random() < dt * 3.2) s.bloqueaT = .5; const dr = d - (s.cd < .4 ? 1.7 : 2.7), a = aObj + Math.PI / 2 * s.lado; vx = Math.sin(aObj) * dr * 1.5 + Math.sin(a) * .8; vz = Math.cos(aObj) * dr * 1.5 + Math.cos(a) * .8; if (Math.random() < dt * .4) s.lado *= -1; } }
    s.v.x = am(s.v.x, vx, 8, dt); s.v.z = am(s.v.z, vz, 8, dt); const ox = q.x, oz = q.z; q.x += s.v.x * dt; q.z += s.v.z * dt; this.separa(s, dt); z.empuja(q); const h = z.terr.y(q.x, q.z), hs = z.suelo(q.x, q.z, q.y); if (h < (z.d.agua ?? -1e9) - .4 || h - q.y > 2) { q.x = ox; q.z = oz; } else q.y = am(q.y, hs, 14, dt); const av = Math.hypot(q.x - ox, q.z - oz) / (dt || 1); s.rodea = Math.max(0, (s.rodea ?? 0) - dt); if ((s.calma = (s.calma ?? 0) + dt) > 5) s.nudos = 0;
    // Algo fino que la rejilla no ve (una valla, un puesto): se rodea por un lado, cada vez más largo; luego por el otro; y si no hay manera, se salva por el camino.
    if (av < .35 && Math.hypot(vx, vz) > 2) { s.lado *= Math.random() < dt * 2 ? -1 : 1; s.atasco = (s.atasco ?? 0) + dt; if (s.atasco > .45) { s.atasco = 0; s.calma = 0; s.nudos = (s.nudos ?? 0) + 1; if (s.nudos === 1) s.rodeo = s.lado > 0 ? 1 : -1; else if (s.nudos % 2) s.rodeo *= -1; s.rodea = .7 + s.nudos * .35; if (s.nudos > 6) { s.nudos = 0; s.rodea = 0; const otro = ob && ob !== 'yo' && s.F, g = c.rejilla, p2 = g.paso(q, otro ? s.F : g.flujo); if (p2) q.copy(p2); else { const k = g.celda(q.x, q.z); if (k >= 0) g.pos(k, q); } } } } else s.atasco = 0;
    s.r += dif(r - s.r) * (1 - Math.exp(-9 * dt)); p.raiz.rotation.y = s.r; p.vel = Math.min(av, 5.5); p.enGuardia = !!ob; p.mira = null; const repliega = sigue && c.tropa === 'conmigo' && this.activo; if (sigue && av < .4) { s.r += dif((this.rf ?? j.rumbo) + (repliega ? (s.lado > 0 ? 1.1 : -1.1) : 0) - s.r) * (1 - Math.exp(-3 * dt)); p.raiz.rotation.y = s.r; } if (!ob && s.vic > 0) { s.vic -= dt; p.haz(s.fila % 3 === 1 ? 'ordena' : 'celebra'); } else p.haz(ob ? null : repliega ? av > .5 ? 'retirada' : 'escudo' : av > .7 && av < 3 ? 'marcha' : null); p.anima(dt);
  }
  /** Con su gente en el aire, la escolta espera donde la dejaron, mirando al cielo. */
  aguarda(s, dt) { const m = this.c.j.monta.p, p = s.p; p.vel = 0; p.enGuardia = false; s.v.set(0, 0, 0); if (Math.hypot(m.x - s.q.x, m.z - s.q.z) < 6 && Math.abs(m.y - s.q.y) < 9) { s.r += dif(Math.atan2(s.q.x - m.x, s.q.z - m.z) - s.r) * (1 - Math.exp(-5 * dt)); p.vel = 2; s.q.x += Math.sin(s.r) * 2 * dt; s.q.z += Math.cos(s.r) * 2 * dt; this.c.z.empuja(s.q); s.q.y = am(s.q.y, this.c.z.suelo(s.q.x, s.q.z, s.q.y), 14, dt); p.haz(null); } else { s.r += dif(Math.atan2(m.x - s.q.x, m.z - s.q.z) - s.r) * (1 - Math.exp(-3 * dt)); p.haz('otea'); } p.raiz.rotation.y = s.r; p.anima(dt); }
  /** ¿Se llega en línea recta sin dar con una pared? */
  recto(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 1.6), g = this.c.rejilla; for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n, k = g.i(Math.round((x - g.ix) / 1.6), Math.round((z - g.iz) / 1.6)); if (!(g.dist[k] >= 0)) return false; } return true; }
  /** Fuego de dragón: todo lo que hay en el cono de la boca. */
  quema(boca, dir, dt, { alcance = 1, cono = 1, dano = 1 } = {}) { for (const s of this.enemigos) { if (!s.pie) continue; V.copy(s.q).setY(s.q.y + 1).sub(boca); const L = V.length(); if (L < 46 * alcance && V.divideScalar(L).dot(dir) > 1 - (L < 14 ? .18 : .045) * cono) this.dana(s, (s.campeon ? 45 : 130) * dano * dt, null, { fuego: true }); } }
  /** Zarpazo dirigido: impacto frontal con altura de suelo y línea de visión despejada. */
  garra(p, rumbo, alcance = 16, dano = 34) {
    const suelo = this.c.z.terr.y(p.x, p.z), centro = V.set(p.x, suelo + 1.4, p.z);
    const impactados = [];
    for (const s of this.enemigos) {
      if (!s.pie || Math.abs(s.q.y - centro.y) > 3.2) continue;
      const dx = s.q.x - centro.x, dz = s.q.z - centro.z, L = Math.hypot(dx, dz);
      if (L > alcance || Math.abs(dif(Math.atan2(dx, dz) - rumbo)) > .92) continue;
      let bloqueado = false;
      const pasos = Math.max(1, Math.ceil(L / 1.2)), destinoY = s.q.y + 1;
      for (let i=1;i<pasos;i++) {
        const t=i/pasos, x=centro.x+dx*t, z=centro.z+dz*t, y=centro.y+(destinoY-centro.y)*t;
        if (this.c.z.obra.dentro(x,z,y)) { bloqueado=true; break; }
      }
      if (bloqueado) continue;
      const dir = V.set(dx, 0, dz).normalize();
      s.v.addScaledVector(dir, s.campeon ? 1.8 : 3.8);
      this.dana(s, s.campeon ? dano * .55 : dano, null, { arma:'garra' });
      s.aturde = Math.max(s.aturde, s.campeon ? .65 : 1.25);
      impactados.push(s);
    }
    if (impactados.length) son.zarpa(1);
    return impactados.length;
  }
  /** Zarpazo frontal del dragón. No usa fuego ni permite golpear a través de una pared. */
  garra(p, rumbo, alcance = 16, dano = 34) {
    const suelo = this.c.z.terr.y(p.x, p.z), centro = V.set(p.x, suelo + 1.4, p.z);
    const impactados = [];
    for (const s of this.enemigos) {
      if (!s.pie || Math.abs(s.q.y - centro.y) > 3.2) continue;
      const dx = s.q.x - centro.x, dz = s.q.z - centro.z, L = Math.hypot(dx, dz);
      if (L > alcance || Math.abs(dif(Math.atan2(dx, dz) - rumbo)) > .92) continue;
      const dir = V.set(dx, 0, dz).normalize();
      s.v.addScaledVector(dir, s.campeon ? 1.8 : 3.8);
      this.dana(s, s.campeon ? dano * .55 : dano, null, { arma:'garra' });
      s.aturde = Math.max(s.aturde, s.campeon ? .65 : 1.25);
      impactados.push(s);
    }
    return impactados.length;
  }
  /** Alas o garras que pasan: tumban a la tropa, y a quien manda solo le quitan la sonrisa. */
  sacude(p, r, dano, empuje, dado) { for (const s of this.enemigos) { if (!s.pie || dado?.has(s)) continue; V.copy(s.q).sub(p); const alto = -V.y; V.y = 0; const L = V.length(); if (L > r || alto > r * 1.3) continue; dado?.add(s); s.v.addScaledVector(V.divideScalar(L || 1), s.campeon ? empuje * .3 : empuje); this.dana(s, s.campeon ? dano * .5 : dano, null, { fuego: true }); s.aturde = Math.max(s.aturde, s.campeon ? .8 : 2.2); } }
}
