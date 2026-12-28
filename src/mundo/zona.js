// Una zona viva: terreno, obra, cielo, colisiones y ambiente.
import * as THREE from 'three';
import { Obra } from './obra.js';
import { LUGARES } from './lugares.js';
import { Terreno, Cielo, mar, arboleda, Hierba, copos, BIOMAS, relieve } from './paisaje.js';
import { materia, semilla, fotosListas } from '../cliente/nucleo/texturas.js';
import { viento } from '../personajes/taller.js';
const S = THREE.MathUtils.smoothstep, T = 2 * Math.PI;
Object.assign(Obra.prototype, {
  /** ¿Hay obra ahí? (para no plantar hierba dentro de las paredes) */
  dentro(x, z, y) { for (const c of this.cerca(x, z)) { if (c.y1 < y + .2) continue; if (c.rad ? Math.hypot(x - c.x, z - c.z) < c.rad + .2 : (() => { const a = x - c.x, b = z - c.z; return Math.abs(a * c.c - b * c.s) < c.hx + .2 && Math.abs(a * c.s + b * c.c) < c.hz + .2; })()) return true; } return false; },
  indexa() { this.R = new Map(); const k = 12; for (const c of this.col) for (let i = Math.floor((c.x - c.r) / k); i <= Math.floor((c.x + c.r) / k); i++) for (let j = Math.floor((c.z - c.r) / k); j <= Math.floor((c.z + c.r) / k); j++) { const q = i * 4096 + j; (this.R.get(q) ?? this.R.set(q, []).get(q)).push(c); } },
  cerca(x, z) { return this.R?.get(Math.floor(x / 12) * 4096 + Math.floor(z / 12)) ?? []; },
  cara(x, y, z, ry, r) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.lineCap = 'round'; const tr = (w, col, f) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); f(); g.stroke(); }; g.fillStyle = '#2a0a08'; for (const s of [-1, 1]) { g.save(); g.translate(128 + s * 40, 92); g.rotate(s * .28); g.beginPath(); g.ellipse(0, 0, 21, 11, 0, 0, 6.3); g.fill(); g.restore(); tr(7, '#4a2a20', () => { g.moveTo(128 + s * 14, 72); g.quadraticCurveTo(128 + s * 46, 52, 128 + s * 74, 82); }); tr(6, '#a5141a', () => { g.moveTo(128 + s * 40, 98); g.bezierCurveTo(128 + s * 46, 130, 128 + s * 36, 160, 128 + s * 44, 206); }); tr(4, '#8c1117', () => { g.moveTo(128 + s * 49, 98); g.lineTo(128 + s * 54, 170); }); } tr(7, '#4a2a20', () => { g.moveTo(126, 84); g.quadraticCurveTo(114, 124, 118, 142); g.lineTo(138, 144); }); g.beginPath(); g.ellipse(128, 184, 32, 14, 0, 0, 6.3); g.fill(); tr(5, '#a5141a', () => { g.moveTo(118, 194); g.lineTo(116, 240); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const a = .9, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, 2.4, 16, 1, true, ry - a / 1.1, a * 1.8), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .9, side: 2, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, z); this.grupo.add(m); },
  leon(x, y, z, ry, s) { const g = [], e = (r, a, b, c, sx = 1, sy = 1, sz = 1) => { const q = new THREE.SphereGeometry(r, 18, 12); q.scale(sx, sy, sz); q.translate(a, b, c); g.push(q); }, p = (r0, r1, h, a, b, c, rx = 0) => { const q = new THREE.CylinderGeometry(r1, r0, h, 12); q.rotateX(rx); q.translate(a, b, c); g.push(q); }; e(.62, 0, 1.25, -.35, .85, 1.05, 1.35); e(.66, 0, 1.75, .25, .95, 1.25, .9); e(.72, 0, 2.55, .42, 1, 1.05, .85); e(.42, 0, 2.6, .82, .9, 1, .9); e(.24, 0, 2.45, 1.18, 1.05, .8, 1); for (const k of [-1, 1]) { p(.2, .17, 1.5, k * .32, .75, .72); e(.23, k * .32, .12, .9, 1, .6, 1.5); e(.42, k * .42, .55, -.6, .7, 1.1, 1.2); e(.2, k * .46, .12, -.15, 1, .6, 1.6); e(.13, k * .32, 3.05, .62); for (let i = 0; i < 7; i++) e(.24, k * (.42 + sin(i) * .1), 1.8 + i * .2, .5 - i * .06, .8, 1.3, .7); } p(.09, .06, 1.6, .5, .5, -1.1, 1.3); for (const q of g) { q.scale(s, s, s); this.mete('ocre', q, x, y + 1.6, z, ry); } this.caja('ocre', 2.2 * s, 1.7, 3.2 * s, x, y, z, ry); },
  toldo(x, z, ry, color) { const y = this.alt(x, z), c = Math.cos(ry), s = Math.sin(ry); for (const a of [-1.6, 1.6]) for (const b of [-1.2, 1.2]) this.caja('tablas', .12, b < 0 ? 2.8 : 2.3, .12, x + a * c + b * s, y, z - a * s + b * c, ry, { solido: false }); this.caja('tablas', 3, .9, 1, x + s * .5, y, z + c * .5, ry); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3), new THREE.MeshStandardMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#7a6a55'), .38), side: 2, ...materia('lino'), metalness: 0, roughness: 1 })); m.rotation.set(-Math.PI / 2 + .2, 0, 0); const g = new THREE.Group(); g.add(m); g.position.set(x, y + 2.6, z); g.rotation.y = ry; m.castShadow = true; this.grupo.add(g); for (let i = 0; i < 5; i++) this.mete('tablas', new THREE.CylinderGeometry(.18, .13, .22, 10), x + (i - 2) * .5 * c + s * .5, y + 1, z - (i - 2) * .5 * s + c * .5); },
  puente(mat, x0, z0, x1, z1, w, { piedra = !0, cuerda = false, y0, y1 } = {}) { y0 ??= this.alt(x0, z0); y1 ??= this.alt(x1, z1); const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), n = Math.round(cuerda ? L / .5 : L / 3), c = Math.cos(ry), s = Math.sin(ry); let p; for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = y0 + (y1 - y0) * t + (cuerda ? -Math.sin(t * Math.PI) * L * .045 : Math.sin(t * Math.PI) * 1.1), x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; this.caja(mat, w, cuerda ? .12 : .9, L / n - (cuerda ? .07 : -.03), x, y - (cuerda ? .12 : .9), z, ry, { y0: y - .5 }); for (const l of [-1, 1]) if (cuerda) { if (i % 4 === 0) this.caja('tablasGrises', .08, 1.1, .08, x + l * w / 2 * c, y - .1, z - l * w / 2 * s, ry, { solido: false }); this.caja('tablasGrises', .05, .05, L / n + .02, x + l * w / 2 * c, y + 1, z - l * w / 2 * s, ry, { solido: false }); this.choca(x + l * (w / 2 + .1) * c, z - l * (w / 2 + .1) * s, .08, L / n / 2, ry, y - .2, y + 1.1); } else this.caja(mat, .5, 1, L / n + .03, x + l * (w / 2 - .25) * c, y, z - l * (w / 2 - .25) * s, ry); } if (!cuerda) for (let i = 1; i < L / 12; i++) { const t = i / Math.ceil(L / 12), x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, b = this.alt(x, z) - 3; this.caja(mat, w - .4, y0 + (y1 - y0) * t - b, 2.4, x, b, z, ry); } },
  rosales(l) { const r = semilla(5), g = new THREE.SphereGeometry(.7, 12, 8), f = new THREE.IcosahedronGeometry(.085, 1), a = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ ...materia('hierba'), color: '#4c7a3a', roughness: 1, metalness: 0 }), l.length), b = new THREE.InstancedMesh(f, new THREE.MeshStandardMaterial({ roughness: .6 }), l.length * 14), m = new THREE.Matrix4(), c = new THREE.Color(); l.forEach(([x, z], i) => { const y = this.alt(x, z), s = 1 + r() * .5; a.setMatrixAt(i, m.makeScale(s, s * .9, s).setPosition(x, y + .5, z)); for (let k = 0; k < 14; k++) { const u = r() * T, v = r() * 1.4; b.setMatrixAt(i * 14 + k, m.makeScale(1, 1, 1).setPosition(x + Math.cos(u) * Math.cos(v) * .72 * s, y + .5 + Math.sin(v) * .66 * s, z + Math.sin(u) * Math.cos(v) * .72 * s)); b.setColorAt(i * 14 + k, c.set(['#e2b33c', '#e9c65c', '#d99a26'][k % 3])); } this.chocaC(x, z, .7 * s, y, y + 1.2); }); a.castShadow = b.castShadow = a.receiveShadow = true; this.grupo.add(a, b); },
});
const sin = Math.sin;

export class Zona {
  constructor(id) { this.id = id; this.d = LUGARES[id]; this.escena = new THREE.Scene(); }
  async carga(render, aj, avance = () => {}) {
    const d = this.d, pausa = () => new Promise(r => setTimeout(r)), seg = (d.caminos ?? []), cam = (x, z) => { let m = 0; for (const [p, w] of seg) for (let i = 0; i < p.length - 1; i++) { const [a, b] = p[i], [c, e] = p[i + 1], l = (c - a) ** 2 + (e - b) ** 2, t = THREE.MathUtils.clamp(((x - a) * (c - a) + (z - b) * (e - b)) / l, 0, 1), q = Math.hypot(x - a - (c - a) * t, z - b - (e - b) * t); m = Math.max(m, 1 - S(q, w * .55, w * 1.05)); } return m; };
    this.camino = cam; avance(.05, 'Levantando el relieve'); await pausa(); const alta = aj.calidad !== 'baja'; this.terr = new Terreno((x, z) => d.alt(x, z), d.bioma, { camino: cam, camina: d.camina, pena: d.pena, playa: d.playa ?? -1e9, nieve: d.nieve ?? (d.bioma === 'montana' ? -60 : ['nieve', 'volcan', 'desierto'].includes(d.bioma) ? 1e9 : 150), n: alta ? 260 : 180 }); this.escena.add(this.terr.grupo);
    avance(.3, 'Tallando la piedra'); await pausa(); const o = this.obra = new Obra((x, z) => this.terr.y(x, z)); d.construye(o); o.indexa(); this.escena.add(await o.termina()); if (d.agua !== null && d.agua !== undefined) this.escena.add(this.mar = mar(d.agua, d.colorAgua, d.cielo === 'tormenta' ? .8 : .45));
    avance(.6, 'Sembrando la tierra'); await pausa(); const r = semilla(41), dens = { baja: .35, media: .65, alta: 1, ultra: 1 }[aj.vegetacion] ?? 1; for (const a of d.arboles ?? []) { const l = []; for (let k = 0; k < a.n * 14 && l.length < a.n; k++) { const R = a.n < 60 ? 70 : 245, x = (r() * 2 - 1) * R, z = (r() * 2 - 1) * R, y = this.terr.y(x, z); if (!a.donde(x, z, y) || cam(x, z) > .05 || y < (d.agua ?? -1e9) + 2.2 || Math.abs(this.terr.y(x + 2, z) - y) > 1.7 || Math.abs(this.terr.y(x, z + 2) - y) > 1.7 || o.dentro(x, z, y) || (a.n > 100 && relieve(x, z, 60, 2) < .38)) continue; const s = a.esc[0] + r() * (a.esc[1] - a.esc[0]); l.push([x, y - .15, z, s]); if (a.tipo !== 'arbusto') o.chocaC(x, z, .4 * s, y, y + 6); } if (l.length) this.escena.add(arboleda(a.tipo, l, dens)); } o.indexa();
    const b = BIOMAS[d.bioma]; if (b.hierba && aj.vegetacion !== 'baja') { this.hierba = new Hierba(this.terr, b.hierba, cam, { n: { media: 7000, alta: 14000, ultra: 24000 }[aj.vegetacion] ?? 12000, radio: aj.vegetacion === 'ultra' ? 42 : 32, flores: d.flores, nivel: d.agua ?? -99, obra: o }); this.escena.add(this.hierba.m); }
    avance(.75, 'Encendiendo el cielo'); await pausa(); this.cielo = new Cielo(d.cielo); if (o.vidrios) o.vidrios.emissiveIntensity = THREE.MathUtils.clamp(1.25 - .5 * this.cielo.c.luz * this.cielo.c.alt, .1, 1); this.cielo.sol.shadow.mapSize.setScalar({ baja: 1024, media: 1536, alta: 2048, ultra: 4096 }[aj.sombras] ?? 2048); this.cielo.pon(this.escena, render); if (d.particulas) { this.part = copos(d.particulas); this.escena.add(this.part); }
    if (this.id === 'rocadragon') { const g = new THREE.BufferGeometry(); const n = 60; g.setAttribute('position', new THREE.Float32BufferAttribute([...Array(n)].flatMap((_, i) => [i / n, Math.sin(i * 7.7) * .5 + .5, i]), 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: viento, e: { value: innerHeight } }, vertexShader: 'uniform float t,e;varying float a;void main(){float k=fract(position.x+t*.006);vec3 p=vec3(-60.+k*k*190.+sin(position.z)*18.*k,150.+k*190.,-330.+cos(position.z*3.)*26.*k);vec4 m=modelViewMatrix*vec4(p,1.);a=(1.-k)*smoothstep(0.,.08,k);gl_Position=projectionMatrix*m;gl_PointSize=min(e*.4,e*(24.+k*80.)/-m.z);}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.028,.024,.026,a*.42*smoothstep(1.,.0,d));}' })); m.frustumCulled = false; this.escena.add(m); }
    await fotosListas(); avance(.8, 'Reuniendo a tu gente');
  }
  /** Altura pisable: terreno u obra alcanzable de un paso. */
  suelo(x, z, y, sube = .62) { let h = this.terr.y(x, z); for (const c of this.obra.cerca(x, z)) { if (c.y1 > y + sube || c.y1 <= h) continue; if (c.rad ? Math.hypot(x - c.x, z - c.z) < c.rad : (() => { const a = x - c.x, b = z - c.z; return Math.abs(a * c.c - b * c.s) < c.hx && Math.abs(a * c.s + b * c.c) < c.hz; })()) h = c.y1; } return h; }
  /** Empuja fuera de paredes (círculo contra cajas y cilindros). */
  empuja(p, r = .36, alto = 1.7) { for (let v = 0; v < 2; v++) for (const c of this.obra.cerca(p.x, p.z)) { if (c.y1 <= p.y + .62 || c.y0 >= p.y + alto) continue; if (c.rad) { const a = p.x - c.x, b = p.z - c.z, d = Math.hypot(a, b), R = c.rad + r; if (d < R) { const k = d || 1; p.x = c.x + a / k * R; p.z = c.z + b / k * R; } } else { const a = p.x - c.x, b = p.z - c.z, u = a * c.c - b * c.s, w = a * c.s + b * c.c, cu = THREE.MathUtils.clamp(u, -c.hx, c.hx), cw = THREE.MathUtils.clamp(w, -c.hz, c.hz); let du = u - cu, dw = w - cw, d = Math.hypot(du, dw); if (d >= r) continue; let nu = u, nw = w; if (d > 1e-5) { nu = cu + du / d * r; nw = cw + dw / d * r; } else { const eu = c.hx - Math.abs(u), ew = c.hz - Math.abs(w); if (eu < ew) nu = Math.sign(u || 1) * (c.hx + r); else nw = Math.sign(w || 1) * (c.hz + r); } p.x = c.x + nu * c.c + nw * c.s; p.z = c.z - nu * c.s + nw * c.c; } } }
  /** Movimiento horizontal con barrido por subpasos: evita atravesar sólidos a alta velocidad. */
  mueve(p, dx, dz, r = .36, alto = 1.7) {
    const distancia = Math.hypot(dx, dz);
    if (!distancia) return p;
    const pasoMax = Math.max(.08, Math.min(.2, r * .5));
    const pasos = Math.max(1, Math.ceil(distancia / pasoMax));
    const sx = dx / pasos, sz = dz / pasos;
    for (let i = 0; i < pasos; i++) {
      const x0 = p.x, z0 = p.z;
      p.x += sx; p.z += sz;
      this.empuja(p, r, alto);
      // Si una esquina bloquea el avance diagonal, prueba cada eje por separado.
      if (Math.hypot(p.x - x0, p.z - z0) < 1e-5) {
        p.x = x0 + sx; p.z = z0; this.empuja(p, r, alto);
        if (Math.abs(p.x - x0) < 1e-5) { p.x = x0; p.z = z0 + sz; this.empuja(p, r, alto); }
      }
    }
    return p;
  }
  /** Comprueba el volumen aproximado de un dragón contra los sólidos de la obra. */
  bloqueadoAereo(p, radio = 4.5, alto = 7) {
    const puntos = [[0, 0]];
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; puntos.push([Math.cos(a) * radio, Math.sin(a) * radio]); }
    const baseY = p.y - Math.min(2, alto * .28);
    for (const [dx, dz] of puntos) {
      const x = p.x + dx, z = p.z + dz;
      if (this.obra.dentro(x, z, baseY) || this.obra.dentro(x, z, baseY + alto * .55) || this.obra.vueloProhibido(x, z, baseY, radio, alto)) return true;
    }
    return false;
  }
  /** Desplazamiento aéreo barrido. Evita atravesar muros/torres y permite deslizarse por ellos. */
  mueveAereo(p, dx, dz, radio = 4.5, alto = 7) {
    const distancia = Math.hypot(dx, dz);
    if (!distancia) return p;
    const pasos = Math.max(1, Math.ceil(distancia / Math.max(.25, Math.min(.8, radio * .16))));
    const sx = dx / pasos, sz = dz / pasos;
    for (let i = 0; i < pasos; i++) {
      const ox = p.x, oz = p.z;
      p.x = ox + sx; p.z = oz + sz;
      if (!this.bloqueadoAereo(p, radio, alto)) continue;
      p.x = ox + sx; p.z = oz;
      if (this.bloqueadoAereo(p, radio, alto)) { p.x = ox; p.z = oz; }
      const x = p.x;
      p.x = ox; p.z = oz + sz;
      if (this.bloqueadoAereo(p, radio, alto)) { p.x = x; p.z = oz; }
    }
    return p;
  }
  /** Distancia libre de la cámara desde a hacia b. */
  libre(a, b) { const d = b.clone().sub(a), L = d.length(); d.divideScalar(L); const p = new THREE.Vector3(); for (let t = .3; t < L; t += .22) { p.copy(a).addScaledVector(d, t); if (p.y < this.terr.y(p.x, p.z) + .22) return t - .25; for (const c of this.obra.cerca(p.x, p.z)) { if (c.y0 > p.y || c.y1 < p.y) continue; if (c.rad && c.rad < .8) continue; if (c.rad ? Math.hypot(p.x - c.x, p.z - c.z) < c.rad + .18 : (() => { const u = p.x - c.x, w = p.z - c.z; return Math.abs(u * c.c - w * c.s) < c.hx + .18 && Math.abs(u * c.s + w * c.c) < c.hz + .18; })()) return Math.max(.35, t - .25); } } return L; }
  avanza(dt, foco, cam, distSombra) { this.cielo.sigue(foco, distSombra); this.hierba?.sigue(foco); if (this.part) this.part.material.uniforms.c.value.copy(cam.position); if (this.mar) { this.mar.position.x = Math.round(foco.x); this.mar.position.z = Math.round(foco.z); } for (const [i, l] of (this.obra.focos ?? []).entries()) l.intensity = l.userData.b * (.85 + .15 * Math.sin(viento.value * 11 + i * 2) + .1 * Math.sin(viento.value * 23 + i)); }
  suelta() { this.escena.traverse(o => { o.geometry?.dispose(); if (o.isMesh || o.isPoints) for (const m of [].concat(o.material)) m.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.cielo?.env.dispose(); this.cielo?.sol.shadow.map?.dispose(); }
}
