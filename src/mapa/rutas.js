// Por dónde va una columna o una flota. Sale del mapa de siempre: tierra, mar, cordilleras y caminos de geografia.js. Ni un punto puesto a mano.
import { CAMINOS, MONTES, NODOS } from './geografia.js';
import { terrainHeightAtWorld } from './mundo-terreno.js';
import { mapToWorld } from './mundo-vuelo.js';
const K = 8, W = 125, H = 245, N = W * H; let R;
const lejos = (x, y, l) => { let d = 1e9; for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], dx = l[i][0] - ax, dy = l[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return d; };
function rejilla() {
  if (R) return R; const mar = new Uint8Array(N), pie = new Float32Array(N), agua = new Float32Array(N); for (let c = 0; c < N; c++) mar[c] = esMar((c % W + .5) * K, ((c / W | 0) + .5) * K) ? 1 : 0;
  for (let c = 0; c < N; c++) { const i = c % W, j = c / W | 0; if (mar[c]) { let t = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const q = c + x + y * W; if (i + x >= 0 && i + x < W && q >= 0 && q < N && !mar[q]) t++; } agua[c] = 1 + t * .9; continue; } const x = (i + .5) * K, y = (j + .5) * K; let k = 2.6; if (CAMINOS.some(([, l]) => lejos(x, y, l) < K)) k = 1; else for (const [l, an] of MONTES) if (lejos(x, y, l) < an * .7) k = 9; pie[c] = k; }
  // una dársena sin salida en esta cuadrícula no es mar: las flotas parten siempre de aguas que llevan a alguna parte
  const de = new Int32Array(N).fill(-1); let mayor = -1, n = 0; for (let c = 0; c < N; c++) { if (!mar[c] || de[c] >= 0) continue; const l = [c]; de[c] = c; for (let k = 0; k < l.length; k++) { const q = l[k], i = q % W; for (const [v, s] of [[q - 1, i > 0], [q + 1, i < W - 1], [q - W, q >= W], [q + W, q < N - W]]) if (s && mar[v] && de[v] < 0) { de[v] = c; l.push(v); } } if (l.length > n) { n = l.length; mayor = c; } } for (let c = 0; c < N; c++) if (mar[c] && de[c] !== mayor) agua[c] = 0;
  return R = { mar, pie, agua };
}
const celda = (x, y) => Math.max(0, Math.min(W - 1, x / K | 0)) + Math.max(0, Math.min(H - 1, y / K | 0)) * W, hechas = new Map();
const cerca = (x, y, vale, tope = 14) => { const i = x / K | 0, j = y / K | 0; let m = -1, d = 1e9; for (let b = -tope; b <= tope; b++) for (let a = -tope; a <= tope; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H || !vale(u + v * W)) continue; const q = Math.hypot((u + .5) * K - x, (v + .5) * K - y); if (q < d) { d = q; m = u + v * W; } } return m; };
/** Mar o tierra de verdad en ese punto del mapa, contando el terreno propio de cada lugar. */
export const esMar = (x, y) => { const p = mapToWorld(x, y), h = terrainHeightAtWorld(p.x, p.z); return h == null || h < -5; };
/* lejos de la costa manda la cuadrícula; solo en la orilla se pregunta al terreno, que es lo caro */
const vale = (p, naval) => { const g = R?.mar, i = p[0] / K | 0, j = p[1] / K | 0; if (g && i > 0 && j > 0 && i < W - 1 && j < H - 1) { const c = i + j * W; let s = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) s += g[c + x + y * W]; if (!s || s === 9) return !!s === naval; } return esMar(p[0], p[1]) === naval; };
/** Puntos del mundo, en metros, de `a` a `b` (ids de lugar). `null` si no se puede llegar así. */
export function ruta(a, b, naval = false) {
  const k = a + '>' + b + (naval ? '~' : ''); if (hechas.has(k)) return hechas.get(k); const A = NODOS.find(n => n.id === a), B = NODOS.find(n => n.id === b), r = A && B ? busca(A, B, naval) : null; hechas.set(k, r); return r;
}
function busca(A, B, naval) {
  const g = rejilla(), co = naval ? g.agua : g.pie, si = c => co[c] > 0, s = naval ? cerca(A.x, A.y, si, 8) : si(celda(A.x, A.y)) ? celda(A.x, A.y) : cerca(A.x, A.y, si, 2), t = naval ? cerca(B.x, B.y, si, 8) : si(celda(B.x, B.y)) ? celda(B.x, B.y) : cerca(B.x, B.y, si, 2); if (s < 0 || t < 0 || s === t) return null;
  const G = new Float32Array(N).fill(Infinity), P = new Int32Array(N).fill(-1), pila = [[0, s]], tx = t % W, ty = t / W | 0; G[s] = 0; const mete = e => { let i = pila.push(e) - 1; while (i) { const p = i - 1 >> 1; if (pila[p][0] <= e[0]) break; pila[i] = pila[p]; i = p; } pila[i] = e; }, saca = () => { const r = pila[0], e = pila.pop(); if (pila.length) { let i = 0; for (;;) { let h = i * 2 + 1; if (h >= pila.length) break; if (h + 1 < pila.length && pila[h + 1][0] < pila[h][0]) h++; if (pila[h][0] >= e[0]) break; pila[i] = pila[h]; i = h; } pila[i] = e; } return r; };
  while (pila.length) { const [, c] = saca(); if (c === t) break; const i = c % W, j = c / W | 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { if (!x && !y || i + x < 0 || i + x >= W || j + y < 0 || j + y >= H) continue; const q = c + x + y * W; if (!si(q) || x && y && (!si(c + x) || !si(c + y * W))) continue; const v = G[c] + Math.hypot(x, y) * (co[c] + co[q]) / 2; if (v < G[q] - 1e-4) { G[q] = v; P[q] = c; mete([v + Math.hypot(i + x - tx, j + y - ty), q]); } } }
  if (P[t] < 0) return null; let l = []; for (let c = t; c >= 0; c = P[c]) l.push([(c % W + .5) * K, ((c / W | 0) + .5) * K]); l.reverse(); if (!naval) { l[0] = [A.x, A.y]; l[l.length - 1] = [B.x, B.y]; }
  for (let v = 0; v < 3; v++) { const q = [l[0]]; for (let i = 0; i + 1 < l.length; i++) { const [ax, ay] = l[i], [bx, by] = l[i + 1], u = [ax * .75 + bx * .25, ay * .75 + by * .25], w = [ax * .25 + bx * .75, ay * .25 + by * .75]; q.push(vale(u, naval) ? u : l[i], vale(w, naval) ? w : l[i + 1]); } q.push(l.at(-1)); l = q.filter((p, i) => !i || p[0] !== q[i - 1][0] || p[1] !== q[i - 1][1]); }
  const p = l.map(([x, y]) => { const q = mapToWorld(x, y); return [q.x, q.z]; }), d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, d, L: d.at(-1) };
}
/** Punto y rumbo a `u` metros del comienzo. */
export function en(r, u) { u = Math.max(0, Math.min(r.L, u)); let a = 0, b = r.d.length - 1; while (b - a > 1) { const m = a + b >> 1; r.d[m] <= u ? a = m : b = m; } const [ax, az] = r.p[a], [bx, bz] = r.p[b], k = (u - r.d[a]) / (r.d[b] - r.d[a] || 1); return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, r: Math.atan2(bx - ax, bz - az) }; }
