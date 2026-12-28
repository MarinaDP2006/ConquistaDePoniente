// Tu dragón en la zona: vuela, se posa, espera y quema el aire cuando se lo pides en valyrio.
import * as THREE from 'three';
import { Dragon, Fuego } from './dragon.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), am = THREE.MathUtils.damp, dif = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Companero {
  constructor(id, zona, son) { this.d = new Dragon(id); this.z = zona; this.son = son; this.fuego = new Fuego(zona.escena, this.d.d.fuego); zona.escena.add(this.d.raiz); this.d.raiz.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); this.modo = 'ronda'; this.ang = 2; this.rumbo = 0; this.t = 0; this.fuegoT = 0; this.p = this.d.raiz.position.set(70, 75, -40); this.meta = V(); this.vel = 17; }
  nivel(x, z) { return Math.max(this.z.terr.y(x, z), this.z.d.agua ?? -1e9); }
  ordena(o, jug) {
    const t = this.p.distanceTo(jug.p); switch (o) {
      case 'Dracarys': this.fuegoT = 2.4; this.son?.fuego(); if (this.modo === 'posado' || this.modo === 'espera') this.mira = jug.rumbo; break;
      case 'Sōvēs': this.modo = 'ronda'; this.son?.aleteo(); this.son?.ruge(this.d.d.cuello > 1.5 ? 1.5 : 1); break;
      case 'Dohaerās': this.modo = 'baja'; { const s = this.sitio(jug); if (!s) { this.modo = 'ronda'; return 'No encuentra sitio donde posarse. Llévalo a terreno abierto.'; } this.meta.copy(s); } this.son?.ruge(1.1); break;
      case 'Lykirī': this.fuegoT = 0; this.calma = 12; break;
      case 'Umbās': if (this.modo === 'ronda' || this.modo === 'adelante') { this.modo = 'cernido'; this.meta.copy(this.p); } else this.modo = this.modo === 'baja' ? 'baja' : 'espera'; break;
      case 'Naejot': this.modo = 'adelante'; this.meta.set(jug.p.x + Math.sin(jug.rumbo) * 95, 0, jug.p.z + Math.cos(jug.rumbo) * 95); this.meta.y = this.nivel(this.meta.x, this.meta.z) + 32; this.son?.aleteo(); break;
    } return t > 260 ? 'Está lejos. Tardará en oírte.' : '';
  }
  /** Busca un claro llano cerca del jugador donde quepa. */
  sitio(j) { let m = null, mv = 1e9; for (let r = 13; r < 70; r += 5) for (let a = 0; a < 16; a++) { const g = j.rumbo + (a % 2 ? 1 : -1) * Math.ceil(a / 2) * .39, x = j.p.x + Math.sin(g) * r, z = j.p.z + Math.cos(g) * r, y = this.z.terr.y(x, z); if (y < (this.z.d.agua ?? -1e9) + .6 || Math.abs(y - j.p.y) > 14) continue; let ok = true, d = 0; for (let k = 0; k < 10 && ok; k++) for (const q of [3.5, 7.5]) { const X = x + Math.sin(k * .628) * q, Z = z + Math.cos(k * .628) * q; if (this.z.obra.dentro(X, Z, y + .8)) ok = false; d = Math.max(d, Math.abs(this.z.terr.y(X, Z) - y)); } const v = d * 6 + r * .25; if (ok && d < 3.4 && v < mv) { mv = v; m = V(x, y, z); } } return m; }
  avanza(dt, jug) {
    const D = this.d, R = D.raiz, p = this.p; this.t += dt; this.calma = Math.max(0, (this.calma ?? 0) - dt); let obj, vel = 17, alto = false;
    if (this.modo === 'ronda') { this.ang += dt * vel / 78; obj = V(Math.sin(this.ang) * 78 + jug.p.x * .4, this.nivel(jug.p.x, jug.p.z) + 46 + Math.sin(this.t * .3) * 8, Math.cos(this.ang) * 78 + jug.p.z * .4); } else if (this.modo === 'adelante') { obj = this.meta; if (p.distanceTo(obj) < 14) this.modo = 'ronda'; } else if (this.modo === 'cernido') { obj = this.meta; vel = 2; alto = true; } else if (this.modo === 'baja') { const d = Math.hypot(p.x - this.meta.x, p.z - this.meta.z); obj = V(this.meta.x, this.meta.y + Math.max(this.alt, d * .42), this.meta.z); vel = d < 2 ? 5 : Math.min(17, 4 + d * .35); alto = d < 9; if (p.distanceTo(obj) < .8) { this.modo = 'posado'; this.mira = null; } }
    const posado = this.modo === 'posado' || this.modo === 'espera'; if (posado) { D.pose = am(D.pose, 1, 2.2, dt); D.batir = am(D.batir, .4, 3, dt); p.y = am(p.y, this.meta.y + this.alt, 5, dt); const r = this.fuegoT > 0 && this.mira != null ? this.mira : Math.atan2(jug.p.x - p.x, jug.p.z - p.z); this.gira(r, .7, dt); D.giro = am(D.giro ?? 0, 0, 3, dt); }
    else { D.pose = am(D.pose, alto ? .35 : 0, 2, dt); const to = obj.clone().sub(p), d = to.length(); D.batir = am(D.batir, alto ? 1.8 : to.y > 2 ? 1.6 : .75, 2, dt); if (!alto || d > 3) this.gira(Math.atan2(to.x, to.z), 1.25, dt); this.vel = am(this.vel, vel, 1.5, dt); if (alto) p.addScaledVector(to.divideScalar(d || 1), Math.min(d, this.vel * dt)); else { p.x += Math.sin(this.rumbo) * this.vel * dt; p.z += Math.cos(this.rumbo) * this.vel * dt; p.y += THREE.MathUtils.clamp(to.y, -9, 9) * dt; } p.y = Math.max(p.y, this.nivel(p.x, p.z) + (this.modo === 'baja' ? this.alt : 14)); }
    R.rotation.set(posado ? 0 : THREE.MathUtils.clamp((p.y - (this.py ?? p.y)) / (dt || 1) * -.03, -.4, .4) * (alto ? 0 : 1), this.rumbo, -(D.giro ?? 0) * .8, 'YXZ'); this.py = p.y; this.fuegoT -= dt; const q = this.fuegoT > 0; D.fauces = am(D.fauces, q ? 1 : 0, 7, dt); this.fuego.on = q && D.fauces > .5; D.anima(dt); R.updateMatrixWorld(true); const b = D.boca(), dir = V(0, posado ? -.12 : -.35, 1).applyQuaternion(D.cabeza.getWorldQuaternion(new THREE.Quaternion())); if (posado) dir.set(Math.sin(this.rumbo), .02, Math.cos(this.rumbo)); this.fuego.paso(dt, b, dir);
  }
  gira(r, v, dt) { const d = dif(r - this.rumbo), k = THREE.MathUtils.clamp(d, -v * dt, v * dt); this.rumbo += k; this.d.giro = am(this.d.giro ?? 0, THREE.MathUtils.clamp(d, -1, 1), 2, dt); }
  get alt() { return 3.15 * this.d.d.tam; }
}
