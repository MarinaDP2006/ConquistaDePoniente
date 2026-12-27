// La zona jugable: tú, los tuyos, tu dragón si lo tienes y los encargos por revisar.
import * as THREE from 'three';
import { Zona } from '../../mundo/zona.js';
import { Jugador } from '../../mundo/jugador.js';
import { Persona } from '../../personajes/persona.js';
import { Companero } from '../../dragones/companero.js';
import { DRAGONES } from '../../dragones/dragon.js';
import { CASAS } from '../datos/casas.js';
import { ajustes } from '../nucleo/ajustes.js';
import { son } from '../nucleo/audio.js';
const S = Math.sin, C = Math.cos;
export class Campo {
  constructor(estado) { this.e = estado; this.npcs = []; this.marcas = []; this.habla = null; }
  async carga(r, avance) {
    const e = this.e, z = this.z = new Zona(e.zona); await z.carga(r, { ...ajustes }, avance); this.escena = z.escena; this.sol = z.cielo.sol; const [ix, iz, ir] = z.d.inicio, casaLocal = z.d.casa ?? e.casa, gente = [e.persona, ...CASAS[casaLocal].orden.filter(p => p !== e.persona).slice(0, 2)];
    // Cada zona presenta a su señor y a su gente: los NPC no desaparecen al salir de la base propia.
    for (const [i, id] of gente.entries()) { avance(.8 + i * .06, i ? 'Avisando a los tuyos' : 'Ciñendo la capa'); await new Promise(r => setTimeout(r)); const p = new Persona(id); await p.montar({ calidad: ajustes.calidad }); z.escena.add(p.raiz); if (i) { const [x, k, ry] = z.d.gente[i - 1]; p.raiz.position.set(x, 0, k); z.empuja(p.raiz.position.setY(z.terr.y(x, k))); p.raiz.position.y = z.suelo(p.raiz.position.x, p.raiz.position.z, z.terr.y(x, k) + .5); p.ry = p.raiz.rotation.y = ry; this.npcs.push(p); } else this.yo = p; }
    this.j = new Jugador(this.yo, z, e); if (e.pos?.zona === e.zona) { this.j.coloca(e.pos.x, e.pos.z, e.pos.r); this.j.p.y = z.suelo(e.pos.x, e.pos.z, e.pos.y + .3); this.j.foco.copy(this.j.p); } else this.j.coloca(ix, iz, ir); z.obra.indexa(); const d = Object.entries(DRAGONES).find(([, x]) => x.jinete === e.persona); if (d) { this.dr = new Companero(d[0], z, son); this.dr.avanza(0, this.j); } avance(.98, 'Abriendo las puertas'); return this;
  }
  /** Tres lugares alcanzables a pie donde revisar un encargo. */
  encargo(sem) {
    this.quitaMarcas(); const z = this.z, [ix, iz] = z.d.inicio, k = 1.6, N = 34, vis = new Map(), cola = [[0, 0, z.terr.y(ix, iz)]]; vis.set('0,0', cola[0]); while (cola.length) { const [a, b, y] = cola.shift(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = a + i, w = b + j, c = q + ',' + w; if (vis.has(c) || Math.abs(q) > N || Math.abs(w) > N) continue; const x = ix + q * k, l = iz + w * k, h = z.terr.y(x, l); if (Math.abs(h - y) > 1.2 || h < (z.d.agua ?? -1e9) + .3 || z.obra.dentro(x, l, h)) continue; const n = [q, w, h]; vis.set(c, n); cola.push(n); } }
    const l = [...vis.values()].filter(([a, b]) => Math.hypot(a, b) > 7); let s = 7; for (const ch of sem) s = s * 31 + ch.charCodeAt(0) >>> 0; const m = []; for (let t = 0; t < 400 && m.length < 3 && l.length; t++) { s = s * 1664525 + 1013904223 >>> 0; const [a, b, h] = l[s % l.length], p = new THREE.Vector3(ix + a * k, h, iz + b * k); if (m.every(q => q.distanceTo(p) > 13 - t * .025)) m.push(p); }
    for (const p of m) { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.TorusGeometry(.55, .025, 8, 40), new THREE.MeshBasicMaterial({ color: CASAS[this.e.casa].claro })), b = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 5, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, side: 2, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(CASAS[this.e.casa].claro) } }, vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying float y;void main(){gl_FragColor=vec4(c,.32*pow(1.-y,2.2));}' })); a.rotation.x = Math.PI / 2; a.position.y = .08; b.position.y = 2.5; g.add(a, b); g.position.copy(p); this.escena.add(g); this.marcas.push({ p, g }); }
  }
  quitaMarcas() { for (const m of this.marcas) m.g.removeFromParent(); this.marcas = []; }
  cerca() { const p = this.j.p; let m = null, d = 2.7; for (const n of this.npcs) { const q = n.raiz.position.distanceTo(p); if (q < d) { d = q; m = { tipo: 'persona', n }; } } for (const k of this.marcas) { const q = k.p.distanceTo(p); if (q < 1.9 && q < d) { d = q; m = { tipo: 'marca', k }; } } return m; }
  avanza(dt, cam) {
    const j = this.j, cab = j.p.clone(); cab.y += this.yo.yCabeza; if (this.habla) { const n = this.habla, a = n.raiz.position, b = j.p, dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1; j.quieto = true; j.miraA = a; j.avanza(dt, cam); const ob = new THREE.Vector3(a.x + dx / L * 1.75 - dz / L * .75, a.y + n.yCabeza + .06, a.z + dz / L * 1.75 + dx / L * .75), ve = new THREE.Vector3(a.x + dz / L * .3, a.y + n.yCabeza - .14, a.z - dx / L * .3), k = this.k = ajustes.reducir ? 1 : Math.min(1, (this.k ?? 0) + dt * 1.8), s = k * k * (3 - 2 * k); this.z.obra; cam.position.lerp(ob, s); const f = j.foco.clone().setY(j.foco.y + 1.6).lerp(ve, s); cam.lookAt(f); this.yo.raiz.visible = s < .6; if (cam.fov !== 34) { cam.fov += (34 - cam.fov) * s; cam.updateProjectionMatrix(); } } else { this.k = 0; j.quieto = this.pausado; j.miraA = null; j.avanza(dt, cam); }
    this.yo.mira = null; this.yo.anima(dt); for (const n of this.npcs) { const q = n.raiz.position.distanceTo(j.p); n.mira = this.habla === n ? cam.position.clone() : q < 9 ? cab : null; const r = this.habla === n || q < 4 ? Math.atan2(j.p.x - n.raiz.position.x, j.p.z - n.raiz.position.z) : n.ry, d = Math.atan2(S(r - n.raiz.rotation.y), C(r - n.raiz.rotation.y)); n.raiz.rotation.y += d * (1 - Math.exp(-3 * dt)); if (q < 60) n.anima(dt); }
    for (const m of this.marcas) { m.g.children[0].position.y = .1 + S(performance.now() * .002) * .05; } this.dr?.avanza(dt, j); this.z.avanza(dt, j.p, cam, 55); this.alTic?.(dt, cam);
  }
  suelta() { for (const p of [this.yo, ...this.npcs]) p.quita(); this.z.suelta(); }
}
