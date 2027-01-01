// Del dibujo a la pantalla. La escena se pinta con su luz entera en un lienzo, y de ahí: sombra de contacto, rayos de sol y estela al volar; resplandor de lo que quema; tono; y el toque final.
import * as THREE from 'three';
import { EffectRenderer, EffectWrapper } from '@babylonjs/core/Materials/effectRenderer.js';
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture.js';
import { pone } from './traductor.js';
import { aire } from '../efectos/aire.js';
const PROF = 'uniform highp sampler2D tD;uniform mat4 pi;vec3 vista(vec2 q){vec2 T=vec2(textureSize(tD,0));q=(floor(clamp(q,0.,.99999)*T+.001)+.5)/T;/* al centro del punto: en la frontera el redondeo pinta rayas */vec4 p=pi*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.);return p.xyz/p.w;}', V = new THREE.Vector3(), CAB = 'varying vec2 vUV;\n#define u vUV\n';
const CONTACTO = `varying vec2 vUV;
#define u vUV
uniform vec2 px;uniform float esc;uniform vec3 so;${PROF}
/* rayos de sol: cuánto cielo limpio hay entre este punto y el sol */
float rayos(float g){if(so.z<=0.)return 0.;float s=0.;for(int i=0;i<28;i++){vec2 q=mix(u,so.xy,(float(i)+g)/28.),e=(q-so.xy)*vec2(px.y/px.x,1.);if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.&&texture2D(tD,q).r>.99999)s+=exp(-dot(e,e)*9.);}return s/28.*so.z;}
void main(){float d=texture2D(tD,u).r,R0=rayos(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));vec3 p=vista(u);if(d>.99999||p.z<-130.){gl_FragColor=vec4(1.,R0,1.,1.);return;}
vec3 l=vista(u-vec2(px.x,0.)),r=vista(u+vec2(px.x,0.)),b=vista(u-vec2(0.,px.y)),t=vista(u+vec2(0.,px.y));vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p;vec3 n=normalize(cross(dx,dy));
float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,s=0.;
for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,an=g+float(i)*2.3999632,R=i%2==0?.6:2.6,q=min(R*esc/-p.z,.16)*sqrt(k);vec3 v=vista(u+vec2(cos(an)*px.x/px.y,sin(an))*q)-p;float vv=dot(v,v),vn=max(0.,dot(v,n)-.012-.0016*-p.z);s+=max(0.,1.-vv/(R*R*1.6))*vn/(sqrt(vv)+.02);}
float ao=clamp(1.-s/14.*4.,0.,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(70.,130.,-p.z)),R0,1.,1.);}`;
const JUNTA = `varying vec2 vUV;
#define u vUV
uniform sampler2D tDiffuse,tA;uniform vec2 px;uniform mat4 rep;uniform float mv,cerca;uniform vec3 luz;${PROF}
/* dónde estaba este punto en el cuadro anterior. Lo que vuela contigo (más cerca que «cerca») ni se emborrona ni mancha */
vec4 movido(){vec4 c=texture2D(tDiffuse,u);if(mv<=0.||-vista(u).z<cerca)return c;vec4 a=rep*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);vec2 v=(u-(a.xy/a.w*.5+.5))*mv;float l=length(v);v*=min(1.,.03/max(l,1e-5));if(l<.0012)return c;
float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5,w=1.;for(int i=0;i<8;i++){vec2 q=u+v*((float(i)+.5+g)/8.-.5);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||-vista(q).z<cerca)continue;c+=min(texture2D(tDiffuse,q),vec4(6.));w+=1.;}return c/w;}
void main(){vec4 c=movido();float z=vista(u).z,s=0.,w=0.,ra=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=u+(vec2(i,j)+.5)*px;float k=1./(.02+abs(vista(q).z-z)/max(1.,-z*.05));vec2 A=texture2D(tA,q).rg;s+=A.r*k;w+=k;ra+=A.g;}
float a=s/w,l=dot(c.rgb,vec3(.3,.6,.1));a=mix(a,1.,.35*smoothstep(.5,1.6,l));c.rgb*=mix(vec3(a),vec3(1.),vec3(.1,.04,0.)*(1.-a));c.rgb+=luz*ra*.0625*mix(.12,1.,smoothstep(20.,1100.,-z))/(1.+2.*l);/* lo que está a un paso apenas tiene aire delante */gl_FragColor=c;}`;
/* El resplandor: lo que pasa de blanco se aparta, se encoge a la mitad varias veces y vuelve creciendo. Ancho y suave, y casi no cuesta. */
const ENCOGE = CAB + 'uniform sampler2D t;uniform vec2 px;uniform float corte;vec3 m(vec2 q){vec3 c=min(texture2D(t,q).rgb,vec3(24.));if(corte>0.){float l=max(c.r,max(c.g,c.b)),s=clamp(l-corte+.25,0.,.5);c*=max(s*s*2.,l-corte)/max(l,1e-4);}return c;}void main(){vec3 c=m(u)*4.+m(u+px*vec2(-1.,-1.))+m(u+px*vec2(1.,-1.))+m(u+px*vec2(-1.,1.))+m(u+px);gl_FragColor=vec4(c/8.,1.);}';
const CRECE = CAB + 'uniform sampler2D t,b;uniform vec2 px;uniform float radio;void main(){vec3 c=vec3(0.);c+=texture2D(t,u+px*vec2(-2.,0.)).rgb+texture2D(t,u+px*vec2(2.,0.)).rgb+texture2D(t,u+px*vec2(0.,-2.)).rgb+texture2D(t,u+px*vec2(0.,2.)).rgb;c+=2.*(texture2D(t,u+px*vec2(-1.,1.)).rgb+texture2D(t,u+px).rgb+texture2D(t,u+px*vec2(1.,-1.)).rgb+texture2D(t,u-px).rgb);gl_FragColor=vec4(mix(texture2D(b,u).rgb,c/12.,radio),1.);}';
const TONO = CAB + `uniform sampler2D t,b;uniform float expo,brillo;
vec3 aces(vec3 c){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*(c*expo/.6);c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(B*c,0.,1.);}
void main(){vec3 c=max(texture2D(t,u).rgb,0.);if(brillo>0.)c+=texture2D(b,u).rgb*brillo;c=aces(c);gl_FragColor=vec4(mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308)))),1.);}`;
export class Acabado {
  constructor(P) { this.P = P; this.m = P.motor; this.er = new EffectRenderer(this.m); this.f = {}; this.l = {}; this.rep = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.a = { uniforms: { so: { value: new THREE.Vector3() } } }; this.b = { uniforms: { mv: { value: 0 }, cerca: { value: 0 } } }; }
  /** El lienzo de la escena: luz entera y, si hace falta, la profundidad. */
  lienzo(w, h) {
    const g = this.P.gusto, k = [w, h, g.samples, g.contacto].join(); if (this.k === k) return this.t; this.k = k; this.t?.dispose(); for (const n in this.l) this.l[n].dispose(); this.l = {}; const t = this.t = new RenderTargetTexture('pantalla', { width: w, height: h }, this.P.almacen, { generateMipMaps: false, type: 2, samplingMode: 2, generateDepthBuffer: true, samples: 1 }); t.gammaSpace = false; if (g.contacto) t.createDepthStencilTexture(0, false, false, 1, 16); if (g.samples > 1) t.samples = g.samples; return t;
  }
  hueco(n, w, h, tipo = 2, filtro = 2) { return this.l[n] ??= this.m.createRenderTargetTexture({ width: Math.max(1, w | 0), height: Math.max(1, h | 0) }, { generateMipMaps: false, type: tipo, samplingMode: filtro, generateDepthBuffer: false, format: 5 }); }
  filtro(n, codigo, unif, tex) { return this.f[n] ??= new EffectWrapper({ engine: this.m, name: n, vertexShader: 'attribute vec2 position;varying vec2 vUV;void main(){vUV=position*.5+.5;gl_Position=vec4(position,0.,1.);}', fragmentShader: codigo, attributeNames: ['position'], uniformNames: Object.keys(unif), samplerNames: tex, useShaderStore: false }); }
  /** Una pasada: `u` con [tipo, valor], `x` con las texturas de dentro. */
  pasa(n, codigo, u, x, sale) { const w = this.filtro(n, codigo, u, Object.keys(x)); if (!w.effect.isReady()) return false; w.onApplyObservable.clear(); w.onApplyObservable.add(() => { const e = w.effect; for (const k in u) pone(e, k, u[k][0], u[k][1]); for (const k in x) e._bindTexture(k, x[k]); }); this.er.render(w, sale); return true; }
  /** Estela al volar deprisa: `e` dice cuánto y desde qué distancia; nada si es nulo. Obturador de medio cuadro a 60, vaya como vaya el equipo. */
  sigue(e, dt, c) { const u = this.b.uniforms; c.updateMatrixWorld(); const ahora = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); u.mv.value = e && this.hay ? e.k * .55 * Math.min(1, .0167 / Math.max(dt, .004)) : 0; u.cerca.value = e?.cerca ?? 0; if (u.mv.value) this.rep.multiplyMatrices(this.vp, ahora.clone().invert()); this.hay = !!e; this.vp.copy(ahora); }
  pinta(cam, expo) {
    const P = this.P, g = P.gusto, m = this.m, T = this.t, z = T.getSize(), w = z.width, h = z.height; let esc = T.getInternalTexture();
    if (g.contacto) {
      const R = T.renderTarget, D = R._depthStencilTexture, gl = m._gl; if (g.samples > 1 && R._MSAAFramebuffer) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R._MSAAFramebuffer); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R._framebuffer); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); m._currentFramebuffer = undefined; m._bindUnboundFramebuffer(null); }
      const a = w >> 1, b = h >> 1, px = ['vec2', { x: 1 / a, y: 1 / b }], pi = ['mat4', cam.projectionMatrixInverse], d = aire.sol, k = -V.copy(d).transformDirection(cam.matrixWorldInverse).z; V.multiplyScalar(1e3).applyMatrix4(cam.projectionMatrix); const so = this.a.uniforms.so.value.set(V.x / 2 + .5, V.y / 2 + .5, aire.k.z > 0 && d.y > .02 ? .55 * THREE.MathUtils.smoothstep(k, .35, .8) : 0), A = this.hueco('a', a, b, 0, 1), B = this.hueco('b', w, h);
      if (this.pasa('contacto', CONTACTO, { pi, px, esc: ['float', cam.projectionMatrix.elements[5] / 2], so: ['vec3', so] }, { tD: D }, A) && this.pasa('junta', JUNTA, { pi, px, rep: ['mat4', this.rep], mv: ['float', this.b.uniforms.mv.value], cerca: ['float', this.b.uniforms.cerca.value], luz: ['vec3', aire.luz] }, { tDiffuse: esc, tA: A.texture, tD: D }, B)) esc = B.texture;
    }
    let brillo = 0, b0 = esc; if (g.bloom) { const N = 5, l = []; let de = esc, ok = true; for (let i = 0; i < N; i++) { const q = this.hueco('e' + i, w >> i + 1, h >> i + 1); ok = this.pasa('encoge', ENCOGE, { px: ['vec2', { x: 1 / (w >> i || 1), y: 1 / (h >> i || 1) }], corte: ['float', i ? 0 : 1.1] }, { t: de }, q) && ok; l.push(q); de = q.texture; } for (let i = N - 2; i >= 0; i--) { const q = this.hueco('c' + i, w >> i + 1, h >> i + 1); ok = this.pasa('crece', CRECE, { px: ['vec2', { x: 1 / (w >> i + 2 || 1), y: 1 / (h >> i + 2 || 1) }], radio: ['float', .6] }, { t: de, b: l[i].texture }, q) && ok; de = q.texture; } if (ok) { brillo = .5; b0 = de; } }
    const F = g.final, L = F ? this.hueco('l', w, h, 0) : null, ok = this.pasa('tono', TONO, { expo: ['float', expo], brillo: ['float', brillo] }, { t: esc, b: b0 }, L);
    if (F && ok) { const U = F.uniforms, t = { sim: 'mat3', cor: 'mat3', on: 'float', vin: 'float', px: 'vec2' }; this.pasa('final', F.fragmentShader.replace('varying vec2 u;', CAB), Object.fromEntries(Object.entries(t).map(([n, q]) => [n, [q, U[n].value]])), { tDiffuse: L.texture }, null); } m.wipeCaches?.(true);
  }
  dispose() { this.t?.dispose(); for (const n in this.l) this.l[n].dispose(); for (const n in this.f) this.f[n].dispose(); this.er.dispose(); }
}
