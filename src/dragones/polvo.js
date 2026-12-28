// Lo que levantan las alas cerca del suelo: tierra del lugar, o agua pulverizada sobre el mar. Un solo sistema de puntos por dragón.
import * as THREE from 'three';
export class Polvo {
  constructor(escena, color = '#8d8069', n = 96) {
    this.n = n; this.i = 0; this.resto = 0; this.vivo = 0; this.p = Array.from({ length: n }, () => ({ v: 0, p: new THREE.Vector3(0, -999, 0), d: new THREE.Vector3() })); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-999), 3)); g.setAttribute('vida', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('az', new THREE.BufferAttribute(new Float32Array(n).map(() => Math.random()), 1));
    this.tierra = new THREE.Color(color); this.agua = new THREE.Color('#dfe8ea'); this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: this.tierra.clone() }, e: { value: innerHeight / 900 } }, vertexShader: 'attribute float vida,az;uniform float e;varying float v,z;void main(){v=vida;z=az;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(420.,(1.6+4.4*(1.-vida))*(.7+.6*az)*e*step(.001,vida)*620./-m.z);}', fragmentShader: 'uniform vec3 c;varying float v,z;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=gl_PointCoord-.5;float r=n(q*4.+z*30.)*.6+n(q*9.-z*13.)*.4,k=smoothstep(1.,.1,length(q)*2.+(r-.4)*.9);if(k<.01)discard;gl_FragColor=vec4(c*(.8+.35*r),k*.34*smoothstep(0.,.35,v)*smoothstep(1.,.85,v));\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.m.visible = false; escena.add(this.m);
  }
  /** `q` = cuánto levanta (0..1), `r` = radio en metros, `y` = altura del suelo. */
  paso(dt, x, y, z, q = 0, r = 6, mojado = false) {
    this.resto += q * 46 * dt; if (this.resto >= 1) this.m.material.uniforms.c.value.copy(mojado ? this.agua : this.tierra);
    for (; this.resto >= 1; this.resto--) { const o = this.p[this.i++ % this.n], a = Math.random() * 6.283, s = r * (.25 + Math.random() * .5), f = 5 + Math.random() * 6; o.v = 1; o.p.set(x + Math.cos(a) * s, y + .3, z + Math.sin(a) * s); o.d.set(Math.cos(a) * f, .8 + Math.random() * 1.8, Math.sin(a) * f); this.vivo = 1.6; }
    if ((this.vivo -= dt) <= 0) { this.m.visible = false; return; } this.m.visible = true; const P = this.g.attributes.position, L = this.g.attributes.vida, fr = Math.exp(-1.9 * dt); this.p.forEach((o, i) => { if (!o.v) return; o.v = Math.max(0, o.v - dt * .7); o.d.multiplyScalar(fr); o.p.addScaledVector(o.d, dt); P.setXYZ(i, o.p.x, o.p.y, o.p.z); L.setX(i, o.v); }); P.needsUpdate = L.needsUpdate = true;
  }
  quita() { this.m.removeFromParent(); this.g.dispose(); this.m.material.dispose(); }
}
