// La estancia de cada casa y tres personas que te miran de verdad.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { creaSalon } from '../../mundo/salones.js';
import { Persona, cede } from '../../personajes/persona.js';
import { CASAS } from '../datos/casas.js';
import { ajustes } from '../nucleo/ajustes.js';
import { son } from '../nucleo/audio.js';
import { copos } from '../../mundo/paisaje.js';
// Cómo se presenta cada casa: de dónde sale la cámara, a qué mira y lo que se oye. Luego retrocede hasta los tres.
const ENTRADA = {
  targaryen: { de: [-.66, 1.75, 1.5], a: [.2, .95, -3], s: () => son.voz('grave', .3) }, stark: { de: [.68, 1.7, 1.2], a: [1.46, 1.75, -3.7], s: () => son.cuervo() },
  lannister: { de: [1.9, 1.5, 2.6], a: [2.6, 1.5, -3.2], s: () => son.logro() }, baratheon: { de: [0, 3.1, 2.4], a: [0, 1.9, -4.5], s: () => son.trueno() },
  tyrell: { de: [-2.1, 1.5, 2.2], a: [-2.8, 1.6, -3.5], s: () => son.trinos() }, martell: { de: [.66, 1.2, 1.5], a: [0, 1.5, -4], s: () => son.arde() },
  greyjoy: { de: [0, 1, 2.2], a: [0, 2, -4], s: () => son.oleaje() }, arryn: { de: [.66, 2.6, 1.6], a: [0, 1.8, -5], s: () => son.campana() }, tully: { de: [-.66, 2.2, 1.8], a: [0, 1, -8], s: () => son.oleaje() },
}, DURA = 3.4, ATRAS = 1.35, suave = x => x * x * (3 - 2 * x), vistas = new Set();
const AIRE = { targaryen: 'ceniza', stark: 'nieve', arryn: 'nieve' }, am = THREE.MathUtils.damp;
let entorno;
export class Salon {
  constructor(r) { this.r = r; this.pres = null; this.escena = new THREE.Scene(); if (r.isWebGLRenderer) this.escena.environment = entorno ??= new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .03).texture; this.escena.userData.cuarto = true; this.escena.environmentIntensity = .3; this.personas = []; this.foco = null; this.pos = new THREE.Vector3(0, 1.62, 6.4); this.ve = new THREE.Vector3(0, 1.15, 0); this.raton = new THREE.Vector2(); this.turno = 0;
    const s = this.sol = new THREE.DirectionalLight('#fff0dc', 2.6); s.position.set(2.6, 5.2, 5); s.castShadow = true; s.shadow.normalBias = .02; Object.assign(s.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3, near: .5, far: 22 }); s.shadow.mapSize.setScalar(2048); this.escena.add(s, s.target); s.target.position.set(0, 1, 0); this.contra = new THREE.SpotLight('#fff', 60, 16, .9, .8, 1.6); this.contra.position.set(-3.4, 4.6, -3.6); this.contra.target.position.set(0, 1.2, 0); this.escena.add(this.contra, this.contra.target); this.amb = new THREE.HemisphereLight('#fff', '#333', .6); this.escena.add(this.amb); this.escena.fog = new THREE.FogExp2('#0a0908', .045); }
  async casa(id, avance = () => {}) {
    const turno = ++this.turno; this.foco = null; this.casaId = null; this.pres = null; for (const p of this.personas) p.quita(); this.personas = []; this.sala?.removeFromParent(); this.sala?.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); if (this.aire) { this.aire.removeFromParent(); this.aire.geometry.dispose(); }
    await new Promise(r => setTimeout(r, 90)); if (turno !== this.turno) return false; /* quien pasa deprisa por la lista no levanta un salón por casa */ const c = CASAS[id], k = await creaSalon(id); if (turno !== this.turno) { k.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); return false; } const d = k.s; this.sala = k.g; this.focos = k.focos; this.lugar = d.lugar; this.escena.add(this.sala);
    this.escena.background = new THREE.Color(d.fondo); this.escena.fog.color.set(d.fondo); this.escena.fog.density = d.niebla; this.sol.color.set(d.sol[0]); this.sol.intensity = d.sol[1]; this.sol.position.set(...d.sol[2]); this.contra.color.set(d.contra[0]); this.contra.intensity = d.contra[1]; this.amb.color.set(d.amb[0]); this.amb.groundColor.set(d.amb[1]); this.amb.intensity = d.amb[2]; this.escena.environmentIntensity = d.fuera ? .42 : .3; if (AIRE[id]) { this.aire = copos(AIRE[id]); this.escena.add(this.aire); }
    for (const [i, p] of c.orden.entries()) { avance(i / 3, p); await new Promise(r => setTimeout(r)); const q = new Persona(p); await q.montar({ calidad: ajustes.calidad }); if (turno !== this.turno) { q.quita(); return false; } q.sitio = new THREE.Vector3([0, -1.32, 1.32][i], 0, i ? -.12 : .35); q.raiz.position.copy(q.sitio); q.raiz.rotation.y = [0, .22, -.22][i]; this.escena.add(q.raiz); this.personas.push(q); }
    avance(1); this.casaId = id; this.presenta(id); return true;
  }
  /** La casa se presenta: penumbra, lo suyo en primer plano, y los tres que se acercan andando. La segunda vez que se mira, más breve. */
  presenta(id) {
    const e = ENTRADA[id], T = vistas.has(id) ? 1.7 : DURA; vistas.add(id); this.pres = { t: 0, T, e, sol: this.sol.intensity, contra: this.contra.intensity, amb: this.amb.intensity, ent: this.escena.environmentIntensity, camara: !ajustes.reducir }; if (this.pres.camara) { this.pos.set(...e.de); this.ve.set(...e.a); }
    if (!ajustes.reducir) for (const p of this.personas) p.raiz.position.z = p.sitio.z - ATRAS; this.luz(0); e.s();
  }
  luz(k) { const e = this.pres; this.sol.intensity = e.sol * (.1 + .9 * k); this.amb.intensity = e.amb * (.28 + .72 * k); this.contra.intensity = e.contra * (1.5 - .5 * k); this.escena.environmentIntensity = e.ent * (.25 + .75 * k); }
  /** Quien tiene prisa se lo salta. */
  salta() { if (!this.pres) return false; this.luz(1); this.pres = null; for (const p of this.personas) p.vel = 0; return true; }
  /** Quién está bajo el ratón (cápsula simple alrededor de cada cuerpo). */
  bajo(x, y, cam) { const v = new THREE.Vector3(); let m = null, d = 1e9; for (const p of this.personas) { v.copy(p.raiz.position); v.y = p.alto * .5; const c = v.clone().project(cam); v.y = p.alto + .05; const a = v.clone().project(cam), h = Math.abs(a.y - c.y), w = h * .36 / cam.aspect; if (Math.abs(x - c.x) < w && Math.abs(y - c.y) < h) { const e = Math.abs(x - c.x); if (e < d) { d = e; m = p; } } } return m; }
  enfoca(p) { if (p) this.salta(); this.foco = p; for (const q of this.personas) if (q !== p) q.ponHumor(q.f.humor, .5); }
  /** Punto de pantalla para la etiqueta de alguien. */
  punto(p, cam, y = -.02) { const v = new THREE.Vector3(p.raiz.position.x, y, p.raiz.position.z + .25).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
  avanza(dt, cam) {
    const f = this.foco, alto = cam.aspect < .8, ang = alto ? 1.75 : cam.aspect < 1.5 ? 1.15 : 1; for (const p of this.personas) { p.x0 ??= p.sitio.x; p.sitio.x = p.x0 * (alto ? .6 : 1); } const q = f ? alto ? new THREE.Vector3(f.sitio.x + .12, f.yCabeza - .05, f.sitio.z + 2.5) : new THREE.Vector3(f.sitio.x + .62, f.yCabeza - .02, f.sitio.z + 1.95) : new THREE.Vector3(this.raton.x * .3, 1.5 + this.raton.y * .08, 5.7 * ang), v = f ? alto ? new THREE.Vector3(f.sitio.x, f.yCabeza - .36, f.sitio.z) : new THREE.Vector3(f.sitio.x + .4, f.yCabeza - .14, f.sitio.z) : new THREE.Vector3(0, alto ? .3 : .88, 0); const e = this.pres; if (e) { const ya = performance.now(); e.t += Math.max(dt, Math.min(.6, (ya - (e.ya ?? ya)) / 1000)) /* por reloj: en un equipo lento salen menos cuadros, no más espera */; e.ya = ya; this.luz(suave(Math.min(1, e.t / e.T))); if (e.t >= e.T) this.salta(); } const k = ajustes.reducir ? 60 : 3.4, ida = e?.camara ? suave(Math.min(1, Math.max(0, (e.t / e.T - .22) / .78))) : null; for (const e of 'xyz') { if (ida !== null) { const i = 'xyz'.indexOf(e), E = this.pres?.e; if (E) { this.pos[e] = E.de[i] + (q[e] - E.de[i]) * ida; this.ve[e] = E.a[i] + (v[e] - E.a[i]) * ida; } continue; } this.pos[e] = am(this.pos[e], q[e], k, dt); this.ve[e] = am(this.ve[e], v[e], k, dt); } cam.position.copy(this.pos); cam.lookAt(this.ve); this.quieto = !this.pres && this.pos.distanceTo(q) < .15; if (cam.fov !== 32) { cam.fov = 32; cam.updateProjectionMatrix(); }
    for (const [i, p] of this.personas.entries()) { const o = f && p !== f, q = p.raiz.position; if (this.pres && !ajustes.reducir) { /* andando de verdad, el del centro primero */ const E = this.pres, x = Math.min(1, Math.max(0, (E.t - .15 - i * .22) / (E.T * .72))), z = p.sitio.z - ATRAS * (1 - x * (2 - x)); p.vel = dt ? Math.max(0, (z - q.z) / dt) : 0; q.z = z; } else q.z = am(q.z, p.sitio.z - (o ? 2.1 : 0), 4, dt); q.x = am(q.x, p.sitio.x + (o ? Math.sign(p.sitio.x - f.sitio.x) * .5 : 0), 4, dt); if (p.mirado || f === p) p.mira = cam.position.clone(); else if (f) p.mira = new THREE.Vector3(f.raiz.position.x, f.yCabeza, f.raiz.position.z); else p.mira = null; p.anima(dt); } if (this.aire) this.aire.material.uniforms.c.value.copy(cam.position); for (const [i, l] of (this.focos ?? []).entries()) l.intensity = l.userData.b * .55 * (.85 + .15 * Math.sin(performance.now() * .011 + i * 2));
  }
  /** Se van al mundo los de la casa: ya no hay que volver a vestirlos. */
  cede() { for (const p of this.personas) cede(p); this.personas = []; this.foco = null; }
  suelta() { this.turno++; for (const p of this.personas) p.quita(); this.sala?.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.sol.shadow.map?.dispose(); this.escena.dispatchEvent({ type: 'dispose' }); }
}
