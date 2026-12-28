// El final: qué clase de reinado has montado y qué fue de cada casa.
import { h, boton, abre, cierra, blason, tiempo } from './ui.js';
import { CASAS } from '../datos/casas.js';
import { FICHAS } from '../../personajes/fichas.js';
import { epilogo } from '../nucleo/campana.js';
export function abreEpilogo(e, { alMenu, alCerrar }) {
  const x = epilogo(e); let p; p = abre(h('div.velo.centro.muerte.epilogo', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Final' }, h('div', {}, h('img', { src: blason(e.casa), alt: '' }), h('h2', {}, x.titulo), x.texto.map(t => h('p', {}, t)), h('ul.destinos', {}, x.casas.map(([c, t]) => h('li', { style: { '--casa': CASAS[c].color } }, h('img', { src: blason(c), alt: '' }), h('div', {}, h('b', {}, CASAS[c].nombre), h('span', {}, t))))), h('p.estado', {}, `${FICHAS[e.persona].nombre} tardó ${tiempo(e.tiempo)} en unir Poniente.`), h('div.fila', {}, boton('Seguir en Poniente', () => cierra(p)), boton('Volver al menú', () => { cierra(p); alMenu(); }, { clase: 'boton.fuerte' })))), { alCerrar, nombre: 'epilogo' });
}
