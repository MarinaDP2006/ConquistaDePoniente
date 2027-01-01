// La guerra que sigue sin ti: columnas por los caminos y flotas por las rutas de mar, que se cruzan, se pelean, sitian villas y vuelven a casa.
// Vive dentro de la partida (`estado.mundo`), se guarda con ella y lee la campaña: con quién estás en guerra, quién es tu aliado y de quién es cada villa.
// No es el servidor ni lo suplanta: `sucede()` acepta los sucesos de su programador (LAND_SKIRMISH, NAVAL_ENGAGEMENT, SIEGE…) y los pone en escena igual que los propios.
import { NODOS, LEALES, duenaDe } from './geografia.js';
import { ruta, en } from './rutas.js';
import { mapToWorld } from './mundo-vuelo.js';
import { CASAS } from '../cliente/datos/casas.js';
import { arrasa } from '../cliente/nucleo/campana.js';
/** Quién se la tiene jurada a quién mientras la partida no diga otra cosa (Guerra de los Cinco Reyes). Tratar o aliarse con una casa apaga la suya contigo. */
const RENCOR = [['lannister', 'stark'], ['lannister', 'tully'], ['greyjoy', 'stark'], ['baratheon', 'lannister'], ['baratheon', 'trono'], ['tyrell', 'greyjoy'], ['martell', 'lannister'], ['targaryen', 'trono']];
/** Quién acude por quién aunque tú no hayas firmado nada con ellos: sangre, bodas y pactos. */
const PACTO = [['stark', 'tully'], ['arryn', 'tully'], ['baratheon', 'tyrell'], ['martell', 'targaryen']];
const AMIGA = ['aliada', 'vasalla', 'conquistada'], SALE = { hueste: ['stark', 'lannister', 'tully', 'tyrell', 'baratheon', 'martell', 'arryn', 'stark', 'lannister', 'tully', 'baratheon', 'lannister'], flota: ['greyjoy', 'baratheon', 'targaryen', 'lannister', 'tyrell', 'greyjoy', 'martell', 'arryn', 'stark'] };
export const nodo = id => NODOS.find(n => n.id === id);
/** De quién es hoy un lugar: el mapa de siempre, salvo lo que haya cambiado de manos en la guerra. */
export const dueno = (e, id) => { const d = duenaDe(nodo(id)); return e.mundo?.duenos?.[id] ?? (['conquistada', 'ruina'].includes(e.reino?.[d]?.est) ? e.casa : d); };
/** ¿Puede `a` atacar una base de `d`? Con tu casa de por medio hace falta guerra declarada: con una casa neutral no hay asedios. */
export function enGuerra(e, a, d) { const R = c => c === e.casa ? 'propia' : e.reino?.[c]?.est ?? 'neutral', mia = c => R(c) === 'propia' || AMIGA.includes(R(c)); return mia(a) !== mia(d) && (mia(a) || mia(d)) ? R(mia(a) ? d : a) === 'guerra' : enemigos(e, a, d); }
/** Las casas que intervienen si atacan a `casa`: con los tuyos, tu casa y todas las que te son leales; con las demás, sus pactos. */
export function aliadas(e, casa) {
  const est = c => c === e.casa ? 'propia' : e.reino?.[c]?.est ?? 'neutral', mia = c => est(c) === 'propia' || AMIGA.includes(est(c)), leal = c => c === e.casa || AMIGA.includes(est(c)) && e.reino[c].lealtad >= 25; if (est(casa) === 'ruina') return [];
  return mia(casa) ? [e.casa, ...Object.keys(CASAS).filter(c => c !== e.casa && leal(c)).sort((a, b) => e.reino[b].lealtad - e.reino[a].lealtad)].filter(c => c !== casa) : PACTO.filter(p => p.includes(casa)).map(p => p[0] === casa ? p[1] : p[0]).filter(c => !mia(c) && !['ruina', 'tratos'].includes(est(c)));
}
export function enemigos(e, a, b) {
  if (a === b) return false; const R = c => c === e.casa ? 'propia' : e.reino?.[c]?.est ?? 'neutral', x = R(a), y = R(b), mia = r => r === 'propia' || AMIGA.includes(r); if (x === 'ruina' || y === 'ruina') return false;
  if (mia(x) && mia(y)) return false; if (mia(x) && y === 'guerra' || mia(y) && x === 'guerra') return true; if (x === 'propia' && y === 'tratos' || y === 'propia' && x === 'tratos') return false; return RENCOR.some(([p, q]) => p === a && q === b || p === b && q === a);
}
const PASO = { hueste: [1.4, 75], flota: [4.2, 120], dragon: [34, 260] }, CERCA = 2600, ALCANCE = { hueste: 42, flota: 95 };
/** Un dragón no pregunta por los caminos. */
const recta = (a, b) => { const A = nodo(a), B = nodo(b); if (!A || !B || a === b) return null; const p = mapToWorld(A.x, A.y), q = mapToWorld(B.x, B.y), L = Math.hypot(q.x - p.x, q.z - p.z); return { p: [[p.x, p.z], [q.x, q.z]], d: [0, L], L }; };
export class Frentes {
  constructor(estado) { this.e = estado; const m = estado.mundo ??= {}; for (const [k, v] of Object.entries({ sem: 1 + Math.floor(Math.random() * 2e9), n: 0, t: 0, prox: 25, unidades: [], duenos: {} })) m[k] ??= v; /* un pasajero o un arcón pueden haberlo estrenado antes */ this.m = m; m.unidades = m.unidades.filter(u => !u.ref); /* una batalla a medias no se reanuda sin su dueño */ for (const u of m.unidades) delete u.aqui; this.oyentes = new Set(); this.paso = 0; if (!m.unidades.length) for (const tipo of ['hueste', 'flota']) for (const casa of SALE[tipo]) this.sale(tipo, casa, true); }
  azar() { return (this.m.sem = this.m.sem * 48271 % 2147483647) / 2147483647; }
  de(l) { return l[Math.floor(this.azar() * l.length)]; }
  ruta(u) { return u.tipo === 'dragon' ? recta(u.de, u.a) : ruta(u.de, u.a, u.tipo === 'flota'); }
  pos(u) { const r = this.ruta(u); if (!r) return null; const p = en(r, u.vuelta ? r.L - u.u : u.u); if (u.vuelta) p.r += Math.PI; return p; }
  alOir(f) { this.oyentes.add(f); return () => this.oyentes.delete(f); }
  cuenta(t, d) { for (const f of this.oyentes) f(t, d); }
  viva(casa) { return casa === this.e.casa || this.e.reino?.[casa]?.est !== 'ruina'; }
  /** Sale una columna o una escuadra: si hay a quién atacar, hacia allí; si no, de ronda por lo suyo. */
  sale(tipo, casa, enRuta) {
    if (!this.viva(casa)) return null; const suyos = NODOS.filter(n => n.zona && dueno(this.e, n.id) === casa).map(n => n.id), naval = tipo === 'flota', ajenos = NODOS.filter(n => n.zona && enGuerra(this.e, casa, dueno(this.e, n.id))).map(n => n.id), otros = NODOS.filter(n => n.zona && dueno(this.e, n.id) !== casa).map(n => n.id); if (!suyos.length) return null;
    for (let i = 0; i < 12; i++) { const de = this.de(suyos), ata = ajenos.length && this.azar() < .6, l = ata ? ajenos : suyos.length > 1 && this.azar() < .7 ? suyos.filter(x => x !== de) : naval ? otros : suyos.filter(x => x !== de); if (!l.length) continue; const a = this.de(l), r = ruta(de, a, naval); if (!r || r.L > (naval ? 9e4 : 7e4) || r.L < 1500) continue; const u = { id: 'u' + this.m.n++, tipo, casa, de, a, u: enRuta ? r.L * (.12 + this.azar() * .7) : 0, fuerza: Math.round(60 + this.azar() * 60), est: 'marcha', t: 0, ata: !!ata }; this.m.unidades.push(u); return u; } return null;
  }
  /** Dos bandos enemigos que se van a encontrar cerca de `p`, sobre una ruta que exista entre sus tierras. */
  provoca(p, radio = 9000, naval = this.azar() < .4) {
    const l = [], zonas = NODOS.filter(n => n.zona).map(n => ({ id: n.id, d: dueno(this.e, n.id), ...mapToWorld(n.x, n.y) })); for (const A of zonas) for (const B of zonas) { if (A === B || A.d === 'trono' || B.d === 'trono' || !this.viva(A.d) || !this.viva(B.d) || !enemigos(this.e, A.d, B.d)) continue; const dx = B.x - A.x, dz = B.z - A.z, k = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.z - A.z) * dz) / (dx * dx + dz * dz))), lejos = Math.hypot(p.x - A.x - dx * k, p.z - A.z - dz * k); if (lejos < radio + 6000) l.push([lejos * (.6 + this.azar()), A, B]); }
    let hay = 10; for (const [, A, B] of l.sort((a, b) => a[0] - b[0])) { if (hay <= 0) break; const de = A.id, a = B.id, x = A.d, y = B.d, r = ruta(de, a, naval); if (!r) continue; hay--; let m = -1, d = radio; for (let u = 1200; u < r.L - 1200; u += 300) { const q = en(r, u), k = Math.hypot(q.x - p.x, q.z - p.z); if (k < d && k > 500) { d = k; m = u; } } if (m < 0) continue;
      const f = () => Math.round(70 + this.azar() * 50), U = { id: 'u' + this.m.n++, tipo: naval ? 'flota' : 'hueste', casa: x, de, a, u: m - 260, fuerza: f(), est: 'marcha', t: 0, ata: true }, V = { id: 'u' + this.m.n++, tipo: U.tipo, casa: y, de, a, u: r.L - m - 260, vuelta: true, fuerza: f(), est: 'marcha', t: 0 }; this.m.unidades.push(U, V); return [U, V]; } return null;
  }
  /** Un suceso ajeno (el programador del servidor) puesto en escena con las mismas reglas. */
  sucede(ev) { const naval = ev.domain === 'naval', id = ev.locationId ?? ev.portIds?.[0], n = nodo(id); if (!n || ev.domain === 'dragon') return null; const d = dueno(this.e, id), riv = Object.keys(CASAS).filter(c => this.viva(c) && enemigos(this.e, c, d)); const casa = /PATROL|CARAVAN|CONVOY/.test(ev.type) ? d : this.de(riv.length ? riv : [d]); if (casa === 'trono') return null; const u = this.sale(naval ? 'flota' : 'hueste', casa); if (!u) return null; const r = ruta(u.de, id, naval); if (r) { u.a = id; u.u = Math.max(0, r.L - 1200); u.ata = casa !== d; } u.suceso = ev.id; return u; }
  /** `ojo`: dónde está quien mira. Cerca de él el tiempo va a paso humano; lejos, las jornadas se acortan. */
  tic(dt, ojo) {
    this.paso += dt; if (this.paso < .2 && !ojo) return; const d = ojo ? dt : this.paso; this.paso = 0; const m = this.m; m.t += d; const U = m.unidades;
    for (const u of U) {
      if (u.ref) { /* la batalla de quien juega la lleva refriega.js: aquí solo pasa el tiempo */ u.t += d; u.lejos = ojo ? Math.hypot(u.x - ojo.x, u.z - ojo.z) : 1e9; if (u.fin != null) { u.fin -= d; if (u.est === 'retirada') { const a = u.r + (u.lado ? 0 : Math.PI) + Math.PI / 2; u.x += Math.sin(a) * u.vel * d; u.z += Math.cos(a) * u.vel * d; } if (u.fin <= 0) u.fuera = true; } continue; }
      const r = this.ruta(u); if (!r) { u.fuera = true; continue; } const p = this.pos(u); u.x = p.x + (u.dx ?? 0); u.z = p.z + (u.dz ?? 0); u.r = p.r; u.lejos = ojo ? Math.hypot(u.x - ojo.x, u.z - ojo.z) : 1e9; const [cerca, lejos] = PASO[u.tipo], v = (u.lejos < CERCA ? cerca : lejos) * (u.mando && !(u.lejos < CERCA) ? 2.5 : 1); u.t += d;
      if (u.est === 'marcha') { u.vel = v; u.u += v * d; if (u.u >= r.L - (u.ata || u.socorro ? 260 : 30)) this.llega(u); }
      else if (u.est === 'carga') { u.vel = u.tipo === 'hueste' ? 4.2 : 5.5; const o = U.find(x => x.id === u.con); if (!o || o.fuera) this.sigue(u); else { const k = Math.hypot(o.x - u.x, o.z - u.z); if (k > (u.tipo === 'hueste' ? 9 : 60)) { u.dx = (u.dx ?? 0) + (o.x - u.x) / k * u.vel * d; u.dz = (u.dz ?? 0) + (o.z - u.z) / k * u.vel * d; u.r = Math.atan2(o.x - u.x, o.z - u.z); } else this.choca(u, o); } }
      else if (u.est === 'batalla' || u.est === 'asedio') { u.vel = 0; if (u.t > u.T && !u.aqui) u.est === 'batalla' ? this.resuelve(u) : this.asalta(u); }
      else if (u.est === 'retirada') { u.vel = u.lejos < CERCA ? (u.tipo === 'hueste' ? 3.9 : 5) : lejos; if (!u.vuelta) { u.vuelta = true; u.u = r.L - u.u; } u.u += u.vel * d; if (u.t > 25 && u.lejos < CERCA) u.vel = Math.min(u.vel, cerca); if (u.u >= r.L - 20) u.fuera = true; }
      else if (u.est === 'descansa') { u.vel = 0; if (u.t > 45) this.sigue(u, true); }
      if (u.est === 'marcha' && u.dx) { const q = Math.exp(-.05 * d); u.dx *= q; u.dz *= q; }
    }
    // encuentros
    for (let i = 0; i < U.length; i++) { const a = U[i]; if (a.ref || a.est !== 'marcha' || a.fuera || a.tipo === 'dragon' || a.cerca) continue; for (let j = i + 1; j < U.length; j++) { const b = U[j]; if (b.est !== 'marcha' || b.tipo !== a.tipo || b.fuera || b.cerca || !enemigos(this.e, a.casa, b.casa)) continue; const k = Math.hypot(a.x - b.x, a.z - b.z); if (k < (Math.min(a.lejos, b.lejos) < CERCA ? 540 : 3200)) { a.est = b.est = 'carga'; a.con = b.id; b.con = a.id; a.t = b.t = 0; this.cuenta('carga', { a, b }); break; } } }
    if (U.some(u => u.fuera)) m.unidades = U.filter(u => !u.fuera); if ((m.prox -= d) <= 0) { m.prox = 25 + this.azar() * 30; for (const tipo of ['hueste', 'flota']) if (m.unidades.filter(u => u.tipo === tipo).length < SALE[tipo].length) { const l = SALE[tipo].filter(c => this.viva(c)); if (l.length) this.sale(tipo, this.de(l)); } }
  }
  choca(a, b) { const T = Math.min(a.lejos, b.lejos) < CERCA ? 75 + this.azar() * 45 : 40; const r = Math.atan2(b.x - a.x, b.z - a.z), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; for (const [u, o, k] of [[a, b, 0], [b, a, 1]]) { u.est = 'batalla'; u.con = o.id; u.t = 0; u.T = T; u.lado = k; u.frente = { x, z, r }; } this.cuenta('batalla', { a, b, x, z }); }
  resuelve(u) {
    const o = this.m.unidades.find(x => x.id === u.con); u.frente = null; if (!o || o.est !== 'batalla') return this.sigue(u); const p = u.fuerza ** 1.3 / (u.fuerza ** 1.3 + o.fuerza ** 1.3), gana = this.azar() < p ? u : o, cae = gana === u ? o : u; gana.fuerza = Math.round(gana.fuerza * (.72 + this.azar() * .18)); cae.fuerza = Math.round(cae.fuerza * (.35 + this.azar() * .2)); cae.frente = gana.frente = null; cae.est = 'retirada'; cae.t = 0; gana.gana = 9; this.sigue(gana);
    this.pesa(gana, cae); this.cuenta('fin', { gana, cae, x: gana.x, z: gana.z });
  }
  /** Lo que una victoria o una derrota le hace a tu casa. */
  pesa(gana, cae) { const r = this.e.recursos, su = (k, v) => { r[k] = Math.max(0, r[k] + v); }; if (gana.casa === this.e.casa) { su('influencia', 3); this.e.fama.miedo = Math.min(100, this.e.fama.miedo + 1); } if (cae.casa === this.e.casa) su('tropas', -3); const x = this.e.reino?.[cae.casa]; if (x && AMIGA.includes(x.est)) x.lealtad = Math.max(0, x.lealtad - 2); }
  sigue(u, gira) { u.est = 'marcha'; u.t = 0; u.con = null; if (gira) { const r = this.ruta(u); u.vuelta = !u.vuelta; u.u = r.L - u.u; u.ata = false; if (u.vuelta === false && this.azar() < .4) u.fuera = true; } }
  llega(u) { const id = u.vuelta ? u.de : u.a, d = dueno(this.e, id); if (u.socorro) { const s = this.m.unidades.find(x => x.id === u.socorro); u.socorro = null; u.cerca = false; if (s?.est === 'asedio' && !s.aqui) { if (s.tipo === u.tipo) return this.choca(u, s); s.fuerza = Math.round(s.fuerza * (u.tipo === 'dragon' ? .3 : .6)); } } if (enGuerra(this.e, u.casa, d)) { u.est = 'asedio'; u.t = 0; u.T = u.lejos < CERCA ? 90 : aliadas(this.e, d).includes(this.e.casa) || d === this.e.casa ? 120 /* da tiempo a ir */ : 60; u.sitio = id; this.cuenta('asedio', { u, id, d }); this.socorre(u, id, d); } else if (u.vuelta) u.fuera = true; else { u.est = 'descansa'; u.t = 0; } }
  /** Atacan a una casa y la aliada que tiene más cerca sale en su ayuda. Una vez por asedio: nadie tiene soldados infinitos. */
  socorre(u, id, d) {
    if (u.socorrido || this.m.unidades.length > 23) return null; u.socorrido = true; const l = []; for (const c of aliadas(this.e, d)) if (this.viva(c) && c !== u.casa) for (const tipo of [...(u.tipo === 'flota' ? ['flota', 'hueste'] : ['hueste', 'flota']), ...(c === 'targaryen' ? ['dragon'] : []) /* desde una isla, a tierra adentro solo se llega volando */]) { const s = this.salida(c, id, tipo); if (s) { l.push({ c, tipo, ...s }); break; } } const m = l.sort((a, b) => a.L - b.L)[0]; if (!m) return null;
    const k = 18 + this.azar() * 10, v = PASO[m.tipo][u.lejos < CERCA ? 0 : 1], n = { id: 'u' + this.m.n++, tipo: m.tipo, casa: m.c, de: m.de, a: id, u: Math.max(0, m.L - 260 - v * k), fuerza: Math.round(70 + this.azar() * 50), est: 'marcha', t: 0, ata: false, cerca: true, socorro: u.id, ...(m.tipo === 'dragon' && { ids: [this.e.persona === 'daemon' ? 'syrax' : 'caraxes'] }) }; this.m.unidades.push(n); this.cuenta('acude', { u: n, id, d, contra: u.casa }); return n;
  }
  /** Las sedes no caen en una escaramuza: para eso está la campaña. Las villas, sí. */
  asalta(u) { if (u.mando && nodo(u.sitio).base) return this.saquea(u); const id = u.sitio, n = nodo(id), d = dueno(this.e, id), cae = !n.base && this.azar() < .25 + u.fuerza / 300; if (cae) { this.m.duenos[id] = u.casa; if (duenaDe(n) === u.casa) delete this.m.duenos[id]; const r = this.e.recursos; if (u.casa === this.e.casa) { r.influencia += 6; r.oro += 15; } if (d === this.e.casa) { r.influencia = Math.max(0, r.influencia - 5); r.oro = Math.max(0, r.oro - 10); } } u.fuerza = Math.round(u.fuerza * .7); this.cuenta(cae ? 'toma' : 'levanta', { u, id, d }); this.sigue(u, true); }
  // ---------- lo que mandas tú, y lo que te mandan a ti
  /** Desde dónde sale un ataque a `id`: lo más cercano de esa casa por donde haya camino. */
  salida(casa, id, tipo) { let m = null, d = 1e9; for (const n of NODOS) { if (!n.zona || n.id === id || dueno(this.e, n.id) !== casa) continue; const r = tipo === 'dragon' ? recta(n.id, id) : ruta(n.id, id, tipo === 'flota'); if (r && r.L < d) { d = r.L; m = n.id; } } return m && { de: m, L: d }; }
  /** Una orden de ataque. `ids`: los dragones que van. `ya`: a la vista de la plaza en vez de a jornadas de distancia. */
  manda(casa, id, tipo, { ids = [], ya = false } = {}) { const s = this.salida(casa, id, tipo); if (!s) return null; const v = PASO[tipo][1], u = { id: 'u' + this.m.n++, tipo, casa, de: s.de, a: id, u: ya ? Math.max(0, s.L - 260 - v * 9) : 0, fuerza: tipo === 'dragon' ? 90 + 50 * ids.length : 110, est: 'marcha', t: 0, ata: true, mando: true, ...(ya && { cerca: true }) /* ya está a la puerta: nadie lo entretiene por el camino */, ...(ids.length && { ids }) }; this.m.unidades.push(u); this.cuenta('sale', { u, id, min: Math.max(1, Math.round((s.L - u.u) / v / 2.5 / 60)) }); return u; }
  /** Una sede no cambia de manos por un asalto, pero se le puede hacer daño. */
  saquea(u, gana = this.azar() < .3 + u.fuerza / 320) { const id = u.sitio, d = dueno(this.e, id), mia = u.casa === this.e.casa, r = this.e.recursos, su = (k, v) => { r[k] = Math.max(0, r[k] + v); }, arde = gana && mia && u.tipo === 'dragon' && nodo(id).base && this.e.reino[d]?.est === 'guerra'; if (gana) { if (mia) { su('oro', 45); su('influencia', 8); this.e.fama.miedo = Math.min(100, this.e.fama.miedo + 2); } else if (d === this.e.casa) { su('oro', -30); su('comida', -25); } } else if (mia) su('tropas', -10); else if (d === this.e.casa) su('influencia', 6); u.fuerza = Math.round(u.fuerza * (gana ? .8 : .45)); u.aqui = false; if (arde) arrasa(this.e, d); this.cuenta(arde ? 'arrasa' : gana ? 'saqueo' : 'rechazo', { u, id, d }); u.est = 'retirada'; u.t = 0; }
  /** Batallas y asedios en curso, con su sitio, para el mapa y para quien vuele. */
  focos() { const l = []; for (const u of this.m.unidades) if (u.est === 'batalla' && u.lado === 0) l.push({ id: u.id, tipo: u.tipo, x: u.frente.x, z: u.frente.z, a: u.casa, b: this.m.unidades.find(o => o.id === u.con)?.casa }); else if (u.est === 'asedio') { const n = nodo(u.sitio), p = mapToWorld(n.x, n.y); l.push({ id: u.id, tipo: 'asedio', x: p.x, z: p.z, a: u.casa, b: dueno(this.e, u.sitio), lugar: u.sitio }); } return l; }
}
/** Un parte de guerra en una frase. */
export function parte(t, d, e) {
  const yo = c => c === e.casa, mia = c => yo(c) || AMIGA.includes(e.reino?.[c]?.est), N = c => c === 'trono' ? 'el Trono' : CASAS[c].nombre;
  if (t === 'batalla') return { txt: `${d.a.tipo === 'flota' ? 'Combate naval' : 'Batalla'}: ${N(d.a.casa)} contra ${N(d.b.casa)}.`, mio: yo(d.a.casa) || yo(d.b.casa) };
  if (t === 'fin') return { txt: `${N(d.gana.casa)} vence. ${N(d.cae.casa)} se retira.`, mio: yo(d.gana.casa) || yo(d.cae.casa) };
  if (t === 'acude') return { txt: `${N(d.u.casa)} acude en ayuda de ${nodo(d.id).nombre}.`, mio: mia(d.u.casa) || mia(d.d) || yo(d.contra) };
  if (t === 'arrasa') return { txt: `${nodo(d.id).nombre} arde. La casa ${N(d.d)} ya no existe y sus tierras son de la casa ${N(d.u.casa)}.`, mio: true };
  if (t === 'sale') return { txt: d.u.tipo === 'dragon' ? `Alas en el cielo: la casa ${N(d.u.casa)} vuela hacia ${nodo(d.id).nombre}.` : d.u.tipo === 'flota' ? `La flota de la casa ${N(d.u.casa)} zarpa hacia ${nodo(d.id).nombre}.` : `El ejército de la casa ${N(d.u.casa)} marcha hacia ${nodo(d.id).nombre}.`, mio: yo(d.u.casa) || yo(dueno(e, d.id)) };
  if (t === 'saqueo') return { txt: `${N(d.u.casa)} golpea ${nodo(d.id).nombre} y se lleva lo que puede.`, mio: yo(d.u.casa) || yo(d.d) };
  if (t === 'rechazo') return { txt: `${nodo(d.id).nombre} aguanta. ${N(d.u.casa)} se retira.`, mio: yo(d.u.casa) || yo(d.d) };
  if (t === 'asedio') return { txt: !yo(d.d) && mia(d.d) ? `${N(d.u.casa)} pone sitio a ${nodo(d.id).nombre}. Son de los tuyos: piden ayuda.` : `${N(d.u.casa)} pone sitio a ${nodo(d.id).nombre}.`, mio: yo(d.u.casa) || mia(d.d) };
  if (t === 'toma') return { txt: `${nodo(d.id).nombre} cae en manos de ${N(d.u.casa)}.`, mio: yo(d.u.casa) || yo(d.d) };
  if (t === 'levanta') return { txt: `${N(d.u.casa)} levanta el sitio de ${nodo(d.id).nombre}.`, mio: yo(d.u.casa) || yo(d.d) }; return null;
}
