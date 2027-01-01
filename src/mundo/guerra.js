// La guerra llama a la puerta: cuando una casa enemiga ataca la fortaleza donde estás, o la tuya ataca la que pisas, pasa aquí y ahora.
// Suena la campana, los vecinos corren a refugiarse, la guarnición va al armero a por hierro y luego se pelea: por el camino, desde el mar o con fuego desde el cielo.
// Quién está en guerra con quién lo sabe la campaña; quién ha salido y cuándo llega, mapa/frentes.js. Esto solo lo pone en escena y devuelve el resultado.
import * as THREE from 'three';
import * as A from '../personajes/armas.js';
import { Persona } from '../personajes/persona.js';
import { Companero } from '../dragones/companero.js';
import { DRAGONES } from '../dragones/dragon.js';
import { Nave } from './naves.js';
import { aliadas, dueno, nodo } from '../mapa/frentes.js';
import { CASAS } from '../cliente/datos/casas.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { son } from '../cliente/nucleo/audio.js';
import { escorpion, llamas } from '../cliente/escenas/encargo.js';
const { sin, cos, max, min, hypot: H, atan2, PI } = Math, dif = a => atan2(sin(a), cos(a)), azar = (a, b) => a + Math.random() * (b - a), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), uno = l => l[Math.random() * l.length | 0], W = V();
const TREGUA = 480, PRIMERO = 100, TOCADO = 4;
const guardia = casa => casa === 'trono' ? 'capadorada' : 'guardia-' + casa, nombre = casa => casa === 'trono' ? 'el Trono' : 'la casa ' + CASAS[casa].nombre;

/** El armero de la guarnición: lanzas, espadas y el escudo de la casa, a la mano de quien llegue corriendo. */
async function armero(casa) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#5a4430', roughness: .9 }), t = (w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); };
  for (const x of [-1.05, 1.05]) { t(.09, 1.35, .09, x, .675, -.12); t(.09, .09, .62, x, .05, .06); } t(2.2, .08, .1, 0, 1.24, -.1); t(2.2, .08, .1, 0, .5, -.02); t(2.2, .07, .34, 0, .1, .1);
  const cosas = []; for (let i = 0; i < 4; i++) { const l = A.lanza(); l.position.set(-.85 + i * .26, 1.02, .03); l.rotation.x = -.09; g.add(l); cosas.push(l); } for (let i = 0; i < 3; i++) { const e = A.espada({}); e.position.set(.28 + i * .22, 1.12, .02); e.rotation.x = PI - .06; g.add(e); cosas.push(e); }
  const s = await A.escudo(casa === 'trono' ? null : casa).catch(() => null); if (s) { s.position.set(-.02, .52, .3); s.rotation.x = -.2; g.add(s); } g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.userData.cosas = cosas; return g;
}

/** Un dragón con su jinete, en guerra. `bando` 1: contra quien ataca tu gente; 0: contra ti y los tuyos. */
class Jinete {
  static async llega(G, id, bando, i) {
    const j = new Jinete(), c = G.c, z = c.z, d = j.d = new Companero(id, z, son), a = azar(0, 6.28); j.G = G; j.id = id; j.bando = bando; j.t = 0; j.golpes = 0; j.calor = 0; j.cd = 4 + i * 5;
    d.ang = a; d.p.set(sin(a) * 250, d.nivel(sin(a) * 200, cos(a) * 200) + 70 + i * 16, cos(a) * 250); d.rumbo = a + PI; d.modo = 'ronda'; d.vel = 26;
    d.blancos = () => bando ? c.combate.enemigos.filter(s => s.pie).map(s => V(s.q.x, s.q.y + 1, s.q.z)) : [...c.combate.aliados.filter(s => s.pie).map(s => V(s.q.x, s.q.y + 1, s.q.z)), ...(c.j.muerto || c.dentro || c.j.monta && !c.j.monta.enTierra ? [] : [V(c.j.p.x, c.j.p.y + 1, c.j.p.z)])];
    d.alQuemar = (b, dir, dt) => bando ? c.quema(b, dir, dt, d.llama) : G.abrasa(b, dir, dt, d.llama);
    const p = new Persona(DRAGONES[id].jinete); await p.montar({ calidad: ajustes.calidad }); if (!c.escena) { p.quita(); d.quita(); return null; } p.monta = true; j.p = p; z.escena.add(p.raiz); d.avanza(0, c.j); d.voz(1.2); return j;
  }
  avanza(dt) {
    const d = this.d, c = this.G.c; this.t += dt; if (this.fuera) { this.fuera -= dt; d.modo = 'huye'; d.ataque = d.apunta = null; } else if ((this.cd -= dt) <= 0 && !d.ataque && d.modo === 'ronda' && d.blancos().length) { d.ataque = { pasa: 1 }; d.modo = 'adelante'; d.meta.copy(d.blancos()[0]); this.cd = this.bando ? 7 : { facil: 13, dificil: 7 }[ajustes.dificultad] ?? 10; }
    d.avanza(dt, c.j); d.coloca({ persona: this.p }); this.p.anima(dt);
  }
  /** Un virote o el fuego de otro dragón. Al cuarto golpe se lleva a su jinete a casa. */
  hiere() { if (this.fuera) return; this.golpes++; son.voz('silbo', 1.3); this.d.voz(1.1); this.d.vel = 32; if (this.golpes >= TOCADO) this.vete(); }
  vete() { if (this.fuera) return; this.fuera = 14; this.d.fuegoT = 0; this.d.voz(1.2); }
  quita() { this.d.quita(); this.p.quita(); }
}

export class Guerra {
  constructor(campo) { this.c = campo; this.e = campo.e; this.viva = null; this.jinetes = []; this.esperas = []; this.virotes = []; this.sobran = []; this.cd = 6; this.zona = this.e.zona; this.m = (this.e.mundo ??= {}); this.m.asalto ??= this.e.tiempo + PRIMERO; }
  /** Pone el armero y los escorpiones de la plaza, en paz y en guerra. */
  async monta() {
    const c = this.c, z = c.z, R = c.rejilla, [ix, iz] = z.d.inicio, ocupa = [...c.cosas.map(k => k.p), ...z.puertas.map(q => q.p), ...(z.puertas.techos ?? []).map(q => q.p), ...c.npcs.map(n => n.raiz.position), ...(z.establo ? [z.establo.puerta] : []), ...(c.muelle ? [{ x: c.muelle.x0, z: c.muelle.z0 }] : [])], libre = (p, r) => p && ocupa.every(q => H(q.x - p.x, q.z - p.z) > r) && H(p.x - ix, p.z - iz) > 5;
    const P = R.puntos(24, 'armas' + this.zona, { min: 8, max: 34, sep: 5 }), pon = (g, p, r, id) => { g.position.set(p.x, z.terr.y(p.x, p.z), p.z); g.rotation.y = atan2(ix - p.x, iz - p.z); z.escena.add(g); z.obra.tipo_ = 'enser'; z.obra.chocaC(p.x, p.z, r, g.position.y - 1, g.position.y + 1.4); z.obra.col.at(-1).id = `${z.id}:${id}`; z.obra.tipo_ = null; ocupa.push(p); };
    const g = await armero(this.c.gente.idG === 'capadorada' ? 'trono' : this.c.gente.mandas ? this.e.casa : z.d.casa), p = P.find(p => libre(p, 3.2)) ?? P.find(p => libre(p, 2.2)); if (!c.escena) return this; if (p) { pon(g, p, .95, 'armero'); this.ar = { g, p: g.position.clone(), r: g.rotation.y }; if (c.tiro?.puede) c.cosas.push({ enser: 'armero', p: this.ar.p, r: 2.6, txt: 'Coger flechas y jabalinas', usa: () => c.tiro.surte() }); }
    this.esc = []; for (let i = 0; i < 2; i++) { const q = P.find(q => libre(q, 4)); if (!q) break; const e = escorpion(); pon(e, q, .95, 'escorpion' + i); this.esc.push({ g: e, p: e.position.clone(), cd: azar(3, 6) }); } z.obra.indexa(); this.lista = true; return this;
  }
  get mia() { const d = dueno(this.e, this.zona); return d === this.e.casa || ['aliada', 'vasalla', 'conquistada'].includes(this.e.reino[d]?.est); }
  /** Nada de asedios a media misión, dentro de una casa o con alguien hablando. */
  get puede() { return this.libre && !this.c.hostil && !this.c.refriega && !this.c.combate.activo && !this.c.gente.tregua; }
  /** Con los tuyos llegando a una base enemiga da igual que ya estés a golpes con la guardia: a eso vienen. */
  get libre() { const c = this.c; return this.lista && !c.dentro && !c.pasando && !c.habla && !c.j.muerto && !!this.e.hechos['fin-p1']; }
  // ---------- quién viene
  /** Con guerra declarada, tarde o temprano vienen a por ti. */
  busca() {
    const f = this.c.frentes, aqui = f.m.unidades.find(u => u.sitio === this.zona && u.est === 'asedio' && u.casa !== dueno(this.e, this.zona)); if (aqui && (aqui.casa === this.e.casa ? !this.c.hostil : this.mia && this.puede)) return this.empieza(aqui);
    if (!this.puede || !this.mia || this.e.tiempo < this.m.asalto || f.m.unidades.some(u => u.mando && u.a === this.zona && u.casa !== this.e.casa)) return; const riv = Object.keys(CASAS).filter(k => this.e.reino[k]?.est === 'guerra'); if (!riv.length) { this.m.asalto = this.e.tiempo + 30; return; }
    this.m.asalto = this.e.tiempo + TREGUA; const casa = uno(riv), sus = Object.keys(DRAGONES).filter(d => DRAGONES[d].jinete !== this.e.persona), l = casa === 'targaryen' ? ['dragon', 'dragon', 'flota'] : this.c.muelle ? ['hueste', 'flota'] : ['hueste'], t = uno(l); f.manda(casa, this.zona, t, { ya: true, ids: t === 'dragon' ? sus.sort(() => Math.random() - .5).slice(0, 1 + (Math.random() < .4)) : [] }) ?? f.manda(casa, this.zona, 'flota', { ya: true }) ?? f.manda(casa, this.zona, 'hueste', { ya: true });
  }
  // ---------- el asalto
  hasta(f) { const v = this.viva; return new Promise(r => this.esperas.push({ f, v, r })); }
  async empieza(u) {
    const c = this.c, mio = u.casa === this.e.casa, def = dueno(this.e, this.zona), v = this.viva = { u, mio, tipo: u.tipo, casa: u.casa, def, t: 0, quedan: 0 }; u.aqui = true; const vale = () => this.viva === v && !!c.escena, k = c.combate; this.despide(1e9);
    son.cuerno(); son.campana(); const campana = c.enseres?.l.find(x => x.k === 'campana'); if (campana) campana.t = 1; if (c.barca && c.j.monta === c.barca) c.barca.baja?.(c.j);
    c.alParte?.(mio ? `Tu gente llega a ${nodo(this.zona).nombre}. Abre camino.` : { hueste: `Estandartes en el camino: ${nombre(u.casa)} ataca. Todos a las armas.`, flota: `Velas en la bahía: ${nombre(u.casa)} desembarca. Todos a las armas.`, dragon: `Fuego en el cielo: ${nombre(u.casa)} ataca con dragones. A los escorpiones.` }[u.tipo]);
    this.foco = this.entrada(u.tipo); this.refugia(); if (c.hueste?.listo) { c.hueste.alerta = !mio; if (u.tipo === 'hueste') c.hueste.asedio(guardia(mio ? u.casa : def === 'trono' ? 'trono' : this.c.gente.mandas ? this.e.casa : def), guardia(mio ? def : u.casa), mio ? u.casa : def, mio ? def : u.casa).catch(e => console.warn('asedio', e)); }
    c.encargo.escoltate?.().catch(() => {}); this.aLasArmas(mio ? 0 : 1); const naves = u.tipo === 'flota' ? this.flota(u, v) : null; if (u.tipo === 'dragon') for (const [i, id] of (u.ids?.length ? u.ids : ['caraxes']).entries()) { const j = await Jinete.llega(this, id, mio ? 1 : 0, i); if (!vale()) { j?.quita(); return; } if (j) this.jinetes.push(j); }
    const n = ajustes.calidad === 'baja' ? [3, 3] : k.lucho ? [3, 4, 4] : [3, 3, 3]; let gana = null; const am = aliadas(this.e, mio ? this.e.casa : def).slice(0, 2), suya = mio ? aliadas(this.e, def)[0] : null, pocos = ajustes.calidad === 'baja' ? 2 : 3;
    if (am.length) this.hasta(() => v.t > (mio ? 16 : 24)).then(async () => { for (const a of am) { if (!vale()) return; c.alParte?.(`La casa ${CASAS[a].nombre} acude a tu lado.`); son.cuerno(); await this.tropa(a, 1, pocos); } });
    if (mio && u.tipo !== 'dragon') { if (naves) await this.hasta(() => v.orilla || v.t > 26); if (!vale()) return; await this.tropa(u.casa, 1, 4); }
    if (mio || u.tipo !== 'dragon') {
      if (mio) await this.hasta(() => v.t > 6); else await this.hasta(() => v.t > (naves ? 26 : 15) || v.orilla); for (let i = 0; i < n.length; i++) { if (!vale()) return; if (v.hundida && i) break; /* con la nave a pique solo llega quien sabe nadar */ v.quedan = (v.hundida ? n.slice(i, i + 1) : n.slice(i)).reduce((a, b) => a + b, 0); son.cuerno(); await this.tropa(mio ? def : u.casa, 0, n[i]); if (!vale()) return; if (suya && i === 1) { c.alParte?.(`La casa ${CASAS[suya].nombre} acude en ayuda de la casa ${CASAS[def].nombre}.`); await this.tropa(suya, 0, 2); if (!vale()) return; } const t = v.t; await this.hasta(() => k.vivos <= (i < n.length - 1 ? 1 : 0) || v.t - t > 150); }
      gana = mio;
    } else { await this.hasta(() => this.jinetes.every(j => j.fuera) || v.t > 110); gana = !this.jinetes.every(j => j.fuera); }
    if (!vale()) return; this.acaba(gana);
  }
  /** Por dónde entran: el borde pisable del lado de donde vienen. */
  entrada(tipo) {
    const c = this.c, R = c.rejilla, M = c.muelle; if (tipo === 'flota' && M) { const k = R.celda(M.x0, M.z0); if (k >= 0) return R.pos(k); } const co = c.hueste?.co?.r, L = R.orden.filter(k => R.dist[k] * 1.6 > 34 && R.ancho(k) > 6); let m = null, d = 1e9; const [ix, iz] = c.z.d.inicio, r = co ? co.reduce((a, b) => H(b.x, b.y) > H(a.x, a.y) ? b : a) : { x: ix * 3 || 90, y: iz * 3 || 90 };
    for (const k of L.length ? L : R.orden) { const p = R.pos(k, W), q = H(p.x - r.x, p.z - r.y); if (q < d) { d = q; m = k; } } return R.pos(m ?? R.orden[0]);
  }
  /** Llega un pelotón a la carrera. Los tuyos, a tu lado; los otros, por donde entran, pero nunca a más de un minuto de carrera. */
  async tropa(casa, bando, n) {
    const c = this.c, R = c.rejilla, j = c.j.p, d = H(this.foco.x - j.x, this.foco.z - j.z), en = bando ? R.alrededor(j, 7, 16, n) : d < 52 && d > 14 ? R.alrededor(this.foco, 0, 8, n) : R.alrededor(j, 20, 38, 14).sort((a, b) => H(a.x - this.foco.x, a.z - this.foco.z) - H(b.x - this.foco.x, b.z - this.foco.z)).slice(0, n);
    for (const [i, p] of en.entries()) { const s = await c.combate.recluta(guardia(casa), bando, p, { r: atan2(j.x - p.x, j.z - p.z) }); if (!s) return; if (i % 3 === 2) c.tiro?.arma(s); /* uno de cada tres trae arco */ if (bando) { s.guerra = true; this.sobran.push(s); } }
  }
  // ---------- la plaza
  /** Vecinos y paseantes, a cubierto: a su puerta si la hay cerca, y si no, lo más lejos que puedan. */
  refugia() { const c = this.c; for (const k of c.gente.l) if (k.pueblo && !k.huye && !c.gente.oculto(k)) { if (c.habla === k) c.gente.ui.corta?.(); c.gente.huye(k, this.foco); } }
  /** La guarnición corre al armero, coge hierro y forma. */
  aLasArmas(bando) { const c = this.c, q = this.ar?.p ?? c.j.p; const l = c.gente.l.filter(k => k.guardia && !k.sol && !k.tendido && !c.gente.oculto(k)).sort((a, b) => a.raiz.position.distanceTo(q) - b.raiz.position.distanceTo(q)).slice(0, 6); l.forEach((k, i) => { k.cam = null; k.alArma = { bando, t: 0, i, coge: 0 }; }); }
  /** Un guardia camino del armero. Lo llama la vida de la plaza en cada cuadro. */
  corre(k, dt) {
    const o = k.alArma, g = this.c.gente, q = k.raiz.position, a = this.ar; o.t += dt; if (!this.viva) { k.alArma = null; k.haz(null); return; } const listo = () => { k.alArma = null; k.haz(null); g.arma(k, o.bando, { sigue: !!o.bando }); }; if (!a) return listo();
    if (!o.coge) { const s = (o.i % 3 - 1) * .8, m = o.p ??= V(a.p.x + sin(a.r) * (1.35 + (o.i / 3 | 0) * .9) + cos(a.r) * s, 0, a.p.z + cos(a.r) * (1.35 + (o.i / 3 | 0) * .9) - sin(a.r) * s); const L = H(q.x - m.x, q.z - m.z); if (!o.ruta) { o.ruta = true; k.haz(null); g.ruta(k, m); } if (L < .8 || o.t > 14 || !g.anda(k, dt, 4.2)) { if (L < 4) o.coge = 1e-3; else return listo(); } return; }
    k.vel = 0; k.haz('toma'); k.raiz.rotation.y += dif(atan2(a.p.x - q.x, a.p.z - q.z) - k.raiz.rotation.y) * min(1, 8 * dt); o.coge += dt; if (o.coge > .75 && !o.ya) { o.ya = true; const x = a.g.userData.cosas.find(x => x.visible); if (x) x.visible = false; son.cuero(); } if (o.coge > 1.5) { son.desenvaina(); listo(); }
  }
  // ---------- por mar
  /** La nave que trae el asalto: entra desde mar abierto hasta donde aguanta el fondo, suelta a su gente y se queda a la espera. */
  async flota(u, v) {
    const c = this.c, z = c.z, M = c.muelle, agua = z.d.agua; if (!M || agua == null) { v.orilla = true; return; } const ho = (x, k) => z.terr.y(x, k) < agua - 1.9 && !z.obra.dentro(x, k, agua); let m = null;
    for (let i = 0; i < 48; i++) { const a = M.br + i * PI / 24, s = sin(a), q = cos(a); let L = 24; for (; L < 170; L += 4) { const x = M.bx + s * L, k = M.bz + q * L; if (![-5, 0, 5].every(w => ho(x + q * w, k - s * w))) break; } if (L > 76 && (!m || L > m.L + 12)) m = { a, L }; if (L >= 168) break; } if (!m) { v.orilla = true; return; }
    const n = await Nave.crea(u.casa, guardia(u.casa), z.escena, {}); if (this.viva !== v || !c.escena) { n.quita(); return; } this.nave = Object.assign(n, { ...m, u: m.L - 14, vel: 0, v }); n.pon(M.bx + sin(m.a) * n.u, agua, M.bz + cos(m.a) * n.u, m.a + PI, 0, 0, {});
  }
  navega(dt) {
    const n = this.nave, M = this.c.muelle; if (n.fuego) { n.arde = max(0, n.arde - dt); n.fuego.visible = n.arde > 0 || n.va > 0 && n.va < .75; } if (n.va) { n.va += dt / 12; n.vel *= 1 - .6 * dt; n.u -= n.vel * dt; n.pon(M.bx + sin(n.a) * n.u, this.c.z.d.agua, M.bz + cos(n.a) * n.u, n.a + PI, Math.abs(n.vel), dt, { boga: 0, hunde: min(1, n.va) }); if (n.va >= 1.15) { n.quita(); this.nave = null; } return; } this.choca(dt); const fin = 38, va = n.v === this.viva && !n.vuelve; const quiere = va ? min(8, max(0, (n.u - fin) * .28)) : -5; n.vel += (quiere - n.vel) * min(1, .8 * dt); n.u -= n.vel * dt; n.pon(M.bx + sin(n.a) * n.u, this.c.z.d.agua, M.bz + cos(n.a) * n.u, n.a + PI, Math.abs(n.vel), dt, { boga: min(1, Math.abs(n.vel) / 2.5) });
    if (va && n.u < fin + 4 && !n.v.orilla) { n.v.orilla = true; son.naufragio(.35, 0); } if (!va && n.u > n.L - 8) { n.quita(); this.nave = null; }
  }
  /** ¿Esa nave es de quien viene a por ti y sigue a flote? */
  get enemiga() { const n = this.nave; return n && n.v === this.viva && !n.v.mio && !n.va && !n.vuelve ? n : null; }
  /** Le ha dolido: arde, y si le duele bastante se va a pique con quien lleve dentro. */
  daña(n, k) { n.calor = (n.calor ?? 0) + k; n.arde = 14; if (!n.fuego) { n.fuego = llamas(1.9, 60); n.fuego.position.set(0, n.tam * 1.1, -1.5); n.g.add(n.fuego); son.arde?.(); } if (n.calor < 2.2) return; for (const [z, y, k] of [[-5.5, .1, 2.2], [4.5, .1, 2.4], [1.2, 3.4, 2]]) { const f = llamas(k, 40); f.position.set(0, y, z); n.fuego.add(f); } /* prende de proa a popa y en la vela */ n.va = 1e-3; n.v.hundida = n.v.orilla = true; son.naufragio(1, 0); this.c.alParte?.('La nave enemiga se va a pique. Quien llegue a la orilla, llegará nadando.'); }
  /** Embestirla con tu barco también vale: a buena velocidad, el espolón hace el resto. */
  choca(dt) { const n = this.enemiga, b = this.c.barca; this.cdB = max(0, (this.cdB ?? 0) - dt); if (!n || !b || this.c.j.monta !== b || b.trepa) return; const s = sin(b.rumbo) * b.n.Lm, q = cos(b.rumbo) * b.n.Lm, d = min(b.dista(W.set(n.x, 0, n.z)), H(b.p.x + s - n.x, b.p.z + q - n.z) - n.ma - 1); if (d > 2.5) return; const v = b.v; if (this.cdB <= 0 && v > 2) { this.cdB = 2.5; son.naufragio(min(1, v / 9), 0); this.daña(n, v * .16); } b.v = min(b.v, .3); /* rebota y se aparta */ const x = b.p.x - n.x, z = b.p.z - n.z, L = H(x, z) || 1, X = b.p.x + x / L * 3 * dt, Z = b.p.z + z / L * 3 * dt; if (b.cabe(X, Z, b.rumbo)) { b.p.x = X; b.p.z = Z; } }
  // ---------- del cielo
  /** Lo que arde cuando el fuego no es tuyo: los tuyos y tú. */
  abrasa(b, dir, dt, { alcance = 1, cono = 1 } = {}) {
    const c = this.c, k = c.combate, da = (q, h) => { W.copy(q); W.y += h; W.sub(b); const L = W.length(); return L < 46 * alcance && W.divideScalar(L).dot(dir) > 1 - (L < 14 ? .18 : .045) * cono; }; for (const s of k.aliados) if (s.pie && da(s.q, 1)) k.dana(s, 48 * dt, null, { fuego: true }); if (!c.dentro && !c.j.muerto && !(k.intocable > 0) && da(c.j.p, 1)) c.j.hiere(20 * dt);
    if (Math.random() < dt * 6) { const L = -b.y + c.z.terr.y(b.x, b.z), t = dir.y < -.05 ? L / dir.y : 30; if (t < 60) k.polvo(W.copy(b).addScaledVector(dir, t), 2); }
  }
  /** El fuego de tu dragón también vale contra otro dragón. */
  quema(b, dir, dt, { alcance = 1, cono = 1, dano = 1 } = {}) { const n = this.enemiga; if (n) { W.set(n.x, this.c.z.d.agua + 3, n.z).sub(b); const L = W.length(); if (L < 66 * alcance && W.divideScalar(L).dot(dir) > cos(min(.6, 9 / L + .1 * cono))) this.daña(n, dt * dano); } for (const j of this.jinetes) { if (j.bando || j.fuera) continue; W.copy(j.d.p).sub(b); const L = W.length(); if (L < 70 && W.divideScalar(L).dot(dir) > .93 && (j.calor += dt) > 1.3) { j.calor = 0; j.hiere(); } } }
  /** Los dragones que han venido contra ti, para que el tuyo sepa a quién mirar. */
  get voladores() { const n = this.enemiga; return [...this.jinetes.filter(j => !j.bando && !j.fuera).map(j => j.d.p.clone()), ...(n ? [V(n.x, this.c.z.d.agua + 3, n.z)] : [])]; }
  dispara(e, mio) { const j = this.jinetes.filter(j => !j.bando && !j.fuera).sort((a, b) => a.d.p.distanceTo(e.p) - b.d.p.distanceTo(e.p))[0]; if (!j) return false; const m = new THREE.Mesh(this.gv ??= new THREE.CylinderGeometry(.07, .07, 2.8, 6), this.mv ??= new THREE.MeshStandardMaterial({ color: '#c9ced4', metalness: .7, roughness: .4 })); m.position.copy(e.p).y += 1.6; this.c.z.escena.add(m); e.g.flecha.visible = false; e.carga = mio ? 3.2 : 5.5; son.ballesta(); this.virotes.push({ m, j, t: 0, da: mio || Math.random() < .4, s: V(azar(-9, 9), azar(-3, 8), azar(-9, 9)) }); return true; }
  cielo(dt) {
    const c = this.c, hostil = this.jinetes.some(j => !j.bando && !j.fuera); for (const e of this.esc ?? []) {
      if (e.carga > 0 && (e.carga -= dt) <= 0) e.g.flecha.visible = true; const j = hostil && this.jinetes.find(j => !j.bando && !j.fuera); if (j) { e.g.rotation.y += dif(atan2(j.d.p.x - e.p.x, j.d.p.z - e.p.z) - e.g.rotation.y) * min(1, 1.6 * dt); if (!(e.carga > 0) && (e.cd -= dt) <= 0 && H(e.p.x - c.j.p.x, e.p.z - c.j.p.z) > 3.4) { e.cd = azar(7, 12); this.dispara(e, false); } }
      if (hostil && !e.cosa) c.cosas.push(e.cosa = { p: e.p, r: 3, txt: 'Disparar el escorpión', usa: () => { if (e.carga > 0) return this.c.ui.avisa('Aún lo están cargando.'); this.dispara(e, true); } }); else if (!hostil && e.cosa) { c.cosas = c.cosas.filter(x => x !== e.cosa); if (c.calle) c.calle.cosas = c.calle.cosas.filter(x => x !== e.cosa); e.cosa = null; }
    }
    for (let i = this.virotes.length - 1; i >= 0; i--) { const q = this.virotes[i]; q.t += dt; W.copy(q.j.d.p); if (!q.da) W.add(q.s); W.sub(q.m.position); const L = W.length(); q.m.quaternion.setFromUnitVectors(ARRIBA, W.divideScalar(L || 1)); q.m.position.addScaledVector(W, 105 * dt); if (L < 6 || q.t > 5) { if (q.da && L < 9) q.j.hiere(); q.m.removeFromParent(); this.virotes.splice(i, 1); } }
    for (const j of [...this.jinetes]) { j.avanza(dt); if (j.fuera != null && j.fuera <= 0) { j.quita(); this.jinetes = this.jinetes.filter(x => x !== j); } }
  }
  // ---------- el final
  acaba(gana) {
    const v = this.viva, c = this.c; if (!v) return; this.viva = null; this.m.asalto = max(this.m.asalto ?? 0, this.e.tiempo + TREGUA); this.esperas = []; for (const j of this.jinetes) j.vete(); if (this.nave) this.nave.vuelve = true; c.hueste && (c.hueste.alerta = false); c.hueste?.levanta(); c.gente.ui.extra?.('');
    for (const s of c.combate.enemigos) if (s.pie && !s.campeon) { s.vida = 0; s.rinde = true; c.combate.derriba(s); } for (const k of c.gente.l) k.alArma = null; for (const x of this.ar?.g.userData.cosas ?? []) x.visible = true; if (v.mio) c.gente.alzados = false;
    if (!c.gente.lio) c.gente.calma(); c.gente.suelta(); for (const k of c.gente.l) if (k.guardia && !k.sol && !k.tendido && !v.mio) { k.haz('celebra'); k.fiesta = 6; k.esp = 7; } if (gana === v.mio && !c.j.muerto) son.logro(); this.adios = 4; c.frentes.saquea(v.u, gana);
  }
  /** Los refuerzos no se evaporan delante de ti: se van cuando no los miras. */
  despide(dt, cam) { if (!this.sobran.length || this.viva && dt < 1e8) return; const k = this.c.combate; if ((this.adios = (this.adios ?? 0) - dt) > 0 || k.activo) return; for (const s of [...this.sobran]) { if (cam && this.adios > -40) { W.copy(s.q).sub(cam.position); const L = W.length(); if (L < 90 && W.divideScalar(L).dot(cam.getWorldDirection(MIRA)) > .35) continue; } this.sobran.splice(this.sobran.indexOf(s), 1); k.aliados = k.aliados.filter(x => x !== s); s.p.quita(); } }
  avanza(dt, cam) {
    const c = this.c, v = this.viva; if (this.jinetes.length || this.virotes.length || v) this.cielo(dt); if (this.nave) this.navega(dt); this.despide(dt, cam);
    if (!v) { if ((this.cd -= dt) <= 0) { this.cd = 1; if (this.libre) this.busca(); } return; } v.t += dt; if (c.paseo) c.paseo.alarma = max(c.paseo.alarma ?? 0, 2); if (c.j.muerto) return this.acaba(!v.mio);
    const di = v.tipo === 'dragon' && !v.mio ? `Dragones: ${this.jinetes.filter(j => !j.fuera).map(j => `${DRAGONES[j.id].nombre} ${j.golpes}/${TOCADO}`).join(', ')}` : v.quedan ? `Enemigos en pie: ${c.combate.vivos}` : v.mio ? 'Los tuyos están llegando' : 'Ya vienen'; if (di !== this.di) c.gente.ui.extra?.(this.di = di);
    for (const w of [...this.esperas]) if (w.v !== this.viva) this.esperas.splice(this.esperas.indexOf(w), 1); else if (w.f()) { this.esperas.splice(this.esperas.indexOf(w), 1); w.r(); }
  }
  quita() { if (this.viva) this.viva.u.aqui = false; this.viva = null; this.esperas = []; for (const j of this.jinetes) j.quita(); this.jinetes = []; this.nave?.quita(); this.nave = null; for (const q of this.virotes) q.m.removeFromParent(); this.virotes = []; }
}
const ARRIBA = V(0, 1, 0), MIRA = V();
