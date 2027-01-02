// Movimiento grabado: las animaciones de `models/gente.glb` (Universal Animation Library, CC0) en los ángulos con los que se mueve nuestra gente.
// Se leen una vez y se guardan en tablas: cada persona solo mira en qué momento del ciclo está, así que cien cuestan lo que cien cuentas.
import * as THREE from 'three';
import { traeModelo, Mezcla } from '../mundo/modelo.js';
const M = await traeModelo('models/gente.glb'), NODO = Object.fromEntries(M.huesos.map(h => [h.k, Object.assign(new THREE.Object3D(), { name: h.k })])), P0 = {}, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), E = new THREE.Euler(), AB = new THREE.Vector3(0, -1, 0);
for (const { k, padre, p } of M.huesos) P0[k] = V().fromArray(p).add(padre ? P0[padre] : V()); const mira = (a, b) => Q().setFromUnitVectors(P0[b].clone().sub(P0[a]).normalize(), AB);
// qué se guarda de cada hueso: tres ángulos por entrada, en el orden en que los pide `gira` y `brazo`
const CANAL = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', ...['Left', 'Right'].flatMap(n => ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map(x => n + x))], I = Object.fromEntries(CANAL.map((k, i) => [k, i * 3])), ANCHO = CANAL.length * 3 + 2, CAD = ANCHO - 2, EJES = {};
for (const n of ['Left', 'Right']) EJES[n] = { D: mira(n + 'Arm', n + 'ForeArm'), F: mira(n + 'ForeArm', n + 'Hand') };
const cerca = (a, b) => a + Math.round((b - a) / (2 * Math.PI)) * 2 * Math.PI;
function tabla(c) {
  const N = Math.max(2, Math.round(c.dura * 30)), T = new Float32Array((N + 1) * ANCHO), m = new Mezcla(NODO), q = Q(); const giro = {}; let ant = null;
  for (let i = 0; i <= N; i++) { c.suma(m.vacia(), i / N, 1); m.aplica(); const fila = i * ANCHO; for (const k of CANAL) {
    const n = k.startsWith('Left') ? 'Left' : 'Right', l = k.startsWith('Left') ? 1 : -1; q.copy(NODO[k].quaternion); let lado = 1; if (/(Leg|Foot|ToeBase)$/.test(k) && !k.endsWith('UpLeg')) { /* bisagra: solo cuenta lo que dobla */ T[fila + I[k]] = 2 * Math.atan2(q.x * Math.sign(q.w || 1), Math.abs(q.w)); continue; }
    if (k.endsWith('ForeArm')) { /* el codo dice hacia dónde va el antebrazo; lo que gira sobre sí mismo se lo lleva la mano */ const { D, F } = EJES[n], e = q.clone().premultiply(D).multiply(F.clone().invert()), d = AB.clone().applyQuaternion(e); E.set(Math.atan2(-d.z, -d.y), 0, Math.asin(THREE.MathUtils.clamp(d.x, -1, 1)), 'YXZ'); q.setFromEuler(E); giro[n] = F.clone().invert().multiply(q.clone().invert()).multiply(e).multiply(F); const j = fila + I[k]; T[j] = ant != null ? cerca(E.x, T[j - ANCHO]) : E.x; T[j + 2] = E.z * l; continue; } else if (k.endsWith('Arm')) { q.multiply(EJES[n].D.clone().invert()); lado = l; } else if (k.endsWith('Hand')) { q.premultiply(giro[n]); lado = l; }
    E.setFromQuaternion(q, 'YXZ'); let x = E.x, y = E.y, z = E.z; const j = fila + I[k]; if (ant != null) { /* el mismo giro tiene dos juegos de ángulos: el que sigue al de antes, para poder mezclar sin volteretas */ const a = [T[j - ANCHO], T[j - ANCHO + 1] * lado, T[j - ANCHO + 2] * lado], u = [[x, y, z], [Math.PI - x, y + Math.PI, z + Math.PI]].map(s => s.map((v, h) => cerca(v, a[h]))), d = s => s.reduce((e, v, h) => e + Math.abs(v - a[h]), 0); [x, y, z] = d(u[0]) <= d(u[1]) ? u[0] : u[1]; }
    T[j] = x; T[j + 1] = y * lado; T[j + 2] = z * lado; }
    T[fila + CAD] = NODO.Hips.position.y - P0.Hips.y; T[fila + CAD + 1] = NODO.Hips.position.z - P0.Hips.z; ant = i; }
  return { N, T, dura: c.dura, ...c.extra };
}
export const GRABADO = Object.fromEntries(Object.entries(M.clips).map(([k, c]) => [k, tabla(c)]));
/** El ángulo `e` (0 x, 1 y, 2 z) del hueso `k` en el momento `f` (0..1) de la animación. */
export const angulo = (g, k, e, f) => { const x = f * g.N, i = Math.min(g.N - 1, x | 0), j = i * ANCHO + I[k] + e, a = g.T[j]; return a + (g.T[j + ANCHO] - a) * (x - i); };
export const cadera = (g, f, e = 0) => { const x = f * g.N, i = Math.min(g.N - 1, x | 0), j = i * ANCHO + CAD + e, a = g.T[j]; return a + (g.T[j + ANCHO] - a) * (x - i); };
/** Lo que rueda el pie al apoyar: del talón a la bola del dedo gordo, en metros que el tobillo se adelanta. */
export const rueda = pie => (pie > 0 ? .13 : -.05) * (1 - Math.cos(pie)) + .08 * Math.sin(pie);
// de cada modo de andar: dónde cae el centro de la pisada respecto a la cadera (el cuerpo va algo por delante) y cuánto abarca, en largos de pierna
const MU = P0.LeftUpLeg.distanceTo(P0.LeftLeg), ES = P0.LeftLeg.distanceTo(P0.LeftFoot);
for (const g of Object.values(GRABADO)) if (g.metros) { let n = 0, sz = 0, sw = 0, sww = 0, szw = 0; for (let i = 0; i <= 20; i++) { const u = i / 20, f = u * g.apoyo, m = angulo(g, 'Hips', 0, f) + angulo(g, 'LeftUpLeg', 0, f), r = m + angulo(g, 'LeftLeg', 0, f), pie = r + angulo(g, 'LeftFoot', 0, f), z = -(MU * Math.sin(m) + ES * Math.sin(r)) - rueda(pie), w = 1 - 2 * u; n++; sz += z; sw += w; sww += w * w; szw += z * w; } g.abarca = (szw - sz * sw / n) / (sww - sw * sw / n) / (MU + ES); g.centro = (sz - g.abarca * (MU + ES) * sw) / n / (MU + ES); }
/** Una animación como postura de clips.js: se mezcla, entra y sale como todas las demás. */
export function postura(nom, { dura, sin = [] } = {}) {
  const g = GRABADO[nom], T = dura ?? g.dura, t3 = (k, f) => [angulo(g, k, 0, f), angulo(g, k, 1, f), angulo(g, k, 2, f)];
  return t => { const f = (t / T % 1 + 1) % 1, o = { L: [t3('LeftArm', f), t3('LeftForeArm', f), t3('LeftHand', f)], R: [t3('RightArm', f), t3('RightForeArm', f), t3('RightHand', f)], tronco: [0, 1, 2].map(e => angulo(g, 'Spine', e, f) + angulo(g, 'Spine1', e, f) + angulo(g, 'Spine2', e, f)), cabeza: [angulo(g, 'Neck', 0, f) + angulo(g, 'Head', 0, f), angulo(g, 'Neck', 1, f) + angulo(g, 'Head', 1, f)], hombros: [angulo(g, 'LeftShoulder', 2, f), angulo(g, 'RightShoulder', 2, f)] };
    if (!sin.includes('piernas')) { o.cadera = t3('Hips', f); o.baja = -cadera(g, f); o.P = Object.fromEntries(['Left', 'Right'].map(n => [n[0], [angulo(g, n + 'UpLeg', 0, f), angulo(g, n + 'Leg', 0, f), angulo(g, n + 'Foot', 0, f), angulo(g, n + 'UpLeg', 1, f), angulo(g, n + 'UpLeg', 2, f)]])); } for (const k of sin) delete o[k]; return o; };
}
