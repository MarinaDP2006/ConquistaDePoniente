// Lo que hay dentro del paso de la Puerta de la Sangre. El relieve lo talla canon.js. Se levanta a trozos cuando alguien se acerca.
import * as THREE from 'three';
import { Obra } from '../mundo/obra.js';
import { eje, PASO, FIN } from './canon.js';
import { terrainHeightAtWorld as cota } from './mundo-terreno.js';
import { tira, niebla, lote } from './cascadas.js';
const VANO = 33, SITIO = 470;
/** La Puerta de la Sangre: atalayas gemelas pegadas a la peña y, por encima del camino, un puente cubierto de piedra gris. */
function puerta(o) {
  const y = Math.min(o.alt(0, 0), o.alt(-20, 0), o.alt(20, 0)), T = y + 44, A = VANO + 1.5; for (const l of [-1, 1]) { o.torre('granito', l * (VANO + 10), 0, 10, 62, { y, base: 9 }); for (const s of [-1, 1]) o.pano('arryn', l * (VANO + 10), s * 10.9, y + 38, s < 0 ? Math.PI : 0, 5, 13); }
  const q = new THREE.Shape(); q.moveTo(-A, y + 20); q.lineTo(-A, T + 7); q.lineTo(A, T + 7); q.lineTo(A, y + 20); q.quadraticCurveTo(A * .72, T - 3, 0, T - 2); q.quadraticCurveTo(-A * .72, T - 3, -A, y + 20); const g = o.uv(new THREE.ExtrudeGeometry(q, { depth: 7, bevelEnabled: false, curveSegments: 14 }), (X, Y, Z, a, b, c) => Math.abs(c) > .5 ? [X / 4, Y / 4] : [Z / 4, (X + Y) / 4]); o.mete('granito', g, 0, 0, -3.5); o.choca(0, 0, A, 3.5, 0, T - 3, T + 12);
  for (const s of [-1, 1]) { o.caja('granito', A * 2, .7, .5, 0, T, s * 3.65, 0, { solido: false }); o.caja('granito', A * 2, .7, .7, 0, T + 6.6, s * 3.7, 0, { solido: false }); for (let i = -6; i <= 6; i++) o.ventana(i * 4.6, T + 3.6, s * 3.52, s < 0 ? Math.PI : 0, 1, 2.6); o.caja('pizarra', A * 2, .4, 5.2, 0, T + 8.4, s * 2, 0, { solido: false, rx: s * .6 }); }
}
export class Desfiladero {
  constructor(escena, agua) { const g = this.objeto = new THREE.Group(); g.name = 'desfiladero'; g.position.set(eje(SITIO), 0, PASO.z - SITIO); g.visible = false; escena.add(g); this.colisiones = []; this.agua = agua; }
  avanza(p) {
    const o = this.objeto.position, d = Math.hypot(p.x - o.x, p.z - o.z + 600); this.objeto.visible = d < 9000; if (d > 6000) return;
    this.obra ??= this.levanta(); if (!this.hecho) this.hecho = this.obra.next().done;
  }
  *levanta() {
    const O = this.objeto.position, G = this.objeto, B = lote(), v = (x, y, z, ...a) => B.v(x - O.x, y, z - O.z, ...a), punto = (u, d) => [eje(u) + d, PASO.z - u];
    // el arroyo baja de la sierra hacia el castillo
    const r = []; for (let u = FIN + 60; u > 300; u -= 11) { const [x, z] = punto(u, 0), [a, b] = punto(u - 11, 0), L = Math.hypot(a - x, b - z); r.push([x, cota(x, z) - .5, z, (a - x) / L, (b - z) / L, -.32 /* remansada: azul verdosa, no espuma */]); if (r.length % 30 === 0) yield; } tira(r, v, B.I, i => 5.5 * Math.min(1, i / 6, (r.length - 1 - i) / 6) + .3 + Math.sin(i * .9) * .9);
    // saltos de agua, a un lado y a otro
    for (const [u, l] of [[600, 1], [745, -1], [905, 1], [1080, -1], [1190, 1], [1400, -1], [1530, 1]]) { const q = []; let a = null; for (let d = 118; d > -1; d -= 5) { const [x, z] = punto(u + Math.sin(d * .06) * 5, l * d), y = cota(x, z); if (a) { const L = Math.hypot(x - a[0], z - a[2]); q.push([...a, (x - a[0]) / L, (z - a[2]) / L, (a[1] - y) / L > .3 ? (a[1] - y) / L : -.2]); } a = [x, y, z]; } tira(q, v, B.I, i => i < 13 ? 3 + i * .22 : Math.max(1.2, 5.8 - (i - 13) * .7) /* abajo se recoge en un reguero */); for (const i of [6, 11, 14, 17]) niebla(q[i], 9 + i, v, B.I); yield; }
    const m = new THREE.Mesh(B.g(), this.agua); m.renderOrder = 2; m.frustumCulled = false; G.add(m); yield;
    const o = new Obra((x, z) => cota(O.x + x, O.z + z)); puerta(o); this.colisiones = o.col; yield; o.termina().then(g => { if (this.fuera) return suelta(g); G.add(g); });
  }
  quita() { this.fuera = true; this.objeto.removeFromParent(); suelta(this.objeto, this.agua); }
}
const suelta = (g, menos) => g.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material ?? [])) if (m !== menos) m.dispose(); });
