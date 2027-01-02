// «El mapa despierta»: Poniente entero en relieve, bajo nubes que se abren. La cámara lo recorre y baja a la región que elijas.
import * as THREE from 'three';
import { ajustes } from '../nucleo/ajustes.js';
import { CASAS } from '../datos/casas.js';
import { calculaRelieve, creaTierra, creaMar, creaCielo, creaNubes, creaBosque, SOL } from './relieve.js';
import { creaSedes, creaAves } from './miniaturas.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), am = THREE.MathUtils.damp;
// paseo lento: posición y mirada en cada vértice; siempre a vuelo de cuervo, nunca un plano de satélite
const RUTA = [[V(31, 9.5, 63), V(7, 0, 34)], [V(33, 8.6, 45), V(6, 0, 20)], [V(30, 8, 27), V(4, .5, 4)], [V(19, 8.5, 5), V(3, .5, -19)], [V(-16, 9, 14), V(5, .5, -2)], [V(-30, 9.5, 42), V(2, 0, 30)], [V(-8, 10.5, 74), V(8, 0, 44)]];
/** Desde dónde se mira cada sede: giro alrededor y distancia. */
const VISTA = { targaryen: [.75, 5.2, 2.1], stark: [.35, 5.4, 2.5], lannister: [-.9, 5, 2], baratheon: [.9, 5, 2.1], tyrell: [-.2, 5.2, 2.7], martell: [.5, 5, 2.4], greyjoy: [-.7, 5.2, 2], arryn: [.45, 5.6, 2.6], tully: [.1, 5, 2.8] };
export class Portada {
  async carga(r, avance = () => {}) {
    const auto = ajustes.calidad === 'auto' ? ajustes.perfilAuto ?? 'media' : ajustes.calidad, bajo = auto === 'baja', respira = async k => { avance(k, k < .3 ? 'Trazando costas y ríos' : k < .8 ? 'Levantando las montañas' : 'Sembrando los bosques'); await new Promise(q => setTimeout(q)); };
    const R = this.R = await calculaRelieve(bajo ? 2.5 : 2, respira); const u = this.u = { uAlt: { value: R.tex }, uRui: { value: R.ruido }, uSol: { value: SOL }, uOjo: { value: V(0, 30, 0) }, uT: { value: 40 }, uBruma: { value: .85 }, uFoco: { value: new THREE.Vector2() }, uFocoK: { value: 0 }, uPx: { value: new THREE.Vector2(1 / R.w, 1 / R.h) }, uAves: { value: V(0, 8, 0) } }; this.abre = { value: ajustes.reducir ? 1 : 0 };
    const e = this.escena = new THREE.Scene(); e.add(creaCielo(u), creaTierra(R, u, bajo ? .62 : auto === 'ultra' ? 1 : .8), creaMar(u), creaBosque(R, u, { baja: 9000, media: 20000 }[auto] ?? 32000), this.sedes = creaSedes(R, u), creaAves(u)); this.nubes = creaNubes(u, this.abre); this.nubes.position.y = 11.5; e.add(this.nubes); this.sitios = this.sedes.userData.sitios;
    this.t = 0; this.paseo = 0; this.intro = ajustes.reducir ? 1 : 0; this.casa = null; this.pos = V(24, 30, 70); this.ve = V(4, 0, 24); this.desvio = 0; this.raton = new THREE.Vector2(); this.sua = new THREE.Vector2();
    const cur = i => new THREE.CatmullRomCurve3(RUTA.map(q => q[i]), true, 'centripetal'); this.cp = cur(0); this.cv = cur(1); avance(.95, 'Abriendo las nubes'); return this;
  }
  /** Baja a la sede de una casa; sin casa, vuelve al paseo. */
  mira(casa) { this.casa = casa; this.salta(); }
  /** Termina la entrada de golpe: cualquier gesto la salta. */
  salta() { if (this.intro < 1) this.intro = 1; }
  sitio(casa) { return this.sitios[CASAS[casa].base]; }
  avanza(dt, cam) {
    const q = ajustes.reducir, u = this.u; if (!q) { this.t += dt; u.uT.value += dt; if (!this.casa) this.paseo += dt; } if (this.intro < 1) this.intro = Math.min(1, this.intro + dt / 6.5); const ent = 1 - (1 - this.intro) ** 3; this.abre.value = am(this.abre.value, this.intro >= 1 ? 1 : ent, 2.2, dt);
    const ang = cam.aspect, alto = ang < .8, lejos = alto ? 1.32 : 1; let P, M, K; if (this.casa) { const s = this.sitio(this.casa), [g, d, y] = VISTA[this.casa], a = g + (q ? 0 : Math.sin(this.t * .09) * .16), D = d * lejos; P = V(s.x + Math.sin(a) * D, s.y + y * lejos, s.z + Math.cos(a) * D); P.y = Math.max(P.y, this.R.alt(P.x, P.z) + 1.1); M = s.clone().add(V(0, .15, 0)); K = q ? 60 : 1.7; } else { const k = (this.paseo / 190) % 1; P = this.cp.getPoint(k); M = this.cv.getPoint(k); if (alto) P.y += 3; if (this.intro < 1) { const f = 1 - ent; P.add(V(-6 * f, 22 * f, 8 * f)); } K = q || this.t < .1 ? 60 : this.intro < 1 ? 8 : 1.1; }
    for (const e of 'xyz') { this.pos[e] = am(this.pos[e], P[e], K, dt || 1); this.ve[e] = am(this.ve[e], M[e], K, dt || 1); } this.sua.x = am(this.sua.x, q ? 0 : this.raton.x, 2, dt); this.sua.y = am(this.sua.y, q ? 0 : this.raton.y, 2, dt);
    cam.position.copy(this.pos); cam.lookAt(this.ve); cam.rotateY(-this.sua.x * .03); cam.rotateX(this.sua.y * .018); const fov = alto ? 56 : 42; if (cam.fov !== fov) { cam.fov = fov; } // el menú ocupa la izquierda (o la parte baja, en vertical): el paisaje se centra en lo que queda libre
    const W = innerWidth, H = innerHeight; if (alto) cam.setViewOffset(W, H, 0, H * (this.casa ? .13 : .04), W, H); else cam.setViewOffset(W, H, -W * (this.casa ? -.06 : .15), 0, W, H); cam.updateProjectionMatrix();
    u.uOjo.value.copy(cam.position); u.uFocoK.value = am(u.uFocoK.value, this.casa ? 1 : 0, 2, dt); if (this.casa) { const s = this.sitio(this.casa); u.uFoco.value.set(s.x, s.z); } this.nubes.visible = this.pos.y > 6.5; u.uAves.value.lerpVectors(this.pos, this.ve, .42).setY(this.pos.y); this.sedes.userData.alto.value = innerHeight * Math.min(devicePixelRatio, 2);
  }
  /** Dónde cae una sede en pantalla; null si no se ve. */
  punto(casa, cam) { const p = this.sitio(casa).clone(); p.y += .7; const d = p.distanceTo(cam.position); p.project(cam); return p.z > 1 || Math.abs(p.x) > .98 || Math.abs(p.y) > .95 || d > 62 ? null : [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, d]; }
  suelta(cam) { cam?.clearViewOffset(); this.escena.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.R.tex.dispose(); this.R.ruido.dispose(); this.escena.dispatchEvent({ type: 'dispose' }); }
}
