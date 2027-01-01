// La luz del fuego. Una escena tiene siempre el mismo número de luces: añadir o quitar una obliga a la tarjeta a rehacer todos los materiales, y eso era un parón de más de un segundo cada vez que el dragón prendía algo o se volaba cerca de un castillo. Hogueras, barriles y antorchas lejanas piden turno, y alumbran las que se tienen más cerca.
import * as THREE from 'three'; import { segun } from './nivel.js';
const P = new THREE.Vector3(); let vivas = [];
/** Un fuego que quiere alumbrar. Se cuelga como una luz cualquiera y se va solo con lo que arde. */
export class Ascua extends THREE.Object3D {
  constructor(color, fuerza, lejos = 26, caida = 2) { super(); this.esAscua = true; this.color = new THREE.Color(color); this.intensity = fuerza; this.distance = lejos; this.decay = caida; vivas.push(new WeakRef(this)); }
}
/** Las luces de fuego de una escena: se hacen al levantarla y no cambian nunca. */
export const lumbre = (escena, color = '#ff8a3a') => escena.userData.lumbre ??= Array.from({ length: segun({ baja: 1, media: 2 }) }, () => { const l = new THREE.PointLight(color, 0, 60, 1.5); escena.add(l); return l; });
/** Las luces de un edificio que llega con la partida en marcha pasan a pedir turno. */
export function cede(g) { const l = []; g.traverse(o => { if (o.isPointLight) l.push(o); }); for (const o of l) { const a = new Ascua(o.color, o.intensity, o.distance, o.decay); a.position.copy(o.position); o.parent.add(a); o.removeFromParent(); o.dispose(); } return g; }
const arde = (a, e) => { for (let o = a; o; o = o.parent) { if (!o.visible) return false; if (o === e) return true; } return false; };
/** Antes de dibujar: cada luz libre se va con el fuego más cercano a quien mira. El aliento de un dragón siempre pasa delante. */
export function reparte(e, ojo, t) {
  const L = e.userData.lumbre; if (!L) return; const libres = L.filter(l => !l.de || l.de.esAscua);
  if (!(t - (e.userData.lumbreT ?? -1) < .3 && t >= e.userData.lumbreT)) { e.userData.lumbreT = t; vivas = vivas.filter(w => w.deref()); const c = []; for (const w of vivas) { const a = w.deref(); if (!a || !arde(a, e)) continue; const d = a.getWorldPosition(P).distanceTo(ojo); if (d < 90) c.push([d, a]); } c.sort((a, b) => a[0] - b[0]); const van = c.slice(0, libres.length).map(x => x[1]); for (const l of libres) if (!van.includes(l.de)) l.de = null; for (const a of van) if (!libres.some(l => l.de === a)) { const l = libres.find(l => !l.de); if (l) { l.de = a; l.intensity = 0; } } }
  for (const l of libres) { const a = l.de; if (!a || !arde(a, e)) { l.intensity *= .8; continue; } a.getWorldPosition(l.position); l.color.copy(a.color); l.distance = a.distance; l.decay = a.decay; l.intensity += (a.intensity * (.88 + .12 * Math.sin(t * 11 + a.id)) - l.intensity) * .2; }
}
