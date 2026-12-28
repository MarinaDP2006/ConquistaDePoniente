// Conversaciones resilientes: una ficha incompleta nunca debe tumbar la escena.
import { h, boton } from './ui.js';
import { PREGUNTAS, VOCES } from '../datos/voces.js';
import { murmullo } from '../nucleo/audio.js';
import { FICHAS } from '../../personajes/fichas.js';

const FRASE = ['serio', 'No tengo mucho que añadir. Pregunta por el camino o vuelve más tarde.'];
const normaliza = x => Array.isArray(x) && x.length >= 2 && typeof x[1] === 'string' ? x : FRASE;
const ficha = persona => FICHAS[persona?.id] ?? { nombre: persona?.nombre ?? 'Habitante de Poniente', sexo: 'm' };
const habla = (persona, voz, texto, gesto) => {
  const [humor, frase] = normaliza(texto);
  voz.textContent = frase;
  try { persona?.ponHumor?.(humor, 1); persona?.di?.(Math.min(6, 1.1 + frase.length * .045)); murmullo(frase, ficha(persona).sexo === 'f' ? 1.75 : persona?.id === 'robin' ? 2 : 1); if (gesto) persona?.haceGesto?.(gesto); }
  catch (error) { console.warn('La voz o el gesto del personaje no está disponible:', error); }
};
const errorVisible = (voz, error) => { console.error('Error en una opción de diálogo:', error); voz.textContent = 'La conversación se ha interrumpido. Puedes continuar o despedirte.'; };

export function conversa(persona, { cierre = 'Despedirse', alCerrar = () => {}, extra = [], frase, primera = true } = {}) {
  const id = persona?.id, v = VOCES[id] ?? {}, f = ficha(persona), dicho = new Set(), voz = h('p.frase', { 'aria-live': 'polite' }), ops = h('div.respuestas');
  const dice = (texto, gesto) => habla(persona, voz, texto, gesto);
  const pregunta = (k, t) => { dicho.add(k); dice(v[k] ?? FRASE, ({ quien: 'saluda', quiero: 'explica', lucho: 'niega' })[k]); pinta(); };
  const ejecuta = e => { try { if (typeof e?.f === 'function') e.f(dice, pinta); else dice(FRASE); } catch (error) { errorVisible(voz, error); } };
  const pinta = () => ops.replaceChildren(
    ...PREGUNTAS.map(([k, t]) => boton(t, () => pregunta(k, t), { clase: 'respuesta' + (dicho.has(k) ? '.dicha' : '') })),
    ...extra.filter(e => e && typeof e.t === 'string').map(e => boton(e.t, () => ejecuta(e), { clase: 'respuesta' + (e.clase ? '.' + e.clase : '') })),
    boton(cierre, () => { try { alCerrar?.(); } catch (error) { console.error(error); } }, { clase: 'respuesta.fin' })
  );
  pinta(); if (primera) dice(frase ?? v.llega ?? FRASE, 'saluda');
  return { nodo: h('section.dialogo', { 'aria-label': 'Conversación con ' + f.nombre }, h('div.quien', {}, h('span.nombre', {}, f.nombre)), voz, ops), dice, pinta };
}

/** Charla con habitantes, guardias y personajes secundarios. */
export function platica({ persona, nombre, frase, ops = () => [], alCerrar = () => {} }) {
  const f = ficha(persona), voz = h('p.frase', { 'aria-live': 'polite' }), l = h('div.respuestas'), dicho = new Set(); let luego = [];
  const dice = (texto, gesto) => habla(persona, voz, texto, gesto);
  const pinta = () => {
    let opciones = [];
    try { opciones = [...luego, ...(typeof ops === 'function' ? ops(dice, alCerrar) : [])]; }
    catch (error) { errorVisible(voz, error); opciones = []; }
    l.replaceChildren(...opciones.filter(o => o && typeof o.t === 'string').map(o => boton([o.t, o.nota && h('small', {}, o.nota)], () => {
      try { dicho.add(o.t); if (typeof o.f === 'function') o.f(); else dice(FRASE); luego = Array.isArray(o.luego) ? o.luego : []; pinta(); l.querySelector('button')?.focus({ preventScroll: true }); }
      catch (error) { errorVisible(voz, error); }
    }, { clase: 'respuesta' + (dicho.has(o.t) ? '.dicha' : '') + (o.nota ? '.doble' : ''), 'aria-disabled': String(!!o.no) })), boton('Seguir tu camino', () => alCerrar?.(), { clase: 'respuesta.fin' }));
  };
  return { nodo: h('section.dialogo', { 'aria-label': 'Conversación con ' + (nombre ?? f.nombre) }, h('div.quien', {}, h('span.nombre', {}, nombre ?? f.nombre)), voz, l), va() { dice(frase ?? FRASE); pinta(); l.querySelector('button')?.focus({ preventScroll: true }); } };
}

/** Escena de misión: frases seguidas y, al final, lo que decides. */
export function escena({ persona, nombre, frases = [], ops = [], narra, fin = 'Ahora no', puede = () => true, falta = () => '', alElegir = () => {}, alCerrar = () => {} }) {
  const f = persona && ficha(persona), voz = h('p.frase', { 'aria-live': 'polite' }), l = h('div.respuestas'); let i = 0;
  const dice = (hu, t) => { habla(persona, voz, [hu, t]); }, foco = () => l.querySelector('button')?.focus({ preventScroll: true });
  const elige = () => { l.replaceChildren(...ops.map(o => { const no = o.pide && !puede(o.pide); return boton([o.t, (o.nota || no) && h('small', {}, no ? `Te falta ${falta(o.pide)}` : o.nota)], () => { try { if (no) return; if (!o.r) return alElegir(o); dice('serio', o.r); l.replaceChildren(boton('Continuar', () => alElegir(o), { clase: 'respuesta', 'data-seguir': true })); foco(); } catch (error) { errorVisible(voz, error); } }, { clase: 'respuesta' + (o.nota || no ? '.doble' : ''), 'aria-disabled': String(!!no), 'data-op': true }); }), boton(fin, alCerrar, { clase: 'respuesta.fin' })); foco(); };
  const va = () => { if (i >= frases.length) return elige(); dice(...(frases[i++] ?? FRASE)); if (i < frases.length) { l.replaceChildren(boton('Continuar', va, { clase: 'respuesta', 'data-seguir': true })); foco(); } else elige(); };
  return { nodo: h('section.dialogo', { 'aria-label': nombre ? 'Conversación con ' + nombre : 'Decisión' }, h('div.quien', {}, h('span.nombre', {}, nombre ?? (narra ? 'Tú decides' : ''))), voz, l), voz, ops: l, va };
}
