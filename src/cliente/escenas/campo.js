// La zona jugable: tú, los tuyos, tu dragón si lo tienes, quien vive allí y lo que manda la misión.
import { puebla } from '../../mundo/moradores.js';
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
import { Hojas } from '../../mundo/umbral.js';
import { Paseantes } from '../../mundo/paseantes.js';
import { Enseres } from '../../mundo/enseres.js';
import { Corral } from '../../mundo/corral.js';
import { levanta, posaderos } from '../../dragones/guarida.js';
import { OCIO } from '../../mundo/rutina.js';
import { recluta } from '../../personajes/tropas.js';
import { Escolta } from '../../mundo/acompana.js';
import { debeLlevarEscolta } from '../../mundo/escolta.js';
import { ajustes } from '../nucleo/ajustes.js';
import { raton } from '../nucleo/entrada.js';
import { nivel, GANADA } from '../nucleo/campana.js';
import { son } from '../nucleo/audio.js';
import { Encargo } from './encargo.js';
import { Hueste } from '../../mundo/hueste.js';
import { creaTransporte } from '../../mundo/monturas.js';
import { Frentes, parte } from '../../mapa/frentes.js';
import { Gente } from '../../mundo/gente.js';
const S = Math.sin, C = Math.cos, V = new THREE.Vector3(), dif = a => Math.atan2(S(a), C(a));
export class Campo {
  constructor(estado) { this.e = estado; this.npcs = []; this.cosas = []; this.vecinos = []; this.drs = []; this.habla = null; this.tropa = 'ataca'; }
  get nivel() { return nivel(this.e); }
  async carga(r, ui, avance) {
    const e = this.e, z = this.z = new Zona(e.zona); this.ui = ui; z.abre = (id, d, o) => { z.guaridas = (id === 'rocadragon' ? levanta : posaderos)(z, o, Object.keys(DRAGONES)); z.claros = z.guaridas.flatMap(g => [{ centro: [g.centro.x, g.centro.z, g.medidas.ancho * 1.4] }, { centro: [g.plataforma.p.x, g.plataforma.p.z, g.plataforma.r] }]); o.indexa(); return abrePuertas(id, d, o); }; await z.carga(r, { ...ajustes }, avance); this.escena = z.escena; this.sol = z.cielo.sol; const [ix, iz, ir] = z.d.inicio, gente = [e.persona, ...CASAS[e.casa].orden.filter(p => p !== e.persona)]; const enCasa = z.d.casa === e.casa, sede = CASAS[e.casa].base === e.zona;
    const pasa = e.mundo?.pasajero; for (const [i, id] of (enCasa ? gente : gente.filter((p, i) => !i || p === pasa)).entries()) { avance(.8 + i * .05, i ? 'Avisando a los tuyos' : 'Ciñendo la capa'); await new Promise(r => setTimeout(r)); const p = new Persona(id); await p.montar({ calidad: ajustes.calidad }); z.escena.add(p.raiz); if (i) { const [x, k, ry] = z.d.gente?.[i - 1] ?? [ix + 2.2, iz + 1, ir]; p.raiz.position.set(x, 0, k); z.empuja(p.raiz.position.setY(z.terr.y(x, k))); p.raiz.position.y = z.suelo(p.raiz.position.x, p.raiz.position.z, z.terr.y(x, k) + .5); p.ry = p.raiz.rotation.y = ry; p.oc = { l: OCIO[id] ?? OCIO.x, i: 0, t: 6 + i * 5 }; p.rasgo = (i * .381966) % 1; this.npcs.push(p); } else this.yo = p; }
    this.j = new Jugador(this.yo, z, e); this.j.cuerpos = (p, dt) => this.cuerpos(p, dt); if (e.pos?.zona === e.zona) { this.j.coloca(e.pos.x, e.pos.z, e.pos.r); this.j.p.y = z.suelo(e.pos.x, e.pos.z, e.pos.y + .3); this.j.foco.copy(this.j.p); } else this.j.coloca(ix, iz, ir); z.obra.indexa();
    this.transporte = await creaTransporte(this, ix, iz, ir);
    this.rejilla = new Rejilla(z); this.combate = new Combate(this); this.encargo = new Encargo(this, ui); this.cosas.push(...z.miradas.filter(m => m.pieza !== 'cripta').map(m => ({ ...m, mirada: true, usa: () => ajustes.subtitulos ? ui.dice(m.titulo, m.dice, 7) : ui.avisa(m.dice) }))); this.cosas.push(...z.guaridas.filter(g => g.cartel).map(g => ({ p: g.cartel, r: 3, mirada: true, txt: 'Mirar: ' + g.titulo, usa: () => ajustes.subtitulos ? ui.dice(g.titulo, g.dice, 7) : ui.avisa(g.dice) }))); { const c = z.miradas.find(m => m.pieza === 'cripta'); if (c) z.puertas.push({ tipo: 'cripta', x: c.p.x, z: c.p.z, y: c.p.y, p: c.p, r: 2.4, ry: Math.atan2(ix - c.p.x, iz - c.p.z), txt: 'Bajar a la cripta', id: e.zona }); } this.gente = new Gente(this);
    const mio = Object.entries(DRAGONES).find(([, x]) => x.jinete === e.persona); if (mio) for (const [id] of [mio, ...(sede ? Object.entries(DRAGONES).filter(x => x[0] !== mio[0]) : [])]) { const d = new Companero(id, z, son); d.guarida = z.guaridas.find(g => g.dragon === id); if (d.guarida) d.acuesta(); /* todos en su cama: sale el que se llama */ d.blancos = () => [...this.combate.objetivos.filter(o => !o.roto && o.arde).map(o => o.p.clone().setY(o.p.y + o.alto * .6)), ...this.combate.enemigos.filter(s => s.pie).map(s => s.q.clone().setY(s.q.y + 1))]; d.alcanceFuego = (b, dir) => this.distanciaFuego(b, dir); d.alQuemar = (b, dir, dt, distancia) => this.quema(b, dir, dt, { ...d.llama, alcance:Math.min(d.llama.alcance, distancia / 62) }); d.alGarra = (p, rumbo, montado) => this.combate.garra(p, rumbo, montado ? 19 : 16, montado ? 30 : 36); d.alBloquear = () => this.encargo?.ui?.avisa?.('El dragón encuentra un obstáculo y espera una ruta segura.'); d.alSacudir = (p, r, n, e, dado) => { this.combate.sacude(p, r, n, e, dado); if (dado) for (const o of this.combate.objetivos) if (!o.roto && !o.soloDragon && o.p.distanceTo(p) < r + 3) o.rompe?.(true); }; if (this.drs.length) { d.ang += this.drs.length * 2.1; d.p.y += this.drs.length * 14; } d.avanza(0, this.j); this.drs.push(d); } this.dr = this.drs[0];
    avance(.95, 'Doblando la guardia'); await this.gente.carga(); avance(.98, 'Abriendo las puertas'); this.frentes = new Frentes(this.e); this.frentes.alOir((t, d) => { const x = parte(t, d, this.e); if (x?.mio) this.alParte?.(x.txt); }); await this.combate.acompana(); this.hojas = new Hojas(z.escena, p => this.combate?.oye(p)); this.enseres = new Enseres(this, ui); this.corral = new Corral(this); this.paseo = new Paseantes(this); this.hueste = new Hueste(this); this.paseo.monta().catch(e => console.warn('gentío', e)).then(() => this.hueste.monta()).catch(e => console.warn('hueste', e)); return this;
  }
  /** Primera estructura o terreno en la línea de llama. Se usa para acortar tanto el daño como las partículas visibles. */
  distanciaFuego(b, dir) {
    const maximo = 62;
    for (let d=1; d<=maximo; d+=.8) {
      const x=b.x+dir.x*d, y=b.y+dir.y*d, z=b.z+dir.z*d;
      const suelo=Math.max(this.z.terr.y(x,z),this.z.d.agua??-1e9);
      if (y < suelo + .35 || this.z.obra.dentro(x,z,y)) return Math.max(.5,d-.8);
    }
    return maximo;
  }
  quema(b, dir, dt, k = {}) { const { alcance = 1, cono = 1, dano = 1 } = k; this.combate.quema(b, dir, dt, k); this.gente.quema(b, dir); for (const o of this.combate.objetivos) { if (o.roto || !o.arde) continue; V.copy(o.p); V.y += o.alto * .6; V.sub(b); const L = V.length(); if (L < 62 * alcance && V.divideScalar(L).dot(dir) > 1 - (L < 18 ? .2 : .055) * cono) o.arde(dt * dano); } }
  noche(si) { const z = this.z.cielo, f = this.escena.fog; if (si === !!this.dia) return; const vi = this.z.obra?.vidrios; if (vi) { if (si) { this.vela = vi.emissiveIntensity; vi.emissiveIntensity = 2.4; } else vi.emissiveIntensity = this.vela; } if (si) { this.dia = [z.sol.intensity, z.hemi.intensity, this.escena.environmentIntensity, f.color.clone(), ['alto', 'medio', 'bajo', 'nube', 'sol'].map(k => z.mat.uniforms[k].value.clone())]; z.sol.intensity *= .2; z.sol.color.set('#9db8e6'); z.hemi.intensity *= .34; this.escena.environmentIntensity *= .3; f.color.multiplyScalar(.16); for (const k of ['alto', 'medio', 'bajo', 'nube', 'sol']) z.mat.uniforms[k].value.multiplyScalar(.13); } else { [z.sol.intensity, z.hemi.intensity, this.escena.environmentIntensity] = this.dia; z.sol.color.set(z.c.sol); f.color.copy(this.dia[3]); ['alto', 'medio', 'bajo', 'nube', 'sol'].forEach((k, i) => z.mat.uniforms[k].value.copy(this.dia[4][i])); this.dia = null; } }
  /** Nadie atraviesa a nadie: vecinos, consejeros y dragón posado tienen bulto. Si alguien tapa el único paso, a los tres cuartos de segundo de empujar se aparta de lado. */
  cuerpos(p, dt) {
    if (this.habla) return false; let toca = false; const fuera = (x, z, r) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d >= r) return false; const k = d > 1e-3 ? r / d : 0; if (k) { p.x = x + dx * k; p.z = z + dz * k; } else p.x += r; return true; };
    let pega = null; for (const k of this.dentro ? this.dentro.gente ?? [] : [...this.npcs, ...this.gente.l]) { const q = k.raiz?.position; if (!q || !k.raiz.visible || k.sol || k.tendido || Math.abs(q.y - p.y) > 1.5 || this.pasa?.k === k && this.pasa.t > 0) continue; if (fuera(q.x, q.z, .56)) { pega = k; toca = true; } }
    if (pega) { this.empujon = this.empujado === pega ? (this.empujon ?? 0) + dt : 0; this.empujado = pega; if (this.empujon > .75) { this.pasa = { k: pega, t: 1.2 }; this.empujon = 0; } } else this.empujon = 0; if (this.pasa) this.pasa.t -= dt;
    if (!this.dentro) for (const d of this.drs) { if (d.modo !== 'posado' && d.modo !== 'espera' || d === this.j.monta || Math.hypot(d.p.x - p.x, d.p.z - p.z) > 40) continue; for (const [b, r] of d.d.bultos()) { const y = Math.max(p.y + .15, Math.min(p.y + 1.6, b.y)) - b.y; if (Math.abs(y) < r) toca = fuera(b.x, b.z, Math.sqrt(r * r - y * y) + .4 /* respira y se mece: hay que dejarle el aire */) || toca; } }
    return toca;
  }
  /** Nadie tapa la cámara: quien se cruza a un palmo del ojo deja de dibujarse mientras estorba. */
  /** Quien está a la vista pisa el suelo de verdad, con sus cuestas y sus escalones; de lejos no se nota y no se paga. */
  pisan(cam) { const c = cam?.position ?? this.j.p, f = this.cota_ ??= (x, z, y) => (this.dentro ?? this.z).suelo(x, z, y, .45); for (const p of [this.yo, ...this.npcs, ...this.vecinos, ...this.combate.aliados.map(s => s.p), ...this.combate.enemigos.map(s => s.p)]) if (p?.h) { p.pisa = f; const q = p.raiz.position; p.cercano = Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z) < 18; } }
  despeja(cam) { if (!cam) return; const c = cam.position, t = this.tapan ??= new Set(); for (const p of t) { p.raiz.visible = true; } t.clear(); if (this.habla) return; for (const p of new Set([...this.npcs, ...this.vecinos, ...[...this.combate.aliados, ...this.combate.enemigos].map(s => s.p)])) { const q = p?.raiz?.position; if (q && p !== this.yo && p.raiz.visible && c.y > q.y - .3 && c.y < q.y + 2.3 && Math.hypot(q.x - c.x, q.z - c.z) < 1.05) { p.raiz.visible = false; t.add(p); } } }
  /** Solo quienes están cerca de cámara calculan apoyo real de pies y rodillas sobre el terreno. */
  pisan(cam) {
    const cerca = cam?.position ?? this.j.p;
    const cota = this.cota_ ??= (x, z, y) => (this.dentro ?? this.z).suelo(x, z, y, .45);
    const personas = [
      this.yo, ...this.npcs, ...this.vecinos,
      ...this.combate.aliados.map(s => s.p),
      ...this.combate.enemigos.map(s => s.p)
    ];
    for (const persona of personas) {
      if (!persona?.h || !persona.raiz) continue;
      persona.pisa = cota;
      const p = persona.raiz.position;
      persona.cercano = Math.hypot(p.x - cerca.x, p.y - cerca.y, p.z - cerca.z) < 18;
    }
  }
  /** Lo que tienes al alcance de la tecla de interactuar. */
  cerca() {
    const j = this.j, p = j.p; if (j.monta) { const m = j.monta; if (m.lleva || m.trepa) return null; if (m.tipo === 'barco') return m.enTierra ? { txt: 'Desembarcar', usa: () => { const a = m.baja(j); if (a) this.ui.avisa(a); } } : null; if (m.tipo === 'caballo') return { txt: 'Desmontar del caballo', usa: () => { const a = m.baja(j); if (a) this.ui.avisa(a); } }; return m.enTierra ? { txt: 'Desmontar', usa: () => m.baja(j) } : { txt: 'Aterrizar', usa: () => { const a = m.aterriza(j); if (a) this.encargo.ui.avisa(a); } }; } let m = null, d = 2.7; const lucha = this.combate.activo;
    if (!lucha) for (const n of this.npcs) { const q = n.raiz.position.distanceTo(p); if (q < d) { d = q; m = { p: n.raiz.position, txt: `${n.verbo ?? 'Hablar con'} ${n.nombre ?? FICHAS[n.id].nombre.split(' ')[0]}`, usa: n.usa, persona: n }; } }
    for (const k of this.cosas) { const L = Math.hypot(k.p.x - p.x, k.p.z - p.z), q = k.enc ? L * .12 : L; /* lo que pide la misión va antes que un tablón o un pozo, sea cosa o persona */ if (k.usa && !(m?.persona?.enc && !k.enc) && L < k.r && q < Math.max(d, k.r > 2.7 && !m?.enc ? k.r : 0) && Math.abs(k.p.y - p.y) < 3) { d = q; m = { p: k.p, txt: k.txt, usa: k.usa, enc: k.enc }; } }
    if (!m && !lucha && !this.refriega && !this.dentro) for (const k of [...this.z.puertas, ...(this.z.puertas.techos ?? [])]) { const q = Math.hypot(k.p.x - p.x, k.p.z - p.z); if (q < k.r && q < d && Math.abs(k.y - p.y) < 2) { d = q; m = { p: k.p, txt: k.txt, usa: () => this.entra(k) }; } } if (this.dentro) return m;
    if (!m && !lucha && !this.dentro && this.transporte) { const q = Math.hypot(this.transporte.p.x - p.x, this.transporte.p.z - p.z); if (q < this.transporte.radio) m = { p:this.transporte.p, txt:this.transporte.tipo === 'barco' ? 'Subir al barco' : 'Montar a caballo', usa:() => { const a=this.transporte.monta(j); if(a) this.ui.avisa(a); } }; }
    if (!m && !lucha && this.dr?.modo === 'posado' && Math.hypot(this.dr.p.x - p.x, this.dr.p.z - p.z) < 8.5 && Math.abs(this.dr.p.y - p.y) < 14) m = !this.dr.plan ? { txt: 'Montar a ' + this.dr.d.d.nombre, usa: () => this.sube() } : this.dr.plan[0].a === 'duerme' ? { txt: 'Despertar a ' + this.dr.d.d.nombre, usa: () => this.dr.despierta() } : null; if (!m && !lucha) m = this.gente.cerca(p) ?? this.paseo?.cerca(p) ?? null; return m;
  }
  /** Cruza una puerta: se levanta lo de dentro, se guarda lo de fuera y se cambia de escena. */
  async entra(q) {
    if (this.pasando || this.j.monta || this.j.muerto) return; if (this.combate.activo || this.refriega) return this.ui.avisa('Con enemigos encima no se entra en casa de nadie.'); this.pasando = true; this.j.quieto = true;
    if (!this.dentro && this.hojas) { this.j.rumbo = q.ry + Math.PI; await Promise.race([this.hojas.mueve(q), new Promise(r => setTimeout(r, 1400))]); }
    await this.ui.funde(async () => {
      const I = await new Interior(q, this.z).monta(ajustes), viejo = this.dentro; for (const [x, z, r] of I.guardias) { if (this.z.d.casa === 'trono') break; const g = await recluta('guardia-' + this.z.d.casa); g.raiz.position.set(x, 0, z); g.raiz.rotation.y = r; I.escena.add(g.raiz); (I.gente ??= []).push(g); I.o.chocaC(x, z, .4, 0, 1.8); } await puebla(I); I.o.indexa(); if (!this.z) return I.suelta();
      this.calle ??= { npcs: this.npcs, cosas: this.cosas, escena: this.escena, sol: this.sol, vecinos: this.vecinos, pos: { x: q.p.x, y: q.p.y, z: q.p.z, r: q.ry } }; this.npcs = []; this.vecinos = []; this.cosas = I.cosas.map(m => ({ ...m, usa: m.paso ? () => m.paso(this) : () => ajustes.subtitulos ? this.ui.dice(m.titulo, m.dice, 7) : this.ui.avisa(m.dice) })); this.dentro = I; this.escena = I.escena; this.sol = I.sol; I.escena.add(this.yo.raiz); this.j.zona = I; this.pon(...I.inicio); if (viejo) this.cierra(viejo); if (debeLlevarEscolta(this.e.persona, FICHAS[this.e.persona])) { I.escolta = new Escolta(this.e.casa, I.escena, { suelo: (x, z, y) => I.suelo(x, z, y), empuja: p => I.empuja(p) }); await I.escolta.llega(this.j.p, this.j.rumbo, .9); } await this.ui.compila?.(this); this.ui.llega(I.nombre);
    }); this.j.quieto = false; this.pasando = false;
  }
  /** Vuelve a la calle: por donde entraste o por la puerta que se diga. */
  async sale(d) {
    if (this.pasando || !this.dentro) return; this.pasando = true; this.j.quieto = true; const P = !d && this.dentro.portal; if (P) { son.puerta('abre', 'madera'); this.j.rumbo = 0; await Promise.race([P.abre(), new Promise(r => setTimeout(r, 1300))]); } await this.ui.funde(async () => { const I = this.dentro, f = this.calle, q = d ? { x: d.p.x, y: d.p.y, z: d.p.z, r: d.ry ?? 0 } : f.pos; this.npcs = [...f.npcs, ...this.npcs]; this.vecinos = [...f.vecinos, ...this.vecinos]; this.cosas = [...f.cosas, ...this.cosas.filter(c => c.enc)]; this.escena = f.escena; this.sol = f.sol; this.calle = this.dentro = null; this.z.escena.add(this.yo.raiz); this.j.zona = this.z; this.pon(q.x, q.z, q.r, q.y); this.cierra(I); this.ui.llega(this.z.d.nombre); }); this.hojas?.cierra(); this.j.quieto = false; this.pasando = false;
  }
  pon(x, z, r, y = 0) { const j = this.j; j.coloca(x, z, r); j.p.y = j.zona.suelo(x, z, Math.max(y, j.zona.terr.y(x, z)) + .4); j.foco.copy(j.p); j.cae0 = j.p.y; j.suelo = true; j.pitch = .16; j.distR = 1.6; }
  cierra(I) { I.escolta?.quita(); for (const g of I.gente ?? []) g.quita(); I.suelta(); }
  sube() { const j = this.j; j.base = { x: j.p.x, y: j.p.y, z: j.p.z, r: j.rumbo }; this.combate.empuna(false); son.cuero(); this.dr.estorba ??= (x, z, L, r) => [...this.npcs, ...this.gente.l, ...this.combate.aliados.map(s => s.p)].some(k => { const q = k.raiz?.position; if (!q || !k.raiz.visible || k.tendido) return false; const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz); return d < Math.abs(L) + 1.6 && (dx * Math.sin(r) + dz * Math.cos(r)) * Math.sign(L) > d * .55; }); this.dr.monta(j); }
  mandos(dt) { const j = this.j, k = this.combate, libre = !this.habla && !this.pausado && !j.monta && !j.muerto; k.quiereBloq = libre && raton.der; if (!libre) { this.ti = 0; return; } if (raton.izq) { if (!this.ti) this.fuerte = false; this.ti = (this.ti ?? 0) + dt; if (this.ti > .3 && !this.fuerte) { this.fuerte = true; k.ataca(true); } } else { if (this.ti && !this.fuerte) k.ataca(false); this.ti = 0; } }
  avanza(dt, cam) {
    if (this.dentro) { const I = this.dentro; son.llama(0); son.aire(0); this.j.avanza(dt, cam); this.yo.mira = null; this.yo.anima(dt); for (const g of I.gente ?? []) g.anima(dt); I.escolta?.avanza(dt, this.j.p, this.j.rumbo, this.yo.vel); I.avanza(dt, this.j.p); this.sigueFuera(dt); this.alTic?.(dt, cam); return; }
    if (this.combate.lenta > 0) { this.combate.lenta -= dt; dt *= .35; } /* el último en caer, cae despacio */ this.mandos(dt); const j = this.j, cab = j.p.clone(); cab.y += this.yo.yCabeza;
    if (this.habla) { const n = this.habla, a = n.raiz.position, b = j.p, pisa = Math.hypot(b.x - a.x, b.z - a.z) < .25 /* encima el uno del otro no hay dirección: vale la de su cara */, dx = pisa ? Math.sin(n.raiz.rotation.y) : b.x - a.x, dz = pisa ? Math.cos(n.raiz.rotation.y) : b.z - a.z, L = Math.hypot(dx, dz) || 1, alto = n.rinde ? n.yCabeza * .62 : n.yCabeza; j.quieto = true; j.miraA = a; j.avanza(dt, cam); const ob = new THREE.Vector3(a.x + dx / L * 1.75 - dz / L * .75, a.y + alto + .06, a.z + dz / L * 1.75 + dx / L * .75), ve = new THREE.Vector3(a.x + dz / L * .3, a.y + alto - .14, a.z - dx / L * .3), k = this.k = ajustes.reducir ? 1 : Math.min(1, (this.k ?? 0) + dt * 1.8), s = k * k * (3 - 2 * k); cam.position.lerp(ob, s); const f = j.foco.clone().setY(j.foco.y + 1.6).lerp(ve, s); cam.lookAt(f); this.yo.raiz.visible = s < .6; if (cam.fov !== 34) { cam.fov += (34 - cam.fov) * s; cam.updateProjectionMatrix(); } } else { this.k = 0; j.quieto = this.pausado; j.miraA = null; j.avanza(dt, cam); }
    this.yo.mira = null; this.yo.anima(dt);  for (const n of this.npcs) { const q = n.raiz.position.distanceTo(j.p); n.mira = this.habla === n ? cam.position.clone() : q < 9 ? cab : null; if (!n.rinde) { const r = q < .25 ? n.raiz.rotation.y : this.habla === n || q < 4 ? Math.atan2(j.p.x - n.raiz.position.x, j.p.z - n.raiz.position.z) : n.ry; n.raiz.rotation.y += dif(r - n.raiz.rotation.y) * (1 - Math.exp(-3 * dt)); } if (n.oc && !n.rinde && !n.enc && n.haz) { n.oc.t -= dt; n.haz(this.habla === n || q < 4 ? null : n.oc.l[n.oc.i]); if (n.oc.t < 0) { n.oc.i = (n.oc.i + 1) % n.oc.l.length; n.oc.t = 9 + Math.random() * 12; } } if (q < 60) n.anima(dt); }
    this.gente.avanza(dt, cam); this.hueste?.avanza(dt); this.hojas?.avanza(dt); this.corral?.avanza(dt); this.paseo?.avanza(dt); this.enseres?.avanza(dt); this.despeja(cam); this.pisan(cam); this.frentes.tic(dt);
    this.combate.avanza(dt); if (this.combate.activo) for (const d of this.drs) if (j.monta !== d && d.p.distanceTo(j.p) < 90) d.alarma(); this.encargo.tic(dt); for (const d of this.drs) if (j.monta !== d) d.avanza(dt, j); son.llama(this.drs.reduce((m, d) => d.fuego.on ? Math.max(m, 1 / (1 + (d.p.distanceTo(j.p) / 45) ** 2)) : m, 0)); son.aire(j.monta && !j.monta.lleva && !j.monta.enTierra ? Math.min(1, .08 + j.monta.vel / 70) : 0); this.z.avanza(dt, j.p, cam, 55); this.alTic?.(dt, cam);
  }
  /** La calle no se para porque entres en una casa: por la ventana se ve. Quien pasea y pace sigue a lo suyo, contigo todavía en la puerta. */
  sigueFuera(dt) { const f = this.calle; if (!f || !this.dentro?.vistas) return; const p = this.j.p, x = p.x, y = p.y, z = p.z; p.set(f.pos.x, f.pos.y, f.pos.z); try { this.hojas?.avanza(dt); this.corral?.avanza(dt); this.paseo?.avanza(dt); for (const n of f.npcs) if (n.raiz.position.distanceTo(p) < 40) n.anima(dt); for (const d of this.drs) d.avanza(dt, this.j); } finally { p.set(x, y, z); } }
  suelta() { this.transporte?.quita(); this.transporte = null; if (this.dentro) { this.npcs = this.calle.npcs; this.vecinos = this.calle.vecinos; this.cierra(this.dentro); this.dentro = null; } this.gente?.quita(); this.hueste?.quita(); this.corral?.quita(); this.paseo?.quita(); this.encargo?.limpia(); this.combate?.suelta(); for (const p of [this.yo, ...this.npcs, ...this.vecinos]) if (p?.h) p.quita(); const z = this.z; this.escena = null; z.suelta(); }
}
