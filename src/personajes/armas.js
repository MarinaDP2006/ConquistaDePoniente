// Armas, coronas y objetos personales. Origen en la empuñadura; el filo o el asta suben por +Y.
import * as THREE from 'three';
import { materia, imagen, urlEscudo } from '../cliente/nucleo/texturas.js';
import { traeModelo } from '../mundo/modelo.js';
// hacha, daga con su vaina y martillo de guerra: modelos CC0 de Poly Haven (herramientas/armas.py)
const FORJA = await traeModelo('models/armas.glb'), HECHO = Object.fromEntries(await Promise.all(['hacha', 'daga', 'martillo'].map(async k => { const arm = await FORJA.foto(k + '-arm'); return [k, new THREE.MeshStandardMaterial({ map: await FORJA.foto(k + '-color', true), normalMap: await FORJA.foto(k + '-normal'), roughnessMap: arm, metalnessMap: arm, roughness: 1, metalness: 1, envMapIntensity: 1.3 })]; })));
const forjado = (k, m = k) => new THREE.Mesh(FORJA.mallas[k], HECHO[m]);
const mt = (tela, color, o = {}) => { const m = ['acero', 'martillado', 'escamas'].includes(tela); return new THREE.MeshStandardMaterial({ ...materia(tela, { tam: 256 }), color, roughness: 1, metalness: m ? 1 : 0, ...o }); };
const acero = () => mt('acero', '#c9ced4'), oro = () => mt('martillado', '#d9a63e'), cuero = c => mt('cuero', c ?? '#3a2419'), madera = c => mt('cuero', c ?? '#5a3d26', { roughness: .9 });
const pieza = (g, m, p, r, s) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); return o; };
const grupo = (...o) => { const g = new THREE.Group(); g.add(...o.filter(Boolean)); return g; };
const cil = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
/** Hoja forjada: filos a bisel, lomo con acanaladura que muere a dos tercios, y punta que se afila. `ac`: hasta dónde llega el canal (0, sin él). */
function hoja(l, w, e, punta = .12, ac = 0) {
  const v = [], ix = [], n = 26, C = 12; for (let i = 0; i <= n; i++) {
    const s = i / n, k = s > 1 - punta ? Math.pow(Math.max(0, (1 - s) / punta), .62) : 1 - .24 * s, a = w * .5 * k, b = e * .5 * (k * .7 + .3 * Math.min(1, k * 1.4)), h = ac && s < ac ? Math.min(1, (ac - s) * 9) * .62 : 0, y = s * l;
    // un lado: filo, bisel, lomo, canal, lomo, bisel; luego el otro
    for (const [x, z] of [[1, 0], [.72, .62], [.34, 1], [0, 1 - h], [-.34, 1], [-.72, .62], [-1, 0], [-.72, -.62], [-.34, -1], [0, -1 + h], [.34, -1], [.72, -.62]]) v.push(a * x, y, b * z);
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < C; k++) { const A = i * C + k, B = i * C + (k + 1) % C; ix.push(A, B, A + C, B, B + C, A + C); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); const u = []; const q = g.attributes.position; for (let i = 0; i < q.count; i++) u.push(q.getX(i) * 4, q.getY(i) * 2); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
}
/** Acero pulido de verdad: el filo brilla más que el lomo. El valyrio, plegado mil veces, lleva sus aguas. */
const pulido = (color, aguas) => { const m = mt('acero', color, { envMapIntensity: 1.5 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHo=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHo;').replace('#include <color_fragment>', aguas ? '#include <color_fragment>\nfloat ag=sin(vHo.y*330.+sin(vHo.x*260.+vHo.y*61.)*2.9+sin(vHo.y*97.)*2.2);diffuseColor.rgb*=mix(.8,1.13,smoothstep(-.35,.6,ag));' : '#include <color_fragment>\ndiffuseColor.rgb*=.9+.12*sin(vHo.x*900.+vHo.y*70.);').replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor*=${aguas ? 'mix(.72,.4,smoothstep(-.35,.6,ag))' : '.5'};`); }; m.customProgramCacheKey = () => 'hoja' + (aguas ? 1 : 0); return m; };
/** Empuñadura: madera forrada de cuero con cordón en espiral, más gruesa en el centro. */
function mango(g, puno, color, r = .0135) {
  const p = [0, .2, .5, .8, 1].map(u => new THREE.Vector2(r * (.92 + .22 * Math.sin(u * Math.PI)), (u - .5) * puno)); g.add(pieza(new THREE.LatheGeometry(p, 12), cuero(color)));
  const v = Math.round(puno / .012), c = new THREE.CatmullRomCurve3(Array.from({ length: v * 8 + 1 }, (_, i) => { const u = i / (v * 8), a = i / 8 * 2 * Math.PI, R = r * (.95 + .22 * Math.sin(u * Math.PI)); return new THREE.Vector3(Math.cos(a) * R, (u - .5) * puno * .94, Math.sin(a) * R); })); g.add(pieza(new THREE.TubeGeometry(c, v * 8, .0013, 4), mt('martillado', '#8b7a55')));
}
/** Guarda de brazos que se afinan y caen hacia la hoja, con su botón en cada punta. */
function cruz(g, L, m, y, cae = .1) { for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[0, 0], [.35, .01], [.75, .35], [1, 1]].map(([u, k]) => new THREE.Vector3(s * L / 2 * u, y + k * L * cae, 0))), t = new THREE.TubeGeometry(c, 14, .0085, 8), q = t.attributes.position; for (let i = 0; i < q.count; i++) { const k = 1.15 - .45 * Math.abs(q.getX(i)) / (L / 2); q.setZ(i, q.getZ(i) * k * 1.25); } t.computeVertexNormals(); g.add(pieza(t, m), pieza(new THREE.SphereGeometry(.011, 10, 8), m, [s * L / 2, y + L * cae, 0], null, [1, .85, 1])); } g.add(pieza(new THREE.CylinderGeometry(.017, .02, .026, 8), m, [0, y, 0], null, [1.15, 1, .85])); }
/** El nombre dice cómo suena al dar. */
const di = (n, g) => { g.name = n; return g; };
export function espada({ l = .84, w = .05, puno = .13, color = '#b9bfc6', guarda = '#8d9096', pomo = 'disco', guardaL = .2, cuero: cu = '#2c1c14', piedra, vaina, valyrio } = {}) {
  const g = new THREE.Group(), mg = mt('martillado', guarda), a = pulido(valyrio ? '#6b727e' : color, valyrio);
  if (vaina) { g.add(pieza(cil(w * .62, w * .42, l * .96, 10), cuero(vaina), [0, l * .48 + puno / 2, 0], null, [1, 1, .42]), pieza(cil(w * .66, w * .66, .05, 10), mg, [0, puno / 2 + .03, 0], null, [1, 1, .5]), pieza(cil(w * .46, w * .2, .07, 10), mg, [0, l * .96 + puno / 2, 0], null, [1, 1, .5])); }
  else g.add(pieza(hoja(l, w, w > .03 ? .0135 : .009, w > .03 ? .12 : .2, w > .03 ? .62 : 0), a, [0, puno / 2 - .004, 0]));
  mango(g, puno, cu); cruz(g, guardaL, mg, puno / 2);
  const y = -puno / 2 - .014;
  if (pomo === 'lobo') g.add(pieza(new THREE.SphereGeometry(.024, 12, 10), mt('martillado', '#e8e6df'), [0, y, 0], null, [.85, 1, 1.1]), pieza(new THREE.ConeGeometry(.011, .034, 8), mt('martillado', '#e8e6df'), [0, y - .006, .028], [1.7, 0, 0]), ...[-1, 1].map(s => pieza(new THREE.ConeGeometry(.007, .02, 6), mt('martillado', '#e8e6df'), [s * .013, y + .02, -.006])));
  else if (pomo === 'leon') g.add(pieza(new THREE.SphereGeometry(.026, 14, 10), oro(), [0, y, 0]), pieza(new THREE.TorusGeometry(.022, .009, 7, 14), oro(), [0, y, .004]));
  else g.add(pieza(cil(.024, .024, .016, 20), mg, [0, y, 0], [Math.PI / 2, 0, 0]), ...[-1, 1].map(s => pieza(new THREE.TorusGeometry(.0165, .0035, 6, 20), mg, [0, y, s * .008])), pieza(new THREE.SphereGeometry(.006, 8, 6), mg, [0, y - .026, 0]));
  if (piedra) g.add(...[-1, 1].map(s => pieza(new THREE.SphereGeometry(.011, 12, 8), new THREE.MeshPhysicalMaterial({ color: piedra, roughness: .1, clearcoat: 1, emissive: piedra, emissiveIntensity: .15 }), [0, y, s * .011])));
  return g;
}
export function martillo() { return grupo(forjado('martillo')); }
export function lanza({ l = 2.15, punta = '#d8c07a' } = {}) { return di('lanza', grupo(pieza(cil(.0145, .0165, l, 12), madera('#7a5327'), [0, .1, 0]), pieza(hoja(.3, .062, .02, .75), mt('acero', '#cfd3d6'), [0, .1 + l / 2, 0]), pieza(cil(.022, .016, .09, 12), mt('martillado', punta), [0, .08 + l / 2, 0]), pieza(new THREE.ConeGeometry(.018, .1, 8), mt('martillado', punta), [0, .1 - l / 2 - .04, 0], [Math.PI, 0, 0]))); }
export function hacha() { return di('hacha', grupo(forjado('hacha'))); }
/** La de hoja a medida (la de Ivar) se sigue forjando pieza a pieza. */
export function daga(o = {}) {
  if (o.l) return espada({ w: .032, puno: .095, guardaL: .09, ...o }); const g = grupo(forjado('daga'));
  if (o.vaina) { const v = forjado('vaina', 'daga'); v.position.y = .132; v.scale.set(1.08, 1.05, 1.15); g.add(v); }
  if (o.piedra) g.add(...[-1, 1].map(s => pieza(new THREE.SphereGeometry(.0075, 12, 8), new THREE.MeshPhysicalMaterial({ color: o.piedra, roughness: .1, clearcoat: 1, emissive: o.piedra, emissiveIntensity: .15 }), [0, -.055, s * .009])));
  return g;
}
export function baston() { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [0, .06, 0], [0, .1, -.02], [0, .11, -.06], [0, .08, -.09]].map(p => new THREE.Vector3(...p))); return grupo(pieza(cil(.012, .015, .92, 10), madera('#4b2d18'), [0, -.45, 0]), pieza(new THREE.TubeGeometry(c, 16, .0145, 8), mt('martillado', '#c99a3d')), pieza(cil(.017, .017, .03, 10), oro(), [0, -.02, 0])); }
export function arco() { const c = new THREE.CatmullRomCurve3([[0, -.72, .1], [0, -.6, .02], [0, -.3, -.05], [0, 0, -.03], [0, .3, -.05], [0, .6, .02], [0, .72, .1]].map(p => new THREE.Vector3(...p))); return grupo(pieza(new THREE.TubeGeometry(c, 48, .0125, 8), madera('#4a2f1b')), pieza(cil(.0011, .0011, 1.44, 4), new THREE.MeshStandardMaterial({ color: '#d9d2bf' }), [0, 0, .1]), pieza(cil(.018, .018, .12, 10), cuero('#221510'), [0, 0, -.03])); }
export function carcaj() { const g = grupo(pieza(cil(.052, .042, .5, 14, 1), cuero('#3b281c')), pieza(new THREE.TorusGeometry(.052, .006, 6, 18), oro(), [0, .25, 0], [Math.PI / 2, 0, 0])); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .012 + .026 * Math.sqrt(i / 9), x = Math.cos(a) * r, z = Math.sin(a) * r; g.add(pieza(cil(.0035, .0035, .2, 5), madera('#a58658'), [x, .3, z])); for (const q of [0, 1]) g.add(pieza(new THREE.PlaneGeometry(.022, .065), new THREE.MeshStandardMaterial({ color: '#2a2a2c', side: 2 }), [x, .37, z], [0, q * Math.PI / 2 + a, 0])); } return g; }
export function copa() { const p = [[0, -.05], [.026, -.05], [.024, -.042], [.006, -.03], [.006, 0], [.03, .025], [.034, .065], [.031, .065], [.027, .03], [0, .02]].map(q => new THREE.Vector2(...q)); return grupo(pieza(new THREE.LatheGeometry(p, 22), Object.assign(oro(), { side: 2 })), pieza(new THREE.CircleGeometry(.03, 20), new THREE.MeshStandardMaterial({ color: '#4a0a12', roughness: .1 }), [0, .055, 0], [-Math.PI / 2, 0, 0])); }

/** Coronas: aro a la medida (rx, rz) con remates propios de cada casa. */
export function corona(tipo, rx = .083, rz = .1) {
  const g = new THREE.Group(), met = tipo === 'targaryen' ? mt('martillado', '#5b5f66') : tipo === 'rosas' ? mt('martillado', '#b98a3a') : oro(), n = 48, aro = (h, y, e = .004) => { const s = new THREE.CylinderGeometry(1, 1, h, n, 1, true); const m = Object.assign(met.clone(), { side: 2 }); g.add(pieza(s, m, [0, y, 0], null, [rx, 1, rz]), pieza(new THREE.TorusGeometry(1, e / rx, 6, n), met, [0, y + h / 2, 0], [Math.PI / 2, 0, 0], [rx, rz, rx]), pieza(new THREE.TorusGeometry(1, e / rx, 6, n), met, [0, y - h / 2, 0], [Math.PI / 2, 0, 0], [rx, rz, rx])); };
  if (tipo === 'astas') { aro(.024, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI, h = .07 + .035 * (i % 3 === 0), b = new THREE.Group(); const c = new THREE.CatmullRomCurve3([[0, 0, 0], [.006, h * .4, .008], [-.004, h * .75, .006], [.004, h, -.004]].map(p => new THREE.Vector3(...p))); b.add(pieza(new THREE.TubeGeometry(c, 10, .0042, 6), met), pieza(new THREE.ConeGeometry(.0035, h * .45, 6), met, [.012, h * .58, .006], [0, 0, -.8]), pieza(new THREE.ConeGeometry(.003, h * .35, 6), met, [-.01, h * .78, .004], [0, 0, .8])); b.position.set(Math.sin(a) * rx, .008, Math.cos(a) * rz); b.rotation.y = a; g.add(b); } }
  else if (tipo === 'targaryen') { aro(.026, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * Math.PI; g.add(pieza(new THREE.OctahedronGeometry(.0085), new THREE.MeshPhysicalMaterial({ color: '#9c0f1c', roughness: .08, clearcoat: 1 }), [Math.sin(a) * rx * 1.04, 0, Math.cos(a) * rz * 1.04])); g.add(pieza(new THREE.ConeGeometry(.007, .035, 4), oro(), [Math.sin(a + .35) * rx, .028, Math.cos(a + .35) * rz])); } }
  else if (tipo === 'rosas') { aro(.008, 0, .003); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * Math.PI, r = new THREE.Group(); for (let k = 0; k < 5; k++) r.add(pieza(new THREE.SphereGeometry(.007, 8, 5), met, [Math.cos(k * 1.257) * .007, Math.sin(k * 1.257) * .007, 0], null, [1, 1, .45])); r.add(pieza(new THREE.SphereGeometry(.005, 8, 6), oro())); r.position.set(Math.sin(a) * rx, i % 2 * .006, Math.cos(a) * rz); r.rotation.y = a; g.add(r); } }
  else { aro(.02, 0); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * Math.PI; g.add(pieza(new THREE.ConeGeometry(.006, .03, 6), met, [Math.sin(a) * rx, .024, Math.cos(a) * rz])); } }
  return g;
}
/** Broche o insignia redonda (Mano del Rey, cabezas de lobo, soles…). */
export function broche(color = '#d9a63e', r = .02, piedra) { return grupo(pieza(cil(r, r * 1.08, .008, 20), mt('martillado', color), null, [Math.PI / 2, 0, 0]), pieza(new THREE.TorusGeometry(r, r * .16, 6, 20), mt('martillado', color), [0, 0, .003]), pieza(new THREE.SphereGeometry(r * .5, 10, 8), piedra ? new THREE.MeshPhysicalMaterial({ color: piedra, roughness: .08, clearcoat: 1 }) : mt('martillado', color), [0, 0, .004], null, [1, 1, .6])); }
export function cadena(puntos, { r = .0045, color = '#c9ced4' } = {}) { const c = new THREE.CatmullRomCurve3(puntos), L = c.getLength(), n = Math.max(6, Math.round(L / (r * 3))), g = new THREE.InstancedMesh(new THREE.TorusGeometry(r * 1.2, r * .36, 5, 9), mt('martillado', color), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0); for (let i = 0; i < n; i++) { const t = c.getTangentAt(i / (n - 1)); q.setFromUnitVectors(X, t).multiply(new THREE.Quaternion().setFromAxisAngle(X, i % 2 * 1.57)); m.compose(c.getPointAt(i / (n - 1)), q, new THREE.Vector3(1.35, 1, 1)); g.setMatrixAt(i, m); } return g; }
export function parche() { const s = pieza(new THREE.SphereGeometry(.021, 18, 10, 0, 6.3, 0, 1.15), mt('cuero', '#1c1614', { side: 2 }), null, [Math.PI / 2, 0, 0], [1, .5, .92]); return s; }

/** Escudo de madera con las armas de la casa (o liso en sus colores si no hay blasón aprobado). */
export async function escudo(casa, color = '#5a4632') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 308; const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 256, 308); if (casa) g.drawImage(await imagen(urlEscudo(casa)), 0, 0, 256, 308); else { g.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < 6; i++) g.fillRect(i * 43, 0, 3, 308); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  // con trama por dentro, no solo contorno: así las armas se leen también en la versión ligera de las huestes
  const media = y => { if (y >= .02) return .23; let a = 0, b = 1; for (let i = 0; i < 18; i++) { const t = (a + b) / 2, h = .02 * (1 - t) ** 2 - .4 * t * (1 - t) - .32 * t * t; h > y ? a = t : b = t; } return .23 * (1 - a) ** 2 + .42 * a * (1 - a); }, G = new THREE.PlaneGeometry(1, 1, 16, 20), q = G.attributes.position, u = []; for (let i = 0; i < q.count; i++) { const y = -.32 + (q.getY(i) + .5) * .6, x = q.getX(i) * 2 * media(y); u.push((x + .25) / .5, (y + .32) / .6); q.setXYZ(i, x, y, -x * x * 1.1); } G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.computeVertexNormals();
  const cara = pieza(G, new THREE.MeshStandardMaterial({ map: t, roughness: .62, side: 2 })); cara.userData.armas = t; return grupo(cara, pieza(G.clone(), madera('#4a3625'), [0, 0, -.014], null, [1.04, 1.04, 1]));
}
/** Cascos: capelina de ala ancha, casco con nasal o yelmo cerrado. */
export function yelmo(tipo = 'capelina', color = '#9aa1a8') {
  const m = Object.assign(mt(tipo === 'blanco' ? 'martillado' : 'acero', color), { side: 2 }), g = new THREE.Group(), E = [.106, .125, .125], punta = tipo === 'nasal' ? 1.24 : 1.06, perfil = Array.from({ length: 13 }, (_, i) => { const u = i / 12, a = u * Math.PI / 2; return new THREE.Vector2(Math.max(.002, Math.cos(a) ** (tipo === 'nasal' ? .82 : .92)), Math.sin(a) * (1 + (punta - 1) * u ** 4) - .02); }); g.add(pieza(new THREE.LatheGeometry(perfil, 30), m, [0, 0, 0], null, E));
  // costillas de refuerzo, aro de la frente y remaches: el casco se armaba con cuatro planchas
  const banda = Object.assign(mt('martillado', tipo === 'visera' || tipo === 'blanco' ? color : '#6d6a63'), { side: 2 }), arco = ry => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI, k = Math.sin(a), h = k * (1 + (punta - 1) * k ** 4); return new THREE.Vector3(Math.cos(a) * Math.sin(ry) * E[0] * 1.012, h * E[1] * 1.012, Math.cos(a) * Math.cos(ry) * E[2] * 1.012); })), q = new THREE.TubeGeometry(c, 26, .0052, 5); return pieza(q, banda); }; g.add(arco(0)); if (tipo !== 'capelina') g.add(arco(Math.PI / 2));
  if (tipo === 'capelina') g.add(pieza(new THREE.LatheGeometry([[1, .02], [1.12, -.03], [1.3, -.1], [1.62, -.26], [1.65, -.27], [1.64, -.3], [1.3, -.14], [1, -.05]].map(a => new THREE.Vector2(...a)), 34), m, [0, 0, 0], null, [.105, .11, .124]));
  else {
    g.add(pieza(new THREE.CylinderGeometry(1.02, 1.03, .026, 32, 1, true), banda, [0, .004, 0], null, [E[0] * 1.01, 1, E[2] * 1.01])); const cl = new THREE.SphereGeometry(.0042, 6, 4); for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * Math.PI; g.add(pieza(cl, banda, [Math.sin(a) * E[0] * 1.045, .004, Math.cos(a) * E[2] * 1.045])); }
    const na = new THREE.CylinderGeometry(.0125, .0085, .082, 8, 4); g.add(pieza(na, banda, [0, -.036, E[2] * 1.03], [-.07, 0, 0], [1, 1, .42]));
    if (tipo === 'nasal') { const ma = Object.assign(mt('malla', '#7a7f85'), { side: 2 }), ve = new THREE.CylinderGeometry(1, 1.12, .15, 28, 5, true, .72, 4.85), q = ve.attributes.position; for (let i = 0; i < q.count; i++) { const v = .5 - q.getY(i) / .15; q.setXYZ(i, q.getX(i) * (1 + .05 * v * Math.sin(i * 2.1)), q.getY(i), q.getZ(i) * (1 + .05 * v)); } ve.computeVertexNormals(); g.add(pieza(ve, ma, [0, -.078, -.002], null, [E[0] * .99, 1, E[2] * .985])); /* almófar colgado del aro: tapa nuca y mejillas */ }
    else { const v = new THREE.CylinderGeometry(1, .93, .17, 30, 6, true, .5, 5.28), q = v.attributes.position; for (let i = 0; i < q.count; i++) { const h = .5 - q.getY(i) / .17, d = Math.max(0, q.getZ(i)); q.setX(i, q.getX(i) * (1 - .1 * h * h * d)); q.setZ(i, q.getZ(i) * (1 + .1 * h * d)); } v.computeVertexNormals(); g.add(pieza(v, m, [0, -.09, 0], null, [E[0] * 1.02, 1, E[2] * 1.02])); }
  }
  return g;
}
