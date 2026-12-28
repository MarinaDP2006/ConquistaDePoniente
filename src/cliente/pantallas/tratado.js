// Conquistar hablando: elegir el camino con una casa y sentarse a la mesa con quien la gobierna.
import { h, boton, abre, cierra } from './ui.js';
import { CASAS, RECURSOS, DESEOS } from '../datos/casas.js';
import { RIVALES } from '../datos/rivales.js';
import { eligeVia, voluntad, firma, FIRMA } from '../nucleo/campana.js';
import { murmullo, son } from '../nucleo/audio.js';
import { FICHAS } from '../../personajes/fichas.js';
const VIAS = [['trato', 'Tenderles la mano', 'Les haces un favor, te sientas a su mesa y firmáis. Conservan su nombre, sus tierras y casi todo su orgullo.'], ['miedo', 'Darles miedo', 'Sus torres de vigía arden, el castillo no. Luego llevas un papel y mucha educación.'], ['asalto', 'Tomar el castillo', 'Cuesta 250 de tropas y 120 de materiales. Al final decides qué queda en pie.']];
export function abreVia(e, c, fin) {
  let p; const N = CASAS[c].nombre; p = abre(h('div.velo.centro', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Casa ' + N }, h('div.panel.medio.aviso', {}, h('h2', {}, 'La casa ' + N), h('p', {}, `Quieren ${DESEOS[c][0]}. Temen ${DESEOS[c][1]}. Tú decides por dónde empezar.`), h('div.respuestas', {}, VIAS.map(([v, t, x]) => boton([h('b', {}, t), h('small', {}, x)], () => { cierra(p); fin(eligeVia(e, c, v)); }, { clase: 'respuesta.doble', 'data-via': v })), boton('Pensarlo mejor', () => cierra(p), { clase: 'respuesta.fin' })))));
}
/** Dentro de una conversación ya abierta: tres preguntas y una oferta sobre la mesa. */
export function negocia(e, n, c, ultimatum, { voz, ops, cierraTodo, fin }) {
  const R = RIVALES[c], f = FICHAS[n.id], cinta = (t, hu) => { voz.textContent = t; n.ponHumor(hu, 1); n.di(Math.min(6, 1.1 + t.length * .045)); murmullo(t, f.sexo === 'f' ? 1.75 : 1); }; e.charlas ??= {};
  const ronda = (i, suma) => { if (i >= R.charla.length) { e.charlas[c] = suma; return mesa(); } const [q, l] = R.charla[i]; cinta(q, 'serio'); const s = [...l].sort((a, b) => (a[0].length * 7 + i) % 5 - (b[0].length * 7 + i) % 5); ops.replaceChildren(...s.map(([t, v, r]) => boton(t, () => { cinta(r, v > 15 ? 'sorpresa' : v < 0 ? 'ira' : 'altivez'); ops.replaceChildren(boton('Seguir', () => ronda(i + 1, suma + v), { clase: 'respuesta' })); ops.firstChild.focus(); }, { clase: 'respuesta', 'data-puntos': v }))); ops.firstChild.focus({ preventScroll: true }); };
  const oferta = {}, mesa = () => {
    const charla = ultimatum ? 0 : e.charlas[c] ?? 0, sabe = (e.pistas[c] ?? 0) > 0, barra = h('i'), num = h('output'), det = h('ul.cuentas'); let sello; const firmar = boton(ultimatum ? 'Exigir la rendición' : 'Poner la firma', () => { sello = firma(e, c, { oferta, charla, ultimatum }); if (!sello) return son.no(); cinta(ultimatum ? 'Firmo. Que conste que lo hago por los que duermen detrás de mí.' : R.acepta, ultimatum ? 'miedo' : 'sorpresa'); son.jura(); ops.replaceChildren(boton('Sellar el tratado', () => { cierraTodo(); fin(sello); }, { clase: 'respuesta.jura', 'data-sellar': true })); ops.firstChild.focus(); }, { clase: 'respuesta.jura', 'data-firmar': true });
    const pinta = () => { const v = voluntad(e, c, { oferta, charla, ultimatum }); barra.style.transform = `scaleX(${v.total / 100})`; num.textContent = `${v.total} de ${FIRMA}`; det.replaceChildren(...v.detalle.filter(([t]) => t !== 'Punto de partida').map(([t, x]) => h('li' + (x < 0 ? '.menos' : ''), {}, h('span', {}, t), h('b', {}, (x > 0 ? '+' : '−') + Math.abs(x))))); firmar.setAttribute('aria-disabled', String(v.total < FIRMA)); };
    cinta(ultimatum ? 'He visto el humo desde mi ventana. Di lo que has venido a decir.' : 'Bien. Ya sé cómo hablas. Ahora enséñame cómo pagas.', ultimatum ? 'ira' : 'altivez');
    const filas = Object.entries(RECURSOS).map(([k, t]) => { const max = Math.floor(e.recursos[k] / 10) * 10, tope = Math.min(max, { tropas: 900, influencia: 300 }[k] ?? 600), o = h('output', {}, '0'), i = h('input', { type: 'range', min: 0, max: tope, step: 10, value: 0, 'aria-label': t, 'data-oferta': k, oninput: ev => { oferta[k] = +ev.target.value; if (!oferta[k]) delete oferta[k]; o.textContent = ev.target.value; pinta(); } }); return h('label.oferta', {}, h('span', {}, t, sabe && (R.gusta[k] ?? .6) > 1 && h('small', {}, ' le interesa')), i, o); });
    ops.replaceChildren(h('div.mesa', {}, h('div.voluntad', {}, h('span', {}, 'Voluntad'), h('div.canal', { role: 'meter', 'aria-label': 'Voluntad de firmar' }, barra, h('b.umbral')), num), det, filas), firmar, boton('Volver con una oferta mejor', () => { cierraTodo(); }, { clase: 'respuesta.fin' })); pinta(); ops.querySelector('input').focus({ preventScroll: true });
  };
  if (ultimatum || e.charlas[c] != null) mesa(); else ronda(0, 0);
}
