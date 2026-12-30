// El arco y la jabalina con las manos de verdad: una sostiene, la otra tira de la cuerda, y la flecha sale por la línea que forman. La jabalina sale por donde va el brazo.
import * as THREE from 'three';
import { arco, flecha, jabalina, tensa } from '../../personajes/arquero.js';
const V = () => new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), A = V(), B = V(), U = V(), X = V(), Z = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), TIRON = .2 /* con las manos a menos de un palmo no se ha tirado de nada */, LARGO = .4;
export class ArqueroVR {
  constructor(carro, vibra) { this.carro = carro; this.vibra = vibra; this.dir = V(); this.vel = V(); this.ant = V(); this.muesca = 0; }
  /** `T`: el tiro del campo, o null si no toca. `d` e `i`: la mano que tira y la que sostiene, con su rayo. */
  avanza(dt, T, d, i, giro, cabeza) {
    const k = T?.puesta; if (!T || k === 'filo') { if (this.arco) this.arco.visible = this.fl.visible = false; if (this.jab) this.jab.visible = false; if (this.T) this.T.mano = null; this.T = null; return; } this.T = T; const m = T.mano ??= { o: V(), d: V(), q: null, brio: 1 };
    if (d.w) { A.copy(d.w).sub(this.ant).divideScalar(Math.max(dt, .004)); if (A.length() < 14) this.vel.lerp(A, 1 - Math.exp(-22 * dt)); this.ant.copy(d.w); }
    if (k === 'arco') {
      if (!this.arco) { this.arco = arco(); this.fl = flecha(); for (const o of [this.arco, this.fl]) { o.traverse(x => { x.frustumCulled = false; }); this.carro.add(o); } } if (this.jab) this.jab.visible = false; const hay = !!i.w; this.arco.visible = hay; if (!hay) { this.fl.visible = false; m.q = null; return; }
      A.copy(i.w).sub(d.w ?? i.w); const L = A.length(), dos = T.tira && d.w && L > TIRON && A.dot(cabeza.d) > L * .35; if (dos) { this.dir.copy(A).divideScalar(L); m.q = Math.min(1, (L - TIRON) / LARGO); const n = Math.floor(m.q * 6); if (n > this.muesca) this.vibra('d', .15 + n * .06, 18); this.muesca = n; } else { this.dir.lerp(T.tira ? d.d : i.d, 1 - Math.exp(-18 * dt)).normalize(); m.q = null; this.muesca = 0; }
      U.copy(Y).applyQuaternion(giro); Z.copy(this.dir).negate(); X.crossVectors(U, Z); if (X.lengthSq() < .02) X.set(1, 0, 0); X.normalize(); U.crossVectors(Z, X); this.arco.quaternion.setFromRotationMatrix(M.makeBasis(X, U, Z)); this.arco.position.copy(i.w).addScaledVector(this.dir, -.03); const t = T.carga >= 1 ? dos ? Math.max(0, L - .13) : T.q * .45 : 0; tensa(this.arco, Math.min(.62, t));
      this.fl.visible = T.cuantas > 0 && T.carga > .5; B.copy(this.arco.position).addScaledVector(this.dir, -.1 - Math.min(.62, t)); this.fl.position.copy(B); this.fl.quaternion.setFromUnitVectors(Y, this.dir); m.o.copy(B); m.d.copy(this.dir); m.brio = 1;
    } else {
      if (!this.jab) { this.jab = jabalina(); this.jab.traverse(x => { x.frustumCulled = false; }); this.carro.add(this.jab); } if (this.arco) this.arco.visible = this.fl.visible = false; this.jab.visible = !!d.w && T.cuantas > 0 && !T.lt; m.q = null; if (!d.w) return; const v = this.vel.length(), lanza = v > 1.5 && A.copy(this.vel).normalize().dot(d.d) > .3; this.dir.copy(d.d); this.jab.position.copy(d.w); this.jab.quaternion.setFromUnitVectors(Y, this.dir); m.o.copy(d.w); /* el brazo manda; la muñeca corrige */ m.d.copy(d.d); if (lanza) m.d.lerp(A, .45).normalize(); m.brio = lanza ? Math.min(1.35, .85 + v * .1) : .85;
    }
    this.carro.updateWorldMatrix(true, false); m.o.applyMatrix4(this.carro.matrixWorld); m.d.transformDirection(this.carro.matrixWorld);
  }
}
