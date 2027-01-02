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
/** Dónde hace charco: ruido a tres tamaños, para que ninguno sea gemelo de otro. */
export const CHARCO = 'float chH(vec2 p){p=fract(p*vec2(.1031,.1097));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float chN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(chH(i),chH(i+vec2(1.,0.)),f.x),mix(chH(i+vec2(0.,1.)),chH(i+1.),f.x),f.y);}float charco(vec2 q){return chN(q*.19+3.)*.6+chN(q*.53)*.28+chN(q*1.9)*.12;}';
const C = THREE.ShaderChunk;
C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;varying vec3 vAire;');
C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;vAire=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;');
C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', `varying float vFogDepth;varying vec3 vAire;uniform vec3 uSolD,uSolL;uniform vec4 uAire;uniform vec2 uMoja;${MIE}${CHARCO}`);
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
// Lo que mira al cielo se moja: se oscurece, brilla, y en los hondos queda charco. Bajo techo no llueve, así que ahí `moja` es cero; y en el mar no hay charcos.
C.lights_physical_fragment = `#if defined(USE_FOG)&&!defined(AGUA)
if(uMoja.x>.01){float ar=smoothstep(.35,.9,(vec4(normal,0.)*viewMatrix).y)*uMoja.x;vec2 q=vAire.xz+cameraPosition.xz;float ch=charco(q);
  float po=smoothstep(.6,.69,ch)*(1.-smoothstep(28.,90.,length(vAire)))*/* de lejos un charco es una mancha con dientes: se calla antes */smoothstep(.982,.996,(vec4(nonPerturbedNormal,0.)*viewMatrix).y)*smoothstep(.45,1.,uMoja.x);diffuseColor.rgb*=1.-(.38+.2*po)*ar;roughnessFactor=mix(roughnessFactor,mix(max(.3,roughnessFactor*.55),.05,po),ar);normal=normalize(mix(normal,nonPerturbedNormal,po*.93));}
if(uMoja.y>.02){/* y la nieve cuaja en lo que mira al cielo: a corros primero, todo blanco después */vec2 q=vAire.xz+cameraPosition.xz;float nv=smoothstep(.5,.86,(vec4(normal,0.)*viewMatrix).y)*smoothstep(1.02-uMoja.y,1.3-uMoja.y,charco(q*.55)*.6+charco(q*2.7+9.)*.4+.12);
#if defined(USE_SKINNING)
nv*=.22;
#endif
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.86),nv*.94);roughnessFactor=mix(roughnessFactor,.82,nv);metalnessFactor*=1.-nv;}
#endif
` + C.lights_physical_fragment;
/** Pone el aire de la escena que se va a dibujar. Sin `userData.aire` (interiores, salón) queda la niebla de siempre. */
export function respira(escena) {
  const a = escena?.userData.aire, k = aire.k; Object.assign(aire.dia, a?.dia ?? { x: 1, y: 1, z: 1 }); aire.moja.x = a?.moja ?? 0; aire.moja.y = a?.nevado ?? 0; if (!a) { k.z = 0; return; }
  Object.assign(aire.sol, { x: a.dir.x, y: a.dir.y, z: a.dir.z }); Object.assign(aire.luz, { r: a.luz.r, g: a.luz.g, b: a.luz.b }); k.x = a.alto; k.y = a.base; k.z = a.fuerza; k.w = a.lejos;
}
