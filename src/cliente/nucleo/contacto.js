// Dos efectos que salen de la profundidad, en una sola pasada final: sombra de contacto y desenfoque de movimiento al volar deprisa.
// Sombra de contacto: oscurece rincones y apoyos a partir de la profundidad ya dibujada, a media resolución y sin repetir la escena.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { aire } from '../../efectos/aire.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', PROF = 'uniform highp sampler2D tD;uniform mat4 pi;vec3 vista(vec2 q){vec2 T=vec2(textureSize(tD,0));q=(floor(clamp(q,0.,.99999)*T+.001)+.5)/T;/* al centro del punto: en la frontera el redondeo pinta rayas */vec4 p=pi*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.);return p.xyz/p.w;}';
const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false });
export class Contacto extends Pass {
  constructor(cam) {
    super(); this.cam = cam; this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.a = mat({ tD: { value: null }, pi: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, esc: { value: 1 }, so: { value: new THREE.Vector3() } }, `precision highp float;varying vec2 u;uniform vec2 px;uniform float esc;uniform vec3 so;${PROF}
/* rayos de sol: cuánto cielo limpio hay entre este punto y el sol */
float rayos(float g){if(so.z<=0.)return 0.;float s=0.;for(int i=0;i<28;i++){vec2 q=mix(u,so.xy,(float(i)+g)/28.),e=(q-so.xy)*vec2(px.y/px.x,1.);if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.&&texture2D(tD,q).r>.99999)s+=exp(-dot(e,e)*9.);}return s/28.*so.z;}
void main(){float d=texture2D(tD,u).r,R0=rayos(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));vec3 p=vista(u);if(d>.99999||p.z<-130.){gl_FragColor=vec4(1.,R0,1.,1.);return;}
vec3 l=vista(u-vec2(px.x,0.)),r=vista(u+vec2(px.x,0.)),b=vista(u-vec2(0.,px.y)),t=vista(u+vec2(0.,px.y));vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p,dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p;vec3 n=normalize(cross(dx,dy));
float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,s=0.;
for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,an=g+float(i)*2.3999632,R=i%2==0?.6:2.6,q=min(R*esc/-p.z,.16)*sqrt(k);vec3 v=vista(u+vec2(cos(an)*px.x/px.y,sin(an))*q)-p;float vv=dot(v,v),vn=max(0.,dot(v,n)-.012-.0016*-p.z);s+=max(0.,1.-vv/(R*R*1.6))*vn/(sqrt(vv)+.02);}
float ao=clamp(1.-s/14.*4.,0.,1.);gl_FragColor=vec4(mix(ao,1.,smoothstep(70.,130.,-p.z)),R0,1.,1.);}`);
    this.b = mat({ tDiffuse: { value: null }, tA: { value: null }, tD: { value: null }, pi: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, rep: { value: new THREE.Matrix4() }, mv: { value: 0 }, cerca: { value: 0 }, luz: { value: aire.luz } }, `precision highp float;varying vec2 u;uniform sampler2D tDiffuse,tA;uniform vec2 px;uniform mat4 rep;uniform float mv,cerca;uniform vec3 luz;${PROF}
/* dónde estaba este punto en el cuadro anterior. Lo que vuela contigo (más cerca que «cerca») ni se emborrona ni mancha */
vec4 movido(){vec4 c=texture2D(tDiffuse,u);if(mv<=0.||-vista(u).z<cerca)return c;vec4 a=rep*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);vec2 v=(u-(a.xy/a.w*.5+.5))*mv;float l=length(v);v*=min(1.,.03/max(l,1e-5));if(l<.0012)return c;
float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5,w=1.;for(int i=0;i<8;i++){vec2 q=u+v*((float(i)+.5+g)/8.-.5);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||-vista(q).z<cerca)continue;c+=min(texture2D(tDiffuse,q),vec4(6.));w+=1.;}return c/w;}
void main(){vec4 c=movido();float z=vista(u).z,s=0.,w=0.,ra=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=u+(vec2(i,j)+.5)*px;float k=1./(.02+abs(vista(q).z-z)/max(1.,-z*.05));vec2 A=texture2D(tA,q).rg;s+=A.r*k;w+=k;ra+=A.g;}
float a=s/w,l=dot(c.rgb,vec3(.3,.6,.1));a=mix(a,1.,.35*smoothstep(.5,1.6,l));c.rgb*=mix(vec3(a),vec3(1.),vec3(.1,.04,0.)*(1.-a));c.rgb+=luz*ra*.0625*mix(.12,1.,smoothstep(20.,1100.,-z))/(1.+2.*l);/* lo que está a un paso apenas tiene aire delante */gl_FragColor=c;}`);
    this.q = new FullScreenQuad();
  }
  setSize(w, h) { const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1); this.rt.setSize(a, b); for (const m of [this.a, this.b]) m.uniforms.px.value.set(1 / a, 1 / b); }
  /** `e`: cuánto se emborrona (k, 0..1) y desde qué distancia; nada si es nulo. Obturador de medio cuadro a 60, vaya como vaya el equipo. */
  sigue(e, dt) { const u = this.b.uniforms, V = this.vp ??= new THREE.Matrix4(), c = this.cam; c.updateMatrixWorld(); const ahora = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); u.mv.value = e && this.hay ? e.k * .55 * Math.min(1, .0167 / Math.max(dt, .004)) : 0; u.cerca.value = e?.cerca ?? 0; if (u.mv.value) u.rep.value.multiplyMatrices(V, ahora.clone().invert()); this.hay = !!e; V.copy(ahora); }
  render(r, sale, entra) {
    const D = entra.depthTexture, A = this.a.uniforms, B = this.b.uniforms; for (const x of [A, B]) { x.tD.value = D; x.pi.value.copy(this.cam.projectionMatrixInverse); } { const c = this.cam, d = aire.sol, q = this.p ??= new THREE.Vector3(), k = -q.copy(d).transformDirection(c.matrixWorldInverse).z; /* `k`: cuánto se mira hacia el sol */ q.multiplyScalar(1e3).applyMatrix4(c.projectionMatrix); A.so.value.set(q.x / 2 + .5, q.y / 2 + .5, aire.k.z > 0 && d.y > .02 ? .55 * THREE.MathUtils.smoothstep(k, .35, .8) : 0); } A.esc.value = this.cam.projectionMatrix.elements[5] / 2; B.tDiffuse.value = entra.texture; B.tA.value = this.rt.texture;
    this.q.material = this.a; r.setRenderTarget(this.rt); this.q.render(r); this.q.material = this.b; r.setRenderTarget(this.renderToScreen ? null : sale); this.q.render(r);
  }
  dispose() { this.rt.dispose(); this.a.dispose(); this.b.dispose(); this.q.dispose(); }
}
