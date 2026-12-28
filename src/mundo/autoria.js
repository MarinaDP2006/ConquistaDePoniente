// Metadatos de cada lugar para física, navegación e IA: qué es sólido, dónde no se vuela, dónde se posa un dragón y dónde se refugia la gente.
// Son datos, no comportamiento. Los identificadores salen de la posición: no cambian aunque se añadan piezas. Contrato en docs/autoria-escenas.md
/** Vectores fuera, números redondos dentro. */
const plano_ = v => v?.isVector3 ? punto(v) : Array.isArray(v) ? v.map(plano_) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plano_(x)])) : typeof v === 'number' ? red(v) : v;
const H = Math.hypot, red = v => Math.round(v * 100) / 100, punto = p => ({ x: red(p.x), y: red(p.y), z: red(p.z) });
/** Collider → descripción estable y serializable. */
const solido = c => ({ id: c.id, tipo: c.tipo, forma: c.rad ? 'cilindro' : 'caja', x: red(c.x), z: red(c.z), y0: red(c.y0), y1: red(c.y1), ...(c.rad ? { radio: red(c.rad) } : { hx: red(c.hx), hz: red(c.hz), ry: red(Math.atan2(c.s, c.c)) }) });
/** Claros llanos y sin obra donde cabe un dragón posado, repartidos alrededor de la entrada. */
function claros(z, n = 5, R = 9) {
  const o = z.obra, [ix, iz] = z.d.inicio, agua = z.d.agua ?? -1e9, l = []; for (let i = 0; i < 900 && l.length < n; i++) { const r = 24 + 6 * Math.sqrt(i), a = i * 2.399963, x = ix * .6 + Math.sin(a) * r, k = iz * .6 + Math.cos(a) * r; if (H(x, k) > 205) continue; const y = z.terr.y(x, k); if (z.techado?.(x, k) || y < agua + 1 || l.some(q => H(q.p.x - x, q.p.z - k) < 40)) continue; let ok = true; for (let j = 0; j < 14 && ok; j++) for (const q of [R * .5, R]) { const X = x + Math.sin(j * .4488) * q, Z = k + Math.cos(j * .4488) * q, h = z.terr.y(X, Z); if (Math.abs(h - y) > 1.8 || h < agua + .6 || o.dentro(X, Z, h)) { ok = false; break; } } if (ok) l.push({ id: `${z.id}:aterrizaje:${Math.round(x)},${Math.round(k)}`, p: punto({ x, y, z: k }), r: R }); } return l;
}
/** Ronda en el aire alrededor de la repisa o del claro, siempre por encima del monte y de los tejados: el tramo entre dos puntos también está libre. */
function ronda(z, c, R) {
  const cima = (x, k) => { let h = Math.max(z.d.agua ?? -1e9, (z.d.monte ?? z.d.alt).call(z.d, x, k)); for (const q of z.obra.cerca(x, k)) if (q.y1 > h) h = q.y1; return h; }, n = 8, f = i => { const a = i / n * Math.PI * 2; let x = c.x + Math.sin(a) * R, k = c.z + Math.cos(a) * R; const m = H(x, k); if (m > 195) { x *= 195 / m; k *= 195 / m; } return [x, k]; };
  let y = 0; for (let i = 0; i < n; i++) { const [a, b] = f(i), [d, e] = f(i + 1); for (let t = 0; t < 1; t += .1) for (const l of [-12, 0, 12]) y = Math.max(y, cima(a + (d - a) * t + l, b + (e - b) * t + l)); } return Array.from({ length: n }, (_, i) => { const [x, k] = f(i); return punto({ x, y: y + 22, z: k }); });
}
export function autoria(z) {
  if (z.autoria_) return z.autoria_; const o = z.obra, s = o.col.map(solido), vuelo = s.filter(c => ['torre', 'muralla', 'puerta', 'edificio', 'estructura'].includes(c.tipo) && c.y1 - c.y0 > 4 && (c.radio ?? Math.max(c.hx, c.hz)) > 1.2), ps = z.puertas ?? [];
  const sala = ps.find(p => p.tipo === 'salon') ?? ps.find(p => p.tipo === 'sala') ?? ps[0];
  return z.autoria_ = {
    version: 1, zona: z.id, agua: z.d.agua ?? null,
    solidos: s, // Collider[]
    sinVuelo: vuelo.map(c => ({ ...c, id: 'nv:' + c.id, margen: 6 })), // NoFlyVolume[]
    guaridas: (z.guaridas ?? []).map(({ titulo, dice, cartel, ocupado, ...g }) => plano_({ ...g, abierta: !!g.abierta, homePosition: g.cama, centro: g.plataforma.p, // Roost[]; `centro` es el del territorio
      id: g.homeRoostId, region: z.id, home: g.cama, entrance: g.abierta ? [g.cama] : [g.umbral, ...g.ruta.entrar.slice(2, -1)], landing: g.aterrizajes.map(a => a.p), patrol: ronda(z, g.plataforma.p, 70), rest: [g.cama, ...g.reposo.filter(q => q.p !== g.cama && q.dentro).map(q => q.p)], noFlyRadius: 0 })),
    aterrizajes: claros(z), puertas: ps.map(p => ({ id: `${z.id}:puerta:${Math.round(p.x)},${Math.round(p.z)}`, tipo: p.tipo, p: punto(p.p), ry: red(p.ry) })),
    refugios: ps.filter(p => ['salon', 'sala', 'torre', 'cripta'].includes(p.tipo)).slice(0, 8).map(p => ({ id: `${z.id}:refugio:${Math.round(p.x)},${Math.round(p.z)}`, p: punto(p.p) })),
    puestos: sala ? [{ id: `${z.id}:puesto:hogar`, permanente: z.id === 'rocadragon', p: punto({ x: sala.x + Math.cos(sala.ry) * 1.9, y: sala.y, z: sala.z - Math.sin(sala.ry) * 1.9 }), ry: red(sala.ry) }] : [], // PermanentHomePost[]
    patrulla: (z.d.caminos ?? []).flatMap(([p]) => p).slice(0, 24).map(([x, k]) => punto({ x, y: z.terr.y(x, k), z: k })),
  };
}
