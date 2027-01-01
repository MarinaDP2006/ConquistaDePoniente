// Reflejo plano del agua: la escena se dibuja otra vez del revés, vista desde debajo de la superficie, y las olas lo rompen.
// Cuesta casi otro fotograma, así que solo va donde el equipo sobra; en lo demás el agua refleja el cielo, como siempre.
import * as THREE from 'three';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { fx } from './nivel.js';
const P = new THREE.Plane(), Q = new THREE.Vector4(), C = new THREE.Vector4(), V = new THREE.Vector3(), M = new THREE.Matrix4(), F = new THREE.Frustum(), B = new THREE.Vector2(), R = new THREE.Matrix4();
export class Espejo {
  constructor(escena, mar) { this.e = escena; this.mar = mar; this.nivel = mar.position.y; this.u = mar.material.userData.u; this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.rt = null; this.n = 0; }
  quiere() { return !fx.corto && (ajustes.reflejos === 'si' || ajustes.reflejos !== 'no' && fx.nivel === 'alta'); }
  pinta(r, cam) {
    const u = this.u; if (r.xr.isPresenting || !this.quiere()) { u.uRe.value = 0; return; } cam.updateMatrixWorld(); const y = cam.matrixWorld.elements[13]; if (y < this.nivel + .3 || y > this.nivel + 220) { u.uRe.value = 0; return; }
    r.getDrawingBufferSize(B); const w = Math.max(64, B.x >> 1), h = Math.max(64, B.y >> 1); if (!this.rt) this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); else if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    // la cámara, reflejada en la superficie; el eje X también se vuelve para que las caras sigan mirando hacia fuera
    const c = this.cam; R.set(1, 0, 0, 0, 0, -1, 0, 2 * this.nivel, 0, 0, 1, 0, 0, 0, 0, 1); c.matrixWorld.multiplyMatrices(R, cam.matrixWorld).multiply(M.makeScale(1, -1, 1)); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(cam.projectionMatrix); c.near = cam.near; c.far = cam.far; c.layers.mask = cam.layers.mask;
    u.uMr.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // lo que está bajo el agua no se refleja: el plano cercano se inclina hasta la superficie
    P.set(V.set(0, 1, 0), -this.nivel + .06).applyMatrix4(c.matrixWorldInverse); C.set(P.normal.x, P.normal.y, P.normal.z, P.constant); const p = c.projectionMatrix.elements; Q.set((Math.sign(C.x) + p[8]) / p[0], (Math.sign(C.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); C.multiplyScalar(2 / C.dot(Q)); p[2] = C.x; p[6] = C.y; p[10] = C.z + 1; p[14] = C.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const fuera = []; this.e.traverseVisible(o => { if (o.isPoints || o.isSkinnedMesh && !o.castShadow || o.userData.sinReflejo) fuera.push(o); }); fuera.push(this.mar); for (const o of fuera) o.visible = false;
    const antes = r.getRenderTarget(), so = r.shadowMap.autoUpdate, au = this.e.matrixWorldAutoUpdate; r.shadowMap.autoUpdate = false; try { r.setRenderTarget(this.rt); r.clear(); r.render(this.e, c); } finally { r.setRenderTarget(antes); r.shadowMap.autoUpdate = so; this.e.matrixWorldAutoUpdate = au; for (const o of fuera) o.visible = true; }
    u.tRe.value = this.rt.texture; u.uRe.value = 1;
  }
  suelta() { this.rt?.dispose(); }
}
