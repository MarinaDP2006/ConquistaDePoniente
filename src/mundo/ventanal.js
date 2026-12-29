// Ventanas de verdad: lo que se ve por ellas es la calle, desde el sitio exacto del edificio donde estás y con su gente andando.
// La escena de fuera sigue viva; se pinta en un lienzo con la cámara trasladada y cada cristal enseña el trozo de lienzo que le toca.
import * as THREE from 'three';
const V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), F = new THREE.Frustum(), B = new THREE.Vector2();
export class Ventanal {
  /** `q`: la puerta por la que se entró. `dz`: dónde cae esa puerta en las medidas de dentro. */
  constructor(q, zona, dz, alto = 0) {
    this.z = zona; this.l = []; this.siempre = false; const r = q.ry ?? 0;
    this.A = new THREE.Matrix4().makeTranslation(q.x - Math.sin(r) * 1.1, (q.y ?? zona.terr.y(q.x, q.z)) + alto, q.z - Math.cos(r) * 1.1).multiply(new THREE.Matrix4().makeRotationY(r)).multiply(new THREE.Matrix4().makeTranslation(0, 0, -dz));
    this.arriba = this.A; this.abajo = this.A.clone(); this.abajo.elements[13] -= alto; /* las ventanas de un salón alto miran desde arriba; su puerta da a la calle */ this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { m: { value: this.rt.texture }, tam: { value: new THREE.Vector2(1, 1) }, cubo: { value: null }, k: { value: 0 }, giro: { value: new THREE.Matrix3().setFromMatrix4(this.A) } }, vertexShader: 'varying vec3 d;void main(){vec4 p=modelMatrix*vec4(position,1.);d=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: 'uniform sampler2D m;uniform samplerCube cubo;uniform vec2 tam;uniform float k;uniform mat3 giro;varying vec3 d;void main(){vec3 q=giro*normalize(d);vec3 c=k>.5?textureCube(cubo,vec3(-q.x,q.yz)).rgb:texture2D(m,gl_FragCoord.xy/tam).rgb;gl_FragColor=vec4(c*vec3(1.22,1.25,1.23),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  }
  /** Un cristal; `ry` mira hacia dentro. */
  cristal(x, y, z, ry, w, h) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat), c = Math.cos(ry), s = Math.sin(ry); m.position.set(x, y, z); m.rotation.y = ry; const e = []; for (const i of [-.5, .5]) for (const j of [-.5, .5]) e.push(new THREE.Vector3(x + i * w * c, y + j * h, z - i * w * s)); this.l.push({ e, b: new THREE.Sphere(m.position, Math.hypot(w, h) / 2), n: new THREE.Vector3(s, 0, c) }); return m; }
  /** El lienzo del cuadro. No cuesta nada si no hay ningún cristal a la vista. */
  pinta(r, cam) {
    if (r.xr.isPresenting) return this.capta(r, cam); this.mat.uniforms.k.value = 0; cam.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const calle = this.l.some(v => v.puerta && !v.no && F.intersectsSphere(v.b) && W.copy(cam.position).sub(v.b.center).dot(v.n) > 0), alta = this.siempre && !calle; this.A = calle ? this.abajo : this.arriba; let cerca = alta ? 2.4 : 1e9, muro = alta ? 0 : null;
    for (const v of this.l) { if (v.no || !F.intersectsSphere(v.b) || W.copy(cam.position).sub(v.b.center).dot(v.n) < 0) continue; muro = muro === null || (muro && muro.n.dot(v.n) > .999 && Math.abs(muro.n.dot(muro.b.center) - v.n.dot(v.b.center)) < .1) ? v : 0; for (const e of v.e) cerca = Math.min(cerca, Math.max(0, -V.copy(e).applyMatrix4(cam.matrixWorldInverse).z) + .8); } if (cerca > 1e8) return;
    r.getDrawingBufferSize(B); const antes = r.getRenderTarget(), w = Math.max(64, B.x * .7 | 0), h = Math.max(64, B.y * .7 | 0); if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h); this.mat.uniforms.tam.value.copy(this.tam ?? B);
    const c = this.cam; c.fov = cam.fov; c.aspect = cam.aspect; c.near = Math.max(.1, cerca); c.far = 9000; c.updateProjectionMatrix(); c.matrixWorld.multiplyMatrices(this.A, cam.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.position.setFromMatrixPosition(c.matrixWorld); if (muro) this.recorta(c, muro);
    this.sinSombra(r, () => { r.setRenderTarget(this.rt); r.clear(); r.render(this.z.escena, c); }); r.setRenderTarget(antes);
  }
  /** Con los cristales en una sola pared, el plano de corte va pegado a ella: ni la hoja de fuera ni el marco tapan la vista, se mire desde donde se mire. */
  recorta(c, v) { const n = W.copy(v.n).negate().transformDirection(this.A).transformDirection(c.matrixWorldInverse), p = V.copy(v.b.center).addScaledVector(v.n, -.55).applyMatrix4(this.A).applyMatrix4(c.matrixWorldInverse), P = c.projectionMatrix.elements, d = -p.dot(n); if (d > -.05) return; const q = [(Math.sign(n.x) + P[8]) / P[0], (Math.sign(n.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]], k = 2 / (n.x * q[0] + n.y * q[1] + n.z * q[2] + d * q[3]); P[2] = n.x * k; P[6] = n.y * k; P[10] = n.z * k + 1; P[14] = d * k; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
  /** En gafas hay dos ojos: en vez de un lienzo por ojo, una esfera entera tomada una vez. Un salón alto tiene dos, la de sus ventanas y la de su puerta. */
  capta(r, cam) {
    const pu = this.l.find(v => v.puerta), alto = this.arriba.elements[13] !== this.abajo.elements[13], calle = !!pu && alto && !pu.no && W.copy(cam.position).applyMatrix4(cam.parent?.matrixWorld ?? M.identity()).distanceTo(pu.b.center) < 7, k = calle ? 'c' : 'v'; this.cubos ??= {};
    if (!this.cubos[k]) { const cubo = this.cubos[k] = new THREE.WebGLCubeRenderTarget(768, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(1.5, 9000, cubo), v = calle ? pu : this.l[0]; c.position.copy(v ? V.copy(v.b.center).addScaledVector(v.n, -1.2) : V.set(0, 2, 0)).applyMatrix4(calle ? this.abajo : this.arriba); const xr = r.xr.enabled; r.xr.enabled = false; this.sinSombra(r, () => c.update(r, this.z.escena)); r.xr.enabled = xr; }
    this.mat.uniforms.cubo.value = this.cubos[k].texture; this.mat.uniforms.k.value = 1;
  }
  sinSombra(r, f) { const s = r.shadowMap, a = s.autoUpdate, n = s.needsUpdate; s.autoUpdate = s.needsUpdate = false; try { f(); } finally { s.autoUpdate = a; s.needsUpdate = n; } }
  quita() { this.rt.dispose(); for (const c of Object.values(this.cubos ?? {})) c.dispose(); this.mat.dispose(); }
}
