// Suelo por el que se puede ir a pie desde la entrada: puntos para encargos y caminos para quien persigue o acompaña.
import * as THREE from 'three';
const K = 1.6, V8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export class Rejilla {
  constructor(z, N = 46) {
    const [ix, iz] = z.d.inicio; this.ix = ix; this.iz = iz; this.N = N; this.w = 2 * N + 1; const n = this.w ** 2; this.y = new Float32Array(n).fill(NaN); this.dist = new Int16Array(n).fill(-1); this.orden = []; const cola = [this.i(0, 0)]; this.y[cola[0]] = z.terr.y(ix, iz); this.dist[cola[0]] = 0; const niv = (z.d.agua ?? -1e9) + .3;
    for (let q = 0; q < cola.length; q++) { const c = cola[q], a = c % this.w - N, b = (c / this.w | 0) - N; this.orden.push(c); for (let k = 0; k < 4; k++) { const A = a + V8[k][0], B = b + V8[k][1]; if (Math.abs(A) > N || Math.abs(B) > N) continue; const j = this.i(A, B); if (this.dist[j] >= 0) continue; const x = ix + A * K, l = iz + B * K, h = z.terr.y(x, l); if (Math.abs(h - this.y[c]) > 1.2 || h < niv || z.obra.dentro(x, l, h)) continue; this.y[j] = h; this.dist[j] = this.dist[c] + 1; cola.push(j); } }
    this.flujo = new Int16Array(n).fill(-1);
  }
  i(a, b) { return (b + this.N) * this.w + a + this.N; }
  pos(c, v = new THREE.Vector3()) { return v.set(this.ix + (c % this.w - this.N) * K, this.y[c], this.iz + ((c / this.w | 0) - this.N) * K); }
  /** Celda pisable más próxima a un punto. */
  celda(x, z) { const a = Math.round((x - this.ix) / K), b = Math.round((z - this.iz) / K); for (let r = 0; r < 14; r++) { let m = -1, d = 1e9; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r || Math.abs(a + i) > this.N || Math.abs(b + j) > this.N) continue; const c = this.i(a + i, b + j); if (this.dist[c] >= 0 && i * i + j * j < d) { d = i * i + j * j; m = c; } } if (m >= 0) return m; } return -1; }
  /** Holgura: celdas libres alrededor. */
  ancho(c) { let n = 0; for (const [i, j] of V8) if (this.dist[c + i + j * this.w] >= 0) n++; return n; }
  /** Puntos repartidos con azar repetible, entre dos distancias de la entrada (en metros de paseo). */
  puntos(n, sem, { min = 11, max = 60, sep = 12 } = {}) {
    let s = 7; for (const ch of sem) s = s * 31 + ch.charCodeAt(0) >>> 0; const l = this.orden.filter(c => { const d = this.dist[c] * K; return d >= min && d <= max && this.ancho(c) > 6; }), L = l.length > n * 3 ? l : this.orden.filter(c => this.dist[c] * K > 5), m = [];
    for (let t = 0; t < 700 && m.length < n && L.length; t++) { s = s * 1664525 + 1013904223 >>> 0; const p = this.pos(L[(s >>> 8) % L.length]); if (m.every(q => q.distanceTo(p) > sep - t * .017)) m.push(p); } return m;
  }
  /** n sitios libres a cierta distancia de alguien, para que aparezca gente. */
  alrededor(p, a, b, n) { const l = this.orden.filter(c => { const x = this.ix + (c % this.w - this.N) * K, z = this.iz + ((c / this.w | 0) - this.N) * K, d = Math.hypot(x - p.x, z - p.z); return d >= a && d <= b && Math.abs(this.y[c] - p.y) < 9; }), m = [], L = l.length ? l : this.orden; for (let t = 0; t < 300 && m.length < n; t++) { const q = this.pos(L[Math.random() * L.length | 0]); if (m.every(o => o.distanceTo(q) > 1.7 - t * .006)) m.push(q); } return m; }
  /** Campo de distancias hacia una meta. */
  hacia(x, z, F = this.flujo) { const s = this.celda(x, z); if (s < 0) return F; F.fill(-1); F[s] = 0; const q = [s]; for (let i = 0; i < q.length; i++) { const c = q[i]; for (let k = 0; k < 4; k++) { const j = c + V8[k][0] + V8[k][1] * this.w; if (j < 0 || j >= F.length || F[j] >= 0 || !(this.dist[j] >= 0) || Math.abs(this.y[j] - this.y[c]) > 1.4) continue; F[j] = F[c] + 1; q.push(j); } } return F; }
  /** Siguiente paso desde p bajando por el campo F. */
  paso(p, F = this.flujo, v = new THREE.Vector3()) { const c = this.celda(p.x, p.z); if (c < 0 || F[c] < 0) return null; let m = c; for (let r = 0; r < 2; r++) { let b = m; for (const [i, j] of V8) { const q = m + i + j * this.w; if (F[q] >= 0 && F[q] < F[b] && (!i || !j || (F[m + i] >= 0 && F[m + j * this.w] >= 0))) b = q; } m = b; } return this.pos(m, v); }
  camino(x0, z0, x1, z1) { const F = this.hacia(x1, z1, new Int16Array(this.flujo.length)), l = []; let c = this.celda(x0, z0); if (c < 0 || F[c] < 0) return l; while (F[c] > 0 && l.length < 400) { let b = c; for (const [i, j] of V8) { const q = c + i + j * this.w; if (F[q] >= 0 && F[q] < F[b] && (!i || !j || F[c + i] >= 0 && F[c + j * this.w] >= 0) /* en diagonal, sin recortar la esquina de un muro */) b = q; } if (b === c) break; c = b; l.push(this.pos(c)); } return l; }
}
