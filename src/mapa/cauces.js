// Por dónde corre cada río. Manda el trazado del atlas, pero ninguno pasa por encima de una fortaleza: la rodea pegado a sus muros, como el foso que es.
import * as THREE from 'three';
import { RIOS, NODOS } from './geografia.js';
import { mapToWorld } from './mundo-vuelo.js';
/** Radio de una plaza con sus casas, en metros. */
const PLAZA = 250, PASO = 50, corto = a => Math.atan2(Math.sin(a), Math.cos(a));
export const medioAncho = w => Math.max(12, w * 50);
function traza(puntos, r, plazas, citas) {
  const c = new THREE.CatmullRomCurve3(puntos.map(([x, y]) => { const q = mapToWorld(x, y); return new THREE.Vector3(q.x, 0, q.z); })), n = Math.ceil(c.getLength() / PASO), fino = c.getSpacedPoints(n), cerca = plazas.filter(q => fino.some(p => Math.hypot(p.x - q.x, p.z - q.z) < PLAZA + r));
  let l = fino.map((p, i) => ({ x: p.x, z: p.z, fijo: i % 10 === 0 || i === n }));
  for (const q of cerca) {
    const R = PLAZA + r, den = p => Math.hypot(p.x - q.x, p.z - q.z) < R, a = l.findIndex(den), b = l.findLastIndex(den); if (a < 0) continue; const ang = p => Math.atan2(p.x - q.x, p.z - q.z), pega = t => ({ x: q.x + Math.sin(t) * R, z: q.z + Math.cos(t) * R, fijo: true });
    const arco = (t, g) => { const k = Math.max(1, Math.ceil(Math.abs(g) * R / 60)); return Array.from({ length: k + 1 }, (_, i) => pega(t + g * i / k)); }; let medio;
    if (a > 0 && b < l.length - 1) { // pasa de largo: por el lado que ya llevaba
      const t = ang(l[a - 1]), u = ang(l[b + 1]), m = l.slice(a, b + 1).reduce((x, y) => Math.hypot(x.x - q.x, x.z - q.z) < Math.hypot(y.x - q.x, y.z - q.z) ? x : y); let g = corto(u - t); const k = corto(ang(m) - t); if (Math.hypot(m.x - q.x, m.z - q.z) > 15 && k * g < 0) g -= Math.sign(g) * 2 * Math.PI; medio = arco(t, g); (citas[q.id] ??= []).push(t + g / 2);
    } else { // nace o muere aquí: sigue por el foso hasta dar con el otro río, si lo hay
      const fin = a > 0, t = ang(fin ? l[a - 1] : l[Math.min(l.length - 1, b + 1)]), o = citas[q.id]?.map(x => corto(x - t)).sort((x, y) => Math.abs(x) - Math.abs(y))[0] ?? 0; medio = arco(t, o); if (!fin) medio.reverse();
    }
    l = [...l.slice(0, a), ...medio, ...l.slice(b + 1)];
    for (const p of l) if (Math.hypot(p.x - q.x, p.z - q.z) < R + 500) p.fijo = true;
    for (let v = 0; v < 6; v++) for (let i = 1; i < l.length - 1; i++) { const p = l[i], d = Math.hypot(p.x - q.x, p.z - q.z); if (d > R + 400) continue; p.x = (l[i - 1].x + p.x * 2 + l[i + 1].x) / 4; p.z = (l[i - 1].z + p.z * 2 + l[i + 1].z) / 4; const e = Math.hypot(p.x - q.x, p.z - q.z); if (e < R) { p.x = q.x + (p.x - q.x) * R / e; p.z = q.z + (p.z - q.z) * R / e; } }
  }
  return l.filter(p => p.fijo).map(({ x, z }) => ({ x, z }));
}
let TODOS;
/** Cada río: su nombre, la mitad de su ancho y los puntos del eje, en metros. */
export function cauces() {
  if (TODOS) return TODOS; const plazas = NODOS.filter(n => n.zona).map(n => ({ id: n.id, ...mapToWorld(n.x, n.y) })), citas = {}, muere = ([, p]) => plazas.some(q => [p[0], p.at(-1)].some(e => { const w = mapToWorld(e[0], e[1]); return Math.hypot(w.x - q.x, w.z - q.z) < PLAZA + 200; }));
  const l = RIOS.map((r, i) => ({ r, i })).filter(({ r }) => r[1]?.length > 1).sort((a, b) => muere(a.r) - muere(b.r)).map(({ r: [nombre, p, w], i }) => ({ i, nombre, r: medioAncho(w), l: traza(p, medioAncho(w), plazas, citas) })); return TODOS = l.sort((a, b) => a.i - b.i);
}
