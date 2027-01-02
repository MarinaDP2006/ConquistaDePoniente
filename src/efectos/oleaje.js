// Olas de Gerstner: cada punto del agua gira en círculo, así que la cresta se afila y el valle se ensancha. La malla es una diana que sigue a quien mira: fina a los pies, basta en el horizonte.
import * as THREE from 'three';
import { materia } from '../cliente/nucleo/texturas.js';
import { marejadilla } from './temporal.js';
import { viento } from '../personajes/taller.js';
import { segun } from './nivel.js';
// [rumbo, largo en m, altura relativa]. La velocidad sale del largo, como en mar abierto.
const OLAS = [[.35, 64, .42], [1.05, 39, .25], [-.4, 24, .16], [1.7, 14.5, .1], [.1, 8.7, .06]].map(([a, L, h]) => { const k = 2 * Math.PI / L; return { x: Math.sin(a), z: Math.cos(a), L, k, h, w: Math.sqrt(9.81 * k) * .72 }; });
const N = n => n.toFixed(5), GL = OLAS.map(o => `O(vec2(${N(o.x)},${N(o.z)}),${N(o.k)},${N(o.h)},${N(o.w)},${N(o.L)})`).join('');
/** Cuánta mar hay en la escena de ahora. */
export const marejada = { fuerza: 0 };
/** Lo que sube el agua en un punto: para mecer barcos con la misma ola que se ve. */
export const altura = (x, z, fuerza = marejada.fuerza, t = viento.value) => { let y = 0; fuerza *= marejadilla.value; for (const o of OLAS) y += o.h * fuerza * Math.cos(o.k * (o.x * x + o.z * z) - o.w * t); return y; };
function diana(radio) { const [an, se] = segun({ baja: [54, 72], media: [92, 128], alta: [128, 176] }), p = [0, 0, 0], ix = [], r0 = .9; for (let i = 0; i < an; i++) { const r = r0 * (radio / r0) ** (i / (an - 1)); for (let j = 0; j < se; j++) { const a = (j + (i % 2) * .5) / se * 2 * Math.PI; p.push(Math.sin(a) * r, 0, Math.cos(a) * r); } } for (let j = 0; j < se; j++) ix.push(0, 1 + j, 1 + (j + 1) % se); for (let i = 0; i < an - 1; i++) for (let j = 0; j < se; j++) { const a = 1 + i * se + j, b = 1 + i * se + (j + 1) % se, c = a + se, d = b + se; if (i % 2) ix.push(a, c, d, a, d, b); else ix.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); return { g, malla: Math.log(radio / r0) / (an - 1) }; }
export function mar(nivel, color = '#1d3b46', espuma = .5, { radio = 5200 } = {}) {
  const { g, malla } = diana(radio), m = new THREE.MeshPhysicalMaterial({ color, roughness: .1, metalness: 0, ior: 1.33, transparent: true, side: THREE.DoubleSide, forceSinglePass: true /* quien bucea también ve la superficie */, opacity: .97, normalMap: materia('nieve').normalMap }), hueco = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); hueco.needsUpdate = true;
  marejada.fuerza = espuma * 1.55; const u = m.userData.u = { uT: viento, uFb: { value: espuma * 1.55 }, uMa: marejadilla, uFo: { value: new THREE.Vector4(0, 0, 1, 0) }, tFo: { value: hueco }, uNi: { value: nivel }, tRe: { value: null }, uRe: { value: 0 }, uMr: { value: new THREE.Matrix4() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); const cab = `varying vec3 vP;varying float vDs;uniform float uT,uFb,uMa,uNi;
#define uFz (uFb*uMa)
uniform vec4 uFo;uniform highp sampler2D tFo;
      float hondo(vec2 p){vec2 q=(p-uFo.xy)/uFo.z+.5;vec2 b=min(q,1.-q);float k=uFo.w*smoothstep(0.,.05,min(b.x,b.y));return k>0.?mix(40.,uNi-texture2D(tFo,q).r,k):40.;}`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + cab).replace('#include <begin_vertex>', `vec3 transformed=position;{vec2 p=(modelMatrix*vec4(position,1.)).xz;float ds=distance(vec3(p.x,uNi,p.y),cameraPosition),paso=length(position.xz)*${N(malla)},F=uFz*mix(.22,1.,smoothstep(.3,9.,hondo(p)));vec3 D=vec3(0.);
      #define O(d,k,h,w,L) {float a=h*F*(1.-smoothstep(L*.16,L*.42,paso)),f=k*dot(d,p)-w*uT;D+=vec3(d.x*-sin(f)*a*.9,cos(f)*a,d.y*-sin(f)*a*.9);}
      ${GL}
      transformed+=D;vP=vec3(p.x,D.y,p.y);vDs=ds;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#define AGUA\n' + cab + 'uniform sampler2D tRe;uniform float uRe;uniform mat4 uMr;').replace('#include <opaque_fragment>', `if(uRe>.5){vec4 q=uMr*vec4(vP.x,uNi,vP.z,1.);vec2 e=q.xy/q.w+nn.xz*vec2(.055,.09)/(1.+vDs*.012);vec3 v=normalize(cameraPosition-vP);float f=.02+.98*pow(1.-clamp(dot(nn,v),0.,1.),5.);float k=(1.-cr)*smoothstep(1400.,500.,vDs);outgoingLight+=k*(texture2D(tRe,clamp(e,.002,.998)).rgb*f-reflectedLight.indirectSpecular);}\n#include <opaque_fragment>`).replace('#include <normal_fragment_maps>', `float ho=hondo(vP.xz),F=uFz*mix(.22,1.,smoothstep(.3,9.,ho)),pliegue=0.;vec3 on=vec3(0.,1.,0.);vec2 p=vP.xz;
      #define O(d,k,h,w,L) {float a=h*F*k*(1.-smoothstep(L*9.,L*38.,vDs)),f=k*dot(d,p)-w*uT;on.xz+=d*sin(f)*a;on.y-=a*cos(f)*.55;pliegue+=a*cos(f);}
      ${GL}
      /* tres rumbos que no casan entre sí, y cada escala se apaga antes de que su baldosa se note */mat2 r1=mat2(.829,.559,-.559,.829),r2=mat2(.276,-.961,.961,.276);
      vec3 a=(texture2D(normalMap,r1*p*.021+uT*vec2(.009,.005)).xyz-.5)*(1.-smoothstep(300.,1900.,vDs))+(texture2D(normalMap,p.yx*.047-uT*vec2(.012,.007)).xyz-.5)*(1.-smoothstep(150.,900.,vDs))+(texture2D(normalMap,r2*p*.0043+uT*.002).xyz-.5)*(1.-smoothstep(1200.,7000.,vDs))+(texture2D(normalMap,r1*p.yx*.00071+uT*.0004).xyz-.5)*.7*smoothstep(400.,2500.,vDs);
      vec3 nn=normalize(vec3(on.x+a.x*(1.5+18./(vDs+20.)),max(on.y,.35),on.z+a.y*1.5));/* de lejos solo se ven las caras de ola que miran hacia ti: el horizonte no es un espejo */nn=normalize(nn+vec3(normalize(cameraPosition.xz-vP.xz+.001),0.).xzy*.24*smoothstep(150.,2600.,vDs));normal=normalize((viewMatrix*vec4(nn,0.)).xyz);
      float gr=texture2D(normalMap,p*.13+uT*.013).x-.5+a.x*.5,orilla=1.-smoothstep(.15,1.3,ho),hilo=smoothstep(.2,.36,texture2D(normalMap,p*.19+uT*.011).x*texture2D(normalMap,p.yx*.43-uT*.017).y),cr=smoothstep(.16,.4,pliegue*1.7+gr*.35)*hilo*smoothstep(.2,.9,uFz)+smoothstep(.36,.52,a.x+a.y)*uFz*.5;
      cr=cr*exp(-vDs*.0035)+orilla*smoothstep(.62,1.05,sin(ho*5.2+uT*.9+gr*7.)*.5+.5+gr*1.6)*hilo*.7*(1.-smoothstep(500.,2600.,vDs))+(1.-smoothstep(.02,.4,ho+gr*.9))*.65;
      vec3 bajio=mix(diffuseColor.rgb*1.8+vec3(.01,.04,.04),diffuseColor.rgb,smoothstep(.3,5.,ho));/* a contraluz, la cresta deja pasar el verde */bajio*=.72;bajio+=vec3(.004,.03,.028)*clamp(vP.y/max(uFz,.1),0.,1.)*exp(-vDs*.004);
      cr=clamp(cr,0.,.92);diffuseColor.rgb=mix(bajio,vec3(.8,.87,.9),cr);/* la luz se pierde con la hondura: en la orilla se ve el fondo, a seis metros ya es negrura. De cerca se adivina lo que nada debajo */diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5,smoothstep(2.,11.,ho)*(1.-cr));diffuseColor.a=max(cr,mix(.34,diffuseColor.a,1.-exp(-max(ho,0.)*.55))*mix(.86,1.,smoothstep(5.,45.,vDs)));roughnessFactor=mix(roughnessFactor,.75,cr);`);
  };
  m.customProgramCacheKey = () => 'gerstner' + N(malla); const o = new THREE.Mesh(g, m); o.position.y = nivel; o.receiveShadow = true; o.frustumCulled = false; o.name = 'mar'; return o;
}
/** Le cuenta al mar dónde está el fondo: `h` cotas en rejilla de n×n puntos sobre un cuadrado de `lado` metros. De ahí salen la rompiente y el bajío. */
export function fondo(m, h, n, cx, cz, lado) {
  const u = m.userData.u; let t = m.userData.fondo; if (t?.image.width !== n) { t?.dispose(); t = m.userData.fondo = new THREE.DataTexture(new Uint16Array(n * n), n, n, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; m.addEventListener('dispose', () => t.dispose()); }
  const d = t.image.data; for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(Math.max(-1000, Math.min(1000, h[i]))); t.needsUpdate = true; u.tFo.value = t; u.uFo.value.set(cx, cz, lado, 1);
}
