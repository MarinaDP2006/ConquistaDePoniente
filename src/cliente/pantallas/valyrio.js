// Rueda de órdenes en alto valyrio, con la traducción debajo.
import { h, boton, abre, cierra } from './ui.js';
import { VALYRIO } from '../datos/misiones.js';
import { ajustes } from '../nucleo/ajustes.js';
export function abreRueda(nombre, alOrdenar, alCerrar) { let p; p = abre(h('div.velo.centro.rueda-velo', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Órdenes para ' + nombre }, h('div.rueda', {}, h('strong.rueda-nombre', {}, nombre), VALYRIO.map(([o, t], i) => boton([h('b', { lang: 'x-valyrio' }, o), ajustes.traduccion && h('span', {}, `(${t})`)], () => { cierra(p); alOrdenar(o, t); }, { clase: 'orden', style: { '--a': i * 60 + 'deg' }, ...(i ? {} : { 'data-foco': true }) })))), { alCerrar, nombre: 'rueda' }); }
