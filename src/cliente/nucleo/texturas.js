// Texturas procedurales: cada materia se dibuja como mapa de altura y de ahí salen color, normales y rugosidad.
import * as THREE from 'three';

const cache = new Map();
export function semilla(n) { let a = n >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** Ruido de valor periódico (para que las texturas repitan sin costura). */
export function ruidoPeriodico(sem = 1) {
  const r = semilla(sem), T = new Float32Array(4096).map(() => r());
  const s = t => t * t * (3 - 2 * t);
  const f = (x, y, p) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = s(x - xi), v = s(y - yi);
    const h = (a, b) => T[(((a % p + p) % p) * 73 + ((b % p + p) % p) * 157) & 4095];
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
  };
  return (x, y, p, oct = 4) => { let a = .5, t = 0, m = 0; for (let i = 0; i < oct; i++) { t += a * f(x * p, y * p, p); m += a; a *= .5; p *= 2; } return t / m; };
}

const N = ruidoPeriodico(7), N2 = ruidoPeriodico(31);
const mezcla = (a, b, t) => a + (b - a) * t, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const paso = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Cada receta devuelve [altura 0..1, tono (multiplica el color), rugosidad, metal]
const recetas = {
  lana: (u, v) => { const k = 40, w = Math.sin((u + v) * k * 2 * Math.PI) * .5 + .5, n = N(u, v, 8), f = N2(u, v, 70, 2); return [.35 + .16 * w + .5 * (f - .5) + .2 * n, .8 + .07 * w + .3 * (n - .5) + .22 * (f - .5), .95, 0]; },
  lino: (u, v) => { const k = 64, a = Math.abs(Math.sin(u * k * Math.PI)), b = Math.abs(Math.sin(v * k * Math.PI)); const c = (Math.floor(u * k) + Math.floor(v * k)) % 2 ? a : b; const n = N(u, v, 16); return [c * .6 + n * .3, .82 + c * .16 + (n - .5) * .16, .9, 0]; },
  terciopelo: (u, v) => { const n = N(u, v, 64, 3), g = N2(u, v, 6); return [.4 + n * .3, .72 + g * .4, .82, 0]; },
  cuero: (u, v) => { let d1 = 9, d2 = 9; const k = 26, x = u * k, y = v * k, xi = Math.floor(x), yi = Math.floor(y); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = (xi + i + k) % k, b = (yi + j + k) % k, h = Math.sin(a * 127.1 + b * 311.7) * 43758.5, h2 = Math.sin(a * 269.5 + b * 183.3) * 43758.5; const dx = xi + i + (h - Math.floor(h)) - x, dy = yi + j + (h2 - Math.floor(h2)) - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } const c = paso(0, .28, Math.sqrt(d2) - Math.sqrt(d1)), n = N(u, v, 5); return [c * .6 + n * .3, .7 + c * .18 + (n - .5) * .55, .62 + (1 - n) * .25, 0]; },
  gambeson: (u, v) => { const k = 9, a = Math.abs(Math.sin((u + v) * k * Math.PI)), b = Math.abs(Math.sin((u - v) * k * Math.PI)), c = Math.pow(Math.min(a, b), .45), w = Math.sin(u * 400) * Math.sin(v * 400), n = N(u, v, 7); return [c, .62 + .36 * c + .04 * w + (n - .5) * .22, .88, 0]; },
  malla: (u, v) => { const k = 30; const an = (x, y) => { const r = Math.hypot(x, y); return 1 - paso(.09, .2, Math.abs(r - .36)); }; const x = (u * k) % 1 - .5, y = (v * k) % 1 - .5, h = Math.max(an(x, y), .8 * an((u * k + .5) % 1 - .5, (v * k + .5) % 1 - .5)); return [h, .25 + .75 * h, .38, .9]; },
  escamas: (u, v) => escama(u, v, 16, 20),
  escamasGrandes: (u, v) => escama(u, v, 9, 11),
  acero: (u, v) => { const n = N(u, v, 6), r = N(u * 1, v, 64, 2), c = Math.pow(N2(u, v, 10, 5), 3); return [.5 + (n - .5) * .35 - c * .3, .84 + (n - .5) * .24 - c * .5, .3 + r * .2 + c * .5, 1]; },
  martillado: (u, v) => { const n = N(u, v, 14, 2), c = N2(u, v, 5); return [n, .8 + (n - .5) * .3 + (c - .5) * .2, .3 + c * .2, 1]; },
  piel: (u, v) => { const n = N(u, v * .25, 60, 3), g = N(u, v, 7); return [n, .5 + .5 * n + (g - .5) * .3, 1, 0]; },
  seda: (u, v) => { const n = N(u, v, 4), k = Math.sin(v * 180 * Math.PI); return [.5 + n * .25 + k * .03, .88 + n * .16, .42, .05]; },
  tejidoMimbre: (u, v) => recetas.lino(u, v),
};
function escama(u, v, ku, kv) {
  let m = 0, sombra = 0, id = 0;
  for (let f = 1; f >= -1; f--) { const yr = v * kv + f, fila = Math.floor(yr), x = ((u * ku + (((fila % 2) + 2) % 2) * .5) % 1 + 1) % 1 - .5, y = yr - fila + (-f) * 1; const yy = v * kv - Math.floor(v * kv); const cy = yy + f * -1 + .15; const r = Math.hypot(x * 1.05, Math.max(0, cy) * .82); if (cy > -.4 && r < .56) { const h = 1 - r / .56; if (h + .2 * (f + 1) > m) { m = h * .7 + .3 * (1 - lim(cy)); sombra = h; id = Math.sin(Math.floor(u * ku) * 12.9 + (fila - f) * 78.2) * .5 + .5; } } }
  return [m, .45 + .55 * paso(0, .35, sombra) + .1 * (id - .5), .42, .35];
}

/** Devuelve {map, normalMap, roughnessMap, metalnessMap} de una materia. */
export function materia(nombre, { tam = 512, fuerza = 2 } = {}) {
  const k = nombre + tam; if (cache.has(k)) return cache.get(k);
  const f = recetas[nombre], H = new Float32Array(tam * tam);
  const col = new Uint8Array(tam * tam * 4), orm = new Uint8Array(tam * tam * 4), nor = new Uint8Array(tam * tam * 4);
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
    const [h, t, r, m] = f(x / tam, y / tam), i = y * tam + x, c = lim(t) * 255; H[i] = h;
    col.set([c, c, c, 255], i * 4); orm.set([255, lim(r) * 255, lim(m) * 255, 255], i * 4);
  }
  normales(H, nor, tam, fuerza);
  const tx = (d, srgb) => { const t = new THREE.DataTexture(d, tam, tam); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const o = tx(orm), r = { map: tx(col, true), normalMap: tx(nor), roughnessMap: o, metalnessMap: o };
  cache.set(k, r); return r;
}
export function normales(H, nor, tam, fuerza) {
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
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
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; cache.set(k, t); return t;
}
