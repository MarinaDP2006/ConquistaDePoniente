// Quien vive de puertas adentro: cocinan, beben, cosen, vigilan y opinan. Y la puerta de la calle, que también se abre desde dentro.
import * as THREE from 'three';
import { recluta } from '../personajes/tropas.js';
import { materia } from '../cliente/nucleo/texturas.js';
const PI = Math.PI;
const DICE = {
  casa: [['Quien vive aquí', 'Pasa, pasa. La puerta ya la has abierto, así que lo de llamar lo dejamos para otro día.'], ['Quien vive aquí', 'Desde esa ventana se ve todo. Por eso sabemos quién sale de noche y con qué cara vuelve.'], ['Quien vive aquí', 'Hay sopa. No es buena, pero está caliente, que en esta casa es casi lo mismo.']],
  sala: [['En la mesa', 'Siéntate donde quieras menos ahí. Ahí se sentaba el que ganó la última apuesta, y no volvió a levantarse.'], ['En la mesa', 'Brindamos por la paz. También brindamos por la guerra. Lo importante es brindar.'], ['En la mesa', 'El señor paga la cerveza. Nosotros pagamos lo demás, pero más tarde y con lanzas.']],
  salon: [['En la corte', 'Aquí todo el mundo susurra. Los que gritan duran menos, aunque se les recuerda más.'], ['En la corte', 'Vengo a pedir justicia. Llevo tres semanas viniendo. Ya me saludan los tapices.']],
  torre: [['En lo alto', 'Desde aquí se ve venir a cualquiera. Lo difícil es adivinar a qué viene.'], ['En lo alto', 'Doscientos escalones y ni una silla. Quien la construyó odiaba a los centinelas.']],
};
/** Llena la estancia. Cada puesto: [x, z, rumbo, qué hace, quién, altura]. */
export async function puebla(I) {
  const casa = I.casa, id = q => q === 'g' ? (casa === 'trono' ? 'capadorada' : 'guardia-' + casa) : q === 'm' ? 'vecino-' + casa : q === 's' ? 'maestre' : 'vecina-' + casa, G = I.gente ??= [];
  for (const [i, [x, z, r, haz, q, y = 0]] of (I.vive ?? []).entries()) { const k = await recluta(id(q)).catch(() => null); if (!k) continue; k.raiz.position.set(x, y, z); k.raiz.rotation.y = r; k.rasgo = I.r(); k.raiz.traverse(o => { if (o.name === 'escudo') o.visible = false; }); /* en casa, el escudo se queda colgado */ k.haz(haz); for (let j = 0; j < 40; j++) k.anima(.05); I.escena.add(k.raiz); G.push(k); if (!/sentado|bebe|teje/.test(haz)) I.o.chocaC(x, z, .34, y, y + 1.7); }
  const D = DICE[I.q.tipo], v = I.vive ?? []; if (D) for (let i = 0; i < Math.min(v.length, D.length); i++) { const [x, z, , , , y = 0] = v[i * Math.max(1, Math.floor(v.length / D.length))], [t, d] = D[(i + (I.r() * D.length | 0)) % D.length]; I.cosas.push({ p: new THREE.Vector3(x, y, z), r: 1.5, txt: 'Hablar', titulo: t, dice: d }); }
}
/** Hoja de la puerta principal vista desde dentro: gira, y detrás está la calle. */
export class Portal {
  constructor(I, x, y, z, g) {
    const w = 1.3 * g, h = 2.3 * g, m = new THREE.MeshStandardMaterial({ ...materia('tablas'), color: '#6f523a', roughness: .9, metalness: 0 }), f = new THREE.MeshStandardMaterial({ color: '#3a3b3e', roughness: .5, metalness: .8 }), e = this.eje = new THREE.Group(); e.position.set(x - w / 2, y, z - .07); this.u = 1; this.meta = 0; const p = (a, b, c, t, X, Y, Z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), t); q.position.set(X, Y, Z); q.castShadow = q.receiveShadow = true; e.add(q); };
    for (let i = 0; i < 6; i++) p(w / 6 - .01, h, .08, m, w * (i + .5) / 6, h / 2, 0); for (const k of [.2, .5, .8]) p(w * .94, .1 * g, .11, f, w * .48, h * k, 0); { const a = new THREE.Mesh(new THREE.TorusGeometry(.09 * g, .016, 6, 16), f); a.position.set(w * .87, h * .45, -.08); e.add(a); }
    this.hueco = I.vistas.cristal(x, y + h / 2, z - .012, PI, w, h); this.v = I.vistas.l.at(-1); this.v.puerta = true; I.escena.add(e, this.hueco); this.avanza(0);
  }
  abre(si = true) { this.meta = si ? 1 : 0; return new Promise(r => { this.fin?.(); this.fin = r; }); }
  avanza(dt) { const d = this.meta - this.u; this.u += Math.sign(d) * Math.min(Math.abs(d), dt / .75); const u = this.u * this.u * (3 - 2 * this.u); this.eje.rotation.y = u * PI * .56; this.v.no = !(this.hueco.visible = u > .001); if (this.u === this.meta && this.fin) { this.fin(); this.fin = null; } }
}
