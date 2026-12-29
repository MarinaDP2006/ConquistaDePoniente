// Ningún puerto sin barcos: donde el lugar da al mar se fondean cascos hasta completar la flota, cada uno con agua de sobra bajo la quilla y sin tocar a su vecino.
const { sin, cos, hypot: H, atan2, PI } = Math;
export function flota(o, d, minimo = 5) {
  if (d.agua == null) return 0; const ya = (o.naves ?? []).map(n => [n.x, n.z]); let n = ya.length; const hondo = (x, z, ry, L) => { for (const s of [-1, -.5, 0, .5, 1]) for (const w of [-3.4, 0, 3.4]) if (d.alt(x + sin(ry) * s * L + cos(ry) * w, z + cos(ry) * s * L - sin(ry) * w) > d.agua - 2.2) return false; return true; };
  for (let R = 80; R <= 212 && n < minimo; R += 11) for (let i = 0; i < 40 && n < minimo; i++) { const a = i * 2.399 + R, x = sin(a) * R, z = cos(a) * R; if (d.alt(x, z) > d.agua - 2.6 || ya.some(q => H(q[0] - x, q[1] - z) < 27) || (o.col ?? []).some(c => H(c.x - x, c.z - z) < c.r + 15)) continue; let costa = 0; for (let k = 0; k < 8; k++) if (d.alt(x + sin(k * .785) * 48, z + cos(k * .785) * 48) > d.agua) costa++; if (!costa) continue; const ry = atan2(x, z) + (i % 3 - 1) * .5 + PI, tam = i % 4 === 1 ? .62 : i % 4 === 2 ? 1.25 : 1; if (!hondo(x, z, ry, 11 * tam)) continue; o.barco(x, z, ry, { casa: i % 4 === 1 || d.casa === 'trono' ? undefined : d.casa, tam, y: d.agua + .2 }); ya.push([x, z]); n++; }
  return n;
}
