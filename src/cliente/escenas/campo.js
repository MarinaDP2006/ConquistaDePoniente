// La zona jugable: tú, los tuyos, tu dragón si lo tienes, quien vive allí y lo que manda la misión.
import * as THREE from 'three';
import { Zona } from '../../mundo/zona.js';
import { Jugador } from '../../mundo/jugador.js';
import { Rejilla } from '../../mundo/rejilla.js';
import { Combate } from '../../mundo/combate.js';
import { Persona } from '../../personajes/persona.js';
import { recluta } from '../../personajes/tropas.js';
import { FICHAS } from '../../personajes/fichas.js';
import { Companero } from '../../dragones/companero.js';
import { DRAGONES } from '../../dragones/dragon.js';
import { CASAS } from '../datos/casas.js';
import { ajustes } from '../nucleo/ajustes.js';
import { raton } from '../nucleo/entrada.js';
import { nivel, GANADA } from '../nucleo/campana.js';
import { son } from '../nucleo/audio.js';
import { Encargo } from './encargo.js';
const S = Math.sin, C = Math.cos, V = new THREE.Vector3(), dif = a => Math.atan2(S(a), C(a));
export class Campo {
  constructor(estado) { this.e = estado; this.npcs = []; this.cosas = []; this.vecinos = []; this.drs = []; this.habla = null; this.tropa = 'ataca'; }
  get nivel() { return nivel(this.e); }
  async carga(r, ui, avance) {
    const e = this.e, z = this.z = new Zona(e.zona); await z.carga(r, { ...ajustes }, avance); this.escena = z.escena; this.sol = z.cielo.sol; const [ix, iz, ir] = z.d.inicio, gente = [e.persona, ...CASAS[e.casa].orden.filter(p => p !== e.persona)]; const enCasa = z.d.casa === e.casa, sede = CASAS[e.casa].base === e.zona;
    for (const [i, id] of (enCasa ? gente : gente.slice(0, 1)).entries()) { avance(.8 + i * .05, i ? 'Avisando a los tuyos' : 'Ciñendo la capa'); await new Promise(r => setTimeout(r)); const p = new Persona(id); await p.montar({ calidad: ajustes.calidad }); z.escena.add(p.raiz); if (i) { const [x, k, ry] = z.d.gente[i - 1]; p.raiz.position.set(x, 0, k); z.empuja(p.raiz.position.setY(z.terr.y(x, k))); p.raiz.position.y = z.suelo(p.raiz.position.x, p.raiz.position.z, z.terr.y(x, k) + .5); p.ry = p.raiz.rotation.y = ry; this.npcs.push(p); } else this.yo = p; }
    this.j = new Jugador(this.yo, z, e); if (e.pos?.zona === e.zona) { this.j.coloca(e.pos.x, e.pos.z, e.pos.r); this.j.p.y = z.suelo(e.pos.x, e.pos.z, e.pos.y + .3); this.j.foco.copy(this.j.p); } else this.j.coloca(ix, iz, ir); z.obra.indexa();
    this.rejilla = new Rejilla(z); this.combate = new Combate(this); this.encargo = new Encargo(this, ui);
    const mio = Object.entries(DRAGONES).find(([, x]) => x.jinete === e.persona); if (mio) for (const [id] of [mio, ...(sede ? Object.entries(DRAGONES).filter(x => x[0] !== mio[0]) : [])]) { const d = new Companero(id, z, son); d.alQuemar = (b, dir, dt) => this.quema(b, dir, dt); if (this.drs.length) { d.ang += this.drs.length * 2.1; d.p.y += this.drs.length * 14; } d.avanza(0, this.j); this.drs.push(d); } this.dr = this.drs[0];
    avance(.95, 'Doblando la guardia'); if (ajustes.calidad !== 'baja') await this.puebla(); avance(.98, 'Abriendo las puertas'); return this;
  }
  /** Vida de fondo: guardias de quien mande aquí y alguien del pueblo. */
  async puebla() { const c = this.z.d.casa, r = this.e.reino[c], de = c === 'trono' ? 'capadorada' : 'guardia-' + (r && ['conquistada', 'ruina'].includes(r.est) ? this.e.casa : c), l = this.rejilla.puntos(3, 'gente' + this.e.zona, { min: 5, max: 26, sep: 8 }); for (const [i, p] of l.entries()) { const k = await recluta(i < 2 ? de : 'aldeano'); k.raiz.position.copy(p); k.ry = k.raiz.rotation.y = i * 2.3; k.armada = i < 2; k.t = i * 3; this.escena.add(k.raiz); this.vecinos.push(k); } }
  quema(b, dir, dt) { this.combate.quema(b, dir, dt); for (const o of this.combate.objetivos) { if (o.roto || !o.arde) continue; V.copy(o.p); V.y += o.alto * .6; V.sub(b); const L = V.length(); if (L < 62 && V.divideScalar(L).dot(dir) > (L < 18 ? .8 : .945)) o.arde(dt); } }
  noche(si) { const z = this.z.cielo, f = this.escena.fog; if (si === !!this.dia) return; if (si) { this.dia = [z.sol.intensity, z.hemi.intensity, this.escena.environmentIntensity, f.color.clone(), ['alto', 'medio', 'bajo', 'nube', 'sol'].map(k => z.mat.uniforms[k].value.clone())]; z.sol.intensity *= .2; z.sol.color.set('#9db8e6'); z.hemi.intensity *= .34; this.escena.environmentIntensity *= .3; f.color.multiplyScalar(.16); for (const k of ['alto', 'medio', 'bajo', 'nube', 'sol']) z.mat.uniforms[k].value.multiplyScalar(.13); } else { [z.sol.intensity, z.hemi.intensity, this.escena.environmentIntensity] = this.dia; z.sol.color.set(z.c.sol); f.color.copy(this.dia[3]); ['alto', 'medio', 'bajo', 'nube', 'sol'].forEach((k, i) => z.mat.uniforms[k].value.copy(this.dia[4][i])); this.dia = null; } }
  /** Lo que tienes al alcance de la tecla de interactuar. */
  cerca() {
    const j = this.j, p = j.p; if (j.monta) return j.monta.lleva ? null : { txt: 'Aterrizar', usa: () => { const a = j.monta.aterriza(j); if (a) this.encargo.ui.avisa(a); } }; let m = null, d = 2.7; const lucha = this.combate.activo;
    if (!lucha) for (const n of this.npcs) { const q = n.raiz.position.distanceTo(p); if (q < d) { d = q; m = { txt: `${n.verbo ?? 'Hablar con'} ${n.nombre ?? FICHAS[n.id].nombre.split(' ')[0]}`, usa: n.usa, persona: n }; } }
    for (const k of this.cosas) { const q = Math.hypot(k.p.x - p.x, k.p.z - p.z); if (k.usa && q < k.r && q < Math.max(d, k.r > 2.7 ? k.r : 0) && Math.abs(k.p.y - p.y) < 3) { d = q; m = { txt: k.txt, usa: k.usa }; } }
    if (!m && !lucha && this.dr?.modo === 'posado' && this.dr.p.distanceTo(p) < 8.5) m = { txt: 'Montar a ' + this.dr.d.d.nombre, usa: () => this.sube() }; return m;
  }
  sube() { const j = this.j; j.base = { x: j.p.x, y: j.p.y, z: j.p.z, r: j.rumbo }; this.combate.empuna(false); this.dr.monta(j); }
  mandos(dt) { const j = this.j, k = this.combate, libre = !this.habla && !this.pausado && !j.monta && !j.muerto; k.quiereBloq = libre && raton.der; if (!libre) { this.ti = 0; return; } if (raton.izq) { if (!this.ti) this.fuerte = false; this.ti = (this.ti ?? 0) + dt; if (this.ti > .3 && !this.fuerte) { this.fuerte = true; k.ataca(true); } } else { if (this.ti && !this.fuerte) k.ataca(false); this.ti = 0; } }
  avanza(dt, cam) {
    this.mandos(dt); const j = this.j, cab = j.p.clone(); cab.y += this.yo.yCabeza;
    if (this.habla) { const n = this.habla, a = n.raiz.position, b = j.p, dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, alto = n.rinde ? n.yCabeza * .62 : n.yCabeza; j.quieto = true; j.miraA = a; j.avanza(dt, cam); const ob = new THREE.Vector3(a.x + dx / L * 1.75 - dz / L * .75, a.y + alto + .06, a.z + dz / L * 1.75 + dx / L * .75), ve = new THREE.Vector3(a.x + dz / L * .3, a.y + alto - .14, a.z - dx / L * .3), k = this.k = ajustes.reducir ? 1 : Math.min(1, (this.k ?? 0) + dt * 1.8), s = k * k * (3 - 2 * k); cam.position.lerp(ob, s); const f = j.foco.clone().setY(j.foco.y + 1.6).lerp(ve, s); cam.lookAt(f); this.yo.raiz.visible = s < .6; if (cam.fov !== 34) { cam.fov += (34 - cam.fov) * s; cam.updateProjectionMatrix(); } } else { this.k = 0; j.quieto = this.pausado; j.miraA = null; j.avanza(dt, cam); }
    this.yo.mira = null; this.yo.anima(dt); for (const n of this.npcs) { const q = n.raiz.position.distanceTo(j.p); n.mira = this.habla === n ? cam.position.clone() : q < 9 ? cab : null; if (!n.rinde) { const r = this.habla === n || q < 4 ? Math.atan2(j.p.x - n.raiz.position.x, j.p.z - n.raiz.position.z) : n.ry; n.raiz.rotation.y += dif(r - n.raiz.rotation.y) * (1 - Math.exp(-3 * dt)); } if (q < 60) n.anima(dt); }
    const oculta = this.hostil || this.combate.activo; for (const n of this.vecinos) { const q = n.raiz.position.distanceTo(j.p); n.raiz.visible = !oculta && q < 90; if (n.raiz.visible && q < 45) { n.mira = q < 7 ? cab : null; n.anima(dt); } }
    this.combate.avanza(dt); this.encargo.tic(dt); for (const d of this.drs) if (j.monta !== d) d.avanza(dt, j); this.z.avanza(dt, j.p, cam, 55); this.alTic?.(dt, cam);
  }
  suelta() { this.encargo?.limpia(); this.combate?.suelta(); for (const p of [this.yo, ...this.npcs, ...this.vecinos]) if (p?.h) p.quita(); const z = this.z; this.escena = null; z.suelta(); }
}
