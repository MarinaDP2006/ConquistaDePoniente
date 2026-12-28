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
/** Charla con alguien del lugar: las respuestas cambian según la misión y cómo esté su tierra. `ops(dice, cierra)` da las que tocan ahora. */
export function platica({ persona, nombre, frase, ops, alCerrar }) {
  const f = FICHAS[persona.id], voz = h('p.frase', { 'aria-live': 'polite' }), l = h('div.respuestas'), dicho = new Set(); let luego = [];
  const dice = ([hu, t], gesto) => { voz.textContent = t; persona.ponHumor(hu, 1); persona.di(Math.min(6, 1.1 + t.length * .045)); murmullo(t, f.sexo === 'f' ? 1.75 : 1); if (gesto) persona.haceGesto(gesto); };
  const pinta = () => l.replaceChildren(...[...luego, ...ops(dice, alCerrar)].map(o => boton([o.t, o.nota && h('small', {}, o.nota)], () => { dicho.add(o.t); o.f(); luego = o.luego ?? []; pinta(); l.querySelector('button')?.focus({ preventScroll: true }); }, { clase: 'respuesta' + (dicho.has(o.t) ? '.dicha' : '') + (o.nota ? '.doble' : ''), 'aria-disabled': String(!!o.no) })), boton('Seguir tu camino', alCerrar, { clase: 'respuesta.fin' }));
  return { nodo: h('section.dialogo', { 'aria-label': 'Conversación con ' + nombre }, h('div.quien', {}, h('span.nombre', {}, nombre)), voz, l), va() { dice(frase); pinta(); l.querySelector('button')?.focus({ preventScroll: true }); } };
}
/** Escena de misión: frases seguidas y, al final, lo que decides. Con `narra`, no hay nadie delante. */
export function escena({ persona, nombre, frases, ops, narra, fin = 'Ahora no', puede, falta, alElegir, alCerrar }) {
  const f = persona && FICHAS[persona.id], voz = h('p.frase', { 'aria-live': 'polite' }), l = h('div.respuestas'); let i = 0;
  const dice = (hu, t) => { voz.textContent = t; if (!persona) return; persona.ponHumor(hu, 1); persona.di(Math.min(6, 1.1 + t.length * .045)); murmullo(t, f.sexo === 'f' ? 1.75 : 1); }, foco = () => l.querySelector('button')?.focus({ preventScroll: true });
  const elige = () => { l.replaceChildren(...ops.map(o => { const no = o.pide && !puede(o.pide); return boton([o.t, (o.nota || no) && h('small', {}, no ? `Te falta ${falta(o.pide)}` : o.nota)], () => { if (!o.r) return alElegir(o); dice('serio', o.r); l.replaceChildren(boton('Continuar', () => alElegir(o), { clase: 'respuesta', 'data-seguir': true })); foco(); }, { clase: 'respuesta' + (o.nota || no ? '.doble' : ''), 'aria-disabled': String(!!no), 'data-op': true }); }), boton(fin, alCerrar, { clase: 'respuesta.fin' })); foco(); };
  const va = () => { dice(...frases[i++]); if (i < frases.length) { l.replaceChildren(boton('Continuar', va, { clase: 'respuesta', 'data-seguir': true })); foco(); } else elige(); };
  return { nodo: h('section.dialogo', { 'aria-label': nombre ? 'Conversación con ' + nombre : 'Decisión' }, h('div.quien', {}, h('span.nombre', {}, nombre ?? (narra ? 'Tú decides' : ''))), voz, l), voz, ops: l, va };
}
