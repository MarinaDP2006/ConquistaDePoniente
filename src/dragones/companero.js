// Tu dragón en la zona: vuela, se posa, espera y quema el aire cuando se lo pides en valyrio.
import * as THREE from 'three';
import { estadoMontura } from './estado-montura.js';
import { Dragon, Fuego } from './dragon.js';
import { Polvo } from './polvo.js';
import { ensilla, sienta } from './montura.js';
import { BIOMAS } from '../mundo/paisaje.js';
import { pulsada, raton, touchAxes } from '../cliente/nucleo/entrada.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), am = THREE.MathUtils.damp, dif = a => Math.atan2(Math.sin(a), Math.cos(a));
export { ensilla, sienta };
/** Hacia dónde mira la cámara para ver trepar: desde fuera del ala y algo por delante del hombro. */
export const vistaTrepa = (rumbo, lado) => rumbo + lado + Math.PI;
/** Lleva a `y` entre el suelo (`q.de`) y la silla donde ya está puesto, a gatas por el brazo del ala: muñeca, codo, hombro. Baja de espaldas, como se baja una escala. `q`: { t, T, de, sube, D, lado }. Devuelve cierto mientras dura. */
export function trepa(q, y, dt) {
  if (q.anda) { /* primero se camina hasta el costado; nadie se desliza por debajo del cuello */ const a = q.anda; a.t += dt; const v = Math.min(1, a.t / a.T), r = Math.atan2(q.de.x - a.de.x, q.de.z - a.de.z); y.raiz.position.lerpVectors(a.de, q.de, v); if (a.suelo) y.raiz.position.y = a.suelo(y.raiz.position.x, y.raiz.position.z, y.raiz.position.y + .4); y.raiz.quaternion.setFromAxisAngle(V(0, 1, 0), r); y.monta = false; y.vel = a.v; if (v >= 1) { y.vel = 0; q.anda = null; q.llega?.(); } return true; }
  const s = THREE.MathUtils.smoothstep, silla = y.raiz.position.clone(), gs = y.raiz.quaternion.clone(), C = q.D.rampa(q.lado, q.de, silla, q.piel ??= q.D.grosorRampa(q.lado, silla)); if (!q.L) { q.L = C.getLength(); q.T = THREE.MathUtils.clamp(q.L / (q.sube ? 2.7 : 3.1), 2.2, 5.2); }
  q.t += dt; const u = Math.min(1, q.t / q.T), k = q.sube ? u : 1 - u, w = k + .08 * Math.sin(k * 2 * Math.PI) * -.5 /* arranca y llega más despacio */, p = C.getPointAt(Math.min(1, Math.max(0, w))), t = C.getTangentAt(Math.min(.8, Math.max(.06, w))), pl = Math.hypot(t.x, t.z), cuesta = Math.atan2(Math.max(0, t.y), pl);
  y.raiz.position.copy(p); y.raiz.quaternion.setFromEuler(new THREE.Euler(s(k, .02, .12) * (1 - s(k, .8, .95)) * Math.min(.85, (Math.PI / 2 - cuesta) * .75), Math.atan2(t.x, t.z), 0, 'YXZ')).slerp(gs, s(k, .82, 1)); y.monta = k > .88; y.haz?.(y.monta ? null : 'trepa'); return u < 1;
}
/** Pasos de plan con cabeza propia: duran lo que haga falta, y otra orden los corta. */
const OFICIOS = ['acude', 'caza', 'abrasa'];
export class Companero {
  constructor(id, zona, son) { this.d = new Dragon(id); this.z = zona; this.son = son; this.fuego = new Fuego(zona.escena, this.d.d.fuego); zona.escena.add(this.d.raiz); this.d.raiz.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.polvo = new Polvo(zona.escena, zona.d?.bioma ? BIOMAS[zona.d.bioma].suelo[1] : undefined); this.modo = 'ronda'; this.ang = 2; this.rumbo = 0; this.t = 0; this.fuegoT = 0; this.p = this.d.raiz.position.set(70, 75, -40); this.posicionSegura = this.p.clone(); this.rumboSeguro = this.rumbo; this.meta = V(); this.vel = 17; this.aliento = 100; this.vy = 0; this.espera = 0; this.hab = 0; this.silla(); /* se ensilla con la zona aún cargando */ }
  /** Del suelo al aire: se encoge, salta y gana altura a golpe de ala antes de correr hacia ningún sitio. Devuelve true mientras aún no ha saltado. */
  salta(dt) { const D = this.d; this.desp += dt; if (this.desp < .42) { D.agacha = am(D.agacha ?? 0, 1, 9, dt); D.batir = 1.9; this.vel = 0; return true; } D.agacha = am(D.agacha ?? 0, 0, 13, dt); D.batir = 1.9; if (this.desp > 1.9) this.desp = null; return false; }
  /** Freno, polvo y asiento: lo que cambia al acercarse al suelo. */
  suelo(dt, frena) { const D = this.d, p = this.p, y = this.nivel(p.x, p.z), h = p.y - this.alt - y; D.freno = am(D.freno ?? 0, frena ? 1 : 0, 2.6, dt); this.golpe = Math.max(0, (this.golpe ?? 0) - dt * 2.2); this.polvo.paso(dt, p.x, y, p.z, Math.max(this.golpe, h < 11 ? (1 - Math.max(0, h) / 11) * THREE.MathUtils.smoothstep(D.amp ?? 0, .3, .9) * (1 - D.pose * .9) : 0), 5 * this.d.d.tam, (this.z.d.agua ?? -1e9) >= y - .01); }
  // ---------- en tierra: ejecuta lo que se le pide paso a paso. Aquí no se decide nada; solo se cumple con peso y sin atajos.
  /** Lo que hace ahora mismo, con los nombres del contrato (DragonBrainState). */
  get estado() { const a = this.plan?.[0]?.a; return this.ataque ? 'DEFEND' : this.modo === 'montado' ? 'MOUNTED' : this.modo === 'hostil' ? 'DEFEND' : (this.d.amenaza ?? 0) > .5 ? 'DEFEND' : a === 'caza' || a === 'abrasa' ? 'DEFEND' : a === 'duerme' ? 'ROOST_REST' : this.vuelve ? 'RETURN_HOME' : a === 'anda' ? (this.enCasa ? 'ROOST_EXIT' : 'PATROL_GROUND') : this.modo === 'baja' ? 'LAND' : this.modo === 'cernido' ? 'CIRCLE' : this.modo === 'posado' || this.modo === 'espera' ? this.enCasa ? 'ROOST_IDLE' : 'PERCH' : 'PATROL_AIR'; }
  /** Vuelve a su guarida: vuela a la plaza, entra andando, se da la vuelta y se tumba. */
  aCasa() {
    const g = this.guarida; if (!g || this.modo === 'montado' || this.modo === 'hostil' || g.ocupado && g.ocupado !== this) return false; if (this.enCasa) { if (!this.plan) this.plan = [{ a: 'duerme' }]; return true; } g.ocupado = this; this.vuelve = true; const dentro = [...g.ruta.entrar.slice(1).map(p => ({ a: 'anda', p })), { a: 'gira', r: g.rumbo }, { a: 'casa' }, { a: 'duerme' }];
    if (this.modo === 'posado' && this.p.distanceTo(g.plataforma.p) < g.plataforma.r + 6) { this.plan = dentro; return true; } /* llega por delante, nunca por encima de la roca */ this.meta.copy(g.aproximacion.p); this.modo = 'adelante'; this.trasPosar = dentro; this.plan = null; return true;
  }
  /** Se levanta, se despereza y sale a la plaza; al acabar cumple la orden que lo despertó. */
  despierta(luego) { const g = this.guarida, du = (this.d.duerme ?? 0) > .2; this.vuelve = false; this.plan = [...(du ? [{ a: 'levanta' }] : []), ...(this.enCasa ? [...g.ruta.salir.slice(1).map(p => ({ a: 'anda', p })), { a: 'fuera' }] : []), ...(du ? [{ a: 'estira', t: 2.6 }] : []), { a: 'fin', luego }]; }
  /** Ya está dentro y dormido cuando llegas. */
  acuesta() { const g = this.guarida; g.ocupado = this; this.enCasa = this.enSuelo = true; this.modo = 'posado'; this.meta.copy(g.cama); this.p.copy(g.cama); this.p.y += this.alt; this.rumbo = g.rumbo; this.d.pose = this.d.duerme = 1; this.plan = [{ a: 'duerme' }]; }
  tierra(dt) {
    const D = this.d, M = D.d.tierra, q = this.plan?.[0]; let du = 0, es = 0, an = 0, vt = 0; D.amenaza = am(D.amenaza ?? 0, this.alerta > 0 && !(D.duerme > .1) ? 1 : 0, 2.4, dt); this.alerta = Math.max(0, (this.alerta ?? 0) - dt);
    if (q) { q.t0 = (q.t0 ?? 0) + dt; const sig = () => { this.plan.shift(); if (!this.plan.length) this.plan = null; };
      if (q.a === 'duerme') du = 1; else if (q.a === 'levanta') { if ((D.duerme ?? 0) < .06) sig(); } else if (q.a === 'estira') { es = q.t0 < q.t - .5 ? 1 : 0; if (q.t0 > q.t + .5) sig(); } else if (q.a === 'casa') { this.enCasa = true; this.vuelve = false; sig(); } else if (q.a === 'fuera') { this.enCasa = false; if (this.guarida?.ocupado === this) this.guarida.ocupado = false; sig(); } else if (q.a === 'fin') { sig(); q.luego?.(); } else if (OFICIOS.includes(q.a)) { const [A, W] = this[q.a](q, dt, sig); an = A; vt = W; }
      else if (q.a === 'gira') { this.gira(q.r, .75, dt); an = .7; vt = 1.6; if (Math.abs(dif(q.r - this.rumbo)) < .05) sig(); }
      else if (q.a === 'anda') { const dx = q.p.x - this.p.x, dz = q.p.z - this.p.z, L = Math.hypot(dx, dz), r = Math.atan2(dx, dz), fa = Math.abs(dif(r - this.rumbo)); this.gira(r, 1, dt); an = 1; vt = M.anda * (this.plan.at(-1)?.luego ? 2 /* si le llamas, trota */ : 1) * (fa > .8 ? .15 : 1) * Math.min(1, .35 + L * .3); this.p.x += Math.sin(this.rumbo) * vt * dt; this.p.z += Math.cos(this.rumbo) * vt * dt; this.meta.set(this.p.x, this.z.terr.y(this.p.x, this.p.z), this.p.z); if (L < 1.1 || q.t0 > 40) sig(); } }
    D.duerme = am(D.duerme ?? 0, du, du ? .8 : 1.3, dt); D.estira = am(D.estira ?? 0, es, 3, dt); D.andar = am(D.andar ?? 0, an, 4, dt); D.velTierra = am(D.velTierra ?? 0, vt, 4, dt); return !!q;
  }
  /** Dónde posarse para quedar de frente a quien llama sin echársele encima: a un cuello de distancia, o donde se pueda. */
  puesto(j) { const R = this.d.frente + 1.7, k = Math.max(0, R - 13), s = k && this.sitio({ p: V(j.p.x + Math.sin(j.rumbo) * k, j.p.y, j.p.z + Math.cos(j.rumbo) * k), rumbo: j.rumbo }); return s && Math.hypot(s.x - j.p.x, s.z - j.p.z) > R - 4 ? s : this.sitio(j); }
  /** ¿Cabe un paso más hacia el rumbo `r` (s = -1, hacia atrás)? Ni agua, ni escalón, ni pared, ni gente. */
  cabe(x, z, s = 1, r = this.rumbo) { const la = 3.4 * this.d.d.tam / 2; return [-.6, 0, .6].every(a => { const X = x + Math.sin(r + a) * la * s, Z = z + Math.cos(r + a) * la * s, y = this.z.terr.y(X, Z); return y > (this.z.d.agua ?? -1e9) + .3 && Math.abs(y - this.p.y + this.alt) < 2.6 && !this.z.obra.dentro(X, Z, y + .8); }) && Math.hypot(x, z) < 215; }
  /** Anda a `v` m/s en su rumbo si cabe. Devuelve cierto si ha avanzado. */
  avanzaPie(v, dt) { const p = this.p, x = p.x + Math.sin(this.rumbo) * v * dt, z = p.z + Math.cos(this.rumbo) * v * dt; if (!this.cabe(x, z, Math.sign(v))) return false; p.x = x; p.z = z; this.meta.set(x, this.z.terr.y(x, z), z); return true; }
  /** «Ven a mí»: se acerca andando hasta tenerte delante del morro, baja la cabeza a la altura de tu cara y ahí se queda mientras sigas cerca. */
  acude(q, dt, sig) {
    const D = this.d, j = this.oye.p, dx = j.x - this.p.x, dz = j.z - this.p.z, L = Math.hypot(dx, dz), R = D.frente + 1.7, r = Math.atan2(dx, dz), fa = Math.abs(dif(r - this.rumbo)); if (q.t0 > 60 || L > 90 || q.para > 4) { D.saluda = null; sig(); return [0, 0]; }
    q.lejos = q.lejos ? L > R + .5 : L > R + 4; const cerca = L < R - 1.5 && !q.lejos, giro = fa > (q.lejos ? .02 : .12); if (giro) this.gira(r, q.lejos ? 1 : .6, dt); D.saluda = q.lejos || !(fa < (D.saluda == null ? .3 : 1.2)) ? null : j.y + 1.5; D.saludaA = j; /* primero se encara, luego se inclina */
    if (q.lejos && fa < 1) { const v = D.d.tierra.anda * (L > R + 14 ? 2.2 : 1.3) * Math.min(1, .3 + (L - R) * .2) * (fa > .5 ? .3 : 1); if (this.avanzaPie(v, dt)) { q.para = 0; return [1, v]; } q.para = (q.para ?? 0) + dt; return [0, 0]; }
    if (cerca && fa < .5 && this.avanzaPie(-1.3, dt)) return [1, 1.3]; return [giro && fa > .3 ? .7 : 0, giro ? 1.2 : 0];
  }
  /** «Ataca»: va a por el enemigo más cercano y le descarga la zarpa. Sin fuego: para eso está Dracarys. */
  caza(q, dt, sig) {
    const D = this.d, b = this.presas(this.oye)[0]; q.n ??= 5; q.cd = Math.max(0, (q.cd ?? 0) - dt); if (q.pega) { this.acecha = q.pega.b; q.pega.t += dt; if (b && q.pega.t < .6 && b.distanceTo(q.pega.b) < 5) q.pega.b.copy(b); /* corrige mientras alza la zarpa; al descargarla ya no */ if (q.pega.t > .8) { this.zarpazo(q.pega.b); q.pega = null; } return [0, 0]; } if (!b || q.n <= 0 || q.para > 3) { if (q.cd > 0) return [0, 0]; sig(); return [0, 0]; }
    const dx = b.x - this.p.x, dz = b.z - this.p.z, L = Math.hypot(dx, dz), r = Math.atan2(dx, dz), a = dif(r - this.rumbo), al = this.alcance; if (L < al + 14 && Math.abs(a) < .9) this.acecha = b; if (L > 2) this.gira(r, 1.5, dt);
    if (L > al) { if (Math.abs(a) > 1.1) return [.8, 1.8]; const v = D.d.tierra.anda * 2.4 * Math.min(1, .3 + (L - al) * .25); if (this.avanzaPie(v, dt)) { q.para = 0; return [1, v]; } q.para = (q.para ?? 0) + dt; return [0, 0]; }
    if (Math.abs(a) > .55 && L > 3) return [.8, 1.8]; if (q.cd <= 0) { D.gesto('Angōs', a < 0); q.pega = { t: 0, b: b.clone() }; q.cd = 2; q.n--; if (q.n % 2) this.reacciona(.9); } return [0, 0];
  }
  /** «Fuego»: se encara primero, coge aire y abrasa a quien tenga delante; sin enemigos, hacia donde miras. */
  abrasa(q, dt, sig) {
    const b = q.b, r = b ? Math.atan2(b.x - this.p.x, b.z - this.p.z) : q.r, a = Math.abs(dif(r - this.rumbo)); if (!q.ya) { this.gira(r, 1.5, dt); if (a > .12) return [.8, 1.8]; q.ya = true; this.mira = r; this.fuegoT = 2.4; this.apunta = b?.clone() ?? null; this.son?.fuego(); return [0, 0]; }
    if (this.fuegoT <= 0) { this.apunta = null; sig(); } return [0, 0];
  }
  /** Hasta dónde llega la zarpa, desde el centro del cuerpo. */
  get alcance() { const [a, b] = this.d.alas[0], A = a.userData.abs; return (A.z + b.userData.abs.distanceTo(A) * 1.05) * this.d.d.tam; }
  /** El golpe en sí: hiere, empuja y rompe lo que haya bajo la garra. */
  zarpazo(b) { this.son?.zarpa?.(1.3); this.golpe = Math.max(this.golpe ?? 0, .7); if (Math.hypot(b.x - this.p.x, b.z - this.p.z) < this.alcance + 3) this.alSacudir?.(V(b.x, b.y - 1, b.z), 1.7 * this.d.d.tam, 60, 9, new Set()); }
  /** Sobresalto cerca: quien duerme se despierta; quien vela planta cara. */
  alarma(t = 4) { if (this.modo !== 'posado' && this.modo !== 'espera') return; if (this.plan?.[0]?.a === 'duerme') this.despierta(() => { this.alerta = t; this.reacciona(); }); else if (!this.plan) { if (!(this.alerta > 0)) this.reacciona(.8); this.alerta = t; } }
  /** Se pone la primera vez que alguien sube. */
  silla() { this.asiento ??= ensilla(this.d); }
  monta(jug) { this.silla(); this.plan = null; this.vuelve = this.enCasa = false; if (this.guarida?.ocupado === this) this.guarida.ocupado = false; for (const k of ['duerme', 'estira', 'andar', 'amenaza', 'velTierra']) this.d[k] = 0; if (this.d.pose > .5) { this.desp = 0; if (jug.p.distanceTo(this.p) < 22) this.trepa = { t: 0, T: 1.9, de: jug.p.clone(), sube: true, D: this.d, lado: Math.sin(Math.atan2(jug.p.x - this.p.x, jug.p.z - this.p.z) - this.rumbo) }; if (this.trepa) this.rodea(jug); } this.modo = 'montado'; jug.monta = this; jug.persona.monta = !this.trepa; jug.yaw = this.rumbo; jug.pitch = .22; jug.dist0 = jug.dist; jug.dist = 5; this.vy = 10; this.vel = 9; this.fuegoT = 0; if (this.trepa) { this.desp = null; this.enTierra = true; const q = this.trepa; q.llega = () => { this.d.saluda = null; jug.persona.haz?.('trepa'); this.d.gesto('monta', q.lado < 0);  }; if (!q.anda) q.llega(); } else { this.enTierra = false; this.son?.aleteo(); this.reacciona(); } }
  /** Quien sube va andando hasta el hombro que tiene más a mano y trepa desde ahí. */
  rodea(jug) { const q = this.trepa, l = q.lado < 0 ? -1 : 1, z = this.z; for (const [x, k] of this.d.estribos(l)) { const y = z.suelo(x, k, z.terr.y(x, k) + .5); if (z.obra.dentro(x, k, y)) continue; const L = Math.hypot(x - jug.p.x, k - jug.p.z); if (L < 1.2) return; const v = L > 6 ? 3.6 : 1.8; q.anda = { t: 0, T: L / v, v, de: jug.p.clone(), suelo: (a, b, h) => z.suelo(a, b, h) }; q.de = V(x, y, k); return; } }
  /** Pide tierra: baja a un claro. Quien monta sigue en la silla; bajarse es otra orden. */
  aterriza(jug) { const p = this.p, s = this.sitio({ p: V(p.x, this.nivel(p.x, p.z), p.z), rumbo: this.rumbo }, 60); if (!s) return 'Aquí no cabe. Busca un claro sin tejados ni agua.'; this.meta.copy(s); this.modo = 'baja'; this.lleva = jug; return ''; }
  /** Orden de bajarse: el dragón agacha el hombro y se desciende por el ala. */
  baja(jug) { if (!this.enTierra || this.trepa || this.desp != null) return; const [x, k] = this.apeo = this.pie(); this.trepa = { t: 0, T: 3, D: this.d, lado: Math.sin(Math.atan2(x - this.p.x, k - this.p.z) - this.rumbo), de: V(x, this.z.suelo(x, k, this.z.terr.y(x, k) + .5), k) }; this.son?.cuero?.(); this.d.gesto('desmonta', Math.sin(Math.atan2(x - this.p.x, k - this.p.z) - this.rumbo) < 0);  }
  /** Orden de despegar desde la silla. */
  despega() { if (!this.enTierra || this.trepa) return; this.enTierra = false; this.desp = 0; this.vy = 10; this.vel = 9; this.d.gesto('Sōvēs'); this.son?.aleteo(); this.reacciona(); }
  /** Subir y bajar cuestan: se trepa por el ala plegada hasta la silla, o se baja por ella. Devuelve cierto mientras dura. */
  escala(dt, jug) {
    const q = this.trepa; if (!q) return false; this.pinta(dt, 0, jug, true); this.coloca(jug); if (!trepa(q, jug.persona, dt)) this.trepa = null; return !!this.trepa;
  }
  /** Dónde pone el pie quien baja: [x, z]. */
  pie() { const c = Math.cos(this.rumbo), s = Math.sin(this.rumbo), z = this.z; for (const l of [1, -1]) for (const [x, k] of this.d.estribos(l)) { /* junto a la zarpa del ala */ if (!z.obra.dentro(x, k, z.terr.y(x, k)) && z.terr.y(x, k) > (z.d.agua ?? -1e9) + .4) return [x, k]; } return [this.p.x + c * 4, this.p.z - s * 4]; }
  /** En tierra y con jinete: anda, gira, echa fuego y espera. No despega ni descabalga a nadie si no se le pide. */
  pasea(dt, jug, cam) {
    const D = this.d, M = D.d.tierra, p = this.p, q = !jug.quieto, k = a => q && pulsada(a); this.habilita(dt); { const g = this.garra; if (g) { g.t += dt; this.acecha = g.b; this.gira(Math.atan2(g.b.x - p.x, g.b.z - p.z), 1.2, dt); if (g.t > .8) { this.zarpazo(g.b); this.garra = null; } } } const o = this.rienda; if (o && (o.t -= dt) <= 0) this.rienda = null;
    if (k('saltar')) return this.despega(); const giro = (k('izquierda') ? 1 : 0) - (k('derecha') ? 1 : 0) - (q ? touchAxes.x : 0), av = Math.max(-1, Math.min(1, (k('adelante') ? 1 : 0) - (k('atras') ? .5 : 0) - (q ? touchAxes.y : 0) + (this.rienda?.o === 'Naejot' ? 1 : 0))), vt = av * M.anda * (k('correr') ? 2.1 : 1.3);
    this.rumbo += giro * .85 * dt; jug.yaw += giro * .85 * dt; this.d.giro = am(D.giro ?? 0, giro * .7, 3, dt); this.vt = am(this.vt ?? 0, vt, 3, dt);
    const x = p.x + Math.sin(this.rumbo) * this.vt * dt, z = p.z + Math.cos(this.rumbo) * this.vt * dt, s = Math.sign(this.vt), la = 3.4 * D.d.tam / 2, cabe = [-.6, 0, .6].every(a => { const X = x + Math.sin(this.rumbo + a) * la * s, Z = z + Math.cos(this.rumbo + a) * la * s, y = this.z.terr.y(X, Z); return y > (this.z.d.agua ?? -1e9) + .3 && Math.abs(y - p.y + this.alt) < 2.6 && !this.z.obra.dentro(X, Z, y + .8); }) && !this.estorba?.(x, z, la * s, this.rumbo) && Math.hypot(x, z) < 215;
    if (cabe) { p.x = x; p.z = z; } else if (Math.abs(this.vt) > .1) { this.vt = 0; } this.meta.set(p.x, this.z.terr.y(p.x, p.z), p.z); p.y = am(p.y, this.meta.y + this.alt, 7, dt); this.vel = 0; this.vy = 0;
    D.pose = am(D.pose, 1, 2.6, dt); D.batir = am(D.batir, .4, 3, dt); D.agacha = am(D.agacha ?? 0, 0, 3, dt); D.andar = am(D.andar ?? 0, Math.abs(this.vt) > .15 || giro ? 1 : 0, 4, dt); D.velTierra = am(D.velTierra ?? 0, Math.abs(this.vt) || (giro ? 1.5 : 0), 4, dt); this.suelo(dt, false); this.huella();
    const echa = q && raton.izq && this.aliento > 2 && !this.ahogo; this.resuella(dt, echa); this.pinta(dt, 0, jug, true); this.coloca(jug); this.camara(dt, jug, cam);
  }
  /** El peso de cada zancada se oye. */
  huella() { const f = Math.floor((this.d.pasoF ?? 0) / Math.PI); if (f !== this.zF && (this.d.velTierra ?? 0) > .8) this.son?.zarpa?.(.5 + this.d.d.tam * .2); this.zF = f; }
  /** Gasta o recupera aliento según eche fuego. */
  resuella(dt, echa) { if (this.aliento <= 2) this.ahogo = true; if (this.aliento > 30) this.ahogo = false; this.aliento = THREE.MathUtils.clamp(this.aliento + dt * (echa ? -this.d.d.aliento.gasto : 15), 0, 100); if (echa && !this.echa) this.son?.fuego(); this.echa = echa; if (echa) this.fuegoT = Math.max(this.fuegoT, .12); }
  /** Órdenes en valyrio desde la silla: las mismas ocho, con su gesto y su efecto en el vuelo. */
  riendas(o, jug) {
    if (this.lleva || this.trepa) return ''; const D = this.d; D.gesto(o); this.rienda = null; const T = this.enTierra;
    switch (o) {
      case 'Dracarys': this.fuegoT = 2.4; this.son?.fuego(); break;
      case 'Sōvēs': if (T) this.despega(); else { this.rienda = { o, t: 2.6 }; this.son?.aleteo(); this.reacciona(); } break;
      case 'Dohaerās': if (!T) return this.aterriza(jug);  break;
      case 'Lykirī': this.fuegoT = 0; this.rienda = { o, t: 6 };  break;
      case 'Angōs': { const b = this.presas(jug)[0]; this.reacciona(1.2); if (!b) return 'Busca a quién y no encuentra a nadie. Casi parece decepción.'; const r = Math.atan2(b.x - this.p.x, b.z - this.p.z); D.gesto(o, dif(r - this.rumbo) < 0); if (!T) jug.yaw = r; this.garra = { t: 0, b: b.clone() }; this.rienda = { o, t: T ? 1.9 : 6 }; break; }
      case 'Rȳbās': case 'Umbās': this.rienda = { o, t: T ? 3 : 7 };  break;
      case 'Naejot': this.rienda = { o, t: 4 }; if (!T) this.son?.aleteo(); this.reacciona(.7); break;
    } return '';
  }
  desmonta(jug) { const m = this.apeo ?? this.pie(); this.apeo = this.trepa = null; this.enTierra = false; this.modo = 'posado'; this.meta.set(this.p.x, this.nivel(this.p.x, this.p.z), this.p.z); this.rienda = null; jug.persona.haz?.(null); this.lleva = null; jug.monta = null; jug.persona.monta = false; jug.dist = Math.min(8, jug.dist0 ?? 3.9); jug.persona.raiz.rotation.set(0, 0, 0); const mira = Math.atan2(this.p.x - m[0], this.p.z - m[1]); jug.coloca(m[0], m[1], mira /* de cara al ala por la que acaba de bajar */); jug.yaw = this.kt > .5 ? this.yawT : mira + .5; /* la cámara, por fuera: nunca dentro del ala */ this.kt = 0; }
  coloca(jug) { if (this.asiento) sienta(this.asiento, this.d.raiz, jug.persona); }
  camara(dt, jug, cam) {
    // mientras se trepa, la cámara va con quien trepa, de cerca y por fuera del ala; al llegar a la silla vuelve sola a donde miraba quien juega
    const kt = this.kt = am(this.kt ?? 0, this.trepa ? 1 : 0, this.trepa ? 3.5 : 2.2, dt), mz = THREE.MathUtils.lerp; if (this.trepa) this.ladoT = this.trepa.lado < 0 ? -1 : 1;
    const yaw = this.yawT = jug.yaw + dif(vistaTrepa(this.rumbo, this.ladoT ?? 1) - jug.yaw) * (kt > .004 ? kt : 0), pit = mz(jug.pitch, .24, kt), c = Math.cos(pit), D = mz(5 + jug.dist * 2.6 * this.d.d.tam / 2, 9, kt), f = this.p.clone(); f.y += 4.4; f.lerp(jug.persona.raiz.position, kt); jug.foco.lerp(f, 1 - Math.exp(-9 * dt)); if (jug.foco.distanceTo(f) > 30) jug.foco.copy(f); const d = V(-Math.sin(yaw) * c, Math.sin(pit), -Math.cos(yaw) * c), L = this.z.libre(jug.foco, jug.foco.clone().addScaledVector(d, D)); cam.position.copy(jug.foco).addScaledVector(d, Math.max(4, L)); cam.position.y = Math.max(cam.position.y, this.nivel(cam.position.x, cam.position.z) + 1); cam.lookAt(jug.foco.x, jug.foco.y + 1.4, jug.foco.z); jug.persona.raiz.visible = true; const fo = ajustes.fov + (ajustes.reducir ? 0 : Math.min(16, Math.max(0, this.vel - this.d.d.vuelo.crucero) * .5)); if (Math.abs(cam.fov - fo) > .02) { cam.fov = am(cam.fov, fo, 3, dt); cam.updateProjectionMatrix(); } }
  /** Lo que solo sabe hacer cada uno. Devuelve su ficha si sale, nada si aún no puede. */
  usaHabilidad() { const h = this.d.d.habilidad; if (this.espera > 0 || this.lleva || this.modo !== 'montado' || this.trepa || this.enTierra && h.id === 'embestida') return null; this.espera = h.espera; this.hab = h.dura; this.dado = new Set(); this.reacciona(1.35); if (h.id === 'negro') { this.ahogo = false; this.aliento = 100; this.son?.fuego(); } return h; }
  habilita(dt) {
    const h = this.d.d.habilidad; this.espera = Math.max(0, this.espera - dt); this.fuego.fuerza = this.hab > 0 && h.id === 'negro' ? 1.8 : 1; this.fuego.tinte(this.fuego.fuerza > 1 ? this.d.d.fuegoHab : this.d.d.fuego); if (this.hab <= 0) return; this.hab -= dt;
    if (h.id === 'negro') { this.fuegoT = Math.max(this.fuegoT, .15); this.aliento = 100; } else if (h.id === 'guarda') { const g = Math.floor(this.hab / 1.35); this.d.fauces = 1; if (g !== this.golpeA) { this.golpeA = g; this.reacciona(.8); this.alSacudir?.(this.p, 34, 16, 6); } } else this.alSacudir?.(this.p, 13, 95, 5, this.dado);
  }
  /** Lo que duele y alcanza su llama ahora mismo. */
  get llama() { const a = this.d.d.aliento, k = this.hab > 0 && this.d.d.habilidad.id === 'negro' ? 1.4 : 1; return { alcance: a.alcance * k, cono: a.cono, dano: a.dano * (k > 1 ? 2.6 : 1) }; }
  /** Vuelo a mando: la cámara marca el rumbo; el cuerpo del dragón tarda lo suyo en obedecer. */
  vuela(dt, jug, cam) {
    if (this.lleva) { this.avanza(dt, jug); if (this.modo === 'posado') { this.lleva = null; this.modo = 'montado'; this.enTierra = true; this.d.gesto('asienta'); } this.coloca(jug); this.camara(dt, jug, cam); return; }
    if (this.trepa) { const baja = estadoMontura({ lleva: jug, desmontando: !this.trepa.sube }) === 'desmontando'; if (!this.escala(dt, jug) && baja) { this.desmonta(jug); return; } this.camara(dt, jug, cam); return; }
    if (this.enTierra) return this.pasea(dt, jug, cam);
    if (this.desp != null) { if (this.salta(dt)) { this.suelo(dt, false); this.pinta(dt, 0, jug); this.coloca(jug); this.camara(dt, jug, cam); this.vy = 10; this.vel = 7; return; } }
    this.habilita(dt); const p = this.p, D = this.d, F = D.d.vuelo, pica = this.hab > 0 && D.d.habilidad.id === 'embestida', q = !jug.quieto, k = a => q && pulsada(a); jug.yaw += ((k('izquierda') ? 1 : 0) - (k('derecha') ? 1 : 0) - (q ? touchAxes.x : 0)) * 1.15 * dt; const ri = this.rienda, ro = ri?.o; if (ri && (ri.t -= dt) <= 0) this.rienda = null; const vq = pica ? 62 : ro === 'Umbās' || ro === 'Rȳbās' ? 2.5 : ro === 'Lykirī' ? 11 : ro === 'Naejot' || ro === 'Angōs' ? F.max : k('adelante') || k('correr') || (q && touchAxes.y < -.35) ? F.max : k('atras') || (q && touchAxes.y > .35) ? 6 : F.crucero; let rum = jug.yaw; jug.borde = Math.max(0, (jug.borde ?? 0) - dt);
    // Pasado el recinto se abre el mundo entero (principal.js). Solo con un asalto a medias, que lo retiene aquí, hace falta que el dragón vuelva a la pelea.
    if (Math.hypot(p.x, p.z) > 420) { rum = Math.atan2(-p.x, -p.z); jug.yaw += dif(rum - jug.yaw) * (1 - Math.exp(-1.6 * dt)); jug.borde = 1.5; }
    this.gira(rum, F.giro, dt); this.vel = am(this.vel, vq, pica ? 4 : F.giro * .75, dt); const sube = (k('saltar') || ro === 'Sōvēs' ? F.sube : 0) - (k('agachar') ? F.sube : 0), cabeceo = k('atras') ? 0 : THREE.MathUtils.clamp(-(jug.pitch - .2) * this.vel * 1.15, pica ? -38 : -15, pica ? 30 : 12); { const g = ro === 'Angōs' ? this.garra : this.garra = null, b = g && (this.presas(jug)[0] ?? g.b); let cae = null; if (g) { /* cae sobre la presa con las garras por delante y vuelve a subir */ const L = Math.hypot(b.x - p.x, b.z - p.z), T = D.d.tam; if (g.ya) { if ((g.t += dt) > 1.6) this.garra = this.rienda = null; else cae = 12; } else { jug.yaw = Math.atan2(b.x - p.x, b.z - p.z); if (L < 90) cae = THREE.MathUtils.clamp((b.y + this.alt + 1 - p.y) * 1.6, -26, 12); if (L < 26 && !g.g) { g.g = true; D.gesto('Angōs'); } if (L < 3 * T && p.y - b.y < this.alt + 7) { g.ya = true; g.t = 0; this.son?.zarpa?.(1.4); this.alSacudir?.(V(b.x, b.y - 1, b.z), 2.4 * T, 75, 12, new Set()); } } } this.vy = cae == null ? am(this.vy, sube + cabeceo, pica ? 5 : 2.2, dt) : am(this.vy, cae, 4, dt); }
    const ox = p.x, oz = p.z; p.x += Math.sin(this.rumbo) * this.vel * dt; p.z += Math.cos(this.rumbo) * this.vel * dt; p.y += this.vy * dt; let min = -1e9; for (const s of [0, 7, 15, 24]) { const x = p.x + Math.sin(this.rumbo) * s, z = p.z + Math.cos(this.rumbo) * s; min = Math.max(min, Math.max(this.nivel(x, z), this.z.suelo(x, z, 1e4, 0)) + this.alt + 1.6 - s * .55); } if (p.y < min) { p.y = am(p.y, min, 4, dt); this.vy = Math.max(this.vy, 0); } const max = this.nivel(p.x, p.z) + 130; if (p.y > max) { p.y = am(p.y, max, 2, dt); this.vy = Math.min(0, this.vy); }
    D.pose = am(D.pose, 0, 3, dt); D.batir = am(D.batir, this.vy > 2 ? 1.7 : pica ? .15 : this.vel < 9 ? 1.8 : this.vy < -4 ? .25 : this.vel > 22 ? 1.25 : .7, 2, dt); if (this.desp != null) D.batir = 1.9; this.suelo(dt, this.vel < 9 && this.desp == null); if (D.amp > .4 && Math.floor(D.fase / 6.283) !== this.al) { this.al = Math.floor(D.fase / 6.283); this.son?.aleteo(); }
    this.resuella(dt, q && raton.izq && this.aliento > 2 && !this.ahogo);
    this.pinta(dt, THREE.MathUtils.clamp(-this.vy / Math.max(9, this.vel), -.6, .6), jug); this.coloca(jug); this.camara(dt, jug, cam); jug.recorrido += Math.hypot(p.x - ox, p.z - oz) * .1;
  }
  /** A quién se le puede echar encima: lo que ya marca el combate, de cerca a lejos. */
  presas(jug) { return (this.blancos?.() ?? []).filter(b => b.distanceTo(jug.p) < 120).sort((a, b) => a.distanceTo(this.p) - b.distanceTo(this.p)); }
  /** Dracarys desde el aire: una pasada con el vuelo de siempre, abrasando lo que tiene delante. */
  embiste(jug) {
    const q = this.ataque; if (!q) return; if (this.modo !== 'adelante' && this.modo !== 'ronda') { this.ataque = this.apunta = null; return; } const b = this.presas(jug)[0]; if (!b || q.pasa <= 0) { this.ataque = this.apunta = null; this.modo = 'ronda'; return; }
    const dx = b.x - this.p.x, dz = b.z - this.p.z, L = Math.hypot(dx, dz), fr = Math.abs(dif(Math.atan2(dx, dz) - this.rumbo)); if (this.modo === 'ronda') { q.pasa--; q.dado = false; this.modo = 'adelante'; }
    if (q.dado) { if (L > 58) { q.pasa--; q.dado = false; } } else { this.meta.set(b.x + Math.sin(this.rumbo) * 26, Math.max(b.y, this.nivel(b.x, b.z)) + 17, b.z + Math.cos(this.rumbo) * 26); if (L < 46 && fr < .7) { if (this.fuegoT <= 0) this.son?.fuego(); this.fuegoT = 1.5; this.apunta = b.clone(); q.dado = true; this.meta.set(b.x + dx / L * 75, this.nivel(b.x, b.z) + 30, b.z + dz / L * 75); } }
    if (this.fuegoT > 0 && this.apunta) this.apunta.lerp(b, .2); else this.apunta = null;
  }
  /** El suelo que cuenta: bajo Montedragón hay dos, y manda aquel sobre el que se está. */
  nivel(x, z) { const t = this.z.techado?.(x, z); if (t && this.p.y > t.techo + 1) return t.monte; return Math.max(this.z.terr.y(x, z), this.z.d.agua ?? -1e9); }
  ordena(o, jug) {
    const t = this.p.distanceTo(jug.p), quieto = this.modo === 'posado' || this.modo === 'espera'; if (this.modo === 'montado') return this.riendas(o, jug); this.oye = jug; this.d.saluda = null; if (OFICIOS.includes(this.plan?.[0]?.a)) this.plan = null; if (o !== 'Angōs') this.d.gesto(o); if (o === 'Lykirī' && this.modo !== 'montado' && this.modo !== 'hostil') { this.fuegoT = 0; this.alerta = 0; this.ataque = this.apunta = null; if (!this.aCasa() && quieto && !this.plan) this.plan = [{ a: 'duerme' }]; return ''; }
    if (quieto && this.plan && o !== 'Umbās') { if (this.plan.at(-1).a === 'fin') return ''; this.despierta(() => this.ordena(o, jug)); return ''; } if (o !== 'Dracarys')  this.vuelve = false; this.trasPosar = null; this.ataque = this.apunta = null; if (this.guarida?.ocupado === this) this.guarida.ocupado = false; switch (o) {
      case 'Dracarys': { const b = this.presas(jug)[0], l = b && this.p.distanceTo(b); if (quieto) this.plan = [{ a: 'abrasa', b: l < 58 * this.d.d.aliento.alcance ? b.clone() : null, r: jug.rumbo }]; else if (b) { this.ataque = { pasa: 1 }; this.modo = 'adelante'; this.meta.copy(b); } else { this.fuegoT = 2.4; this.son?.fuego(); } break; }
      case 'Sōvēs': this.modo = 'ronda'; this.son?.aleteo(); this.reacciona(); break;
      case 'Dohaerās': if (quieto && t < 60) { this.modo = 'posado'; this.plan = [{ a: 'acude' }]; this.reacciona(.7); break; } this.modo = 'baja'; this.trasPosar = [{ a: 'acude' }]; { const s = this.puesto(jug); if (!s) { this.modo = 'ronda'; this.trasPosar = null; return 'No encuentra sitio donde posarse. Llévalo a terreno abierto.'; } this.meta.copy(s); } this.reacciona(); break;
      case 'Lykirī': this.fuegoT = 0; this.calma = 12; break;
      case 'Angōs': { const b = this.presas(jug); if (!b.length) { this.reacciona(.8); return 'Busca a quién y no encuentra a nadie. Casi parece decepción.'; } const l = Math.hypot(b[0].x - this.p.x, b[0].z - this.p.z); if (quieto && l < 45) { this.modo = 'posado'; this.plan = [{ a: 'caza' }]; this.reacciona(1.2); break; } const s = this.sitio({ p: V(b[0].x, this.nivel(b[0].x, b[0].z), b[0].z), rumbo: Math.atan2(this.p.x - b[0].x, this.p.z - b[0].z) }); if (!s) return 'No tiene dónde caer sobre ellos. Pídele fuego.'; this.modo = 'baja'; this.meta.copy(s); this.trasPosar = [{ a: 'caza' }]; this.son?.aleteo(); this.reacciona(1.2); break; }
      case 'Rȳbās': this.fuegoT = 0; if (this.modo === 'ronda' || this.modo === 'adelante') { this.modo = 'cernido'; this.meta.set(jug.p.x - Math.sin(jug.rumbo) * -16, 0, jug.p.z - Math.cos(jug.rumbo) * -16); this.meta.y = this.nivel(this.meta.x, this.meta.z) + 17 * this.d.d.tam / 2; } this.reacciona(.6); break;
      case 'Umbās': if (this.modo === 'ronda' || this.modo === 'adelante') { this.modo = 'cernido'; this.meta.copy(this.p); } else this.modo = this.modo === 'baja' ? 'baja' : 'espera'; break;
      case 'Naejot': this.modo = 'adelante'; this.meta.set(jug.p.x + Math.sin(jug.rumbo) * 95, 0, jug.p.z + Math.cos(jug.rumbo) * 95); this.meta.y = this.nivel(this.meta.x, this.meta.z) + 32; this.son?.aleteo(); break;
    } return t > 260 ? 'Está lejos. Tardará en oírte.' : '';
  }
  /** Busca un claro llano cerca del jugador donde quepa. */
  sitio(j, dy = 14) { let m = null, mv = 1e9; for (let r = dy > 14 ? 2 : 13; r < 70; r += 5) for (let a = 0; a < 16; a++) { const g = j.rumbo + (a % 2 ? 1 : -1) * Math.ceil(a / 2) * .39, x = j.p.x + Math.sin(g) * r, z = j.p.z + Math.cos(g) * r, y = this.z.terr.y(x, z); if (y < (this.z.d.agua ?? -1e9) + .6 || Math.abs(y - j.p.y) > dy || this.z.techado?.(x, z)) continue; let ok = true, d = 0; for (let k = 0; k < 10 && ok; k++) for (const q of [3.5, 7.5]) { const X = x + Math.sin(k * .628) * q, Z = z + Math.cos(k * .628) * q; if (this.z.obra.dentro(X, Z, y + .8)) ok = false; d = Math.max(d, Math.abs(this.z.terr.y(X, Z) - y)); } const v = d * 6 + r * .25; if (ok && d < 3.4 && v < mv) { mv = v; m = V(x, y, z); } } return m; }

  /** Barre el volumen articulado del dragón entre su posición anterior y la nueva. */
  libreEnBarrido(desde, hasta, rumboInicial, rumboFinal) {
    const D = this.d;
    D.raiz.updateMatrixWorld(true);
    const bultos = D.bultos().map(([b, r]) => [b.clone(), r]);
    if (!bultos.length) return { libre:true, seguro:hasta.clone() };
    const giro = dif(rumboFinal - rumboInicial);
    const radio = Math.max(...bultos.map(([b]) => Math.hypot(b.x - hasta.x, b.z - hasta.z)));
    const distancia = desde.distanceTo(hasta);
    const pasos = Math.max(1, Math.ceil((distancia + Math.abs(giro) * radio) / .8));
    const seguro = desde.clone(), centro = V();
    for (let i = 1; i <= pasos; i++) {
      const t = i / pasos, ang = giro * (t - 1), co = Math.cos(ang), si = Math.sin(ang);
      centro.copy(desde).lerp(hasta, t);
      for (const [b, r] of bultos) {
        const x = b.x - hasta.x, z = b.z - hasta.z;
        const wx = centro.x + x * co + z * si, wz = centro.z - x * si + z * co, wy = centro.y + b.y - hasta.y;
        if (this.z.tocaVolumen(wx, wy, wz, Math.max(.04, r - .08))) return { libre:false, seguro };
      }
      seguro.copy(centro);
    }
    return { libre:true, seguro:hasta.clone() };
  }
  /** Revierte un movimiento que cruzaría un sólido; el dragón espera sin atravesar el obstáculo. */
  protegeBarrido(desde, rumboInicial, dt, jug) {
    const p = this.p, D = this.d, resultado = this.libreEnBarrido(desde, p.clone(), rumboInicial, this.rumbo);
    if (resultado.libre) {
      this.posicionSegura = p.clone(); this.rumboSeguro = this.rumbo; this.avisoBloqueo = false;
      return true;
    }
    p.copy(this.posicionSegura ?? resultado.seguro);
    this.rumbo = this.rumboSeguro ?? rumboInicial;
    D.giro = 0; this.meta.copy(p); this.vel = 0; this.vy = 0; this.fuegoT = 0;
    this.ataque = this.apunta = null; this.vuelve = false; this.modo = 'cernido';
    if (!this.avisoBloqueo) { this.avisoBloqueo = true; this.alBloquear?.(); }
    this.pinta(dt, 0, jug, false);
    return false;
  }
  avanza(dt, jug) {
    const D = this.d, R = D.raiz, p = this.p, desde = p.clone(), rumboInicial = this.rumbo; this.t += dt; this.calma = Math.max(0, (this.calma ?? 0) - dt); this.embiste(jug); let obj, vel = 17, alto = false;
    if (this.modo === 'ronda') { this.ang += dt * vel / 78; obj = V(Math.sin(this.ang) * 78 + jug.p.x * .4, this.nivel(jug.p.x, jug.p.z) + 46 + Math.sin(this.t * .3) * 8, Math.cos(this.ang) * 78 + jug.p.z * .4); } else if (this.modo === 'adelante') { obj = this.meta; if (p.distanceTo(obj) < 14) { if (this.vuelve) { this.modo = 'baja'; this.meta.copy(this.guarida.plataforma.p); } else this.modo = 'ronda'; } } else if (this.modo === 'hostil') { this.ang += dt * vel / 52; obj = V(Math.sin(this.ang) * 52 + jug.p.x * .7, this.nivel(jug.p.x, jug.p.z) + 27 + Math.sin(this.t * .5) * 5, Math.cos(this.ang) * 52 + jug.p.z * .7); } else if (this.modo === 'huye') { obj = V(p.x + Math.sin(this.rumbo) * 60, p.y + 30, p.z + Math.cos(this.rumbo) * 60); vel = 30; } else if (this.modo === 'cernido') { obj = this.meta; vel = 2; alto = true; } else if (this.modo === 'baja') { const d = Math.hypot(p.x - this.meta.x, p.z - this.meta.z); obj = V(this.meta.x, this.meta.y + Math.max(this.alt, d * .42), this.meta.z); vel = d < 2 ? 5 : Math.min(17, 4 + d * .35); alto = d < 9; if (p.distanceTo(obj) < .8) { this.modo = 'posado'; this.mira = null; this.d.pisa(1); this.golpe = 1; if (this.trasPosar) { this.plan = this.trasPosar; this.trasPosar = null; } } }
    const posado = this.modo === 'posado' || this.modo === 'espera'; if (posado) { this.enSuelo = true; this.vel = 0; D.agacha = am(D.agacha ?? 0, 0, 3.2, dt); this.suelo(dt, false); D.pose = am(D.pose, 1, 2.2, dt); D.batir = am(D.batir, .4, 3, dt); p.y = am(p.y, this.meta.y + this.alt, 5, dt); if (!this.tierra(dt) && !this.enCasa) { const r = this.fuegoT > 0 && this.mira != null ? this.mira : Math.atan2(jug.p.x - p.x, jug.p.z - p.z); this.gira(r, .7, dt); } D.giro = am(D.giro ?? 0, 0, 3, dt); if (p.distanceTo(jug.p) < 45) this.huella(); }
    else { if (this.enSuelo) { this.enSuelo = false; this.desp = 0; } if (D.duerme || D.andar || D.estira || D.amenaza) this.tierra(dt); if (this.desp != null) { if (this.salta(dt)) { this.suelo(dt, false); this.pinta(dt, 0, jug); this.protegeBarrido(desde, rumboInicial, dt, jug); this.py = p.y; return; } p.y += 7 * dt; } const cae = this.modo === 'baja' && Math.hypot(p.x - this.meta.x, p.z - this.meta.z) < 15; this.suelo(dt, cae); D.pose = am(D.pose, alto ? .35 : 0, 2, dt); const to = obj.clone().sub(p), d = to.length(); D.batir = this.desp != null ? 1.9 : am(D.batir, alto ? 1.8 : to.y > 2 ? 1.6 : to.y < -6 ? .35 : .75, 2, dt); if (!alto || d > 3) this.gira(Math.atan2(to.x, to.z), 1.25, dt); this.vel = am(this.vel, vel, 1.5, dt); if (alto) p.addScaledVector(to.divideScalar(d || 1), Math.min(d, this.vel * dt)); else { p.x += Math.sin(this.rumbo) * this.vel * dt; p.z += Math.cos(this.rumbo) * this.vel * dt; p.y += THREE.MathUtils.clamp(to.y, -9, 9) * dt; } p.y = Math.max(p.y, this.nivel(p.x, p.z) + (this.modo === 'baja' ? this.alt : 14)); }
    this.pinta(dt, posado ? 0 : THREE.MathUtils.clamp((p.y - (this.py ?? p.y)) / (dt || 1) * -.03, -.4, .4) * (alto ? 0 : 1), jug, posado); if (!posado) this.protegeBarrido(desde, rumboInicial, dt, jug); this.py = p.y;
  }
  /** Cuerpo, fauces y fuego. El fuego quema lo que encuentra: enemigos, torres y barcazas. */
  /** El punto que tienes en el centro de la vista. Con cuellos tan distintos, la llama ha de converger ahí y no salir paralela. */
  enfila(jug, m) {
    const o = jug.foco.clone(), q = V(), alc = 62 * this.d.d.aliento.alcance; o.y += 1.4; let L = alc, mejor = null, ang = .985; for (const c of this.blancos?.() ?? []) { q.copy(c).sub(o); const l = q.length(), a = q.dot(m) / (l || 1); if (l < alc + 20 && a > ang) { ang = a; mejor = c; } } if (mejor) return mejor;
    for (let l = 12; l < alc; l += 3) if (o.y + m.y * l < this.nivel(o.x + m.x * l, o.z + m.z * l) + .5) { L = l; break; } return o.addScaledVector(m, Math.max(L, 26));
  }
  pinta(dt, cab, jug, posado) {
    const D = this.d, R = D.raiz; R.rotation.set(cab - (D.freno ?? 0) * .46 * (1 - D.pose), this.rumbo, -(D.giro ?? 0) * (this.modo === 'montado' ? .6 : .8), 'YXZ'); D.ladera(dt, (x, z) => this.nivel(x, z), this.p.y - this.alt); this.fuegoT -= dt; const q = this.fuegoT > 0; this.fuego.on = D.sopla(q, dt); { /* acecha con la cabeza baja, mirando a la presa; al terminar la levanta */ const b = this.acecha; if (b) { D.ceba = true; D.saluda = Math.max(b.y - 1, this.p.y - this.alt) + 2.6 * D.d.tam; D.saludaA = b; } else if (D.ceba) { D.ceba = false; D.saluda = null; } this.acecha = null; } D.anima(dt); R.updateMatrixWorld(true); this.asiento?.riendas.tensa(null, null); const b = D.boca(), dir = V(0, posado ? -.12 : -.35, 1).applyQuaternion(D.cabeza.getWorldQuaternion(new THREE.Quaternion())); if (posado) dir.set(Math.sin(this.rumbo), .02, Math.cos(this.rumbo)); if (this.modo === 'montado') { const c = Math.cos(jug.pitch - .12), m = V(Math.sin(jug.yaw) * c, -Math.sin(jug.pitch - .12), Math.cos(jug.yaw) * c); dir.set(Math.sin(this.rumbo), 0, Math.cos(this.rumbo)); if (dir.dot(m) > .2) dir.copy(this.enfila(jug, m)).sub(b); } if (this.apunta) dir.copy(this.apunta).sub(b); dir.normalize(); this.fuego.paso(dt, b, dir, this.modo === 'montado' ? this.vel : 0, this.nivel(b.x, b.z)); if (this.fuego.on) this.alQuemar?.(b, dir, dt);
  }
  quita() { this.d.raiz.removeFromParent(); this.fuego.quita(); this.polvo.quita(); this.d.raiz.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose?.(); } }); }
  reacciona() { this.d.ruge(); }
  gira(r, v, dt) { const d = dif(r - this.rumbo), k = THREE.MathUtils.clamp(d, -v * dt, v * dt); this.rumbo += k; this.d.giro = am(this.d.giro ?? 0, THREE.MathUtils.clamp(d, -1, 1), 2, dt); }
  get alt() { return this.d.apoyo * this.d.d.tam; }
}
