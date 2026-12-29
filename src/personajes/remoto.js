// Los demás jugadores de la sala, con cuerpo de verdad: a pie, alguien de su casa; en el aire, su dragón con jinete. El estado llega diez veces por segundo y aquí se suaviza.
import * as THREE from 'three';
import { CASAS } from '../cliente/datos/casas.js';
import { recluta } from './tropas.js';
import { Dragon, DRAGONES } from '../dragones/dragon.js';
import { ensilla, sienta } from '../dragones/companero.js';
const { atan2, sin, cos, hypot: H, exp, min, max } = Math, dif = a => atan2(sin(a), cos(a)), am = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), V = new THREE.Vector3();
const sano = p => p && ['x', 'y', 'z'].every(k => Number.isFinite(p[k]));
function cartel(nombre, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.font = '700 52px "Alegreya Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(12,10,9,.85)'; g.strokeText(nombre, 256, 46, 490); g.fillStyle = color; g.fillText(nombre, 256, 46, 490);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, sizeAttenuation: false })); s.scale.set(.2, .0375, 1); s.renderOrder = 5; return s;
}
function tira(o) { o.removeFromParent(); const l = new Set(); o.traverse(n => { if (n.geometry) l.add(n.geometry); for (const m of [].concat(n.material ?? [])) l.add(m); }); for (const x of l) x.dispose(); }
class Figura {
  constructor(escena, s) { this.escena = escena; this.casa = CASAS[s.house] ? s.house : 'stark'; this.vuela = s.mode === 'flight'; this.p = new THREE.Vector3().copy(s.position); this.r = s.heading || 0; this.v = 0; this.vy = 0; this.gi = 0; this.nombre = cartel(String(s.name || 'Viajero').slice(0, 24), CASAS[this.casa].claro); escena.add(this.nombre); if (this.vuela) this.monta(DRAGONES[s.dragon] ? s.dragon : 'drogon'); this.viste(); }
  monta(id) { this.d = new Dragon(id, { detalle: .55 }); this.d.raiz.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.escena.add(this.d.raiz); this.asiento = ensilla(this.d); }
  async viste() { const y = await recluta('guardia-' + this.casa).catch(e => console.error(e)); if (!y) return; if (this.fuera) return y.quita(); this.yo = y; this.escena.add(y.raiz); y.raiz.position.copy(this.p); }
  paso(dt, s) {
    const q = s.position, x = this.p.x, y = this.p.y, z = this.p.z, k = this.vuela ? 6 : 10; if (H(q.x - x, q.y - y, q.z - z) > (this.vuela ? 900 : 25)) { this.p.copy(q); this.v = 0; } else this.p.lerp(V.copy(q), 1 - exp(-k * dt));
    const v = H(this.p.x - x, this.p.z - z) / max(dt, .001), g = dif((s.heading || 0) - this.r); this.v = am(this.v, min(v, 160), 6, dt); this.vy = am(this.vy, (this.p.y - y) / max(dt, .001), 4, dt); this.r += g * (1 - exp(-(this.vuela ? 5 : 10) * dt)); const D = this.d, yo = this.yo;
    if (D) {
      const tierra = this.v < 3 && Math.abs(this.vy) < 1; this.gi = am(this.gi, max(-1, min(1, g * 2.5)), 3, dt); D.pose = am(D.pose, tierra ? 1 : 0, 2.6, dt); D.batir = am(D.batir, tierra ? .4 : this.vy > 4 || this.v < 14 ? 1.6 : this.vy < -7 ? .15 : .75, 2.2, dt); D.giro = am(D.giro ?? 0, this.gi, 3, dt);
      D.raiz.position.copy(this.p); D.raiz.rotation.set(-atan2(this.vy, max(8, this.v)) * .8 * (1 - D.pose), this.r, -D.giro * .7 * (1 - D.pose), 'YXZ'); D.anima(dt); if (yo) { yo.anima(dt); sienta(this.asiento, D.raiz, yo); }
    } else if (yo) { yo.raiz.position.copy(this.p); yo.raiz.rotation.y = this.r; yo.vel = this.v < .25 ? 0 : min(this.v, 5.5); yo.anima(dt); }
    this.nombre.position.set(this.p.x, this.p.y + (D ? 7 * D.d.tam : 2.25), this.p.z);
  }
  quita() { this.fuera = true; this.nombre.material.map.dispose(); this.nombre.material.dispose(); this.nombre.removeFromParent(); this.yo?.quita(); if (this.d) tira(this.d.raiz); }
}
/** Reparte estados entre figuras. `vale(estado)` dice quién se ve en esta escena; quien se va o cambia de montura suelta la suya. */
export class Remotos {
  constructor(escena, vale) { this.escena = escena; this.vale = vale; this.l = new Map(); }
  paso(dt, estados) {
    for (const [id, f] of this.l) { const s = estados.get(id); if (!s || !sano(s.position) || !this.vale(s) || (s.mode === 'flight') !== f.vuela || s.name !== f.de || s.house !== f.era) { f.quita(); this.l.delete(id); } }
    for (const [id, s] of estados) { if (!sano(s.position) || !this.vale(s)) continue; let f = this.l.get(id); if (!f) { this.l.set(id, f = new Figura(this.escena, s)); f.de = s.name; f.era = s.house; } f.paso(dt, s); }
  }
  quita() { for (const f of this.l.values()) f.quita(); this.l.clear(); }
}
