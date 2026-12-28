// Rueda de órdenes en alto valyrio, con la traducción debajo.
import { h, boton, abre, cierra } from './ui.js';
import { VALYRIO } from '../datos/misiones.js';
import { ajustes } from '../nucleo/ajustes.js';
export function abreRueda(nombre, alOrdenar, alCerrar, otros = [], alElegir) { let p; p = abre(h('div.velo.centro.rueda-velo', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Órdenes para ' + nombre }, h('div.rueda', {}, h('div.rueda-nombre', {}, h('strong', {}, nombre), otros.map((t, i) => boton(t, () => { cierra(p); alElegir(i); }, { clase: 'otro-dragon' }))), VALYRIO.map(([o, t], i) => boton([h('b', { lang: 'x-valyrio' }, o), ajustes.traduccion && h('span', {}, `(${t})`)], () => { cierra(p); alOrdenar(o, t); }, { clase: 'orden', style: { '--x': Math.sin(i * 2 * Math.PI / VALYRIO.length).toFixed(3), '--y': (-Math.cos(i * 2 * Math.PI / VALYRIO.length)).toFixed(3) }, ...(i ? {} : { 'data-foco': true }) })))), { alCerrar, nombre: 'rueda' }); }
