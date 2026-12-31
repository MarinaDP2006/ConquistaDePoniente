// Lo que se hace con las manos de verdad: sacar y guardar el arma de su vaina, subirse al dragón tocándolo, llevarlo de las riendas, abrir y usar lo que se alcanza, y parar un golpe poniendo la hoja delante.
import * as THREE from 'three';
import { ejecutaVirtual } from '../nucleo/entrada.js'; import { son } from '../nucleo/audio.js'; import { prefs } from './preferencias.js'; import { hastaPiel } from '../../dragones/caricia.js';
const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), tope = (v, a) => Math.max(-a, Math.min(a, v));
export class Agarre {
  /** o: { c, carro, cabeza, manos, pose, mandos, yo() } — `pose[m].w` es la mano `m` (d: la del arma) en el espacio de la persona. */
  constructor(o) { Object.assign(this, o); this.cinto = new THREE.Group(); this.cinto.visible = false; this.carro.add(this.cinto); this.puñoVR = { d: new THREE.Vector3(), i: new THREE.Vector3() }; this.rie = { d: null, i: null }; this.toca = { d: '', i: '' }; this.vv = []; this.guia = { x: 0, y: 0, z: 0 }; this.torso = 0; this.sube = null; }
  /** Las vainas del personaje, en su sitio del cinto o de la espalda, colgadas de quien lleva las gafas. */
  ciñe(y) {
    if (this.de === y) return; this.de = y; this.cinto.clear(); this.vv = []; if (!y?.taller) return; y.raiz.updateWorldMatrix(true, true); const inv = y.raiz.matrixWorld.clone().invert();
    for (const o of y.taller.vainas ?? []) { const g = o.clone(true); const c = y.colgadas?.find(c => c.o === o) /* montando va en la silla: aquí, donde la llevaría de pie */; inv.clone().multiply(c ? new THREE.Matrix4().compose(c.p, c.q, c.s).premultiply(c.de.matrixWorld) : o.matrixWorld).decompose(g.position, g.quaternion, g.scale); g.visible = true; g.traverse(q => { q.frustumCulled = false; }); this.cinto.add(g); this.vv.push({ de: o, g }); }
    // quien no lleva vaina a la vista tiene el arma al costado contrario, como todo el mundo
    this.puños = this.vv.length ? this.vv.map(v => v.g.position) : [new THREE.Vector3(.2, y.yCabeza - .62, .06)];
  }
  /** ¿Está la mano `m` sobre una empuñadura? */
  enVaina(m) { const w = this.pose[m].w; if (!w || !this.puños) return false; this.cinto.updateMatrix(); return this.puños.some(p => V.copy(p).applyMatrix4(this.cinto.matrix).distanceTo(w) < .23); }
  /** La mano `m` en el mundo, y si el brazo va estirado hacia fuera. */
  mundo(m, v) { const w = this.pose[m].w; if (!w) return null; return v.copy(w).applyMatrix4(this.carro.matrixWorld); }
  estirado(m) { const w = this.pose[m].w, c = this.cabeza.p; return !!w && Math.hypot(w.x - c.x, w.z - c.z) > .3; }
  /** Con la cabeza del dragón abajo, la palma en su morro: entorna los ojos, gruñe bajo y se le nota respirar en la mano. */
  acaricia(dt, pie) {
    const { c } = this, fiera = c.vuelo?.canibal.manso /* el Caníbal, vencido y con la cabeza baja */, D = pie ? c.vuelo ? fiera || c.vuelo.mundo.dragon : c.campo?.dr?.d : null; let toca = false;
    if (D && D.sa > .6) for (const m of ['d', 'i']) if (this.mundo(m, W) && (D.hastaMorro(W) < .18 || D.hastaMorro(W) < 1.2 && hastaPiel(D, W) < .11 /* la piel de verdad, con sus bultos */)) { toca = true; if (!this.mimando) son.gruñe(D.d.voz); this.latido = (this.latido ?? 0) - dt; if (this.latido <= 0) { this.latido = .42; this.mandos.vibra(m, .16, 190); } }
    // con la mano cerca deja la cabeza quieta: si no, la gira para mirarte y se te escapa de la palma
    const cerca = toca || !!D && D.sa > .6 && ['d', 'i'].some(m => this.mundo(m, W) && D.hastaMorro(W) < (this.calma ? .8 : .6)); if (this.calma && (this.calma !== D || !cerca)) { this.calma.palma = false; this.calma = null; } if (cerca) { this.calma = D; D.palma = true; }
    if (this.mima && this.mima !== D) this.mima.mimo = 0; this.mima = D; if (D) D.mimo = toca ? 1 : 0; this.mimando = toca; if (fiera) c.vuelo.canibal.palma(toca, dt);
  }
  /** Lo que la mano alcanza: 'vaina', 'dragon', 'cosa', 'rienda' o nada. */
  alcanza(m, est) {
    const { c } = this, k = c.campo?.combate; if (est === 'aire' || est === 'silla') { const w = this.pose[m].w, h = this.cabeza.p; return w && w.y < h.y - .12 && w.y > h.y - .85 && Math.hypot(w.x - h.x, w.z - h.z) < .75 ? 'rienda' : ''; }
    if (est !== 'pie') return ''; if (m === 'd' && !c.vuelo && k?.lucho && this.enVaina('d')) return 'vaina'; if (!this.estirado(m)) return '';
    const D = c.vuelo ? c.vuelo.cercaDelDragon() && c.vuelo.mundo.dragon : /^(Montar|Despertar)/.test(c.campo.cerca()?.txt ?? '') && c.campo.dr?.d; if (D && this.mundo(m, W) && D.bultos().some(([p, r]) => p.distanceTo(W) < r + 4 /* de pie junto a uno grande, la panza queda muy por encima de la mano */)) { const o = V.setFromMatrixPosition(this.carro.matrixWorld), q = D.raiz.position, dx = q.x - o.x, dz = q.z - o.z, L = Math.hypot(dx, dz) || 1; if (L < 3 || (dx * (W.x - o.x) + dz * (W.z - o.z)) / L > .22) return 'dragon'; }
    if (c.vuelo) return ''; const q = c.campo.cerca(); if (!q?.p || !this.mundo(m, W)) return ''; const j = c.campo.j.p, dx = q.p.x - j.x, dz = q.p.z - j.z, L = Math.hypot(dx, dz) || 1; return Math.hypot(q.p.x - W.x, q.p.z - W.z) < .5 || (dx * (W.x - j.x) + dz * (W.z - j.z)) / L > .26 ? 'cosa' : '';
  }
  /** Se acaba de cerrar la mano `m`. Devuelve si ha cogido algo. */
  coge(m, est) {
    const q = this.alcanza(m, est), { c } = this, k = c.campo?.combate; if (!q) return false; this.mandos.vibra(m, .6, 45);
    if (q === 'vaina') { if (k.enMano && k.activo) return true; /* con enemigos encima no se guarda */ k.empuna(!k.enMano); if (k.enMano) k.ult = 30; else { k.ult = 0; son.cuero(); } }
    else if (q === 'dragon') { if (c.vuelo) ejecutaVirtual('montar'); else ejecutaVirtual('interactuar'); }
    else if (q === 'cosa') ejecutaVirtual('interactuar');
    else { this.rie[m] = { o: this.pose[m].w.clone(), t: 0, d: 0 }; son.cuero(); }
    return true;
  }
  /** Se abre la mano. */
  suelta(m) { this.rie[m] = null; }
  sueltaTodo() { this.rie.d = this.rie.i = null; this.guia.x = this.guia.y = this.guia.z = 0; this.alza(0); if (this.para) { this.para = false; this.mandos.guarda(false); } }
  alza(n) { if (n === (this.alz ?? 0)) return; if (this.alz) this.mandos.lleva(this.alz > 0 ? 'saltar' : 'agachar', false); this.alz = n; if (n) this.mandos.lleva(n > 0 ? 'saltar' : 'agachar', true); }
  avanza(dt, est, primera) {
    const { c, pose, cabeza } = this, y = this.yo(), k = c.campo?.combate, pie = est === 'pie', monta = est === 'aire' || est === 'silla'; if (est === 'menu') { this.sueltaTodo(); this.acaricia(dt, false); this.cinto.visible = false; return; }
    this.acaricia(dt, pie && primera);
    this.ciñe(primera && y?.h ? y : null); // la cintura gira detrás de la cabeza, no con ella
    const g = Math.atan2(Math.sin(cabeza.yaw - this.torso), Math.cos(cabeza.yaw - this.torso)); if (Math.abs(g) > .45) this.torso += (g - Math.sign(g) * .45); this.torso += g * (1 - Math.exp(-1.2 * dt)); if (y?.yCabeza) { this.cinto.position.set(cabeza.p.x, cabeza.p.y - y.yCabeza - .04, cabeza.p.z).addScaledVector(V.set(0, 0, 1).applyAxisAngle(Y, this.torso), .06); this.cinto.rotation.y = this.torso + Math.PI; } this.cinto.visible = pie && primera;
    for (const v of this.vv) { let n = 0; const vis = []; v.de.traverse(o => vis.push(o.visible)); v.g.traverse(o => { o.visible = vis[n++]; }); }
    // un toque en la palma al llegar a algo que se puede coger
    for (const m of ['d', 'i']) { const q = pose[m].w && !this.rie[m] ? this.alcanza(m, est) : ''; if (q && q !== this.toca[m] && q !== 'rienda') this.mandos.vibra(m, .22, 25); this.toca[m] = q; }
    // las riendas: a un lado vira, adelante corre, arriba sube y abajo baja
    let n = 0, x = 0, z = 0, h = 0; for (const m of ['d', 'i']) { const r = this.rie[m]; if (!r || !pose[m].w) continue; if (!monta) { this.rie[m] = null; continue; } r.t += dt; V.copy(pose[m].w).sub(r.o); r.d = Math.max(r.d, V.length()); V.applyAxisAngle(Y, -this.torso); n++; x += V.x; z += V.z; h += V.y; }
    const mo = c.vuelo ? c.vuelo.aCaballo ? c.vuelo.corcel : null : c.campo?.j.monta; this.timon = est === 'silla' && mo?.tipo === 'barco' && n > 0; // en cubierta lo que se agarra es la caña del timón: a cada cuarto de vuelta la madera se nota en la palma
    const suave = v => { const a = Math.abs(v) - .035; return a <= 0 ? 0 : tope(Math.sign(v) * a / .15, 1); }; this.guia.x = n ? suave(x / n) : 0; this.guia.y = n ? suave(z / n) : 0; { const a = n ? h / n : 0; this.guia.z = est === 'aire' && Math.abs(a) > .05 ? tope(Math.sign(a) * (Math.abs(a) - .05) / .17, 1) : 0; this.alza(est === 'silla' && !this.timon && Math.abs(a) > (this.alz ? .07 : .12) ? Math.sign(a) : 0); }
    if (this.timon) { const p = Math.round(this.guia.x * 4); if (p !== (this.punto ?? 0)) { this.punto = p; for (const m of ['d', 'i']) if (this.rie[m]) this.mandos.vibra(m, .3, 30); } } else this.punto = 0;
    // las riendas del dragón van a las manos de verdad; la que no se coge descansa en su asa del pomo
    const R = (mo && mo.tipo ? mo.c?.asiento /* el barco no lleva riendas, y las del dragón no pintan nada en cubierta */ : c.vuelo?.asiento ?? c.campo?.dr?.asiento)?.riendas; if (this.riV && this.riV !== R) this.riV.manos = null; this.riV = R; if (R) { if (primera && monta) { const o = R.manos ?? (R.manos = { d: null, i: null }); for (const m of ['d', 'i']) o[(m === 'd') !== prefs.zurdo ? 'd' : 'i'] = this.rie[m] ? this.mundo(m, this.puñoVR[m]) : null; R.tensa(null, null); /* con la mano de este mismo cuadro: a treinta metros por segundo, uno de retraso se nota */ } else R.manos = null; }
    // parar: el escudo por delante del pecho, o la hoja cruzada
    if (pie && primera && k?.lucho && (k.enMano || k.activo)) { const e = this.manos[prefs.zurdo ? 'd' : 'i'].de?.name === 'escudo' && pose.i.w, a = V.set(0, 0, -1).applyAxisAngle(Y, this.torso), del = w => (w.x - cabeza.p.x) * a.x + (w.z - cabeza.p.z) * a.z, si = !!(e && e.y > cabeza.p.y - .42 && del(e) > .24) || !!(pose.d.w && pose.d.q && pose.d.v < 1.1 && pose.d.w.y > cabeza.p.y - .4 && del(pose.d.w) > .24 && Math.abs(W.set(0, 0, -1).applyQuaternion(pose.d.q).dot(V.set(1, 0, 0).applyAxisAngle(Y, this.torso))) > .62); if (si !== !!this.para) { this.para = si; this.mandos.guarda(si); if (si) this.mandos.vibra('d', .25, 30); } } else if (this.para) { this.para = false; this.mandos.guarda(false); }
  }
}
