// La zona jugable: tú, los tuyos, tu dragón si lo tienes, quien vive allí y lo que manda la misión.
import * as THREE from 'three';
import { Zona } from '../../mundo/zona.js';
import { Jugador } from '../../mundo/jugador.js';
import { Rejilla } from '../../mundo/rejilla.js';
import { Combate } from '../../mundo/combate.js';
import { Persona } from '../../personajes/persona.js';
import { FICHAS } from '../../personajes/fichas.js';
import { Companero } from '../../dragones/companero.js';
import { DRAGONES } from '../../dragones/dragon.js';
import { CASAS } from '../datos/casas.js';
import { Interior, abrePuertas } from '../../mundo/interiores.js';
import { levanta, posadero } from '../../dragones/guarida.js';
import { recluta } from '../../personajes/tropas.js';
import { ajustes } from '../nucleo/ajustes.js';
import { multiplayer } from '../nucleo/multijugador.js';
import { raton } from '../nucleo/entrada.js';
import { nivel, GANADA } from '../nucleo/campana.js';
import { son } from '../nucleo/audio.js';
import { Encargo } from './encargo.js';
import { Gente } from '../../mundo/gente.js';
import { debeLlevarEscolta, formacionEscolta } from '../../mundo/escolta.js';
const S = Math.sin, C = Math.cos, V = new THREE.Vector3(), dif = a => Math.atan2(S(a), C(a));
export class Campo {
  constructor(estado) { this.e = estado; this.npcs = []; this.cosas = []; this.vecinos = []; this.drs = []; this.escoltas = []; this.habla = null; this.tropa = 'ataca'; this.remoteStates = new Map(); this.remoteMeshes = new Map(); this.remoteUpdateCount=0; }
  get nivel() { return nivel(this.e); }
  async carga(r, ui, avance) {
    const e = this.e, z = this.z = new Zona(e.zona); this.ui = ui; z.abre = (id, d, o) => { const suyo = Object.keys(DRAGONES).find(k => DRAGONES[k].jinete === e.persona); z.guaridas = id === 'rocadragon' ? levanta(z, o, Object.keys(DRAGONES)) : suyo ? [posadero(z, o, suyo)].filter(Boolean) : []; z.claros = z.guaridas.flatMap(g => [{ centro: [g.centro.x, g.centro.z, g.medidas.ancho * 1.4] }, { centro: [g.plataforma.p.x, g.plataforma.p.z, g.plataforma.r] }]); o.indexa(); return abrePuertas(id, d, o); }; await z.carga(r, { ...ajustes }, avance); this.escena = z.escena; this.sol = z.cielo.sol; this.offRemote = multiplayer.onRemoteUpdate(list => { this.remoteStates = new Map(list.map(p => [p.id, p])); if (this.j && this.escena) this.actualizaRemotos(1 / 60); }); const [ix, iz, ir] = z.d.inicio, gente = [e.persona, ...CASAS[e.casa].orden.filter(p => p !== e.persona)]; const enCasa = z.d.casa === e.casa, sede = CASAS[e.casa].base === e.zona;
    for (const [i, id] of (enCasa ? gente : gente.slice(0, 1)).entries()) { avance(.8 + i * .05, i ? 'Avisando a los tuyos' : 'Ciñendo la capa'); await new Promise(r => setTimeout(r)); const p = new Persona(id); await p.montar({ calidad: ajustes.calidad }); z.escena.add(p.raiz); if (i) { const [x, k, ry] = z.d.gente[i - 1]; p.raiz.position.set(x, 0, k); z.empuja(p.raiz.position.setY(z.terr.y(x, k))); p.raiz.position.y = z.suelo(p.raiz.position.x, p.raiz.position.z, z.terr.y(x, k) + .5); p.ry = p.raiz.rotation.y = ry; this.npcs.push(p); } else this.yo = p; }
    this.j = new Jugador(this.yo, z, e); if (e.pos?.zona === e.zona) { this.j.coloca(e.pos.x, e.pos.z, e.pos.r); this.j.p.y = z.suelo(e.pos.x, e.pos.z, e.pos.y + .3); this.j.foco.copy(this.j.p); } else if(multiplayer.room && multiplayer.id) { const offset=(parseInt(multiplayer.id.slice(0,4),16)%5)-2; this.j.coloca(ix+offset*2, iz+offset*1.5, ir); } else this.j.coloca(ix, iz, ir); await this.preparaEscolta(); z.obra.indexa(); if (multiplayer.session?.started) this.actualizaRemotos(1 / 60);
    this.rejilla = new Rejilla(z); this.combate = new Combate(this); this.encargo = new Encargo(this, ui); this.cosas.push(...z.miradas.filter(m => m.pieza !== 'cripta').map(m => ({ ...m, mirada: true, usa: () => ajustes.subtitulos ? ui.dice(m.titulo, m.dice, 7) : ui.avisa(m.dice) }))); this.cosas.push(...z.guaridas.filter(g => g.cartel).map(g => ({ p: g.cartel, r: 3, mirada: true, txt: 'Mirar: ' + g.titulo, usa: () => ajustes.subtitulos ? ui.dice(g.titulo, g.dice, 7) : ui.avisa(g.dice) }))); { const c = z.miradas.find(m => m.pieza === 'cripta'); if (c) z.puertas.push({ tipo: 'cripta', x: c.p.x, z: c.p.z, y: c.p.y, p: c.p, r: 2.4, ry: Math.atan2(ix - c.p.x, iz - c.p.z), txt: 'Bajar a la cripta', id: e.zona }); } this.gente = new Gente(this);
    const mio = Object.entries(DRAGONES).find(([, x]) => x.jinete === e.persona); if (mio) for (const [id] of [mio, ...(sede ? Object.entries(DRAGONES).filter(x => x[0] !== mio[0]) : [])]) { const d = new Companero(id, z, son); d.guarida = z.guaridas.find(g => g.dragon === id); if (id !== mio[0] && d.guarida && id !== 'caraxes') d.acuesta(); d.blancos = () => [...this.combate.objetivos.filter(o => !o.roto && o.arde).map(o => o.p.clone().setY(o.p.y + o.alto * .6)), ...this.combate.enemigos.filter(s => s.pie).map(s => s.q.clone().setY(s.q.y + 1))]; d.alQuemar = (b, dir, dt) => this.quema(b, dir, dt, d.llama); d.alSacudir = (p, r, n, e, dado) => { this.combate.sacude(p, r, n, e, dado); if (dado) for (const o of this.combate.objetivos) if (!o.roto && !o.soloDragon && o.p.distanceTo(p) < r + 3) o.rompe?.(true); }; if (this.drs.length) { d.ang += this.drs.length * 2.1; d.p.y += this.drs.length * 14; } d.avanza(0, this.j); this.drs.push(d); } this.dr = this.drs[0];
    avance(.95, 'Doblando la guardia'); await this.gente.carga(); avance(.98, 'Abriendo las puertas'); return this;
  }
  /** Los personajes elegidos que no son soldados viajan con dos guardias de su casa. */
  async preparaEscolta() {
    if (!debeLlevarEscolta(this.e.persona, FICHAS[this.e.persona])) return;
    for (const lado of [-1, 1]) {
      const p = await recluta('guardia-' + this.e.casa);
      if (!this.escena) { p.quita(); continue; }
      p.escoltaLado = lado;
      this.escena.add(p.raiz);
      this.escoltas.push(p);
    }
    this.actualizaEscolta(0, true);
  }
  /** Seguimiento suave a pie, con marcha animada y altura de suelo. */
  actualizaEscolta(dt, inicial = false) {
    if (!this.escoltas?.length || !this.j) return;
    const j = this.j;
    if (j.monta) {
      for (const p of this.escoltas) { p.raiz.visible = false; p.vel = 0; p.anima(dt); }
      return;
    }
    const destinos = formacionEscolta(j.p.x, j.p.z, j.rumbo);
    for (let i = 0; i < this.escoltas.length; i++) {
      const p = this.escoltas[i], q = destinos[i], r = p.raiz.position;
      p.raiz.visible = true;
      const dx = q.x - r.x, dz = q.z - r.z, d = Math.hypot(dx, dz);
      let recorrido = 0;
      if (inicial || d > 24) { r.x = q.x; r.z = q.z; }
      else if (d > .42 && dt > 0) {
        const paso = Math.min(d, Math.min(5.4, 2.4 + d * .48) * dt);
        r.x += dx / d * paso; r.z += dz / d * paso; recorrido = paso;
      }
      r.y = this.dentro ? j.p.y : this.z.suelo(r.x, r.z, this.z.terr.y(r.x, r.z) + .5);
      const rumbo = recorrido > .001 ? Math.atan2(dx, dz) : j.rumbo;
      p.raiz.rotation.y += dif(rumbo - p.raiz.rotation.y) * (1 - Math.exp(-8 * Math.max(dt, .016)));
      p.vel = dt > 0 ? recorrido / dt : 0;
      if (p.vel > .45) { p.pasoT = (p.pasoT ?? 0) + dt; const cada = p.vel > 3 ? .34 : .52; if (p.pasoT >= cada) { p.pasoT %= cada; son.paso?.(this.dentro ? 'madera' : this.z.d.agua != null ? 'piedra' : 'tierra', p.vel > 3); } } else p.pasoT = 0;
      p.anima(dt);
    }
  }
  quema(b, dir, dt, k = {}) { const { alcance = 1, cono = 1, dano = 1 } = k; this.combate.quema(b, dir, dt, k); this.gente.quema(b, dir); for (const o of this.combate.objetivos) { if (o.roto || !o.arde) continue; V.copy(o.p); V.y += o.alto * .6; V.sub(b); const L = V.length(); if (L < 62 * alcance && V.divideScalar(L).dot(dir) > 1 - (L < 18 ? .2 : .055) * cono) o.arde(dt * dano); } }
  noche(si) { const z = this.z.cielo, f = this.escena.fog; if (si === !!this.dia) return; const vi = this.z.obra?.vidrios; if (vi) { if (si) { this.vela = vi.emissiveIntensity; vi.emissiveIntensity = 1; } else vi.emissiveIntensity = this.vela; } if (si) { this.dia = [z.sol.intensity, z.hemi.intensity, this.escena.environmentIntensity, f.color.clone(), ['alto', 'medio', 'bajo', 'nube', 'sol'].map(k => z.mat.uniforms[k].value.clone())]; z.sol.intensity *= .2; z.sol.color.set('#9db8e6'); z.hemi.intensity *= .34; this.escena.environmentIntensity *= .3; f.color.multiplyScalar(.16); for (const k of ['alto', 'medio', 'bajo', 'nube', 'sol']) z.mat.uniforms[k].value.multiplyScalar(.13); } else { [z.sol.intensity, z.hemi.intensity, this.escena.environmentIntensity] = this.dia; z.sol.color.set(z.c.sol); f.color.copy(this.dia[3]); ['alto', 'medio', 'bajo', 'nube', 'sol'].forEach((k, i) => z.mat.uniforms[k].value.copy(this.dia[4][i])); this.dia = null; } }
  actualizaRemotos(dt) {
    this.remoteUpdateCount++;
    // Lee la instantánea viva del módulo de red en cada tick. Así la escena no
    // depende de que una notificación llegue durante una transición de escena.
    this.remoteStates = new Map(multiplayer.remoteSnapshot().map(p => [p.id, p]));
    const vivos = new Set(), sesion = multiplayer.session?.id;
    for (const [id,state] of this.remoteStates) {
      if (state.sessionId !== sesion || state.zone !== this.e.zona || !state.position || ![state.position.x,state.position.y,state.position.z].every(Number.isFinite)) continue;
      vivos.add(id);
      const mode=state.mode==='flight'?'flight':'foot';
      let group=this.remoteMeshes.get(id);
      if(!group || group.userData.mode!==mode){
        if(group){this.escena.remove(group);group.traverse(o=>{o.geometry?.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}
        group=new THREE.Group();group.userData.mode=mode;
        const color=CASAS[state.house]?.color||'#8a8a8a';
        const material=new THREE.MeshStandardMaterial({color,roughness:.88});
        if(mode==='flight'){
          const body=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),material);body.scale.set(1.9,.68,.72);body.position.y=.2;
          const neck=new THREE.Mesh(new THREE.CylinderGeometry(.22,.38,1.15,9),material);neck.rotation.x=Math.PI/2.5;neck.position.set(1.45,.42,0);
          const head=new THREE.Mesh(new THREE.SphereGeometry(.38,10,8),material);head.position.set(1.9,.78,0);
          const tail=new THREE.Mesh(new THREE.ConeGeometry(.24,2.1,8),material);tail.rotation.z=-Math.PI/2;tail.position.set(-2,.12,0);
          const wingGeo=new THREE.BufferGeometry();wingGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.2,0,2.5,0,.1,1.2],3));wingGeo.computeVertexNormals();
          const wingMat=new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:1});
          const left=new THREE.Mesh(wingGeo,wingMat);left.position.set(-.1,.48,-.35);left.userData.wing='left';
          const right=new THREE.Mesh(wingGeo,wingMat);right.position.set(-.1,.48,.35);right.scale.z=-1;right.userData.wing='right';
          group.add(body,neck,head,tail,left,right);
        }else{
          const body=new THREE.Mesh(new THREE.CylinderGeometry(.28,.38,1.05,9),material);body.position.y=.78;
          const head=new THREE.Mesh(new THREE.SphereGeometry(.23,9,7),new THREE.MeshStandardMaterial({color:0xc9a98b,roughness:.95}));head.position.y=1.48;
          const cloak=new THREE.Mesh(new THREE.BoxGeometry(.62,.85,.16),new THREE.MeshStandardMaterial({color:0x242329,roughness:1}));cloak.position.set(0,.82,-.19);
          group.add(body,head,cloak);
        }
        this.escena.add(group);this.remoteMeshes.set(id,group);
      }
      group.visible=true;
      group.position.set(state.position.x,state.position.y,state.position.z);
      const heading=Number.isFinite(state.heading)?state.heading:0;
      group.rotation.y+=Math.atan2(Math.sin(heading-group.rotation.y),Math.cos(heading-group.rotation.y))*(1-Math.exp(-10*dt));
      if(mode==='flight'){const flap=Math.sin(performance.now()*.006+id.length)*.42;for(const wing of group.children)if(wing.userData.wing)wing.rotation.x=wing.userData.wing==='left'?flap:-flap;}
    }
    for(const [id,group] of this.remoteMeshes)if(!vivos.has(id))group.visible=false;
  }
  /** Lo que tienes al alcance de la tecla de interactuar. */
  cerca() {
    const j = this.j, p = j.p; if (j.monta) return j.monta.lleva ? (j.monta.modo === 'posado' ? { txt: 'Bajar del dragón', usa: () => { const a = j.monta.desmontaSolicitado(j); if (a) this.encargo.ui.avisa(a); } } : null) : { txt: 'Aterrizar', usa: () => { const a = j.monta.aterriza(j); if (a) this.encargo.ui.avisa(a); } }; let m = null, d = 2.7; const lucha = this.combate.activo;
    if (!lucha) for (const n of this.npcs) { const q = n.raiz.position.distanceTo(p); if (q < d) { d = q; m = { txt: `${n.verbo ?? 'Hablar con'} ${n.nombre ?? FICHAS[n.id].nombre.split(' ')[0]}`, usa: n.usa, persona: n }; } }
    for (const k of this.cosas) { const q = Math.hypot(k.p.x - p.x, k.p.z - p.z); if (k.usa && q < k.r && q < Math.max(d, k.r > 2.7 ? k.r : 0) && Math.abs(k.p.y - p.y) < 3) { d = q; m = { txt: k.txt, usa: k.usa }; } }
    if (!m && !lucha && !this.dentro) for (const k of [...this.z.puertas, ...(this.z.puertas.techos ?? [])]) { const q = Math.hypot(k.p.x - p.x, k.p.z - p.z); if (q < k.r && q < d && Math.abs(k.y - p.y) < 2) { d = q; m = { txt: k.txt, usa: () => this.entra(k) }; } } if (this.dentro) return m;
    if (!m && !lucha && this.dr?.modo === 'posado' && Math.hypot(this.dr.p.x - p.x, this.dr.p.z - p.z) < 8.5 && Math.abs(this.dr.p.y - p.y) < 14) m = !this.dr.plan ? { txt: 'Montar a ' + this.dr.d.d.nombre, usa: () => this.sube() } : this.dr.plan[0].a === 'duerme' ? { txt: 'Despertar a ' + this.dr.d.d.nombre, usa: () => this.dr.despierta() } : null; if (!m && !lucha) m = this.gente.cerca(p); return m;
  }
  /** Cruza una puerta: se levanta lo de dentro, se guarda lo de fuera y se cambia de escena. */
  async entra(q) {
    if (this.pasando || this.j.monta || this.j.muerto) return; if (this.combate.activo) return this.ui.avisa('Con enemigos encima no se entra en casa de nadie.'); this.pasando = true; this.j.quieto = true;
    await this.ui.funde(async () => {
      const I = await new Interior(q, this.z).monta(ajustes), viejo = this.dentro; for (const [x, z, r] of I.guardias) { if (this.z.d.casa === 'trono') break; const g = await recluta('guardia-' + this.z.d.casa); g.raiz.position.set(x, 0, z); g.raiz.rotation.y = r; I.escena.add(g.raiz); (I.gente ??= []).push(g); I.o.chocaC(x, z, .4, 0, 1.8); } I.o.indexa(); if (!this.z) return I.suelta();
      this.calle ??= { npcs: this.npcs, cosas: this.cosas, escena: this.escena, sol: this.sol, vecinos: this.vecinos, pos: { x: q.p.x, y: q.p.y, z: q.p.z, r: q.ry } }; this.npcs = []; this.vecinos = []; this.cosas = I.cosas.map(m => ({ ...m, usa: m.paso ? () => m.paso(this) : () => ajustes.subtitulos ? this.ui.dice(m.titulo, m.dice, 7) : this.ui.avisa(m.dice) })); this.dentro = I; this.escena = I.escena; this.sol = I.sol; I.escena.add(this.yo.raiz); for (const p of this.escoltas) I.escena.add(p.raiz); this.j.zona = I; this.pon(...I.inicio); if (viejo) this.cierra(viejo); await this.ui.compila?.(this); this.ui.llega(I.nombre);
    }); this.j.quieto = false; this.pasando = false;
  }
  /** Vuelve a la calle: por donde entraste o por la puerta que se diga. */
  async sale(d) {
    if (this.pasando || !this.dentro) return; this.pasando = true; this.j.quieto = true; await this.ui.funde(async () => { const I = this.dentro, f = this.calle, q = d ? { x: d.p.x, y: d.p.y, z: d.p.z, r: d.ry ?? 0 } : f.pos; this.npcs = [...f.npcs, ...this.npcs]; this.vecinos = [...f.vecinos, ...this.vecinos]; this.cosas = [...f.cosas, ...this.cosas.filter(c => c.enc)]; this.escena = f.escena; this.sol = f.sol; this.calle = this.dentro = null; this.z.escena.add(this.yo.raiz); for (const p of this.escoltas) this.z.escena.add(p.raiz); this.j.zona = this.z; this.pon(q.x, q.z, q.r, q.y); this.cierra(I); this.ui.llega(this.z.d.nombre); }); this.j.quieto = false; this.pasando = false;
  }
  pon(x, z, r, y = 0) { const j = this.j; j.coloca(x, z, r); j.p.y = j.zona.suelo(x, z, Math.max(y, j.zona.terr.y(x, z)) + .4); j.foco.copy(j.p); j.cae0 = j.p.y; j.suelo = true; j.pitch = .16; j.distR = 1.6; }
  cierra(I) { for (const g of I.gente ?? []) g.quita(); I.suelta(); }
  sube() { const j = this.j; j.base = { x: j.p.x, y: j.p.y, z: j.p.z, r: j.rumbo }; this.combate.empuna(false); this.dr.monta(j); }
  mandos(dt) { const j = this.j, k = this.combate, libre = !this.habla && !this.pausado && !j.monta && !j.muerto; k.quiereBloq = libre && raton.der; if (!libre) { this.ti = 0; return; } if (raton.izq) { if (!this.ti) this.fuerte = false; this.ti = (this.ti ?? 0) + dt; if (this.ti > .3 && !this.fuerte) { this.fuerte = true; k.ataca(true); } } else { if (this.ti && !this.fuerte) k.ataca(false); this.ti = 0; } }
  avanza(dt, cam) {
    if (this.dentro) { const I = this.dentro; this.j.avanza(dt, cam); this.actualizaEscolta(dt); this.yo.mira = null; this.yo.anima(dt); for (const g of I.gente ?? []) g.anima(dt); I.avanza(dt, this.j.p); this.alTic?.(dt, cam); return; }
    this.mandos(dt); const j = this.j, cab = j.p.clone(); cab.y += this.yo.yCabeza;
    if (this.habla) { const n = this.habla, a = n.raiz.position, b = j.p, pisa = Math.hypot(b.x - a.x, b.z - a.z) < .25 /* encima el uno del otro no hay dirección: vale la de su cara */, dx = pisa ? Math.sin(n.raiz.rotation.y) : b.x - a.x, dz = pisa ? Math.cos(n.raiz.rotation.y) : b.z - a.z, L = Math.hypot(dx, dz) || 1, alto = n.rinde ? n.yCabeza * .62 : n.yCabeza; j.quieto = true; j.miraA = a; j.avanza(dt, cam); const ob = new THREE.Vector3(a.x + dx / L * 1.75 - dz / L * .75, a.y + alto + .06, a.z + dz / L * 1.75 + dx / L * .75), ve = new THREE.Vector3(a.x + dz / L * .3, a.y + alto - .14, a.z - dx / L * .3), k = this.k = ajustes.reducir ? 1 : Math.min(1, (this.k ?? 0) + dt * 1.8), s = k * k * (3 - 2 * k); cam.position.lerp(ob, s); const f = j.foco.clone().setY(j.foco.y + 1.6).lerp(ve, s); cam.lookAt(f); this.yo.raiz.visible = s < .6; if (cam.fov !== 34) { cam.fov += (34 - cam.fov) * s; cam.updateProjectionMatrix(); } } else { this.k = 0; j.quieto = this.pausado; j.miraA = null; j.avanza(dt, cam); }
    this.yo.mira = null; this.yo.anima(dt); this.actualizaEscolta(dt); this.actualizaRemotos(dt); for (const n of this.npcs) { const q = n.raiz.position.distanceTo(j.p); n.mira = this.habla === n ? cam.position.clone() : q < 9 ? cab : null; if (!n.rinde) { const r = q < .25 ? n.raiz.rotation.y : this.habla === n || q < 4 ? Math.atan2(j.p.x - n.raiz.position.x, j.p.z - n.raiz.position.z) : n.ry; n.raiz.rotation.y += dif(r - n.raiz.rotation.y) * (1 - Math.exp(-3 * dt)); } if (q < 60) n.anima(dt); }
    this.gente.avanza(dt, cam);
    this.combate.avanza(dt); if (this.combate.activo) for (const d of this.drs) if (j.monta !== d && d.p.distanceTo(j.p) < 90) d.alarma(); this.encargo.tic(dt); for (const d of this.drs) if (j.monta !== d) d.avanza(dt, j); this.z.avanza(dt, j.p, cam, 55); this.alTic?.(dt, cam);
  }
  suelta() { this.offRemote?.(); if (this.dentro) { this.npcs = this.calle.npcs; this.vecinos = this.calle.vecinos; this.cierra(this.dentro); this.dentro = null; } for(const group of this.remoteMeshes.values()){group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});} this.remoteMeshes.clear(); this.gente?.quita(); this.encargo?.limpia(); this.combate?.suelta(); for (const p of [this.yo, ...this.npcs, ...this.vecinos, ...this.escoltas]) if (p?.h) p.quita(); this.escoltas = []; const z = this.z; this.escena = null; z.suelta(); }
}
