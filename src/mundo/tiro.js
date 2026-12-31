// Arco y jabalinas: munición contada, puntería a donde miras (o a donde señala la mano), flechas que caen por su peso, se clavan donde dan y se recogen.
import * as THREE from 'three';
import { arco, aljaba, flecha, jabalina, posaArco, posaLanza } from '../personajes/arquero.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { activa } from '../cliente/nucleo/entrada.js';
import { son } from '../cliente/nucleo/audio.js';
import { fuerza } from '../cliente/nucleo/campana.js';
import { linea } from '../dragones/punteria.js';
import { visor } from '../cliente/vr/visor.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), azar = (a, b) => a + Math.random() * (b - a), Y = V(0, 1, 0), P = V(), D = V(), W = V(), G = 9.81, H = Math.hypot, am = THREE.MathUtils.damp;
export const LLEVA = { flechas: 24, lanzas: 3 }, USOS = ['filo', 'arco', 'lanza'];
const VUELO = { flecha: [26, 32, 46], lanza: [15, 9, 78] } /* [lo que sale sin tensar, lo que añade la tensión, daño] */, CLAVADAS = 40, HUESOS = ['Head', 'Spine2', 'Spine1', 'Hips', 'LeftArm', 'RightArm', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'];
/** Con qué ángulo hay que soltar para que llegue a `b`. Si no llega, a cuarenta y cinco grados y que sea lo que los dioses quieran. */
export function parabola(a, b, v, sal = V()) { const dx = b.x - a.x, dz = b.z - a.z, x = H(dx, dz) || .001, y = b.y - a.y, r = v ** 4 - G * (G * x * x + 2 * y * v * v), t = r < 0 ? Math.PI / 4 : Math.atan((v * v - Math.sqrt(r)) / (G * x)); return sal.set(dx / x * Math.cos(t), Math.sin(t), dz / x * Math.cos(t)); }
export class Tiro {
  constructor(campo, ui) { this.c = campo; this.ui = ui; const m = campo.e.mundo ??= {}; this.m = m.armas ??= { usa: 'filo', flechas: 20, lanzas: 3 }; this.vuelan = []; this.clavadas = []; this.w = this.q = 0; this.lt = 0; this.carga = 1; this.dir = V(0, 0, 1); this.arqueros = new Map(); this.puede = !campo.yo.f.nino; }
  get usa() { return this.m.usa; }
  get cuantas() { return this.usa === 'arco' ? this.m.flechas : this.usa === 'lanza' ? this.m.lanzas : 0; }
  /** Con el arco en la mano y los pies en el suelo, o a caballo. */
  get listo() { const c = this.c, j = c.j; return this.puede && this.usa !== 'filo' && !c.dentro && !j.muerto && (!j.monta || j.monta.tipo === 'caballo' && !j.monta.trepa); }
  get apunta() { return this.listo && (this.tira || this.mira || this.q > 0); }
  /** La siguiente: hoja, arco, jabalina. */
  cambia(a) {
    if (!this.puede || this.c.dentro) return null; const k = a ?? USOS[(USOS.indexOf(this.usa) + 1) % 3]; if (k === this.usa) return null; this.m.usa = k; this.q = 0; this.tira = this.pend = false; this.carga = k === 'filo' ? 1 : 0; if (k !== 'filo') { this.c.combate.empuna(false); son.cuero(); } else if (this.c.combate.activo) this.c.combate.empuna(true); this.viste();
    return k === 'arco' ? ['Arco', this.m.flechas] : k === 'lanza' ? ['Jabalinas', this.m.lanzas] : ['Arma de mano', null];
  }
  /** Saca lo que toca y guarda lo demás. Lo que ocupaba la mano del arco, también. */
  viste() {
    const y = this.c.yo, k = this.listo ? this.usa : 'filo'; if (!y.h || k === this.puesta) return; const esc = k === 'filo' ? 1 : .77 + .23 * Math.min(1, y.alto / 1.72);
    if (k === 'arco' && !this.arco) { this.arco = arco(); this.arco.scale.setScalar(esc); y.enMano(this.arco, 'Left', new THREE.Euler(0, Math.PI, 0)); this.aljaba = aljaba(y); this.nocada = flecha(); this.nocada.visible = false; this.c.escena.add(this.nocada); this.sA = { arco: this.arco, flecha: this.nocada, aljaba: this.aljaba, w: 0, q: 0, c: 1 }; }
    if (k === 'lanza' && !this.lanza) { this.lanza = jabalina(); y.enMano(this.lanza, 'Right'); this.otras = [0, 1].map(i => { const o = jabalina(); y.enMano(o, 'Left', new THREE.Euler(.05 - .1 * i, 0, .05 - .08 * i)); o.position.x += .014 - .028 * i; return o; }); this.sL = { lanza: this.lanza, w: 0, q: 0, l: 0 }; }
    for (const o of [this.arco, this.aljaba]) if (o) o.visible = k === 'arco'; if (this.nocada && k !== 'arco') this.nocada.visible = false; if (this.lanza) this.lanza.visible = k === 'lanza'; this.puesta = k; this.pinta();
    y.guarda?.(k !== 'filo' || !!this.c.combate.enMano); for (const m of y.taller?.manos ?? []) if (m.L === 'Left') m.obj.visible = k === 'filo'; const L = (y.taller?.manos ?? []).map(m => m.L[0]).join(''); y.lleva = k === 'arco' ? 'L' : k === 'lanza' ? 'LR' : L;
  }
  pinta() { const l = this.puesta === 'lanza', n = this.m.lanzas; this.otras?.forEach((o, i) => { o.visible = l && n > i + 1; }); if (this.lanza) this.lanza.visible = l && n > 0 && !(this.lt > .26); if (this.aljaba) this.aljaba.visible = this.puesta === 'arco'; }
  // ---------- apuntar y soltar
  /** El gatillo, el clic o el dedo: apretado tensa, al soltar sale. */
  mandos(dt, tira, mira) { this.mira = mira && this.listo; if (tira && !this.tira && this.listo && !this.cuantas && !this.avisado) { this.avisado = true; son.no(); this.ui.avisa(this.usa === 'arco' ? 'No te quedan flechas. Recoge las clavadas o ve al armero.' : 'No te quedan jabalinas. Recoge las que tiraste o ve al armero.'); } if (!tira) this.avisado = false; if (this.tira && !tira) this.pend = true; this.tira = tira && this.listo && this.cuantas > 0; }
  /** A dónde va a dar: lo primero que hay al final de la mirada. Con los dedos, el mando o las gafas se perdona un palmo; con ratón, no. */
  punteria() {
    const c = this.c, j = c.j, { o, d, l0 } = linea(j), z = c.z, perdona = visor.dentro ? .45 : activa.dedos ? 1 : activa.mando ? .8 : .42; let b = null, mejor = 1e9, L = 95;
    for (let l = l0; l < 95; l += .5) { const x = o.x + d.x * l, y = o.y + d.y * l, k = o.z + d.z * l; if (y < z.terr.y(x, k) + .02 || z.obra.dentro(x, k, y)) { L = l; break; } }
    for (const s of c.combate.enemigos) { if (!s.pie) continue; const al = s.p.alto; W.copy(s.q).sub(o); const t = W.x * d.x + (W.y + al * .62) * d.y + W.z * d.z; if (t < l0 * .8 || t > L + 1.2) continue; const x = o.x + d.x * t - s.q.x, k = o.z + d.z * t - s.q.z, y = o.y + d.y * t - s.q.y, h = H(x, k), v = y < 0 ? -y : y > al ? y - al : 0, f = H(h, v); if (f < perdona + t * .004 && f + t * .002 < mejor) { mejor = f + t * .002; b = { p: V(s.q.x + (h < .24 ? x : x / h * .1), s.q.y + THREE.MathUtils.clamp(y, .3, al - .08), s.q.z + (h < .24 ? k : k / h * .1)), b: s, L: t }; } }
    for (const q of c.guerra?.voladores ?? []) { W.copy(q).sub(o); const t = W.dot(d); if (!b && t > 0 && t < 130 && W.addScaledVector(d, -t).length() < 5) b = { p: q.clone(), b: q, L: t }; }
    return b ?? { p: V().copy(o).addScaledVector(d, L), b: null, L };
  }
  /** Con las manos de verdad no se corrige nada: se sigue la flecha y se señala dónde cae. */
  caida(o, d, v) { const c = this.c, z = c.z, p = o.clone(), s = d.clone().multiplyScalar(v); for (let i = 0; i < 90; i++) { for (let k = 0; k < 2; k++) { s.y -= G * .015; p.addScaledVector(s, .015); if (p.y < z.terr.y(p.x, p.z) || z.obra.dentro(p.x, p.z, p.y)) return { p, b: null }; for (const e of c.combate.enemigos) if (e.pie && p.y > e.q.y && p.y < e.q.y + e.p.alto && H(p.x - e.q.x, p.z - e.q.z) < .4) return { p, b: e }; } } return { p, b: null }; }
  suelta() {
    const c = this.c, j = c.j, lanza = this.usa === 'lanza', q = this.q, s = lanza ? this.sL : this.sA; this.q = 0; this.pend = false; if (!this.cuantas) return; this.m[lanza ? 'lanzas' : 'flechas']--; const [v0, v1, n] = VUELO[lanza ? 'lanza' : 'flecha'], v = (v0 + v1 * q) * (this.mano?.brio ?? 1), o = V().copy(this.mano?.o ?? s.culata ?? P.copy(j.p).setY(j.p.y + 1.4)), d = this.dir.clone();
    if (!this.mano) { const e = (lanza ? .012 : .006) + (1 - q) * .02 + (j.persona.vel > .4 ? .012 : 0) + (c.e.aguante < 10 ? .02 : 0); d.x += azar(-e, e); d.y += azar(-e, e); d.z += azar(-e, e); d.normalize(); }
    const x = { tipo: lanza ? 'lanza' : 'flecha', mio: true, n: n * (.45 + .55 * q) * fuerza(c.e) * (j.impulso ? 1.3 : 1) }; if (lanza) { son.tajo(true, { arma: 'punta' }); this.lt = 1e-3; if (this.mano) { this.lanzaTiro(o, d, v, x); this.lt = .27; } else this.sale = () => this.lanzaTiro(s.culata, d, v, x); /* sale de la mano cuando el brazo llega delante */ } else { this.lanzaTiro(o, d, v, x); son.suelta(); } this.carga = 0; c.e.aguante = Math.max(0, c.e.aguante - (lanza ? 9 : 4)); c.combate.ult = 5; this.pinta();
  }
  /** Echa a volar una flecha, un virote o una jabalina. `mio`: la has tirado tú; `bando`: de quién es. */
  lanzaTiro(o, d, v, x) { const m = x.tipo === 'lanza' ? jabalina() : flecha(); this.c.escena.add(m); const f = { m, p: o.clone(), v: d.clone().multiplyScalar(v), t: 0, bando: 1, ...x }; this.orienta(f); this.vuelan.push(f); return f; }
  orienta(f) { D.copy(f.v).normalize(); f.m.quaternion.setFromUnitVectors(Y, D); f.m.position.copy(f.p); if (f.tipo === 'lanza') f.m.position.addScaledVector(D, .3); }
  /** Un tramo de vuelo. Devuelve true si se ha parado. */
  vuela(f, dt) {
    const c = this.c, z = c.z, k = c.combate, punta = f.tipo === 'lanza' ? .95 : .74, n = Math.ceil(f.v.length() * dt / .22), h = dt / n; f.t += dt; if (f.t > 7) return this.pierde(f);
    for (let i = 0; i < n; i++) {
      f.v.y -= G * h; f.p.addScaledVector(f.v, h); D.copy(f.v).normalize(); P.copy(f.p).addScaledVector(D, punta);
      const da = (q, al, r = .3) => { const x = P.x - q.x, w = P.z - q.z; return P.y > q.y && P.y < q.y + al + .06 && x * x + w * w < r * r; };
      for (const s of f.bando ? k.enemigos : k.aliados) if (s.pie && da(s.q, s.p.alto)) return this.hiere(f, s);
      if (!f.bando) { const j = c.j; if (!j.muerto && !j.monta && da(j.p, j.persona.alto * (j.agachado > .5 ? .7 : 1))) return this.meDa(f); }
      { const o = c.sueltos?.flecha(P, f); if (o) { this.clava(f, .14); o.nodo.attach(f.m); f.q0 = f.m.quaternion.clone(); f.suelto = o; return true; } if (o === null) return this.pierde(f); }
      if (f.mio) {
        for (const o of k.objetivos) if (!o.roto && Math.abs(P.x - o.p.x) < (o.r ?? 1) * .8 && Math.abs(P.z - o.p.z) < (o.r ?? 1) * .8 && P.y > o.p.y - .1 && P.y < o.p.y + (o.alto ?? 1) + .1) { o.alGolpe(f.n * (f.tipo === 'lanza' ? .5 : .25)); return this.clava(f); }
        if (!k.activo) for (const g of c.gente.l) { if (g.sol || g.tendido || !g.raiz.visible || c.gente.oculto(g) || g.alto < 1.4 || !da(g.raiz.position, g.alto)) continue; c.gente.golpe(W.copy(g.raiz.position).addScaledVector(D, -.4).clone(), Math.atan2(D.x, D.z), 1, 3.2); return this.enCuerpo(f, g); }
        for (const g of c.guerra?.jinetes ?? []) if (!g.bando && !g.fuera && P.distanceToSquared(g.d.p) < (2.2 * (g.d.d.tam ?? 1)) ** 2) return this.escama(f, g);
        const na = c.guerra?.enemiga; if (na && P.y < z.d.agua + 6 && H(P.x - na.x, P.z - na.z) < 5) { son.madera(); return this.pierde(f); }
      }
      if (P.y < (z.d.agua ?? -1e9)) { if (P.distanceTo(c.j.p) < 40) son.agua(); return this.pierde(f); }
      if (P.y < z.terr.y(P.x, P.z)) { if (P.distanceTo(c.j.p) < 30) k.polvo(P, 2); return this.clava(f); }
      if (z.obra.dentro(P.x, P.z, P.y)) { const en = k.oye(P); son.choque({ arma: 'punta', en }); if (en[0] > .1) k.saltan(P, 4, 0); if (f.tipo === 'flecha' && Math.random() < .25) return this.pierde(f); /* contra la piedra, una de cada cuatro no lo cuenta */ return this.clava(f); }
    }
    this.orienta(f); return false;
  }
  pierde(f) { f.m.removeFromParent(); return true; }
  clava(f, hondo = .1) { this.orienta(f); f.m.position.addScaledVector(D.copy(f.v).normalize(), hondo * (f.tipo === 'lanza' ? 1.6 : 1) - .02); f.tiembla = .5; f.q0 = f.m.quaternion.clone(); this.guarda(f); return true; }
  guarda(f) { this.clavadas.push(f); if (this.clavadas.length > CLAVADAS) this.clavadas.shift().m.removeFromParent(); }
  /** Se queda en el cuerpo, y con él se mueve y con él cae. */
  enCuerpo(f, p) { this.orienta(f); D.copy(f.v).normalize(); f.m.position.addScaledVector(D, f.tipo === 'lanza' ? .18 : .1); let b = null, d = 1e9; for (const n of HUESOS) { const x = p.h?.[n]; if (!x) continue; x.getWorldPosition(W); const q = W.distanceToSquared(P); if (q < d) { d = q; b = x; } } if (!b) return this.pierde(f); b.attach(f.m); f.en = p; this.guarda(f); return true; }
  hiere(f, s) {
    const k = this.c.combate, al = (P.y - s.q.y) / s.p.alto, de = f.mio ? this.c.j.p : f.de ?? null, cara = Math.abs(Math.atan2(Math.sin(Math.atan2(-f.v.x, -f.v.z) - s.r), Math.cos(Math.atan2(-f.v.x, -f.v.z) - s.r))); if (s.quieto && f.mio) k.gol ??= { t: 0, T: .05, hecho: true };
    if (s.p.esc && s.p.enGuardia && s.aturde <= 0 && !s.dando && cara < .9 && al < .84 && Math.random() < (f.tipo === 'lanza' ? .3 : .45)) { s.bloqueaT = .45; s.p.encaja(.15, de ?? f.p); son.choque({ arma: 'punta', sobre: 'escudo', en: k.oye(s.q) }); this.orienta(f); s.p.esc.attach(f.m); f.en = s.p; this.guarda(f); if (f.mio) this.c.alAviso?.('parado'); return true; }
    const cab = al > .86; k.dana(s, f.n * (cab ? 2 : al < .42 ? .75 : 1), de, { arma: 'punta', tiro: true }); if (f.mio) { this.acierta = .18; if (cab && !s.pie) this.c.alAviso?.('cabeza'); } f.s = s; return this.enCuerpo(f, s.p);
  }
  meDa(f) { const c = this.c, k = c.combate, s = { q: f.de ?? f.p.clone().addScaledVector(f.v, -.2), p: { encaja() {} }, v: V(), arma: 'punta' }, par = k.bloq; k.hiereme(f.n, s); return par || k.intocable > 0 ? this.pierde(f) : this.enCuerpo(f, c.yo); }
  /** La escama no se atraviesa, pero molesta: cada cinco flechazos o dos jabalinazos, el dragón lo nota. */
  escama(f, g) { son.choque({ arma: 'punta', en: this.c.combate.oye(P) }); this.c.combate.saltan(P, 5, 0); g.picado = (g.picado ?? 0) + (f.tipo === 'lanza' ? .5 : .2); this.acierta = .18; if (g.picado >= .99) { g.picado = 0; g.hiere(); } f.v.multiplyScalar(-.12); f.v.y -= 2; f.mio = false; f.bando = 2; return false; }
  // ---------- recoger
  recoge() {
    const j = this.c.j; if (j.monta || j.muerto) return; let n = 0, l = 0; for (let i = this.clavadas.length - 1; i >= 0; i--) { const f = this.clavadas[i]; if (f.s && f.en?.tendido && f.s.cae < 2) this.cae(f); if (f.en && (!f.en.h || !f.en.raiz.parent)) { this.clavadas.splice(i, 1); continue; } if (f.en === this.c.yo) { if ((f.dura = (f.dura ?? 6) - .25) < 0) { f.m.removeFromParent(); this.clavadas.splice(i, 1); } continue; } if (f.en && !f.en.tendido) continue; f.m.getWorldPosition(W); if (f.en && H(f.en.raiz.position.x - j.p.x, f.en.raiz.position.z - j.p.z) < 1.5) W.copy(f.en.raiz.position).setY(j.p.y + .9); if (H(W.x - j.p.x, W.z - j.p.z) > 1.35 || Math.abs(W.y - j.p.y - .7) > 1.5) continue; const q = f.tipo === 'lanza' ? 'lanzas' : 'flechas'; if (this.m[q] >= LLEVA[q]) continue; this.m[q]++; f.tipo === 'lanza' ? l++ : n++; f.m.removeFromParent(); this.clavadas.splice(i, 1); }
    if (n || l) { son.cuero(); this.pinta(); this.cogidas = { n: (this.cogidas?.n ?? 0) + n, l: (this.cogidas?.l ?? 0) + l, t: .6 }; }
  }
  /** El cuerpo se va; lo que llevaba clavado se queda en el suelo. */
  cae(f) { const z = this.c.z; f.m.getWorldPosition(P); this.c.escena.attach(f.m); f.en = f.s = null; D.set(0, 1, 0).applyQuaternion(f.m.quaternion).setY(0); if (D.lengthSq() < .01) D.set(1, 0, 0); f.m.quaternion.setFromUnitVectors(Y, D.normalize()); f.m.position.set(P.x, z.suelo(P.x, P.z, P.y + .3) + .02, P.z); f.m.visible = true; }
  /** En el armero: la aljaba llena y tres jabalinas nuevas. */
  surte() { const m = this.m; if (m.flechas >= LLEVA.flechas && m.lanzas >= LLEVA.lanzas) return this.ui.avisa('Vas bien surtido: 24 flechas y 3 jabalinas.'); m.flechas = LLEVA.flechas; m.lanzas = LLEVA.lanzas; this.pinta(); son.cuero(); this.c.yo.haceGesto?.('explica'); this.ui.avisa('Aljaba llena: 24 flechas y 3 jabalinas.'); }
  // ---------- los que tiran por ellos
  /** Un soldado que deja la espada y tira de arco. */
  arma(s) { const p = s.p; if (!p.h || this.arqueros.has(s)) return; const a = arco(); p.enMano(a, 'Left', new THREE.Euler(0, Math.PI, 0)); for (const o of p.h.LeftHand.children) if (o !== a && o.name === 'escudo') { o.visible = false; p.esc = null; } const suyas = p.h.RightHand.children.filter(o => !o.isBone), f = flecha(); f.visible = false; this.c.escena.add(f); this.arqueros.set(s, { arco: a, flecha: f, aljaba: aljaba(p), suyas, w: 0, q: 0, c: 1, cd: azar(1, 3), n: 14, dir: V(0, 0, 1) }); s.arquero = true; }
  /** ¿Se queda a tirar en vez de correr hacia el acero? Lo pregunta el combate en cada paso. */
  aTiro(s, op, d) { const a = this.arqueros.get(s); if (!a || a.n <= 0 || d < 6.5 || d > 40) return false; if ((a.ve = (a.ve ?? 0) - .05) <= 0) { a.ve = azar(.5, .9); a.si = !this.c.combate.tapado(s.q, op); } return a.si; }
  arqueria(dt) {
    const c = this.c, k = c.combate; for (const [s, a] of this.arqueros) {
      if (!s.p.h || !s.p.raiz.parent) { a.flecha.removeFromParent(); this.arqueros.delete(s); continue; } const ob = s.objetivo, op = ob === 'yo' ? c.j.p : ob?.q, si = s.pie && s.tirando && op && s.aturde <= 0; a.w = am(a.w, si ? 1 : 0, 7, dt); a.arco.visible = s.tirando || a.w > .1 || !ob; /* cuerpo a cuerpo, el arco estorba */ for (const o of a.suyas) o.visible = a.w < .5 && s.pie && !(a.n > 0 && s.tirando); s.p.enGuardia &&= !si; a.c = Math.min(1, a.c + dt / 1.1);
      if (si) { const o = P.copy(s.q).setY(s.q.y + s.p.alto * .84).clone(), t = W.copy(op).clone(); t.y += (ob === 'yo' ? 1.2 : s.p.alto * .7); const v = 44, L = o.distanceTo(t); if (ob === 'yo') t.addScaledVector(c.j.v, L / v * .6); parabola(o, t, v, D); a.dir.lerp(D, 1 - Math.exp(-8 * dt)).normalize(); s.r += Math.atan2(Math.sin(Math.atan2(D.x, D.z) - s.r), Math.cos(Math.atan2(D.x, D.z) - s.r)) * (1 - Math.exp(-8 * dt)); s.p.raiz.rotation.y = s.r; if (a.c >= 1 && a.w > .85) { a.q = Math.min(1, a.q + dt / .9); if (a.q >= 1 && (a.cd -= dt) <= 0) { const e = { facil: .055, dificil: .018 }[ajustes.dificultad] ?? .034, d = a.dir.clone(); d.x += azar(-e, e); d.y += azar(-e * .5, e * .5); d.z += azar(-e, e); this.lanzaTiro(a.culata ?? o, d.normalize(), v, { tipo: 'flecha', bando: s.bando, de: s.q.clone(), n: s.golpe * 1.1 }); a.n--; a.q = 0; a.c = 0; a.cd = azar(.8, 2.4); son.suelta(k.oye(s.q)); } } } else a.q = Math.max(0, a.q - dt * 4);
      if (c.j.p.distanceTo(s.q) < 60 && !s.p.tendido) posaArco(s.p, a, a.dir); else a.flecha.visible = false;
    }
  }
  // ---------- cada instante
  avanza(dt) {
    const c = this.c, j = c.j, y = c.yo; this.viste(); for (let i = this.vuelan.length - 1; i >= 0; i--) if (this.vuela(this.vuelan[i], dt)) this.vuelan.splice(i, 1); for (const f of this.clavadas) if (f.tiembla > 0 && !f.en) { f.tiembla -= dt; f.m.quaternion.copy(f.q0); if (f.tiembla > 0) f.m.rotateX(Math.sin(f.tiembla * 70) * .05 * f.tiembla); }
    if ((this.tr = (this.tr ?? 0) - dt) <= 0) { this.tr = .25; this.recoge(); } if (this.cogidas && (this.cogidas.t -= dt) <= 0) { const { n, l } = this.cogidas; this.cogidas = null; if (n) this.ui.avisa(n > 1 ? `Has recogido ${n} flechas.` : 'Has recogido una flecha.'); if (l) this.ui.avisa(l > 1 ? `Has recogido ${l} jabalinas.` : 'Has recogido una jabalina.'); }
    this.arqueria(dt); this.acierta = Math.max(0, (this.acierta ?? 0) - dt); const va = this.listo && !c.habla && !c.pausado; if (!va) { this.tira = this.pend = this.mira = false; this.q = 0; this.sale = null; } const arco = this.usa === 'arco', ap = va && (this.tira || this.pend || this.mira || this.lt > 0); this.w = am(this.w, ap ? 1 : 0, ap ? 9 : 5, dt); if (this.w < .002) this.w = 0;
    if (this.lt > 0) { this.lt += dt / .55; if (this.lt > .26 && this.sale) { this.sale(); this.sale = null; } if (this.lt >= 1) this.lt = 0; this.pinta(); } if (this.carga < 1 && (this.w < .1 || ap || true) && !this.lt) this.carga = Math.min(1, this.carga + dt / (arco ? .8 : .45));
    if ((this.tira || this.pend) && this.carga >= 1 && this.cuantas) { const a = this.q; if (this.tira) this.dos = this.mano?.q != null; if (this.dos) { if (this.tira) this.q = this.mano.q; } else this.q = Math.min(1, this.q + dt / (arco ? .95 : .6)); if (!a && arco) son.tensa(); if (this.q >= 1) c.e.aguante = Math.max(0, c.e.aguante - dt * 7); if (this.pend && this.dos && this.q < .15) { this.pend = false; this.q = 0; } /* ha aflojado la cuerda: no quería */ else if (this.pend && (this.dos || this.q >= .5 && (this.w > .8 || this.mano))) this.suelta(); } else if (!this.tira && !this.pend) this.q = Math.max(0, this.q - dt * 3);
    j.apuntaA = this.w && (this.tira || this.pend || this.mira) ? 1 : 0; this.mirilla = null; if (!va || !this.w && !visor.dentro) { if (this.sA && this.puesta === 'arco') { this.sA.w = 0; posaArco(y, this.sA, this.dir); } if (this.sL && this.puesta === 'lanza') { this.sL.w = this.sL.l = 0; posaLanza(y, this.sL, this.dir); } return; }
    const t = this.mano ? this.caida(this.mano.o, this.mano.d, (VUELO[arco ? 'flecha' : 'lanza'][0] + VUELO[arco ? 'flecha' : 'lanza'][1] * Math.max(this.q, .5)) * this.mano.brio) : this.punteria(), s = arco ? this.sA : this.sL, [v0, v1] = VUELO[arco ? 'flecha' : 'lanza'], v = v0 + v1 * Math.max(this.q, .5); this.mirilla = t; P.copy(s.culata ?? W.copy(j.p).setY(j.p.y + y.alto * .85)); if (this.mano) this.dir.copy(this.mano.d); else parabola(P, t.p, v, this.dir); if (!arco && !this.mano) this.dir.normalize();
    if (j.monta) { /* a caballo se tira hacia donde se mira; el caballo sigue a lo suyo */ } else if (ap) j.rumbo += Math.atan2(Math.sin(Math.atan2(this.dir.x, this.dir.z) - j.rumbo), Math.cos(Math.atan2(this.dir.x, this.dir.z) - j.rumbo)) * (1 - Math.exp(-12 * dt)); if (!j.monta && ap && this.lt <= 0) j.lento = Math.min(j.lento ?? 1, .5); if (!j.monta && ap) y.raiz.rotation.y = j.rumbo;
    s.w = this.w; s.q = this.q; s.vacia = !this.cuantas; if (arco) { s.c = this.carga; posaArco(y, s, this.dir); } else { s.l = this.lt; posaLanza(y, s, this.dir); } if (this.mano && this.nocada) this.nocada.visible = false; /* en primera persona la lleva la mano */
  }
  quita() { for (const f of [...this.vuelan, ...this.clavadas]) f.m.removeFromParent(); this.nocada?.removeFromParent(); for (const a of this.arqueros.values()) a.flecha.removeFromParent(); this.vuelan = []; this.clavadas = []; this.arqueros.clear(); }
}
