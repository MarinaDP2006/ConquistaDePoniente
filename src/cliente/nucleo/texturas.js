// Texturas procedurales: cada materia se dibuja como mapa de altura y de ahí salen color, normales y rugosidad.
import * as THREE from 'three';

const cache = new Map();
export function semilla(n) { let a = n >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** Ruido de valor periódico (para que las texturas repitan sin costura). */
export function ruidoPeriodico(sem = 1) {
  const r = semilla(sem), T = new Float32Array(4096).map(() => r());
  // cada esquina de la celda se envuelve una sola vez: es lo que más se llama al entrar en un lugar
  const f = (x, y, p) => {
    const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
    let x0 = xi % p, x1 = (xi + 1) % p, y0 = yi % p, y1 = (yi + 1) % p; if (x0 < 0) x0 = (x0 + p) % p; if (x1 < 0) x1 = (x1 + p) % p; if (y0 < 0) y0 = (y0 + p) % p; if (y1 < 0) y1 = (y1 + p) % p;
    x0 *= 73; x1 *= 73; y0 *= 157; y1 *= 157;
    return (T[x0 + y0 & 4095] * (1 - u) + T[x1 + y0 & 4095] * u) * (1 - v) + (T[x0 + y1 & 4095] * (1 - u) + T[x1 + y1 & 4095] * u) * v;
  };
  return (x, y, p, oct = 4) => { let a = .5, t = 0, m = 0; for (let i = 0; i < oct; i++) { t += a * f(x * p, y * p, p); m += a; a *= .5; p *= 2; } return t / m; };
}

const N = ruidoPeriodico(7), N2 = ruidoPeriodico(31);
const mezcla = (a, b, t) => a + (b - a) * t, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const paso = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const celdas = (u, v, kx, ky, j = .8) => { let d1 = 9, d2 = 9, id = 0, cx = 0, cy = 0; const x = u * kx, y = v * ky, xi = Math.floor(x), yi = Math.floor(y); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const p = (((xi + a) % kx) + kx) % kx, q = (((yi + b) % ky) + ky) % ky, h = Math.abs(Math.sin(p * 127.1 + q * 311.7) * 43758.5) % 1, h2 = Math.abs(Math.sin(p * 269.5 + q * 183.3) * 43758.5) % 1, dx = xi + a + .5 + (h - .5) * j + (q % 2) * .5 - .25 - x, dy = yi + b + .5 + (h2 - .5) * j - y, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; id = h; cx = dx; cy = dy; } else if (d < d2) d2 = d; } return [d1, d2, id, cx, cy]; };
// Cada receta devuelve [altura 0..1, tono (multiplica el color), rugosidad, metal]
const recetas = {
  lana: (u, v) => { const k = 40, w = Math.sin((u + v) * k * 2 * Math.PI) * .5 + .5, n = N(u, v, 8), f = N2(u, v, 70, 2); return [.35 + .16 * w + .5 * (f - .5) + .2 * n, .8 + .1 * w + .08 * (n - .5) + .24 * (f - .5), .95, 0] /* el tinte es parejo: lo que varía es el hilo, no la mancha */; },
  lino: (u, v) => { const k = 64, a = Math.abs(Math.sin(u * k * Math.PI)), b = Math.abs(Math.sin(v * k * Math.PI)); const c = (Math.floor(u * k) + Math.floor(v * k)) % 2 ? a : b; const n = N(u, v, 16); return [c * .6 + n * .3, .82 + c * .16 + (n - .5) * .16, .9, 0]; },
  terciopelo: (u, v) => { const n = N(u, v, 64, 3), g = N2(u, v, 6); return [.4 + n * .3, .8 + g * .1 + n * .14, .82, 0]; },
  cuero: (u, v) => { let d1 = 9, d2 = 9; const k = 26, x = u * k, y = v * k, xi = Math.floor(x), yi = Math.floor(y); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = (xi + i + k) % k, b = (yi + j + k) % k, h = Math.sin(a * 127.1 + b * 311.7) * 43758.5, h2 = Math.sin(a * 269.5 + b * 183.3) * 43758.5; const dx = xi + i + (h - Math.floor(h)) - x, dy = yi + j + (h2 - Math.floor(h2)) - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } const c = paso(0, .28, Math.sqrt(d2) - Math.sqrt(d1)), n = N(u, v, 5); return [c * .6 + n * .3, .7 + c * .18 + (n - .5) * .55, .62 + (1 - n) * .25, 0]; },
  gambeson: (u, v) => { const k = 9, a = Math.abs(Math.sin((u + v) * k * Math.PI)), b = Math.abs(Math.sin((u - v) * k * Math.PI)), c = Math.pow(Math.min(a, b), .45), w = Math.sin(u * 400) * Math.sin(v * 400), n = N(u, v, 7); return [c, .62 + .36 * c + .04 * w + (n - .5) * .1, .88, 0]; },
  malla: (u, v) => { const k = 30; const an = (x, y) => { const r = Math.hypot(x, y); return 1 - paso(.09, .2, Math.abs(r - .36)); }; const x = (u * k) % 1 - .5, y = (v * k) % 1 - .5, h = Math.max(an(x, y), .8 * an((u * k + .5) % 1 - .5, (v * k + .5) % 1 - .5)); return [h, .25 + .75 * h, .38, .9]; },
  escamas: (u, v) => escama(u, v, 16, 20),
  // escamas solapadas: cada una se levanta hacia la cola, con quilla y grano; el dibujo lo hace el relieve, no una raya negra
  dragon: (u, v) => { const w = N(u, v, 4, 2) * .05, [a, b, id, , cy] = celdas(u + w, v, 20, 24, .72), g = paso(0, .3, b - a), n = N(u, v, 60, 3), m = N2(u, v, 5), q = 1 - paso(0, .6, a); return [g * (.35 + .4 * q - cy * .55) + n * .2, .5 + .28 * g + (id - .5) * .22 + (m - .5) * .25 + (n - .5) * .2, .7, 0]; },
  // pellejo de ala: fibras largas, arrugas finas y venas que apenas se adivinan
  /** Escamones de dragón: abombados, desiguales y con el surco marcado (el tono es la máscara del surco). */
  escamon: (u, v) => { const w = N(u, v, 4, 2) * .06, [a, b, id] = celdas(u + w, v + w * .5, 9, 11, .74), g = paso(.0, .13, b - a), bo = paso(.05, .42, b - a), q = 1 - paso(0, .7, a), n = N(u, v, 40, 3), ar = N2(u, v, 90, 2); return [g * (.34 + .26 * bo + .3 * q) + (n * .16 + ar * .07) * g, g * (.56 + .24 * bo + (id - .5) * .24) + (n - .5) * .2, .7, 0]; },
  membrana: (u, v) => { const w = N(u, v, 5, 3), f = N(u, v * .25 % 1, 44, 3), a = N2(u + w * .08, v * .5 % 1, 16, 3), ve = Math.pow(1 - Math.abs(N2(u + w * .1, v * .25 % 1, 9, 2) * 2 - 1), 22), n = N2(u, v, 70, 2); return [f * .5 + a * .45 + ve * .3 + n * .1, .74 + (w - .5) * .3 + (f - .5) * .22 + (a - .5) * .2 - ve * .1, .75, 0]; },
  escamasGrandes: (u, v) => escama(u, v, 9, 11),
  acero: (u, v) => { const n = N(u, v, 6), r = N(u * 1, v, 64, 2), c = Math.pow(N2(u, v, 10, 5), 3); return [.5 + (n - .5) * .35 - c * .3, .84 + (n - .5) * .24 - c * .5, .3 + r * .2 + c * .5, 1]; },
  martillado: (u, v) => { const n = N(u, v, 14, 2), c = N2(u, v, 5); return [n, .8 + (n - .5) * .3 + (c - .5) * .2, .3 + c * .2, 1]; },
  piel: (u, v) => { const n = N(u, v * .25, 60, 3), g = N(u, v, 7); return [n, .5 + .5 * n + (g - .5) * .3, 1, 0]; },
  seda: (u, v) => { const n = N(u, v, 4), k = Math.sin(v * 180 * Math.PI); return [.5 + n * .25 + k * .03, .88 + n * .16, .42, .05]; },
  sillar: (u, v) => { const f = 8, y = v * f, fi = Math.floor(y), r = Math.sin(fi * 57.3) * .5 + .5, n = 4, x = u * n + r * .8 + (fi % 2) * .5, ci = Math.floor(x), dx = Math.min(x - ci, 1 - x + ci) * 2, dy = Math.min(y - fi, 1 - y + fi), j = paso(.012, .06, Math.min(dx * .5, dy)), id = Math.abs(Math.sin((((ci % n) + n) % n) * 91.7 + fi * 47.1) * 437.5) % 1, a = N(u, v, 9), b = N2(u, v, 40, 3); return [j * (.6 + id * .2) + b * .22, (.42 + .3 * j) * (.82 + id * .3) + (a - .5) * .34 + (b - .5) * .22, .92, 0]; },
  tablas: (u, v) => { const n = 7, x = u * n, i = Math.floor(x), e = Math.min(x - i, 1 - x + i), j = paso(.01, .05, e), g = N(u * 3 % 1, v * .25 % 1, 48, 3), id = Math.abs(Math.sin(i * 77.7) * 431) % 1; return [j * .7 + g * .3, (.35 + .3 * j) * (.8 + id * .35) + (g - .5) * .5, .85, 0]; },
  teja: (u, v) => { const [h, t] = escama(u, v, 10, 12), n = N(u, v, 6); return [h, t * .85 + (n - .5) * .3, .85, 0]; },
  roca: (u, v) => { const a = N(u, v, 5, 6), b = 1 - Math.abs(N2(u, v, 7, 5) * 2 - 1), c = N(u, v, 40, 3); const h = a * .5 + Math.pow(b, 3) * .45 + c * .1; return [h, .42 + (a - .5) * .7 + (b - .5) * .22 + (c - .5) * .25, .93, 0]; },
  hierba: (u, v) => { const a = N(u, v, 5, 4), b = N2(u, v, 90, 2), c = N(u, v, 28, 3); return [b * .6 + c * .4, .5 + (a - .5) * .5 + (b - .5) * .5 + (c - .5) * .3, .98, 0]; },
  nieve: (u, v) => { const a = N(u, v, 6, 5), b = N2(u, v, 110, 1); return [a * .8 + b * .06, .9 + (a - .5) * .12, .75, 0]; },
  arena: (u, v) => { const a = N(u, v, 4, 4), w = Math.sin((v * 22 + a * 4) * 2 * Math.PI) * .5 + .5, b = N2(u, v, 120, 1); return [w * .25 + a * .4 + b * .06, .72 + w * .08 + (a - .5) * .25 + (b - .5) * .1, .97, 0]; },
  tierra: (u, v) => { const a = N(u, v, 6, 5), b = N2(u, v, 60, 3), p = paso(.62, .7, N2(u, v, 24, 2)); return [a * .5 + b * .2 + p * .4, .52 + (a - .5) * .5 + (b - .5) * .3 + p * .16, .97, 0]; },
  losa: (u, v) => { let d1 = 9, d2 = 9, id = 0; const k = 6, x = u * k, y = v * k, xi = Math.floor(x), yi = Math.floor(y); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = (xi + i + k) % k, b = (yi + j + k) % k, h = Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5) % 1, h2 = Math.abs(Math.sin(a * 269.5 + b * 183.3) * 43758.5) % 1, d = Math.max(Math.abs(xi + i + .2 + h * .6 - x), Math.abs(yi + j + .2 + h2 * .6 - y)); if (d < d1) { d2 = d1; d1 = d; id = h; } else if (d < d2) d2 = d; } const j = paso(.02, .1, d2 - d1), n = N2(u, v, 30, 4); return [j * .7 + n * .25, (.34 + .34 * j) * (.85 + id * .3) + (n - .5) * .3, .88, 0]; },
  corteza: (u, v) => { const a = N((u * 1) % 1, v * .2, 40, 4), b = N2(u, v, 9); return [a, .35 + a * .55 + (b - .5) * .3, .97, 0]; },
  tejidoMimbre: (u, v) => recetas.lino(u, v),
};
function escama(u, v, ku, kv) {
  let m = 0, sombra = 0, id = 0;
  for (let f = 1; f >= -1; f--) { const yr = v * kv + f, fila = Math.floor(yr), x = ((u * ku + (((fila % 2) + 2) % 2) * .5) % 1 + 1) % 1 - .5, y = yr - fila + (-f) * 1; const yy = v * kv - Math.floor(v * kv); const cy = yy + f * -1 + .15; const r = Math.hypot(x * 1.05, Math.max(0, cy) * .82); if (cy > -.4 && r < .56) { const h = 1 - r / .56; if (h + .2 * (f + 1) > m) { m = h * .7 + .3 * (1 - lim(cy)); sombra = h; id = Math.sin(Math.floor(u * ku) * 12.9 + (fila - f) * 78.2) * .5 + .5; } } }
  return [m, .45 + .55 * paso(0, .35, sombra) + .1 * (id - .5), .42, .35];
}

// Fotografías CC0 de Poly Haven, neutras de luz: el color lo pone cada castillo. [aspereza, fuerza de la normal]
const FOTOS = { sillarGris: .95, sillarNegro: .8, sillarArenisca: .95, sillarBlanco: .92, sillarLiso: .62, mamposteria: .95, roca: .95, rocaNegra: .85, estratos: .95, losa: .85, adoquin: .85, tablas: .88, teja: .85, pizarra: .7, paja: 1, encalado: .95, hierba: .98, tierra: .97, arena: .97, gravera: .97 };
const pendientes = new Set(), cargador = new THREE.TextureLoader();
/** Espera a que lleguen las fotografías pedidas; así nadie ve un castillo a medio vestir. */
export const fotosListas = () => Promise.all([...pendientes]);
function foto(n) {
  const trae = (f, srgb) => { let fin; const p = new Promise(r => fin = r); pendientes.add(p); const ya = () => { pendientes.delete(p); fin(); }, t = cargador.load(`${import.meta.env.BASE_URL}texturas/${f}.webp`, ya, undefined, ya); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const o = new THREE.DataTexture(new Uint8Array([255, FOTOS[n] * 255, 0, 255]), 1, 1); o.needsUpdate = true; return { map: trae(n, true), normalMap: trae(n + '-n'), roughnessMap: o, metalnessMap: o };
}
/** Devuelve {map, normalMap, roughnessMap, metalnessMap} de una materia. */
export function materia(nombre, { tam = 512, fuerza = 2 } = {}) {
  const k = nombre + (FOTOS[nombre] ? '' : tam); if (cache.has(k)) return cache.get(k); if (FOTOS[nombre]) { const r = foto(nombre); cache.set(k, r); return r; }
  const o = dibuja(nombre, tam, fuerza); while (!o.next().done); return cache.get(k);
}
/** Lo mismo, a ratos y sin que se note: se llama con el menú delante para que la ropa ya esté tejida al entrar. `libre()` dice si se puede seguir. */
export async function teje(nombre, { tam = 512, fuerza = 2 } = {}, libre = () => true) {
  if (cache.has(nombre + tam) || !recetas[nombre]) return; const o = dibuja(nombre, tam, fuerza); let t = performance.now();
  while (!o.next().done) if (performance.now() - t > 5) { await new Promise(r => setTimeout(r, 12)); if (!libre() || cache.has(nombre + tam)) return; t = performance.now(); }
}
function* dibuja(nombre, tam, fuerza) {
  const k = nombre + tam;
  const f = recetas[nombre], H = new Float32Array(tam * tam);
  const col = new Uint8Array(tam * tam * 4), orm = new Uint8Array(tam * tam * 4), nor = new Uint8Array(tam * tam * 4);
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
    const [h, t, r, m] = f(x / tam, y / tam), i = y * tam + x, c = lim(t) * 255; H[i] = h;
    col.set([c, c, c, 255], i * 4); orm.set([255, lim(r) * 255, lim(m) * 255, 255], i * 4); if (x === tam - 1 && y % 8 === 7) yield;
  }
  for (let y = 0; y < tam; y += 16) { normales(H, nor, tam, fuerza, y, y + 16); yield; }
  const tx = (d, srgb) => { const t = new THREE.DataTexture(d, tam, tam); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const o = tx(orm), r = { map: tx(col, true), normalMap: tx(nor), roughnessMap: o, metalnessMap: o };
  cache.set(k, r); return r;
}
export function normales(H, nor, tam, fuerza, y0 = 0, y1 = tam) {
  for (let y = y0; y < y1; y++) for (let x = 0; x < tam; x++) {
    const i = y * tam + x, dx = (H[y * tam + (x + 1) % tam] - H[y * tam + (x - 1 + tam) % tam]) * fuerza, dy = (H[((y + 1) % tam) * tam + x] - H[((y - 1 + tam) % tam) * tam + x]) * fuerza, l = Math.hypot(dx, dy, 1);
    nor.set([(-dx / l * .5 + .5) * 255, (-dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255, 255], i * 4);
  }
}

// ---------- telas con el emblema de la casa ----------
const imagenes = new Map();
export function imagen(url) {
  if (!imagenes.has(url)) imagenes.set(url, new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; }));
  return imagenes.get(url);
}
const urlCarga = casa => `${import.meta.env.BASE_URL}blasones/${casa}-carga.svg`;
export const urlEscudo = casa => `${import.meta.env.BASE_URL}blasones/${casa}.svg`;

/** Brocado: el emblema de la casa tejido al tresbolillo en hilo de otro color. */
export async function brocado(casa, fondo, hilo, { tam = 1024, n = 4, alfa = .62, motivo = 'carga' } = {}) {
  const k = ['br', casa, fondo, hilo, n, alfa, motivo].join(); if (cache.has(k)) return cache.get(k);
  const c = Object.assign(document.createElement('canvas'), { width: tam, height: tam }), g = c.getContext('2d', { willReadFrequently: true }), p = tam / n;
  const im = await imagen(urlCarga(casa)), t = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), tg = t.getContext('2d');
  tg.drawImage(im, 8, 8, 240, 240); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = hilo; tg.fillRect(0, 0, 256, 256);
  { const o = document.createElement('canvas'); o.width = o.height = 256; const og = o.getContext('2d', { willReadFrequently: true }); og.drawImage(im, 8, 8, 240, 240); const S = og.getImageData(0, 0, 256, 256), D = S.data, T = tg.getImageData(0, 0, 256, 256); let mx = 1; for (let i = 0; i < D.length; i += 4) if (D[i + 3] > 128) mx = Math.max(mx, D[i], D[i + 1], D[i + 2]); for (let i = 0; i < D.length; i += 4) { let l = Math.max(D[i], D[i + 1], D[i + 2]) / mx; const sat = l ? 1 - Math.min(D[i], D[i + 1], D[i + 2]) / (l * mx) : 0; if (casa === 'arryn') l = sat > .35 ? 1 : 0; else if (casa === 'baratheon') l = 1; else l = l < .45 ? l * .6 : 1; T.data[i + 3] *= l; } tg.putImageData(T, 0, 0); }
  g.fillStyle = '#000'; g.fillRect(0, 0, tam, tam);
  const dib = (x, y, s) => { for (const ox of [0, tam, -tam]) for (const oy of [0, tam, -tam]) g.drawImage(t, x - s / 2 + ox, y - s / 2 + oy, s, s); };
  // máscara
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) dib((i + (j % 2) * .5 + .25) * p, (j + .5) * p, p * .74);
  g.strokeStyle = hilo; g.lineWidth = tam / 260;
  for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) { const cx = (i + (((j % 2) + 2) % 2) * .5 + .25) * p, cy = (j + .5) * p; g.beginPath(); g.moveTo(cx, cy - p * .98); g.quadraticCurveTo(cx + p * .22, cy - p * .42, cx + p * .5, cy); g.quadraticCurveTo(cx + p * .22, cy + p * .42, cx, cy + p * .98); g.stroke(); }
  const M = g.getImageData(0, 0, tam, tam).data, A = new THREE.Color(fondo), B = new THREE.Color(hilo); A.convertLinearToSRGB(); B.convertLinearToSRGB();
  const H = new Float32Array(tam * tam), col = new Uint8Array(tam * tam * 4), nor = new Uint8Array(tam * tam * 4), orm = new Uint8Array(tam * tam * 4), lum = Math.max(...B.toArray()) * 255 || 1;
  for (let i = 0; i < tam * tam; i++) {
    const x = i % tam, y = i / tam | 0, m = lim(Math.max(M[i * 4], M[i * 4 + 1], M[i * 4 + 2]) / lum) * alfa, w = Math.sin(x * 1.57) * Math.sin(y * 1.57), h = N(x / tam, y / tam, 6);
    H[i] = m * .75 + w * .1; const s = .84 + .08 * w + .26 * (h - .5);
    col.set([mezcla(A.r, B.r, m) * s * 255, mezcla(A.g, B.g, m) * s * 255, mezcla(A.b, B.b, m) * s * 255, 255], i * 4);
    orm.set([255, mezcla(210, 110, m), mezcla(0, 90, m), 255], i * 4);
  }
  normales(H, nor, tam, 1.6);
  const tx = (d, srgb) => { const t = new THREE.DataTexture(d, tam, tam); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const o = tx(orm), r = { map: tx(col, true), normalMap: tx(nor), roughnessMap: o, metalnessMap: o }; cache.set(k, r); return r;
}
/** Emblema suelto con transparencia (bordados en el pecho, estandartes). */
export async function emblema(casa, tinte = null, tam = 512) {
  const k = 'em' + casa + tinte; if (cache.has(k)) return cache.get(k);
  const c = Object.assign(document.createElement('canvas'), { width: tam, height: tam }), g = c.getContext('2d');
  g.drawImage(await imagen(urlCarga(casa)), 0, 0, tam, tam);
  if (tinte) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = tinte; g.globalAlpha = .85; g.fillRect(0, 0, tam, tam); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cache.set(k, t); return t;
}
/** Estandarte completo con caída y desgaste. */
export async function estandarte(casa) {
  const k = 'es' + casa; if (cache.has(k)) return cache.get(k);
  const c = Object.assign(document.createElement('canvas'), { width: 512, height: 1024 }), g = c.getContext('2d');
  const im = await imagen(`${import.meta.env.BASE_URL}blasones/${casa}-pano.svg`);
  g.drawImage(im, 0, 40, 512, 717); const d = g.getImageData(256, 48, 1, 1).data; g.globalCompositeOperation = 'destination-over'; g.drawImage(im, 0, 0, 200, 14, 0, 0, 512, 60); g.drawImage(im, 0, 700, 512, 17, 0, 740, 512, 290); g.globalCompositeOperation = 'source-over';
  g.globalCompositeOperation = 'multiply'; for (let i = 0; i < 9; i++) { const q = g.createLinearGradient(i * 57, 0, i * 57 + 57, 0); q.addColorStop(0, '#fff'); q.addColorStop(.5, '#cfcac0'); q.addColorStop(1, '#fff'); g.fillStyle = q; g.fillRect(i * 57, 0, 57, 1024); }
  g.globalCompositeOperation = 'destination-out'; const r = semilla(casa.length * 91); g.beginPath(); g.moveTo(0, 1024); for (let x = 0; x <= 512; x += 16) g.lineTo(x, 1024 - Math.abs(256 - x) * .55 - r() * 26); g.lineTo(512, 1024); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cache.set(k, t); return t;
}

/** Mechón para pieles y barbas: hebras finas con alfa. */
export function hebras(tipo = 'piel') {
  const k = 'he' + tipo; if (cache.has(k)) return cache.get(k);
  const w = 128, h = 256, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), r = semilla(tipo.length * 77);
  const n = tipo === 'piel' ? 90 : 34;
  for (let i = 0; i < n; i++) {
    const x = 14 + r() * (w - 28), L = h * (.55 + r() * .42), cv = (r() - .5) * 34, l = 105 + r() * 150, q = g.createLinearGradient(0, h, 0, h - L);
    q.addColorStop(0, `rgba(${l * .55},${l * .55},${l * .55},1)`); q.addColorStop(.6, `rgba(${l},${l},${l},1)`); q.addColorStop(1, `rgba(${l},${l},${l},0)`);
    g.strokeStyle = q; g.lineWidth = tipo === 'piel' ? 1.6 + r() * 2.4 : 1.4 + r() * 2; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + cv * .2, h - L * .5, x + cv + (x - w / 2) * .25, h - L); g.stroke();
  }
  if (tipo === 'barba') { /* a la izquierda, un pelo macizo para los cortos: un mechón de medio centímetro con huecos parece pimienta */ g.clearRect(0, 0, 12, h); const q = g.createLinearGradient(0, h, 0, 0); q.addColorStop(0, '#5a5a5a'); q.addColorStop(1, '#b4b4b4'); g.fillStyle = q; g.fillRect(0, 0, 10, h); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; cache.set(k, t); return t;
}
