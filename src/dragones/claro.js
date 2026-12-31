// Dónde cabe un dragón. No basta con que quepa la barriga: cuentan las alas plegadas, la cola y el vuelo de las alas al frenar.
import { MathUtils } from 'three';
/** Medidas reales en metros: `a` alas plegadas, `c` cola, `v` punta de ala al frenar. */
export const HUECO = { drogon: { a: 16, c: 28, v: 28 }, syrax: { a: 11, c: 21, v: 19 }, caraxes: { a: 15, c: 33, v: 21 }, canibal: { a: 20, c: 41, v: 38 } };
const { sin, cos, abs, max, PI } = Math, DE = { a: 14, c: 28, v: 24 };
export const hueco = id => HUECO[id] ?? DE;
/** ¿Tropieza la cola, mirando hacia `r`? */
export function cola(z, id, x, k, y, r) { const { a, c } = hueco(id); for (let l = a * .6; l <= c; l += 3) for (const q of [-1.6, 1.6]) if (z.obra.dentro(x - sin(r) * l + cos(r) * q, k - cos(r) * l - sin(r) * q, y + 2)) return true; return false; }
/** Lo que cuesta posarse en (x, k) mirando hacia `r`: cuanto más llano y despejado, menos. Infinito si algo atravesaría una pared. */
export function cabe(z, id, x, k, r) {
  const { a, v } = hueco(id), y = z.terr.y(x, k), agua = z.d.agua ?? -1e9; if (y < agua + .6 || z.techado?.(x, k) || z.obra.dentro(x, k, y + .8)) return Infinity; let d = 0;
  for (const [q, n, h, t] of [[3.5, 8, .8, 3.4], [7.5, 12, .8, 3.4], [a * .75, 16, 2.2, 6], [a, 20, 2.2, 7]]) for (let i = 0; i < n; i++) { const X = x + sin(i * 2 * PI / n) * q, Z = k + cos(i * 2 * PI / n) * q, e = z.terr.y(X, Z), s = abs(max(e, agua) - y); if (s > t || z.obra.dentro(X, Z, max(e, y) + h)) return Infinity; if (q < 8) d = max(d, s); }
  for (let i = 0; i < 18; i++) { const X = x + sin(i * PI / 9) * v, Z = k + cos(i * PI / 9) * v; if (z.suelo(X, Z, 1e4, 0) > y + 9) return Infinity; }
  return cola(z, id, x, k, y, r) ? Infinity : d * 2;
}
const VIENTOS = ['al norte', 'al nordeste', 'al este', 'al sudeste', 'al sur', 'al sudoeste', 'al oeste', 'al noroeste'];
/** El raso más cercano donde sí cabe, para decirle a quien llama por dónde salir: { x, z, d, por }. */
export function raso(z, id, p, tope = 210) { for (let r = 14; r < tope; r += 9) { const n = Math.ceil(r * 2 * PI / 13); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, x = p.x + sin(a) * r, k = p.z + cos(a) * r; if (Math.hypot(x, k) < 215 && cabe(z, id, x, k, a + PI) < Infinity) return { x, z: k, d: Math.round(r), por: VIENTOS[MathUtils.euclideanModulo(Math.round((PI - a) / PI * 4), 8)] }; } } return null; }
