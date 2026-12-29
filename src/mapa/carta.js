// El color de la carta: la misma cota que se sobrevuela, iluminada desde el noroeste y pintada por latitud. Se cuece una vez, a ratos, y se guarda.
import { terrainHeightAtWorld } from './mundo-terreno.js';
import { mapToWorld } from './mundo-vuelo.js';
export const CARTA = { ancho: 250, alto: 490, celda: 4 };
// de norte a sur: nieve, páramo, bosque del Norte, Tierras de los Ríos, Dominio, marcas, arena
const LAT = [[0, 222, 230, 232], [290, 214, 222, 224], [430, 176, 187, 178], [640, 139, 151, 125], [900, 124, 143, 102], [1150, 128, 148, 92], [1400, 143, 155, 90], [1550, 160, 156, 94], [1660, 192, 160, 100], [1960, 206, 162, 98]];
const tierra = y => { let i = 1; while (i < LAT.length - 1 && LAT[i][0] < y) i++; const a = LAT[i - 1], b = LAT[i], f = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * f); };
const mezcla = (a, b, f) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, f))), ROCA = [128, 113, 96], NIEVE = [236, 240, 240];
let lienzo, lista = false; const espera = new Set();
/** Devuelve el lienzo con el relieve, que se va llenando de norte a sur. `avisa` se llama cada vez que hay más. */
export function relieve(avisa) {
  if (lista) return lienzo; espera.add(avisa); if (lienzo) return lienzo;
  const { ancho: W, alto: A, celda: C } = CARTA, h = new Float32Array(W * A).fill(NaN); lienzo = document.createElement('canvas'); lienzo.width = W; lienzo.height = A; const g = lienzo.getContext('2d'); let fila = 0, hecha = 0; for (let y = 0; y < A; y++) { g.fillStyle = `rgb(${tierra(y * C).map(v => v * .95 | 0)})`; g.fillRect(0, y, W, 1); }
  // el mar se rellena con la orilla más cercana: el recorte de la costa es más fino que esta rejilla
  const cota = (x, y) => { x = Math.max(0, Math.min(W - 1, x)); y = Math.max(0, Math.min(A - 1, y)); const v = h[y * W + x]; if (v === v) return v; for (let r = 1; r < 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= W || b >= A) continue; const q = h[b * W + a]; if (q === q) return q; } return 2; };
  const pinta = y => { const d = g.createImageData(W, 1), base = tierra((y + .5) * C); for (let x = 0; x < W; x++) { const v = cota(x, y), dx = (cota(x + 1, y) - cota(x - 1, y)) / (2 * C * 100) * 10, dy = (cota(x, y + 1) - cota(x, y - 1)) / (2 * C * 100) * 10, l = (1 + dx * .62 + dy * .62) / Math.hypot(dx, dy, 1) / 1.33, luz = .5 + l * .66; let c = mezcla(base, ROCA, (v - 52) / 90); c = mezcla(c, NIEVE, (v - (y * C < 700 ? 90 : y * C > 960 && y * C < 1130 && x * C > 560 ? 150 : 400)) / 60); for (let k = 0; k < 3; k++) d.data[x * 4 + k] = c[k] * luz; d.data[x * 4 + 3] = 255; } g.putImageData(d, 0, y); };
  const sigue = () => { const t = performance.now(); while (fila < A && performance.now() - t < 9) { for (let x = 0; x < W; x++) { const p = mapToWorld((x + .5) * C, (fila + .5) * C), v = terrainHeightAtWorld(p.x, p.z); if (v != null) h[fila * W + x] = v; } fila++; } while (hecha < (fila < A ? fila - 4 : A)) pinta(hecha++); if (hecha >= A) lista = true; for (const f of espera) f(); if (lista) espera.clear(); else setTimeout(sigue); };
  setTimeout(sigue); return lienzo;
}
/** Señales de la carta. Las mismas en el mapa y en la leyenda; cada una se distingue por la forma, no solo por el color. */
export function signo(g, tipo, s, color = '#8d857a') {
  g.save(); g.lineJoin = g.lineCap = 'round'; g.lineWidth = s * .16; g.strokeStyle = '#17110c'; g.fillStyle = color; g.beginPath();
  if (tipo === 'flota') { g.moveTo(-s * .8, s * .35); g.quadraticCurveTo(0, s * .9, s * .8, s * .35); g.closePath(); g.moveTo(-s * .45, s * .15); g.quadraticCurveTo(s * .55, -s * .4, -s * .3, -s); g.lineTo(s * .35, -s); g.quadraticCurveTo(s * .95, -s * .4, s * .45, s * .15); g.closePath(); }
  else if (tipo === 'hueste') { g.moveTo(0, s * .7); g.lineTo(0, -s); g.lineTo(s * 1.2, -s * .65); g.lineTo(0, -s * .2); g.closePath(); }
  else if (tipo === 'guarida') { g.moveTo(-s, s * .7); g.lineTo(-s * .7, -s * .5); g.lineTo(-s * .1, -s); g.lineTo(s * .6, -s * .6); g.lineTo(s, s * .7); g.closePath(); }
  else if (tipo === 'dragon') { g.moveTo(0, -s * 1.15); g.lineTo(s * .2, -s * .5); g.quadraticCurveTo(s * .9, -s * .95, s * 1.6, -s * .2); g.quadraticCurveTo(s * 1.1, -s * .2, s * .95, s * .18); g.quadraticCurveTo(s * .6, -s * .05, s * .2, s * .3); g.lineTo(0, s * 1.3); g.lineTo(-s * .2, s * .3); g.quadraticCurveTo(-s * .6, -s * .05, -s * .95, s * .18); g.quadraticCurveTo(-s * 1.1, -s * .2, -s * 1.6, -s * .2); g.quadraticCurveTo(-s * .9, -s * .95, -s * .2, -s * .5); g.closePath(); }
  if (tipo !== 'choque') { g.stroke(); g.fill(); } if (tipo === 'guarida') { g.fillStyle = '#17110c'; g.beginPath(); g.moveTo(-s * .42, s * .7); g.quadraticCurveTo(-s * .4, -s * .3, s * .02, -s * .3); g.quadraticCurveTo(s * .42, -s * .3, s * .44, s * .7); g.fill(); }
  if (tipo === 'choque') for (const [w, c] of [[.46, '#17110c'], [.22, '#ffd9a0']]) { g.lineWidth = s * w; g.strokeStyle = c; g.beginPath(); g.moveTo(-s * .85, -s * .8); g.lineTo(s * .85, s * .8); g.moveTo(s * .85, -s * .8); g.lineTo(-s * .85, s * .8); g.stroke(); }
  g.restore();
}
