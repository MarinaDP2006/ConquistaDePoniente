// Realidad mixta: la mesa de guerra. Poniente en relieve sobre un tablero de roble, a la altura de una mesa de verdad, con sus castillos y dónde estás tú.
import * as THREE from 'three';
import { calculaRelieve, creaMar, creaTierra, SOL, aX, aZ } from '../escenas/relieve.js'; import { creaSedes } from '../escenas/miniaturas.js'; import { NODOS } from '../../mapa/geografia.js';
const ESCALA = .0056, ANCHO = 100, LARGO = 196, MEDIO = -3; // de una unidad del relieve a metros: 56 cm de ancho y 1,10 de largo
export class Mesa {
  constructor() { this.g = new THREE.Group(); this.g.visible = false; this.t = 0; this.previa = null; }
  async carga() {
    const R = this.R = await calculaRelieve(2.5, () => new Promise(r => setTimeout(r, 12))), u = this.u = { uAlt: { value: R.tex }, uRui: { value: R.ruido }, uSol: { value: SOL }, uOjo: { value: new THREE.Vector3(0, 90, 60) }, uT: { value: 40 }, uBruma: { value: -1 }, uFoco: { value: new THREE.Vector2() }, uFocoK: { value: 0 }, uPx: { value: new THREE.Vector2(1 / R.w, 1 / R.h) }, uAves: { value: new THREE.Vector3() } };
    const m = this.m = new THREE.Group(), sedes = creaSedes(R, u); this.luces = sedes.userData.alto; m.add(creaTierra(R, u, .5), creaMar(u, ANCHO, LARGO, MEDIO), sedes); m.scale.setScalar(ESCALA); m.position.z = -MEDIO * ESCALA; sedes.traverse(o => { if (o.isPoints) o.visible = false; }); // las ventanas encendidas se miden en píxeles: a esta distancia serían faroles
    // el tablero: marco de roble con cantos de hierro
    const roble = new THREE.MeshStandardMaterial({ color: '#4a3220', roughness: .62 }), hierro = new THREE.MeshStandardMaterial({ color: '#2a2a2c', roughness: .42, metalness: .8 }), a = ANCHO * ESCALA, l = LARGO * ESCALA, pon = (w, h, d, x, y, z, k = roble) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), k); q.position.set(x, y, z); this.g.add(q); };
    pon(a + .09, .03, l + .09, 0, -.028, 0); for (const s of [-1, 1]) { pon(.045, .034, l + .09, s * (a / 2 + .0225), .002, 0); pon(a, .034, .045, 0, .002, s * (l / 2 + .0225)); for (const z of [-1, 1]) pon(.052, .04, .052, s * (a / 2 + .0225), .002, z * (l / 2 + .0225), hierro); }
    // dónde estás: una espada diminuta clavada en el mapa
    const ficha = this.ficha = new THREE.Group(), oro = new THREE.MeshStandardMaterial({ color: '#e0b558', roughness: .3, metalness: .85, emissive: '#6b4510' }), pieza = (geo, y) => { const q = new THREE.Mesh(geo, oro); q.position.y = y; ficha.add(q); }; pieza(new THREE.CylinderGeometry(.0022, .0006, .05, 6), .025); pieza(new THREE.BoxGeometry(.022, .003, .004), .05); pieza(new THREE.CylinderGeometry(.0018, .0018, .014, 6), .058); pieza(new THREE.SphereGeometry(.0034, 10, 8), .067); const aro = this.aro = new THREE.Mesh(new THREE.RingGeometry(.012, .0145, 40), new THREE.MeshBasicMaterial({ color: '#ffcf6e', transparent: true, depthWrite: false })); aro.rotation.x = -Math.PI / 2; aro.position.y = .004; ficha.add(aro);
    const luz = new THREE.HemisphereLight('#fff2dc', '#4a4038', 1.5), sol = new THREE.DirectionalLight('#ffe9c8', 1.6); sol.position.copy(SOL); this.g.add(m, ficha, luz, sol); this.lista = true; return this;
  }
  /** Delante de quien mira, a la altura de una mesa y un poco inclinada hacia él. */
  coloca(cabeza) { this.g.position.set(cabeza.p.x - Math.sin(cabeza.yaw) * 1.02, cabeza.p.y - .74, cabeza.p.z - Math.cos(cabeza.yaw) * 1.02); this.g.rotation.set(0, cabeza.yaw, 0); this.g.rotateX(.16); }
  avanza(dt, cabeza, zona) {
    if (!this.lista) return; this.t += dt; this.u.uT.value += dt; this.g.updateMatrixWorld(true); this.m.worldToLocal(this.u.uOjo.value.copy(cabeza.p).applyMatrix4(this.g.parent.matrixWorld)); const n = zona && NODOS.find(q => q.id === zona); this.ficha.visible = !!n; if (!n) return;
    const x = aX(n.x), z = aZ(n.y); this.ficha.position.set(x * ESCALA + .012, this.R.alt(x, z) * ESCALA, (z - MEDIO) * ESCALA + .012); const k = this.t * .8 % 1; this.aro.scale.setScalar(.6 + k * 1.6); this.aro.material.opacity = 1 - k;
  }
}
