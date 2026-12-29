// La grieta de Montedragón vista desde el mundo abierto: de aquí salen y aquí vuelven los tres. Dentro no se ve nada, que es lo que se espera de una guarida.
import * as THREE from 'three';
import { materia } from '../cliente/nucleo/texturas.js';
import { ENTRANAS } from '../mundo/entranas.js';
const { sin, cos, PI, max, min } = Math, L = (a, b, t) => a + (b - a) * t;
// Corte del labio: [cuánto se aparta del hueco, fondo]. Empieza en la garganta, asoma y se hunde en la ladera.
const CORTE = [[1.2, -11], [.6, -6], [.1, -2], [.2, .4], [1.6, 1.8], [3.8, 1.4], [6.2, -1.2], [8.6, -5.5], [10.5, -11], [11.5, -18]];
export function bocaDeGuarida() {
  const g = new THREE.Group(), [bx] = ENTRANAS.boca, y0 = ENTRANAS.repisa[2], A = ENTRANAS.ancho, H = 15.5, z0 = -105.5, N = 64, M = 36; g.name = 'boca:rocadragon';
  const arco = (u, r) => { const a = L(PI * 1.09, -PI * .09, u), s = sin(a); return [cos(a) * (A + r), (s > 0 ? s ** .72 : s * 1.6) * (H + r * .8)]; };
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 126, 2, 64, 104, 84); r.addColorStop(0, '#2c1108'); r.addColorStop(.4, '#110705'); r.addColorStop(1, '#030202'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const f = new THREE.Shape(); for (let i = 0; i <= 32; i++) f.lineTo(...arco(i / 32, 1.2)); const s = new THREE.ShapeGeometry(f), q = s.attributes.position; for (let i = 0; i < q.count; i++) s.attributes.uv.setXY(i, q.getX(i) / A * .4 + .5, max(0, q.getY(i) / H * .85));
  const negro = new THREE.Mesh(s, new THREE.MeshBasicMaterial({ map: t })); negro.position.set(bx, y0, z0 + .5); g.add(negro);
  const p = [], u = [], ix = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const k = j / M * (CORTE.length - 1), n = min(CORTE.length - 2, k | 0), w = k - n, e = i / N, ro = L(CORTE[n][0], CORTE[n + 1][0], w), zz = L(CORTE[n][1], CORTE[n + 1][1], w), m = min(1, ro / 3);
    const b = 1.5 * sin(i * .52 + j * .16) * cos(j * .31 - i * .11) + .8 * sin(i * 1.13 - j * .47) + .4 * sin(i * 2.3 + j * 1.1), [X, Y] = arco(e, ro * (1 + .16 * sin(i * .37 + 1)) + b * (.35 + m * .5)); p.push(bx + X, y0 + Y, z0 + zz + b * .7 * m); u.push(e * 7, j / M * 3.2);
    if (i < N && j < M) { const v = i * (M + 1) + j; ix.push(v, v + M + 1, v + 1, v + 1, v + M + 1, v + M + 2); }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.setIndex(ix); G.computeVertexNormals();
  const roca = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ ...materia('rocaNegra'), color: '#a9a4a6', roughness: 1, metalness: 0, side: THREE.DoubleSide })); roca.castShadow = roca.receiveShadow = true; g.add(roca); return g;
}
/** Lo macizo del arco, para que nadie lo cruce volando: dos jambas y el dintel, en cotas del lugar. */
export const macizo = () => { const [bx] = ENTRANAS.boca, y = ENTRANAS.repisa[2], A = ENTRANAS.ancho; return [[-A - 5, 4.6, -2, 17], [A + 5, 4.6, -2, 17], [0, A + 7, 16, 26]].map(([x, hx, a, b], i) => ({ id: 'rocadragon:boca:' + i, x: bx + x, z: -109, hx, hz: 5.5, c: 1, s: 0, y0: y + a, y1: y + b, r: Math.hypot(hx, 5.5), tipo: 'estructura' })); };
