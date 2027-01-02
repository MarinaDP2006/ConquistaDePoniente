// El Muro: hielo de costa a costa, no un pedazo detrás de Castillo Negro. Lo ven igual quien vuela por el reino y quien está al pie, en el patio de la Guardia.
// De lejos cada lienzo es un bloque de doce triángulos; a los cuarenta de al lado se les ve la cara quebrada.
import * as THREE from 'three';
import { NODOS } from './geografia.js';
import { mapToWorld } from './mundo-vuelo.js';
import { materia } from '../cliente/nucleo/texturas.js';
const CN = NODOS.find(n => n.id === 'castillonegro'), O = mapToWorld(CN.x, CN.y), PASO = 44, CERCA = 44, H = 214;
/** Eje del hielo y medio grueso, en metros del reino; y de dónde a dónde va: se mete en el agua por las dos puntas. */
export const MURO = { z: O.z - 84, g: 17, x0: mapToWorld(434.5, 0).x, x1: mapToWorld(614.5, 0).x, base: -14 };
const I0 = Math.floor((MURO.x0 - O.x) / PASO), I1 = Math.ceil((MURO.x1 - O.x) / PASO), azar = i => { const s = Math.sin(i * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
/** Cota del adarve sobre ese punto: sube y baja un poco, sin escalones de risa. */
export const adarve = x => { const i = Math.round((x - O.x) / PASO); return 200 + 3.5 * Math.sin(i * .41) + 2.5 * azar(i); };
/** ¿Está dentro del hielo? `m` de margen. */
export const enMuro = (x, z, m = 0) => Math.abs(z - MURO.z) < MURO.g + m && x > MURO.x0 - 22 - m && x < MURO.x1 + 22 + m;
function lienzo(fino) {
  const nx = fino ? 10 : 1, ny = fino ? 26 : 1, g = new THREE.BoxGeometry(PASO + .3, H, MURO.g * 2, nx, ny, 1).translate(0, H / 2, 0), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, c = new Float32Array(p.count * 3), E = 24;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), cara = Math.abs(n.getZ(i)) > .5, techo = n.getY(i) > .5, s = Math.sign(z); uv.setXY(i, x / E, (techo ? z : y) / E);
    // se ensancha hacia abajo; y en la cara, lascas y canalones que en los bordes del lienzo valen cero para que casen
    const borde = Math.cos(x / PASO * Math.PI) ** .5 || 0, q = fino ? borde * ((Math.sin(x * .55 + y * .021) * 1.1 + Math.sin(x * 1.23 + 2 + y * .043) * .7) + Math.sin(y * .31 + x * .2) * .55 - Math.max(0, Math.sin(y * .083 + 1)) * .9) : 0;
    p.setZ(i, z + s * (5.5 * (1 - y / H) ** 2 + (cara && y < H - 1 ? q : 0)));
    const k = techo ? 1.25 : .72 + .36 * (y / H) + (fino ? q * .07 : 0); c[i * 3] = k * (techo ? 1 : .9); c[i * 3 + 1] = k * (techo ? 1 : .97); c[i * 3 + 2] = k * 1.04;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
export class Muro {
  /** `o`: dónde cae Castillo Negro en la escena. En el reino, en su sitio; en su propia plaza, en el centro. */
  constructor(escena, o = O) {
    this.o = o; const n = I1 - I0 + 1, m = this.mat = new THREE.MeshStandardMaterial({ ...materia('roca'), color: '#c4dcea', vertexColors: true, roughness: .42, metalness: 0, emissive: '#1d3a4c', emissiveIntensity: .3 }); m.normalScale?.setScalar(1.5);
    this.lejos = new THREE.InstancedMesh(lienzo(false), m, n); this.cerca = new THREE.InstancedMesh(lienzo(true), m, CERCA); this.g = new THREE.Group(); this.g.name = 'El_Muro'; this.g.position.set(o.x, 0, o.z - 84); this.g.add(this.lejos, this.cerca);
    for (const q of [this.lejos, this.cerca]) { q.frustumCulled = false; q.receiveShadow = true; } this.cerca.castShadow = true; this.lejos.name = 'muro lejos'; this.cerca.name = 'muro cerca'; escena.add(this.g); this.c = null; this.avanza({ x: o.x });
  }
  avanza(p) {
    const c = Math.max(I0, Math.min(I1, Math.round((p.x - this.o.x) / PASO))); if (this.c !== null && Math.abs(c - this.c) < 6) return; this.c = c; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(); let a = 0, b = 0;
    for (let i = I0; i <= I1; i++) { const x = i * PASO, f = adarve(x + O.x) - MURO.base; M.compose(P.set(x, MURO.base, 0), Q, E.set(1, f / H, 1)); if (Math.abs(i - c) < CERCA / 2 - .5 && b < CERCA) this.cerca.setMatrixAt(b++, M); else this.lejos.setMatrixAt(a++, M); }
    this.lejos.count = a; this.cerca.count = b; this.lejos.instanceMatrix.needsUpdate = this.cerca.instanceMatrix.needsUpdate = true; this.g.updateMatrixWorld(true);
  }
  /** ¿Choca con el hielo un cuerpo de radio `r` y media altura `alto`? */
  toca(x, y, z, r, alto = 0) { return enMuro(x, z, r) && y - alto < adarve(x); }
  quita() { this.g.removeFromParent(); this.lejos.geometry.dispose(); this.cerca.geometry.dispose(); this.lejos.dispose(); this.cerca.dispose(); this.mat.dispose(); }
}
