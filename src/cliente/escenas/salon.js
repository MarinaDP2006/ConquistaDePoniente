// El salón de cada casa: su piedra, su estandarte y tres personas que te miran de verdad.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Obra } from '../../mundo/obra.js';
import { Persona } from '../../personajes/persona.js';
import { CASAS } from '../datos/casas.js';
import { ajustes } from '../nucleo/ajustes.js';
import { copos } from '../../mundo/paisaje.js';
const PIEDRA = { targaryen: 'negra', stark: 'granito', lannister: 'ocre', baratheon: 'granitoOscuro', tyrell: 'caliza', martell: 'arenisca', greyjoy: 'musgosa', arryn: 'marmol', tully: 'rojiza' }, AIRE = { targaryen: 'ceniza', stark: 'nieve', arryn: 'nieve', greyjoy: 'lluvia', baratheon: 'lluvia' }, am = THREE.MathUtils.damp;
let entorno;
export class Salon {
  constructor(r) { this.escena = new THREE.Scene(); entorno ??= new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .03).texture; this.escena.environment = entorno; this.escena.environmentIntensity = .3; this.personas = []; this.foco = null; this.pos = new THREE.Vector3(0, 1.62, 6.4); this.ve = new THREE.Vector3(0, 1.15, 0); this.raton = new THREE.Vector2(); this.turno = 0;
    const s = this.sol = new THREE.DirectionalLight('#fff0dc', 2.6); s.position.set(2.6, 5.2, 5); s.castShadow = true; s.shadow.normalBias = .02; Object.assign(s.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3, near: .5, far: 22 }); s.shadow.mapSize.setScalar(2048); this.escena.add(s, s.target); s.target.position.set(0, 1, 0); this.contra = new THREE.SpotLight('#fff', 60, 16, .9, .8, 1.6); this.contra.position.set(-3.4, 4.6, -3.6); this.contra.target.position.set(0, 1.2, 0); this.escena.add(this.contra, this.contra.target); this.escena.fog = new THREE.FogExp2('#0a0908', .045); }
  async casa(id, avance = () => {}) {
    const turno = ++this.turno; this.foco = null; for (const p of this.personas) p.quita(); this.personas = []; this.sala?.removeFromParent(); this.sala?.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); if (this.aire) { this.aire.removeFromParent(); this.aire.geometry.dispose(); }
    const c = CASAS[id], o = new Obra(() => 0), m = PIEDRA[id]; o.caja('losa', 22, .4, 22, 0, -.4, -1); o.caja(m, 22, 9, .8, 0, 0, -6.2); for (const s of [-1, 1]) { o.caja(m, .8, 9, 16, s * 6.4, 0, 0); for (let i = 0; i < 3; i++) { o.cilindro(m, .48, .42, 7, s * 4.3, 0, -4.4 + i * 3.6); o.caja(m, 1.3, .4, 1.3, s * 4.3, 6.6, -4.4 + i * 3.6); o.caja(m, 1.3, .35, 1.3, s * 4.3, 0, -4.4 + i * 3.6); } o.brasero(s * 3.75, -2.2); o.pano(id, s * 5.9, -.8, 5.6, -s * Math.PI / 2, 1.7, 4.4); } for (const s of [-1, 1]) o.pano(id, s * 3.15, -5.7, 3.72, 0, 1.75, 2.7); o.caja(m, 8, .22, 3, 0, 0, -4.4); this.sala = await o.termina(); this.focos = o.focos; if (turno !== this.turno) return false; this.escena.add(this.sala); this.escena.background = new THREE.Color(c.fondo); this.escena.fog.color.set(c.fondo); this.contra.color.set(c.claro); if (AIRE[id]) { this.aire = copos(AIRE[id]); this.escena.add(this.aire); this.aire.visible = AIRE[id] !== 'lluvia'; }
    for (const [i, p] of c.orden.entries()) { avance(i / 3, p); await new Promise(r => setTimeout(r)); const q = new Persona(p); await q.montar({ calidad: ajustes.calidad }); if (turno !== this.turno) { q.quita(); return false; } q.sitio = new THREE.Vector3([0, -1.32, 1.32][i], 0, i ? -.12 : .35); q.raiz.position.copy(q.sitio); q.raiz.rotation.y = [0, .22, -.22][i]; this.escena.add(q.raiz); this.personas.push(q); }
    avance(1); return true;
  }
  /** Quién está bajo el ratón (cápsula simple alrededor de cada cuerpo). */
  bajo(x, y, cam) { const v = new THREE.Vector3(); let m = null, d = 1e9; for (const p of this.personas) { v.copy(p.raiz.position); v.y = p.alto * .5; const c = v.clone().project(cam); v.y = p.alto + .05; const a = v.clone().project(cam), h = Math.abs(a.y - c.y), w = h * .36 / cam.aspect; if (Math.abs(x - c.x) < w && Math.abs(y - c.y) < h) { const e = Math.abs(x - c.x); if (e < d) { d = e; m = p; } } } return m; }
  enfoca(p) { this.foco = p; for (const q of this.personas) if (q !== p) q.ponHumor(q.f.humor, .5); }
  /** Punto de pantalla para la etiqueta de alguien. */
  punto(p, cam, y = -.02) { const v = new THREE.Vector3(p.raiz.position.x, y, p.raiz.position.z + .25).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
  avanza(dt, cam) {
    const f = this.foco, ang = cam.aspect < 1.5 ? 1.15 : 1; const q = f ? new THREE.Vector3(f.sitio.x + .62, f.yCabeza - .02, f.sitio.z + 1.95) : new THREE.Vector3(this.raton.x * .3, 1.5 + this.raton.y * .08, 5.7 * ang), v = f ? new THREE.Vector3(f.sitio.x + .4, f.yCabeza - .14, f.sitio.z) : new THREE.Vector3(0, .88, 0); const k = ajustes.reducir ? 60 : 3.4; for (const e of 'xyz') { this.pos[e] = am(this.pos[e], q[e], k, dt); this.ve[e] = am(this.ve[e], v[e], k, dt); } cam.position.copy(this.pos); cam.lookAt(this.ve); if (cam.fov !== 32) { cam.fov = 32; cam.updateProjectionMatrix(); }
    for (const p of this.personas) { const o = f && p !== f, q = p.raiz.position; q.z = am(q.z, p.sitio.z - (o ? 2.1 : 0), 4, dt); q.x = am(q.x, p.sitio.x + (o ? Math.sign(p.sitio.x - f.sitio.x) * .5 : 0), 4, dt); if (p.mirado || f === p) p.mira = cam.position.clone(); else if (f) p.mira = new THREE.Vector3(f.raiz.position.x, f.yCabeza, f.raiz.position.z); else p.mira = null; p.anima(dt); } if (this.aire) this.aire.material.uniforms.c.value.copy(cam.position); for (const [i, l] of (this.focos ?? []).entries()) l.intensity = l.userData.b * .55 * (.85 + .15 * Math.sin(performance.now() * .011 + i * 2));
  }
  suelta() { this.turno++; for (const p of this.personas) p.quita(); this.sala?.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.sol.shadow.map?.dispose(); }
}
