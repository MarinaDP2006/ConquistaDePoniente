// Las manos de quien lleva las gafas: guante de cinco dedos que se cierra al apretar, y en él el arma y el escudo que de verdad lleva el personaje.
import * as THREE from 'three';
const cuero = new THREE.MeshStandardMaterial({ color: '#3b281d', roughness: .78 }), costura = new THREE.MeshStandardMaterial({ color: '#241711', roughness: .9 }), metal = new THREE.MeshStandardMaterial({ color: '#8b9097', roughness: .42, metalness: .85 });
const D = [[-.031, -.03, .94, .0088], [-.0105, -.036, 1.05, .0092], [.0105, -.034, 1, .009], [.03, -.026, .8, .0078]];
export class Mano {
  constructor(izq) {
    this.izq = izq; this.g = new THREE.Group(); const s = izq ? -1 : 1, h = this.h = new THREE.Group(); h.position.set(0, 0, .03); this.g.add(h); this.dedos = [];
    const pon = (geo, m, p, r, e) => { const q = new THREE.Mesh(geo, m); q.position.set(...p); if (r) q.rotation.set(...r); if (e) q.scale.set(...e); h.add(q); return q; }; pon(new THREE.SphereGeometry(.043, 18, 14), cuero, [0, 0, .012], null, [1, .42, 1.12]); pon(new THREE.CylinderGeometry(.031, .041, .11, 18, 1), cuero, [0, .002, .095], [Math.PI / 2, 0, 0], [1, 1, .82]); pon(new THREE.TorusGeometry(.0345, .0045, 8, 22), costura, [0, .002, .052], null, [1, .84, 1]); pon(new THREE.CylinderGeometry(.0385, .0435, .06, 18, 1, true), metal, [0, .002, .118], [Math.PI / 2, 0, 0], [1, 1, .86]).material.side = 2;
    const dedo = (x, y, z, L, r, giro) => { const a = new THREE.Group(); a.position.set(x * s, y, z); a.rotation.y = -giro * s; h.add(a); const f = []; let p = a; for (const [i, l] of [.4, .33, .27].entries()) { const g = new THREE.Group(); if (i) g.position.z = -f[i - 1].userData.l; g.userData.l = l * L; const m = new THREE.Mesh(new THREE.CapsuleGeometry(r * (1 - i * .09), l * L, 5, 10), cuero); m.rotation.x = Math.PI / 2; m.position.z = -l * L / 2; g.add(m); p.add(g); p = g; f.push(g); } this.dedos.push({ f, pulgar: giro > .5 }); };
    for (const [x, z, k, r] of D) dedo(x, .004, z, .068 * k, r, x * -2.2 * 1); dedo(-.038, -.004, .012, .056, .0098, .78); this.c = 0; this.g.visible = false; this.arma = null;
  }
  /** cierra: 0 abierta, 1 puño. */
  anima(dt, cierra) { this.c += ((this.arma?.visible ? 1 : cierra) - this.c) * (1 - Math.exp(-18 * dt)); for (const d of this.dedos) d.f.forEach((g, i) => { g.rotation.x = -(d.pulgar ? .12 + this.c * .5 : .14 + this.c * [1.15, 1.45, 1][i]); }); }
  /** Se queda con una copia de lo que el personaje empuña. */
  toma(obj) { if (this.de === obj) return; this.de = obj; this.arma?.removeFromParent(); this.arma = null; if (!obj) return; const a = this.arma = obj.clone(true); a.position.set(0, 0, .02); a.scale.copy(obj.scale); if (obj.name === 'escudo') { a.position.set(0, -.02, .02); a.rotation.set(0, Math.PI, 0); } else a.rotation.set(-Math.PI / 2 + .3, 0, 0); a.traverse(o => { o.frustumCulled = false; }); this.g.add(a); }
}
/** El rayo con el que se señala en los menús. */
export function rayo() { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]); g.setAttribute('color', new THREE.Float32BufferAttribute([1, .93, .74, 1, .93, .74], 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .75, fog: false, toneMapped: false, depthTest: false })); l.renderOrder = 9003; l.frustumCulled = false; l.visible = false; return l; }
