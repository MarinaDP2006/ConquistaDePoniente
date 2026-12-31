// A dónde va el fuego: a donde señalas. En PC y en el móvil manda el centro de la vista; con gafas, la mano que apunta.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), O = V(), D = V(), Q = V();
/** La línea de puntería de quien juega: de dónde sale, hacia dónde va y a partir de cuántos metros cuenta (lo que hay entre la cámara y el dragón no se apunta). */
export function linea(jug) {
  const a = jug.apunte; if (a) return { o: O.copy(a.o), d: D.copy(a.d), l0: jug.monta ? 9 : 2 };
  const v = jug.vista; if (v) return { o: O.copy(v.o), d: D.copy(v.d), l0: v.o.distanceTo(jug.monta ? jug.foco : jug.p) + (jug.monta ? 6 : 1) };
  const p = jug.pitch - .12, c = Math.cos(p); return { o: O.copy(jug.foco).setY(jug.foco.y + 1.4), d: D.set(Math.sin(jug.yaw) * c, -Math.sin(p), Math.cos(jug.yaw) * c), l0: 6 };
}
/** Lo que hay al final de esa línea, a no más de `alcance` metros: { p, b }. `b` es el enemigo que queda bajo la mirilla, si lo hay. */
export function punteria(jug, blancos, nivel, alcance) {
  const { o, d, l0 } = linea(jug); let b = null, k = .985; for (const x of blancos) { Q.copy(x).sub(o); const l = Q.length(), a = Q.dot(d) / (l || 1); if (l > l0 * .5 && l < l0 + alcance + 20 && a > k) { k = a; b = x; } }
  if (b) return { p: b.clone(), b }; let L = l0 + alcance; for (let l = l0; l < l0 + alcance; l += 2.5) if (o.y + d.y * l < nivel(o.x + d.x * l, o.z + d.z * l) + .4) { L = l; break; } return { p: o.clone().addScaledVector(d, L), b: null };
}
/** El punto donde va a caer la llama. Con gafas flota en el sitio; en pantalla lo pinta la interfaz. */
export class Punta {
  constructor(escena) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 4; g.shadowColor = '#000'; g.shadowBlur = 6; g.beginPath(); g.arc(32, 32, 20, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 4, 0, 7); g.fill(); this.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false, toneMapped: false, fog: false })); this.s.scale.setScalar(.045); this.s.renderOrder = 50; this.s.visible = false; escena.add(this.s); }
  pon(q) { this.s.visible = !!q; if (!q) return; this.s.position.copy(q.p); this.s.material.color.set(q.b ? '#ff5a3a' : '#f3ead6'); }
  quita() { this.s.removeFromParent(); this.s.material.map.dispose(); this.s.material.dispose(); }
}
/** La mirilla de la interfaz, en su sitio de la pantalla: en rojo si hay un enemigo debajo, apagada si el cuello no llega. */
export function marca(n, q, cam) { n.hidden = !q; if (!q || !cam) return; Q.copy(q.p).project(cam); const si = Q.z < 1 && Math.abs(Q.x) < 1 && Math.abs(Q.y) < 1; n.style.left = (si ? Q.x * 50 + 50 : 50) + '%'; n.style.top = (si ? 50 - Q.y * 50 : 50) + '%'; n.classList.toggle('enemigo', !!q.b); n.classList.toggle('lejos', !!q.fuera); }
