// La hierba alta del vuelo: matas de verdad alrededor de quien mira, que ondean con el viento y se tumban bajo las alas.
// Se siembra una vez. La gráfica la recoloca al avanzar, y lee la cota y el color del mismo suelo fino que se pisa.
import * as THREE from 'three';
import { racha } from '../efectos/temporal.js';
import { viento } from '../personajes/taller.js';
import { NODOS } from './geografia.js';
import { mapToWorld } from './mundo-vuelo.js';
const LEJOS = [190, 1.15, 1, 48], PIE = [46, .4, .62, 15], /* lado del cuadro sembrado, talla de la mata, grosor de la hoja y cuánto se adelanta: desde el aire hace falta más campo; a pie, hoja fina y más junta */ TECHO = 75, PLAZAS = NODOS.filter(n => n.zona).map(n => mapToWorld(n.x, n.y));
export class Pradera {
  /** `mar`: uniformes del mar, que ya llevan la cota del suelo cercano. `ald`: aldeas, que no se siembran. */
  constructor(escena, n, mar, ald) {
    const g = new THREE.BufferGeometry(), P = [], N = [], An = [], C = [], I = [], a = new Float32Array(n * 3).map(() => Math.random());
    for (let k = 0; k < 7; k++) { const b = k * 2.4, d = .1 + .1 * k, x = Math.sin(b) * d, z = Math.cos(b) * d, h = .75 + .5 * Math.abs(Math.sin(k * 5.3)), u = Math.cos(b * 1.7) * .045, v = Math.sin(b * 1.7) * .045, o = P.length / 3; P.push(x - u, 0, z - v, x + u, 0, z + v, x - u * .8 + x * .3, h * .55, z - v * .8 + z * .3, x + u * .8 + x * .3, h * .55, z + v * .8 + z * .3, x * 1.9, h, z * 1.9); C.push(.62, .62, .62, .62, .62, .62, 1, 1, .95, 1, 1, .95, 1.6, 1.52, 1.25); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); An.push(-u, -v, u, v, -u * .8, -v * .8, u * .8, v * .8, 0, 0); for (let i = 0; i < 5; i++) N.push(x * .6, 1, z * .6); }
    for (const [k, v] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('ancho', new THREE.Float32BufferAttribute(An, 2)); g.setIndex(I); g.setAttribute('ap', new THREE.InstancedBufferAttribute(a, 3));
    this.u = { uT: viento, uVi: racha, uFo: mar.uFo, tFo: mar.tFo, ald, tCo: { value: null }, sie: { value: new THREE.Vector3() }, cm: { value: new THREE.Vector4() }, ala: { value: new THREE.Vector4() }, pz: { value: new THREE.Vector2(1e9, 0) } };
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 ap;attribute vec2 ancho;uniform vec3 sie;uniform float uT,uVi;uniform vec4 uFo,cm,ala,ald[12];uniform vec2 pz;uniform highp sampler2D tFo;uniform sampler2D tCo;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 r=mod(ap.xy*sie.x-cm.zw+sie.x*1.5,sie.x)-sie.x*.5,w=r+cm.xy,q=(w-uFo.xy)/uFo.z+.5;float y=texture2D(tFo,q).r,ladera=abs(texture2D(tFo,q+vec2(4./uFo.z,0.)).r-y)+abs(texture2D(tFo,q+vec2(0.,4./uFo.z)).r-y);vec4 co=texture2D(tCo,q);co.rgb*=co.rgb;
        float k=(.65+ap.z*.75)*(1.-smoothstep(.55,1.,length(r)/sie.x*2.))*smoothstep(-1.5,.5,y)*(1.-smoothstep(2.,4.,ladera))*smoothstep(.69,.74,co.g/max(co.r,.01))*(1.-smoothstep(.3,.42,co.b))*co.a*smoothstep(130.,160.,distance(w,pz))*step(max(abs(q.x-.5),abs(q.y-.5)),.49);
        for(int i=0;i<12;i++)if(ald[i].w>0.)k*=smoothstep(.75,1.,distance(w,ald[i].xy)/ald[i].w);
        transformed.xz-=ancho*(1.-sie.z);float h=transformed.y,rafaga=sin(dot(w,vec2(.05,.034))-uT*1.5)*.5+.5;vec2 e=w-ala.xy;float le=length(e),so=ala.z*exp(-le/ala.w)*(.65+.35*sin(uT*8.-le*.7));
        transformed.xz+=(vec2(.8,.5)*uVi*(.12+.42*rafaga*rafaga+.05*sin(uT*5.+ap.x*40.))+e/max(le,.5)*so)*h*h;transformed.y*=1.-.55*min(1.,so);transformed*=k*sie.y;transformed+=vec3(r.x,y-.05,r.y);
        vColor.rgb*=mix(co.rgb,vec3(.5,.33,.09),.4)*(.8+.45*ap.z)*(1.+.35*rafaga*h);`); };
    this.m = new THREE.InstancedMesh(g, m, n); /* malla de copias, no geometría de copias: el pintor de Babylon solo reparte las primeras, y de toda la pradera salía una mata */ for (let i = 0; i < n; i++) for (const k of [0, 5, 10, 15]) this.m.instanceMatrix.array[i * 16 + k] = 1; this.m.frustumCulled = false; this.m.receiveShadow = true; this.m.userData.sinRayos = true; this.m.visible = false; this.d = new THREE.Vector3(); escena.add(this.m);
  }
  /** `M`: el manto fino. `alas`: dónde está el dragón y cuánto empuja el aire (0..1). */
  sigue(cam, M, alas, alto, fuerza, pie = false) {
    const u = this.u, [L, talla, grosor, delante] = pie ? PIE : LEJOS; u.sie.value.set(L, talla, grosor); if (this.fx !== M.centro.x || this.fz !== M.centro.y) { this.fx = M.centro.x; this.fz = M.centro.y; const n = M.n + 1, t = u.tCo.value ??= new THREE.DataTexture(new Uint8Array(n * n * 4), n, n), d = t.image.data; for (let i = 0; i < n * n; i++) { for (let k = 0; k < 3; k++) d[i * 4 + k] = 255 * Math.sqrt(Math.min(1, M.c[i * 3 + k])); d[i * 4 + 3] = 255 * (1 - M.v[i]); /* ni en el camino ni en el río */ } t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; const p = PLAZAS.reduce((a, b) => Math.hypot(a.x - this.fx, a.z - this.fz) < Math.hypot(b.x - this.fx, b.z - this.fz) ? a : b); u.pz.value.set(p.x, p.z); }
    this.m.visible = M.m.visible && alto < TECHO && (pie || !this.soloPie); if (!this.m.visible) return; cam.getWorldDirection(this.d); const x = cam.position.x + this.d.x * delante, z = cam.position.z + this.d.z * delante, r = v => (v % L + L) % L; this.m.position.set(x, 0, z); this.m.updateMatrixWorld(); u.cm.value.set(x, z, r(x), r(z)); u.ala.value.set(alas.x, alas.z, fuerza, 16);
  }
  quita() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.dispose(); this.m.material.dispose(); this.u.tCo.value?.dispose(); }
}
