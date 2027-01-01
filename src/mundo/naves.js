// Un barco entero que navega: casco, velamen, bancos, remeros que tiran de su remo, timonel, vigía y estela. Lo mueve quien lo pide; aquí solo se ve.
import * as THREE from 'three';
import { hornea, Multitud } from '../personajes/multitud.js';
import { Obra } from './obra.js';
import { altura } from '../efectos/oleaje.js';
import { viento } from '../personajes/taller.js';
const { sin, cos, max, min, abs, PI } = Math, S = THREE.MathUtils.smoothstep, V = new THREE.Vector3(), UNO = new THREE.Vector3(1, 1, 1), BANCOS = 7;
const une = (a, b) => { a = a.toNonIndexed(); b = b.toNonIndexed(); const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.Float32BufferAttribute([...a.attributes[k].array, ...b.attributes[k].array], 3)); return g; };
const ESTELA = { transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t,v;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float k=u.y,x=abs(u.x-.5)*2.;float w=.2+k*.72;float b=smoothstep(.16,.0,abs(x-w))+.55*smoothstep(w,0.,x);float f=n(vec2(u.x*26.,u.y*34.-t*3.))*.6+n(vec2(u.x*60.,u.y*70.-t*5.))*.4;gl_FragColor=vec4(.86,.92,.94,b*smoothstep(.42,.75,f)*(1.-k)*smoothstep(0.,.06,k)*v*.75);}' };
/** Los remos y la estela tienen material propio: quien vuela los lleva puestos desde el principio, escondidos, y así no se preparan al ver el primer barco. */
export const remos = () => new THREE.InstancedMesh(une(new THREE.CylinderGeometry(.045, .06, 5.4, 6).translate(0, 1.5, 0), new THREE.BoxGeometry(.26, 1.1, .05).translate(0, 4.5, 0)), new THREE.MeshStandardMaterial({ color: '#7a5f42', roughness: .85 }), BANCOS * 2), estela = (a = 1, l = 1) => new THREE.Mesh(new THREE.PlaneGeometry(a, l).rotateX(-PI / 2), new THREE.ShaderMaterial({ ...ESTELA, uniforms: { t: viento, v: { value: 0 } } }));
export class Nave {
  /** `casa` decide vela y proa; `tropa`, quién rema. */
  static async crea(casa, tropa, escena, { celda = .045, armada = false } = {}) {
    const n = new Nave(), hierro = casa === 'greyjoy', tam = n.tam = hierro ? 1.45 : 1.6, o = new Obra(() => 0), Lm = n.Lm = 9 * tam, ma = n.ma = 2.2 * tam; n.casa = casa; n.escena = escena;
    o.barco(0, 0, 0, { casa: casa === 'trono' ? null : casa ?? undefined, vela: casa === 'trono' ? '#7a1a20' : '#d8cfb8', tam });
    for (const [an, g] of [[0, .13], [.16, .09], [.42, .07]]) for (const l of [-1, 1]) { const pt = Array.from({ length: 21 }, (_, i) => { const s = i / 10 - 1, w = ma * Math.pow(max(0, 1 - Math.pow(abs(s), 2.6)), .6), k = tam * (1.6 + Math.pow(abs(s), 3) * 1.9); return new THREE.Vector3(l * (cos(an) * w + .03), k + (-tam * (1 - s * s * .7) - k) * Math.pow(sin(an), .7), s * Lm); }); o.mete(hierro ? 'hierro' : 'tablasGrises', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), 40, g, 5), 0, 0, 0); }
    for (let i = -4; i <= 4; i++) o.caja('tablas', ma * 1.75, .12, .3, 0, tam + .42, i * 1.75, 0, { solido: false });
    if (!hierro) { o.caja('tablas', ma * 1.3, 1.5, 2.6, 0, tam * 1.5, -Lm * .72, 0, { solido: false }); o.mete('hierro', new THREE.ConeGeometry(.32, 2.6, 8).rotateX(PI / 2), 0, .1, Lm + .7); } else o.mete('tablas', new THREE.CylinderGeometry(.1, .3, 3.6, 8).rotateX(.35), 0, tam * 2.6, Lm * .97);
    const g = n.g = new THREE.Group(); g.name = 'nave:' + casa; g.rotation.order = 'YXZ'; g.add(await o.termina());
    const h = await hornea(tropa, armada ? ['rema', 'vela', 'acomete', 'pelea', 'cae'] : ['rema', 'vela'], celda), rem = n.rem = new Multitud(h, BANCOS * 2 + 2); rem.l.forEach((q, i) => { if (i < BANCOS * 2) { q.p.set((i % 2 ? 1 : -1) * ma * .5, tam + .1, ((i >> 1) - 3) * 1.75 + .4); q.r = PI; q.clip = 'rema'; q.t = 0; q.ritmo = 1; } else { const p = i % 2; q.p.set(p ? .5 : -.4, p ? tam + .15 : tam * 1.5 + (hierro ? -.65 : 1.5), p ? Lm * .72 : -Lm * .7); q.r = p ? 0 : .3; } }); g.add(rem.m); if (armada) { const lu = n.lu = new Multitud(h, 7); lu.l.forEach((q, i) => { q.p.set((i % 2 ? .3 : -.3), tam + .5, (i - 3) * 1.55); q.r = i % 2 ? 1.4 : -1.4; }); g.add(lu.m); }
    const re = n.re = remos(); re.castShadow = true; g.add(re);
    const es = n.es = estela(ma * 5, Lm * 5); es.renderOrder = 2; escena.add(g, es); return n;
  }
  constructor() { this.t = Math.random() * 6; this.bal = Math.random() * 6; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.cd = 0; }
  /** Dónde está, hacia dónde y a qué velocidad. `boga` 0..1: cuánto tiran los remos; `cae` escora en la virada. */
  pon(x, y, z, ry, vel, dt, { boga = 1, cae = 0, hunde = 0 } = {}) {
    this.t += dt * (.25 + .75 * boga); const n = this, u = n.t / 2.5 % 1; n.x = x; n.z = z; { const s = sin(ry) * n.Lm * .7, c = cos(ry) * n.Lm * .7, a = altura(x + s, z + c), b = altura(x - s, z - c), m = THREE.MathUtils.damp(n.mece ?? 0, (a + b) / 2, 3, dt); n.mece = m; n.cabe = THREE.MathUtils.damp(n.cabe ?? 0, (b - a) / (n.Lm * 1.4) * .6, 3, dt); n.g.position.set(x, y + .15 + m, z); } n.g.rotation.set(n.cabe + .01 * sin(n.t * .9 + n.bal), ry, .035 * sin(n.t * .63 + n.bal) + cae); if (hunde > 0) { const e = hunde * hunde * (3 - 2 * hunde); n.g.position.y -= e * n.tam * 7.5; n.g.rotation.x -= .42 * Math.min(1, hunde * 1.7) * (1 - .3 * e); n.g.rotation.z += .55 * Math.min(1, hunde * 1.35); } n.es.position.set(x - sin(ry) * n.Lm * 1.5, y + .12, z - cos(ry) * n.Lm * 1.5); n.es.rotation.y = ry; n.es.material.uniforms.v.value = min(1, vel * (.9 + .2 * sin(u * 2 * PI)) / 3) * (1 - hunde);
    // la palada va con el clip «rema»: medio ciclo tirando, medio volviendo por el aire
    const t = u < .5 ? S(u, 0, .5) : u < .62 ? 1 : 1 - S(u, .62, 1), aire = u > .52 && u < .97 ? sin((u - .52) / .45 * PI) : 0; for (let i = 0; i < BANCOS * 2; i++) { const l = i % 2 ? 1 : -1; n.E.set((.42 - .84 * t) * boga, 0, -l * (1.92 - (aire * .3 + (1 - boga) * .42)), 'XZY'); n.Q.setFromEuler(n.E); n.re.setMatrixAt(i, n.M.compose(V.set(l * n.ma * .82, n.tam * 1.35, ((i >> 1) - 3) * 1.75), n.Q, UNO)); } n.re.instanceMatrix.needsUpdate = true; if (!n.re.boundingSphere) { n.re.computeBoundingSphere(); n.re.boundingSphere.radius += 3; } n.rem.avanza(dt * (.25 + .75 * boga)); n.lu?.avanza(dt);
  }
  ve(si) { this.g.visible = this.es.visible = si; }
  quita() { this.g.removeFromParent(); this.es.removeFromParent(); this.rem.quita(); this.lu?.quita(); this.es.geometry.dispose(); this.es.material.dispose(); this.g.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material ?? [])) m.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
}
