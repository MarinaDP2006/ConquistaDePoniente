// Nubes con volumen: se recorre de verdad una capa de aire de casi dos kilómetros, con sombra propia y luz del sol, sobre ruido de tres dimensiones.
// Se dibujan por franjas en un mapa del cielo y se funde un mapa con el siguiente: cuesta lo mismo a cualquier resolución de pantalla.
// Como solo viven en el cielo, nunca tapan tierra, gente ni dragones; si alguien sube, la capa sube con él.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { segun } from './nivel.js';
import { MIE } from './aire.js';
let ruido;
/** Ruido repetible de 48³: masas (R), jirones (G). Se cuece una vez. */
export function cuece() {
  if (ruido) return ruido; const N = 48, d = new Uint8Array(N ** 3 * 2), h = (x, y, z, s) => { let n = Math.imul(x + s * 57, 374761393) ^ Math.imul(y + 7, 668265263) ^ Math.imul(z + 13, 2147483647 ^ s); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
  const tabla = (p, s) => { const t = new Float32Array(p ** 3); for (let i = 0; i < t.length; i++) t[i] = h(i % p, (i / p | 0) % p, i / p / p | 0, s); return t; };
  const valor = (p, s) => { const t = tabla(p, s), S = f => f * f * (3 - 2 * f); return (x, y, z) => { x *= p / N; y *= p / N; z *= p / N; const a = x | 0, b = y | 0, c = z | 0, u = S(x - a), v = S(y - b), w = S(z - c), g = (i, j, k) => t[(a + i) % p + p * ((b + j) % p + p * ((c + k) % p))]; let r = 0; for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) r += g(i, j, k) * (i ? u : 1 - u) * (j ? v : 1 - v) * (k ? w : 1 - w); return r; }; };
  const celda = (p, s) => { const X = tabla(p, s), Y = tabla(p, s + 1), Z = tabla(p, s + 2); return (x, y, z) => { x *= p / N; y *= p / N; z *= p / N; const a = x | 0, b = y | 0, c = z | 0; let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (a + i + p) % p + p * ((b + j + p) % p + p * ((c + k + p) % p)), e = a + i + X[q] - x, f = b + j + Y[q] - y, g = c + k + Z[q] - z; m = Math.min(m, e * e + f * f + g * g); } return 1 - Math.min(1, Math.sqrt(m)); }; };
  const v1 = valor(4, 1), v2 = valor(8, 2), v3 = valor(16, 3), c1 = celda(5, 11), c2 = celda(10, 21), c3 = celda(18, 31); for (let i = 0, z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i += 2) { const b = v1(x, y, z) * .5 + v2(x, y, z) * .3 + v3(x, y, z) * .2; d[i] = 255 * Math.min(1, b * .55 + c1(x, y, z) * .5); d[i + 1] = 255 * (c2(x, y, z) * .62 + c3(x, y, z) * .38); }
  ruido = new THREE.Data3DTexture(d, N, N, N); ruido.format = THREE.RGFormat; ruido.minFilter = ruido.magFilter = THREE.LinearFilter; ruido.wrapS = ruido.wrapT = ruido.wrapR = THREE.RepeatWrapping; ruido.unpackAlignment = 1; ruido.needsUpdate = true; return ruido;
}
export class Nubes {
  constructor(dir, u) {
    const q = this.q = segun({ baja: [768, 160, 18, 48], media: [1536, 320, 34, 24], alta: [2048, 448, 46, 20] });
    this.rt = [0, 1, 2].map(() => { const t = new THREE.WebGLRenderTarget(q[0], q[1], { type: THREE.HalfFloatType, depthBuffer: false }); t.texture.wrapS = THREE.RepeatWrapping; t.scissorTest = true; return t; });
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { N: { value: cuece() }, d: { value: dir }, sol: u.sol, nube: u.nube, medio: u.medio, bajo: u.bajo, cub: u.cub, t: { value: 0 }, o: { value: new THREE.Vector3() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;precision highp sampler3D;varying vec2 u;uniform sampler3D N;uniform vec3 d,sol,nube,medio,bajo,o;uniform float cub,t;${MIE}
const float R=260000.,B=1500.,G=1900.;
float corte(float y,float h){return -R*y+sqrt(R*R*y*y+2.*R*h+h*h);}
float den(vec3 p,float h,bool fino){vec3 w=p+vec3(t*9.,0.,t*5.);float zona=texture(N,vec3(w.xz/31000.,.37)).r,masa=texture(N,w/vec3(7200.,5200.,7200.)).r;float c=clamp(cub+(zona-.5)*1.7,0.,1.);
  float perfil=smoothstep(0.,.1,h)*smoothstep(1.,.35,h/(.45+.55*zona*1.6));float k=masa*perfil-mix(.66,.37,c);if(k<=0.)return 0.;if(fino)k-=texture(N,w/1250.+vec3(0.,t*.0012,0.)).g*.3*(1.-smoothstep(0.,.4,k));return clamp(k*5.,0.,1.);}
void main(){float y=u.y*u.y,a=(u.x-.5)*6.2831853,s=sqrt(max(0.,1.-y*y));vec3 r=vec3(sin(a)*s,y,cos(a)*s);float t0=corte(y,B),t1=min(corte(y,B+G),t0+24000.);
  float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),dt=(t1-t0)/float(PASOS),T=1.,mu=dot(r,d),f=mie(mu)*2.4+.32+.1*mie(-mu);vec3 L=vec3(0.),tinte=mix(vec3(1.),nube*1.2,.6);float lejos=0.;
  for(int i=0;i<PASOS;i++){float q=t0+(float(i)+g)*dt;vec3 p=r*q;float h=(length(p+vec3(0.,R,0.))-R-B)/G;p.xz+=o.xz;float k=den(p,h,true);if(k<=.002)continue;
    float so=0.;for(int j=1;j<=LUZ;j++){float e=float(j*j)*70.;so+=den(p+d*e,h+d.y*e/G,false)*float(2*j-1)*70.;}
    float sombra=exp(-so*.0052)*.78+exp(-so*.0011)*.22,polvo=1.-.6*exp(-k*5.);vec3 l=sol*tinte*sombra*polvo*f*2.1+mix(nube*.5,mix(medio,nube,.6)*.85,.15+.85*h);float x=exp(-k*dt*.0062);L+=l*(1.-x)*T;lejos+=q*(1.-x)*T;T*=x;if(T<.02){T=0.;break;}}
  float A=1.-T,aire=A>0.?exp(-lejos/A/48000.):1.;/* con la distancia, la nube se vuelve horizonte */L=mix(bajo*A,L,aire);float v=smoothstep(.004,.07,y);gl_FragColor=vec4(L*v,A*v);}`, defines: { PASOS: q[2], LUZ: segun({ baja: 2, media: 4, alta: 5 }) } });
    this.quad = new FullScreenQuad(this.mat); this.i = 0; this.t = 0; this.u = u; u.nA.value = this.rt[0].texture; u.nB.value = this.rt[1].texture; u.nK.value = 0;
  }
  /** Una franja más del mapa siguiente. `todo` lo dibuja entero, para abrir la escena ya con su cielo. */
  paso(r, ojo, t, todo) {
    const [W, H, , F] = this.q, U = this.mat.uniforms, antes = r.getRenderTarget(); if (todo) { this.i = 0; U.t.value = t; U.o.value.copy(ojo); for (const rt of this.rt.slice(0, 2)) { rt.viewport.set(0, 0, W, H); rt.scissor.set(0, 0, W, H); r.setRenderTarget(rt); this.quad.render(r); } this.u.nK.value = 0; r.setRenderTarget(antes); return; }
    if (!this.i) { U.t.value = t; U.o.value.copy(ojo); } const rt = this.rt[2], a = W / F; rt.viewport.set(0, 0, W, H); rt.scissor.set(Math.round(this.i * a), 0, Math.ceil(a), H); r.setRenderTarget(rt); this.quad.render(r); r.setRenderTarget(antes);
    if (++this.i >= F) { this.i = 0; this.rt.push(this.rt.shift()); this.u.nA.value = this.rt[0].texture; this.u.nB.value = this.rt[1].texture; } this.u.nK.value = this.i / F;
  }
  quita() { this.u.nA.value = this.u.nB.value = null; for (const t of this.rt) t.dispose(); this.mat.dispose(); this.quad.dispose(); }
}
