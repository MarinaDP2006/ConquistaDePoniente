// Lo que se hace con las manos de verdad: sacar y guardar el arma de su vaina, subirse al dragón tocándolo, llevarlo de las riendas, abrir y usar lo que se alcanza, y parar un golpe poniendo la hoja delante.
import * as THREE from 'three';
import { ejecutaVirtual } from '../nucleo/entrada.js'; import { son } from '../nucleo/audio.js'; import { prefs } from './preferencias.js';
const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), tope = (v, a) => Math.max(-a, Math.min(a, v)), NT = 14;
const correa = new THREE.MeshStandardMaterial({ color: '#2c1c12', roughness: .85, side: 2 });
/** Una correa que cuelga entre dos puntos, sin crear nada en cada fotograma. */
class Correa { constructor() { const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 9), 3)); for (let i = 0; i < NT - 1; i++) for (let k = 0; k < 3; k++) { const a = i * 3 + k, b = i * 3 + (k + 1) % 3; ix.push(a, b, a + 3, b, b + 3, a + 3); } g.setIndex(ix); this.m = new THREE.Mesh(g, correa); this.m.frustumCulled = false; this.m.visible = false; }
  pon(a, b, cae) { const p = this.m.geometry.attributes.position; for (let i = 0; i < NT; i++) { const u = i / (NT - 1), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * cae, z = a.z + (b.z - a.z) * u; p.setXYZ(i * 3, x - .009, y, z); p.setXYZ(i * 3 + 1, x + .009, y, z); p.setXYZ(i * 3 + 2, x, y - .006, z); } p.needsUpdate = true; this.m.geometry.computeVertexNormals(); } }
export class Agarre {
  /** o: { c, carro, cabeza, manos, pose, mandos, yo() } — `pose[m].w` es la mano `m` (d: la del arma) en el espacio de la persona. */
  constructor(o) { Object.assign(this, o); this.cinto = new THREE.Group(); this.cinto.visible = false; this.cor = { d: new Correa(), i: new Correa() }; this.carro.add(this.cinto, this.cor.d.m, this.cor.i.m); this.rie = { d: null, i: null }; this.toca = { d: '', i: '' }; this.vv = []; this.guia = { x: 0, y: 0 }; this.torso = 0; this.sube = null; }
  /** Las vainas del personaje, en su sitio del cinto o de la espalda, colgadas de quien lleva las gafas. */
  ciñe(y) {
    if (this.de === y) return; this.de = y; this.cinto.clear(); this.vv = []; if (!y?.taller) return; y.raiz.updateWorldMatrix(true, true); const inv = y.raiz.matrixWorld.clone().invert();
    for (const o of y.taller.vainas ?? []) { const g = o.clone(true); inv.clone().multiply(o.matrixWorld).decompose(g.position, g.quaternion, g.scale); g.visible = true; g.traverse(q => { q.frustumCulled = false; }); this.cinto.add(g); this.vv.push({ de: o, g }); }
    // quien no lleva vaina a la vista tiene el arma al costado contrario, como todo el mundo
    this.puños = this.vv.length ? this.vv.map(v => v.g.position) : [new THREE.Vector3(.2, y.yCabeza - .62, .06)];
  }
  /** ¿Está la mano `m` sobre una empuñadura? */
  enVaina(m) { const w = this.pose[m].w; if (!w || !this.puños) return false; this.cinto.updateMatrix(); return this.puños.some(p => V.copy(p).applyMatrix4(this.cinto.matrix).distanceTo(w) < .23); }
  /** La mano `m` en el mundo, y si el brazo va estirado hacia fuera. */
  mundo(m, v) { const w = this.pose[m].w; if (!w) return null; return v.copy(w).applyMatrix4(this.carro.matrixWorld); }
  estirado(m) { const w = this.pose[m].w, c = this.cabeza.p; return !!w && Math.hypot(w.x - c.x, w.z - c.z) > .3; }
  /** Lo que la mano alcanza: 'vaina', 'dragon', 'cosa', 'rienda' o nada. */
  alcanza(m, est) {
    const { c } = this, k = c.campo?.combate; if (est === 'aire' || est === 'silla') { const w = this.pose[m].w, h = this.cabeza.p; return w && w.y < h.y - .12 && w.y > h.y - .85 && Math.hypot(w.x - h.x, w.z - h.z) < .75 ? 'rienda' : ''; }
    if (est !== 'pie') return ''; if (m === 'd' && !c.vuelo && k?.lucho && this.enVaina('d')) return 'vaina'; if (!this.estirado(m)) return '';
    const D = c.vuelo ? c.vuelo.cercaDelDragon() && c.vuelo.mundo.dragon : /^(Montar|Despertar)/.test(c.campo.cerca()?.txt ?? '') && c.campo.dr?.d; if (D && this.mundo(m, W) && D.bultos().some(([p, r]) => p.distanceTo(W) < r + 4 /* de pie junto a uno grande, la panza queda muy por encima de la mano */)) { const o = V.setFromMatrixPosition(this.carro.matrixWorld), q = D.raiz.position, dx = q.x - o.x, dz = q.z - o.z, L = Math.hypot(dx, dz) || 1; if (L < 3 || (dx * (W.x - o.x) + dz * (W.z - o.z)) / L > .22) return 'dragon'; }
    if (c.vuelo) return ''; const q = c.campo.cerca(); if (!q?.p || !this.mundo(m, W)) return ''; const j = c.campo.j.p, dx = q.p.x - j.x, dz = q.p.z - j.z, L = Math.hypot(dx, dz) || 1; return Math.hypot(q.p.x - W.x, q.p.z - W.z) < .5 || (dx * (W.x - j.x) + dz * (W.z - j.z)) / L > .26 ? 'cosa' : '';
  }
  /** Se acaba de cerrar la mano `m`. Devuelve si ha cogido algo: si no, el botón hace lo suyo de siempre. */
  coge(m, est) {
    const q = this.alcanza(m, est), { c } = this, k = c.campo?.combate; if (!q) return false; this.mandos.vibra(m, .6, 45);
    if (q === 'vaina') { if (k.enMano && k.activo) return true; /* con enemigos encima no se guarda */ k.empuna(!k.enMano); if (k.enMano) k.ult = 30; else { k.ult = 0; son.cuero(); } }
    else if (q === 'dragon') { if (c.vuelo) ejecutaVirtual('montar'); else ejecutaVirtual('interactuar'); }
    else if (q === 'cosa') ejecutaVirtual('interactuar');
    else { this.rie[m] = { o: this.pose[m].w.clone(), t: 0, d: 0 }; son.cuero(); }
    return true;
  }
  /** Se abre la mano. Un toque corto sin tirar de la rienda sigue siendo el botón de siempre: devuelve que toca hacerlo. */
  suelta(m) { const r = this.rie[m]; this.rie[m] = null; return !!r && r.t < .3 && r.d < .05; }
  sueltaTodo() { this.rie.d = this.rie.i = null; this.guia.x = this.guia.y = 0; this.alza(0); if (this.para) { this.para = false; this.mandos.guarda(false); } }
  alza(n) { if (n === (this.alz ?? 0)) return; if (this.alz) this.mandos.lleva(this.alz > 0 ? 'saltar' : 'agachar', false); this.alz = n; if (n) this.mandos.lleva(n > 0 ? 'saltar' : 'agachar', true); }
  avanza(dt, est, primera) {
    const { c, pose, cabeza } = this, y = this.yo(), k = c.campo?.combate, pie = est === 'pie', monta = est === 'aire' || est === 'silla'; if (est === 'menu') { this.sueltaTodo(); this.cinto.visible = this.cor.d.m.visible = this.cor.i.m.visible = false; return; }
    this.ciñe(primera && y?.h ? y : null); // la cintura gira detrás de la cabeza, no con ella
    const g = Math.atan2(Math.sin(cabeza.yaw - this.torso), Math.cos(cabeza.yaw - this.torso)); if (Math.abs(g) > .45) this.torso += (g - Math.sign(g) * .45); this.torso += g * (1 - Math.exp(-1.2 * dt)); if (y?.yCabeza) { this.cinto.position.set(cabeza.p.x, cabeza.p.y - y.yCabeza - .04, cabeza.p.z).addScaledVector(V.set(0, 0, 1).applyAxisAngle(Y, this.torso), .06); this.cinto.rotation.y = this.torso + Math.PI; } this.cinto.visible = pie && primera;
    for (const v of this.vv) { let n = 0; const vis = []; v.de.traverse(o => vis.push(o.visible)); v.g.traverse(o => { o.visible = vis[n++]; }); }
    // un toque en la palma al llegar a algo que se puede coger
    for (const m of ['d', 'i']) { const q = pose[m].w && !this.rie[m] ? this.alcanza(m, est) : ''; if (q && q !== this.toca[m] && q !== 'rienda') this.mandos.vibra(m, .22, 25); this.toca[m] = q; }
    // las riendas: a un lado vira, adelante corre, arriba sube y abajo baja
    let n = 0, x = 0, z = 0, h = 0; for (const m of ['d', 'i']) { const r = this.rie[m]; if (!r || !pose[m].w) continue; if (!monta) { this.rie[m] = null; continue; } r.t += dt; V.copy(pose[m].w).sub(r.o); r.d = Math.max(r.d, V.length()); V.applyAxisAngle(Y, -this.torso); n++; x += V.x; z += V.z; h += V.y; }
    const suave = v => { const a = Math.abs(v) - .035; return a <= 0 ? 0 : tope(Math.sign(v) * a / .15, 1); }; this.guia.x = n ? suave(x / n) : 0; this.guia.y = n ? suave(z / n) : 0; this.alza(n && Math.abs(h / n) > (this.alz ? .07 : .12) ? Math.sign(h) : 0);
    const S = V.set(0, -.62, -1.25).applyAxisAngle(Y, c.vuelo ? -c.vuelo.yawCam : -(c.campo?.j.miraVR ?? 0)).add(cabeza.p).clone(); for (const m of ['d', 'i']) { const co = this.cor[m]; co.m.visible = primera && monta && !!this.rie[m]; if (co.m.visible) co.pon(pose[m].w, W.copy(S).addScaledVector(V.set(1, 0, 0).applyAxisAngle(Y, this.torso), (m === 'd') !== prefs.zurdo ? .16 : -.16), .07); }
    // parar: el escudo por delante del pecho, o la hoja cruzada
    if (pie && primera && k?.lucho && (k.enMano || k.activo)) { const e = this.manos[prefs.zurdo ? 'd' : 'i'].de?.name === 'escudo' && pose.i.w, a = V.set(0, 0, -1).applyAxisAngle(Y, this.torso), del = w => (w.x - cabeza.p.x) * a.x + (w.z - cabeza.p.z) * a.z, si = !!(e && e.y > cabeza.p.y - .42 && del(e) > .24) || !!(pose.d.w && pose.d.q && pose.d.v < 1.1 && pose.d.w.y > cabeza.p.y - .4 && del(pose.d.w) > .24 && Math.abs(W.set(0, 0, -1).applyQuaternion(pose.d.q).dot(V.set(1, 0, 0).applyAxisAngle(Y, this.torso))) > .62); if (si !== !!this.para) { this.para = si; this.mandos.guarda(si); if (si) this.mandos.vibra('d', .25, 30); } } else if (this.para) { this.para = false; this.mandos.guarda(false); }
  }
}
