// Lo que se ve, estorba. Cada pieza de obra deja un bulto con la forma que tiene a la altura del cuerpo, salvo que ya haya otro que lo cubra: así nadie atraviesa contrafuertes, postes, carros ni setos.
const BLANDO = new Set(['fronda', 'flor', 'naranja', 'vidrio']), REDONDO = /Cylinder|Cone|Sphere|sahedron/, BAJO = .35, ALTO = 1.65, HUECO = .6; // por menos de 60 cm no cabe nadie: no merece dos bultos
/** Los lados del polígono que quedan entre dos alturas. */
const corta = (l, y, arriba) => { const r = []; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], da = arriba ? y - a[1] : a[1] - y, db = arriba ? y - b[1] : b[1] - y; if (da >= 0) r.push(a); if (da * db < 0) { const t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]); } } return r; };
/** Parte una lista de tramos [u0, u1, w0, w1] allí donde se puede pasar. */
const parte = (l, k, n) => { if (!n) return [l]; l.sort((a, b) => a[k] - b[k]); const g = []; let u = -1e9, q; for (const t of l) { if (t[k] > u + HUECO) g.push(q = []); q.push(t); u = Math.max(u, t[k + 1]); } return g.flatMap(q => parte(q, 2 - k, n - 1)); };
export function apunta(l, mat, tipo, g, ry, gira, alt) {
  if (BLANDO.has(mat)) return; const p = g.attributes.position.array; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, s = alt(x, z); if (Math.max(x1 - x0, z1 - z0) < .09 || y0 > s + ALTO || y1 < s + BAJO) return; const c = Math.cos(ry), e = Math.sin(ry), a = Math.max(y0, s + BAJO), b = Math.min(y1, s + ALTO), T = []; let R = 0;
  for (let i = 0; i < p.length; i += 9) { let q = [[p[i], p[i + 1], p[i + 2]], [p[i + 3], p[i + 4], p[i + 5]], [p[i + 6], p[i + 7], p[i + 8]]]; if (q.every(v => v[1] > b) || q.every(v => v[1] < a)) continue; q = corta(corta(q, a, false), b, true); if (!q.length) continue; const t = [1e9, -1e9, 1e9, -1e9]; for (const v of q) { const X = v[0] - x, Z = v[2] - z, u = X * c - Z * e, w = X * e + Z * c; t[0] = Math.min(t[0], u); t[1] = Math.max(t[1], u); t[2] = Math.min(t[2], w); t[3] = Math.max(t[3], w); R = Math.max(R, Math.hypot(X, Z)); } T.push(t); }
  if (!T.length) return; if (REDONDO.test(tipo) && !gira && Math.abs(x1 - x0 - z1 + z0) < .1 * (x1 - x0)) { if (R > .04) l.push({ x, z, rad: R, r: R, y0, y1, a, b }); return; }
  for (const q of parte(T, 0, 3)) { const u0 = Math.min(...q.map(t => t[0])), u1 = Math.max(...q.map(t => t[1])), w0 = Math.min(...q.map(t => t[2])), w1 = Math.max(...q.map(t => t[3])), mengua = v => Math.max(.02, v / 2 - Math.min(.03, v * .1)), hx = mengua(u1 - u0), hz = mengua(w1 - w0), u = (u0 + u1) / 2, w = (w0 + w1) / 2; if (Math.max(hx, hz) > .04) l.push({ x: x + u * c + w * e, z: z - u * e + w * c, hx, hz, c, s: e, r: Math.hypot(hx, hz), y0, y1, a, b }); }
}
const dentro = (c, x, z, m) => { const a = x - c.x, b = z - c.z; return c.rad ? Math.hypot(a, b) < c.rad + m : Math.abs(a * c.c - b * c.s) < c.hx + m && Math.abs(a * c.s + b * c.c) < c.hz + m; };
/** Pasa a la obra los bultos que faltaban. Devuelve cuántos. */
export function cuaja(o) {
  const l = o.bultos ?? []; if (!l.length) return 0; o.bultos = []; o.indexa(); let n = 0;
  for (const q of l.sort((a, b) => b.r - a.r)) { const pts = []; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const u = i * (q.hx ?? q.rad * (j ? .7 : 1)), w = j * (q.hz ?? q.rad * (i ? .7 : 1)); pts.push(q.rad ? [q.x + u, q.z + w] : [q.x + u * q.c + w * q.s, q.z - u * q.s + w * q.c]); }
    if (pts.every(([x, z]) => o.cerca(x, z).some(c => c.y0 <= q.a + .1 && c.y1 >= q.b - .25 && dentro(c, x, z, .05)))) continue; const { a, b, ...c } = q; c.tipo = 'bulto'; o.col.push(c); o.anota(c); n++; }
  return n;
}
