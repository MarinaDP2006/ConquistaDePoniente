// Conversación: la persona delante, su frase y lo que tú contestas.
import { h, boton } from './ui.js';
import { PREGUNTAS, VOCES } from '../datos/voces.js';
import { murmullo } from '../nucleo/audio.js';
import { FICHAS } from '../../personajes/fichas.js';
export function conversa(persona, { cierre, alCerrar, extra = [], frase, primera = true }) {
  const id = persona.id, v = VOCES[id], f = FICHAS[id], dicho = new Set(), voz = h('p.frase', { 'aria-live': 'polite' }), ops = h('div.respuestas');
  const dice = ([humor, t], gesto) => { voz.textContent = t; persona.ponHumor(humor, 1); persona.di(Math.min(6, 1.1 + t.length * .045)); murmullo(t, f.sexo === 'f' ? 1.75 : id === 'robin' ? 2 : 1); if (gesto) persona.haceGesto(gesto); };
  const pinta = () => { ops.replaceChildren(...PREGUNTAS.map(([k, t]) => boton(t, () => { dicho.add(k); dice(v[k], { quien: 'saluda', quiero: 'explica', lucho: 'niega' }[k]); pinta(); }, { clase: 'respuesta' + (dicho.has(k) ? '.dicha' : '') })), ...extra.map(e => boton(e.t, () => e.f(dice, pinta), { clase: 'respuesta' + (e.clase ? '.' + e.clase : '') })), boton(cierre, alCerrar, { clase: 'respuesta.fin' })); };
  pinta(); if (primera) dice(frase ?? v.llega, 'saluda'); return { nodo: h('section.dialogo', { 'aria-label': 'Conversación con ' + f.nombre }, h('div.quien', {}, h('span.nombre', {}, f.nombre)), voz, ops), dice, pinta };
}
