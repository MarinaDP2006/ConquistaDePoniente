// Lo que levantan las alas cerca del suelo: tierra del lugar, o agua pulverizada sobre el mar. Un solo sistema de puntos por dragón.
import * as THREE from 'three';
import { Particulas, POLVO } from '../efectos/particulas.js';
import { segun } from '../efectos/nivel.js';
export class Polvo {
  constructor(escena, color = '#8d8069') { this.resto = 0; this.tierra = new THREE.Color(color); this.agua = new THREE.Color('#dfe8ea'); this.q = new Particulas(escena, segun({ baja: 96, media: 160, alta: 260 })); this.m = this.q.m; }
  /** `q` = cuánto levanta (0..1), `r` = radio en metros, `y` = altura del suelo. */
  paso(dt, x, y, z, q = 0, r = 6, mojado = false) {
    this.resto += q * segun({ baja: 46, media: 74, alta: 120 }) * dt;
    for (; this.resto >= 1; this.resto--) { const a = Math.random() * 6.283, s = r * (.25 + Math.random() * .5), f = 5 + Math.random() * 6; this.q.nace(POLVO, x + Math.cos(a) * s, y + .3, z + Math.sin(a) * s, Math.cos(a) * f, .8 + Math.random() * 1.8, Math.sin(a) * f, 1.45, 3 + Math.random() * 2.6, mojado ? this.agua : this.tierra, y); }
    this.q.paso(dt);
  }
  quita() { this.q.quita(); }
}
