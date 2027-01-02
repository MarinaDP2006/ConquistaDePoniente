// Peces: bancos que siguen el agua honda, se apartan de quien nada y de vez en cuando saltan. Una sola malla instanciada para todos.
// Y las ondas que deja en la superficie lo que entra, sale o bracea.
import * as THREE from 'three';
import { viento } from '../personajes/taller.js';
import { son } from '../cliente/nucleo/audio.js';
const S = Math.sin, C = Math.cos, M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), T = new THREE.Vector3(), K = new THREE.Color(), dif = a => Math.atan2(S(a), C(a));
/** Un pez de un metro mirando a +Z: lomo oscuro, flanco de plata, vientre claro. Cola de media luna y aletas de dos caras. */
function cuerpo() {
  const p = [], c = [], ix = [], n = 8, an = [[.5, .012, .016], [.44, .05, .062], [.3, .078, .118], [.1, .086, .15], [-.1, .066, .122], [-.28, .034, .062], [-.38, .016, .034]], lomo = [.05, .085, .1], plata = [.52, .58, .6], vientre = [.78, .78, .72], tinta = (...v) => c.push(...v);
  for (const [z, a, h] of an) for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, y = C(t); p.push(S(t) * a, y * h, z); tinta(...(y > .45 ? lomo : y > -.5 ? plata : vientre)); }
  for (let k = 0; k < an.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); }
  for (let i = 1; i < n - 1; i++) ix.push(0, i, i + 1);
  const aleta = (...v) => { const b = p.length / 3; for (const q of v) { p.push(...q); tinta(.1, .14, .15); } ix.push(b, b + 1, b + 2, b + 2, b + 1, b); };
  aleta([0, 0, -.35], [0, .17, -.56], [0, .01, -.45]); aleta([0, 0, -.35], [0, -.01, -.45], [0, -.17, -.56]); aleta([0, .13, .14], [0, .21, -.06], [0, .1, -.13]); aleta([0, -.1, -.1], [0, -.17, -.24], [0, -.055, -.27]); for (const l of [1, -1]) aleta([l * .07, -.04, .22], [l * .18, -.1, .08], [l * .06, -.06, .12]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
let aro;
/** Anillos que se abren sobre el agua. Pocas mallas que se turnan. */
export class Ondas {
  constructor(escena, n = 8) {
    if (!aro) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 20, 64, 64, 63); for (const [k, a] of [[0, 0], [.45, .12], [.62, .75], [.7, .2], [.84, .5], [1, 0]]) g.addColorStop(k, `rgba(226,238,240,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); aro = new THREE.CanvasTexture(c); aro.colorSpace = THREE.SRGBColorSpace; }
    this.g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.l = Array.from({ length: n }, () => { const m = new THREE.Mesh(this.g, new THREE.MeshStandardMaterial({ map: aro, transparent: true, depthWrite: false, roughness: .6 })); m.visible = false; m.renderOrder = 3; m.name = 'onda'; m.t = 9; escena.add(m); return m; }); this.i = 0;
  }
  pon(x, y, z, r = 1) { const m = this.l[this.i++ % this.l.length]; m.t = 0; m.r = r; m.position.set(x, y + .06, z); m.visible = true; }
  avanza(dt) { for (const m of this.l) if (m.visible) { m.t += dt; const k = m.t / 1.5; if (k >= 1) { m.visible = false; continue; } const e = m.r * (.5 + 2.6 * Math.sqrt(k)); m.scale.set(e, 1, e); m.material.opacity = .7 * (1 - k) ** 1.4; } }
  quita() { for (const m of this.l) { m.removeFromParent(); m.material.dispose(); } this.g.dispose(); }
}
/** El aire que se le escapa a quien bucea: suben bamboleándose, crecen y se acaban en la superficie. */
export class Burbujas {
  constructor(escena, n = 36) { this.m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#d8f2f4', transparent: true, opacity: .42, roughness: .08, depthWrite: false }), n); this.m.name = 'burbujas'; this.m.frustumCulled = false; this.m.count = 0; this.l = []; this.n = n; this.cd = 0; this.M = new THREE.Matrix4(); escena.add(this.m); }
  /** `p`: de quién salen; `cota`: dónde acaba el agua; `hondo`: si tiene la cabeza dentro. */
  avanza(dt, p, cota, hondo) { if (hondo && (this.cd -= dt) <= 0) { const k = Math.random() < .3 ? 6 : 1; this.cd = k > 1 ? 1.3 : .22; for (let i = 0; i < k && this.l.length < this.n; i++) this.l.push({ x: p.x + (Math.random() - .5) * .3, y: p.y + 1 + Math.random() * .3, z: p.z + (Math.random() - .5) * .3, r: .012 + Math.random() * .03, f: Math.random() * 6 }); } let i = 0; this.l = this.l.filter(b => { b.y += (.7 + b.r * 14) * dt; b.f += dt * 7; b.r *= 1 + .12 * dt; return b.y < cota; }); for (const b of this.l) this.m.setMatrixAt(i++, this.M.makeScale(b.r, b.r * .8, b.r).setPosition(b.x + Math.sin(b.f) * .04, b.y, b.z + Math.cos(b.f * .8) * .04)); this.m.count = i; if (i) this.m.instanceMatrix.needsUpdate = true; }
  quita() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); this.m.dispose(); }
}
const POR = { baja: 4, media: 7, alta: 10, ultra: 14 };
export class Peces {
  /** `agua(x,z)`: cota del agua o nada si es tierra; `fondo(x,z)`: cota del suelo, o nada en mar abierto. */
  constructor(escena, { agua, fondo, nivel = 'media', azar = Math.random }) {
    this.agua = agua; this.fondo = fondo; this.r = azar; const n = POR[nivel] ?? 7, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .25, side: THREE.DoubleSide });
    m.onBeforeCompile = s => { s.uniforms.uT = viento; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fq=length(instanceMatrix[0].xyz)*60.;transformed.x+=sin(uT*9.+position.z*5.5+fq)*.16*smoothstep(.3,-.55,position.z);'); }; m.customProgramCacheKey = () => 'pez';
    this.b = []; let k = 0; for (let i = 0; i < n; i++) { const gordo = i % 4 === 3, cu = gordo ? 4 : 13, l = []; for (let j = 0; j < cu; j++) l.push({ x: (azar() - .5) * (gordo ? 5 : 2.6), y: (azar() - .5) * 1.1, z: (azar() - .5) * (gordo ? 7 : 4.4), f: azar() * 6.3, e: (gordo ? 1.25 : .42) * (.8 + azar() * .45), i: k++ }); this.b.push({ l, gordo, x: 0, z: 0, y: 0, a: 0, v: 0, da: 0, h: 1.2, vivo: false }); }
    this.m = new THREE.InstancedMesh(cuerpo(), m, k); this.m.frustumCulled = false; this.m.name = 'peces'; for (const b of this.b) for (const q of b.l) { this.m.setColorAt(q.i, K.setHSL(b.gordo ? .55 : .08 + .5 * ((q.i * .37) % 1), .12, .62 + .2 * azar())); this.m.setMatrixAt(q.i, M.makeScale(0, 0, 0)); } this.m.visible = false; escena.add(this.m); this.ondas = new Ondas(escena); this.aire = new Burbujas(escena); this.salta = 3; this.turno = 0;
  }
  /** ¿Cabe un banco aquí? Devuelve la cota del agua, y deja en `hay` cuánta hondura hay. */
  cabe(x, z) { const a = this.agua(x, z); if (a == null) return null; const s = this.fondo(x, z); this.hay = s == null ? 14 : a - s; return this.hay > 1.3 ? a : null; }
  nace(b, p, cerca) { const a = this.r() * 6.283, d = (cerca ? 7 : 26) + this.r() * 38, x = p.x + S(a) * d, z = p.z + C(a) * d, n = this.cabe(x, z); if (n == null) return; Object.assign(b, { x, z, n, hay: this.hay, h: Math.min(this.hay * .5, .6 + this.r() * (b.gordo ? 2.4 : 1.5)), a: this.r() * 6.283, da: 0, v: .8, vivo: true, e: 0 }); b.y = n - b.h; }
  /** `p`: quien mira; `nada`: si está dentro del agua. */
  avanza(dt, p, nada = false) {
    this.ondas.avanza(dt); { const a = nada || this.aire.l.length ? this.agua(p.x, p.z) ?? p.y : 0; this.aire.avanza(dt, p, a, nada && p.y + 1.45 < a); } const cota = this.b.find(b => b.vivo)?.n ?? this.agua(p.x, p.z) ?? p.y; if (p.y - cota > 110) { this.m.visible = false; return; }
    let hay = false; this.turno++; for (const [i, b] of this.b.entries()) {
      if (b.vivo && Math.hypot(b.x - p.x, b.z - p.z) > 78) { b.vivo = false; for (const q of b.l) this.m.setMatrixAt(q.i, M.makeScale(0, 0, 0)); }
      if (!b.vivo) { if ((this.turno + i) % 5 === 0) this.nace(b, p, this.primera !== true); if (!b.vivo) continue; }
      hay = true; const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), susto = nada && d < 5; b.e = Math.min(1, b.e + dt * .8);
      if ((this.turno + i) % 6 === 0) { const L = 4.5, n = this.cabe(b.x + S(b.a) * L, b.z + C(b.a) * L); if (n == null) { b.da = (b.lado ??= this.r() < .5 ? 1 : -1) * 2.2; b.orilla = true; } else { if (b.orilla) { b.orilla = false; b.lado = null; } b.n = n; b.hay = this.hay; b.da = (this.r() - .5) * .9; } }
      if (susto) { b.a += dif(Math.atan2(dx, dz) - b.a) * (1 - Math.exp(-7 * dt)); b.v += (4.6 - b.v) * (1 - Math.exp(-8 * dt)); } else { b.a += b.da * dt; b.v += ((b.gordo ? 1.7 : .95) - b.v) * (1 - Math.exp(-1.2 * dt)); }
      const x = b.x + S(b.a) * b.v * dt, z = b.z + C(b.a) * b.v * dt; if (!b.orilla || this.cabe(x, z) != null) { b.x = x; b.z = z; } else b.a += dt * 3 * (b.lado ?? 1); b.y += (b.n - Math.min(b.h, b.hay - .5) - b.y) * (1 - Math.exp(-1.5 * dt)); const t = viento.value, s = S(b.a), c = C(b.a);
      for (const q of b.l) { if (q.sal) continue; const ox = q.x + S(t * .7 + q.f) * .35, oz = q.z + S(t * .45 + q.f * 2) * .5, abre = susto ? 1.5 : 1; P.set(b.x + (ox * c + oz * s) * abre, Math.min(b.n - .22 - q.e * .15, Math.max(b.n - b.hay + .2, b.y + q.y + S(t * .6 + q.f) * .15)), b.z + (-ox * s + oz * c) * abre); E.set(0, b.a + S(t * .7 + q.f + 1.5) * .22, 0); this.m.setMatrixAt(q.i, M.compose(P, Q.setFromEuler(E), T.setScalar(q.e * b.e))); }
    }
    this.primera = true; this.brinca(dt, p); this.m.visible = hay; if (hay) this.m.instanceMatrix.needsUpdate = true;
  }
  /** Uno salta: sale de morro, se arquea y entra con su anillo. */
  brinca(dt, p) {
    if ((this.salta -= dt) < 0 && !this.sal) { this.salta = 4 + this.r() * 8; const l = this.b.filter(b => b.vivo && Math.hypot(b.x - p.x, b.z - p.z) < 45), b = l[this.r() * l.length | 0]; if (b) { const q = b.l[this.r() * b.l.length | 0]; q.sal = true; this.sal = { q, b, t: 0, x: b.x, z: b.z, a: b.a, n: b.n, v: 3.4 + q.e }; this.ondas.pon(b.x, b.n, b.z, .5 + q.e * .5); } }
    const J = this.sal; if (!J) return; J.t += dt; const h = J.v * J.t - 4.9 * J.t * J.t, w = J.t * 2.1; if (h < -.25) { J.q.sal = false; this.sal = null; this.ondas.pon(J.x + S(J.a) * w, J.n, J.z + C(J.a) * w, .8 + J.q.e * .7); if (Math.hypot(J.x - p.x, J.z - p.z, J.n - p.y) < 22) son.agua(); return; }
    E.set(-Math.atan2(J.v - 9.8 * J.t, 2.1), J.a, S(J.t * 9) * .3, 'YXZ'); this.m.setMatrixAt(J.q.i, M.compose(P.set(J.x + S(J.a) * w, J.n + h, J.z + C(J.a) * w), Q.setFromEuler(E), T.setScalar(J.q.e)));
  }
  quita() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); this.m.dispose(); this.ondas.quita(); this.aire.quita(); }
}
