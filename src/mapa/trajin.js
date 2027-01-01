// El trajín de Poniente entre castillo y castillo: aldeanos a lo suyo, animales, viajeros por los caminos, caravanas asaltadas y velas en el mar.
// Todo sale del sitio: la misma aldea tiene siempre su gente y en la misma agua navega siempre el mismo barco. Cerca se dibuja entero; lejos, lo justo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hornea, Multitud } from '../personajes/multitud.js';
import { Nave } from '../mundo/naves.js';
import { Rebano, Bandada } from '../mundo/animales.js';
import { LUGARES } from '../mundo/lugares.js';
import { banda } from '../cliente/datos/pueblo.js';
import { llamas, suministros } from '../cliente/escenas/encargo.js';
import { terrainHeightAtWorld, landRegionAtMapPoint } from './mundo-terreno.js';
import { mapToWorld, worldToMap } from './mundo-vuelo.js';
import { NODOS } from './geografia.js';
import { tramos } from './suelo-cercano.js';
const { sin, cos, max, min, abs, floor, round, hypot: H, atan2, PI } = Math, dif = a => atan2(sin(a), cos(a)), MAR = -4, fijo = (a, b) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); }, al = (a, b) => a + Math.random() * (b - a);
const TOPE = { baja: { gente: 10, aldeas: 1, naves: 1, velas: 24, via: 8, aves: 8 }, media: { gente: 20, aldeas: 1, naves: 3, velas: 60, via: 16, aves: 14 }, alta: { gente: 30, aldeas: 2, naves: 4, velas: 90, via: 26, aves: 20 }, ultra: { gente: 44, aldeas: 2, naves: 6, velas: 130, via: 36, aves: 28 } };
const DE = { norte: 'stark', hierro: 'greyjoy', rios: 'tully', valle: 'arryn', occidente: 'lannister', corona: 'trono', tormentas: 'baratheon', dominio: 'tyrell', dorne: 'martell', rocadragon: 'targaryen' };
const GENTE = ['anda', 'espera', 'habla1', 'escucha', 'siembra', 'acarrea', 'porta', 'hachea', 'senala', 'corre', 'refugia'], VIAJE = ['anda', 'espera', 'senala', 'corre', 'refugia'], LADRON = ['pelea', 'acomete', 'corre', 'vela', 'cae'], ESCOLTA = ['pelea', 'acomete', 'vela', 'vitorea', 'cae'];
const CASTILLOS = NODOS.filter(n => LUGARES[n.id]).map(n => ({ id: n.id, casa: LUGARES[n.id].casa, ...mapToWorld(n.x, n.y) }));
const tierraDe = (x, z) => { const m = worldToMap({ x, z }); return landRegionAtMapPoint(m.x, m.y); }, costaDe = (x, z) => CASTILLOS.reduce((a, b) => H(b.x - x, b.z - z) < H(a.x - x, a.z - z) ? b : a).casa;
const seco = (x, z) => { const y = terrainHeightAtWorld(x, z); return y == null || y < -2.5 ? null : y; };
/** Mueve una figura horneada hacia (x, z) andando; devuelve lo que le queda. */
const lleva = (f, x, z, v, dt) => { const dx = x - f.p.x, dz = z - f.p.z, k = H(dx, dz); if (k > .15) { const p = min(k, v * dt); f.p.x += dx / k * p; f.p.z += dz / k * p; f.r += dif(atan2(dx, dz) - f.r) * min(1, 6 * dt); } return k; };
const posa = (f, i, t, dt) => { if (f.y == null || (t + i) % 5 === 0) f.y = terrainHeightAtWorld(f.p.x, f.p.z) ?? f.p.y; f.p.y += (f.y - f.p.y) * min(1, 10 * dt); };

/** Una aldea con vecinos: unos charlan, otros van y vienen, otros trabajan el campo; perros, gallinas y su ganado. Si baja un dragón, corren a casa. */
class Aldea {
  constructor(t, v) { this.t = t; this.v = v; this.vivo = true; this.g = []; this.casa = DE[v.reg] ?? 'tully'; this.k = 0; this.monta(); }
  /** Punto junto a la calle: `u` a lo largo, `w` a lo ancho. */
  en(u, w) { const { x, z, g } = this.v; return [x + cos(g) * u - sin(g) * w, z + sin(g) * u + cos(g) * w]; }
  async monta() {
    const n = this.t.tope.gente, esc = this.t.escena, v = this.v; for (const s of ['vecino-', 'vecina-']) { const h = await hornea(s + this.casa, GENTE, .042).catch(() => null); if (!this.vivo) return; if (!h) continue; const m = new Multitud(h, n >> 1); m.l.forEach((f, i) => { const q = fijo(i + (s === 'vecino-' ? 1 : 77), v.g * 13), c = fijo(i + 5, v.g * 7), of = i % 5; f.of = of; f.brio = 1 + q * .4;
        // 0 y 1 conversan de dos en dos, 2 y 3 van de una punta a otra de la calle, 4 trabaja fuera
        const u = (floor(i / 2) - n / 8) * 11 + q * 4, w = of === 4 ? (q > .5 ? 1 : -1) * (44 + c * 26) : (c - .5) * 5, [x, z] = this.en(of < 2 ? u : (q - .5) * 90, of < 2 ? (s === 'vecino-' ? .6 : -.6) + (c - .5) * .3 : w); f.a = [x, z]; f.b = of === 2 || of === 3 ? this.en((c - .5) * 110, w * .8) : of === 4 ? [x + 9 * (c - .5), z + 9 * (q - .5)] : f.a; f.p.set(x, 0, z); f.t0 = q * 20; f.clip = 'espera'; f.obra = ['siembra', 'acarrea', 'hachea'][i % 3]; }); esc.add(m.m); m.h2 = s === 'vecina-'; this.g.push(m); }
    const R = this.r = [], cria = (k, c, x, z, rad) => { const r = new Rebano(esc, k, c, { suelo: seco, estorba: (p, r) => this.t.aparta(p, r) }); for (let i = 0; i < c; i++) r.pon(i, x, z, rad); R.push(r); }, f = v.f; cria('gallina', 9, ...this.en(12, 6), 9); cria('perro', 2, ...this.en(-8, 0), 22); cria(f > .5 ? 'cerdo' : 'cabra', 5, ...this.en(-30, 26), 9); if (v.reg !== 'dorne') cria('vaca', 4, ...this.en(38, -52), 16);
  }
  avanza(dt, dragon, quieto) {
    this.k++; const mi = !quieto && dragon.y - this.v.y < 70 ? { x: dragon.x, z: dragon.z, r: 60 } : null; for (const m of this.g) { m.l.forEach((f, i) => {
      const L = H(f.p.x - dragon.x, f.p.z - dragon.z), h = dragon.y - f.p.y; f.t0 += dt; if (mi && L < 80) f.miedo = al(5, 9); else f.miedo = max(0, (f.miedo ?? 0) - dt); let clip = 'espera';
      if (f.miedo > 0) { const k = this.t.puerta(f); if (k && lleva(f, k[0], k[1], 4.2, dt) > 1) clip = 'corre'; else clip = 'refugia'; }
      else if (L < 260 && h < 160 && f.of !== 2) { clip = 'senala'; f.r += dif(atan2(dragon.x - f.p.x, dragon.z - f.p.z) - f.r) * min(1, 3 * dt); }
      else if (f.of < 2) { if (lleva(f, ...f.a, 1.3, dt) > .2) clip = 'anda'; else { clip = (f.t0 / 6 | 0) % 2 === (m.h2 ? 1 : 0) ? 'habla1' : 'escucha'; const [x, z] = this.en(0, 0), g = this.v.g, w = -(f.p.x - x) * sin(g) + (f.p.z - z) * cos(g); f.r += dif((w > 0 ? atan2(sin(g), -cos(g)) : atan2(-sin(g), cos(g))) - f.r) * min(1, 4 * dt); } }
      else { const d = f.vuelta ? f.a : f.b; if ((f.para = (f.para ?? 0) - dt) > 0) clip = f.of === 4 ? f.obra : 'espera'; else if (lleva(f, d[0], d[1], f.brio, dt) > .3) clip = f.of === 4 && f.obra === 'acarrea' ? 'porta' : 'anda'; else { f.vuelta = !f.vuelta; f.para = f.of === 4 ? al(9, 20) : al(2, 7); } }
      this.t.aparta(f.p, .45); posa(f, i, this.k, dt); m.pon(f, clip); }); m.avanza(dt); }
    for (const r of this.r ?? []) r.avanza(dt, mi);
  }
  quita() { this.vivo = false; for (const m of [...this.g, ...this.r ?? []]) m.quita(); }
}
/** Viajeros por el camino real, cada uno a su paso, y sin salirse de él. */
class Viajeros {
  constructor(t, casa) { this.t = t; this.casa = casa; this.vivo = true; this.g = []; this.k = 0; this.monta(); }
  async monta() { const n = this.t.tope.via; for (const [q, c] of [['vecino-' + this.casa, n >> 1], ['vecina-' + this.casa, n >> 2], [this.casa === 'trono' ? 'capadorada' : 'guardia-' + this.casa, max(2, n >> 2)]]) { const h = await hornea(q, q.startsWith('ve') ? VIAJE : ['anda', 'vela', 'senala'], .042).catch(() => null); if (!this.vivo) return; if (!h) continue; const m = new Multitud(h, c); m.l.forEach(f => { f.fuera = true; f.clip = 'anda'; }); m.tropa = !q.startsWith('ve'); this.t.escena.add(m.m); this.g.push(m); } }
  siembra(f, i, ojo, m) { const T = this.t.vias, l = this.t.cercaVia; if (!l.length) { f.fuera = true; return; } const pareja = i % 2 ? m.l[i - 1] : null; if (pareja && !pareja.fuera) { f.s0 = pareja.s0; f.u = max(0, pareja.u - .02); f.d = pareja.d; f.w = pareja.w + 1.1; } else { f.s0 = l[Math.random() * l.length | 0]; f.u = Math.random(); f.d = Math.random() < .5 ? 1 : -1; f.w = f.d * (1.2 + Math.random() * 2.2); } const q = T[f.s0]; f.p.set(q.ax + (q.bx - q.ax) * f.u, 0, q.az + (q.bz - q.az) * f.u); f.y = null; f.fuera = seco(f.p.x, f.p.z) == null; f.v = m.tropa ? 1.4 : pareja?.v ?? 1.1 + Math.random() * .35; }
  avanza(dt, ojo, dragon, quieto) {
    const T = this.t.vias; this.k++; for (const m of this.g) { m.l.forEach((f, i) => { if (f.fuera || H(f.p.x - ojo.x, f.p.z - ojo.z) > 760) { if ((this.k + i) % 20 === 0) this.siembra(f, i, ojo, m); return; } const L = H(f.p.x - dragon.x, f.p.z - dragon.z), h = dragon.y - f.p.y; f.miedo = !quieto && L < 70 && h < 60 ? al(4, 8) : max(0, (f.miedo ?? 0) - dt); let q = T[f.s0], len = H(q.bx - q.ax, q.bz - q.az), clip = 'anda', v = f.v; if (f.miedo > 0 && !m.tropa) { v = 4.2; clip = 'corre'; } else if (L < 150 && h < 110 && i % 3 === 0) { v = 0; clip = 'senala'; f.r += dif(atan2(dragon.x - f.p.x, dragon.z - f.p.z) - f.r) * min(1, 3 * dt); }
        f.u += f.d * v * dt / len; if (f.u > 1 || f.u < 0) { const s = f.s0 + f.d, o = T[s], ok = o && (f.d > 0 ? H(o.ax - q.bx, o.az - q.bz) : H(o.bx - q.ax, o.bz - q.az)) < 1; if (ok) { f.s0 = s; f.u = f.d > 0 ? f.u - 1 : f.u + 1; q = o; len = H(q.bx - q.ax, q.bz - q.az); } else { f.d *= -1; f.u = max(0, min(1, f.u)); } }
        const dx = (q.bx - q.ax) / len, dz = (q.bz - q.az) / len, x = q.ax + (q.bx - q.ax) * f.u + dz * f.w, z = q.az + (q.bz - q.az) * f.u - dx * f.w; if (v) lleva(f, x, z, v * 1.4, dt); this.t.aparta(f.p, .45); posa(f, i, this.k, dt); m.pon(f, clip); }); m.avanza(dt); }
  }
  quita() { this.vivo = false; for (const m of this.g) m.quita(); }
}
/** Una caravana asaltada: unos pegan, otros aguantan. Si baja un dragón, los asaltantes ponen pies en polvorosa y la escolta lo celebra. */
class Asalto {
  constructor(t, a) { this.t = t; this.a = a; this.vivo = true; this.est = 'pelea'; this.k = 0; this.q = 0; this.monta(); }
  async monta() {
    const a = this.a, esc = this.t.escena, g = this.g = new THREE.Group(); g.name = 'asalto'; for (const [d, r] of [[0, 0], [6.5, .3], [-6.2, -.9]]) { const c = suministros(), x = a.x + a.dx * d, z = a.z + a.dz * d; c.position.set(x, terrainHeightAtWorld(x, z) ?? a.y, z); c.rotation.set(d < 0 ? .1 : 0, atan2(a.dx, a.dz) + r, d < 0 ? .5 : 0); g.add(c); } const f = llamas(.95, 34); f.position.copy(g.children[2].position); g.add(f); esc.add(g);
    const l = banda(null, a.casa)?.[0] ?? 'bandido', hl = await hornea(l, LADRON, .042), he = await hornea(a.casa === 'trono' ? 'capadorada' : 'guardia-' + a.casa, ESCOLTA, .042); if (!this.vivo) return; this.L = new Multitud(hl, 9); this.E = new Multitud(he, 6); this.L.l.forEach((f, i) => { const s = i % 2 ? 1 : -1, d = (floor(i / 2) - 2) * 2.7, w = s * 3.9; f.p.set(a.x + a.dx * d + a.dz * w, 0, a.z + a.dz * d - a.dx * w); f.r = atan2(-a.dz * s, a.dx * s); f.t = i * .7; f.clip = i % 3 ? 'pelea' : 'acomete'; }); this.E.l.forEach((f, i) => { const s = i % 2 ? 1 : -1, d = (floor(i / 2) - 1) * 2.7, w = s * 2.5; f.p.set(a.x + a.dx * d + a.dz * w, 0, a.z + a.dz * d - a.dx * w); f.r = atan2(a.dz * s, -a.dx * s); f.t = i * .9 + .4; f.clip = i % 3 ? 'pelea' : 'acomete'; }); if (this.est === 'salvada') this.L.l.forEach(f => f.fuera = true); esc.add(this.L.m, this.E.m);
  }
  avanza(dt, dragon, quieto) {
    if (!this.E) return; this.k++; const a = this.a, L = H(a.x - dragon.x, a.z - dragon.z); this.q += dt; if (this.est === 'pelea' && this.q > 1 && (quieto ? L < 34 : L < 95 && dragon.y - a.y < 75)) { this.est = 'salvada'; this.q = 0; this.t.salvadas.add(a.i); this.t.alSalvar?.(a.casa); }
    const huye = this.est === 'salvada'; this.L.l.forEach((f, i) => { if (f.fuera) return; if (huye) { const e = atan2(f.p.x - dragon.x, f.p.z - dragon.z) + (i - 4) * .14; lleva(f, f.p.x + sin(e) * 20, f.p.z + cos(e) * 20, 4.8, dt); this.L.pon(f, 'corre'); if (this.q > 16 || seco(f.p.x, f.p.z) == null) f.fuera = true; } else if (f.clip === 'cae' && f.t > 7) this.L.pon(f, 'pelea', 0); posa(f, i, this.k, dt); }); this.E.l.forEach((f, i) => { if (huye) this.E.pon(f, this.q < 14 ? 'vitorea' : 'vela'); posa(f, i, this.k, dt); }); this.L.avanza(dt); this.E.avanza(dt);
  }
  quita() { this.vivo = false; this.L?.quita(); this.E?.quita(); if (this.g) { this.g.removeFromParent(); this.g.traverse(o => o.geometry?.dispose()); } }
}
/** Vela lejana: casco, palo y trapo hinchado en ciento y pico triángulos. */
function velero() {
  const pinta = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; }, casco = new THREE.CylinderGeometry(1, 1, 1, 14, 3), p = casco.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i) + .5; p.setXYZ(i, x * 3.4 * (.45 + .55 * y), y * 3.2 - .6 + abs(z) ** 3 * 2.2 * y, z * 14.2 * (.8 + .2 * y)); } casco.computeVertexNormals();
  const vela = new THREE.PlaneGeometry(10.5, 9.5, 6, 5), q = vela.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 2.4 * (1 - (q.getX(i) / 5.6) ** 2) * (1 - (q.getY(i) / 6) ** 2)); vela.computeVertexNormals(); vela.translate(0, 10.6, .4);
  return mergeGeometries([pinta(casco, '#4a3626'), pinta(new THREE.CylinderGeometry(.18, .28, 17, 6).translate(0, 8.4, 0), '#3b2b1e'), pinta(new THREE.CylinderGeometry(.16, .16, 11.4, 5).rotateZ(PI / 2).translate(0, 15.3, .3), '#3b2b1e'), pinta(vela, '#ffffff')]);
}
const CELDA = 1000, TRAPO = { stark: '#b9bdc0', lannister: '#a3222c', baratheon: '#c99b34', targaryen: '#3a2226', tyrell: '#7f9a68', martell: '#cf7a3a', greyjoy: '#4a4c4a', arryn: '#8fb0cd', tully: '#7f93b4', trono: '#a8474a' };
/** Todo lo que navega. Una casilla de mar, un barco; siempre el mismo. */
class Mares {
  constructor(t) { this.t = t; this.celdas = new Map(); this.naves = new Map(); this.V = new THREE.InstancedMesh(velero(), new THREE.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: .9 }), t.tope.velas); this.V.name = 'velas'; this.V.frustumCulled = false; this.V.setColorAt(0, new THREE.Color('#fff')); this.V.count = 0; t.escena.add(this.V); this.l = []; this.cd = 0; this.c = new THREE.Color(); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.U = new THREE.Vector3(1, 1, 1); this.P = new THREE.Vector3(); }
  celda(a, b) {
    const k = a + ',' + b; if (this.celdas.has(k)) return this.celdas.get(k); let r = null; const x = (a + .25 + fijo(a, b + 3) * .5) * CELDA, z = (b + .25 + fijo(b, a + 9) * .5) * CELDA, hondo = (x, z) => { const h = terrainHeightAtWorld(x, z); return h == null || h < -9; }, orilla = () => { for (let i = 0; i < 8; i++) if (terrainHeightAtWorld(x + cos(i * .785) * 3800, z + sin(i * .785) * 3800) != null) return true; return false; };
    // cerca de tierra se navega mucho; mar adentro, poco
    if (hondo(x, z) && fijo(a * 3 + 1, b * 5 + 2) < (orilla() ? .9 : .45)) { let ok = true; const A = 120 + fijo(a, b) * 170, B = 90 + fijo(b, a) * 120; for (let i = 0; ok && i < 10; i++) ok = hondo(x + sin(i * .628) * (A + 26), z + cos(i * .628) * (B + 26)); if (ok) r = { k, x, z, A, B, w: 3.4 / max(A, B) * (fijo(a + 2, b) > .5 ? 1 : -1), f: fijo(a, b + 7) * 6.28, casa: costaDe(x, z), guerra: fijo(a + 6, b + 1) > .55 }; }
    if (this.celdas.size > 3000) this.celdas.clear(); this.celdas.set(k, r); return r;
  }
  donde(c, t) { const a = c.f + t * c.w, x = c.x + sin(a) * c.A, z = c.z + cos(a) * c.B, dx = cos(a) * c.A * c.w, dz = -sin(a) * c.B * c.w; return { x, z, r: atan2(dx, dz), v: H(dx, dz) }; }
  avanza(dt, ojo) {
    const T = this.T = (this.T ?? 0) + dt, tope = this.t.tope; if ((this.cd -= dt) <= 0) { this.cd = .7; const a0 = floor(ojo.x / CELDA), b0 = floor(ojo.z / CELDA), N = 7, l = []; for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const c = this.celda(a0 + i, b0 + j); if (c) l.push(c); } for (const c of l) { const p = this.donde(c, T); c.d = H(p.x - ojo.x, p.z - ojo.z); } l.sort((a, b) => a.d - b.d); this.l = l.slice(0, tope.velas);
      const cerca = this.l.filter(c => c.d < 1500).slice(0, tope.naves), si = new Set(cerca.map(c => c.k)); for (const c of cerca) if (!this.naves.has(c.k) && !this.creando) { this.creando = true; const q = { c, n: null }; this.naves.set(c.k, q); Nave.crea(c.casa, c.guerra ? (c.casa === 'trono' ? 'capadorada' : 'guardia-' + c.casa) : 'vecino-' + c.casa, this.t.escena, { celda: .06 }).then(n => { this.creando = false; if (!this.t.vivo || this.naves.get(c.k) !== q) return n.quita(); q.n = n; }).catch(e => { this.creando = false; this.naves.delete(c.k); console.warn('nave', e); }); }
      for (const [k, q] of this.naves) if (!si.has(k) && q.n && (q.c.d > 1750 || this.naves.size > tope.naves)) { q.n.quita(); this.naves.delete(k); } }
    let n = 0; for (const c of this.l) { const p = this.donde(c, T), q = this.naves.get(c.k); if (q?.n) { q.n.pon(p.x, MAR, p.z, p.r, p.v, dt, { boga: c.guerra ? .8 : .35, cae: c.w * 3 }); continue; } this.E.set(.02 * sin(T * .8 + c.f), p.r, .04 * sin(T * .6 + c.f * 2)); this.V.setMatrixAt(n, this.M.compose(this.P.set(p.x - ojo.x, MAR, p.z - ojo.z), this.Q.setFromEuler(this.E), this.U)); this.V.setColorAt(n++, this.c.set(TRAPO[c.casa] ?? '#cfc4ac').lerp(new THREE.Color('#e4dcc8'), c.guerra ? .15 : .7)); }
    this.V.count = n; this.V.position.set(ojo.x, 0, ojo.z); this.V.instanceMatrix.needsUpdate = this.V.instanceColor.needsUpdate = true;
  }
  /** ¿Hay un barco a menos de `r`? */
  quita() { for (const q of this.naves.values()) q.n?.quita(); this.V.removeFromParent(); this.V.geometry.dispose(); this.V.material.dispose(); this.V.dispose(); }
}
export class Trajin {
  constructor(escena, campina, perfil, salvadas = []) { this.escena = escena; this.campina = campina; this.tope = TOPE[perfil] ?? TOPE.media; this.vivo = true; this.aldeas = new Map(); this.asaltos = new Map(); this.salvadas = new Set(salvadas); this.vias = tramos().map((t, i) => ({ ...t, i })); this.cercaVia = []; this.cd = 0; this.mares = new Mares(this); this.vuelan('gaviota'); /* ya puestas, su material se prepara antes de despegar */ }
  vuelan(k) { this.aves?.quita(); this.aves = new Bandada(this.escena, k, this.tope.aves); this.aves.c.set(1e9, 0, 0); }
  /** Dónde asaltan: un tramo de cada muchos, siempre los mismos, lejos de castillos y en llano. */
  emboscada(i) { const t = this.vias[i]; if (t.rio || fijo(i, 41) > .16) return null; if (t.em !== undefined) return t.em; const x = (t.ax + t.bx) / 2, z = (t.az + t.bz) / 2, L = H(t.bx - t.ax, t.bz - t.az), y = seco(x, z); let ok = y != null && y > 0 && !CASTILLOS.some(c => H(c.x - x, c.z - z) < 620); for (let k = 0; ok && k < 4; k++) { const q = seco(x + cos(k * 1.57) * 9, z + sin(k * 1.57) * 9); if (q == null || abs(q - y) > 2.4) ok = false; } return t.em = ok ? { i, x, z, y, dx: (t.bx - t.ax) / L, dz: (t.bz - t.az) / L, casa: DE[tierraDe(x, z)] ?? 'tully' } : null; }
  /** Fuera de las casas de la aldea. */
  aparta(p, r) { for (const c of this.campina.casas) { const dx = p.x - c[0], dz = p.z - c[2], d = H(dx, dz), R = c[3] * .92 + r; if (d < R) { const k = d || 1; p.x = c[0] + dx / k * R; p.z = c[2] + dz / k * R; } } }
  /** La casa más cercana donde meterse. */
  puerta(f) { let m = null, d = 60; for (const c of this.campina.casas) { const q = H(c[0] - f.p.x, c[2] - f.p.z) - c[3]; if (q < d) { d = q; m = c; } } return m && [m[0], m[2]].map((v, i) => v + ((i ? f.p.z : f.p.x) - v) / (H(f.p.x - m[0], f.p.z - m[2]) || 1) * (m[3] + .5)); }
  avanza(dt, ojo, dragon, quieto) {
    if ((this.cd -= dt) <= 0) { this.cd = .6;
      const l = (this.campina.vistas ?? []).map(v => [H(v.x - ojo.x, v.z - ojo.z), v]).filter(q => q[0] < 620).sort((a, b) => a[0] - b[0]).slice(0, this.tope.aldeas).map(q => q[1]), si = new Set(l); for (const v of l) if (!this.aldeas.has(v)) this.aldeas.set(v, new Aldea(this, v)); for (const [v, a] of this.aldeas) if (!si.has(v) && (H(v.x - ojo.x, v.z - ojo.z) > 760 || this.aldeas.size > this.tope.aldeas)) { a.quita(); this.aldeas.delete(v); }
      this.cercaVia = []; const em = []; for (const t of this.vias) { const d = H((t.ax + t.bx) / 2 - ojo.x, (t.az + t.bz) / 2 - ojo.z); if (!t.rio && d < 1500) { const L = H(t.bx - t.ax, t.bz - t.az); if (d < 620 + L / 2) this.cercaVia.push(t.i); const e = this.emboscada(t.i); if (e && d < 900 && !this.salvadas.has(t.i)) em.push([d, e]); } } em.sort((a, b) => a[0] - b[0]); if (em[0] && !this.asaltos.has(em[0][1].i) && this.asaltos.size < 1) this.asaltos.set(em[0][1].i, new Asalto(this, em[0][1])); for (const [i, a] of this.asaltos) if (H(a.a.x - ojo.x, a.a.z - ojo.z) > 1100) { a.quita(); this.asaltos.delete(i); }
      const casa = DE[tierraDe(ojo.x, ojo.z)]; if (this.cercaVia.length && casa && (!this.via || this.via.casa !== casa)) { this.via?.quita(); this.via = new Viajeros(this, casa); }
      // cuervos sobre tierra, gaviotas en la costa; siempre un poco por delante, a media altura
      const h = terrainHeightAtWorld(ojo.x, ojo.z), k = h == null || h < 6 ? 'gaviota' : 'cuervo'; if (this.aves.k !== k) this.vuelan(k); if (H(this.aves.c.x - ojo.x, this.aves.c.z - ojo.z) > 480) { const a = al(0, 6.28), x = ojo.x + sin(a) * 300, z = ojo.z + cos(a) * 300; this.aves.pon(x, max(MAR, terrainHeightAtWorld(x, z) ?? MAR) + 14, z); } }
    for (const a of this.aldeas.values()) a.avanza(dt, dragon, quieto); for (const a of this.asaltos.values()) a.avanza(dt, dragon, quieto); this.via?.avanza(dt, ojo, dragon, quieto); this.aves?.avanza(dt); this.mares.avanza(dt, ojo);
  }
  quita() { this.vivo = false; for (const a of [...this.aldeas.values(), ...this.asaltos.values()]) a.quita(); this.via?.quita(); this.aves?.quita(); this.mares.quita(); }
}
