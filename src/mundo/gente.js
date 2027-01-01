// La gente de cada lugar. Los guardias patrullan, avisan y pelean por quien les paga; el pueblo trabaja, huye y orienta; las bandas buscan a quién robar.
import * as THREE from 'three';
import { recluta } from '../personajes/tropas.js';
import { banda, OFICIOS, TIERRA, ANIMO, GUARDIA, DICE } from '../cliente/datos/pueblo.js';
import { reparte, tic, andando, refugio } from './rutina.js';
import { Asombro } from './asombro.js';
import { Peso } from './peso.js';
import { angosto, despejados, escondite } from './sitio.js';
import * as K from '../cliente/nucleo/campana.js';
import { son } from '../cliente/nucleo/audio.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
const V = new THREE.Vector3(), plano = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), dif = a => Math.atan2(Math.sin(a), Math.cos(a)), de = l => l[Math.random() * l.length | 0], azar = (a, b) => a + Math.random() * (b - a);
const RUMBO = ['al norte', 'al nordeste', 'al este', 'al sudeste', 'al sur', 'al sudoeste', 'al oeste', 'al noroeste'], SIGLO = 900;
/** Por dónde se va de un punto a otro, dicho como lo diría un vecino. */
export const donde = (a, b) => { const d = plano(a, b); return d < 7 ? 'aquí mismo' : `${RUMBO[Math.round(((Math.atan2(b.x - a.x, -(b.z - a.z)) / (2 * Math.PI) + 1) % 1) * 8) % 8]}, a ${d < 20 ? 'unos veinte' : Math.round(d / 10) * 10} pasos`; };

export class Gente {
  constructor(campo) { this.c = campo; this.e = campo.e; this.l = campo.vecinos; this.banda = []; this.t = 0; this.paz = 0; this.aviso = 0; this.pan = new Set(); this.asombro = new Asombro(this); this.peso = new Peso(campo); const c = campo.z.d.casa, r = this.e.reino[c]; this.casa = c; this.rel = c === this.e.casa ? 'propia' : r?.est ?? 'neutral'; this.mandas = this.rel === 'propia' || this.rel === 'conquistada' || this.rel === 'ruina'; this.idG = c === 'trono' ? 'capadorada' : 'guardia-' + (this.mandas ? this.e.casa : c); }
  get ui() { return this.c.encargo.ui; }
  async carga() {
    const c = this.c, perfil = ajustes.calidad === 'auto' ? (ajustes.perfilAuto ?? 'media') : ajustes.calidad, n = { baja: [3, 4], media: [4, 7], alta: [6, 9], ultra: [8, 12] }[perfil] ?? [4, 7], R = c.rejilla, z = 'pueblo' + this.e.zona, P = this.P = despejados(c.z, R.puntos(30, z, { min: 6, max: 58, sep: 7 })); if (P.length < 4) return; const cerca = [...P].sort((a, b) => plano(a, c.j.p) - plano(b, c.j.p));
    const cogidos = new Set(), libre = (l, i) => { for (let k = 0; k < l.length; k++) { const p = l[(i + k) % l.length]; if (!cogidos.has(p)) { cogidos.add(p); return p; } } return l[i % l.length]; }; /* cada cual en su sitio: en un lugar estrecho hay pocos y se repetían */
    const pon = async (id, p, o) => { const k = await recluta(id); if (!c.escena) { k.quita(); return null; } k.raiz.position.copy(p); k.ry = k.raiz.rotation.y = azar(-3, 3); Object.assign(k, { local: true, casa_: p.clone(), esp: azar(0, 9), cam: null, i: 0, act: 0, t: Math.random() * 20, nivel: 0 }, o); c.escena.add(k.raiz); this.l.push(k); return k; };
    if (this.rel !== 'ruina' || this.mandas) for (let i = 0; i < n[0]; i++) await pon(this.idG, i < 2 ? libre(cerca, i) : libre(P, i * 3), { guardia: true, armada: true, puesto: i < 2, nombre: this.casa === 'trono' ? 'Capa dorada' : 'Guardia', nivel: i });
    const nv = this.rel === 'ruina' ? 2 : n[1]; for (let i = 0; i < nv; i++) { const s = i % 2 ? 'm' : 'f', of = OFICIOS[s][this.casa]; await pon((s === 'f' ? 'vecina-' : 'vecino-') + this.casa, libre(cerca, i * 2 + 2), { pueblo: true, nombre: of[(i >> 1) % of.length], nivel: i }); }
    reparte(this); await this.acampa();
  }
  /** Una banda monta el campamento lejos de la entrada, si no la echaste hace poco. */
  async acampa() {
    const c = this.c, b = banda(this.e.zona, this.casa), ya = this.e.limpias?.[this.e.zona]; if (!b || !this.e.hechos['fin-p1'] || c.hostil || this.tregua || ya != null && this.e.tiempo - ya < SIGLO) return; const R = c.rejilla, lejos = (q, m) => !(c.z.puertas ?? []).some(d => Math.hypot(d.p.x - q.x, d.p.z - q.z) < m) /* con enemigos encima no se abre: un campamento junto a una torre la dejaba cerrada para siempre */, sitios = R.puntos(90, 'banda' + this.e.zona, { min: 60, max: 110, sep: 8 }), l = ([[38, 20], [28, 14]] /* Aguasdulces es una isla: allí no hay sitio más lejos */.map(([a, m]) => sitios.filter(q => plano(q, c.j.p) >= a && lejos(q, m))).find(l => l.length) ?? []).slice(0, 5).sort((x, y) => plano(y, c.j.p) - plano(x, c.j.p)), p = l[0]; if (!p) return; this.nombreB = b[1];
    for (const [i, q] of R.alrededor(p, 1.2, 4.5, ajustes.calidad === 'baja' ? 3 : 4).entries()) { const k = await recluta(b[0]); if (!c.escena) { k.quita(); return; } k.raiz.position.copy(q); k.ry = k.raiz.rotation.y = Math.atan2(p.x - q.x, p.z - q.z); Object.assign(k, { local: true, malo: true, armada: true, enGuardia: false, t: i * 5 }); c.escena.add(k.raiz); this.banda.push(k); this.l.push(k); }
  }
  /** ¿La misión se juega aquí y ahora? Entonces hay tregua: ni desafíos ni asaltos por sorpresa. */
  get tregua() { const f = this.c.encargo.f; return !!f && f.l === this.e.zona; }
  /** Encaja la vida del lugar con la fase de la misión. */
  encaja(f) { const aqui = f && (f.l ?? this.e.zona) === this.e.zona, bando = aqui && [f.tropa, f.guardia, f.campeon].flat().includes(this.idG); this.sinG = aqui && (bando || ['sigilo', 'duelo'].includes(f.t) || !this.mandas && (f.asalto || ['quemar', 'puerta', 'escorpion'].includes(f.t))); this.sinP = aqui && f.t === 'sigilo'; const h = this.c.hostil || this.tregua; for (const k of this.banda) if (!k.sol) k.fuera = h; }
  oculto(k) { return k.fuera || k.adentro || k.guardia && this.sinG || k.pueblo && this.sinP; }
  // ---------- tomar las armas
  async arma(k, bando, o = {}) { if (k.sol || !k.h) return k.sol; const s = await this.c.combate.recluta(k.id, bando, k.raiz.position.clone(), { persona: k, r: k.raiz.rotation.y, ...o }); if (!s) return null; k.haz?.(null); k.sol = s; s.persona = true; s.local = true; s.sigue = !!o.sigue; k.cam = null; k.agacha = 0; return s; }
  /** Vuelve a su puesto. */
  licencia(k) { const s = k.sol, m = this.c.combate; if (!s) return; for (const n of ['enemigos', 'aliados', 'escolta']) m[n] = m[n].filter(x => x !== s); k.sol = null; k.enGuardia = false; k.bloquea = false; k.gp = null; k.vel = 0; if (s.pie || k.guardia) k.tendido = false; k.esp = azar(1, 4); k.cam = null; k.ry = k.raiz.rotation.y; }
  suelta(solo) { for (const k of this.l) if (k.sol && !k.malo && !(solo && k.sol.sigue)) this.licencia(k); }
  /** Arrollar a un vecino con el caballo se paga: a nadie le gusta ese señor. */
  atropello(k) { if (k.pueblo) { for (const t of K.aplica(this.e, { confianza: -1 })) this.ui.avisa(t + '.'); } else if (this.rel === 'guerra') this.alarma(); }
  alarma() { if (this.alzados || this.rel === 'propia') return; this.alzados = true; son.cuerno(); this.ui.dice('Guardia', DICE.alarma, 4); for (const k of this.l) if (k.guardia && !this.oculto(k) && plano(k.raiz.position, this.c.j.p) < 55) { if (k.sol) this.licencia(k); this.arma(k, 0); } for (const t of K.aplica(this.e, { confianza: -3, miedo: 2 })) this.ui.avisa(t + '.'); }
  /** Cae la casa que pagaba a esta guardia: sueltan el hierro y desde ahora mandas tú. */
  rinde() { this.rel = 'ruina'; this.mandas = true; this.alzados = false; for (const k of this.l) if (k.guardia && !k.tendido) { if (k.sol) this.licencia(k); k.rinde = k.sinPelea = k.puesto = true; } }
  ataca(presa) { this.batalla = true; son.cuerno(); for (const k of this.banda) if (!k.fuera) this.arma(k, 0).then(s => { if (s && presa) s.presa = presa; }); }
  /** Un golpe tuyo que no ha dado a ningún enemigo. */
  golpe(p, r, al, an) {
    if (this.c.combate.activo) return; // en plena refriega nadie se ofende por un codazo
    for (const k of this.l) { const q = k.raiz.position; if (k.sol || this.oculto(k) || q.distanceTo(p) > al || Math.abs(dif(Math.atan2(q.x - p.x, q.z - p.z) - r)) > an) continue; { const x = k.raiz.position; this.peso.empuja(k, x.x - p.x, x.z - p.z, 1.9); } k.encaja(1, p); son.golpe({ arma: this.c.combate.tipo }); if (k.malo) return this.ataca(); if (k.pueblo) { this.huye(k, p); this.ui.dice(k.nombre, de(DICE.golpe), 3); for (const t of K.aplica(this.e, { confianza: -2 })) this.ui.avisa(t + '.'); if (this.rel !== 'propia' && !this.mandas) this.alarma(); } else if (this.mandas) this.ui.dice(k.nombre, DICE.mios, 3); else this.alarma(); return; }
  }
  quema(b, dir) { for (const k of this.l) { if (k.sol || this.oculto(k)) continue; V.copy(k.raiz.position).setY(k.raiz.position.y + 1).sub(b); const L = V.length(); if (L > 50 || V.divideScalar(L).dot(dir) < .9) continue; if (k.malo) { this.ataca(); return; } if (this.c.combate.activo && k.guardia) continue; if (k.pueblo) { if (!k.huye) { this.huye(k, b); if (!this.queja) { this.queja = 30; for (const t of K.aplica(this.e, { confianza: -2, miedo: 2 })) this.ui.avisa(t + '.'); } } } else if (!this.mandas) this.alarma(); } }
  // ---------- moverse
  ruta(k, p) { const q = k.raiz.position; k.cam = this.c.rejilla.camino(q.x, q.z, p.x, p.z); k.i = 0; k.quieto_ = 0; if (!k.cam.length) k.cam = null; }
  huye(k, de_) { k.haz('susto'); k.peligro = de_; k.susto = .55; const pt = refugio(this, k, de_); if (pt) { this.ruta(k, pt.p); if (k.cam) k.puerta = pt; } if (!k.puerta) this.seEsconde(k, de_); k.huye = true; k.vueltas = 0; k.agacha = 0; k.ponHumor('miedo', 1); }
  /** Sin puerta a mano: un rincón abierto que no haya cogido otro. */
  seEsconde(k, de_) { k.rincon = escondite(this, k.raiz.position, de_, k) ?? k.casa_; this.ruta(k, k.rincon); }
  anda(k, dt, v) { const q = k.raiz.position, z = this.c.z; let t = k.cam?.[k.i]; while (t && plano(t, q) < .55) t = k.cam[++k.i]; if (!t) { k.cam = null; k.vel = 0; return false; } const dx = t.x - q.x, dz = t.z - q.z, d = Math.hypot(dx, dz) || 1, j = this.c.j.p; if (!k.huye && plano(q, j) < 1.1 && (j.x - q.x) * dx + (j.z - q.z) * dz > 0) { k.vel = 0; return true; } q.x += dx / d * v * dt; q.z += dz / d * v * dt;
    // se rodean unos a otros por la derecha y no rozan pared ni enseres; si algo los tiene parados un rato, desisten
    for (const o of this.l) { const p = o.raiz?.position; if (o === k || !p || o.tendido || Math.abs(p.y - q.y) > 1.2) continue; const ex = q.x - p.x, ez = q.z - p.z, e = Math.hypot(ex, ez); if (e < .62) { const f = (.62 - e) * Math.min(1, 9 * dt), m = e || 1; q.x += ex / m * f + dz / d * f * .7; q.z += ez / m * f - dx / d * f * .7; if (e < .02) q.x += .05; } }
    z.empuja(q, .28); /* cuenta lo avanzado de verdad: quien empuja una pared tiembla, pero no llega */ if (!k.ancla || plano(k.ancla, q) > .35) { k.ancla = { x: q.x, z: q.z }; k.quieto_ = 0; } else k.quieto_ = (k.quieto_ ?? 0) + dt; if (k.quieto_ > 1.8) { k.quieto_ = 0; k.cam = null; k.vel = 0; return false; } q.y += (z.suelo(q.x, q.z, q.y) - q.y) * Math.min(1, 12 * dt); k.vel = v; k.raiz.rotation.y += dif(Math.atan2(dx, dz) - k.raiz.rotation.y) * Math.min(1, 7 * dt); k.ry = k.raiz.rotation.y; return true; }
  avanza(dt, cam) {
    if (!this.P) return; const c = this.c, j = c.j, m = c.combate, act = m.activo; this.t += dt; this.queja = Math.max(0, (this.queja ?? 0) - dt); this.cuadro = (this.cuadro ?? 0) + 1; this.asombro.mira(dt); this.peso.avanza(dt);
    // empieza o acaba una pelea
    if (act) { this.paz = 0; if (c.habla) this.ui.corta(); /* nadie sigue de charla mientras lo apuñalan */ if (!this.lio) { this.lio = true; const e = m.enemigos.find(s => s.pie); if (e) { for (const k of this.l) if (k.pueblo && !this.oculto(k) && plano(k.raiz.position, e.q) < 60) this.huye(k, e.q); this.defiende(e); } } }
    else if (this.lio && !c.guerra?.viva && (this.paz += dt) > 2.5) this.calma();
    // la banda
    const vivos = this.banda.filter(k => !k.fuera && k.h); if (vivos.length && !this.batalla && !act && !c.habla) { const p = vivos[0].raiz.position; if (!j.monta && vivos.some(k => plano(k.raiz.position, j.p) < 13)) { this.ui.dice('', DICE.banda(this.nombreB), 4); this.ataca(); } else if (this.t > 150 && !this.tregua && !this.asalto && !j.monta) { const v = this.l.filter(k => k.pueblo && !k.sol && !this.oculto(k)).sort((a, b) => plano(a.raiz.position, p) - plano(b.raiz.position, p))[0]; this.asalto = true; if (v) { this.ui.dice('', DICE.asalto(this.nombreB), 5); this.ataca(this.presa(v)); } } }
    // guardias en tierra enemiga: primero la voz, luego el acero
    this.aviso = Math.max(0, this.aviso - dt); if (this.rel === 'guerra' && !this.tregua && !this.c.guerra?.viva && !act && !j.monta && !this.alzados && !c.habla) { const g = this.l.find(k => k.guardia && !k.sol && !this.oculto(k) && plano(k.raiz.position, j.p) < 11); if (g && !this.dado) { this.dado = this.t; g.ponHumor('ira', 1); const t = de(DICE.alto); this.ui.dice(g.nombre, t, 5); } else if (g && this.t - this.dado > 7) { this.ui.dice(g.nombre, DICE.ultimo, 4); this.alarma(); } else if (!g && this.dado && this.t - this.dado > 25) this.dado = 0; }
    for (const k of this.l) {
      if (!k.h) continue; const q = k.raiz.position, d = plano(q, j.p), ve = !this.oculto(k); k.raiz.visible = ve && d < (k.malo ? 110 : 75); { const so = d < 22; if (k.so !== so) { k.so = so; k.raiz.traverse(o => { if (o.isMesh) o.castShadow = so; }); } } if (!ve || k.sol) continue;
      if ((k.ip || k.rueda_ || k.sacude > 0) && this.peso.lleva(k, dt)) { if (d < 60) k.anima(dt); continue; }
      if (k.tendido) { k.vel = 0; if (k.malo && (k.cae = (k.cae ?? 7) - dt) < 0) { k.quita(); continue; } if (d < 45) k.anima(dt); continue; }
      const hablo = c.habla === k; k.mira = null;
      if (hablo) { k.vel = 0; k.haz(null); k.mira = cam.position.clone(); k.raiz.rotation.y += dif(Math.atan2(j.p.x - q.x, j.p.z - q.z) - k.raiz.rotation.y) * Math.min(1, 6 * dt); }
      else if (k.alArma) c.guerra.corre(k, dt);
      else if (k.huye) { if (k.susto > 0) { k.susto -= dt; k.vel = 0; if (k.susto <= 0) k.haz(null); } else if (!this.anda(k, dt, 3.9)) { k.vel = 0; if (k.puerta && plano(q, k.puerta.p) < 2.6) { k.adentro = true; this.c.hojas?.cruza(k.puerta); } /* llegó a la puerta y cierra por dentro */ else if (k.peligro && k.vueltas < 3 && (k.puerta || angosto(c.z, q.x, q.y, q.z))) { k.vueltas++; k.puerta = null; k.haz(null); this.seEsconde(k, k.peligro); } else k.haz('refugia'); } }
      else if (k.malo) k.vel = 0;
      else if (!act && this.asombro.manda(k, dt)) { /* hay un dragón a la vista */ }
      else if (d < 3 && !c.pausado && !k.cam) { k.vel = 0; k.haz(null); k.raiz.rotation.y += dif(Math.atan2(j.p.x - q.x, j.p.z - q.z) - k.raiz.rotation.y) * Math.min(1, 4 * dt); }
      else if (k.cam) { k.haz(andando(k)); this.anda(k, dt, k.guardia ? 1.35 : 1.15); }
      else if (tic(this, k, dt)) { k.vel = 0; k.esp -= dt * .35; }
      else { k.vel = 0; if (k.guardia && !(k.fiesta > 0)) k.haz(null); k.fiesta = (k.fiesta ?? 0) - dt; k.raiz.rotation.y += dif(k.ry - k.raiz.rotation.y) * Math.min(1, 3 * dt); if ((k.esp -= dt) <= 0) { k.esp = azar(5, 16); if (k.puesto) { k.ry += azar(-.7, .7); } else if (Math.random() < .35) k.haceGesto(de(['explica', 'niega', 'saluda'])); else this.ruta(k, k.guardia || Math.random() < .5 ? de(this.P) : k.casa_); } }
      if (!hablo && d < 7) { k.mira = j.p.clone(); k.mira.y += c.yo.yCabeza; if (k.pueblo && !k.saludo && d < 4.5 && !act) { k.saludo = true; if (['propia', 'aliada'].includes(this.rel)) k.haceGesto('saluda'); } }
      // de lejos se mueven a menos cuadros
      const paso = d < 20 ? 1 : d < 45 ? 2 : 5; k.dt = (k.dt ?? 0) + dt; if (hablo || (this.cuadro + k.nivel) % paso === 0) { k.anima(k.dt); k.dt = 0; }
    }
  }
  presa(k) { const pr = { pie: true, q: k.raiz.position, p: k, vida: 60, alGolpe: n => { pr.vida -= n; k.dl = 1; if (pr.vida <= 0 && pr.pie) { pr.pie = false; k.tendido = true; k.cam = null; for (const s of this.c.combate.enemigos) if (s.presa === pr) s.presa = null; this.ui.dice('', DICE.caido, 4); K.aplica(this.e, { confianza: -1 }); } } }; return pr; }
  /** Los guardias que no están contra ti salen a defender el lugar. */
  defiende(e) { const m = this.c.combate; if (this.alzados || this.c.guerra?.viva || this.rel === 'guerra' || m.amistoso || m.enemigos.some(s => s.campeon) || e.p.id === this.idG) return; const l = this.l.filter(k => k.guardia && !k.sol && !this.oculto(k) && plano(k.raiz.position, e.q) < 70).sort((a, b) => plano(a.raiz.position, e.q) - plano(b.raiz.position, e.q)).slice(0, 2); if (!l.length) return; for (const k of l) this.arma(k, 1); if (this.batalla) this.ui.dice(l[0].nombre, DICE.defiende, 3); }
  calma() {
    this.lio = false; this.suelta(true); if (this.batalla) { this.batalla = false; for (const k of this.banda) if (k.sol) { const v = k.sol.pie; this.licencia(k); if (!v) k.tendido = true; } this.banda = this.banda.filter(k => !k.tendido); if (!this.banda.length) { (this.e.limpias ??= {})[this.e.zona] = this.e.tiempo; this.e.exp += 12; son.logro(); const t = K.aplica(this.e, { oro: 25, influencia: 8, confianza: this.casa === 'trono' ? 1 : 2 }); this.ui.avisa(`${DICE.limpio(this.nombreB)} ${t.join(', ')}.`); this.gracias = true; } for (const k of this.l) if (k.guardia && !k.sol && !k.tendido && plano(k.raiz.position, this.c.j.p) < 45) { k.cam = null; k.haz('celebra'); k.fiesta = 5; k.esp = 6; } }
    if (this.alzados) { this.alzados = false; this.dado = 0; for (const k of this.l) if (k.guardia && k.sol) { const v = k.sol.pie; this.licencia(k); if (!v) { k.rinde = true; k.sinPelea = true; k.puesto = true; } } }
    for (const k of this.l) if (k.pueblo) { k.huye = false; k.agacha = 0; k.susto = 0; k.haz(null); k.adentro = false; k.puerta = k.rincon = k.peligro = null; if (k.tendido) k.tendido = false; k.ponHumor(k.f.humor, .7); k.esp = azar(1, 6); if (k.h && plano(k.raiz.position, k.casa_) > 6) this.ruta(k, k.casa_); }
  }
  // ---------- hablar
  cerca(p) { let m = null, d = 2.6; for (const k of this.l) { if (!k.h || k.malo || k.tendido || k.huye || this.oculto(k) || k.sol && !k.sol.sigue) continue; const q = k.raiz.position.distanceTo(p); if (q < d) { d = q; m = k; } } return m && { p: m.raiz.position, txt: `Hablar con ${m.pueblo ? (m.f.sexo === 'f' ? 'la ' : 'el ') + m.nombre.toLowerCase() : 'el guardia'}`, usa: () => this.habla(m), persona: m }; }
  /** Encargos que se resuelven aquí y que nadie está siguiendo: los cuenta quien los sufre. */
  problemas() { const e = this.e; return K.todas(e).filter(id => id[0] !== 'p' && id !== e.seguida && K.abierta(e, id) && K.fase(e, id)?.l === e.zona); }
  pista() {
    const e = this.e, f = this.c.encargo.f, j = this.c.j.p; if (!f) return 'Que yo sepa, nadie te espera. Disfrútalo: dura poco.'; if (f.l && f.l !== e.zona) return `Eso no es cosa de aquí. Pregunta en ${K.lugarDe(f.l).nombre}; despliega el mapa y verás por dónde.`;
    const l = [...this.c.npcs.filter(n => n.enc).map(n => [n.raiz.position, n.nombre]), ...this.c.cosas.filter(x => x.enc && x.usa).map(x => [x.p, null])].sort((a, b) => plano(a[0], j) - plano(b[0], j))[0];
    if (l) { const d = donde(j, l[0]); return l[1] ? `¿${l[1]}? Lo tienes ${d}.`.replace('Lo tienes', 'Está') : { buscar: `Vi algo raro ${d}. No lo toqué: tengo familia.`, luchar: `Los que buscas andan ${d}. Yo iría con botas de correr.`, resistir: `Vendrán por ahí, ${d}. Siempre vienen.`, puerta: `La barricada está ${d}. Mi mesa buena está dentro, si la ves.`, quemar: `Las torres. La primera, ${d}.`, entregar: `El carro espera ${d}.` }[f.t] ?? `Lo que buscas está ${d}.`; } return { vuelo: 'Eso está arriba. Yo de arriba solo sé que llueve.', llama: 'Llama a tu dragón en un claro. Y lejos de mis cabras.', monta: 'Para subir a un dragón, primero que baje. Eso decía mi abuela, que murió joven.', parientes: 'Los tuyos andan por el patio. Los distinguirás porque mandan.', mapa: 'Los señores siempre acaban mirando un mapa. Despliega el tuyo.', casa: 'Eso se arregla en el consejo, no en la calle.' }[f.t] ?? 'No sé más que lo que cuentan, y cuentan fatal.';
  }
  habla(k) {
    const e = this.e, r = k.guardia ? GUARDIA : ANIMO, [hu, l] = r[this.rel] ?? r.neutral, c = this.c, casa = this.casa, rei = e.reino[casa]; const f1 = this.gracias && k.pueblo ? ['sonrisa', de(DICE.gracias)] : k.rinde ? ['miedo', 'Me rindo. Ya me rendí antes; me sale muy bien.'] : [hu, l[k.nivel % l.length]];
    this.ui.charla({ persona: k, nombre: k.nombre, frase: f1, ops: (dice, cierra) => {
      const o = [{ t: 'Busco algo. ¿Has visto algo?', f: () => dice(['serio', this.pista()], 'explica') }, { t: k.guardia ? '¿Hay peligro por aquí?' : '¿Cómo va la vida?', f: () => dice(k.guardia ? this.banda.length && !this.banda[0].fuera ? ['serio', `${this.nombreB}, acampados ${donde(c.j.p, this.banda[0].raiz.position)}. Cuando se aburran, bajarán.`] : ['serio', 'Hoy, no. Lo digo bajito, que se entera.'] : ['burla', TIERRA[casa][(k.charlas = (k.charlas ?? k.nivel - 1) + 1) % 3]], 'explica') }];
      if (rei && ['aliada', 'vasalla', 'conquistada'].includes(rei.est)) o.push({ t: '¿Qué se dice de mí?', f: () => dice(rei.lealtad < 25 ? ['ira', 'Que alguien debería hacer algo. Y que ya lo está organizando.'] : rei.lealtad < 50 ? ['serio', 'Se dice poco y se escupe mucho. Con pan mejoraría.'] : ['sonrisa', 'Que podría ser peor. Es lo más bonito que hemos dicho de nadie.'], 'explica') });
      if (k.pueblo) { const ps = this.problemas(), id = ps[k.nivel % Math.max(1, ps.length)]; if (id && k.nivel < Math.max(2, ps.length)) { const m = K.mision(e, id); o.push({ t: '¿Necesitas ayuda?', f: () => dice(['miedo', m.texto], 'explica'), luego: [{ t: `Ayudar: ${m.nombre}`, f: () => { cierra(); this.ui.sigue(id); } }] }); } if (!this.pan.has(k)) { const no = !K.puede(e, { comida: 10 }); o.push({ t: 'Toma, pan para los tuyos', nota: no ? 'Te falta comida' : '10 de comida', no, f: () => { this.pan.add(k); K.paga(e, { comida: 10 }); for (const t of K.aplica(e, { confianza: 1, ...(rei && rei.est !== 'ruina' ? { gobierna: casa, lealtad: 2 } : {}) })) this.ui.avisa(t + '.'); dice(['sonrisa', de(DICE.pan)], 'jura'); } }); } }
      if (k.guardia && ['propia', 'conquistada', 'aliada'].includes(this.rel) && !k.rinde) o.push(k.sol?.sigue ? { t: 'Vuelve a tu puesto', f: () => { cierra(); this.licencia(k); this.ruta(k, k.casa_); this.ui.dice(k.nombre, DICE.vuelve, 3); } } : { t: 'Ven conmigo', f: () => { cierra(); this.arma(k, 1, { sigue: true }); this.ui.dice(k.nombre, DICE.sigue, 4); } }); return o;
    } });
  }
  quita() { this.P = null; }
}
