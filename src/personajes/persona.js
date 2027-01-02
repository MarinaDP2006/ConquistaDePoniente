// Una persona de Poniente: cuerpo, cara, vestimenta, andares, mirada y voz (gesto) propios.
import { nada } from '../mundo/nado.js';
import * as THREE from 'three';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { loadHumanPackage, HumanAvatar } from './humanforge/runtime.ts';
import { Taller, viento } from './taller.js';
import { FICHAS } from './fichas.js';
import { CLIPS, util, coloca, A_DOS } from './clips.js';
import { GRABADO, angulo, rueda } from './grabado.js';
import { mechones } from './piezas.js';
import { sombraJusta, volumen } from '../mundo/recorte.js';
import { Trapo } from './trapo.js'; import { mundo } from '../mundo/jolt.js';

const BASE = import.meta.env.BASE_URL + 'humanos';
let paquete, ropa;
export function cargarHumanos() { return paquete ??= Promise.all([loadHumanPackage(BASE), fetch(`${BASE}/ropa.json`).then(r => r.json())]).then(([p, r]) => { ropa = r; return p; }); }
const amortigua = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), M = new THREE.Matrix4(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), Q4 = new THREE.Quaternion(), PA = new THREE.Vector3(), PB = new THREE.Vector3(), LADO = new THREE.Vector3(1, 0, 0), ARRIBA = new THREE.Vector3(0, 1, 0), dif = a => Math.atan2(Math.sin(a), Math.cos(a));

// Posturas: [adelante(-)/atrás(+), giro, separación] a partir del brazo colgando. Se escriben para el lado izquierdo y se reflejan.
const POSES = {
  natural: { L: [[.05, 0, .13], [-.25, 0, 0]] },
  firme: { L: [[.1, 0, .2], [-.42, -.1, 0]], R: [[.1, 0, .2], [-.42, -.1, 0]] },
  empunadura: { L: [[.3, 0, .34], [-.92, -.28, 0], [.2, 0, 0]] },
  juntas: { L: [[-.02, 0, .17], [-1.12, -.98, 0]], R: [[-.02, 0, .17], [-1.2, -.92, 0]] },
  jarra: { R: [[.42, 0, .62], [-.5, 0, -1.5], [.3, 0, -.4]] },
  espalda: { L: [[.5, 0, .2], [.2, 0, -.95]], R: [[.45, 0, .2], [.28, 0, -1.02]] },
  apoyo: { R: [[-.12, 0, .22], [-.62, .1, 0]] },
  lanza: { R: [[-.1, 0, .3], [-1.5, .1, 0]], L: [[.35, 0, .4], [-.6, 0, -1.2]] },
  copa: { R: [[.1, 0, .2], [-1.55, -.35, 0]] },
};
// Con capa, las manos se quedan por delante del paño: si no, lo atraviesan.
const CON_CAPA = {
  jarra: { R: [[.1, 0, .6], [-1.02, -.1, -1.25], [.3, 0, -.4]] },
  espalda: { L: [[-.02, 0, .17], [-1.02, -1.02, 0]], R: [[-.02, 0, .17], [-1.12, -.96, 0]] },
};
const TRAMO = ['Arm', 'ForeArm', 'Hand'];
/** El momento de la animación que toca en `x` del paso: el apoyo grabado y el nuestro no duran lo mismo, así que cada parte se estira a su sitio. */
const enPaso = (g, x, apoyo) => x < apoyo ? x / apoyo * g.apoyo : g.apoyo + (x - apoyo) / (1 - apoyo) * (1 - g.apoyo);
const EMPUNA_ = new THREE.Euler(Math.PI / 2 + .3, 0, 0);
const FIJA = { lanza: 1, apoyo: .85, juntas: .12 /* con las manos recogidas no se camina: los brazos van sueltos */, copa: .6 };

// Ruido barato compartido por piel y pelo.
const RUIDO = `
float rh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float rv(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+1.),f.x),f.y); }
vec3 relieve(vec3 n, vec3 pos, float h, float k){ vec3 dx=dFdx(pos),dy=dFdy(pos),a=cross(dy,n),b=cross(n,dx); float d=dot(dx,a); vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b); return normalize(abs(d)*n-g*k+n*1e-12); }
`;
/** Piel: color sin quemar, poros que se apagan de lejos, brillo irregular y luz que se cuela en rojo por el borde de la sombra. */
function pielSombreada(sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + RUIDO)
    .replace('#include <map_fragment>', '#include <map_fragment>\n{ vec3 q=diffuseColor.rgb; float l=dot(q,vec3(.3,.59,.11)); diffuseColor.rgb=max(vec3(0.),mix(vec3(l),q,1.1))*mix(.6,.76,l); }')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat poroK=1.-smoothstep(.25,1.1,length(fwidth(vMapUv))*900.); float poro=rv(vMapUv*900.)*.6+rv(vMapUv*1700.)*.4; roughnessFactor*=mix(1.,.82+.36*poro,poroK);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=relieve(normal,-vViewPosition,poro*poroK,.00035);')
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float lu=dot(reflectedLight.directDiffuse,vec3(.333)); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.09,.022,.012)*smoothstep(.0,.12,lu)*(1.-smoothstep(.12,.5,lu)); reflectedLight.directDiffuse/=1.+1.15*lu; }\n{ /* lo que mira al suelo recibe menos cielo: mentón, cejas, nariz y axilas dejan de ser una máscara lisa */ float ab=inverseTransformDirection(normal,viewMatrix).y; reflectedLight.indirectDiffuse*=mix(.42,1.,smoothstep(-.75,.55,ab)); }');
}
/** Pelo: mechones finos a lo largo de la melena (la textura lisa no trae ninguno), raíz más oscura y puntas que se apagan. */
const peloSombreado = liso => sh => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + RUIDO)
    .replace('#include <map_fragment>', `#include <map_fragment>
	diffuseColor.rgb = diffuse * .74 * max(sampledDiffuseColor.rgb, vec3(.36)); /* entre hebra y hebra la textura es negra, y en un pelo claro eso son tachones */ diffuseColor.rgb *= mix(.72, 1.0, smoothstep(0.05, 0.85, diffuseColor.a));
	${liso ? '' : /* pelo corto: la hebra sale de su propia textura, comparada con ella misma borrosa */ 'float bor=dot(texture2D(map,vMapUv,3.6).rgb,vec3(.333)),raya=smoothstep(.45,1.6,dot(sampledDiffuseColor.rgb,vec3(.333))/max(bor,.02));'} float lejos=1.-smoothstep(.3,1.4,fwidth(vMapUv.x)*330.); float hebra=${liso ? 'mix(.5,rv(vec2(vMapUv.x*330.,vMapUv.y*5.))*.55+rv(vec2(vMapUv.x*140.+3.,vMapUv.y*3.))*.45,max(.35,lejos))' : 'raya'}; float mecha=${liso ? 'rv(vec2(vMapUv.x*38.+7.,vMapUv.y*2.2))' : '.6'};
	diffuseColor.rgb *= ${liso ? 'mix(.3,1.14,smoothstep(.12,.82,hebra))*mix(.58,1.08,mecha)' : 'mix(.7,1.16,raya)'};
	${liso ? '{ /* la punta se abre en hebras: sin esto acababa en escalones */ float pa=texture2D(map,vMapUv,-1.).a; float fino=rv(vec2(vMapUv.x*520.,vMapUv.y*3.)); pa=clamp(pa-(1.-smoothstep(.55,.98,pa))*fino*.4,0.,1.); diffuseColor.a=clamp((pa-.45)/max(fwidth(pa)*1.4,.08)+.5,0.,1.); /*PUNTA*/ }' : ''}`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.86,roughnessFactor,smoothstep(.35,.95,hebra)); /* brilla la hebra, no el casco entero */')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (liso ? 'normal=relieve(normal,-vViewPosition,(hebra*lejos*.5+mecha),.0022);' : 'normal=relieve(normal,-vViewPosition,raya,.0007);'))
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float lu=dot(reflectedLight.directDiffuse,vec3(.333)); reflectedLight.directDiffuse/=1.+1.1*lu; }\n{ /* lo que mira al suelo recibe menos cielo: mentón, cejas, nariz y axilas dejan de ser una máscara lisa */ float ab=inverseTransformDirection(normal,viewMatrix).y; reflectedLight.indirectDiffuse*=mix(.38,1.,smoothstep(-.75,.55,ab)); }');
};

/** Los ojos giran en su cuenca y la melena larga llega tarde a los giros: las dos cosas, en la gráfica. */
function ojoVivo(m, malla, uni) {
  const p = malla.geometry.attributes.position, c = [new THREE.Box3(), new THREE.Box3()]; for (let i = 0; i < p.count; i++) c[p.getX(i) > 0 ? 0 : 1].expandByPoint(V.fromBufferAttribute(p, i)); const [a, b] = c.map(q => { const o = q.getCenter(new THREE.Vector3()); o.z = q.min.z + (q.max.x - q.min.x) / 2; return o; }), radio = (c[0].max.y - c[0].min.y) / 2, antes = m.onBeforeCompile, clave = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { antes?.call(m, s, r); Object.assign(s.uniforms, { uOjo: uni, uOa: { value: a }, uOb: { value: b }, uOr: { value: radio } }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOj;').replace('#include <map_fragment>', '#include <map_fragment>\n{ /* el iris lleva un aro oscuro y el párpado de arriba le hace sombra: sin eso, el ojo mira como el de un pez */ float ri=length(vOj.xy); diffuseColor.rgb*=1.-.5*smoothstep(.34,.47,ri)*(1.-smoothstep(.5,.6,ri)); diffuseColor.rgb*=mix(1.,.38,smoothstep(.02,.52,vOj.z))*mix(1.,.72,smoothstep(.45,.95,ri)); }'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uOjo; uniform vec3 uOa,uOb; uniform float uOr; varying vec3 vOj; vec3 mirada(vec3 v){ float c=cos(uOjo.y),s=sin(uOjo.y); v=vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c); c=cos(uOjo.x); s=sin(uOjo.x); return vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s); }').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=mirada(objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 oc=position.x>0.?uOa:uOb; transformed=oc+mirada(transformed-oc); vOj=vec3((position.xy-oc.xy)/uOr,(transformed.y-oc.y)/uOr); }'); }; m.customProgramCacheKey = () => 'ojo-vivo2' + clave; m.needsUpdate = true;
}
/** Melenas que cuelgan: se mueven con el cuerpo y con el viento. */
const SUELTA = new Set(['long01', 'rizos', 'rizos2']);
function peloVivo(m, av, y, nuca, fin) {
  const antes = m.onBeforeCompile, clave = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { antes?.call(m, s, r); Object.assign(s.uniforms, { uTi: av.tiron, uPt: viento, uPy: { value: y }, uNu: { value: nuca } }); s.uniforms.uPb = { value: fin }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPp; uniform float uPb;').replace('/*PUNTA*/', '{ /* cada mechón acaba a su altura y se afina: ni flequillo de tijera ni agujeros redondos */ float an=atan(vPp.x,.06-vPp.z)*.12,c=uPb+.012+.075*rv(vec2(an*85.,1.))+.05*rv(vec2(an*520.,4.)); diffuseColor.a*=smoothstep(c-.012,c+.02,vPp.y); }'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPp; uniform vec3 uTi; uniform vec2 uNu; uniform float uPt,uPy;').replace('#include <skinning_vertex>', 'vPp=position; { /* por detrás cae por fuera del cuello de la ropa */ float nu=(position.y-uNu.x-.035)/.1; transformed.z-=.07*exp(-nu*nu)*smoothstep(.0,.04,uNu.y-position.z); float pw=smoothstep(0.,.24,uPy-position.y); pw*=pw; transformed.x+=pw*(clamp(uTi.x*.34,-.05,.05)+.0035*sin(uPt*1.9+position.y*14.)); transformed.z+=pw*(clamp(uTi.z*.3,-.05,.0)*step(position.z,.03)+.003*sin(uPt*1.5+position.x*11.)); transformed.y+=pw*clamp(uTi.y*.22,0.,.07); }\n#include <skinning_vertex>'); }; m.customProgramCacheKey = () => 'pelo-vivo2' + clave; m.needsUpdate = true;
}

/** Las dos puntas de una vaina, en su propio espacio. */
const eje = o => { let e = o.userData.eje; if (!e) { const B = new THREE.Box3(), T = new THREE.Matrix4(); o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(); o.traverse(q => { if (!q.isMesh) return; q.geometry.boundingBox ?? q.geometry.computeBoundingBox(); B.union(q.geometry.boundingBox.clone().applyMatrix4(T.multiplyMatrices(inv, q.matrixWorld))); }); const s = B.getSize(new THREE.Vector3()), k = s.x > s.y && s.x > s.z ? 'x' : s.y > s.z ? 'y' : 'z', c = B.getCenter(new THREE.Vector3()); e = o.userData.eje = [c.clone(), c.clone()]; e[0][k] = B.min[k]; e[1][k] = B.max[k]; } return e; };
/** Gestos que piden la mano derecha vacía. */
const MANOS_LIBRES = new Set(['otea', 'cruzado', 'habla1', 'habla2', 'escucha', 'rie', 'sentado', 'bebe', 'teje', 'amasa', 'senala', 'alcielo', 'refugia', 'cuerda', 'timon']);
export class Persona {
  constructor(id) {
    this.id = id; this.f = FICHAS[id]; this.raiz = new THREE.Group(); this.raiz.name = id; this.raiz.userData.persona = this;
    this.t = Math.random() * 20; this.fase = 0; this.vel = 0; this.modo = 'reposo'; this.mira = null; this.cab = new THREE.Vector2(); this.parp = 2; this.humor = {}; this.humorA = {}; this.voz = 0; this.vozT = 0; this.giroCuerpo = 0; this.salto = 0; this.gesto = null; this.mezclaAndar = 0;
  }
  async montar({ calidad = 'alta' } = {}) {
    const pkg = await cargarHumanos(), f = this.f, av = this.av = new HumanAvatar(pkg);
    av.textureSize = (calidad === 'auto' ? ajustes.perfilAuto : calidad) === 'baja' ? '1k' : '2k'; av.anisotropy = 8;
    const { detalle = {}, ...cu } = f.cuerpo;
    await av.setConfig({ cupSize: .45, firmness: .6, proportions: .75, african: 0, asian: 0, caucasian: 1, clothes: [], eyelashes: f.sexo === 'm' ? 'eyelashes01' : 'eyelashes02', gender: f.sexo === 'm' ? 1 : 0, ...cu, detail: Object.fromEntries(Object.entries(detalle).map(([k, v]) => [k, THREE.MathUtils.clamp(v * 1.55, -1, 1)])) });
    const oj = av.proxies.get('eyes')?.mesh.material; if (oj) oj.color.set(f.ojos ?? ({ grey: '#a9a49f', ice: '#aaa7a4', blue: '#b3aeaa', bluegreen: '#aaa8a2', lightblue: '#aeaaa6' }[cu.eyes] ?? '#d6d0ca')); // el blanco del ojo nunca es blanco
    this.raiz.add(av.group); const t = this.taller = new Taller(pkg, ropa, av, f.casa); t.tosca = !!f.generica && !f.titulo; t.quien = this.id;
    await f.viste(t, this); if (!f.sinMechones) mechones(t); t.ocultaPiel(); av.group.add(t.grupo);
    this.piel(); if (f.barba) await this.barba(f.barba);
    for (const m of av.group.children) if (m.isSkinnedMesh) { m.castShadow = !m.userData.softPass; m.receiveShadow = true; }
    if (!t.tosca) { av.tiron ??= { value: new THREE.Vector3() }; const e = av.proxies.get('eyes')?.mesh; if (e) ojoVivo(e.material, e, av.ojo = { value: new THREE.Vector2() }); if (SUELTA.has(cu.hair)) { const y = t.h.Head.pos.y + .02, P = av.proxies.get('hair'), l = new Set([P?.mesh.material, P?.soft?.material]); av.group.traverse(o => { if (o.name === 'mechones') l.add(o.material); }); const ps = P?.mesh.geometry.attributes.position; let fin = 9; if (ps) for (let i = 0; i < ps.count; i++) fin = Math.min(fin, ps.getY(i)); fin = Math.max(fin, t.h.Hips.pos.y + .12); /* más abajo la tapa la falda y parecía cortada a escuadra */ for (const m of l) if (m) peloVivo(m, av, y, new THREE.Vector2(t.h.Neck.pos.y, t.h.Neck.pos.z), cu.hair === 'long01' && (m === P?.mesh.material || m === P?.soft?.material) ? fin : -9); } }
    av.bones.forEach(b => { b.userData.q = b.quaternion.clone(); b.userData.p = b.position.clone(); });
    this.h = {}; this.reposo = {}; for (const b of av.bones) { const n = b.name.replace('mixamorig:', ''); this.h[n] = b; this.reposo[n] = b.matrixWorld.clone(); const w = new THREE.Quaternion(); b.getWorldQuaternion(w); b.userData.w = w.premultiply(this.raiz.getWorldQuaternion(new THREE.Quaternion()).invert()); b.userData.wi = b.userData.w.clone().invert(); }
    this.dedos(); this.baja = 0; this.talla = 1;
    if (f.enano) { const L = this.h.LeftUpLeg.getWorldPosition(new THREE.Vector3()).y; for (const l of ['Left', 'Right']) { this.h[l + 'UpLeg'].scale.setScalar(.66); this.h[l + 'Arm'].scale.setScalar(.8); } this.h.Head.scale.setScalar(f.enano); this.baja = L * .34; this.raiz.scale.setScalar(this.talla = .9); }
    if (f.nino) { this.h.Head.scale.setScalar(1.2); this.raiz.scale.setScalar(this.talla = f.nino); } // proporción infantil: cuerpo pequeño y cabeza grande
    const m = av.metrics(); this.alto = (m.height - this.baja) * this.talla; this.yCabeza = m.headY - this.baja * this.talla; // headY ya viene con la talla puesta
    if (f.humor) this.ponHumor(f.humor, .6);
    this.anima(0); this.raiz.updateMatrixWorld(true);
    this.agarre = {}; for (const L of ['Left', 'Right']) { const b = this.h[L + 'Hand'], w = n => this.h[L + n].getWorldPosition(new THREE.Vector3()), d = w('HandMiddle1'), i = w('HandIndex1'), k = w('HandPinky1'), h = w('Hand'), pal = d.clone().sub(h).cross(i.sub(k)).normalize().multiplyScalar(L === 'Left' ? .029 : -.029), dorso = h.clone().lerp(d, .92).addScaledVector(pal, -1.1); h.lerp(d, .78).add(pal); (this.agarreEsc ??= {})[L] = b.matrixWorld.clone().invert().multiply(new THREE.Matrix4().compose(dorso, this.raiz.getWorldQuaternion(new THREE.Quaternion()), new THREE.Vector3(1, 1, 1))); this.agarre[L] = b.matrixWorld.clone().invert().multiply(new THREE.Matrix4().compose(h, this.raiz.getWorldQuaternion(new THREE.Quaternion()), new THREE.Vector3(1, 1, 1))); }
    this.lleva = (this.taller.manos ?? []).map(m => m.L[0]).join(''); for (const { obj, L, rot } of this.taller.manos ?? []) this.enMano(obj, L, rot);
    if (f.brilla) for (const l of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(.0075, 10, 8), new THREE.MeshBasicMaterial({ color: f.brilla })), e = this.av.proxies.get('eyes').mesh.geometry.attributes.position, c = new THREE.Vector3(); let n = 0, z = -9; for (let i = 0; i < e.count; i++) if (Math.sign(e.getX(i)) === l) { c.x += e.getX(i); c.y += e.getY(i); z = Math.max(z, e.getZ(i)); n++; } this.taller.cuelga(o, 'Head', new THREE.Vector3(c.x / n, c.y / n, z - .003)); }
    volumen(this.raiz);
    sombraJusta(this.raiz);
    this.calidad = calidad; this.nace = { ...this };
    return this;
  }
  /** Coloca un objeto en la mano: +Y del objeto, hacia arriba con el brazo colgando. */
  enMano(obj, L = 'Right', rot = new THREE.Euler()) { obj.userData.mano = L; obj.applyMatrix4?.(new THREE.Matrix4()); obj.matrix.copy((obj.name === 'escudo' ? this.agarreEsc : this.agarre)[L]).multiply(new THREE.Matrix4().makeRotationFromEuler(rot)).decompose(obj.position, obj.quaternion, obj.scale); this.h[L + 'Hand'].add(obj); obj.traverse(o => { if (o.isMesh) o.castShadow = true; }); return sombraJusta(obj); }
  /** El escudo va siempre derecho: con el brazo caído mira hacia fuera, pegado al muslo; en guardia, al frente. Nunca plano como una bandeja. */
  embraza(w, suelo) {
    if (this.esc === undefined) { this.esc = this.h.LeftHand.children.find(o => o.name === 'escudo') ?? null; if (this.esc) this.escQ = this.esc.quaternion.clone(); } if (!this.esc) return;
    ESC.identity(); for (let b = this.h.LeftHand; b && b !== this.raiz; b = b.parent) ESC.premultiply(b.quaternion); ESC.invert().multiply(ESC_A.copy(CAIDO).slerp(ALFRENTE, w)); if (suelo > .01) ESC.slerp(this.escQ, Math.min(1, suelo * 2)); this.esc.quaternion.copy(ESC);
  }
  /** Al empuñar, lo que colgaba del cinto o de la espalda deja de colgar. Lo que ocupaba la mano, también. */
  guarda(si) { const v = this.taller?.vainas?.[0]; if (v) v.visible = !si; for (const m of this.taller?.manos ?? []) if (m.L === 'Right') m.obj.visible = !si; }
  /** Golpe, bloqueo, impacto o caída. */
  golpe(tipo, k = 1) { const g = GOLPES[tipo]; this.gp = { tipo, t: 0, T: g.T * k, g }; }
  /** Encaja un golpe que llega de `desde`: se vence hacia el otro lado, y si cae, cae por ahí. */
  encaja(k, desde) { this.dl = Math.min(1, k); if (desde) { const q = this.raiz.position, a = Math.atan2(desde.x - q.x, desde.z - q.z) - this.raiz.rotation.y; this.dlF = Math.cos(a); this.dlL = Math.max(-1, Math.min(1, Math.sin(a) * 1.2 + (Math.random() - .5) * .5)); } }
  /** Piel real: brillo, sombra de barba, rubor. */
  piel() {
    const av = this.av, mat = av.skinMat, geo = av.body.geometry, p = av.pkg.base, mh = av.mh, n = mh.length, c = new Float32Array(n * 3).fill(1), fi = this.f, s = fi.sombra ?? (fi.barba ? .82 : 0), col = new THREE.Color(fi.barba?.color ?? fi.cuerpo.hairColor), S = THREE.MathUtils.smoothstep, joven = 1 - (fi.cuerpo.age ?? .2) * .5;
    const bola = (a, y, z, A, Y, Z, r) => Math.exp(-((a - A) ** 2 + (y - Y) ** 2 + (z - Z) ** 2) / (r * r));
    for (let i = 0; i < n; i++) {
      const v = mh[i] * 3, a = Math.abs(p[v]), y = p[v + 1], z = p[v + 2]; let R = 1, G = 1, B = 1;
      if (y > 1.4) { // la sangre se nota en mejillas, nariz y orejas; las cuencas y el cuello quedan en penumbra
        const rubor = Math.min(1, .75 * bola(a, y, z, .042, 1.515, .125, .024) * joven + .6 * bola(a, y, z, 0, 1.522, .165, .016) + .7 * S(a, .068, .08) * +(y > 1.5 && y < 1.6)), cuenca = .8 * bola(a, y, z, .031, 1.562, .125, .016), papada = .35 * S(1.45 - y, 0, .035) * +(z > .02);
        G = 1 - .2 * rubor; B = 1 - .2 * rubor; const o = 1 - .2 * cuenca - .3 * papada; R *= o; G *= o * (1 - .07 * cuenca); B *= o * (1 - .03 * cuenca);
      }
      const k = barbaEn(p[v], y, z, 'cerrada') * s; if (fi.labios && a < .027 && y > 1.471 && y < 1.4935 && z > .134) { const L = new THREE.Color(fi.labios); R = L.r * 2.1; G = L.g * 2.6; B = L.b * 2.4; } else if (k) { R *= 1 - k * (1 - col.r * 1.4 - .16); G *= 1 - k * (1 - col.g * 1.4 - .16); B *= 1 - k * (1 - col.b * 1.4 - .16); }
      c[i * 3] = R; c[i * 3 + 1] = G; c[i * 3 + 2] = B;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); mat.vertexColors = true; mat.roughness = .56; mat.needsUpdate = true;
    mat.onBeforeCompile = pielSombreada; mat.customProgramCacheKey = () => 'piel-poniente';
    const pelo = av.proxies.get('hair'); if (pelo) for (const m of [pelo.mesh.material, pelo.soft?.material]) if (m) { const liso = fi.cuerpo.hair === 'long01'; m.roughness = .5; m.onBeforeCompile = peloSombreado(liso); m.customProgramCacheKey = () => 'pelo-poniente5' + liso; m.needsUpdate = true; }
  }
  async barba({ estilo = 'cerrada', color, largo = .02, n = 1500 }) {
    const av = this.av, p = av.pkg.base, mh = av.mh, ix = av.fullIndex, tri = [];
    for (let i = 0; i < ix.length; i += 3) { const v = [mh[ix[i]], mh[ix[i + 1]], mh[ix[i + 2]]]; if (v.some(a => barbaEn(p[a * 3], p[a * 3 + 1], p[a * 3 + 2], estilo) > .1)) tri.push(v); }
    const y0 = this.taller.h.Head.pos.y;
    let big = 0; const r = await this.taller.pelaje({ malla: tri, n: n * 7, peina: (o, d, nn) => { if (!big) return; /* el bigote se peina hacia los lados y cae por la comisura; pegado al labio, pero por fuera */ d.x += Math.sign(o.x) * .85 * Math.min(1, Math.abs(o.x) / .008); d.addScaledVector(nn, .3).normalize(); o.addScaledVector(nn, .0012); }, acepta: (v, A, B, u) => { const c = [0, 1, 2].map(k => p[v[0] * 3 + k] * (1 - A - B) + p[v[1] * 3 + k] * A + p[v[2] * 3 + k] * B); const b = barbaEn(...c, estilo); big = c[1] > 1.49 && Math.abs(c[0]) < .04; /* en el labio, tupido; en el resto, se queda más o menos lo de siempre y se aclara hacia el pómulo */ return big ? u < b * 1.5 ? Math.min(.5, .0085 / largo) : 0 : u < b * b * .8 ? .3 + .7 * b : 0; }, largo: o => largo * (o.y < y0 + .03 ? 1.1 : .55), ancho: .0042 + largo * .06, color: new THREE.Color(color ?? this.f.cuerpo.hairColor).multiplyScalar(2.3), cae: .95, tipo: 'barba', base: -.0012 });
    if (!r) return; r.m.name = 'barba'; r.m.userData.largo = largo; av.attachMorphs(r.m.geometry, (i, k) => r.mh[i] * 3 + k); r.m.updateMorphTargets(); r.m.morphTargetInfluences = av.body.morphTargetInfluences; r.m.castShadow = false;
  }
  dedos() {
    this.ejes = []; const w = n => this.h[n].getWorldPosition(new THREE.Vector3()), giro = this.raiz.getWorldQuaternion(new THREE.Quaternion()).invert();
    // [hueso, eje, ángulo en reposo, ángulo al empuñar, lado]. La palma está donde apunta el pulgar: los dedos cierran siempre hacia ella.
    for (const [L, l] of [['Left', 1], ['Right', -1]]) {
      const m = w(L + 'Hand'), d = w(L + 'HandMiddle1').sub(m).normalize(), an = w(L + 'HandIndex1').sub(w(L + 'HandPinky1')).normalize(), palma = d.clone().cross(an).normalize().multiplyScalar(l), eje = d.clone().cross(palma).normalize().applyQuaternion(giro);
      for (const [D, q] of [['Index', .8], ['Middle', 1], ['Ring', 1.1], ['Pinky', 1.2]]) for (const j of [1, 2, 3]) this.ejes.push([this.h[`${L}Hand${D}${j}`], eje, q, [1.42, 1.15, .95][j - 1], L]);
      const p = n => w(`${L}HandThumb${n}`), dir = p(3).sub(p(1)).normalize(), meta = m.addScaledVector(d, .088).addScaledVector(an, .012).addScaledVector(palma, .05).sub(p(1)).normalize(), ep = dir.clone().cross(meta).normalize().applyQuaternion(giro), ang = dir.angleTo(meta);
      for (const j of [1, 2, 3]) this.ejes.push([this.h[`${L}HandThumb${j}`], ep, 0, [ang * .8, .3, .45][j - 1], L]);
    }
  }
  /** Qué andares grabados tocan a esta velocidad, y cuánto de cada uno: paseo, trote y carrera. */
  pasos(v) { const S = THREE.MathUtils.smoothstep, t = S(v, 2.4, 4.4), c = S(v, 5.2, 7), A = this.pasea ??= (this.f.porte?.contoneo ?? 1) > 1.05 || /^(juntas|copa)$/.test(this.f.porte?.pose) ? GRABADO.pasea : GRABADO.anda, P = this.ps_ ??= [[], [], []]; P[0][0] = A; P[0][1] = 1 - t; P[1][0] = GRABADO.trota; P[1][1] = t * (1 - c); P[2][0] = GRABADO.corre; P[2][1] = t * c; return P.filter(p => p[1] > .001); }
  gira(n, x, y, z) {
    const b = this.h[n], an = this.an ??= {}, r = an[n] ??= [0, 0, 0], d = this.dirA ?? 0; r[0] = x; r[1] = y; r[2] = z;
    // andar de lado: la cadera se abre hacia donde se va, el tronco se queda mirando al frente y las piernas ponen el resto
    if (d) { if (n === 'Hips') y += d * .5; else if (n === 'Spine' || n === 'Spine1') y -= d * .25; } E.set(x, y, z, 'YXZ'); Q.setFromEuler(E);
    if (d && (n === 'LeftUpLeg' || n === 'RightUpLeg')) { Q2.setFromAxisAngle(ARRIBA, d * .5); Q.premultiply(Q2).multiply(Q2.setFromAxisAngle(ARRIBA, d * -.25)); /* la rodilla dobla hacia donde se anda, casi */ }
    b.quaternion.copy(b.userData.q).multiply(b.userData.wi).multiply(Q).multiply(b.userData.w); }

  /** Brazo en ángulos naturales: cero es colgar recto junto al cuerpo. */
  brazo(n, l, ax, ay, az, fx, fy, fz) {
    const u = this.h[n + 'Arm'], b = this.h[n + 'ForeArm'], C = this._c ??= {}, c = C[n] ??= (() => { const p = m => new THREE.Vector3().setFromMatrixPosition(this.raiz.matrixWorld.clone().invert().multiply(m)), A = p(this.reposo[n + 'Arm']), B = p(this.reposo[n + 'ForeArm']), H = p(this.reposo[n + 'Hand']), ab = new THREE.Vector3(0, -1, 0); const D = new THREE.Quaternion().setFromUnitVectors(B.clone().sub(A).normalize(), ab), F = new THREE.Quaternion().setFromUnitVectors(H.clone().sub(B).normalize(), ab); return { D, Di: D.clone().invert(), F }; })();
    E.set(ax, l * ay, l * az, 'YXZ'); Q.setFromEuler(E).multiply(c.D); u.quaternion.copy(u.userData.q).multiply(u.userData.wi).multiply(Q).multiply(u.userData.w);
    E.set(fx, l * fy, l * fz, 'YXZ'); Q.setFromEuler(E).multiply(c.F).premultiply(c.Di); b.quaternion.copy(b.userData.q).multiply(b.userData.wi).multiply(Q).multiply(b.userData.w);
  }
  /** Largo de muslo y espinilla, en metros del propio cuerpo. */
  mideP() { const p = n => new THREE.Vector3().setFromMatrixPosition(this.reposo[n]), k = this.f.enano ? .66 : 1, x = (a, b) => { const d = p(b).sub(p(a)); return -Math.atan2(d.z, -d.y); }; return { r: [x('LeftUpLeg', 'LeftLeg'), x('LeftLeg', 'LeftFoot')], m: p('LeftUpLeg').distanceTo(p('LeftLeg')) * k, e: p('LeftLeg').distanceTo(p('LeftFoot')) * k }; }
  ponHumor(h, k = 1) { this.humorA = Object.fromEntries(Object.entries(HUMORES[h] ?? {}).map(([a, b]) => [a, b * k])); }
  di(seg) { this.vozT = seg; }
  /** Se pone a hacer algo (un clip de clips.js) o lo deja con `null`. Entra y sale con peso: sentarse y levantarse salen de ahí. */
  haz(n) { if ((this.clip?.n ?? null) === (n ?? null)) return; if (this.h) this.cuelgaArma(!!n && MANOS_LIBRES.has(n)); if (!n) { this.clip = null; return; } const c = CLIPS[n]; if (!c) return; this.clip = { n, c, t: 0 }; this.rasgo ??= Math.random(); if (this.tieneUtil !== c.util) { this.util?.removeFromParent(); this.util = null; this.tieneUtil = c.util; if (c.util && this.agarre) { this.util = this.trastos?.[c.util] ?? util(c.util); this.enMano(this.util, 'Right', EMPUNA_); } } }
  /** Con las manos ocupadas en otra cosa, el acero va al cinto: nadie otea con la espada en la frente ni se cruza de brazos con ella. */
  cuelgaArma(si) {
    if (si === !!this.colgada) return; if (!si) { const { o, p, q } = this.colgada; this.h.RightHand.add(o); o.position.copy(p); o.quaternion.copy(q); this.colgada = null; return; }
    const o = this.h.RightHand.children.find(o => o.userData.mano === 'Right' && o !== this.util && o.visible && !/lanza|arco/.test(o.name)); if (!o || !this.reposo?.Hips) return; this.colgada = { o, p: o.position.clone(), q: o.quaternion.clone() };
    const c = new THREE.Vector3().setFromMatrixPosition(this.reposo.Hips); this.h.Hips.add(o); this.reposo.Hips.clone().invert().multiply(new THREE.Matrix4().compose(c.add(new THREE.Vector3(.2, .06, .02)), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI + .22, 0, -.1)), o.scale)).decompose(o.position, o.quaternion, o.scale);
  }
  haceGesto(g) { this.gesto = { g, t: 0 }; }

  /** Se le va el cuerpo: cae por donde lo empujan, hueso a hueso, y ahí se queda. Ver trapo.js. */
  desploma(o) { if (!this.h || this.monta || !mundo.listo()) return; this.haz(null); this.trapo = new Trapo(this, o); this.tendido = true; }

  /** Quien cae queda tendido sobre la ladera que hay, no horizontal y medio enterrado. */
  tumba(ti) {
    const R = this.raiz.rotation, vaina = k => { for (const o of this.taller?.vainas ?? []) if (o.parent === this.h.Hips) { const q = o.userData.q0 ??= o.quaternion.clone(); o.quaternion.copy(q); if (k) o.quaternion.premultiply(Q2.setFromAxisAngle(LADO, -.55 * k)); } };
    if (ti < .02) { if (this.tumbado) { this.tumbado = null; R.x = R.z = 0; vaina(0); } return; } if (this.caida !== 1) vaina(ti); /* de espaldas, la vaina se echa a un lado: no se clava en el suelo */ if (!this.pisa) { this.tumbado ??= [0, 0]; return; }
    if (!this.tumbado) { R.reorder('XZY'); const p = this.raiz.position, c = (x, z) => THREE.MathUtils.clamp(this.pisa(p.x + x, p.z + z, p.y) - p.y, -.6, .6), d = .75; this.tumbado = [-Math.atan2(c(0, d) - c(0, -d), 2 * d), Math.atan2(c(d, 0) - c(-d, 0), 2 * d)]; }
    R.x = this.tumbado[0] * ti; R.z = this.tumbado[1] * ti;
  }
  /** Brazos y piernas de quien ha caído se posan en el suelo en vez de atravesarlo: el hueso que apunta bajo tierra gira lo justo para que su extremo quede encima. */
  posaCaido() {
    const en = (b, v) => { b.updateWorldMatrix(true, false); return v.setFromMatrixPosition(b.matrixWorld).applyMatrix4(M); };
    this.raiz.updateWorldMatrix(true, false); M.copy(this.raiz.matrixWorld).invert();
    for (const [n, hijo, alto] of [['LeftArm', 'LeftForeArm', .055], ['LeftForeArm', 'LeftHand', .04], ['RightArm', 'RightForeArm', .055], ['RightForeArm', 'RightHand', .04], ['LeftUpLeg', 'LeftLeg', .075], ['LeftLeg', 'LeftFoot', .06], ['RightUpLeg', 'RightLeg', .075], ['RightLeg', 'RightFoot', .06]]) {
      const b = this.h[n], A = en(b, PA), B = en(this.h[hijo], PB); if (B.y >= alto) continue; B.sub(A); const L = B.length(), h = Math.hypot(B.x, B.z); if (L < .01) continue;
      const g = Math.asin(THREE.MathUtils.clamp((alto - A.y) / L, -1, 1)) - Math.atan2(B.y, h); if (g <= 0) continue; if (h > .02) V.set(-B.z / h, 0, B.x / h).negate(); else V.set(-1, 0, 0);
      // giro en el mundo de la persona, llevado al hueso
      Q2.setFromAxisAngle(V, -g); b.parent.matrixWorld.decompose(PA, Q3, PB); this.raiz.getWorldQuaternion(Q4).invert(); Q3.premultiply(Q4); b.quaternion.premultiply(Q3).premultiply(Q2).premultiply(Q3.invert());
    }
  }
  /** Los pies, en el suelo que hay: escalón, cuesta o adoquín. La cadera baja hasta el pie que menos llega y la otra rodilla dobla lo que sobra; la planta se inclina con la pendiente.
   *  `pisa(x, z, y)` da la cota del mundo; `cercano`, si alguien va a fijarse. */
  asienta(dt, aire, ti, mo, po, wc) {
    const mu = Math.min(.42, Math.max(0, this.mu ?? 0)), quiere = this.pisa && this.cercano && mo < .05 && ti < .05 && aire < .3 && !((po?.baja ?? 0) > .3 && wc > .2) ? 1 : 0, k = this.kP = dt ? amortigua(this.kP ?? 0, quiere, 10, dt) : this.kP ?? 0; if (k < .01 && mu < .003 || mo > .05 || ti > .3) return;
    const { m, e } = this.pl, an = this.an, p = this.raiz.position, T = this.raiz.scale.x || 1, ry = this.raiz.rotation.y, rd = ry + (this.dirA ?? 0), s = this.pies_ ??= { Left: [0, 0], Right: [0, 0] }, hx = an.Hips[0], G = {};
    for (const [L, l] of [['Left', 1], ['Right', -1]]) {
      const A = an[L + 'UpLeg'][0] + hx, B = A + an[L + 'Leg'][0], z = -(m * Math.sin(A) + e * Math.sin(B)), y = m * Math.cos(A) + e * Math.cos(B); let g = 0, inc = 0;
      if (k > .01 && quiere) { const x = p.x + (Math.sin(rd) * z + Math.cos(ry) * l * .1) * T, w = p.z + (Math.cos(rd) * z - Math.sin(ry) * l * .1) * T; g = this.pisa(x, w, p.y) - p.y; if (Math.abs(g) > .42) g = 0; /* un bordillo de medio metro no se pisa: se cae por él */ const g2 = this.pisa(x + Math.sin(ry) * .16, w + Math.cos(ry) * .16, p.y) - p.y; if (Math.abs(g2 - g) < .13) inc = Math.atan2(g2 - g, .16); else if (g2 > g && g2 < .42) g = g2; }
      s[L][0] = dt ? amortigua(s[L][0], g, 17, dt) : g; s[L][1] = dt ? amortigua(s[L][1], inc, 14, dt) : inc; G[L] = { A, B, z, y, g: s[L][0] * k / T, i: s[L][1] * k };
    }
    const holgura = L => Math.min(.1, Math.max(0, -G[L].z) * .3) + (1 - this.posa[L]) * .12; /* el pie de atrás se estira de puntillas y el que va por el aire no tira de la cadera */ const cad = Math.min(Math.max(G.Left.g, G.Right.g), G.Left.g + holgura('Left'), G.Right.g + holgura('Right')) - mu; this.h.Hips.position.y += cad; if (!dt) return;
    for (const L of ['Left', 'Right']) {
      const { A, B, z, y, g, i } = G[L], sube = g - cad, w = this.posa[L]; if (sube > .002) {
        const Y = Math.max(.12, y - sube), D = THREE.MathUtils.clamp(Math.hypot(z, Y), Math.abs(m - e) + .05, (m + e) * .998), kn = Math.acos(THREE.MathUtils.clamp((D * D - m * m - e * e) / (2 * m * e), -1, 1)), A2 = Math.atan2(-z, Y) - Math.atan2(e * Math.sin(kn), m + e * Math.cos(kn)), u = an[L + 'UpLeg'], r = an[L + 'Leg'], f = an[L + 'Foot'];
        const pie = f[0] + (B - A2 - kn) - i * w; this.gira(L + 'UpLeg', A2 - hx, u[1], u[2]); this.gira(L + 'Leg', kn, r[1], r[2]); this.gira(L + 'Foot', THREE.MathUtils.clamp(pie, -.85, .75), f[1], f[2]);
      } else if (sube < -.004) { // no llega: estira la rodilla lo que quede y, si aún falta, apoya la punta
        const Y = y - sube, D0 = Math.hypot(z, Y), D = Math.min(D0, (m + e) * .998), kn = Math.acos(THREE.MathUtils.clamp((D * D - m * m - e * e) / (2 * m * e), -1, 1)), A2 = Math.atan2(-z, Y) - Math.atan2(e * Math.sin(kn), m + e * Math.cos(kn)), u = an[L + 'UpLeg'], r = an[L + 'Leg'], f = an[L + 'Foot'], falta = Math.min(.5, (D0 - D) * 5);
        const pie = f[0] + (B - A2 - kn) - i * w + falta * w; this.gira(L + 'UpLeg', A2 - hx, u[1], u[2]); this.gira(L + 'Leg', kn, r[1], r[2]); this.gira(L + 'Foot', THREE.MathUtils.clamp(pie, -.85, .85), f[1], f[2]);
      } else if (Math.abs(i) > .01) { const f = an[L + 'Foot']; this.gira(L + 'Foot', THREE.MathUtils.clamp(f[0] - i * w, -.85, .75), f[1], f[2]); }
    }
  }
  /** Sentado en un dragón: el tronco busca la vertical cuando la silla se inclina, se vence con el viraje y acompaña cada aletazo; la cabeza se queda con el horizonte. */
  cabalga(mo) {
    const { x: x0, z, y } = this.vaiven, x = x0 * (1 - .8 * (this.pr ?? 0)) /* echado, va con el cuello */, sp = this.an.Spine1; this.gira('Spine', this.an.Spine[0] + x * .45 * mo, 0, z * .4 * mo); this.gira('Spine1', sp[0] + x * .4 * mo + y * .5 * mo, 0, z * .35 * mo); this.gira('Spine2', this.an.Spine2[0] + x * .15 * mo - y * .3 * mo, 0, z * .25 * mo); this.h.Hips.position.y += Math.max(0, -y) * .16 * mo;
  }

  /** Avanza la animación. `vel` en m/s; `corre` 0..1. */
  anima(dt) {
    if (!this.h) return; if (this.colgadas && !this.monta) this.descuelga(); if (this.hielo > 0) { this.hielo -= dt; dt *= .08; } /* el instante en que el acero da: todo se clava */ const f = this.f.porte ?? {}, t = (this.t += dt), S = THREE.MathUtils.smoothstep, L1 = THREE.MathUtils.lerp, vs = this.vs = dt ? amortigua(this.vs ?? 0, this.vel, 15, dt) : this.vs ?? this.vel;
    // giro del cuerpo: inclina en la curva y, si está parado, obliga a dar pasitos en vez de rotar como una peonza
    const ry = this.raiz.rotation.y, gy = dt ? THREE.MathUtils.clamp(Math.atan2(Math.sin(ry - (this.ryA ?? ry)), Math.cos(ry - (this.ryA ?? ry))) / dt, -5, 5) : 0, vg = this.vg = amortigua(this.vg ?? 0, gy, 8, dt); this.ryA = ry; const v = this.monta || this.tendido ? vs : Math.max(vs, Math.abs(vg) > .35 ? Math.min(.8, Math.abs(vg) * .3) : 0);
    // hacia dónde va de verdad el cuerpo respecto a su frente: de lado se camina de lado, y hacia atrás los pasos van al revés
    { const p = this.raiz.position, o = this.poA ??= p.clone(), dx = p.x - o.x, dz = p.z - o.z, sp = dt ? Math.hypot(dx, dz) / dt : 0; o.copy(p); let q = this.dirA ?? 0; if (dt) { q = 0; if (sp > .22 && sp < 9 && this.vel > .15 && !this.monta && !this.tendido) { q = dif(Math.atan2(dx, dz) - ry); const m = Math.abs(q); this.atras = m > 1.95 || this.atras && m > 1.45; if (this.atras) q = dif(q - Math.PI); q = THREE.MathUtils.clamp(q, -1.6, 1.6); if (Math.abs(q) < .12) q = 0; } else this.atras = false; this.dirA = amortigua(this.dirA ?? 0, q, 7, dt); if (Math.abs(this.dirA) < .004) this.dirA = 0; } }
    /* agachado de verdad: la cadera baja, las rodillas doblan, el pecho se echa adelante y la cara sigue al frente */ const ag = this.ag = amortigua(this.ag ?? 0, this.monta || this.trepando || this.tendido || this.rinde || this.gp ? 0 : Math.max(0, (this.agacha ?? 0) * (1 - (this.gu ?? 0) * .45) * (1 - (this.aire ?? 0))), 13, dt);
    const ladeo = THREE.MathUtils.clamp(vg * vs * .03, -.2, .2), tira = (this.tira = amortigua(this.tira ?? 0, THREE.MathUtils.clamp((this.vel - vs) * .1, -.17, .17), 9, dt)) + .22 * ag;
    const and = this.mezclaAndar = amortigua(this.mezclaAndar, v > .15 ? 1 : 0, 14, dt), corre = S(v, 2.4, 4.4);
    this.corre = corre; const zanc = (this.f.enano ? .72 : 1) * L1(Math.min(.8, .34 + .23 * v), 1.5, corre) * (f.zancada ?? 1) * (f.amplitud ?? 1); this.fase += (this.atras ? -1 : 1) * dt * v / zanc * Math.PI; const s = Math.sin(this.fase), c = Math.cos(this.fase), a = and;
    const P = (this.taller ?? this.molde?.taller)?.capa && CON_CAPA[f.pose] || POSES[f.pose ?? 'natural'], N = POSES.natural, jad = this.jad = THREE.MathUtils.clamp((this.jad ?? 0) + dt * (this.tendido || this.monta ? -.3 : corre * a * .12 + (this.gp ? .1 : 0) - .055), 0, 1), resp = (this.fR = (this.fR ?? t * 1.5) + dt * ((f.ritmo ?? 1.5) + jad * 3.4), Math.sin(this.fR) * (1 + jad * 2.6)), peso = Math.sin(t * .37 + this.id.length) * (1 - a) * (1 - ag);
    const pl = this.pl ??= this.mideP(), fas = ((this.fase / 6.28318 + .75) % 1 + 1) % 1, pasos = this.pasos(v), apoyo = L1(.62, .3, corre), amp = Math.asin(Math.min(.74, apoyo * zanc / ((pl.m + pl.e) * 1.12))), rod = (.8 + corre * 1.2) * ((this.taller ?? this.molde?.taller)?.vuelo?.y < .4 ? 1 - corre * .5 : 1) /* con falda larga no se corre con el talón en alto */, lat = Math.sin(this.fase - .55 + corre * .15), bote = Math.cos(this.fase * 2 + .5) * a, gr = (k, e) => pasos.reduce((o, [g, w]) => o + angulo(g, k, e, enPaso(g, fas, apoyo)) * w, 0), vivo = f.amplitud ?? 1, cad = -gr('Hips', 1) * a * vivo + s * .05 * a, tor = s * (.085 + .06 * corre) * a, aire = this.aire ?? 0;
    // piernas
    const ab = (f.apertura ?? .05) * (1 - a * .7) - .095;
    // Cada pierna pisa y vuela por separado: mientras apoya, el pie va clavado al suelo; en el aire, la rodilla dobla y la punta despega la última.
    const cic = this.fase / 6.28318 + .75; let alza = 0, llega = 0, alcanza = 0; this.posa ??= {};
    // El muslo sale del pie, no al revés: se fija dónde pisa y se deduce el ángulo contando la rodilla, la inclinación de la cadera y el talón que despega. Así no patina.
    const hx0 = corre * .13 * a + bote * .018 + tira, largo = apoyo * zanc / (this.raiz.scale.x || 1), /* cuánto de la zancada grabada se da a este paso: despacio, todo es más corto */ am_ = THREE.MathUtils.clamp(largo / (pl.m + pl.e) / pasos.reduce((o, [g, w]) => o + g.abarca * w, 0), .4, 1.08), centro = pasos.reduce((o, [g, w]) => o + g.centro * w, 0) * (pl.m + pl.e) * am_ * (1 - ag), dob = am_ * (1 - .75 * ag), mide_ = (x, des) => { /* muslo, rodilla, pie y punta de la animación en este momento de la zancada, mirando al suelo */ const o = [0, 0, 0, 0]; for (const [g, w] of pasos) { const q = enPaso(g, x, apoyo) + (des ? g.desfase : 0), t = q % 1, n = des ? 'Right' : 'Left', m = angulo(g, 'Hips', 0, t) + angulo(g, n + 'UpLeg', 0, t), r = angulo(g, n + 'Leg', 0, t); o[0] += m * w; o[1] += r * w; o[2] += (m + r + angulo(g, n + 'Foot', 0, t)) * w; o[3] += angulo(g, n + 'ToeBase', 0, t) * w; } return o; }, pisada = (u, l) => {
      const [, kg, pg] = mide_(Math.min(.9999, u) * apoyo, l < 0), kn = Math.max(.04, kg * dob) + 1.2 * ag, pie = THREE.MathUtils.clamp(pg * dob, -.5, .95) * (1 - S(u, 0, .16) * (1 - S(u, .5, .72))) /* en medio del apoyo, la planta entera en el suelo */;
      const D = Math.sqrt(pl.m * pl.m + pl.e * pl.e + 2 * pl.m * pl.e * Math.cos(kn)), z = (1 - 2 * u) * largo + centro + rueda(pie) - l * .09 * Math.sin(cad); return [-Math.asin(THREE.MathUtils.clamp(z / D, -.8, .8)) - Math.atan2(pl.e * Math.sin(kn), pl.m + pl.e * Math.cos(kn)) - hx0, kn, pie];
    };
    let vuelo_ = 0; const hasta = ([up, kn, pie]) => pl.m * Math.cos(up + hx0) + pl.e * Math.cos(up + kn + hx0) + (pie > 0 ? .13 : -.05) * Math.sin(pie);
    for (const [L, des, l] of [['Left', 0, 1], ['Right', .5, -1]]) {
      const x = ((cic + des) % 1 + 1) % 1; let q, kn, pie, punta, up;
      this.posa[L] = 1 - a * +(x >= apoyo); if (x < apoyo) { const u = x / apoyo; [up, kn, pie] = pisada(u, l); punta = -Math.max(0, pie); /* los dedos no se levantan hasta el final */ }
      else { /* por el aire, la pierna hace lo grabado; lo que al despegar y al posar le falte para empalmar con el apoyo, se reparte por el camino */ const u = (x - apoyo) / (1 - apoyo), G0 = mide_(apoyo, l < 0), G1 = mide_(.9999, l < 0), g = mide_(x, l < 0), A0 = pisada(1, l), A1 = pisada(0, l), w = S(u, 0, 1), falda = (this.taller ?? this.molde?.taller)?.vuelo?.y < .4 ? 1 - corre * .4 : 1, em = (i, e) => g[i] * e + L1(A0[i] - G0[i] * e, A1[i] - G1[i] * e, w), hx1 = hx0; kn = em(1, dob) * (1 - (1 - falda) * Math.sin(Math.PI * u)); up = (g[0] - hx1) * dob + L1(A0[0] - (G0[0] - hx1) * dob, A1[0] - (G1[0] - hx1) * dob, w); pie = em(2, dob); punta = L1(-Math.max(0, A0[2]), 0, S(u, 0, .35)); if (x < .5) alza = Math.max(alza, Math.sin(Math.PI * Math.min(1, (x - apoyo) / Math.max(.01, .5 - apoyo))) * (apoyo < .5 ? 1 : 0)); }
      let to = THREE.MathUtils.clamp(pie - up - kn - hx0, -.6 - .45 * ag, .6 + .3 * ag); if (x < apoyo) llega = Math.max(llega, hasta([up, kn, pie])); else if (x < .5) vuelo_ = L1(hasta(pisada(1, l)), hasta(pisada(0, -l)), (x - apoyo) / (.5 - apoyo)); up *= a; kn *= a; to *= a; if (aire) { up = L1(up, l > 0 ? -.75 : -.1, aire); kn = L1(kn, l > 0 ? 1 : .55, aire); }
      let sep = 0; if (ag > .01 && a < .99) { /* quieto: una rodilla arriba y la otra casi en tierra, con ese talón en alto */ const w = ag * (1 - a), Z = l > 0 ? .2 : -.17, tal = l > 0 ? 0 : .75, h = (pl.m + pl.e) * .56 - (l > 0 ? 0 : .085), D2 = Math.min((pl.m + pl.e) ** 2 * .98, h * h + Z * Z), k = Math.acos((D2 - pl.m * pl.m - pl.e * pl.e) / (2 * pl.m * pl.e)), x0 = -Math.atan2(Z, h) - Math.atan2(pl.e * Math.sin(k), pl.m + pl.e * Math.cos(k)) - tira; up = L1(up, x0, w); kn = L1(kn, k, w); to = L1(to, tal - x0 - k - tira, w); punta = L1(punta * a, -tal * .9, w) / Math.max(a, .001); sep = l * .2 * w; }
      if (ag > .01) { const w = up + hx0, r = w + kn, g = r + to; alcanza = Math.max(alcanza, pl.m * Math.cos(w) + pl.e * Math.cos(r) + (g > 0 ? .13 : -.05) * Math.sin(g)); /* los huesos en reposo no cuelgan a plomo: muy doblados, esa diferencia ya se nota en el suelo */ up -= pl.r[0] * ag; kn -= (pl.r[1] - pl.r[0]) * ag; to += pl.r[1] * ag; }
      this.gira(L + 'UpLeg', up + (1 - a) * (l * peso * .035), gr(L + 'UpLeg', 1) * a, l * ab + sep); this.gira(L + 'Leg', kn + (1 - a) * Math.max(0, l * peso) * .12, 0, 0); this.gira(L + 'Foot', to - (1 - a) * Math.max(0, l * peso) * .06, 0, -l * ab * .8); this.gira(L + 'ToeBase', punta * a, 0, 0);
    }
    if (!llega) llega = vuelo_;
    // tronco
    const H = this.h.Hips; H.position.copy(H.userData.p); /* la cadera baja lo justo para que el pie de apoyo toque suelo, y salta solo cuando los dos van por el aire */ const bot = (Math.min(0, llega - pl.m - pl.e) + alza * corre * .075 * (f.peso ?? 1)) * a * (1 - aire), baja = ag > .01 ? L1(bot, alcanza - pl.m - pl.e, Math.min(1, ag * 4)) : bot; /* agachado, la cadera queda donde la dejan las rodillas, también al arrancar y al pararse */ V.set(peso * .018 + s * .012 * a, baja - this.baja, -.03 * ag); H.position.add(V);
    this.gira('Hips', corre * .13 * a + bote * .018 + tira, -cad, peso * .025 + gr('Hips', 2) * a * (f.contoneo ?? 1) - ladeo); const encorva = f.encorva ?? 0;
    const tw = ['Spine', 'Spine1', 'Spine2'].map(k => [gr(k, 1) * a * vivo, gr(k, 2) * a]); this.gira('Spine', .02 + encorva * .4 + corre * .13 * a - bote * .022 + .24 * ag, tw[0][0], -peso * .03 + tw[0][1] + ladeo * .35); this.gira('Spine1', encorva * .4 + resp * .008 + corre * .05 * a + .2 * ag, tw[1][0], -peso * .015 + tw[1][1]); this.gira('Spine2', encorva * .3 + resp * .014 - (f.pecho ?? 0) * .1 - bote * .012, tw[2][0], tw[2][1]);
    // brazos
    const g = this.gesto; let gk = 0; if (g) { g.t += dt; const T = GESTOS[g.g].t; gk = Math.sin(Math.min(1, g.t / T) * Math.PI); gk = THREE.MathUtils.smoothstep(gk, 0, .7); if (g.t > T) this.gesto = null; }
    // pelea: guardia, golpes, bloqueo y suelo
    const gu = this.gu = amortigua(this.gu ?? 0, this.enGuardia ? 1 : 0, 12, dt), bl = this.bl = amortigua(this.bl ?? 0, this.bloquea ? 1 : 0, 22, dt), dl = this.dl = amortigua(this.dl ?? 0, 0, 5, dt), ti = this.ti = amortigua(this.ti ?? 0, this.tendido ? 1 : 0, this.tendido ? 6 : 4, dt), rd = this.rd = amortigua(this.rd ?? 0, this.rinde ? 1 : 0, 4, dt), mo = this.mo = amortigua(this.mo ?? 0, this.monta ? 1 : 0, 12, dt), gp = this.gp, gz = { pie: 0, baja: 0, inc: 0, alza: 0, v: 0 }, zp = this.zp ??= { pie: 0, baja: 0, inc: 0, alza: 0 }; let gb = null, gt = 0; if (gp) { gp.t += dt; const q = Math.min(1, gp.t / gp.T), k = gp.g.k; let i = 0; while (i < k.length - 2 && q > k[i + 1][0]) i++; const u0 = THREE.MathUtils.smoothstep(q, k[i][0], k[i + 1][0]), x0 = THREE.MathUtils.clamp((q - k[i][0]) / (k[i + 1][0] - k[i][0]), 0, 1), u = gp.g.fino ? x0 : i === 1 ? 1 - (1 - x0) ** 3 /* el filo sale de golpe */ : i === 0 ? 1 - (1 - x0) ** 2 * (1 + x0 * .3) : u0; gb = [k[i][1], k[i + 1][1], u]; gt = THREE.MathUtils.lerp(k[i][2], k[i + 1][2], u); for (const c of ['pie', 'baja', 'inc', 'alza']) gz[c] = THREE.MathUtils.lerp(k[i][3]?.[c] ?? 0, k[i + 1][3]?.[c] ?? 0, u); if (gp.g.vuelta) gz.v = -6.28318 * THREE.MathUtils.smoothstep(q, .22, .74); if (gp.t > gp.T) this.gp = null; }
    gt = this.gt = amortigua(this.gt ?? 0, gt, 34, dt); for (const c in zp) zp[c] = amortigua(zp[c], gz[c], 32, dt); if (gu > .01 || gb || dl > .01 || Math.abs(gt) > .01) { this.gira('Hips', corre * .13 * a + tira, -cad + gt * .42 - gu * .18, -ladeo); this.gira('Spine1', gu * .1 + Math.abs(gt) * .16 - dl * .5 * (this.dlF ?? 1), gt * .6, dl * .3 * (this.dlL ?? 0) - gt * .1); this.gira('Spine2', gu * .06 + Math.abs(gt) * .06, gt * .54, 0); if (a < .9) for (const [L, l] of [['Left', 1], ['Right', -1]]) { const k = gu * (1 - a); this.gira(L + 'UpLeg', -.38 * k * (l > 0 ? 1 : -.35) - .12 * k, 0, l * (.09 * k - .05)); this.gira(L + 'Leg', .42 * k, 0, 0); this.gira(L + 'Foot', -.1 * k * l, 0, 0); H.position.y -= .03 * k; } }
    // zancada, rodillas y peso del golpe: se pega con todo el cuerpo, no solo con el codo
    if (Math.abs(zp.pie) + zp.baja + Math.abs(zp.inc) + zp.alza > .01) { const w = 1 - a * .75, pi = zp.pie * w, ba = zp.baja * w, al = zp.alza; this.gira('LeftUpLeg', -.52 * pi - ba * 1.9 - .1 * gu, 0, .05); this.gira('LeftLeg', Math.max(0, .42 * Math.max(0, pi) + ba * 3.2 + .1), 0, 0); this.gira('LeftFoot', pi > 0 ? .08 * pi - ba * 1.3 : -.3 * pi - ba, 0, 0); if (al > .02) { this.gira('RightUpLeg', -1.15 * Math.min(1.3, al), 0, 0); this.gira('RightLeg', al > 1 ? 1.4 - 2 * (al - 1) : 1.4 * al, 0, 0); this.gira('RightFoot', -.4 * al, 0, 0); } else { this.gira('RightUpLeg', .5 * pi - ba * 1.4, 0, -.06); this.gira('RightLeg', Math.max(0, ba * 3 - .35 * Math.min(0, pi) + .08), 0, 0); this.gira('RightFoot', -.25 * Math.max(0, pi) - ba * 1.2, 0, 0); } H.position.y -= ba * .55 + Math.abs(pi) * .035; this.gira('Hips', corre * .13 * a + tira + zp.inc * .42, -cad + gt * .42 - gu * .18 + gz.v, -ladeo); this.gira('Spine', .02 + encorva * .4 + zp.inc * .45, s * .05 * a, ladeo * .35); }
    // encajar un golpe: el tronco se vence hacia atrás, la rodilla cede y la cabeza va después
    if (dl > .02) { const c = this.dlL ??= 1; this.gira('Hips', tira - .12 * dl * (this.dlF ?? 1), .28 * dl * c, .1 * dl * c); this.gira('RightLeg', .35 * dl, 0, 0); this.gira('RightUpLeg', .3 * dl, 0, 0); H.position.y -= .05 * dl; } else this.dlF = 1;
    if (rd > .01) { this.gira('LeftUpLeg', -1.5 * rd, 0, -.05); this.gira('LeftLeg', 1.5 * rd, 0, 0); this.gira('RightUpLeg', .05 * rd, 0, .05); this.gira('RightLeg', 1.55 * rd, 0, 0); this.gira('RightFoot', .6 * rd, 0, 0); H.position.y -= rd * .42; this.gira('Spine1', .25 * rd, 0, 0); }
    if (this.av?.silla) this.av.silla.value.x = mo > .6 && !this.pegado ? this.alto * .53 : 0;
    const pr = this.pr = mo * (this.pegado ?? 0); /* a pelo se va echado sobre el cuello, agarrado a las escamas: la cadera se vuelca, el lomo la sigue y la cara mira adelante */ if (pr > .01) this.gira('Hips', pr * 1.5, 0, 0);
    if (mo > .01) { for (const [L, l] of [['Left', 1], ['Right', -1]]) { const t = this.pata; if (t?.m && !pr) { for (const [n, q] of [['UpLeg', t.m], ['Leg', t.e], ['Foot', t.p]]) this.gira(L + n, q[0] * mo, l * q[1] * mo, l * q[2] * mo); continue; } const [up, sp, kn] = [-1.15, .62, 1.25]; this.gira(L + 'UpLeg', up * mo * (1 - pr) - pr * .12, 0, l * (sp + (.3 - sp) * pr) * mo); this.gira(L + 'Leg', (kn + (.3 - kn) * pr) * mo, 0, 0); this.gira(L + 'Foot', (THREE.MathUtils.clamp(-(up + kn), -.6, .6) * (1 - pr) + .9 * pr) * mo, 0, -l * sp * .5 * mo); } this.gira('Spine1', .22 * mo - pr * .3, 0, 0); }
    const deAntes = ti > .01 && ti < .3 ? ['Hips', 'LeftUpLeg', 'LeftLeg', 'RightUpLeg', 'RightLeg', 'RightFoot', 'Spine1'].map(n => [n, ...this.an[n]]) : null;
    if (ti > .01) { // de espaldas, de bruces o de costado: primero ceden las rodillas, luego cae el resto
      const m = this.caida ??= (Math.random() * 3) | 0, ro = Math.sin(Math.min(1, ti * 1.15) * Math.PI) * .9, e = S(ti, .12, 1), y = H.userData.p.y - .13 - this.baja; if (m === 1) { this.gira('Hips', 1.46 * e, .35 * e, -.1 * e); this.gira('LeftUpLeg', -.2 * e - ro * .5, 0, .16); this.gira('LeftLeg', .35 * e + ro * 1.1, 0, 0); this.gira('RightUpLeg', .12 * e - ro * .4, 0, -.1); this.gira('RightLeg', .2 * e + ro, 0, 0); } else if (m === 2) { const w = this.caidaL ?? 1; this.gira('Hips', -.5 * e, .7 * e * w, 1.42 * e * w); this.gira('LeftUpLeg', -.75 * e - ro * .3, 0, .05); this.gira('LeftLeg', 1.05 * e + ro * .5, 0, 0); this.gira('RightUpLeg', -.3 * e, 0, -.05); this.gira('RightLeg', .6 * e + ro * .6, 0, 0); } else { this.gira('Hips', -1.48 * e, .3 * e, .1 * e); this.gira('LeftUpLeg', -.35 * e - ro * .5, 0, .12); this.gira('LeftLeg', .6 * e + ro * .8, 0, 0); this.gira('RightUpLeg', -.1 * e - ro * .4, 0, -.14); this.gira('RightLeg', .06 * e + ro * .5, 0, 0); this.gira('RightFoot', .5 * e, 0, -.3 * e); } H.position.y -= ti * y; if (e > .3) { this.gira('Spine1', (m === 1 ? -.05 : .06) * e, .12 * e, 0); } } else if (!this.tendido) this.caida = null;
    if (deAntes) { const w = S(ti, .01, .3); for (const [n, x, y, z] of deAntes) { const q = this.an[n]; this.gira(n, L1(x, q[0], w), L1(y, q[1], w), L1(z, q[2], w)); } } /* de pie a tendido y al revés, sin escalón */
    // oficio, charla, asiento o susto. Al soltarlo, la última postura se deshace poco a poco
    if (this.clip) { const q = this.clip; q.t += dt * (.88 + (this.rasgo ?? .5) * .24); this.post = q.c.f(q.t + (this.rasgo ?? 0) * 7 * (q.n === 'susto' ? 0 : 1), this.rasgo ?? .5, this); this.postP = q.c; if (q.n === 'susto') this.post = q.c.f(q.t, this.rasgo ?? .5, this); } const wc = this.wc = amortigua(this.wc ?? 0, this.clip && !(gu > .3) && !this.tendido ? 1 : 0, this.postP?.sienta ? 4.2 : 7.5, dt), po_ = wc > .004 ? this.post : null; if (this.util) this.util.visible = wc > .35;
    if (po_) { const w = S(wc, 0, 1), wp = w * (1 - a), tr = po_.tronco ?? [0, 0, 0]; if (po_.P && wp > .01) for (const L of ['Left', 'Right']) { const [x, y, z, gy, gz] = po_.P[L[0]]; this.gira(L + 'UpLeg', x * wp, (gy ?? 0) * wp, gz != null ? L1((L === 'Left' ? 1 : -1) * ab, gz, wp) : (L === 'Left' ? 1 : -1) * (ab + (po_.baja > .3 ? .16 * wp : 0))); this.gira(L + 'Leg', y * wp, 0, 0); this.gira(L + 'Foot', z * wp, 0, 0); } H.position.y -= (po_.baja ?? 0) * wp * (this.f.enano ? .7 : 1); if (po_.cadera && wp > .01) this.gira('Hips', L1(this.an.Hips[0], po_.cadera[0], wp), L1(this.an.Hips[1], po_.cadera[1], wp), L1(this.an.Hips[2], po_.cadera[2], wp)); this.gira('Spine', .02 + tr[0] * .4 * w, tr[1] * .35 * w + s * .05 * a, tr[2] * .4 * w); this.gira('Spine1', tr[0] * .35 * w + resp * .008, tr[1] * .35 * w + s * .05 * a, tr[2] * .3 * w); this.gira('Spine2', tr[0] * .25 * w + resp * .014, tr[1] * .3 * w + s * .05 * a, tr[2] * .3 * w); }
    // al tocar suelo tras un salto, las piernas ceden según de dónde se venga
    { const y = this.raiz.position.y; if (dt) { const vy = (y - (this.yA ?? y)) / dt; if (aire > .55) this.vCae = Math.min(this.vCae ?? 0, Math.max(-14, vy)); else if (this.vCae && aire < .5) { this.muV = -this.vCae * .62; this.vCae = 0; } this.yA = y; } if (this.mu || this.muV) { for (let r = dt; r > 0; r -= 1 / 60) { const h = Math.min(r, 1 / 60); this.muV = (this.muV ?? 0) + (-(this.mu ?? 0) * 150 - (this.muV ?? 0) * 19) * h; this.mu = (this.mu ?? 0) + this.muV * h; } if (Math.abs(this.mu) + Math.abs(this.muV) < .002) this.mu = this.muV = 0; } }
    if (this.trapo) { if (this.tumbado) this.tumba(0); } else this.tumba(ti); const na = this.na = amortigua(this.na ?? 0, this.nada && !this.tendido && !this.monta ? 1 : 0, 5, dt); if (!this.trapo && na < .2) this.asienta(dt, aire, ti, mo, po_, wc); if (this.mu > .003) { const q = Math.min(.5, this.mu); this.gira('Spine', this.an.Spine[0] + q * .9, this.an.Spine[1], this.an.Spine[2]); }
    if (mo > .01 && this.vaiven) this.cabalga(mo);
    const br = (.5 + corre * .62) * (f.brazos ?? 1), G = g && GESTOS[g.g].pose, mz = THREE.MathUtils.lerp;
    for (const [L, q, l, qr] of [['L', s, 1, lat], ['R', -s, -1, -lat]]) {
      const n = l > 0 ? 'Left' : 'Right', ab2 = (f.abre ?? 0) * (1 - corre), po = P[L], na = N.L, k = a * (1 - (po && FIJA[f.pose] ? FIJA[f.pose] * (L === 'R' && f.pose !== 'juntas' ? 1 : 1 - corre) : 0)), ge = G?.[L], v = (i, j) => { let e = mz((po ?? na)[i]?.[j] ?? 0, gr((l > 0 ? 'Left' : 'Right') + TRAMO[i], j) * (i === 2 ? .15 : i === 1 ? .55 + .45 * corre : 1), k); if (po_?.[L]) e = mz(e, po_[L][i]?.[j] ?? 0, wc); if (gu > .001) e = mz(e, (L === 'L' && !this.esc ? LIBRE : GUARDIA[L])[i]?.[j] ?? 0, gu * (1 - corre * a * .5)); if (gb) { const A = gb[0]?.[L]?.[i]?.[j] ?? e, B = gb[1]?.[L]?.[i]?.[j] ?? e; e = mz(A, B, gb[2]); } if (bl > .001) e = mz(e, BLOQUEO[L][i]?.[j] ?? 0, bl); if (mo > .001) e = mz(e, RIENDA[L][i]?.[j] ?? 0, mo); if (ti > .001) e = mz(e, SUELO[L][i]?.[j] ?? 0, ti); if (ge) e = mz(e, ge[i]?.[j] ?? 0, gk); /* inercia: ninguna postura, golpe o gesto entra de sopetón */ const B = (this.inercia ??= { L: [], R: [] })[L], n = i * 3 + j; return B[n] = dt && B[n] != null ? amortigua(B[n], e, gb ? 44 : 20, dt) : e; }, oc = Math.sin(t * .8 + l) * .012;
      this.brazo(n, l, v(0, 0) - ab2 + (q * (.2 + br * .32) * (1 - corre * .4) + .2 * (1 - corre)) * k + oc - aire * .3 - .5 * ag * (1 - gu) * (l > 0 ? 1.15 : .8), v(0, 1), v(0, 2) + ab2 * .35 + aire * .5, v(1, 0) - .62 * ag * (1 - gu), v(1, 1), v(1, 2)); this.gira(n + 'Hand', v(2, 0), l * v(2, 1), l * v(2, 2));
      { /* la clavícula acompaña: sube con el brazo alto y se adelanta al alcanzar */ const B = this.inercia[L], el = Math.acos(THREE.MathUtils.clamp(Math.cos(B[0]) * Math.cos(B[2]), -1, 1)); this.gira(n + 'Shoulder', 0, -l * .15 * THREE.MathUtils.clamp(-B[0], -.7, 1.5) * (1 - mo), l * (resp * .012 - (f.hombros ?? 0) + .3 * S(el, .75, 2.5))); }
    }
    const pn = na > .01 ? nada(this, na, dt) : 0;
    this.embraza(Math.max(gu, bl, this.clip?.n === 'escudo' ? wc : 0), ti);
    const cierra = { Left: f.puno?.includes('L') || this.lleva?.includes('L') || this.util?.visible && A_DOS[this.tieneUtil] ? 1 : Math.max(Math.max(gu, gb ? 1 : 0) * .55, mo * .9 /* las riendas */), Right: f.puno?.includes('R') || this.lleva?.includes('R') || gu > .3 || this.armada || this.util?.visible ? 1 : mo * .9 }, suelta = .28 + corre * .5 * a; let nd = 0;
    for (const [b, e, q, puno, L] of this.ejes) { nd++; const ap = po_ && this.postP.indice && L === 'Right' && !this.armada ? wc : 0; /* señala: el índice tendido y los demás recogidos */ Q.setFromAxisAngle(e, L1(L1((suelta + .05 * Math.sin(t * .6 + nd * .9)) * q, puno, cierra[L]), q === .8 ? .06 : puno * .92, ap)); b.quaternion.copy(b.userData.q).multiply(b.userData.wi).multiply(Q).multiply(b.userData.w); }
    if (ti > .2 && !this.trapo) this.posaCaido();
    // mirada
    let yw = Math.sin(t * .23 + this.id.length * 3) * .16 * (1 - a) + THREE.MathUtils.clamp(vg * .22, -.5, .5) /* los ojos llegan a la curva antes que los pies */, pt = Math.sin(t * .31) * .04 + jad * .06 * (1 - a);
    if (this.mira) { this.raiz.worldToLocal(V.copy(this.mira)); const d = Math.hypot(V.x, V.z); if (V.z > -d * .55) { yw = THREE.MathUtils.clamp(Math.atan2(V.x, V.z), -1.1, 1.1); pt = THREE.MathUtils.clamp(-Math.atan2(V.y - (this.yCabeza ?? 1.6), d), -.5, .5); } }
    if (po_?.cabeza) { yw = L1(yw, po_.cabeza[1], wc * (this.mira ? .35 : 1)); pt = L1(pt, po_.cabeza[0], wc * (this.mira ? .4 : 1)); }
    this.cab.x = amortigua(this.cab.x, yw, 5, dt || 1); this.cab.y = amortigua(this.cab.y, pt, 5, dt || 1); this.ojea(dt, yw, pt); const habla = this.voz * .05 * Math.sin(t * 5.3), incl = f.cabeza ?? 0;
    this.gira('Neck', this.cab.y * .4 - encorva * .45 - dl * .3 * (this.dlF ?? 1) * (1 - ti) - (this.vaiven?.x ?? 0) * .3 * mo - pr * .75 - pn * .62 - .3 * ag, this.cab.x * .42, (this.vaiven?.c ?? 0) * .5 * mo); this.gira('Head', this.cab.y * .6 - encorva * .5 + habla - (this.vaiven?.x ?? 0) * .3 * mo - pr * .75 - pn * .6 - .34 * ag, this.cab.x * .5, incl * (1 - a) + habla * .4 + (this.vaiven?.c ?? 0) * .5 * mo);
    if (this.trapo) { const r = this.trapo; if (this.tendido) { r.va = null; r.paso(dt); r.pinta(); } else if (!r.vuelve(dt)) this.trapo = null; }
    if (this.util?.visible) coloca(this);
    if (this.av.regazo) { const r = this.av.regazo.value; r.z = this.postP?.sienta ? wc * (1 - a) : mo - (this.pr ?? 0); if (r.z > .01) { const b = this.h.LeftLeg; b.updateWorldMatrix(true, false); this.raiz.worldToLocal(V.setFromMatrixPosition(b.matrixWorld)); r.x = V.y + .06; r.y = V.z; } }
    if (dt && !this.trapo && !this.tumbado && !this.monta) this.mece(dt, and, this.taller?.vainas ?? this.vainas);
    if (this.av.suelo) this.av.suelo.value = this.trapo || this.na > .3 ? 0 : 1; if (this.av.miembros && this.h.LeftArm) { if (this.trapo || this.na > .3) for (const q of this.av.miembros.value) q.set(0, 0, 9, 0); else this.estorba(); } /* caído, el paño sigue al cuerpo: ni busca el suelo de quien está de pie ni esquiva piernas que ya no están debajo */
    // cara
    this.parp -= dt; const pz = this.parp < .16 ? Math.sin(Math.max(0, this.parp) / .16 * Math.PI) : 0; if (this.parp < 0) this.parp = 1.6 + Math.random() * 4.2;
    this.vozT = Math.max(0, this.vozT - dt); this.voz = amortigua(this.voz, this.vozT > 0 ? 1 : 0, 12, dt); const hb = this.voz * (.16 + .2 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 5.7 + 1)));
    for (const k of new Set([...Object.keys(this.humor), ...Object.keys(this.humorA)])) { const e = amortigua(this.humor[k] ?? 0, this.humorA[k] ?? 0, 5, dt || 1); this.humor[k] = e; this.av.setExpression(k, e); }
    const baj = Math.max(0, (this.av.ojo?.value.y ?? 0) - .04) * 1.1; /* al mirar abajo, el párpado va detrás */ this.av.setExpression('eyeBlinkLeft', Math.max(pz, (this.humor.eyeBlinkLeft ?? 0) + baj)); this.av.setExpression('eyeBlinkRight', Math.max(pz, (this.humor.eyeBlinkRight ?? 0) + baj)); this.av.setExpression('jawOpen', hb + (this.humor.jawOpen ?? 0)); this.av.setExpression('mouthFunnel', this.voz * .25 * Math.max(0, Math.sin(t * 6.3)));
    if (this.av.tiron && dt) { this.vuela_(dt, vg); if (this.pr) this.av.tiron.value.y -= this.pr * .5; /* tendida, la falda le cae encima */ }
    if (this.av.avance) this.av.avance.value = amortigua(this.av.avance.value, Math.min(1.1, v / 5.5), 3, dt);
  }
  /** Los ojos llegan antes que la cabeza y nunca están quietos del todo: saltan de un punto a otro, y en los saltos largos se parpadea. */
  ojea(dt, yw, pt) {
    const o = this.av.ojo?.value; if (!o || !dt) return; const s = this.sac ??= { t: 0, x: 0, y: 0 }; if ((s.t -= dt) <= 0) { const k = this.mira ? .045 : .13; s.t = .35 + Math.random() * (this.mira ? 1.3 : 2.4); s.x = (Math.random() * 2 - 1) * k; s.y = (Math.random() * 2 - 1) * k * .5; }
    const c = THREE.MathUtils.clamp, x = c(yw - this.cab.x * .92 + s.x, -.42, .42), y = c(pt - this.cab.y + s.y, -.2, .26); if (Math.abs(x - o.x) > .24 && this.parp > .4 && Math.random() < .5) this.parp = .16; const k = 1 - Math.exp(-38 * dt); o.x += (x - o.x) * k; o.y += (y - o.y) * k;
  }
  /** La capa y la falda, colgadas de un muelle: lo que acelera el cuerpo, la tela lo acusa al revés y tarde, y luego se mece hasta parar. */
  vuela_(dt, vg) {
    const m = this.mu_ ??= { a: this.raiz.position.clone(), v: new THREE.Vector3(), x: new THREE.Vector3(), d: new THREE.Vector3() }, p = this.raiz.position, h = Math.min(dt, .05), ry = this.raiz.rotation.y, u = this.av.tiron.value; V.subVectors(p, m.a).divideScalar(dt); m.a.copy(p); if (this.monta || V.length() > 30) { V.set(0, 0, 0); m.v.set(0, 0, 0); } /* lo lleva un animal o lo han movido de sitio: no corre. El muelle sigue hasta su reposo; si se saliera aquí, lo que se suma después se iría acumulando y la falda crecería sin fin */
    const sx = V.x * Math.cos(ry) - V.z * Math.sin(ry), sz = V.x * Math.sin(ry) + V.z * Math.cos(ry), q = 1 - Math.exp(-9 * h); m.v.x += (sx - m.v.x) * q; m.v.z += (sz - m.v.z) * q; m.v.y += (V.y - m.v.y) * q;
    // adónde quiere irse: contra el viento de andar de lado, barrida por el giro, arriba si se cae; y el tirón de lo que acaba de cambiar
    const k = this.monta || this.trapo ? 0 : 1, X = k * (-.075 * m.v.x + .085 * vg), Y = k * THREE.MathUtils.clamp(-m.v.y * .06, -.06, .5), Z = k * (.09 * (m.v.z - sz)) * 2; for (let r = h; r > 0; r -= 1 / 60) { const s = Math.min(r, 1 / 60); for (const [c, w] of [['x', X], ['y', Y], ['z', Z]]) { m.d[c] += ((w - m.x[c]) * 62 - m.d[c] * 5.2) * s; m.x[c] += m.d[c] * s; } }
    u.set(THREE.MathUtils.clamp(m.x.x, -.42, .42), THREE.MathUtils.clamp(m.x.y, -.05, .55), THREE.MathUtils.clamp(m.x.z, -.35, .3));
  }
  /** La espada al cinto cuelga: se queda atrás al correr, golpea el muslo a cada zancada y se adelanta al frenar. Así tampoco araña el suelo. */
  mece(dt, and, l) {
    const g = Math.cos(this.fase * 2) * .05 * and - (this.mu_?.x.z ?? 0) * .5, en = v => this.raiz.worldToLocal(v);
    if (l) for (const [i, o] of l.entries()) if (o.parent === this.h.Hips) {
      // cada una con su reposo: cuánto cae hacia atrás y cuánto más le hace falta para que la punta quede a un palmo del suelo
      const u = o.userData, m = (this.pen ??= [])[i] ??= (() => { o.updateWorldMatrix(true, false); const p = en(o.getWorldPosition(new THREE.Vector3())), [A, B] = eje(o).map(v => en(v.clone().applyMatrix4(o.matrixWorld))), q = A.y < B.y ? A : B, y = p.y - q.y, z = p.z - q.z, b = Math.atan2(z, y); return { a: 0, v: 0, q: o.quaternion.clone(), b, r: Math.max(b, Math.acos(Math.min(1, Math.max(.35, (p.y - .16) / Math.hypot(y, z))))) }; })(), w = m.r - m.b + .06 * and + this.corre * Math.max(0, .85 - m.r) + g;
      for (let r = Math.min(dt, .05); r > 0; r -= 1 / 60) { const s = Math.min(r, 1 / 60); m.v += ((w - m.a) * 55 - m.v * 7) * s; m.a += m.v * s; } m.a = Math.max(m.r - m.b - .1, Math.min(1.25 - m.b, m.a)); u.q0 ??= m.q; o.quaternion.copy(m.q).premultiply(Q2.setFromAxisAngle(LADO, m.a));
    }
  }
  /** Dónde andan brazos y piernas, para que la capa caiga por detrás. */
  estorba() {
    const m = this.av.miembros.value, h = this.h, ta = this.taller ?? this.molde?.taller, u = ta?.vuelo, mg = ta?.manga; h.Hips.updateWorldMatrix(true, true); let i = 0; const pon = (b, r) => { this.raiz.worldToLocal(V.setFromMatrixPosition(h[b].matrixWorld)); m[i++].set(V.x, V.y, V.z, r); }, larga = u && u.y < this.alto * .2, rk = !u ? .1 : larga ? .1 + u.r * .4 : u.r * .72, rp = larga ? Math.max(.14, u.r * 1.05) : .16;
    for (const L of ['Left', 'Right']) { pon(L + 'Arm', .08); pon(L + 'ForeArm', .085); pon(L + 'ForeArm', .085); pon(L + 'Hand', mg ? .12 + mg.vuelo : .1); pon(L + 'UpLeg', u ? .15 : .125); pon(L + 'Leg', rk); pon(L + 'Leg', rk); pon(L + 'Foot', rp); if (mg) { pon(L + 'ForeArm', .14 + mg.vuelo); pon(L + 'ForeArm', .16 + mg.vuelo); m[i - 1].y -= mg.caida; } /* la manga de corte cuelga del codo */ }
    // la vaina: al costado, la capa la cubre; a la espalda, la aprieta contra el cuerpo
    m[20].w = m[21].w = m[23].w = 0; m[20].z = m[21].z = 9; if (this.monta && SUELTA.has(this.f.cuerpo?.hair)) { i = 20; pon('Head', .12); pon('Head', .13); m[21].y -= .4; } /* montando, la melena cuelga por delante de la capa */ for (const o of ta?.vainas ?? []) {
      const e = eje(o); if (!o.parent) continue; const [A, B_] = e.map(v => this.raiz.worldToLocal(v.clone().applyMatrix4(o.matrixWorld))), atras = o.parent !== h.Hips && (A.z + B_.z) / 2 < -.08, n = atras ? 22 : 20, r = atras ? .03 : .045; if (atras || (A.z + B_.z) / 2 < .1) { m[n].set(A.x, A.y, A.z, r); m[n + 1].set(B_.x, B_.y, B_.z, r); }
    }
  }
  /** Como recién vestida: sin gesto, sin mirada, sin nada en la mano que no fuera suyo. Lo que se le fue apuntando se borra y lo demás vuelve a su valor. */
  reposa() { this.trapo?.suelta(); this.haz(null); this.util?.removeFromParent(); this.raiz.removeFromParent(); const n = this.nace; for (const k of Object.keys(this)) if (!(k in n) && k !== 'nace') delete this[k]; for (const k in n) if (n[k] === null || typeof n[k] !== 'object' && typeof n[k] !== 'function') this[k] = n[k]; if (this.f.humor) this.ponHumor(this.f.humor, .6); this.raiz.position.set(0, 0, 0); this.raiz.rotation.set(0, 0, 0); this.raiz.visible = true; this.anima(0); return this; }
  quita() { this.descuelga?.(); this.trapo?.suelta(); this.raiz.removeFromParent(); for (const r of [this.taller?.grupo, this.raiz /* armas, cinturones y botas van colgados de los huesos */]) r?.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material ?? [])) m.dispose(); }); this.av?.dispose(); this.h = null; }
}

const LIBRE = [[.16, 0, .46], [-1.02, -.05, 0]]; // sin escudo, el brazo libre equilibra atrás y a un lado: nunca se cruza con el de la espada
const GUARDIA = { R: [[-.18, 0, .3], [-1.2, -.15, 0], [.05, 0, 0]], L: [[-.42, 0, .22], [-1.25, -.55, 0]] }, BLOQUEO = { /* la hoja cruzada por delante de la cara, no al hombro */ R: [[-1.43, -.29, .62], [-.41, -.78, -.14], [-.33, -.09, .07]], L: [[-1.05, 0, .12], [-1.45, -.7, 0]] }, SUELO = { R: [[.12, 0, .8], [-.2, 2.35, 0]], L: [[.1, 0, .55], [-.3, -.5, 0]] }, RIENDA = { R: [[-.75, 0, .2], [-.75, -.2, 0]], L: [[-.75, 0, .2], [-.75, -.2, 0]] };
// Cada clave: [momento 0..1, brazos, giro del tronco]. La hoja cae sobre la mitad del recorrido.
const ESC = new THREE.Quaternion(), ESC_A = new THREE.Quaternion(), CAIDO = new THREE.Quaternion().setFromEuler(new THREE.Euler(.06, 1.32, 0, 'YXZ')), ALFRENTE = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.08, .25, 0));
// Cada golpe es [momento, brazos, torsión del tronco, piernas]: `pie` adelanta la zancada (- la recoge), `baja` hunde la cadera, `inc` inclina el pecho.
const PASO = (pie, baja = 0, inc = 0, lado = 0) => ({ pie, baja, inc, lado });
export const GOLPES = {
  // sacar y guardar: la mano cruza al cinto, el hombro la acompaña y el cuerpo se abre con la hoja
  saca: { T: .36, k: [[0, null, 0], [.3, { R: [[-.45, 0, -.5], [-1.5, -.7, 0]], L: [[.1, 0, .12], [-.7, -.3, 0]] }, .42, PASO(.1, .03, .06)], [.68, { R: [[-1.05, 0, .35], [-.75, 0, 0]] }, -.35, PASO(.35, .05, .04)], [1, null, 0]] },
  guarda: { T: .42, k: [[0, null, 0], [.45, { R: [[-.6, 0, -.42], [-1.55, -.7, 0]], L: [[.08, 0, .12], [-.75, -.3, 0]] }, .35, PASO(.05, .02, .08)], [.75, { R: [[-.4, 0, -.48], [-1.35, -.7, 0]] }, .32, PASO(0, .01, .05)], [1, null, 0]] },
  tajo: { T: .58, k: [[0, null, 0], [.3, { R: [[-2.3, 0, .55], [-1.5, 0, 0]], L: [[-.55, 0, .35], [-1.2, -.3, 0]] }, -.85, PASO(-.35, .03, -.1)], [.52, { R: [[-.95, 0, -.15], [-.3, -.2, 0]], L: [[.25, 0, .45], [-.9, 0, 0]] }, .8, PASO(1, .1, .2)], [.68, { R: [[-.45, 0, -.25], [-.5, -.5, 0]] }, .9, PASO(.95, .12, .26)], [1, null, 0]] },
  reves: { T: .56, k: [[0, null, 0], [.3, { R: [[-1.15, 0, -.75], [-1.7, -.6, 0]], L: [[-.3, 0, .3], [-1.3, -.5, 0]] }, .9, PASO(.3, .06, .1)], [.52, { R: [[-1.25, 0, .6], [-.35, 0, 0]], L: [[.35, 0, .3], [-.7, 0, 0]] }, -.75, PASO(-.7, .08, .06)], [.68, { R: [[-.8, 0, .95], [-.4, 0, 0]] }, -.85, PASO(-.75, .09, 0)], [1, null, 0]] },
  estocada: { T: .62, k: [[0, null, 0], [.34, { R: [[.55, 0, .25], [-1.75, 0, 0]], L: [[-.8, 0, .15], [-.7, 0, 0]] }, -.75, PASO(-.5, .08, -.12)], [.5, { /* la punta va derecha al pecho del otro */ R: [[-2.15, .3, .78], [-.13, .06, .5], [1.2, .51, -.19]], L: [[.5, 0, .4], [-.4, 0, 0]] }, .75, PASO(1.45, .2, .3)], [.7, { R: [[-2.1, .3, .78], [-.2, .06, .5], [1.2, .51, -.19]] }, .7, PASO(1.4, .2, .28)], [1, null, 0]] },
  alto: { T: .72, k: [[0, null, 0], [.36, { R: [[-2.95, 0, .12], [-1.55, 0, 0]], L: [[-2.5, 0, .05], [-1.7, -.5, 0]] }, -.3, PASO(-.25, -.02, -.26)], [.54, { R: [[-.75, 0, -.05], [-.12, 0, 0]], L: [[-.7, 0, 0], [-.5, -.5, 0]] }, .3, PASO(1.05, .16, .42)], [.72, { R: [[-.4, 0, -.05], [-.25, 0, 0]], L: [[-.5, 0, 0], [-.6, -.5, 0]] }, .32, PASO(1, .18, .46)], [1, null, 0]] },
  bajo: { T: .6, k: [[0, null, 0], [.3, { R: [[.5, 0, .8], [-.5, 0, 0]], L: [[-.7, 0, .2], [-1.3, -.5, 0]] }, -.8, PASO(-.3, .16, .2)], [.52, { R: [[-.75, 0, -.3], [-.15, -.2, 0]] }, .7, PASO(.9, .22, .26)], [.7, { R: [[-1.9, 0, -.45], [-.6, -.4, 0]] }, .85, PASO(.8, .08, .02)], [1, null, 0]] },
  giro: { T: .86, vuelta: 1, k: [[0, null, 0], [.24, { R: [[-1.1, 0, -.6], [-1.6, -.6, 0]] }, .95, PASO(.4, .1, .1)], [.6, { R: [[-1.35, 0, .75], [-.15, 0, 0]], L: [[.3, 0, .6], [-.6, 0, 0]] }, -.5, PASO(-.5, .14, .14)], [.78, { R: [[-.9, 0, 1], [-.35, 0, 0]] }, -.8, PASO(-.8, .14, .1)], [1, null, 0]] },
  empuje: { T: .6, k: [[0, null, 0], [.32, { L: [[.1, 0, .2], [-1.9, -.7, 0]], R: [[.3, 0, .5], [-1.2, 0, 0]] }, .5, PASO(-.35, .1, -.05)], [.5, { L: [[-1.45, 0, .05], [-.7, -.6, 0]], R: [[.45, 0, .5], [-1, 0, 0]] }, -.6, PASO(1.15, .14, .36)], [.7, { L: [[-1.3, 0, .05], [-.9, -.6, 0]] }, -.5, PASO(1.05, .14, .3)], [1, null, 0]] },
  patada: { T: .7, k: [[0, null, 0], [.3, { R: [[-.5, 0, .6], [-1.3, 0, 0]], L: [[-.4, 0, .6], [-1.2, 0, 0]] }, .2, { alza: .8, baja: .03, inc: -.1 }], [.5, { R: [[.2, 0, .8], [-.9, 0, 0]], L: [[-.7, 0, .7], [-.9, 0, 0]] }, -.25, { alza: 1.6, baja: .05, inc: -.34 }], [.72, null, 0, { alza: .5, baja: .05, inc: 0 }], [1, null, 0]] },
  pesado: { T: 1.05, k: [[0, null, 0], [.42, { R: [[-2.75, 0, .35], [-1.7, 0, 0]], L: [[-2.2, 0, .1], [-1.5, -.5, 0]] }, -1.05, PASO(-.55, .06, -.24)], [.58, { R: [[-.8, 0, -.1], [-.15, 0, 0]], L: [[-.7, 0, 0], [-.5, -.4, 0]] }, .8, PASO(1.4, .22, .42)], [.76, { R: [[-.55, 0, -.15], [-.25, 0, 0]], L: [[-.6, 0, 0], [-.5, -.4, 0]] }, .9, PASO(1.35, .24, .48)], [1, null, 0]] },
};
// Los tajos, grabados: brazos, manos y giro del cuerpo salen de la animación; el momento en que el filo llega y los pasos siguen siendo los de siempre, que de ellos dependen el daño y la parada.
for (const [tipo, n, de, filo, a] of [['tajo', 'tajoA', 0, .52, 1], ['reves', 'tajoB', 0, .52, 1], ['pesado', 'tajoC', 0, .58, .8]]) {
  const g = GRABADO[n], o = GOLPES[tipo], tres = (k, f) => [0, 1, 2].map(e => angulo(g, k, e, f)), giro = f => ['Hips', 'Spine', 'Spine1', 'Spine2'].reduce((s, k) => s + angulo(g, k, 1, f), 0); let pico = .5, m = 0;
  for (let i = 1; i < 60; i++) { const f = de + (a - de) * i / 60, v = Math.abs(giro(f) - giro(f - .016)) + Math.hypot(...tres('RightArm', f).map((x, e) => x - angulo(g, 'RightArm', e, f - .016))) + Math.abs(angulo(g, 'RightForeArm', 0, f) - angulo(g, 'RightForeArm', 0, f - .016)); if (v > m) { m = v; pico = f; } }
  const k = [[0, null, 0]], paso = q => { let i = 0; while (i < o.k.length - 2 && q > o.k[i + 1][0]) i++; const u = THREE.MathUtils.smoothstep(q, o.k[i][0], o.k[i + 1][0]); return PASO(...['pie', 'baja', 'inc'].map(c => THREE.MathUtils.lerp(o.k[i][3]?.[c] ?? 0, o.k[i + 1][3]?.[c] ?? 0, u))); };
  for (let i = 0; i <= 12; i++) { const q = .14 + .68 * i / 12, f = q < filo ? de + (pico - de) * (q - .14) / (filo - .14) : pico + (a - pico) * (q - filo) / (.82 - filo); k.push([q, { R: [tres('RightArm', f), tres('RightForeArm', f), tres('RightHand', f)], L: [tres('LeftArm', f), tres('LeftForeArm', f), tres('LeftHand', f)] }, THREE.MathUtils.clamp((giro(f) - giro(pico)) * .42 + .1, -.95, .95), paso(q)]); }
  k.push([1, null, 0]); GOLPES[tipo] = { ...o, fino: true, k };
}
const HUMORES = {
  serio: { browDownLeft: .3, browDownRight: .3, mouthPress: .25 }, sonrisa: { mouthSmile: .55, mouthDimple: .2, eyeSquintLeft: .2, eyeSquintRight: .2 }, burla: { mouthSmile: .32, mouthPress: .3, mouthDimple: .25, browOuterUpRight: .55, eyeSquintLeft: .25, eyeSquintRight: .15 },
  ira: { browDownLeft: 1, browDownRight: 1, noseSneerLeft: .4, noseSneerRight: .4, mouthPress: .4, eyeSquintLeft: .35, eyeSquintRight: .35 }, tristeza: { browInnerUpLeft: .7, browInnerUpRight: .7, mouthFrown: .5, eyeBlinkLeft: .12, eyeBlinkRight: .12 },
  altivez: { browUpLeft: .28, browUpRight: .28, eyeBlinkLeft: .16, eyeBlinkRight: .16, mouthPress: .3, mouthFrown: .12 }, sorpresa: { browUpLeft: .8, browUpRight: .8, eyeWideLeft: .6, eyeWideRight: .6, jawOpen: .2 }, miedo: { browInnerUpLeft: .8, browInnerUpRight: .8, eyeWideLeft: .6, eyeWideRight: .6, mouthStretch: .3 }, risa: { mouthSmile: .95, jawOpen: .25, eyeSquintLeft: .6, eyeSquintRight: .6, mouthUpperUp: .2 }, neutro: {},
};
const GESTOS = {
  saluda: { t: 1.7, pose: { R: [[-.5, 0, .5], [-1.75, .3, 0], [0, 0, 0]] } },
  jura: { t: 2.1, pose: { R: [[-.1, 0, .35], [-1.75, -1.15, 0]] } },
  explica: { t: 2.2, pose: { R: [[-.2, 0, .3], [-1.15, .35, 0]], L: [[-.1, 0, .25], [-.95, .3, 0]] } },
  niega: { t: 1.7, pose: { L: [[-.25, 0, .3], [-1.35, -.1, 0]] } },
};

/** Zona de barba sobre la cara base (metros). Devuelve 0..1. */
export function barbaEn(x, y, z, estilo) {
  const a = Math.abs(x), S = THREE.MathUtils.smoothstep; if (z < .03 || y < 1.424 || y > 1.553) return 0;
  const labio = a < .025 && y > 1.4685 && y < 1.4965 && z > .134; if (labio) return 0;
  const bigote = S(.036 - a, 0, .008) * S(y, 1.4945, 1.4975) * S(1.5095 - y, 0, .003) * +(z > .115);
  const techo = 1.4745 + S(a, .02, .06) * .046, menton = S(techo - y, -.011, .014) * +(z > .035 || y > 1.47), perilla = S(.028 - a, 0, .007) * +(y < 1.4695 && y > 1.43 && z > .1);
  if (estilo === 'bigote') return bigote; if (estilo === 'perilla') return Math.max(perilla, bigote); if (estilo === 'candado') return Math.max(bigote, S(.038 - a, 0, .008) * +(menton > 0 && z > .09));
  return Math.max(bigote, menton * .96 * (1 - .3 * S(a, .045, .07)));
}
// Quien se elige y su familia ya están vestidos al dar a «Empezar»: pasan tal cual al mundo en vez de coserse otra vez.
const esperan = new Map();
export const cede = p => { esperan.get(p.id)?.quita(); esperan.set(p.id, p.reposa()); };
export const despide = () => { for (const p of esperan.values()) p.quita(); esperan.clear(); };
/** La persona `id`, vestida: la que esperaba si es de la misma calidad, o una nueva. */
export async function trae(id, calidad) { const y = esperan.get(id); if (y) { esperan.delete(id); if (y.calidad === calidad) return y; y.quita(); } const p = new Persona(id); await p.montar({ calidad }); return p; }
