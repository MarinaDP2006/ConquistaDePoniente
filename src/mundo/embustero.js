// Ivar Lenguaplata: no es de ninguna casa y acude si se le llama. Pelea con dos dagas y con una magia verde que nadie le ha enseñado; cuando parece que cae, el que cae no era él.
// Desde que alguien de la casa Targaryen amansa al Caníbal, es él quien va en su silla: se le puede llamar a pie o a lomos.
import * as THREE from 'three';
import '../personajes/tropas.js';
import { Particulas, ASCUA, POLVO } from '../efectos/particulas.js';
import { CANIBAL } from '../dragones/dragon.js';
import { delAliado } from '../mapa/nido.js';
import { son } from '../cliente/nucleo/audio.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { Persona } from '../personajes/persona.js';
import { MOVIL } from './recorte.js';
export const ALIADO = 'embustero', NOMBRE = 'Ivar';
const azar = (a, b) => a + Math.random() * (b - a), uno = l => l[Math.random() * l.length | 0], VERDE = new THREE.Color('#5dff9a'), HUMO = new THREE.Color('#1d5a3c'), DAGAS = 4.2, V = new THREE.Vector3();
const DICE = {
  llega: ['¿Me llamabas? Estaba traicionando a otro, pero puede esperar.', 'Aquí me tienes. Finge que te alegras.', 'Qué sitio tan lúgubre. Me quedo.'],
  vuela: ['Mira hacia arriba. No, más. Esa sombra soy yo, y la montura también es culpa mía.'],
  pelea: ['Por fin. Empezaba a portarme bien.', 'Tú los de la izquierda. Yo, los que huyan.', 'No los mates a todos. Déjame los feos.'],
  cae: ['¿De verdad creías que ese era yo?', 'Precioso golpe. Lástima de blanco.'],
  gana: ['Ha sido un placer. Para mí, digo.', 'Cuenten a los suyos. Yo no pienso ayudar.'],
  va: ['Me voy antes de cogerte cariño.', 'Llámame cuando vuelvas a meterte en un lío. Mañana, supongo.'],
};
/** En carne y hueso, con el detalle de los ajustes; las copias de humo salen del molde ligero. */
export const encarna = async () => { const p = new Persona(ALIADO); await p.montar({ calidad: ajustes.calidad }); return p; };
/** Humo verde y chispas: con eso entra, sale y engaña. */
export class Magia {
  constructor(escena) { this.q = new Particulas(escena, MOVIL ? 160 : 320); this.l = []; }
  humo(p, n = 26) { for (let i = 0; i < n; i++) { const a = azar(0, 6.28), v = azar(.4, 2); this.q.nace(POLVO, p.x + Math.sin(a) * .3, p.y + azar(.1, 1.7), p.z + Math.cos(a) * .3, Math.sin(a) * v, azar(.2, 1.3), Math.cos(a) * v, azar(.7, 1.4), azar(.6, 1.2), HUMO, p.y); } this.chispa(p, n >> 1, 1); }
  chispa(p, n = 12, alto = 0) { for (let i = 0; i < n; i++) this.q.nace(ASCUA, p.x, p.y + alto, p.z, azar(-2.6, 2.6), azar(-.4, 2.8), azar(-2.6, 2.6), azar(.3, .8), azar(.04, .09), VERDE, p.y - 2); }
  /** Un dardo que busca a su blanco y estalla al llegar. */
  dardo(de, a, alDar) { this.l.push({ p: de.clone(), a, t: 0, alDar }); }
  paso(dt) {
    this.l = this.l.filter(d => { d.t += dt; V.copy(d.a()).sub(d.p); const L = V.length(), v = 21 * dt; if (L <= v || d.t > 2) { this.chispa(d.p, 18); d.alDar(); return false; } d.p.addScaledVector(V, v / L); for (let i = 0; i < 3; i++) this.q.nace(ASCUA, d.p.x + azar(-.06, .06), d.p.y + azar(-.06, .06), d.p.z + azar(-.06, .06), azar(-.5, .5), azar(-.3, .5), azar(-.5, .5), azar(.2, .45), azar(.08, .16), VERDE); return true; }); this.q.paso(dt);
  }
  quita() { this.q.quita(); }
}
export class Embustero {
  constructor(campo) { this.c = campo; this.m = (campo.e.mundo ??= {}); this.falsos = []; if (this.m.aliado) this.llama(this.m.aliado, true).catch(e => console.warn('aliado', e)); }
  get aqui() { return !!(this.s || this.d) && !this.va; }
  dice(k) { this.c.ui.dice(NOMBRE, uno(DICE[k]), 4); }
  /** `como`: 'pie' o 'dragon'. */
  async llama(como = 'pie', callado) {
    const c = this.c; if (this.viene) return; if (como === 'dragon' && !delAliado(c.e)) como = 'pie'; this.viene = true; this.m.aliado = como; this.magia ??= new Magia(c.escena);
    try {
      const p = await encarna(); if (!c.escena) return p.quita(); this.recoge(); if (como === 'dragon') { const d = this.d = c.cria(CANIBAL), av = d.avanza; p.monta = true; c.escena.add(p.raiz); this.jinete = p; d.silla(); d.avanza = (dt, j) => { av.call(d, dt, j); d.coloca({ persona: p }); p.anima(dt); }; d.avanza(0, c.j); d.voz(1.3); c.drs.push(d); }
      else { const j = c.j, q = c.rejilla.alrededor(j.p, 1.8, 4.5, 1)[0] ?? j.p.clone(), s = await c.combate.recluta(ALIADO, 1, q, { persona: p, fija: true, duro: 1.5, nombre: NOMBRE, r: Math.atan2(j.p.x - q.x, j.p.z - q.z) }); if (!s) return; this.s = s; this.hz = 3; this.sz = 5; this.magia.humo(q); son.pasa(); }
      if (!callado) this.dice(como === 'dragon' ? 'vuela' : 'llega');
    } finally { this.viene = false; }
  }
  /** Fuera los cuerpos de ahora mismo, sin despedida. */
  recoge() { const c = this.c, s = this.s, d = this.d; for (const f of [s, ...this.falsos]) if (f) { const l = c.combate.aliados, i = l.indexOf(f); if (i >= 0) l.splice(i, 1); f.pie = false; f.p.quita(); } this.falsos = []; this.s = null; if (d) { c.drs.splice(c.drs.indexOf(d), 1); d.quita(); this.jinete.quita(); this.d = this.jinete = null; } this.va = 0; }
  despide() { this.m.aliado = null; if (!this.aqui) return; this.dice('va'); if (this.d) { this.va = 9; this.d.guarda = this.d.ataque = this.d.apunta = this.d.plan = null; this.d.modo = 'huye'; this.d.voz(); } else { this.magia.humo(this.s.q); son.pasa(); this.recoge(); } }
  /** Se esfuma de donde está y aparece a la espalda de `b`. */
  salta(b) { const s = this.s, r = b.p.raiz.rotation.y; this.magia.humo(s.q, 14); s.q.set(b.q.x - Math.sin(r) * 1.5, b.q.y, b.q.z - Math.cos(r) * 1.5); this.c.z.empuja(s.q); s.q.y = this.c.z.suelo(s.q.x, s.q.z, b.q.y + .4); s.r = s.p.raiz.rotation.y = Math.atan2(b.q.x - s.q.x, b.q.z - s.q.z); s.v.set(0, 0, 0); s.cd = .1; s.objetivo = b; this.magia.humo(s.q, 14); son.pasa(); }
  /** Dos copias que distraen: al primer tajo se deshacen. */
  async copias() { const c = this.c, k = c.combate; for (const q of c.rejilla.alrededor(this.s.q, 1.4, 4, MOVIL ? 1 : 2)) { const f = await k.recluta(ALIADO, 1, q, { fija: true, r: this.s.r }); if (!f) return; f.vida = 1; f.golpe = 1; f.t = 14; this.falsos.push(f); this.magia.humo(q, 12); } }
  avanza(dt) {
    if (!this.magia) return; this.magia.paso(dt); const c = this.c, k = c.combate, duelo = !!k.duelo, d = this.d, s = this.s, hay = k.activo && !duelo;
    if (this.va > 0 && (this.va -= dt) <= 0) return this.recoge(); if (hay && !this.hubo && (s || d)) { this.dice('pelea'); if (s) { this.hz = .4; this.copias().catch(() => {}); } } if (!hay && this.hubo && (s || d) && !duelo) this.dice('gana'); this.hubo = hay;
    if (d && !this.va) { if (duelo) d.guarda = d.ataque = null; else if (c.enGuerra && !this.caza) d.ordena('Sōvēs', c.j); this.caza = c.enGuerra; }
    this.falsos = this.falsos.filter(f => { if (f.pie && hay && (f.t -= dt) > 0) return true; this.magia.humo(f.q, 12); const l = k.aliados, i = l.indexOf(f); if (i >= 0) l.splice(i, 1); f.pie = false; f.p.quita(); return false; });
    if (!s) return; if (!s.pie) { /* el que ha caído era de humo */ this.magia.humo(s.q); s.pie = true; s.vida = s.max * .7; s.cae = s.aturde = 0; s.p.tendido = false; this.dice('cae'); const b = k.cerca(s.q, k.enemigos, 40); if (b) this.salta(b); return; }
    if (!hay) return; this.hz -= dt; this.sz -= dt; const b = s.objetivo?.pie ? s.objetivo : k.cerca(s.q, k.enemigos, 26); if (!b || s.dando || s.aturde > 0) return; const L = s.q.distanceTo(b.q);
    if (this.sz <= 0 && L < 26) { this.sz = azar(8, 12); this.salta(b); b.aturde = Math.max(b.aturde, .9); b.abierto = Math.max(b.abierto, 1.4); return; }
    if (this.hz <= 0 && L > DAGAS && L < 24 && k.recto(s.q, b.q)) { this.hz = azar(1.8, 3); s.r = s.p.raiz.rotation.y = Math.atan2(b.q.x - s.q.x, b.q.z - s.q.z); s.aturde = .55; s.p.golpe('estocada', 1); son.habilidad(); s.p.raiz.updateMatrixWorld(true); this.magia.dardo(s.p.h.RightHand.getWorldPosition(new THREE.Vector3()), () => new THREE.Vector3(b.q.x, b.q.y + 1.2, b.q.z), () => { for (const e of k.enemigos) if (e.pie && e.q.distanceTo(b.q) < 2.4) k.dana(e, e === b ? 24 : 12, s.q, { fuego: true, tiro: true }); son.arde(); }); }
  }
  quita() { this.falsos = []; this.jinete?.quita(); this.magia?.quita(); this.s = this.d = this.magia = null; }
}
