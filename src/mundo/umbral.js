// Puertas que se abren. La cantería lleva la hoja fundida en el muro; cuando alguien cruza se pone encima un hueco oscuro y una hoja de verdad que gira sobre sus goznes.
import * as THREE from 'three';
import { materia } from '../cliente/nucleo/texturas.js';
import { son } from '../cliente/nucleo/audio.js';
const { sin, cos, min, max, PI } = Math, suave = t => t * t * (3 - 2 * t); let madera, herraje, hueco, clavo;
function telas() { if (madera) return; madera = new THREE.MeshStandardMaterial({ ...materia('tablas'), color: '#7a5f44', roughness: .9, metalness: 0 }); herraje = new THREE.MeshStandardMaterial({ color: '#3a3b3e', roughness: .5, metalness: .8 }); const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), d = g.createRadialGradient(32, 92, 4, 32, 84, 74); d.addColorStop(0, '#5a3316'); d.addColorStop(.45, '#22130a'); d.addColorStop(1, '#070504'); g.fillStyle = d; g.fillRect(0, 0, 64, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; hueco = new THREE.MeshBasicMaterial({ map: t }); clavo = new THREE.SphereGeometry(.035, 8, 6); for (const m of [madera, herraje, hueco]) m.userData.fijo = true; }
/** ¿Tiene hoja que abrir? Cuevas y criptas son bocas de piedra. */
export const conHoja = q => ['casa', 'sala', 'salon', 'torre'].includes(q.tipo) && q.desde !== 'alto';
export class Hojas {
  /** `oye(p)` dice a qué volumen y de qué lado te llega un ruido hecho en `p`. */
  constructor(escena, oye) { this.escena = escena; this.oye = oye; this.l = new Map(); }
  /** Abre (o cierra) la puerta `q`; la promesa se cumple con la hoja en su sitio. */
  mueve(q, abre = true, T = .85) {
    if (!conHoja(q)) return Promise.resolve(false); telas(); let d = this.l.get(q); if (!d) this.l.set(q, d = this.talla(q)); d.abre = abre; d.T = T; d.cierra = 0; son.puerta(abre ? 'abre' : 'cierra', 'madera', this.oye?.(q.p)); d.fin?.(true); return new Promise(r => { d.fin = r; });
  }
  /** Alguien del lugar entra o sale: se abre y se cierra sola. */
  cruza(q) { if (!conHoja(q) || this.l.has(q)) return; this.mueve(q, true, .6); this.l.get(q).cierra = 1.1; }
  talla(q) {
    const torre = !!q.torre, gr = torre ? (q.tipo === 'salon' ? 1.5 : 1) : q.w > 12 ? 1.5 : 1, w = (torre ? 1.35 : 1.5) * gr, h = (torre ? 2.35 : 2.6) * gr, atras = torre ? .84 : .77, g = new THREE.Group(), c = cos(q.ry), s = sin(q.ry); g.position.set(q.x - s * atras, q.y - .1, q.z - c * atras); g.rotation.y = q.ry; g.name = 'umbral';
    const ho = new THREE.Mesh(new THREE.PlaneGeometry(w, h), hueco); ho.position.set(0, h / 2, 0); const eje = new THREE.Group(); eje.position.set(-w / 2, 0, .04); const mete = (geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; eje.add(k); }; const n = 5; for (let i = 0; i < n; i++) mete(new THREE.BoxGeometry(w / n - .012, h, .08), madera, w * (i + .5) / n, h / 2, 0); for (const k of [.2, .76]) { mete(new THREE.BoxGeometry(w * .94, .1 * gr, .115), herraje, w * .48, h * k, 0); for (let i = 0; i < 4; i++) mete(clavo, herraje, w * (.14 + i * .24), h * k, .06); } mete(new THREE.TorusGeometry(.09 * gr, .016, 6, 16), herraje, w * .86, h * .46, .08); g.add(ho, eje); this.escena.add(g); return { g, eje, u: 0, abre: true, T: .85 };
  }
  /** Al volver a la calle, lo que quedó abierto se cierra. */
  cierra() { for (const [q, d] of this.l) if (d.abre) this.mueve(q, false, .7); }
  avanza(dt) { for (const [q, d] of this.l) { const v = dt / d.T; d.u = d.abre ? min(1, d.u + v) : max(0, d.u - v); d.eje.rotation.y = -suave(d.u) * PI * .58; const ya = d.abre ? d.u >= 1 : d.u <= 0; if (ya && d.fin) { d.fin(true); d.fin = null; } if (ya && d.abre && d.cierra > 0 && (d.cierra -= dt) <= 0) this.mueve(q, false, .7); if (ya && !d.abre) { d.g.removeFromParent(); d.g.traverse(o => { if (o.isMesh && o.geometry !== clavo) o.geometry.dispose(); }); this.l.delete(q); } } }
}
