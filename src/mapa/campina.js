// Lo que hay entre castillo y castillo: bosques que se ven a leguas, aldeas con sus casas, campos por parcelas, almiares y rebaños.
// Todo sale del sitio, no del azar del momento: la misma aldea está siempre en la misma loma. Las aldeas no llevan nombre: son las que ningún maestre apuntó.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { segun } from '../efectos/nivel.js';
import { NODOS } from './geografia.js';
import { terrainHeightAtWorld, landRegionAtMapPoint, enLago } from './mundo-terreno.js';
import { mapToWorld, worldToMap } from './mundo-vuelo.js';
import { enMuro } from './muro.js';
import { tramos } from './suelo-cercano.js';
const { sin, cos, hypot: H, max, min, abs, floor, round, PI } = Math, azar = (a, b) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };
const CLARO = NODOS.map(n => ({ ...mapToWorld(n.x, n.y), r: n.zona ? 620 : 260 }));
// en Rocadragón no crece monte: piedra negra y ceniza
const ISLA = mapToWorld(776, 1262);
// región: [desde qué espesor hay bosque (más bajo, más bosque), probabilidad de aldea por legua, muros, tejado]
const TIERRAS = {
  norte: [.6, .2, '#8d8578', '#5d5344'], hierro: [.97, .22, '#7d8083', '#57564f'], rios: [.64, .55, '#b3a283', '#8a7346'], valle: [.66, .4, '#a9a69c', '#6b6152'], occidente: [.7, .45, '#b59f7c', '#8d5a3c'],
  corona: [.62, .5, '#b8a88a', '#8a7346'], tormentas: [.55, .4, '#a39a88', '#6f6044'], dominio: [.7, .7, '#cdbd98', '#a5854a'], dorne: [1.2, .16, '#c79f6c', '#b98f5c'], rocadragon: [1.2, .12, '#6d6a69', '#4b4744'],
};
/** Lo que comparten el suelo pintado y lo que crece encima. */
export const campos = { ald: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 0, 0)) }, umbral: { value: 2 } };
const espesor = (x, z) => .5 + .42 * sin(x * .0021 + sin(z * .0016) * 2) * cos(z * .0024 + sin(x * .0013) * 2) + .08 * sin(x * .017 + sin(z * .013) * 2);
/** ¿Es monte cerrado este punto? */
export const espeso = (x, z) => espesor(x, z) > campos.umbral.value;
/** El mismo bosque y las mismas parcelas, en el sombreador del suelo. Recibe `mu` (metros del mundo) y tiñe `diffuseColor`. */
export const GLSL_CAMPOS = `uniform vec4 ald[12];uniform float umbral;varying vec2 mu;
  float hc(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  float espesor(vec2 p){return .5+.42*sin(p.x*.0021+sin(p.y*.0016)*2.)*cos(p.y*.0024+sin(p.x*.0013)*2.)+.08*sin(p.x*.017+sin(p.y*.013)*2.);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hc(i),hc(i+vec2(1,0)),f.x),mix(hc(i+vec2(0,1)),hc(i+vec2(1,1)),f.x),f.y);}
  vec3 labra(vec3 c,float llano){float an0=length(fwidth(mu)),fino=1.-smoothstep(2.,9.,an0),manto=1.-smoothstep(10.,45.,an0),n1=vn(mu*.011),n2=vn(mu*.043+7.),n3=vn(mu*.16);
    // pasto que no es una alfombra: corros secos, corros altos y matorral suelto
    c*=1.+((n1-.5)*.5+(n2-.5)*.45*manto+(n3-.5)*.34*fino+(vn(mu*.55)-.5)*.4*(1.-smoothstep(.5,2.2,an0)))*llano;c=mix(c,c*vec3(1.2,1.06,.66),smoothstep(.5,.85,vn(mu*.0052+3.))*.55*llano);c*=1.-smoothstep(.6,.86,n3*.6+n2*.4)*.34*fino*llano;float monte=smoothstep(umbral-.012,umbral+.03,espesor(mu));
    for(int i=0;i<12;i++){vec4 a=ald[i];if(a.w<=0.)continue;vec2 d=mu-a.xy;if(dot(d,d)>a.w*a.w)continue;monte=0.;float s=sin(a.z),k=cos(a.z);vec2 q=mat2(k,-s,s,k)*d/vec2(74.,112.);q.y+=hc(vec2(floor(q.x),a.z))*.6;vec2 id=floor(q),f=fract(q),m=(id+.5)*vec2(74.,112.);float h=hc(id+a.z*7.);
      if(length(m)>a.w*(.62+.3*h)||h<.14||length(m)<58.){float dd=length(d);c=mix(c,vec3(.17,.125,.08)*(.8+.4*hc(floor(mu*.7))),.8*llano*(1.-smoothstep(38.,74.,dd+12.*sin(mu.x*.11)*cos(mu.y*.13))));continue;}vec3 t=h<.42?vec3(.42,.3,.085):h<.6?vec3(.13,.082,.045):h<.8?vec3(.12,.2,.045):vec3(.3,.27,.09);
      float an=fwidth(q.x)*74.,surco=1.+(.05+.1*vn(mu*.09))*sin(q.x*74.*3.6+vn(mu*.12)*2.6)*smoothstep(1.1,.3,an);vec2 b=min(f,1.-f)*vec2(74.,112.);float seto=1.-smoothstep(1.6,3.2+an,min(b.x,b.y));
      t*=surco*(.82+.36*hc(id*3.+1.))*(.72+.56*vn(mu*.028+id*3.))*(1.-.3*fino*smoothstep(.55,.8,vn(mu*.5)));t=mix(t,c,.22+.3*smoothstep(.5,.8,vn(mu*.017+id)));c=mix(c,mix(t,vec3(.035,.06,.02),seto*.85),.86*llano);break;}
    return mix(c,mix(c*vec3(.42,.42,.4),mix(vec3(.2,.075,.022),vec3(.25,.15,.04),vn(mu*.031+5.)),.62*(1.-smoothstep(.3,.5,c.b)))*(.62+.76*mix(.5,vn(mu*.075),manto)),monte*llano);}`;
const pinta = (g, c) => { const n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g = g.index ? g.toNonIndexed() : g; const m = g.attributes.position.count, b = new Float32Array(m * 3); for (let i = 0; i < m; i++) k.toArray(b, i * 3); g.setAttribute('color', new THREE.BufferAttribute(b, 3)); g.deleteAttribute('uv'); return g; };
const caja = (x, y, z, px, py, pz, c) => pinta(new THREE.BoxGeometry(x, y, z).translate(px, py, pz), c);
/** Tejado a dos aguas con alero. */
function aguas(x, z, y, alto, c) { const a = x / 2, b = z / 2, g = new THREE.BufferGeometry(), p = [[-a, y, b], [a, y, b], [a, y + alto, 0], [-a, y + alto, 0], [a, y, -b], [-a, y, -b]], f = [[0, 1, 2], [0, 2, 3], [4, 5, 3], [4, 3, 2], [1, 4, 2], [5, 0, 3], [0, 5, 4], [0, 4, 1]]; g.setAttribute('position', new THREE.Float32BufferAttribute(f.flatMap(t => t.flatMap(i => p[i])), 3)); g.computeVertexNormals(); return pinta(g, c); }
/** Quita los triángulos de los hastiales: los cierra el muro, un palmo más adentro. */
function tapa(g) { const p = g.attributes.position, n = g.attributes.normal, o = {}; const k = []; for (let i = 0; i < p.count; i += 3) if (abs(n.getX(i)) < .5) k.push(i, i + 1, i + 2); for (const a of ['position', 'normal', 'color']) { const A = g.attributes[a]; o[a] = new THREE.Float32BufferAttribute(k.flatMap(i => [A.getX(i), A.getY(i), A.getZ(i)]), 3); } const r = new THREE.BufferGeometry(); for (const a in o) r.setAttribute(a, o[a]); return r; }
// el blanco lo tiñe cada región; los huecos y la madera van en oscuro
function casa(techo) { const l = [caja(8, 4.4, 5.6, 0, 1.2, 0, '#fff'), caja(1.2, 2.1, .12, -.9, 1.7, 2.82, '#3b2a1c'), caja(.8, .8, .12, 2.1, 2.2, 2.82, '#2a221b'), caja(.8, .8, .12, 1.4, 2.2, -2.82, '#2a221b')]; const V = '#4a3826'; for (const x of [-3.9, 0, 3.9]) for (const z of [-2.8, 2.8]) l.push(caja(.24, 3.5, .16, x, 1.7, z, V)); for (const z of [-2.8, 2.8]) l.push(caja(8, .2, .16, 0, 3.25, z, V), caja(8, .16, .14, 0, 1.75, z, V)); for (const x of [-4, 4]) { for (const z of [-1.4, 0, 1.4]) l.push(caja(.14, 3.4, .2, x, 1.7, z, V)); l.push(caja(.14, .2, 5.6, x, 3.25, 0, V)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x, 3.2, 2.8 * Math.sign(x), x, 3.2, -2.8 * Math.sign(x), x, 5.9, 0], 3)); g.computeVertexNormals(); l.push(pinta(g, '#fff')); } l.push(tapa(aguas(9.4, 7.4, 2.95, 3.5, techo)), caja(.9, 2.6, .9, 2.7, 5.6, .9, '#6f6a63')); return mergeGeometries(l); }
const adobe = () => mergeGeometries([caja(8, 5, 6.4, 0, 1.6, 0, '#fff'), caja(4, 3, 4, 5.4, .8, .6, '#f0e6d6'), caja(8.3, .5, 6.7, 0, 4.2, 0, '#e2d3bd'), caja(1.1, 2.2, .12, -1.4, 1.6, 3.22, '#3b2a1c'), caja(.7, .7, .12, 1.8, 2.7, 3.22, '#2a221b')]);
const almiar = () => mergeGeometries([pinta(new THREE.CylinderGeometry(1.5, 1.7, 1.9, 9).translate(0, .8, 0), '#c0a052'), pinta(new THREE.ConeGeometry(1.8, 1.7, 9).translate(0, 2.55, 0), '#a88a45')]);
const oveja = () => mergeGeometries([pinta(new THREE.IcosahedronGeometry(.55, 1).scale(1, .82, 1.45).translate(0, .85, 0), '#e9e2d2'), pinta(new THREE.IcosahedronGeometry(.24, 0).scale(1, 1, 1.4).translate(0, 1.08, .92), '#3a332d'), ...[[-.28, -.4], [.28, -.4], [-.28, .42], [.28, .42]].map(([x, z]) => caja(.12, .5, .12, x, .25, z, '#3a332d'))]);
/** Un rodal: varias copas en una pieza, para que el monte lejano salga barato. Sombra pintada abajo, luz arriba. */
function rodal(pino, fino) {
  const l = [], N = fino ? 9 : 7; for (let i = 0; i < N; i++) { const a = i * 2.4, d = i ? 7 + azar(i, 3) * 13 : 0, h = 8 + azar(i, 7) * 6, r = 3.4 + azar(i, 5) * 2.4, x = cos(a) * d, z = sin(a) * d;
    const g = pino ? new THREE.ConeGeometry(r * .8, h * 1.6, fino ? 9 : 5, fino ? 4 : 1, true).translate(0, h * .8 + .6, 0) : new THREE.IcosahedronGeometry(r, fino ? 1 : 0).scale(1, .86, 1).translate(0, h * .72, 0), p = g.attributes.position, n = g.attributes.normal;
    // copa irregular: bultos y entrantes, con normales de copa entera para que la luz la modele de una vez
    for (let k = 0; k < p.count; k++) { const X = p.getX(k), Y = p.getY(k), Z = p.getZ(k), b = 1 + .2 * sin(X * 1.7 + i * 5) * cos(Z * 1.9 + i) + .13 * sin(Y * 2.3 + X * 1.3 + i * 3), y = pino ? Y - (floor(Y * .55) % 2 ? .5 : 0) : h * .72 + (Y - h * .72) * b; p.setXYZ(k, X * b, y, Z * b); if (!pino) { const q = new THREE.Vector3(X, (Y - h * .72) * 1.1 + 1, Z).normalize(); n.setXYZ(k, q.x, q.y, q.z); } }
    const m = pinta(g.translate(x, 0, z), '#fff'), P = m.attributes.position, c = m.attributes.color, tono = .8 + azar(i, 21) * .4; for (let k = 0; k < P.count; k++) { const u = (.26 + .8 * THREE.MathUtils.clamp((P.getY(k) - h * .3) / (h * .95), 0, 1)) * tono; c.setXYZ(k, u, u, u); } l.push(m);
    if (fino && !pino) l.push(pinta(new THREE.CylinderGeometry(.28, .45, h * .6, 5, 1, true).translate(x, h * .25, z), '#4a3b2c')); }
  return mergeGeometries(l);
}
const HOJARASCA = `float hj(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float nj(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hj(i),hj(i+vec3(1,0,0)),f.x),mix(hj(i+vec3(0,1,0)),hj(i+vec3(1,1,0)),f.x),f.y),mix(mix(hj(i+vec3(0,0,1)),hj(i+vec3(1,0,1)),f.x),mix(hj(i+vec3(0,1,1)),hj(i+1.),f.x),f.y),f.z);}`;
/** ¿Cae dentro de un río? Nadie echa raíces ni levanta una casa en mitad del agua. */
const moja = (l, x, z, m) => l.some(t => { const dx = t.bx - t.ax, dz = t.bz - t.az, u = max(0, min(1, ((x - t.ax) * dx + (z - t.az) * dz) / (dx * dx + dz * dz || 1))); return H(x - t.ax - dx * u, z - t.az - dz * u) < t.r + m; });
export class Campina {
  constructor(escena) {
    this.escena = escena; this.nT = segun({ baja: 500, media: 2600, alta: 4600 }); this.radio = segun({ baja: 1500, media: 2700, alta: 3600 }); this.paso = 46; this.c = new THREE.Vector2(1e9, 0); this.cota = new Map(); this.aldeas = new Map(); this.casas = [];
    this.u = { cerca: { value: 300 }, lejos: { value: this.radio } }; this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide });
    // paja peinada cuesta abajo, revoco con manchas y zócalo salpicado de barro
    this.mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vO=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vO;' + HOJARASCA).replace('#include <color_fragment>', `#include <color_fragment>\n{float l=1.-smoothstep(120.,420.,length(vViewPosition)),t=step(.35,abs(vO.y));float paja=nj(vec3(vL.x*11.,vL.y*1.3,vL.z*1.3))*.55+nj(vec3(vL.x*31.,vL.y*2.6,1.))*.45,hilada=smoothstep(.0,.22,fract(vL.y*1.15+nj(vec3(vL.x*2.5,0.,0.))*.22));float revoco=nj(vL*1.6)*.6+nj(vL*7.)*.4;
      diffuseColor.rgb*=mix(1.,mix(.72+.5*revoco,(.5+.85*paja)*mix(.72,1.,hilada),t),l);diffuseColor.rgb*=mix(vec3(.62,.54,.45),vec3(1.),max(t,smoothstep(.1,1.5,vL.y+revoco*.7)));}`); }; this.mat.customProgramCacheKey = () => 'aldea';
    this.matT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }); this.matT.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float cerca,lejos;').replace('#include <begin_vertex>', 'vec3 transformed=position;{float d=distance((modelMatrix*instanceMatrix[3]).xz,cameraPosition.xz);transformed*=smoothstep(cerca-30.,cerca+30.,d)*(1.-smoothstep(lejos*.86,lejos,d));vH=position*1.15+instanceMatrix[3].xyz*.37;}').replace('uniform float cerca,lejos;', 'uniform float cerca,lejos;varying vec3 vH;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vH;' + HOJARASCA).replace('#include <color_fragment>', `#include <color_fragment>
{float lej=smoothstep(500.,1800.,length(vViewPosition)),a=nj(vH*1.1)*.6+nj(vH*3.1)*.4,fil=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));if(a<smoothstep(.35,1.,fil)*.62*(1.-lej*.7))discard;diffuseColor.rgb*=mix(.45+1.1*smoothstep(.2,.75,a),.95,lej*.6);}`); }; this.matT.customProgramCacheKey = () => 'rodal';
    const pon = (g, m, n, sombra) => { const o = new THREE.InstancedMesh(g, m, n); o.setColorAt(0, new THREE.Color()); o.count = 0; o.frustumCulled = false; o.castShadow = sombra; o.receiveShadow = true; o.name = 'campina'; escena.add(o); return o; };
    this.l = { roble: pon(rodal(false, false), this.matT, this.nT, false), pino: pon(rodal(true, false), this.matT, this.nT, false), robleC: pon(rodal(false, true), this.matT, 420, false), pinoC: pon(rodal(true, true), this.matT, 420, false), paja: pon(casa('#8f7a4e'), this.mat, 420, true), teja: pon(casa('#7d4a34'), this.mat, 420, true), adobe: pon(adobe(), this.mat, 200, true), almiar: pon(almiar(), this.mat, 160, true), oveja: pon(oveja(), this.mat, 260, true) };
  }
  alto(x, z) { const k = round(x) * 4e6 + round(z); let y = this.cota.get(k); if (y === undefined) { if (this.cota.size > 24000) this.cota.clear(); this.cota.set(k, y = terrainHeightAtWorld(x, z)); } return y; }
  /** La aldea de una casilla de un kilómetro, si la hay y el terreno la aguanta. */
  aldea(a, b) {
    const k = a + ',' + b; if (this.aldeas.has(k)) return this.aldeas.get(k); let r = null; const x = (a + .2 + azar(a, b + 11) * .6) * 1050, z = (b + .2 + azar(b, a + 5) * .6) * 1050, m = worldToMap({ x, z }), reg = landRegionAtMapPoint(m.x, m.y), T = TIERRAS[reg], p = m.y < 296 ? .03 : T?.[1] ?? .12;
    if (reg && azar(a * 3 + 2, b * 7 + 1) < p && !CLARO.some(c => H(c.x - x, c.z - z) < c.r + 330)) { const y = terrainHeightAtWorld(x, z); let ok = y != null && y > 1 && y < 170; for (let i = 0; ok && i < 8; i++) { const q = terrainHeightAtWorld(x + cos(i * .785) * 150, z + sin(i * .785) * 150); if (q == null || abs(q - y) > 13) ok = false; }
      if (ok) for (const t of tramos()) { const dx = t.bx - t.ax, dz = t.bz - t.az, u = max(0, min(1, ((x - t.ax) * dx + (z - t.az) * dz) / (dx * dx + dz * dz))); if (H(x - t.ax - dx * u, z - t.az - dz * u) < t.r * 1.7 + 70) { ok = false; break; } }
      if (ok) r = { x, z, y, g: azar(a, b) * 6.28, f: azar(b, a), r: 230 + azar(a + 9, b) * 150, reg, muro: T?.[2] ?? '#9a9184', tipo: reg === 'dorne' ? 'adobe' : reg === 'occidente' || reg === 'valle' || azar(b + 4, a) > .8 ? 'teja' : 'paja' }; }
    if (this.aldeas.size > 900) this.aldeas.clear(); this.aldeas.set(k, r); return r;
  }
  /** Lejos de casas y sembrados: aquí sí puede crecer un árbol. */
  libre(x, z) { for (const a of this.vistas ?? []) if (H(a.x - x, a.z - z) < a.r * .95) return false; return true; }
  avanza(p, ms = 1.2, borde = 300) {
    this.u.cerca.value += (borde - this.u.cerca.value) * .05;
    if (!this.obra && H(p.x - this.c.x, p.z - this.c.y) > 190) { const m = worldToMap(p), reg = landRegionAtMapPoint(m.x, m.y); this.obra = { x: p.x, z: p.z, i: 0, j: 0, al: [], s: [], reg: reg ?? this.reg ?? 'corona', y: m.y, N: Math.ceil(this.radio / 1050) + 1, M: Math.ceil(this.radio / this.paso) }; const o = this.obra; o.um = 0; { const R = this.radio + 260; o.rios = tramos().filter(t => t.rio && min(t.ax, t.bx) - t.r < p.x + R && max(t.ax, t.bx) + t.r > p.x - R && min(t.az, t.bz) - t.r < p.z + R && max(t.az, t.bz) + t.r > p.z - R); } for (let i = 0; i < 12; i++) { const r = i % 2 ? 4500 : 1800, k = worldToMap({ x: p.x + r * cos(i * .524), z: p.z + r * sin(i * .524) }), g = landRegionAtMapPoint(k.x, k.y) ?? o.reg; o.um += (k.y < 296 ? .68 : min(.97, TIERRAS[g]?.[0] ?? .7)) / 12; } }
    const o = this.obra; if (!o) return; const t0 = performance.now(), tarde = () => performance.now() - t0 > ms, L = o.N * 2 + 1, a0 = floor(o.x / 1050), b0 = floor(o.z / 1050);
    while (o.i < L * L) { const v = this.aldea(a0 - o.N + o.i % L, b0 - o.N + (o.i / L | 0)); o.i++; if (v && H(v.x - o.x, v.z - o.z) < this.radio + 200) o.al.push(v); if (tarde()) return; }
    if (!o.ord) { o.al.sort((a, b) => H(a.x - o.x, a.z - o.z) - H(b.x - o.x, b.z - o.z)); o.ord = true; }
    const K = o.M * 2 + 1, ax = round(o.x / this.paso), az = round(o.z / this.paso); while (o.j < K * K) { const a = ax - o.M + o.j % K, b = az - o.M + (o.j / K | 0); o.j++; if ((o.j & 31) === 0 && tarde()) return; const x = (a + azar(a, b) * .7) * this.paso, z = (b + azar(b, a + 3) * .7) * this.paso, d = H(x - o.x, z - o.z), e = espesor(x, z); if (d > this.radio || (e < o.um && azar(a * 5, b * 3) > .012)) continue; if (CLARO.some(c => H(c.x - x, c.z - z) < c.r * .62) || H(x - ISLA.x, z - ISLA.z) < 3600 || o.al.some(v => H(v.x - x, v.z - z) < v.r) || moja(o.rios, x, z, 8)) continue; const y = this.alto(x, z); if (y == null || y < 1 || y > 330 || enLago(x, z)?.e < 1.06 || enMuro(x, z, 45) || [[22, 0], [-22, 0], [0, 22], [0, -22]].some(([i, j]) => (this.alto(x + i, z + j) ?? -9) < 0)) /* el rodal mide cuarenta metros: el centro en seco no basta para que las copas no acaben en el mar */ continue; o.s.push([x, y, z, d, azar(a + 2, b + 8)]); }
    // de noche se sembró, de día se ve: todo cambia en el mismo cuadro
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), P = new THREE.Vector3(), E = new THREE.Vector3(), C = new THREE.Color(), n = Object.fromEntries(Object.keys(this.l).map(k => [k, 0])), X = round(o.x), Z = round(o.z);
    const pon = (k, x, y, z, ry, s, col, sy = s) => { const m = this.l[k]; if (n[k] >= m.instanceMatrix.count) return; m.setMatrixAt(n[k], M.compose(P.set(x - X, y, z - Z), q.setFromEuler(e.set(0, ry, 0)), E.set(s, sy, s))); m.setColorAt(n[k]++, C.set(col)); };
    const pino = o.y < 690 || this.alto(round(o.x), round(o.z)) > 185; let lleno = this.radio; for (let i = 0; i < 9; i++) { let c = 0; for (const v of o.s) c += min(1, lleno / v[3]) ** 2; if (c > this.nT) lleno *= .8; else break; }
    // cerca, todos los que son; lejos, menos y más anchos: el monte se ve igual de cerrado
    o.s.forEach(([x, y, z, d, f]) => { const c = min(1, lleno / d) ** 2; if (azar(x, z) > c) return; const s = (.78 + f * .5) * min(1.7, c ** -.4); pon((pino ? 'pino' : 'roble') + (d < 750 ? 'C' : ''), x, y - 1.2, z, f * 40, s, pino ? (f > .5 ? '#3b4d38' : '#304231') : ['#8f3319', '#a5561c', '#a87d26', '#7c2817', '#666126', '#4c5a2a'][f * 6 | 0], s * (.85 + f * .3)); });
    this.casas = []; for (const v of o.al) { const N = 18 + floor(v.f * 14), pide = (k, x, z, ry, s, c, hunde = .25) => { const y = this.alto(x, z); if (y == null || y < .5 || enLago(x, z)?.e < 1.05 || enMuro(x, z, 12) || moja(o.rios, x, z, 6)) return; pon(k, x, y - hunde, z, ry, s, c); return y; };
      for (let i = 0; i < N; i++) { const f = azar(i + 1, v.g * 9), t = v.g + (i - N / 2) * .05, lado = i % 2 ? 1 : -1, fila = i % 7 === 3 || i % 7 === 6 ? 2 : i % 5 === 4 ? 1 : 0, u = (floor(i / 2) - N / 4) * 10.5 + f * 4, w = lado * (9 + f * 5 + fila * 17), x = v.x + cos(t) * u - sin(t) * w, z = v.z + sin(t) * u + cos(t) * w, s = i === 1 ? 1.45 : .85 + f * .35, y = pide(v.tipo, x, z, -t + (lado > 0 ? PI : 0) + (f - .5) * .4, s, C.set(v.muro).offsetHSL(0, 0, (f - .5) * .08).getHex()); if (y != null) this.casas.push([x, y, z, 5.2 * s, 7.4 * s]); }
      if (v.reg !== 'dorne' && v.reg !== 'rocadragon') for (let i = 0; i < 5; i++) { const f = azar(i + 3, v.g * 5), t = f * 6.28, d = 46 + f * 30 + i * 9; pide('almiar', v.x + cos(t) * d, v.z + sin(t) * d, t, .9 + f * .5, '#fff'); }
      const t = v.g + 2.1, D = v.r * .5; if (v.reg !== 'hierro' || v.f > .4) for (let i = 0; i < 14; i++) { const f = azar(i, v.f * 31), g = azar(v.f * 17, i); pide('oveja', v.x + cos(t) * D + (f - .5) * 42, v.z + sin(t) * D + (g - .5) * 34, f * 6.28, .9 + g * .25, '#fff', 0); } }
    for (const k in this.l) { const m = this.l[k]; m.count = n[k]; m.visible = n[k] > 0; m.position.set(X, 0, Z); m.updateMatrixWorld(); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    campos.ald.value.forEach((v, i) => { const a = o.al[i]; if (a) v.set(a.x, a.z, a.g, a.r); else v.w = 0; }); campos.umbral.value = o.um; const una = !this.vistas || abs((this.um ?? 9) - o.um) > .01; this.um = o.um; this.vistas = o.al; if (una) this.alSembrar?.(); this.reg = o.reg; this.c.set(o.x, o.z); this.obra = null;
  }
  /** Casa a menos de `r` metros en planta y por debajo de su cumbrera. */
  toca(x, y, z, r) { return this.casas.some(c => abs(c[0] - x) < r + c[3] && abs(c[2] - z) < r + c[3] && y < c[1] + c[4] && H(c[0] - x, c[2] - z) < r + c[3]); }
  quita() { for (const k in this.l) { const m = this.l[k]; m.removeFromParent(); m.geometry.dispose(); m.dispose(); } this.mat.dispose(); this.matT.dispose(); campos.umbral.value = 2; for (const v of campos.ald.value) v.w = 0; }
}
