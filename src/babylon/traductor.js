// Los retoques de los materiales del juego (viento en la copa, nieve en la piedra, mirada, calado del pelo) están escritos sobre los anclajes del motor anterior.
// Aquí se ejecutan sobre una plantilla de esos mismos anclajes y lo que escriben se coloca en los de Babylon. Un retoque nuevo puede escribirse igual.
import * as THREE from 'three';
import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase.js';
import { MaterialDefines } from '@babylonjs/core/Materials/materialDefines.js';
import { Matrix } from '@babylonjs/core/Maths/math.vector.js';
import { aire, MIE, CHARCO } from '../efectos/aire.js';
const A = n => `#include <${n}>`, AV = ['uv_vertex', 'color_vertex', 'beginnormal_vertex', 'morphnormal_vertex', 'skinbase_vertex', 'skinnormal_vertex', 'defaultnormal_vertex', 'begin_vertex', 'morphtarget_vertex', 'skinning_vertex', 'displacementmap_vertex', 'project_vertex', 'worldpos_vertex', 'shadowmap_vertex', 'fog_vertex'], AF = ['clipping_planes_fragment', 'map_fragment', 'color_fragment', 'alphamap_fragment', 'alphatest_fragment', 'alphahash_fragment', 'roughnessmap_fragment', 'metalnessmap_fragment', 'normal_fragment_begin', 'normal_fragment_maps', 'clearcoat_normal_fragment_begin', 'clearcoat_normal_fragment_maps', 'emissivemap_fragment', 'lights_physical_fragment', 'lights_fragment_begin', 'lights_fragment_maps', 'lights_fragment_end', 'aomap_fragment', 'opaque_fragment', 'fog_fragment', 'dithering_fragment'];
const PV = A('common') + '\nvoid main() {\n' + AV.map(A).join('\n') + '\n}', PF = A('common') + '\nvoid main() {\n' + AF.map(A).join('\n') + '\n}';
/** Parte lo escrito en declaraciones y cuerpo, y el cuerpo por donde se pida. */
const parte = (t, cortes) => { const i = t.indexOf('void main() {'), cab = t.slice(0, i), j = t.lastIndexOf('}'), c = t.slice(i + 13, j); let r = [c]; for (const k of cortes) { const u = r.pop(), q = u.indexOf(k); if (q < 0) r.push(u, ''); else r.push(u.slice(0, q), u.slice(q)); } return [cab, ...r]; }, limpia = t => t.replace(/#include <\w+>/g, '').trim();
/** Los nombres que los retoques esperan, con los que les da Babylon. */
const NOMBRES = [[/\bvMapUv\b/g, 'vMainUV1'], [/\bv(Normal|Roughness|Emissive)MapUv\b/g, 'vMainUV1'], [/\bmap(?=\s*,)/g, 'albedoSampler'], [/\bnormalMap(?=\s*,)/g, 'bumpSampler'], [/\broughnessMap(?=\s*,)/g, 'reflectivitySampler'], [/\bvNormal\b/g, 'nonPerturbedNormal'], [/\bdiffuse\b/g, 'vAlbedoColor.rgb'], [/\bdirectionalLights\[0\]\.color\b/g, 'rSol'], [/\bdirectionalLights\[0\]\.direction\b/g, '(view*vec4(rSolD,0.)).xyz'], [/\bRECIPROCAL_PI\b/g, '.31831'], [/\bvec4 sampledDiffuseColor\s*=/g, 'sampledDiffuseColor='], [/\bfloat (roughness|metalness)Factor\s*=/g, '$1Factor='], [/\broughness(?=\s*[;*+,)-])/g, 'rRu.x'], [/\bmetalness(?=\s*[;*+,)-])/g, 'rRu.y']], llama = t => NOMBRES.reduce((a, [x, y]) => a.replace(x, y), t);
const DECL = /\b(uniform|attribute)\s+(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+([^;]+);/g;
const declara = t => { const u = {}, a = {}; for (const [, c, tipo, l] of t.matchAll(DECL)) for (const n of l.split(',')) (c === 'uniform' ? u : a)[n.replace(/\[.*/, '').trim()] = tipo; return { u, a }; };
const mezcla = new Map(); let cuenta = 0;
const AIRE = `float vL=length(vPositionW-vEyePosition.xyz);vec3 vAire=vPositionW-vEyePosition.xyz;vec3 cameraPosition_=vEyePosition.xyz;`;
/** Lo que un retoque toca después de iluminar: se le da la luz ya sumada, con los nombres que espera, y se recoge. */
const par = (a, b, al) => `\n#ifdef ${a}\n${al ? `${b[0]}=max(reflectedLight.${b[1]},0.);` : `reflectedLight.${b[1]}=${b[0]};`}\n#endif`, L4 = [['REFLECTION', ['finalIrradiance', 'indirectDiffuse']], ['SPECULARTERM', ['finalSpecularScaled', 'directSpecular']], ['REFLECTION', ['finalRadianceScaled', 'indirectSpecular']]];
const LUZ = (a, b) => `{Luces reflectedLight=Luces(finalDiffuse.rgb,vec3(0.),vec3(0.),vec3(0.));vec3 normal=normalize((view*vec4(normalW,0.)).xyz);vec4 diffuseColor=vec4(surfaceAlbedo,alpha);${L4.map(x => par(...x)).join('')}\n${a}\n${b ? `vec3 outgoingLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+reflectedLight.directSpecular+reflectedLight.indirectSpecular+finalEmissive,antes_=outgoingLight;\n${b}\nfinalEmissive+=outgoingLight-antes_;` : ''}\nfinalDiffuse.rgb=max(reflectedLight.directDiffuse,0.);${L4.map(x => par(...x, 1)).join('')}\n}`;
/** Pone un valor en el sombreador según su clase. */
export function pone(e, n, tipo, v, mat) {
  if (v == null) return; switch (tipo) {
    case 'float': return e.setFloat(n, +v); case 'int': case 'bool': return e.setInt(n, +v);
    case 'vec2': return Array.isArray(v) || ArrayBuffer.isView(v) ? e.setArray2(n, v) : e.setFloat2(n, v.x, v.y); case 'vec3': return Array.isArray(v) ? e.setArray3(n, v[0]?.toArray ? v.flatMap(q => q.toArray()) : v) : ArrayBuffer.isView(v) ? e.setArray3(n, v) : e.setFloat3(n, v.x ?? v.r, v.y ?? v.g, v.z ?? v.b); case 'vec4': return Array.isArray(v) ? e.setArray4(n, v[0]?.toArray ? v.flatMap(q => q.toArray()) : v) : ArrayBuffer.isView(v) ? e.setArray4(n, v) : e.setFloat4(n, v.x, v.y, v.z, v.w);
    case 'mat3': return e.setMatrix3x3(n, Float32Array.from(v.elements)); case 'mat4': return Array.isArray(v) ? e.setMatrices(n, Float32Array.from(v.flatMap(q => [...q.elements]))) : e.setMatrix(n, Matrix.FromArray(v.elements)); default: if (/sampler/.test(tipo)) { const t = mat.textura(v) ?? mat.blanca; if (t) e.setTexture(n, t); }
  }
}
/** Lo que un material pide de más, ya repartido. Los iguales comparten programa. */
export function lee(m) {
  const s = { uniforms: {}, vertexShader: PV, fragmentShader: PF, defines: {} }; if (Object.hasOwn(m, 'onBeforeCompile')) m.onBeforeCompile(s, null); s.vertexShader = s.vertexShader.replace(/vec4 mvPosition\s*=\s*modelViewMatrix\*vec4\(transformed,1\.\);/, A('project_vertex')).replace(/gl_Position\s*=\s*projectionMatrix\*mvPosition;/, ''); /* quien proyecta por su cuenta (bruma de las cascadas) */
  const [vc, vn, vp, vw] = parte(s.vertexShader, [A('begin_vertex'), A('project_vertex')]), pinta = '\n#if defined(VERTEXCOLOR) || defined(INSTANCESCOLOR) && defined(INSTANCES)\ndiffuseColor.rgb*=vColor.rgb;\n#endif\n', sin = !s.fragmentShader.includes(A('map_fragment')), [fc, fa, fl, fo] = parte(sin ? s.fragmentShader.replace(A('color_fragment'), pinta) : s.fragmentShader, [A('lights_fragment_begin'), A('aomap_fragment')]), d = declara(vc + fc); d.sinMapa = sin; d.valor = s.uniforms; d.v = [limpia(vc), limpia(vn), limpia(vp), limpia(vw)].map(t => t.replace(/\bvec3 (transformed|objectNormal)\s*=/g, '$1=')); /* quien tiñe por vértice: Babylon escribe vColor al final y pisaba lo teñido */ d.tinte = /\bvColor\b/.test(d.v.join('')); d.v = d.v.map(t => t.replace(/\bvColor\b/g, 'tinteV')); d.f = [limpia(fc), limpia(fa), limpia(fl), limpia(fo)].map(llama); d.def = Object.entries(m.defines ?? {}).filter(([k]) => !['STANDARD', 'PHYSICAL'].includes(k)).concat(Object.entries(s.defines));
  const k = JSON.stringify([d.v, d.f, d.def, d.sinMapa]); if (!mezcla.has(k)) mezcla.set(k, ++cuenta); d.n = mezcla.get(k); return d;
}
/* La luz trazada con rayos: una rejilla de sondas en tres capas que sustituye, donde la hay, a la luz de ambiente. */
const RAYOS = `vec4 luzRayos(vec3 p,vec3 n){if(sMin.w<=0.)return vec4(0.);vec3 g=sMax-sMin.xyz,r=sRes,e=g/r,q=p+n*e*.5,b=min(q-sMin.xyz,sMax-q)/e;float k=smoothstep(.2,2.5,min(b.x,min(b.y,b.z)))*sMin.w;if(k<=0.)return vec4(0.);
vec3 u=clamp((q-sMin.xyz)/g,.5/r,1.-.5/r);float P=r.z+2.,z=u.z*r.z+1.,D=3.*P;vec4 a=textureLod(sondas,vec3(u.xy,z/D),0.),c=textureLod(sondas,vec3(u.xy,(z+P)/D),0.),d=textureLod(sondas,vec3(u.xy,(z+2.*P)/D),0.),m=vec4(1.,n.y,n.z,n.x);return vec4(max(vec3(dot(a,m),dot(c,m),dot(d,m)),vec3(a.x,c.x,d.x)*.22)*1.35*uDia,k);}`;
export class Retoque extends MaterialPluginBase {
  constructor(b, m, mat) { const d = lee(m); super(b, 'Retoque' + d.n, 150, { ['RETOQUE' + d.n]: false, RET_UV: false }, false, false); this.d = d; this.mat = mat; this.m3 = m; this.doNotSerialize = true; this.registerForExtraEvents = true; /* sin esto no recibe sus valores */ this._pluginManager._addPlugin(this); this._enable(true); }
  getClassName() { return 'Retoque' + this.d?.n; }
  /** ¿Cambia la forma, o solo la pinta? */
  get mueve() { return /\btransformed(\.\w+)?\s*[-+*\/]?=(?!=)/.test(this.d.v[1] + this.d.v[2] + this.d.v[3]) || /\bmvPosition(\.\w+)?\s*[-+*\/]?=(?!=)/.test(this.d.v[3]); }
  isCompatible() { return true; }
  prepareDefinesBeforeAttributes(def, s, malla) { def['RETOQUE' + this.d.n] = true; const uv = malla.isVerticesDataPresent('uv'); def.RET_UV = uv; if (uv) { def._needUVs = true; def.MAINUV1 = true; } }
  prepareDefines(def, s, malla) { def.VERTEX_PULLING_INDEX_BUFFER_32BITS = false; /* aquí no se usa, y partía cada programa en dos */ if (malla.isVerticesDataPresent('uv')) def.UV1 = true; if (!def.INSTANCES) def.INSTANCESCOLOR = false; }
  getAttributes(l, s, malla) { for (const a of Object.keys(this.d.a)) if (!l.includes(a)) l.push(a); if (malla.isVerticesDataPresent('uv') && !l.includes('uv')) l.push('uv'); }
  getSamplers(l) { l.push('sondas'); for (const [n, t] of Object.entries(this.d.u)) if (/sampler/.test(t)) l.push(n); }
  getUniforms() { return { externalUniforms: ['uSolD', 'uSolL', 'uAire', 'uMoja', 'rNiebla', 'rDen', 'rRu', 'rSol', 'rSolD', 'sMin', 'sMax', 'sRes', 'rCielo', 'rTierra', 'uDia', ...Object.entries(this.d.u).filter(([, t]) => !/sampler/.test(t)).map(([n]) => n)] }; }
  hardBindForSubMesh(ubo, s, mo, sub) {
    const e = sub.effect; if (!e) return; const a = aire, f = this.mat.esc.fog, m = this.m3; e.setFloat3('uSolD', a.sol.x, a.sol.y, a.sol.z); e.setFloat3('uSolL', a.luz.r, a.luz.g, a.luz.b); e.setFloat4('uAire', a.k.x, a.k.y, a.k.z, a.k.w); e.setFloat2('uMoja', a.moja.x, a.moja.y); e.setFloat4('rNiebla', f?.color.r ?? 0, f?.color.g ?? 0, f?.color.b ?? 0, f && m.fog !== false ? f.isFogExp2 ? 2 : 1 : 0); e.setFloat3('rDen', f?.density ?? 0, f?.near ?? 0, f?.far ?? 1); { const q = this.mat.sol; e.setFloat3('rSol', q?.[0] ?? 0, q?.[1] ?? 0, q?.[2] ?? 0); e.setFloat3('rSolD', q?.[3] ?? 0, q?.[4] ?? 1, q?.[5] ?? 0); } e.setFloat2('rRu', m.roughness ?? 1, m.metalness ?? 0);
    { const g = this.mat.sondas, h = this.mat.hemi, d = a.dia; e.setTexture('sondas', g ? this.mat.textura(g.texture) : this.mat.hueca()); if (g) { const b = g.boundingBox, r = g.resolution; e.setFloat4('sMin', b.min.x, b.min.y, b.min.z, g.intensity); e.setFloat3('sMax', b.max.x, b.max.y, b.max.z); e.setFloat3('sRes', r.x, r.y, r.z); } else e.setFloat4('sMin', 0, 0, 0, 0); e.setFloat3('rCielo', h?.[0] ?? 0, h?.[1] ?? 0, h?.[2] ?? 0); e.setFloat3('rTierra', h?.[3] ?? 0, h?.[4] ?? 0, h?.[5] ?? 0); e.setFloat3('uDia', d?.r ?? d?.x ?? 1, d?.g ?? d?.y ?? 1, d?.b ?? d?.z ?? 1); }
    for (const [n, t] of Object.entries(this.d.u)) { const u = this.d.valor[n]; if (u) pone(e, n, t, u.value, this.mat); else if (/sampler/.test(t) && m[n]) pone(e, n, t, m[n], this.mat); }
  }
  getCustomCode(tipo) {
    const d = this.d, def = d.def.map(([k, v]) => `#ifndef ${k}\n#define ${k} ${v}\n#endif`).join('\n');
    if (tipo === 'vertex') { const hay = d.v[1] || d.v[2] || d.v[3]; return { CUSTOM_VERTEX_DEFINITIONS: `${def}\n#ifndef NORMAL\n#define normal vec3(0.,1.,0.)\n#endif\n#define modelMatrix world\n#define viewMatrix view\n#define modelViewMatrix (view*world)\n#define normalMatrix mat3(view*world)\n#define cameraPosition vEyePosition.xyz\n#if defined(INSTANCES) && defined(THIN_INSTANCES)\n#define USE_INSTANCING\n#define instanceMatrix mat4(world0,world1,world2,world3)\n#else\n#define instanceMatrix mat4(1.)\n#endif\n${d.tinte ? 'vec4 tinteV=vec4(1.);\n' : ''}${d.v[0]}`, ...(d.tinte ? { CUSTOM_VERTEX_MAIN_END: '#if defined(VERTEXCOLOR) || defined(INSTANCESCOLOR) && defined(INSTANCES)\nvColor.rgb*=tinteV.rgb;\n#endif' } : {}), ...(hay ? { CUSTOM_VERTEX_UPDATE_POSITION: `vec3 transformed=positionUpdated;\n#if NUM_BONE_INFLUENCERS>0 && defined(BONETEXTURE)\n#define USE_SKINNING\nmat4 skinMatrix=readMatrixFromRawSampler(boneSampler,matricesIndices[0])*matricesWeights[0]+readMatrixFromRawSampler(boneSampler,matricesIndices[1])*matricesWeights[1]+readMatrixFromRawSampler(boneSampler,matricesIndices[2])*matricesWeights[2]+readMatrixFromRawSampler(boneSampler,matricesIndices[3])*matricesWeights[3];\n#endif\n#ifdef NORMAL\nvec3 objectNormal=normalUpdated;\n#else\nvec3 objectNormal=vec3(0.,1.,0.);\n#endif\n${d.v[1]}\n${d.v[2]}\npositionUpdated=transformed;`, CUSTOM_VERTEX_UPDATE_NORMAL: '#ifdef NORMAL\nnormalUpdated=objectNormal;\n#endif', CUSTOM_VERTEX_UPDATE_WORLDPOS: d.v[3] && `{vec4 mvPosition=view*worldPos;${d.v[3]}\nworldPos=vec4((vec4(mvPosition.xyz-view[3].xyz,0.)*view).xyz,1.);vPositionW=worldPos.xyz;}` } : {}) }; }
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `${def}\n\n#define NUM_DIR_LIGHTS 1\nuniform vec3 uSolD,uSolL,rDen,rSol,rSolD;uniform vec4 uAire,rNiebla;uniform vec2 uMoja,rRu;uniform highp sampler3D sondas;uniform vec4 sMin;uniform vec3 sMax,sRes,rCielo,rTierra,uDia;
${RAYOS}
float retR,retM;vec3 retE;vec3 inverseTransformDirection(vec3 d,mat4 m){return normalize((vec4(d,0.)*m).xyz);}struct Luces{vec3 directDiffuse,directSpecular,indirectDiffuse,indirectSpecular;};${MIE}${CHARCO}\n#define viewMatrix view\n#define cameraPosition vEyePosition.xyz\n#define vViewPosition (-(view*vec4(vPositionW,1.)).xyz)\n${d.f[0].replace(/uniform sampler2D (map|normalMap|roughnessMap);/g, '')}`,
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `vec4 diffuseColor=vec4(${d.sinMapa ? 'vAlbedoColor.rgb' : 'surfaceAlbedo'},alpha);float roughnessFactor=rRu.x,metalnessFactor=rRu.y;
#ifdef REFLECTIVITY
{vec4 rt=texture2D(reflectivitySampler,vReflectivityUV+uvOffset);
#ifdef ROUGHNESSSTOREINMETALMAPGREEN
roughnessFactor*=rt.g;
#endif
#ifdef METALLNESSSTOREINMETALMAPBLUE
metalnessFactor*=rt.b;
#endif
}
#endif
vec3 normal=normalize((view*vec4(normalW,0.)).xyz),nonPerturbedNormal;
#ifdef NORMAL
nonPerturbedNormal=normalize((view*vec4(vNormalW,0.)).xyz);
#else
nonPerturbedNormal=normal;
#endif
vec3 totalEmissiveRadiance=vEmissiveColor;
#ifdef EMISSIVE
totalEmissiveRadiance*=toLinearSpace(texture2D(emissiveSampler,vEmissiveUV+uvOffset).rgb);
#endif
vec3 clearcoatNormal=nonPerturbedNormal;vec4 sampledDiffuseColor=vec4(1.);
#ifdef ALBEDO
sampledDiffuseColor=texture2D(albedoSampler,vAlbedoUV+uvOffset);
#endif
${d.f[1]}
${/define AGUA/.test(def) ? '' /* en el mar no hay charcos */ : `if(uMoja.x>.01&&uAire.z>0.){vec2 q=vPositionW.xz;float ar=smoothstep(.35,.9,(vec4(normal,0.)*view).y)*uMoja.x,ch=charco(q),po=smoothstep(.6,.69,ch)*(1.-smoothstep(28.,90.,distance(vPositionW,vEyePosition.xyz)))*smoothstep(.982,.996,(vec4(nonPerturbedNormal,0.)*view).y)*smoothstep(.45,1.,uMoja.x);diffuseColor.rgb*=1.-(.38+.2*po)*ar;roughnessFactor=mix(roughnessFactor,mix(max(.3,roughnessFactor*.55),.05,po),ar);normal=normalize(mix(normal,nonPerturbedNormal,po*.93));}
if(uMoja.y>.02&&uAire.z>0.){float nv=smoothstep(.5,.86,(vec4(normal,0.)*view).y)*smoothstep(1.02-uMoja.y,1.3-uMoja.y,charco(vPositionW.xz*.55)*.6+charco(vPositionW.xz*2.7+9.)*.4+.12);
#if NUM_BONE_INFLUENCERS>0
nv*=.22;
#endif
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.86),nv*.94);roughnessFactor=mix(roughnessFactor,.82,nv);metalnessFactor*=1.-nv;}`}
surfaceAlbedo=diffuseColor.rgb;alpha=diffuseColor.a;normalW=normalize((vec4(normal,0.)*view).xyz);retR=clamp(roughnessFactor,.045,1.);retM=clamp(metalnessFactor,0.,1.);retE=totalEmissiveRadiance;`,
      CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS: 'metallicRoughness=vec2(retM,retR);',
      CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `#ifndef UNLIT\nfinalEmissive=retE*vLightingIntensity.y;
{vec4 lz=luzRayos(vPositionW,normalW);if(lz.a>0.){vec3 he=mix(rTierra,rCielo,normalW.y*.5+.5)*surfaceAlbedo,vi=he+finalIrradiance,nu=lz.rgb*.3183099*surfaceAlbedo;finalDiffuse=max(finalDiffuse-he*lz.a,0.);finalIrradiance=mix(finalIrradiance,nu+vi*.28,lz.a);
#ifdef REFLECTION
finalRadianceScaled*=mix(1.,sqrt(clamp(dot(nu,vec3(.3,.6,.1))/max(1e-5,dot(vi,vec3(.3,.6,.1))),0.,1.)),lz.a);
#endif
}}
${d.f[2] || d.f[3] ? LUZ(d.f[2], d.f[3]) : ''}\n#endif`,
      CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `if(rNiebla.a>.5){vec3 vA=vPositionW-vEyePosition.xyz;float L=length(vA);vec3 r=vA/max(L,.001);if(uAire.z>0.){float tau;if(rNiebla.a>1.5){tau=rDen.x*L;tau*=tau;}else{float hb=uAire.x*.07,db=clamp(vA.y/hb,-12.,12.);tau=pow(L/uAire.w,1.35)+min(L/uAire.w,1.)*1.5*clamp(exp(-max(vEyePosition.y-uAire.y,0.)/hb)*(abs(db)>.001?(1.-exp(-db))/db:1.),0.,1.);}
float dy=clamp(vA.y/uAire.x,-12.,12.);tau*=clamp(exp(-max(vEyePosition.y-uAire.y,0.)/uAire.x)*(abs(dy)>.001?(1.-exp(-dy))/dy:1.),0.,1.5);vec3 T=exp(-tau*vec3(.74,1.,1.38));float mu=dot(r,uSolD);finalColor.rgb=finalColor.rgb*T+(rNiebla.rgb*tono(mu)+uSolL*mie(mu)*uAire.z)*(1.-T);}else{float f=rNiebla.a>1.5?1.-exp(-rDen.x*rDen.x*L*L):smoothstep(rDen.y,rDen.z,L);finalColor.rgb=mix(finalColor.rgb,rNiebla.rgb,f);}}`
    };
  }
}
