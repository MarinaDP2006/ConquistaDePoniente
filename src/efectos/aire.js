// Dispersión atmosférica: el aire apaga antes el rojo cercano que el azul lejano, se espesa abajo y se enciende hacia el sol.
// Va en la niebla de todos los materiales de Three, así que tierra, obra, gente, dragones y mar comparten el mismo aire.
import * as THREE from 'three';
// Objetos sueltos, no Vector3: Three clona los vectores por material y comparte los objetos. Con cambiar esto cambia el aire de toda la escena.
export const aire = { sol: { x: 0, y: 1, z: 0 }, luz: { r: 0, g: 0, b: 0 }, k: { x: 400, y: 0, z: 0, w: 13000 }, dia: { x: 1, y: 1, z: 1 }, moja: { x: 0, y: 0 } };
/** Por cuánto se multiplica la luz trazada, que se calcula una vez, para seguir la hora que es. */
export const luzDia = (x, y, z) => ({ x, y, z });
for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms.fogColor) Object.assign(s.uniforms, { uSolD: { value: aire.sol }, uSolL: { value: aire.luz }, uAire: { value: aire.k }, uDia: { value: aire.dia }, uMoja: { value: aire.moja } });
/** Fase de Henyey-Greenstein con el sol en `mu`: el halo de la calima. */
/** `tono`: el aire es cálido hacia el sol y azulado a la espalda. */
export const MIE = 'vec3 tono(float mu){return mix(vec3(.7,.85,1.1),vec3(1.14,1.02,.86),smoothstep(-.7,1.,mu));}float mie(float mu){return min(.0398*(1.-.5184)/pow(max(1.5184-1.44*mu,.02),1.5),.9);}';
const C = THREE.ShaderChunk;
C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;varying vec3 vAire;');
C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;vAire=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;');
C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', `varying float vFogDepth;varying vec3 vAire;uniform vec3 uSolD,uSolL;uniform vec4 uAire;uniform vec2 uMoja;${MIE}`);
C.fog_fragment = `#ifdef USE_FOG
if(uAire.z>0.){float L=length(vAire);vec3 r=vAire/max(L,.001);
  #ifdef FOG_EXP2
  float tau=fogDensity*L;tau*=tau;
  #else
  float hb=uAire.x*.07,db=clamp(vAire.y/hb,-12.,12.),tau=pow(L/uAire.w,1.35)+min(L/uAire.w,1.)*1.5*clamp(exp(-max(cameraPosition.y-uAire.y,0.)/hb)*(abs(db)>.001?(1.-exp(-db))/db:1.),0.,1.);/* y la neblina que duerme en los valles */
  #endif
  float dy=clamp(vAire.y/uAire.x,-12.,12.);tau*=clamp(exp(-max(cameraPosition.y-uAire.y,0.)/uAire.x)*(abs(dy)>.001?(1.-exp(-dy))/dy:1.),0.,1.5);
  vec3 T=exp(-tau*vec3(.74,1.,1.38));float mu=dot(r,uSolD);
  gl_FragColor.rgb=gl_FragColor.rgb*T+(fogColor*tono(mu)+uSolL*mie(mu)*uAire.z)*(1.-T);
}else{
  #ifdef FOG_EXP2
  float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
  #else
  float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);
  #endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
}
#endif`;
// Lo que mira al cielo se moja: se oscurece, brilla, y en los hondos queda charco. Bajo techo no llueve, así que ahí `moja` es cero.
C.lights_physical_fragment = `#ifdef USE_FOG
if(uMoja.x>.01){float ar=smoothstep(.35,.9,(vec4(normal,0.)*viewMatrix).y)*uMoja.x;vec2 q=vAire.xz+cameraPosition.xz;float ch=sin(q.x*.83+1.7*sin(q.y*.41))*sin(q.y*.71+1.3*sin(q.x*.53))+.35*sin(q.x*2.9+q.y*1.7)*sin(q.y*3.3-q.x);
  float po=smoothstep(.38,.62,ch)*smoothstep(.982,.996,(vec4(nonPerturbedNormal,0.)*viewMatrix).y)*smoothstep(.45,1.,uMoja.x);diffuseColor.rgb*=1.-(.38+.2*po)*ar;roughnessFactor=mix(roughnessFactor,mix(max(.3,roughnessFactor*.55),.05,po),ar);normal=normalize(mix(normal,nonPerturbedNormal,po*.93));}
#endif
` + C.lights_physical_fragment;
/** Pone el aire de la escena que se va a dibujar. Sin `userData.aire` (interiores, salón) queda la niebla de siempre. */
export function respira(escena) {
  const a = escena?.userData.aire, k = aire.k; Object.assign(aire.dia, a?.dia ?? { x: 1, y: 1, z: 1 }); aire.moja.x = a?.moja ?? 0; if (!a) { k.z = 0; return; }
  Object.assign(aire.sol, { x: a.dir.x, y: a.dir.y, z: a.dir.z }); Object.assign(aire.luz, { r: a.luz.r, g: a.luz.g, b: a.luz.b }); k.x = a.alto; k.y = a.base; k.z = a.fuerza; k.w = a.lejos;
}
