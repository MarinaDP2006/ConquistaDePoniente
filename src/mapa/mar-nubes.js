// El mar de nubes: una capa de verdad a media altura. Se sube a través de ella y, por encima, solo asoman las cumbres.
// Son láminas apiladas del mismo ruido que las nubes del cielo: cada una más alta y más rala, y juntas dan bulto.
import * as THREE from 'three';
import { viento } from '../personajes/taller.js';
import { segun } from '../efectos/nivel.js';
import { cuece } from '../efectos/nubes.js';
const BASE = 610, GRUESO = 150, LADO = 60000;
export class MarNubes {
  constructor(escena, cielo) {
    const n = segun({ baja: 2, media: 4, alta: 7 }), P = [], I = [], g = new THREE.BufferGeometry(), u = cielo.mat.uniforms;
    // la última «lámina» es el velo que se te echa encima al cruzar
    for (let i = 0; i <= n; i++) { const k = i === n ? 2 : i / (n - 1), o = i * 4; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(x, k, z); I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.u = { N: { value: cuece() }, t: viento, d: { value: cielo.dir }, sol: u.sol, medio: u.medio, bajo: u.bajo, nube: u.nube, ver: { value: 0 }, velo: { value: 0 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: `varying vec3 w;varying float k;void main(){k=position.y;if(k>1.5){w=vec3(position.xz*600.+cameraPosition.xz,0.);gl_Position=vec4(position.xz,-.98,1.);return;}w=vec3(cameraPosition.x+position.x*${LADO}.,${BASE}.+k*${GRUESO}.,cameraPosition.z+position.z*${LADO}.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `precision highp sampler3D;uniform sampler3D N;uniform vec3 d,sol,medio,bajo,nube;uniform float t,ver,velo;varying vec3 w;varying float k;
      float masa(vec2 p){p+=t*vec2(7.,4.);return texture(N,vec3(p/6100.,.31)).r*.62+texture(N,vec3(p.yx/2300.,.67)).r*.26+texture(N,vec3(p/640.,.13+t*.002)).g*.12;}
      void main(){if(k>1.5){gl_FragColor=vec4(mix(medio,nube,.55)*.8,velo*(.45+.5*texture(N,vec3(w.xy/900.,t*.03)).r));if(velo<.004)discard;return;}
        vec3 r=w-cameraPosition;float l=length(r),m=masa(w.xz),a=smoothstep(0.,.055,m-mix(.33,.53,k*k*(.4+.6*k)));if(a<.01)discard;
        float luz=clamp(.55+(m-masa(w.xz+d.xz*260.))*7.,0.,1.)*(.45+.55*k),mu=max(0.,dot(r/l,d));vec3 c=mix(medio*.62,nube*.55+sol*.16,luz)+sol*pow(mu,9.)*.1*(1.-a*.5);
        c=mix(bajo,c,exp(-l/26000.));gl_FragColor=vec4(c,a*ver*mix(.55,.8,k)*smoothstep(4.,90.,l)*(1.-smoothstep(${LADO * .55}.,${LADO * .95}.,l)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.name = 'mar de nubes'; this.m.visible = false; escena.add(this.m);
  }
  sigue(y) { const S = THREE.MathUtils.smoothstep; this.u.ver.value = S(y, BASE - 260, BASE + 20); this.u.velo.value = S(y, BASE - 60, BASE + 40) * (1 - S(y, BASE + GRUESO * .55, BASE + GRUESO + 60)) * .9; this.m.visible = this.u.ver.value > 0; }
  quita() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); }
}
