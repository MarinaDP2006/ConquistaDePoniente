// Diario: la conquista, los encargos de la casa y las tareas libres. Lo que sigas aparece en pantalla.
import { h, boton, abre, cierra } from './ui.js';
import { CASAS, ORDEN } from '../datos/casas.js';
import { mision, hecha, abierta, indice, todas, lista, lugarDe, cronicasDe, perdida } from '../nucleo/campana.js';
export function abreDiario(e, { alSeguir, alCerrar }) {
  let sel = e.seguida, p; const lis = h('nav.indice', { 'aria-label': 'Misiones' }), hoja = h('article.hoja');
  const item = m => boton([h('span', {}, m.nombre), h('small', {}, hecha(e, m.id) ? 'Cumplida' : e.seguida === m.id ? 'Siguiendo' : abierta(e, m.id) ? '' : 'Más adelante')], () => { sel = m.id; pinta(); }, { clase: 'entrada', 'data-mision': m.id, 'aria-current': String(sel === m.id), ...(sel === m.id ? { 'data-foco': true } : {}) });
  /** Por región: lo contado y el capítulo que toca. Lo demás, cuando llegue. */
  const cronicas = l => { if (!hecha(e, 'p3')) return []; const casas = [e.casa, ...ORDEN.filter(c => c !== e.casa)]; return [h('h3', {}, 'Crónicas de los reinos'), ...casas.flatMap(c => { const ids = cronicasDe(c), n = ids.filter(i => hecha(e, i)).length, v = ids.filter(i => hecha(e, i) || abierta(e, i)); return [h('h4', {}, h('span', {}, CASAS[c].nombre), h('small', {}, v.length === n && ids.some(i => perdida(e, i)) ? 'Perdidas' : `${n} de 6`)), ...v.map(i => item(l.find(m => m.id === i)))]; })]; };
  const pinta = () => {
    const l = todas(e).map(id => ({ ...mision(e, id), id })), de = k => l.filter(m => m.id[0] === k).map(item), m = mision(e, sel), fin = hecha(e, sel), ab = abierta(e, sel), n = fin ? 99 : indice(e, sel), fs = m.fases.map((f, i) => [f, i]).filter(([f, i]) => f.txt && (i <= n || !m.conquista)), pr = lista(m.premio ?? {});
    lis.replaceChildren(h('h3', {}, 'La conquista'), ...de('p'), h('h3', {}, `Encargos de la casa ${CASAS[e.casa].nombre}`), ...de('s'), ...cronicas(l), h('h3', {}, 'Tareas libres'), ...de('t')); const f = m.fases[n];
    hoja.replaceChildren(...[h('h2', {}, m.nombre), h('p.lema-mision', {}, m.texto), ab && h('ul.pasos', {}, fs.map(([f, i]) => h('li' + (i < n ? '.hecho' : ''), {}, f.txt))), h('dl', {}, f?.l && ab ? [h('dt', {}, 'Lugar'), h('dd', {}, lugarDe(f.l).nombre)] : null, pr ? [h('dt', {}, 'Recompensa'), h('dd', {}, pr)] : null), fin ? h('p.estado', {}, 'Cumplida. La casa toma nota.') : !ab ? h('p.estado', {}, 'Termina antes lo que tienes entre manos.') : e.seguida === sel ? h('p.estado', {}, 'Es lo que estás siguiendo ahora.') : boton('Seguir', () => { alSeguir(sel); pinta(); }, { clase: 'boton.fuerte', 'data-seguir-mision': sel })].filter(Boolean));
  };
  pinta(); p = abre(h('div.velo.centro', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Diario de misiones' }, h('div.panel.grande.diario', {}, h('header', {}, h('h2', {}, 'Diario')), h('div.dos', {}, lis, hoja), h('footer', {}, boton('Cerrar', () => cierra(p))))), { alCerrar, nombre: 'diario' });
}
