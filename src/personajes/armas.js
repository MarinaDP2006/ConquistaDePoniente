// Armas, coronas y objetos personales. Origen en la empuñadura; el filo o el asta suben por +Y.
import * as THREE from 'three';
import { materia, imagen, urlEscudo } from '../cliente/nucleo/texturas.js';
const mt = (tela, color, o = {}) => { const m = ['acero', 'martillado', 'escamas'].includes(tela); return new THREE.MeshStandardMaterial({ ...materia(tela, { tam: 256 }), color, roughness: 1, metalness: m ? 1 : 0, ...o }); };
const acero = () => mt('acero', '#c9ced4'), oro = () => mt('martillado', '#d9a63e'), cuero = c => mt('cuero', c ?? '#3a2419'), madera = c => mt('cuero', c ?? '#5a3d26', { roughness: .9 });
const pieza = (g, m, p, r, s) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); return o; };
const grupo = (...o) => { const g = new THREE.Group(); g.add(...o.filter(Boolean)); return g; };
const cil = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
/** Hoja de sección romboidal con punta y acanaladura. */
function hoja(l, w, e, punta = .12) {
  const p = [], n = 12; for (let i = 0; i <= n; i++) { const s = i / n, k = s > 1 - punta ? Math.sqrt(Math.max(0, (1 - s) / punta)) : 1 - .22 * s, y = s * l; p.push([y, w * .5 * k, e * .5 * (k * .7 + .3 * k)]); }
  const v = [], ix = []; for (const [y, a, b] of p) v.push(a, y, 0, 0, y, b, -a, y, 0, 0, y, -b);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const A = i * 4 + k, B = i * 4 + (k + 1) % 4; ix.push(A, B, A + 4, B, B + 4, A + 4); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); const u = []; const q = g.attributes.position; for (let i = 0; i < q.count; i++) u.push(q.getX(i) * 4, q.getY(i) * 2); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
}
export function espada({ l = .84, w = .05, puno = .13, color = '#b9bfc6', guarda = '#8d9096', pomo = 'disco', guardaL = .2, cuero: cu = '#2c1c14', piedra, vaina, valyrio } = {}) {
  const g = new THREE.Group(), mg = mt('martillado', guarda), a = mt('acero', valyrio ? '#565d68' : color);
  if (vaina) { g.add(pieza(cil(w * .62, w * .42, l * .96, 10), cuero(vaina), [0, l * .48 + puno / 2, 0], null, [1, 1, .42]), pieza(cil(w * .66, w * .66, .05, 10), mg, [0, puno / 2 + .03, 0], null, [1, 1, .5]), pieza(cil(w * .46, w * .2, .07, 10), mg, [0, l * .96 + puno / 2, 0], null, [1, 1, .5])); }
  else g.add(pieza(hoja(l, w, .012), a, [0, puno / 2, 0]));
  g.add(pieza(cil(.0135, .0125, puno, 10), cuero(cu)), pieza(new THREE.BoxGeometry(guardaL, .018, .024), mg, [0, puno / 2, 0]), pieza(new THREE.SphereGeometry(.015, 8, 6), mg, [guardaL / 2, puno / 2, 0]), pieza(new THREE.SphereGeometry(.015, 8, 6), mg, [-guardaL / 2, puno / 2, 0]));
  const y = -puno / 2 - .014;
  if (pomo === 'lobo') g.add(pieza(new THREE.SphereGeometry(.024, 12, 10), mt('martillado', '#e8e6df'), [0, y, 0], null, [.85, 1, 1.1]), pieza(new THREE.ConeGeometry(.011, .034, 8), mt('martillado', '#e8e6df'), [0, y - .006, .028], [1.7, 0, 0]), ...[-1, 1].map(s => pieza(new THREE.ConeGeometry(.007, .02, 6), mt('martillado', '#e8e6df'), [s * .013, y + .02, -.006])));
  else if (pomo === 'leon') g.add(pieza(new THREE.SphereGeometry(.026, 14, 10), oro(), [0, y, 0]), pieza(new THREE.TorusGeometry(.022, .009, 7, 14), oro(), [0, y, .004]));
  else g.add(pieza(cil(.024, .024, .02, 18), mg, [0, y, 0], [Math.PI / 2, 0, 0]));
  if (piedra) g.add(...[-1, 1].map(s => pieza(new THREE.SphereGeometry(.011, 12, 8), new THREE.MeshPhysicalMaterial({ color: piedra, roughness: .1, clearcoat: 1, emissive: piedra, emissiveIntensity: .15 }), [0, y, s * .011])));
  return g;
}
export function martillo() {
  const h = mt('martillado', '#6d7075'), g = grupo(pieza(cil(.017, .019, 1.15, 12), madera('#3a281b'), [0, .3, 0]), pieza(new THREE.BoxGeometry(.24, .115, .115), h, [0, .86, 0]), pieza(new THREE.BoxGeometry(.045, .14, .14), h, [.135, .86, 0]), pieza(new THREE.ConeGeometry(.055, .2, 4), h, [-.21, .86, 0], [0, 0, Math.PI / 2]), pieza(new THREE.ConeGeometry(.024, .16, 6), h, [0, .99, 0]));
  for (const y of [-.24, -.1, .06, .6]) g.add(pieza(cil(.024, .024, .03, 12), oro(), [0, y, 0])); return g;
}
export function lanza({ l = 2.15, punta = '#d8c07a' } = {}) { return grupo(pieza(cil(.0145, .0165, l, 12), madera('#7a5327'), [0, .1, 0]), pieza(hoja(.3, .062, .02, .75), mt('acero', '#cfd3d6'), [0, .1 + l / 2, 0]), pieza(cil(.022, .016, .09, 12), mt('martillado', punta), [0, .08 + l / 2, 0]), pieza(new THREE.ConeGeometry(.018, .1, 8), mt('martillado', punta), [0, .1 - l / 2 - .04, 0], [Math.PI, 0, 0])); }
export function hacha() { const s = new THREE.Shape(); s.moveTo(0, .035); s.quadraticCurveTo(.07, .03, .13, .1); s.quadraticCurveTo(.16, 0, .13, -.12); s.quadraticCurveTo(.07, -.035, 0, -.035); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .008, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 1 }); return grupo(pieza(cil(.013, .015, .56, 10), madera('#4a3323'), [0, .1, 0]), pieza(g, acero(), [0, .33, -.004]), pieza(cil(.02, .02, .08, 10), mt('acero', '#8a8f95'), [0, .33, 0])); }
export function daga(o = {}) { return espada({ l: .24, w: .032, puno: .095, guardaL: .09, ...o }); }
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
  return grupo(pieza(G, new THREE.MeshStandardMaterial({ map: t, roughness: .62, side: 2 })), pieza(G.clone(), madera('#4a3625'), [0, 0, -.014], null, [1.04, 1.04, 1]));
}
/** Cascos: capelina de ala ancha, casco con nasal o yelmo cerrado. */
export function yelmo(tipo = 'capelina', color = '#9aa1a8') {
  const m = Object.assign(mt(tipo === 'blanco' ? 'martillado' : 'acero', color), { side: 2 }), cop = new THREE.SphereGeometry(1, 26, 12, 0, 6.29, 0, 1.62), g = new THREE.Group(); g.add(pieza(cop, m, [0, 0, 0], null, [.106, .125, .125]));
  if (tipo === 'capelina') g.add(pieza(new THREE.LatheGeometry([[1, 0], [1.3, -.1], [1.62, -.26], [1.64, -.29], [1.3, -.14], [1, -.05]].map(a => new THREE.Vector2(...a)), 30), m, [0, 0, 0], null, [.105, .11, .124]));
  else { g.add(pieza(new THREE.TorusGeometry(1, .06, 6, 30), m, [0, -.004, 0], [Math.PI / 2, 0, 0], [.107, .126, .1]), pieza(new THREE.BoxGeometry(.018, .085, .008), m, [0, -.045, .124])); if (tipo !== 'nasal') g.add(pieza(new THREE.CylinderGeometry(1, 1.02, .16, 26, 1, true, .62, 5.04), m, [0, -.085, 0], null, [.107, 1, .124])); }
  return g;
}
