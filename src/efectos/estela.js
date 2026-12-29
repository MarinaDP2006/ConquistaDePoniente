// El rastro que deja una hoja al cortar el aire: una cinta corta y tenue entre la guarda y la punta. No es magia, es velocidad.
import * as THREE from 'three';
const N = 14, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Box3();
export class Estela {
  constructor(escena, arma) {
    arma.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(arma.matrixWorld).invert(); C.makeEmpty(); arma.traverse(o => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); C.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); }); this.arma = arma; this.alto = C.max.y; this.l = [];
    const g = this.g = new THREE.BufferGeometry(), ix = []; for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('k', new THREE.BufferAttribute(new Float32Array(N * 4), 2)); g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 k;varying vec2 q;void main(){q=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;void main(){float a=q.x*q.x*smoothstep(.15,1.,q.y)*.2;gl_FragColor=vec4(vec3(.82,.9,1.)*a,a);}' })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 3; escena.add(this.m);
  }
  paso(dt, activa) {
    for (const p of this.l) p.t -= dt * 5.5; this.l = this.l.filter(p => p.t > 0); if (activa) { this.arma.localToWorld(A.set(0, this.alto * .35, 0)); this.arma.localToWorld(B.set(0, this.alto, 0)); this.l.unshift({ a: A.clone(), b: B.clone(), t: 1 }); if (this.l.length > N) this.l.length = N; }
    this.m.visible = this.l.length > 2; if (!this.m.visible) return; const P = this.g.attributes.position, K = this.g.attributes.k; for (let i = 0; i < N; i++) { const p = this.l[Math.min(i, this.l.length - 1)], t = i < this.l.length ? p.t : 0; P.setXYZ(i * 2, p.a.x, p.a.y, p.a.z); P.setXYZ(i * 2 + 1, p.b.x, p.b.y, p.b.z); K.setXY(i * 2, t, 0); K.setXY(i * 2 + 1, t, 1); } P.needsUpdate = K.needsUpdate = true;
  }
  quita() { this.m.removeFromParent(); this.g.dispose(); this.m.material.dispose(); }
}
