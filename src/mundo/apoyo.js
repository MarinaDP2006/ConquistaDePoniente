// Sombra de apoyo: la mancha suave que ata a cada cual al suelo cuando el equipo no da para la sombra del sol. Todas en un solo dibujo.
import * as THREE from 'three';
const N = 72, M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), { max, min, hypot: H } = Math;
export class Apoyo {
  constructor(campo) {
    this.c = campo; const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.f = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('fuerza', this.f);
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float fuerza;varying float f;varying vec2 p;void main(){f=fuerza;p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying float f;varying vec2 p;void main(){float r=1.-dot(p,p);if(r<=0.)discard;gl_FragColor=vec4(0.,0.,0.,f*r*r);}' }), N);
    this.m.name = 'apoyo'; this.m.frustumCulled = false; this.m.count = 0; this.m.renderOrder = -1; this.casa = campo.escena; campo.escena.add(this.m);
  }
  /** Una mancha bajo `p`, a la cota `y`: `a` de ancho, `b` de largo, mirando a `r`. */
  pon(p, y, a, b, r, f) {
    f *= this.k; if (this.n >= N || f < .03) return; const z = this.c.z, s = Math.sin(r), c = Math.cos(r), h = (x, k) => z.suelo(p.x + x, p.z + k, y + .4), e = min(.5, a * .5), l = min(.9, b * .4), t = (u, w, L) => { const v = (u - w) / (2 * L); return Math.abs(v) > .9 ? 0 : v; };
    Z.set(s, t(h(s * l, c * l), h(-s * l, -c * l), l), c); X.set(c, t(h(c * e, -s * e), h(-c * e, s * e), e), -s); Y.crossVectors(Z, X).normalize(); M.makeBasis(X.multiplyScalar(a), Y, Z.multiplyScalar(b)).setPosition(p.x, y + .025, p.z); this.m.setMatrixAt(this.n, M); this.f.array[this.n++] = f;
  }
  avanza(cam) {
    const c = this.c, s = c.sol, vale = !c.dentro && s; this.m.visible = vale; if (!vale) return; this.n = 0; this.k = s.castShadow ? .8 : 1; /* con la del sol encendida, esta solo asienta los pies */ const o = cam?.position ?? c.j.p, z = c.z;
    const quien = (q, k = 1) => { const L = H(q.x - o.x, q.z - o.z); if (L > 46) return; const y = z.suelo(q.x, q.z, q.y + .3), alto = q.y - y, f = .62 * (1 - L / 46) * max(0, 1 - alto / 3) * k; this.pon(q, y, .78, .78, 0, f); if (L < 24) this.pon(q, y, .42, .42, 0, f * .8); };
    if (!c.j.monta) quien(c.j.p); for (const k of [...c.npcs, ...c.vecinos]) if (k.raiz?.visible && !k.sol) quien(k.raiz.position); for (const e of [...c.combate.aliados, ...c.combate.enemigos]) if (e.p.raiz.visible) quien(e.q); for (const m of c.paseo?.g ?? []) for (const f of m.l) if (!f.fuera) quien(f.p);
    const h = c.corcel; if (h) { const L = H(h.p.x - o.x, h.p.z - o.z); if (L < 60) this.pon(h.p, z.suelo(h.p.x, h.p.z, h.p.y + .3), 1.15, 2.7, h.rumbo, .6 * (1 - L / 60)); }
    for (const d of c.drs) { const t = d.d.d.tam, y = d.nivel(d.p.x, d.p.z), alto = d.p.y - d.alt - y; if (H(d.p.x - o.x, d.p.z - o.z) < 130 && alto < 40) this.pon(d.p, y, (3.4 + alto * .12) * t, (7 + alto * .1) * t, d.rumbo, .5 * (1 - max(0, alto) / 40)); }
    this.m.count = this.n; this.m.instanceMatrix.needsUpdate = this.f.needsUpdate = true;
  }
  quita() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); this.m.dispose(); }
}
