// En pantalla mientras juegas: brújula fina, objetivo de una línea, vida, aguante y habilidad. Nada más.
import * as THREE from 'three';
import { h, raiz, blason } from './ui.js';
import { ajustes } from '../nucleo/ajustes.js';
import { nombreTecla } from '../nucleo/entrada.js';
import { VOCES } from '../datos/voces.js';
import { CASAS } from '../datos/casas.js';
import { FICHAS } from '../../personajes/fichas.js';
import { objetivo } from './diario.js';
const V = new THREE.Vector3(), RUMBOS = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]];
export class Hud {
  constructor(e) {
    this.e = e; const b = (k, t) => { const i = h('i'); return [h('div.barra.' + k, { role: 'meter', 'aria-label': t, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('span', {}, t), h('div.canal', {}, i)), i]; }, [v, vi] = b('vida', 'Vida'), [a, ai] = b('aguante', 'Aguante'), [ha, hi] = b('habil', VOCES[e.persona].habilidad[0]); Object.assign(this, { v, vi, a, ai, ha, hi }); this.obj = h('p.objetivo', { role: 'status' }); this.cinta = h('div.cinta', {}, RUMBOS.map(([t, g]) => { const n = h('span' + (t.length > 1 ? '.menor' : ''), {}, t); n.g = g; return n; })); this.pista = h('div.pista', { hidden: true }); this.sub = h('p.subtitulo', { hidden: true, 'aria-live': 'polite' }); this.orden = h('div.orden-dicha', { hidden: true, 'aria-live': 'polite' }); this.nombres = h('div.nombres'); this.consejo = h('p.consejo', { hidden: true });
    this.n = h('div.hud', {}, h('div.arriba', {}, this.obj), h('div.brujula', { 'aria-hidden': 'true' }, this.cinta, h('b.aguja')), h('div.estado-propio', {}, h('img', { src: blason(e.casa), alt: 'Casa ' + CASAS[e.casa].nombre }), h('div', {}, v, a, ha)), this.nombres, this.pista, this.consejo, this.sub, this.orden); raiz.prepend(this.n); this.marcas = new Map(); this.refresca();
  }
  refresca() { const o = objetivo(this.e); if (this.obj.textContent !== o) { this.obj.textContent = o; this.obj.hidden = !o; } this.n.classList.toggle('sin-hud', !ajustes.hud); }
  dice(quien, t, s = 4.5) { if (!ajustes.subtitulos) return; this.sub.hidden = false; this.sub.replaceChildren(quien && h('b', {}, quien + ': '), t); clearTimeout(this.ts); this.ts = setTimeout(() => { this.sub.hidden = true; }, s * 1000); }
  valyrio(o, t) { this.orden.hidden = false; this.orden.replaceChildren(h('b', { lang: 'x-valyrio' }, o), ajustes.traduccion ? h('span', {}, `(${t})`) : ''); clearTimeout(this.to); this.to = setTimeout(() => { this.orden.hidden = true; }, 2600); }
  aconseja(t, s = 7) { if (!ajustes.consejos) return; this.consejo.hidden = false; this.consejo.textContent = t; clearTimeout(this.tc); this.tc = setTimeout(() => { this.consejo.hidden = true; }, s * 1000); }
  tic(c, cam) {
    const e = this.e, j = c.j, w = (i, x) => { const q = x.toFixed(1); if (i.q !== q) { i.q = q; i.style.transform = `scaleX(${x / 100})`; i.parentNode.parentNode.setAttribute('aria-valuenow', Math.round(x)); } }; w(this.vi, e.vida); w(this.ai, e.aguante); w(this.hi, 100 - j.enfria / 45 * 100); this.a.classList.toggle('bajo', j.agotado); this.v.classList.toggle('bajo', e.vida < 30); this.ha.classList.toggle('activa', j.impulso > 0);
    const br = Math.atan2(Math.sin(j.yaw), -Math.cos(j.yaw)) * 57.2958, pon = (n, g) => { let d = ((g - br + 540) % 360) - 180; if (d < -180) d += 360; const vis = Math.abs(d) < 75; n.style.opacity = vis ? 1 - Math.abs(d) / 90 : 0; n.style.transform = `translateX(${d * 2.9}px) translateX(-50%)`; }; for (const n of this.cinta.children) if (n.g != null) pon(n, n.g);
    const pts = [...c.npcs.map(n => [n.id, n.raiz.position, 'gente']), ...c.marcas.map((m, i) => ['m' + i, m.p, 'encargo']), ...(c.dr ? [['dr', c.dr.p, 'dragon']] : [])], hay = new Set(pts.map(p => p[0])); for (const [k, n] of this.marcas) if (!hay.has(k)) { n.remove(); this.marcas.delete(k); } for (const [k, p, t] of pts) { let n = this.marcas.get(k); if (!n) { n = h('i.punto.' + t); this.cinta.append(n); this.marcas.set(k, n); } pon(n, Math.atan2(p.x - j.p.x, -(p.z - j.p.z)) * 57.2958); }
    const near = c.habla ? [] : c.npcs.filter(n => n.raiz.position.distanceTo(j.p) < 14); this.nombres.style.display = near.length ? '' : 'none'; for (const n of c.npcs) { let t = this.nombres.querySelector(`[data-id=${n.id}]`); if (!near.includes(n)) { t?.remove(); continue; } if (!t) this.nombres.append(t = h('div', { 'data-id': n.id }, h('b', {}, FICHAS[n.id].nombre), h('span', {}, 'Casa ' + CASAS[FICHAS[n.id].casa].nombre))); V.copy(n.raiz.position); V.y += n.alto + .28; V.project(cam); t.style.display = V.z < 1 ? '' : 'none'; t.style.transform = `translate(${(V.x + 1) / 2 * innerWidth}px,${(1 - V.y) / 2 * innerHeight}px) translate(-50%,-100%)`; }
    const q = c.habla || c.pausado ? null : c.cerca(), t = q ? q.tipo === 'persona' ? 'Hablar con ' + FICHAS[q.n.id].nombre.split(' ')[0] : 'Revisar' : j.borde ? 'Más allá, el camino sigue sin ti' : ''; if (this.pt !== t) { this.pt = t; this.pista.hidden = !t; this.pista.replaceChildren(q ? h('kbd', {}, nombreTecla(ajustes.teclas.interactuar)) : '', t); }
  }
  quita() { this.n.remove(); clearTimeout(this.ts); clearTimeout(this.to); clearTimeout(this.tc); }
}
