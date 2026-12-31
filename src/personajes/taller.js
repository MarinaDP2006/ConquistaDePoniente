// Taller de costura: corta y cose las vestimentas canónicas sobre el cuerpo de cada persona.
// Cada pieza nace de la malla auxiliar CC0 de MakeHuman, así que sigue la talla, el gesto y el movimiento de quien la lleva.
import * as THREE from 'three';
import { materia, brocado, emblema, hebras, semilla } from '../cliente/nucleo/texturas.js';

const TORSO = 0, BRAZO = 1, PIERNA = 2, MANO = 3, PIE = 4, CABEZA = 5;
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const paso = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** La capa cae siempre por detrás de brazos, piernas y faldón: cada miembro es una cápsula y el paño que la cubre se retira a su espalda. */
const CHOCA = `if(caida>.015){ float zi=transformed.z; for(int i=0;i<22;i+=2){ vec4 a=uMi[i],b=uMi[i+1]; vec2 ab=b.xy-a.xy; float t=clamp(dot(transformed.xy-a.xy,ab)/max(dot(ab,ab),1e-4),0.,1.),r=mix(a.w,b.w,t),d=distance(transformed.xy,a.xy+ab*t); float z=mix(a.z,b.z,t)-r,w=1.-smoothstep(r,r+.11,d); transformed.z=mix(transformed.z,min(transformed.z,z),w); vec4 e=a.z<b.z?a:b; w=1.-smoothstep(e.w,e.w+.11,distance(transformed.xy,e.xy)); transformed.z=mix(transformed.z,min(transformed.z,e.z-e.w),w); } { vec4 a=uMi[22],b=uMi[23]; if(b.w>.001){ vec2 ab=b.xy-a.xy; float t=clamp(dot(transformed.xy-a.xy,ab)/max(dot(ab,ab),1e-4),0.,1.),w=1.-smoothstep(b.w,b.w+.1,distance(transformed.xy,a.xy+ab*t)); transformed.z=mix(transformed.z,max(transformed.z,mix(a.z,b.z,t)+b.w),w); } } /* lo que se lleva a la espalda sujeta el paño */ transformed.z=mix(zi,transformed.z,smoothstep(.015,.07,caida)); }\n`;
/** Montando: la capa se recoge en pliegues entre la espalda y el respaldo, y la falda pasa por detrás del pomo. Nada baja del asiento ni lo atraviesa. */
const SILLA_CAPA = `if(uSi.x>.01&&caida>.015){ float yk=uSi.x+.3,q=max(0.,yk-transformed.y),u=1.-exp(-q/.25); if(q>0.)transformed.y=yk-.25*u; transformed.x*=mix(1.,.24/max(.24,abs(transformed.x)),smoothstep(0.,.5,u)); transformed.z=mix(max(transformed.z,-mix(.235,.36,smoothstep(.36,.5,transformed.y-uSi.x))),-.185-.03*sin(position.x*34.)-.012*sin(position.y*23.+position.x*9.),smoothstep(0.,.75,u)); }`;
const SILLA_FALDA = `if(uSi.x>.01){ float ax=abs(transformed.x),w=1.-smoothstep(.13,.27,ax); if(transformed.z>.17)transformed.z=mix(transformed.z,.17+.09*(1.-exp(-(transformed.z-.17)/.09)),w); transformed.z=max(transformed.z,-.2-.01*sin(position.x*30.)); float ys=uSi.x-mix(.085,.17+uSi.y,smoothstep(.12,.36,ax))-.26*ax*ax; if(transformed.y<ys)transformed.y=ys+.012*sin(position.x*31.+position.z*23.); }`;
let sorbos = null, ultimo = 0; /** Coser a sorbos: mientras `f()` se cumpla, cada pieza deja pasar un fotograma. Con `null`, de un tirón. */
export const suave = f => { sorbos = f; ultimo = performance.now(); };
const sorbo = async () => { if (sorbos?.() && performance.now() - ultimo > 8) { await new Promise(r => setTimeout(r, 10)); ultimo = performance.now(); } };
export const viento = { value: 0 }; // reloj compartido por capas y telas

/** Datos que no dependen de la persona: pesos y zona anatómica de cada vértice. */
let patron = null;
function prepararPatron(pkg, ropa) {
  if (patron) return patron;
  const N = pkg.manifest.vertexCount, B = pkg.base, b = pkg.body, mh = b.attributes._MH.array;
  const J = b.attributes.JOINTS_0.array, W = b.attributes.WEIGHTS_0, div = W.array instanceof Uint8Array ? 255 : W.array instanceof Uint16Array ? 65535 : 1;
  const pi = new Uint8Array(N * 4), pw = new Float32Array(N * 4), hecho = new Uint8Array(N);
  for (let i = 0; i < mh.length; i++) { const v = mh[i]; if (hecho[v]) continue; hecho[v] = 1; for (let k = 0; k < 4; k++) { pi[v * 4 + k] = J[i * 4 + k]; pw[v * 4 + k] = W.array[i * 4 + k] / div; } }
  const cuerpo = []; for (let v = 0; v < N; v++) if (hecho[v]) cuerpo.push(v);
  // Los ayudantes heredan el peso del vértice de piel más cercano (rejilla espacial).
  const C = .04, celda = new Map(), key = (x, y, z) => `${Math.floor(x / C)},${Math.floor(y / C)},${Math.floor(z / C)}`;
  for (const v of cuerpo) { const k = key(B[v * 3], B[v * 3 + 1], B[v * 3 + 2]); (celda.get(k) ?? celda.set(k, []).get(k)).push(v); }
  const usados = new Set(ropa.tights);
  for (const v of usados) {
    const x = B[v * 3], y = B[v * 3 + 1], z = B[v * 3 + 2]; let m = -1, d = 1e9;
    for (let r = 1; r < 5 && m < 0; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
      const l = celda.get(`${Math.floor(x / C) + i},${Math.floor(y / C) + j},${Math.floor(z / C) + k}`); if (l) for (const u of l) { const e = (B[u * 3] - x) ** 2 + (B[u * 3 + 1] - y) ** 2 + (B[u * 3 + 2] - z) ** 2; if (e < d) { d = e; m = u; } }
    }
    if (m < 0) m = cuerpo[0];
    for (let k = 0; k < 4; k++) { pi[v * 4 + k] = pi[m * 4 + k]; pw[v * 4 + k] = pw[m * 4 + k]; } hecho[v] = 2;
  }
  const nombres = pkg.manifest.bones.map(q => q.name.replace('mixamorig:', '')), art = n => { const q = pkg.manifest.bones[nombres.indexOf(n)].head, r = new THREE.Vector3(); for (const i of q) r.add(new THREE.Vector3(B[i * 3], B[i * 3 + 1], B[i * 3 + 2])); return r.divideScalar(q.length); };
  const zona = new Uint8Array(N).fill(255), t = new Float32Array(N), ang = new Float32Array(N), largo = new Float32Array(N);
  const cad = art('Hips'), cue = art('Neck'), p = new THREE.Vector3(), q = new THREE.Vector3();
  const tramos = {}; for (const L of ['Left', 'Right']) tramos[L] = { b: [art(L + 'Arm'), art(L + 'ForeArm'), art(L + 'Hand')], l: [art(L + 'UpLeg'), art(L + 'Leg'), art(L + 'Foot')] };
  for (let v = 0; v < N; v++) if (hecho[v]) {
    let m = 0; for (let k = 1; k < 4; k++) if (pw[v * 4 + k] > pw[v * 4 + m]) m = k;
    const h = nombres[pi[v * 4 + m]], L = h.startsWith('Left') ? 'Left' : 'Right'; p.fromArray(B, v * 3);
    const mide = (ps) => { const s1 = q.subVectors(ps[1], ps[0]).length(), a = q.subVectors(ps[1], ps[0]).normalize().dot(p.clone().sub(ps[0])) / s1; if (a < 1) return [Math.min(a, .999), ps[0], ps[1]]; const s2 = ps[2].distanceTo(ps[1]), b2 = q.subVectors(ps[2], ps[1]).normalize().dot(p.clone().sub(ps[1])) / s2; return [1 + Math.max(0, b2), ps[1], ps[2]]; };
    if (/Hand/.test(h)) zona[v] = MANO; else if (/Foot|Toe/.test(h)) zona[v] = PIE; else if (/Head/.test(h)) zona[v] = CABEZA;
    else if (/Arm$/.test(h)) zona[v] = BRAZO; else if (/Leg$/.test(h)) zona[v] = PIERNA; else zona[v] = TORSO;
    const z = zona[v];
    if (z === BRAZO || z === MANO || z === PIERNA || z === PIE) {
      const [tt, a, c] = mide(z === BRAZO || z === MANO ? tramos[L].b : tramos[L].l); t[v] = tt;
      const eje = c.clone().sub(a).normalize(), r = p.clone().sub(a).addScaledVector(eje, -p.clone().sub(a).dot(eje)), f = new THREE.Vector3(0, 0, 1), s = new THREE.Vector3().crossVectors(eje, f); ang[v] = Math.atan2(r.dot(s), r.dot(f));
      largo[v] = tt;
    } else { t[v] = (p.y - cad.y) / (cue.y - cad.y); ang[v] = Math.atan2(p.x, p.z - .01); largo[v] = t[v]; }
  }
  return patron = { N, pi, pw, zona, t, ang, hecho, nombres, mh, tights: Int32Array.from(ropa.tights) };
}

const rango = (x, r) => r && x >= r[0] && x <= r[1];
/** ¿Cubre la pieza este vértice? `corte` describe qué partes del cuerpo tapa. */
function cubre(c, zona, t, ang, m = 0) {
  if (zona === TORSO) {
    if (!c.torso) return false; let [a, b] = c.torso; a += m; b -= m;
    if (t < a || t > b) return false;
    const f = Math.abs(ang);
    if (c.uve && f < c.uve[0] * lim((t - c.uve[1] + m) / (1.05 - c.uve[1]))) return false; // escote en uve: [apertura, fondo]
    if (c.barco && t > c.barco[0] - m + .22 * Math.pow(Math.abs(Math.cos(ang)) < .5 ? 0 : 0, 2) && Math.cos(ang) > -.2) return false;
    if (c.abierto && f < c.abierto + m) return false;
    if (c.medio === 'delante' && f > 1.45) return false;
    return true;
  }
  if (zona === BRAZO || zona === MANO) return !!c.brazo && t >= c.brazo[0] + (c.brazo[0] <= 0 ? -9 : m) && t <= c.brazo[1] - m && (zona !== MANO || c.brazo[1] > 2.3);
  if (zona === PIERNA) return !!c.pierna && t >= c.pierna[0] + (c.pierna[0] <= 0 ? -9 : m) && t <= c.pierna[1] - m;
  if (zona === PIE) return !!c.pie;
  if (zona === CABEZA) return !!c.cuello && t < Math.min(c.cuello, 1.045);
  return false;
}

/** Arrugas de la tela y uso del metal: relieve sobre la postura de reposo, así viaja con la prenda. */
function arrugas(mat, k) {
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRep=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRep; float rq(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float rn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(rq(i),rq(i+vec3(1,0,0)),f.x),mix(rq(i+vec3(0,1,0)),rq(i+vec3(1,1,0)),f.x),f.y),mix(mix(rq(i+vec3(0,0,1)),rq(i+vec3(1,0,1)),f.x),mix(rq(i+vec3(0,1,1)),rq(i+1.),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 aq=vRep+.03*vec3(rn(vRep*9.),0.,rn(vRep*9.+7.)); float arr=${k ? '1.-abs(rn(vec3(aq.x*13.,aq.y*7.+aq.x*6.,aq.z*13.))*2.-1.); arr=arr*arr*.7+.3*rn(vec3(aq.x*26.,aq.y*15.-aq.x*9.,aq.z*26.));' : 'rn(aq*24.);'}
${k >= .9 ? `{ float ca=smoothstep(1.02,.3,vRep.y),pl=.5+.5*sin(atan(vRep.x,vRep.z)*23.+rn(aq*5.)*5.); arr=mix(arr,pl*pl*(3.-2.*pl),ca*.5); }` : ''}
float uso=rn(aq*6.5)*.6+rn(aq*31.)*.4,ara=${k ? '0.' : 'smoothstep(.86,.97,rn(vec3(vRep.x*170.+vRep.y*60.,vRep.y*24.,vRep.z*170.)))*uso'}; diffuseColor.rgb*=${k ? `mix(1.-.34*${k.toFixed(2)},1.07,arr)*mix(.84,1.06,uso)` : '(mix(.84,1.05,smoothstep(.25,.7,uso))+ara*.4)'};
{ float ba=smoothstep(.34,.0,vRep.y+.16*rn(aq*9.)),mo=smoothstep(.3,.75,rn(aq*19.)*.65+ba*.5); diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,vec3(.115,.088,.06),.45)*(.7+.5*uso),ba*mo*${k ? '.5' : '.25'}); } /* el camino se queda en los bajos */`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*${k ? 'mix(1.08,.92,arr)' : 'mix(1.25,.8,smoothstep(.3,.75,uso))-ara*.25'},.05,1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),ra=cross(py,normal),rb=cross(normal,px); float rd=dot(px,ra); vec3 gr=sign(rd)*(dFdx(arr)*ra+dFdy(arr)*rb); normal=normalize(abs(rd)*normal-gr*${(k ? .0085 * k : .0016).toFixed(5)}+normal*1e-12); }`);
  };
  mat.customProgramCacheKey = () => 'arrugas2' + k;
}

export class Taller {
  constructor(pkg, ropa, avatar, casa) {
    this.d = prepararPatron(pkg, ropa); this.pkg = pkg; this.av = avatar; this.P = avatar.positions; this.casa = casa;
    this.grupo = new THREE.Group(); this.grupo.name = 'vestimenta'; this.cortes = [];
    const n = this.d.nombres; this.h = {}; avatar.skeleton.bones.forEach((b, i) => { this.h[n[i]] = { i, b, pos: new THREE.Vector3().setFromMatrixPosition(b.matrixWorld), m: b.matrixWorld.clone() }; });
    const inv = avatar.group.matrixWorld.clone().invert(); for (const k in this.h) { this.h[k].m.premultiply(inv); this.h[k].pos.applyMatrix4(inv); }
    this.yCad = this.h.Hips.pos.y; this.yCue = this.h.Neck.pos.y; this.rnd = semilla(n.length * 7 + casa.length);
  }
  y(h) { return this.yCad + (this.yCue - this.yCad) * h; }

  async material(e) {
    await sorbo();
    const { tela = 'lana', color = '#777', escala = .25, rug, metal, hilo, fondo, motivos = 3, alfa, doble = true, fuerza = 1, brillo } = e;
    const t = hilo ? await brocado(e.casa ?? this.casa, fondo ?? color, hilo, { n: motivos, alfa }) : materia(tela);
    const metalico = ['acero', 'martillado', 'malla'].includes(tela) && !hilo;
    const m = new THREE.MeshPhysicalMaterial({ ...t, color: hilo ? '#ffffff' : color, roughness: rug ?? 1, metalness: metal ?? (metalico || hilo || tela === 'escamas' || tela === 'escamasGrandes' ? 1 : 0), side: doble ? THREE.DoubleSide : THREE.FrontSide });
    m.normalScale.setScalar(fuerza);
    if (['terciopelo', 'lana'].includes(tela) && !hilo) { m.sheen = .35; m.sheenRoughness = .6; m.sheenColor.set(color).lerp(new THREE.Color('#fff'), .25); }
    if (['terciopelo', 'lana', 'lino', 'gambeson'].includes(tela) && !hilo) m.specularIntensity = .3; /* la tela no tiene barniz: de refilón no se aclara */
    if (brillo) { m.clearcoat = brillo; m.clearcoatRoughness = .35; }
    m.userData.escala = escala; m.userData.tela = hilo ? 'seda' : tela; if (!this.tosca) arrugas(m, metalico || tela.startsWith('escamas') ? 0 : { cuero: .6, gambeson: .45, seda: 1.15, lino: 1.1 }[tela] ?? 1); return m;
  }

  /** Extrae la malla de la zona cortada, ya subdividida, alisada y separada de la piel. */
  corta(c) {
    const { d, P } = this, Q = c.piel ? this.pielQ() : d.tights, vis = new Map(), pos = [], pi = [], pw = [], zo = [], t = [], an = [], q = [];
    const dentro = v => cubre(c, d.zona[v], d.t[v], d.ang[v]);
    const mete = v => { let i = vis.get(v); if (i === undefined) { i = pos.length / 3; vis.set(v, i); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); for (let k = 0; k < 4; k++) { pi.push(d.pi[v * 4 + k]); pw.push(d.pw[v * 4 + k]); } zo.push(d.zona[v]); t.push(d.t[v]); an.push(d.ang[v]); } return i; };
    for (let i = 0; i < Q.length; i += 4) { let n = 0; for (let k = 0; k < 4; k++) n += dentro(Q[i + k]); if (n >= (c.borde ?? 3)) q.push(mete(Q[i]), mete(Q[i + 1]), mete(Q[i + 2]), mete(Q[i + 3])); }
    let M = { pos, pi, pw, zo, t, an, q };
    for (let s = 0; s < (this.tosca ? 0 : c.sub ?? 1); s++) M = this.subdivide(M);
    this.alisa(M, c.alisa ?? 3);
    const n = this.normales(M), g = c.grosor ?? .006, G = typeof g === 'function' ? g : () => g;
    for (let i = 0; i < M.t.length; i++) { const e = G(M.t[i], M.an[i], M.zo[i]); for (let k = 0; k < 3; k++) M.pos[i * 3 + k] += n[i * 3 + k] * e; }
    M.n = this.normales(M); return M;
  }
  /** La piel del cuerpo como caras de cuatro: el patrón de tela acaba en la muñeca, así que los guantes se cosen sobre la mano, dedo a dedo. */
  pielQ() { if (this.d.pielQ) return this.d.pielQ; const ix = this.av.fullIndex, mh = this.d.mh, q = []; for (let i = 0; i < ix.length; i += 3) { const a = mh[ix[i]], b = mh[ix[i + 1]], c = mh[ix[i + 2]]; if ([a, b, c].some(v => this.d.zona[v] === MANO || (this.d.zona[v] === BRAZO && this.d.t[v] > 1.5))) q.push(a, b, c, c); } return this.d.pielQ = q; }
  subdivide(M) {
    const pos = M.pos.slice(), pi = M.pi.slice(), pw = M.pw.slice(), zo = M.zo.slice(), t = M.t.slice(), an = M.an.slice(), q = [], mid = new Map();
    const nuevo = (vs) => {
      const i = pos.length / 3, k = vs.length; let x = 0, y = 0, z = 0, T = 0, sx = 0, sy = 0; const w = new Map();
      for (const v of vs) { x += pos[v * 3]; y += pos[v * 3 + 1]; z += pos[v * 3 + 2]; T += t[v]; sx += Math.cos(an[v]); sy += Math.sin(an[v]); for (let j = 0; j < 4; j++) if (pw[v * 4 + j]) w.set(pi[v * 4 + j], (w.get(pi[v * 4 + j]) ?? 0) + pw[v * 4 + j] / k); }
      const l = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, b) => a + b[1], 0) || 1; while (l.length < 4) l.push([0, 0]);
      pos.push(x / k, y / k, z / k); for (const [a, b] of l) { pi.push(a); pw.push(b / s); } zo.push(zo[vs[0]]); t.push(T / k); an.push(Math.atan2(sy, sx)); return i;
    };
    const m = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let i = mid.get(k); if (i === undefined) mid.set(k, i = nuevo([a, b])); return i; };
    for (let i = 0; i < M.q.length; i += 4) { const [a, b, c, e] = M.q.slice(i, i + 4), f = nuevo([a, b, c, e]), ab = m(a, b), bc = m(b, c), ce = m(c, e), ea = m(e, a); q.push(a, ab, f, ea, ab, b, bc, f, f, bc, c, ce, ea, f, ce, e); }
    return { pos, pi, pw, zo, t, an, q };
  }
  bordes(M) { const e = new Map(); for (let i = 0; i < M.q.length; i += 4) for (let k = 0; k < 4; k++) { const a = M.q[i + k], b = M.q[i + (k + 1) % 4]; if (a === b) continue; const r = b * 1e6 + a; if (e.has(r)) e.delete(r); else e.set(a * 1e6 + b, [a, b]); } return [...e.values()]; }
  alisa(M, veces) {
    const n = M.pos.length / 3, v = Array.from({ length: n }, () => new Set()), bor = this.bordes(M), esB = new Uint8Array(n);
    for (let i = 0; i < M.q.length; i += 4) for (let k = 0; k < 4; k++) { const a = M.q[i + k], b = M.q[i + (k + 1) % 4]; if (a !== b) { v[a].add(b); v[b].add(a); } }
    const vb = new Map(); for (const [a, b] of bor) { esB[a] = esB[b] = 1; (vb.get(a) ?? vb.set(a, []).get(a)).push(b); (vb.get(b) ?? vb.set(b, []).get(b)).push(a); }
    for (let s = 0; s < veces; s++) { const o = M.pos.slice(); for (let i = 0; i < n; i++) { const l = esB[i] ? vb.get(i) : v[i]; let c = 0, x = 0, y = 0, z = 0; for (const j of l) { x += o[j * 3]; y += o[j * 3 + 1]; z += o[j * 3 + 2]; c++; } if (!c) continue; M.pos[i * 3] = o[i * 3] * .45 + x / c * .55; M.pos[i * 3 + 1] = o[i * 3 + 1] * .45 + y / c * .55; M.pos[i * 3 + 2] = o[i * 3 + 2] * .45 + z / c * .55; } }
  }
  normales(M) {
    const n = new Float32Array(M.pos.length), p = M.pos;
    for (let i = 0; i < M.q.length; i += 4) { const [a, b, c, e] = [M.q[i], M.q[i + 1], M.q[i + 2], M.q[i + 3]]; const ux = p[c * 3] - p[a * 3], uy = p[c * 3 + 1] - p[a * 3 + 1], uz = p[c * 3 + 2] - p[a * 3 + 2], vx = p[e * 3] - p[b * 3], vy = p[e * 3 + 1] - p[b * 3 + 1], vz = p[e * 3 + 2] - p[b * 3 + 2]; const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const v of [a, b, c, e]) { n[v * 3] += x; n[v * 3 + 1] += y; n[v * 3 + 2] += z; } }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n;
  }
  malla(pos, nor, uv, pi, pw, idx, mat, extra = {}) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(pi, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(pw, 4)); g.setIndex(idx);
    if (extra.caida) g.setAttribute('caida', new THREE.Float32BufferAttribute(extra.caida, 1));
    const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.castShadow = extra.sombra ?? true; m.receiveShadow = true; m.bind(this.av.skeleton, this.av.body.bindMatrix); this.grupo.add(m); return m;
  }

  /** Prenda ceñida o placa de armadura. */
  async prenda(c) {
    const M = this.corta(c), mat = await this.material(c), e = mat.userData.escala, mapa = new Map(), pos = [], nor = [], uv = [], pi = [], pw = [], idx = [];
    const circ = [.95, .34, .55, .3, .4, .5];
    for (let i = 0; i < M.q.length; i += 4) {
      const v = M.q.slice(i, i + 4), tron = v.some(k => M.zo[k] === TORSO) && v.some(k => M.zo[k] === BRAZO || M.zo[k] === PIERNA), z = tron ? TORSO : M.zo[v[0]], Y0 = this.h.Hips.pos.y, Y1 = this.h.Neck.pos.y,
        ajeno = k => tron && M.zo[k] !== TORSO, a = v.map(k => ajeno(k) ? Math.atan2(M.pos[k * 3], M.pos[k * 3 + 2] - .01) : M.an[k]), // en la sisa y la ingle manda la medida del tronco
         max = Math.max(...a), id = [], tras = (z === TORSO || z === CABEZA) && a.reduce((n, x) => n + Math.abs(x), 0) > 6.6 ? 1 : 0; // delantero y espalda se cosen en la línea del hombro
      for (let k = 0; k < 4; k++) {
        const w = max - a[k] > Math.PI ? 1 : 0, ll = v[k] * 32 + tras * 16 + z * 2 + w; let j = mapa.get(ll);
        if (j === undefined) { j = pos.length / 3; mapa.set(ll, j); const o = v[k] * 3; pos.push(M.pos[o], M.pos[o + 1], M.pos[o + 2]); nor.push(M.n[o], M.n[o + 1], M.n[o + 2]); const tz = z === TORSO || z === CABEZA, km = tz ? paso(.62, .95, ajeno(v[k]) ? (M.pos[o + 1] - Y0) / (Y1 - Y0) : M.t[v[k]]) : 0, lv = tz ? M.pos[o + 1] - (Math.abs(M.pos[o + 2] - this.h.Neck.pos.z) - .13) * km : M.t[v[k]] * (z === PIERNA || z === PIE ? -.43 : -.28); const ua = (a[k] / (2 * Math.PI) + w) * circ[z]; uv.push((km ? ua * (1 - km) + (!tras ? M.pos[o] : (a[k] > 0 || w ? .475 : -.475) - M.pos[o]) * km : ua) / e, lv / e); for (let s = 0; s < 4; s++) { pi.push(M.pi[v[k] * 4 + s]); pw.push(M.pw[v[k] * 4 + s]); } }
        id.push(j);
      }
      idx.push(id[0], id[1], id[2], id[0], id[2], id[3]);
    }
    const m = this.malla(pos, nor, uv, pi, pw, idx, mat);
    if (!c.transparente) this.cortes.push(c);
    if (c.ribete) await this.ribete(M, c.ribete);
    if (c.remaches) await this.remaches(M, c.remaches);
    return m;
  }
  /** Cordón o reborde metálico que remata los filos de una pieza. */
  async ribete(M, { r = .004, ...e }) {
    const mat = await this.material({ escala: .06, ...e }), T = new Map(), n = 6;
    const B = this.bordes(M); for (const [a, b] of B) { const d = [0, 1, 2].map(k => M.pos[b * 3 + k] - M.pos[a * 3 + k]); for (const v of [a, b]) { const t = T.get(v) ?? T.set(v, [0, 0, 0]).get(v); for (let k = 0; k < 3; k++) t[k] += d[k]; } }
    const pos = [], nor = [], uv = [], pi = [], pw = [], idx = [], base = new Map(), t = new THREE.Vector3(), N = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3();
    for (const [v, tv] of T) { base.set(v, pos.length / 3); t.fromArray(tv).normalize(); N.fromArray(M.n, v * 3); b.crossVectors(t, N).normalize(); N.crossVectors(b, t); for (let k = 0; k <= n; k++) { const a = k / n * 2 * Math.PI; o.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a)); pos.push(M.pos[v * 3] + o.x * r, M.pos[v * 3 + 1] + o.y * r, M.pos[v * 3 + 2] + o.z * r); nor.push(o.x, o.y, o.z); uv.push(k / n, M.pos[v * 3] * 9 + M.pos[v * 3 + 1] * 9); for (let s = 0; s < 4; s++) { pi.push(M.pi[v * 4 + s]); pw.push(M.pw[v * 4 + s]); } } }
    for (const [a, c] of B) { const A = base.get(a), C = base.get(c); for (let k = 0; k < n; k++) idx.push(A + k, C + k, C + k + 1, A + k, C + k + 1, A + k + 1); }
    return this.malla(pos, nor, uv, pi, pw, idx, Object.assign(mat, { side: THREE.DoubleSide }));
  }
  /** Tachuelas y remaches repartidos por la pieza. */
  async remaches(M, { cada = 9, r = .0045, ...e }) {
    const mat = await this.material({ tela: 'acero', escala: .1, ...e }), g = new THREE.SphereGeometry(r, 7, 5), G = g.attributes.position.array, I = g.index.array, pos = [], nor = [], uv = [], pi = [], pw = [], idx = [];
    for (let v = 0; v < M.t.length; v += cada) { const o = pos.length / 3; for (let i = 0; i < G.length; i += 3) { pos.push(M.pos[v * 3] + G[i], M.pos[v * 3 + 1] + G[i + 1], M.pos[v * 3 + 2] + G[i + 2]); nor.push(G[i] / r, G[i + 1] / r, G[i + 2] / r); uv.push(0, 0); for (let s = 0; s < 4; s++) { pi.push(M.pi[v * 4 + s]); pw.push(M.pw[v * 4 + s]); } } for (const k of I) idx.push(o + k); }
    return this.malla(pos, nor, uv, pi, pw, idx, mat);
  }

  /** Radio de apoyo del cuerpo (envolvente convexa) a una altura y en una dirección. */
  apoyo(y, a, { brazos = 0, banda = .03, falda = true } = {}) {
    const k = `${brazos}|${falda}`; this._ap ??= {}; let L = this._ap[k];
    if (!L) { L = this._ap[k] = new Map(); const { d, P } = this; for (const v of new Set(d.tights)) { const z = d.zona[v]; if (z === TORSO || (falda && (z === PIERNA)) || (z === BRAZO && d.t[v] < brazos)) { const f = Math.floor(P[v * 3 + 1] / .02); (L.get(f) ?? L.set(f, []).get(f)).push(P[v * 3], P[v * 3 + 2]); } } }
    const s = Math.sin(a), c = Math.cos(a), f0 = Math.floor((y - banda) / .02), f1 = Math.floor((y + banda) / .02); let m = 0; const z0 = this.h.Hips.pos.z;
    for (let f = f0; f <= f1; f++) { const l = L.get(f); if (l) for (let i = 0; i < l.length; i += 2) m = Math.max(m, l[i] * s + (l[i + 1] - z0) * c); } return m;
  }
  /** Altura del hombro (piel) bajo un punto en planta: donde se posa una capa. */
  cima(x, z) {
    const { d, P } = this, L = this._ci ??= [...new Set(d.tights)].filter(v => (d.zona[v] === TORSO && d.t[v] > .6) || (d.zona[v] === BRAZO && d.t[v] < .12)); let m = -9, c = 9, y = 0;
    for (const v of L) { const D = Math.hypot(P[v * 3] - x, P[v * 3 + 2] - z); if (D < .028) m = Math.max(m, P[v * 3 + 1]); if (D < c) { c = D; y = P[v * 3 + 1]; } } return Math.max(m, y);
  }
  /** Paño colgante: faldas, faldones, capas, cinturones. Ángulo 0 = delante. */
  async pano({ de, a, ang = [-Math.PI, Math.PI], margen = .012, vuelo = 0, pliegues, nP = 9, filas = 26, segs = 72, brazos = 0, tipo = 'falda', cola = 0, sube = 0, pico = .95, ribete, piernas = .8, ...e }) {
    if (tipo === 'falda') { /* todo faldón recogido en el cinto cae en pliegues: hondos en el paño, apenas en el cuero; lo de metal no pliega */ const t = e.tela ?? 'lana'; pliegues = Math.max(pliegues ?? 0, /escamas|martillado|malla|acero/.test(t) ? 0 : t === 'cuero' ? .008 : t === 'gambeson' ? .01 : .019); if ((this.faldones ??= []).length) pliegues = Math.min(pliegues, .006); /* debajo de otro, liso */ } pliegues ??= 0;
    if (tipo === 'capa') { this.capa = true; margen += .016; /* sobre la gola y el espaldar, no a ras */ } if (this.tosca) { filas = Math.ceil(filas * .5); segs = Math.ceil(segs * .55); }
    const y0 = de > 3 ? de - 10 : this.y(de), y1 = a > 3 ? a - 10 : this.y(a), mat = await this.material(e), esc = mat.userData.escala, cerrado = ang[1] - ang[0] > 6.2;
    const pos = [], uv = [], pi = [], pw = [], idx = [], caida = [], R = new Float32Array(segs + 1), z0 = this.h.Hips.pos.z, H = this.h, L0 = Math.abs(y0 - y1); let largo = 0, yA = null;
    if (tipo === 'capa') { // canesú: sale del cuello, se posa en los hombros y desde su borde cae el paño
      const G = this.tosca ? 4 : 8, A = i => ang[0] + (ang[1] - ang[0]) * i / segs, yn = y0 + .045, bo = [], lomo = this.y(.93); yA = new Float32Array(segs + 1);
      for (let i = 0; i <= segs; i++) { const an = A(i), rE = Math.max(this.apoyo(y0, an, { brazos, falda: false }), this.apoyo(lomo, an, { brazos, falda: false }) - .012); bo.push(rE); yA[i] = Math.min(y0 + .02, this.cima(Math.sin(an) * (rE - .014), z0 + Math.cos(an) * (rE - .014)) + margen * .3) - .034; }
      for (let k = 0; k < 14; k++) { const y = yA.slice(), q = bo.slice(); for (let i = 1; i < segs; i++) { yA[i] = (y[i - 1] + y[i] * 2 + y[i + 1]) / 4; bo[i] = (q[i - 1] + q[i] * 2 + q[i + 1]) / 4; } }
      const N = H.Neck.pos, m = segs + 1, X = [], Y = [], piso = [];
      for (let g = 0; g < G; g++) for (let i = 0; i <= segs; i++) { const an = A(i), k = Math.sin(g / G * Math.PI / 2), mid = (ang[0] + ang[1]) / 2, av = mid + (an - mid) * (1 + (ang[0] < 1.7 ? pico * .62 : 0) * Math.cos(k * Math.PI / 2) / (mid - ang[0])) /* por delante del hombro, hasta la clavícula, donde se prende */, sx = Math.sin(av), cz = Math.cos(av), ex = sx * (bo[i] + margen), ez = z0 + cz * (bo[i] + margen), fr = ang[0] < 1.7 ? 1 - paso(.05, .32, Math.min(i, segs - i) / segs) : 0, rn = .083 + .05 * fr, nx = N.x + sx * rn, nz = N.z + cz * rn, x = nx + (ex - nx) * k, z = nz + (ez - nz) * k, comba = Math.sqrt(1 - k * k), yc = yn - fr * Math.max(0, yn - this.cima(nx, nz) - margen * .8) /* alto en la nuca; por delante se abre y baja a posarse en la clavícula */, y = Math.max(yA[i] + (yc - yA[i]) * ((1 - k) * .42 + comba * .58), this.cima(x, z) + margen * (1 - .2 * k * k) + .009 * k); X.push(x, z); Y.push(y); piso.push(y - .006); uv.push((an + Math.PI) / (2 * Math.PI) * 1.4 / esc, (1 - k) * .16 / esc); caida.push(0); const S = Math.abs(sx) * k * .45; pi.push(H.Spine2.i, sx > 0 ? H.LeftShoulder.i : H.RightShoulder.i, H.Hips.i, 0); pw.push(1 - S, S, 0, 0); }
      for (let v = 0; v < 12; v++) { const y = Y.slice(), e = (g, i) => g < 0 ? y[i] : g >= G ? yA[i] : y[g * m + i]; for (let g = 1; g < G; g++) for (let i = 0; i < m; i++) Y[g * m + i] = Math.max(piso[g * m + i], (e(g - 1, i) + e(g + 1, i) + e(g, Math.max(0, i - 1)) + e(g, Math.min(segs, i + 1)) + 2 * e(g, i)) / 6); } // la tela tensa no copia cada bulto
      for (let v = 0; v < Y.length; v++) pos.push(X[v * 2], Y[v], X[v * 2 + 1]);
      if (ang[0] < 1.7 && pico) { const g = Math.round(G * .5), P3 = (g, i) => new THREE.Vector3().fromArray(pos, (g * m + i) * 3); this.prendedor = {}; for (const [i, j] of [[1, 5], [segs - 1, segs - 5]]) { const a = P3(g, i), n = P3(g + 1, i).sub(a).cross(P3(g, j).sub(a)).normalize(); if (n.y < 0) n.negate(); n.z += .55; n.normalize(); this.prendedor[Math.sign(a.x)] = { p: a.addScaledVector(n, .014), n }; } }
      R.set(bo.map(v => v + margen)); this.canesu = G;
    } const G = yA ? this.canesu : 0;
    for (let f = 0; f <= filas; f++) {
      const s = f / filas, ss = tipo === 'capa' ? Math.pow(s, 1.45) : s, y = y0 + (y1 - y0) * ss, dy = f ? L0 * (ss - (tipo === 'capa' ? Math.pow((f - 1) / filas, 1.45) : (f - 1) / filas)) : 0; largo += dy;
      const ap = new Float32Array(segs + 1), yi = i => yA ? yA[i] + (y1 - yA[i]) * ss : y; for (let i = 0; i <= segs; i++) ap[i] = this.apoyo(yi(i), ang[0] + (ang[1] - ang[0]) * i / segs, { brazos, banda: tipo === 'cinto' ? .012 : .03, falda: tipo !== 'capa' }) + margen + (tipo === 'capa' ? .095 * paso(.12, .36, ss) : 0);
      for (let i = 0; i <= segs; i++) {
        const an = ang[0] + (ang[1] - ang[0]) * i / segs; let r = ap[i];
        if (tipo !== 'cinto') { r = f || yA ? Math.max(r, R[i] + dy * vuelo * (tipo === 'capa' ? paso(.1, .5, s) : 1)) : r; }
        R[i] = r;
        const pl = pliegues * paso(.05, .7, s) * (.65 * Math.sin(an * nP * 2) + .35 * Math.sin(an * nP * 3.7 + 1.3)), atras = cola * paso(.55, 1, s) * paso(.3, 1, -Math.cos(an));
        const rr = r + pl + atras; pos.push(Math.sin(an) * rr, yi(i) + sube * Math.max(0, Math.cos(an)) * s, z0 + Math.cos(an) * rr); uv.push((an + Math.PI) / (2 * Math.PI) * 1.4 / esc, (largo + (de > 3 ? 0 : 0)) / esc * -1); caida.push(tipo === 'cinto' ? 0 : s);
        if (tipo === 'capa') { const lado = Math.sin(an), k = 1 - paso(0, .35, s); const S = Math.abs(lado) * k * .45, C = paso(.35, .8, s) * .5; pi.push(H.Spine2.i, lado > 0 ? H.LeftShoulder.i : H.RightShoulder.i, H.Hips.i, 0); pw.push(1 - S - C, S, C, 0); }
        else if (tipo === 'cinto') { const sp = y > this.y(.18) ? H.Spine.i : H.Hips.i; pi.push(sp, 0, 0, 0); pw.push(1, 0, 0, 0); }
        else { const k = paso(H.LeftUpLeg.pos.y + .06, H.LeftLeg.pos.y + .1, y) * 0 + piernas * (1 + .22 * paso(-.1, .7, Math.cos(an))) /* por delante el muslo empuja el paño; por detrás, cuelga */ * (1 - paso(H.LeftUpLeg.pos.y - .13, H.LeftUpLeg.pos.y + .05, y)), x = lim(.5 + .5 * Math.sin(an) * (Math.cos(an) > 0 ? 2 : 1.5 + .5 * Math.abs(Math.sin(an)))); const cint = y > this.y(.12) ? 1 : 0, yR = H.LeftLeg.pos.y, c = .8 * (1 - paso(yR - .16, yR + .07, y)); /* por debajo de la rodilla el bajo cuelga de la pantorrilla: al sentarse cae por delante en vez de abrirse */ if (y < yR + .09) { const m = .5 + (x - .5) * .8; pi.push(H.LeftUpLeg.i, H.RightUpLeg.i, H.LeftLeg.i, H.RightLeg.i); pw.push((1 - c) * m, (1 - c) * (1 - m), c * m, c * (1 - m)); continue; } pi.push(cint ? H.Spine.i : H.Hips.i, H.LeftUpLeg.i, H.RightUpLeg.i, 0); pw.push(1 - k, k * x, k * (1 - x), 0); }
      }
    }
    filas += G; const tapa = (f, i) => { /* lo que otro faldón ya cubre no se dibuja: así no puede asomar a través de él al andar */ if (tipo !== 'falda') return false; const y = y0 + (y1 - y0) * (f + 1) / filas, v = ((ang[0] + (ang[1] - ang[0]) * (i + .5) / segs) + Math.PI * 4) % (Math.PI * 2); return this.faldones.some(o => y > o.y + .15 && (o.cerrado || v > o.ang[0] + .3 && v < o.ang[1] - .3)); };
    for (let f = 0; f < filas; f++) for (let i = 0; i < segs; i++) { if (tapa(f, i)) continue; const p = f * (segs + 1) + i, q = p + segs + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } if (tipo === 'falda' && !e.alfa) this.faldones.push({ y: y1, ang, cerrado });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal;
    if (cerrado) for (let f = 0; f <= filas; f++) { const p = f * (segs + 1), q = p + segs; const v = new THREE.Vector3().fromBufferAttribute(n, p).add(new THREE.Vector3().fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, v.x, v.y, v.z); n.setXYZ(q, v.x, v.y, v.z); }
    if (tipo === 'falda') { let m = 0; for (let i = 0; i <= segs; i++) { const an = ang[0] + (ang[1] - ang[0]) * i / segs; if (-Math.cos(an) > .75) m = Math.max(m, R[i]); } if (m && (!this.vuelo || y1 < this.vuelo.y)) this.vuelo = { y: y1, r: m }; } /* lo que abulta por detrás: la capa tiene que salvarlo */
    if (tipo !== 'cinto') this.ondea(mat, tipo === 'capa' ? 1 : .35);
    if (tipo === 'falda' && cerrado && y1 < H.LeftLeg.pos.y - .1) (this.bajoFalda ??= []).push({ torso: [-9, .1], pierna: [-1, 1.12] }); /* al sentarse, el muslo no asoma por el pliegue */
    const m = this.malla(pos, n.array, uv, pi, pw, idx, mat, { caida }); if (tipo === 'capa') this.capaMalla = m;
    if (ribete) { const q = []; for (let f = 0; f < filas; f++) for (let i = 0; i < segs; i++) { const p = f * (segs + 1) + i, s = p + segs + 1; q.push(p, s, s + 1, p + 1); } const M = { pos, n: n.array, q, pi, pw }; if (cerrado) { for (let i = 0; i < q.length; i++) if (q[i] % (segs + 1) === segs) q[i] -= segs; } const c = await this.ribete(M, ribete); if (tipo !== 'cinto') { const cd = []; const T = new Set(this.bordes(M).flat()); for (const v of T) for (let k = 0; k <= 6; k++) cd.push(caida[v]); c.geometry.setAttribute('caida', new THREE.Float32BufferAttribute(cd, 1)); this.ondea(c.material, tipo === 'capa' ? 1 : .35); } }
    return m;
  }
  ondea(mat, k) {
    const av = this.av; av.avance ??= { value: 0 }; av.tiron ??= { value: new THREE.Vector3() }; av.suelo ??= { value: 1 }; av.silla ??= { value: new THREE.Vector2(0, .2) }; av.regazo ??= { value: new THREE.Vector3() }; const capa = k === 1; if (capa) av.miembros ??= { value: Array.from({ length: 24 }, () => new THREE.Vector4(0, 0, 9, 0)) }; const antes = mat.onBeforeCompile, clave = mat.customProgramCacheKey();
    mat.onBeforeCompile = s => { antes?.call(mat, s); s.fragmentShader = s.fragmentShader.replace('#include <clearcoat_normal_fragment_begin>', '{ /* el viento mueve la tela, no su normal: donde el pliegue se da la vuelta miraba hacia atrás y brillaba como un cristal */ vec3 cq=normalize(cross(dFdx(-vViewPosition),dFdy(-vViewPosition))),vq=normalize(vViewPosition); if(dot(cq,vq)<0.)cq=-cq; normal=normalize(mix(cq,normal,smoothstep(.15,.75,dot(cq,normal)))); }\n#include <clearcoat_normal_fragment_begin>'); s.uniforms.uT = viento; s.uniforms.uAv = av.avance; s.uniforms.uTi = av.tiron; s.uniforms.uSu = av.suelo; s.uniforms.uSi = av.silla; s.uniforms.uRe = av.regazo; if (capa) s.uniforms.uMi = av.miembros; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float caida; uniform float uT; uniform float uAv; uniform vec3 uTi; uniform float uSu; uniform vec2 uSi; uniform vec3 uRe;' + (capa ? '\nuniform vec4 uMi[24];' : '')).replace('#include <skinning_vertex>', `#include <skinning_vertex>\n if(uRe.z>.01){ /* sentada en una silla: la falda se posa en el regazo y cae por las rodillas, sin hacer globo */ float rw=uRe.z*smoothstep(.06,.22,caida)*smoothstep(-.06,.1,transformed.z),rt=uRe.x+.035,rz=uRe.y+.11; if(transformed.y>rt)transformed.y=mix(transformed.y,rt+(transformed.y-rt)*.22,rw); if(transformed.z>rz)transformed.z=mix(transformed.z,rz+(transformed.z-rz)*.3,rw); }\n float cq=caida*caida*${k.toFixed(2)}; transformed.z-=cq*(uAv*.62); transformed.y+=cq*uAv*.2; { /* inercia: el bajo llega tarde a los giros, se adelanta al frenar y sube al caer */ transformed.x+=cq*uTi.x; transformed.z+=cq*uTi.z; transformed.y+=cq*(uTi.y+.25*length(uTi.xz)); } transformed.x+=cq*(.022+.06*uAv)*(sin(uT*1.7+position.y*5.+position.x*3.)+.4*sin(uT*3.9+position.y*11.)); transformed.z+=cq*(.026+.085*uAv)*(sin(uT*2.3+position.y*6.+position.x*7.)+.45*sin(uT*4.6+position.y*12.-position.x*9.)); if(uSu>.5&&caida>.2&&transformed.y<.025){ float hu=.025-transformed.y; transformed.y=.012+.012*sin(position.x*31.+position.z*23.); transformed.z-=hu*.75*sign(.02-position.z); transformed.x+=hu*.3*sin(position.x*9.); }\n${capa ? CHOCA : ''} ${capa ? SILLA_CAPA : SILLA_FALDA}`); };
    mat.customProgramCacheKey = () => 'ondea3' + k + clave;
  }

  /** Piel, cuello de pelo o barba: mechones plantados sobre una zona. */
  async pelaje({ corte, n = 900, largo = .06, ancho = .03, color = '#665', cae = .7, tipo = 'piel', base = .012, malla, acepta, peina }) {
    const { d, P } = this, T = []; let A = 0; const v3 = i => new THREE.Vector3().fromArray(P, i * 3);
    const tri = malla ?? (() => { const l = [], Q = d.tights; for (let i = 0; i < Q.length; i += 4) { let k = 0; for (let j = 0; j < 4; j++) k += cubre(corte, d.zona[Q[i + j]], d.t[Q[i + j]], d.ang[Q[i + j]]); if (k === 4) l.push([Q[i], Q[i + 1], Q[i + 2]], [Q[i], Q[i + 2], Q[i + 3]]); } return l; })();
    for (const [a, b, c] of tri) { const p = v3(a), q = v3(b).sub(p), r = v3(c).sub(p), nn = new THREE.Vector3().crossVectors(q, r), ar = nn.length() / 2; if (ar < 1e-9) continue; A += ar; T.push({ p, q, r, n: nn.normalize(), A, v: [a, b, c] }); }
    if (!T.length) return null;
    const R = this.rnd, pos = [], nor = [], uv = [], pi = [], pw = [], idx = [], mh = [], dir = new THREE.Vector3(), lat = new THREE.Vector3(), o = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const x = R() * A; let lo = 0, hi = T.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (T[m].A < x) lo = m + 1; else hi = m; } const t = T[lo]; let a = R(), b = R(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const kL = acepta ? acepta(t.v, a, b, R()) : 1; if (!kL) continue;
      o.copy(t.p).addScaledVector(t.q, a).addScaledVector(t.r, b).addScaledVector(t.n, base); const v = t.v[a > .5 ? 1 : b > .5 ? 2 : 0], L = (typeof largo === 'function' ? largo(o) : largo) * kL * (.7 + R() * .6), corto = tipo === 'barba' && L < .013, W = (corto ? .0011 : Math.min(ancho, tipo === 'barba' ? L * .42 : 9)) * (.7 + R() * .6);
      dir.copy(t.n).multiplyScalar(1 - cae * .75).add(new THREE.Vector3((R() - .5) * .5, -cae, (R() - .5) * .4)).normalize(); if (peina) peina(o, dir, t.n); lat.crossVectors(dir, t.n).normalize().applyAxisAngle(dir, (R() - .5) * 1.1);
      const k0 = pos.length / 3, S = corto ? 2 : 3; /* el pelo corto no necesita doblarse: la mitad de triángulos para el doble de pelos */
      for (let s = 0; s < S; s++) { const f = s / (S - 1), y = f * L, bend = f * f * L * .35 * cae; for (const l of [-1, 1]) { const w = W * .5 * (1 - f * (corto ? .75 : .35)); pos.push(o.x + dir.x * y + lat.x * l * w - t.n.x * bend * .5, o.y + dir.y * y + lat.y * l * w - bend * .3, o.z + dir.z * y + lat.z * l * w - t.n.z * bend * .5); nor.push(t.n.x, t.n.y + .25, t.n.z); uv.push(corto ? l < 0 ? .015 : .05 : l < 0 ? tipo === "barba" ? .1 : 0 : 1, f); mh.push(v); for (let j = 0; j < 4; j++) { pi.push(d.pi[v * 4 + j]); pw.push(d.pw[v * 4 + j]); } } }
      for (let s = 0; s < S - 1; s++) { const q = k0 + s * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
    const mat = new THREE.MeshStandardMaterial({ map: hebras(tipo), color, alphaTest: tipo === 'piel' ? .3 : .2, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .85 });
    const m = this.malla(pos, nor, uv, pi, pw, idx, mat); if (tipo === 'piel') m.userData.hebras = mat.map; return { m, mh };
  }

  /** Emblema de la casa bordado o repujado sobre el pecho o la espalda. */
  async blason({ h = .72, tam = .2, x = 0, tinte = null, atras = false, casa, relieve = .4, metal = 0, grosor = .018, corte = { torso: [-.3, 1.02] } }) {
    const c = { ...corte, grosor, sub: 1, alisa: this.tosca ? 2 : 5 }, tosca = this.tosca; this.tosca = false; const M = this.corta(c); this.tosca = tosca; const y0 = this.y(h), t = await emblema(casa ?? this.casa, tinte), pos = [], nor = [], uv = [], pi = [], pw = [], idx = [], mp = new Map();
    for (let i = 0; i < M.q.length; i += 4) { const v = M.q.slice(i, i + 4); if (!v.every(k => (atras ? -1 : 1) * M.n[k * 3 + 2] > .15 && Math.abs(M.pos[k * 3] - x) < tam * .75 && Math.abs(M.pos[k * 3 + 1] - y0) < tam * .75)) continue; const id = v.map(k => { let j = mp.get(k); if (j === undefined) { j = pos.length / 3; mp.set(k, j); pos.push(...M.pos.slice(k * 3, k * 3 + 3)); nor.push(...M.n.slice(k * 3, k * 3 + 3)); uv.push(.5 + (atras ? -1 : 1) * (M.pos[k * 3] - x) / tam, .5 + (M.pos[k * 3 + 1] - y0) / tam); pi.push(...M.pi.slice(k * 4, k * 4 + 4)); pw.push(...M.pw.slice(k * 4, k * 4 + 4)); } return j; }); idx.push(id[0], id[1], id[2], id[0], id[2], id[3]); }
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .25, roughness: metal ? .35 : .7, metalness: metal, bumpMap: t, bumpScale: relieve * 3, polygonOffset: true, polygonOffsetFactor: -2 });
    const m = this.malla(pos, nor, uv, pi, pw, idx, mat, { sombra: false }); m.userData.blason = { x, y: y0, tam, lado: atras ? -1 : 1, t }; return m;
  }

  /** Trenza de tres cabos sobre una curva (en postura de reposo), colgada de la cabeza. */
  trenza(puntos, { r = .011, color, cerrada = false } = {}) {
    const c = new THREE.CatmullRomCurve3(puntos, cerrada), L = c.getLength(), g = new THREE.Group(), n = 120, t = new THREE.Vector3(), b = new THREE.Vector3(), a = new THREE.Vector3(), centro = this.h.Head.pos, mat = new THREE.MeshStandardMaterial({ map: hebras('trenza2'), color: new THREE.Color(color).multiplyScalar(1.25), roughness: .6 });
    mat.map = materia('piel').map; for (let k = 0; k < 3; k++) { const q = []; for (let i = 0; i <= n; i++) { const s = i / n, p = c.getPointAt(s); c.getTangentAt(s, t); a.copy(p).sub(centro).setY(0).normalize(); b.crossVectors(t, a).normalize(); const f = s * L / (r * 5.5) * 2 * Math.PI + k * 2.094, e = cerrada ? 1 : Math.min(1, (1 - s) * 6 + .25); q.push(p.addScaledVector(b, Math.sin(f) * r * .75 * e).addScaledVector(a, Math.sin(2 * f) * r * .4 * e)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q, cerrada), 260, r * .62, 7), mat); g.add(m); }
    return this.cuelga(g, 'Head', new THREE.Vector3());
  }
  /** Punto de la superficie del torso (con separación) a una altura y ángulo. */
  /** Como `punto`, pero pegado a la superficie del cuerpo en vez de a su envolvente: lo que se prende no flota. */
  sobre(h, ang, sep = .02) {
    const y = this.y(h), { d, P } = this, s = Math.sin(ang), c = Math.cos(ang), z0 = this.h.Hips.pos.z; let m = 0; for (const v of this._tr ??= [...new Set(d.tights)].filter(v => d.zona[v] === TORSO)) { const x = P[v * 3], z = P[v * 3 + 2] - z0, l = x * s + z * c; if (Math.abs(P[v * 3 + 1] - y) < .022 && Math.abs(x * c - z * s) < .022 && l > m) m = l; }
    return m ? new THREE.Vector3(s * (m + sep), y, z0 + c * (m + sep)) : this.punto(h, ang, sep);
  }
  punto(h, ang, sep = .02) { const y = this.y(h), r = this.apoyo(y, ang, { banda: .02 }) + sep; return new THREE.Vector3(Math.sin(ang) * r, y, this.h.Hips.pos.z + Math.cos(ang) * r); }
  /** Cuelga un objeto rígido de un hueso, colocado en postura de reposo. */
  cuelga(obj, hueso, pos, rot = new THREE.Euler()) { const m = new THREE.Matrix4().compose(pos, rot instanceof THREE.Quaternion ? rot : new THREE.Quaternion().setFromEuler(rot), new THREE.Vector3(1, 1, 1)); m.premultiply(this.h[hueso].m.clone().invert()); m.decompose(obj.position, obj.quaternion, obj.scale); this.h[hueso].b.add(obj); obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); (this.av.colgados ??= []).push(obj); return obj; }

  /** Quita la piel que queda bajo la ropa para que no asome. */
  ocultaPiel() {
    const { d } = this, g = this.av.body.geometry, idx = g.index.array, mh = d.mh, n = [], tapa = new Uint8Array(d.N);
    for (let v = 0; v < d.N; v++) if (d.hecho[v] === 1) for (const c of [...this.cortes, ...this.bajoFalda ?? []]) if (cubre(c, d.zona[v], d.t[v], d.ang[v], .06)) { tapa[v] = 1; break; }
    for (let i = 0; i < idx.length; i += 3) if (!(tapa[mh[idx[i]]] && tapa[mh[idx[i + 1]]] && tapa[mh[idx[i + 2]]])) n.push(idx[i], idx[i + 1], idx[i + 2]); g.setIndex(n);
  }
}
