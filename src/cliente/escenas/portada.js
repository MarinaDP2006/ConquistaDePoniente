// Portada: Rocadragón al anochecer y un dragón que no paga alquiler.
import * as THREE from 'three';
import { Zona } from '../../mundo/zona.js';
import { Companero } from '../../dragones/companero.js';
import { ajustes } from '../nucleo/ajustes.js';
export class Portada {
  async carga(r, avance) { const z = this.z = new Zona('rocadragon'); await z.carga(r, { ...ajustes }, avance); this.escena = z.escena; this.sol = z.cielo.sol; this.dr = new Companero('drogon', z, null); this.jug = { p: new THREE.Vector3(-6, z.terr.y(-6, 20) + 6, 24), rumbo: 0 }; this.t = 0; this.dr.p.set(30, 78, 40); this.dr.ang = .6; return this; }
  avanza(dt, cam) { if (!ajustes.reducir) this.t += dt; const a = .34 + Math.sin(this.t * .035) * .3, R = 118; cam.position.set(Math.sin(a) * R - 14, 40 + Math.sin(this.t * .05) * 5, Math.cos(a) * R); cam.lookAt(-30, 44, -26); if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix(); } this.dr.avanza(dt, this.jug); this.z.avanza(dt, new THREE.Vector3(0, 17, 10), cam, 95); if (this.t > 9 && !(Math.floor(this.t) % 23) && this.dr.fuegoT < -4) this.dr.fuegoT = 2; }
  suelta() { this.z.suelta(); }
}
