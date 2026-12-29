// Partículas en la gráfica. Al nacer se escribe una vez dónde, hacia dónde y cuánto vive cada una; el viaje entero lo calcula el sombreador. La CPU no vuelve a tocarlas.
import * as THREE from 'three';
import { viento } from '../personajes/taller.js';
import { segun } from './nivel.js';
export const LLAMA = 0, HUMO = 1, ASCUA = 2, POLVO = 3;
const RUIDO = 'float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
const mezcla = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const O = ['o', 'v', 'd', 'c'], TAM = { o: 4, v: 4, d: 4, c: 3 };
export class Particulas {
  /** `f`: colores de la llama (los de cada dragón). */
  constructor(escena, n, f = {}) {
    this.n = n; this.i = 0; this.t = 0; this.fin = 0; const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (const k of O) { const a = new THREE.BufferAttribute(new Float32Array(n * TAM[k]), TAM[k]); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    const col = c => ({ value: new THREE.Color(c ?? '#fff') });
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ ...mezcla, uniforms: { t: { value: 0 }, e: { value: innerHeight }, a: col(f.claro), b: col(f.medio), co: col(f.borde), negro: { value: f.negro ?? 0 }, luz: { value: 1 } },
      // o: origen + nacimiento · v: velocidad + vida · d: tamaño, clase, azar, suelo · c: color
      vertexShader: `attribute vec4 o,v,d;attribute vec3 c;uniform float t,e;varying float k,z,q;varying vec3 vc;void main(){float T=t-o.w;k=T/max(v.w,.001);q=d.y;z=d.z;vc=c;if(k<0.||k>=1.||v.w<=0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
        float roce=q<.5?.35:q<1.5?.9:q<2.5?1.1:1.9,sube=q<.5?1.5:q<1.5?2.1:q<2.5?1.4:.12,rev=q<.5?.7:q<1.5?1.1:q<2.5?1.5:.35;vec3 p=o.xyz+v.xyz*(1.-exp(-roce*T))/roce;p.y+=sube*T*T*.5/(1.+T*.5);
        vec3 w=vec3(sin(p.y*.31+z*43.+T*2.1),sin(p.x*.27+z*29.+T*1.7),cos(p.z*.29+z*37.+T*1.9));p+=w*rev*T*.55;if(p.y<d.w){float ch=d.w-p.y;p.xz+=normalize(v.xz+.001)*ch*.5;p.y=d.w+.12+ch*.04;}
        float s=q<.5?d.x*(.24+pow(k,.8)):q<1.5?d.x*(.35+1.5*k):q<2.5?d.x*(1.-k*.6):d.x*(.3+k);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(s*e*1.1/-m.z,q>1.5&&q<2.5?1.6:0.,e*.62);}`,
      fragmentShader: `uniform vec3 a,b,co;uniform float negro,t,luz;varying float k,z,q;varying vec3 vc;${RUIDO}void main(){vec2 p=gl_PointCoord-.5;float D=length(p)*2.;if(D>1.)discard;
        if(q>1.5&&q<2.5){float f=smoothstep(1.,.0,D);gl_FragColor=vec4(vc*f*f*(3.4*(1.-k))*(.7+.3*sin(t*21.+z*90.)),0.);return;}
        float an=z*6.28+k*(z-.5)*3.;p=mat2(cos(an),-sin(an),sin(an),cos(an))*p;float r=n(p*5.+z*40.+k)*.6+n(p*11.-z*17.)*.4,w=smoothstep(1.,.15,D+(r-.45)*.9);if(w<.01)discard;
        if(q<.5){float v=1.-k;w*=smoothstep(0.,.25,v);/* dentro de cada bocanada hay vetas blancas y huecos fríos: la llama se rasga en vez de teñirse entera */float ve=n(p*8.+vec2(z*61.,-t*3.))*.6+n(p*19.+z*13.)*.4,ca=clamp(v*1.3-.36+(ve-.5)*1.9,0.,1.);vec3 na=b*vec3(1.,1.75,1.3)+vec3(0.,.035,.004),l=mix(co*.55,na*.8,smoothstep(.02,.5,ca));l=mix(l,a*1.12,smoothstep(.5,.95,ca));l+=a*pow(v,5.)*.5;w*=mix(1.,smoothstep(.22,.6,ve+v*.4),k);float ne=negro*smoothstep(.4,.62,n(p*3.+z*90.)*.7+z*.45);gl_FragColor=vec4(mix(l*w*.6,l*w*.05,ne),w*mix(.17+.42*k,.6,ne));return;}
        float A=q<2.?w*.2*smoothstep(0.,.12,k)*(1.-k)*(1.-k):w*.34*smoothstep(0.,.15,k)*smoothstep(1.,.65,k);vec3 l=vc*luz*(.75+.45*r+.3*p.y);if(q<2.)l+=b*pow(1.-k,7.)*.5;gl_FragColor=vec4(l*A,A);}` }));
    this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 4; escena.add(this.m);
  }
  nace(clase, x, y, z, vx, vy, vz, vida, tam, color, suelo = -1e6) {
    const i = this.i, A = this.g.attributes; this.i = (i + 1) % this.n; A.o.setXYZW(i, x, y, z, this.t); A.v.setXYZW(i, vx, vy, vz, vida); A.d.setXYZW(i, tam, clase, Math.random(), suelo); A.c.setXYZ(i, color.r, color.g, color.b); this.fin = Math.max(this.fin, this.t + vida); this.sucias = Math.min(this.n, (this.sucias ?? 0) + 1);
  }
  paso(dt) {
    const s = this.sucias; if (s) { const a = (this.i - s + this.n) % this.n; for (const k of O) { const A = this.g.attributes[k], T = TAM[k]; A.addUpdateRange(a * T, Math.min(s, this.n - a) * T); if (a + s > this.n) A.addUpdateRange(0, (a + s - this.n) * T); A.needsUpdate = true; } this.sucias = 0; }
    this.t += dt; this.m.material.uniforms.t.value = this.t; this.m.visible = this.fin > this.t;
  }
  quita() { this.m.removeFromParent(); this.g.dispose(); this.m.material.dispose(); }
}
/** Chispas y humo fino sobre fuegos quietos (antorchas, braseros, incendios) o, con `magia`, motas que rondan un arciano. Sin CPU: dan vueltas solas. */
export function chispas(sitios, { magia = null, humo = true } = {}) {
  const [nc, nh] = magia ? segun({ baja: [40, 0], media: [90, 0], alta: [140, 0] }) : segun({ baja: [4, 0], media: [9, humo ? 5 : 0], alta: [14, humo ? 7 : 0] }), p = [], d = []; for (const s of sitios) for (let i = 0; i < nc + nh; i++) { p.push(s.x, s.y, s.z); d.push(i * .618 % 1, i * .377 % 1, i < nc ? 0 : 1, s.s ?? 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('d', new THREE.Float32BufferAttribute(d, 4));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...mezcla, uniforms: { t: viento, e: { value: innerHeight }, c: { value: new THREE.Color(magia ?? '#ff7a26') } }, vertexShader: `attribute vec4 d;uniform float t,e;varying float k,q,z;void main(){q=d.z;z=d.x;float f=fract(sin(dot(position.xz,vec2(12.9,78.2)))*43758.5);k=fract(d.x+f+t*${magia ? '(.045+.04*d.y)' : 'mix(.55+.4*d.y,.16+.08*d.y,q)'});float s=d.w;vec3 p=position;${magia
    ? 'float a=d.y*6.283+t*(.12+.1*d.x)+k*2.;p+=vec3(sin(a)*(1.5+5.*d.x),.4+k*7.+sin(t*.7+d.x*30.)*.4,cos(a)*(1.5+5.*d.x))*s;'
    : 'p+=vec3(sin(d.y*40.+k*5.+t)*(.1+k*.55),k*mix(2.2,3.4,q)+q*.5,cos(d.x*50.+k*4.+t*.8)*(.1+k*.5))*s;p.x+=k*k*q*1.4*s;'}vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(e*.3,max(mix(1.4,0.,q),e*s*mix(${magia ? '.07' : '.035*(1.-k*.5)'},.5+1.3*k,q)/-m.z));}`, fragmentShader: `uniform vec3 c;uniform float t;varying float k,q,z;void main(){float D=length(gl_PointCoord-.5)*2.;if(D>1.)discard;float f=1.-D;if(q>.5){float A=f*f*.1*smoothstep(0.,.2,k)*(1.-k);gl_FragColor=vec4(vec3(.05,.045,.045)*A,A);}else gl_FragColor=vec4(c*f*f*${magia ? '2.6*smoothstep(0.,.2,k)*smoothstep(1.,.6,k)*(.55+.45*sin(t*2.3+z*60.))' : '3.6*(1.-k)'},0.);}` })); m.frustumCulled = false; m.renderOrder = 4; m.name = magia ? 'motas' : 'chispas'; return m;
}
