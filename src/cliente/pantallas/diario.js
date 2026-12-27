// Diario: la historia principal y los encargos de la casa. Lo que sigas aparece en pantalla.
import { h, boton, abre, cierra } from './ui.js';
import { PRINCIPAL, SECUNDARIAS } from '../datos/misiones.js';
import { CASAS, RECURSOS } from '../datos/casas.js';
import { NODOS } from '../../mapa/geografia.js';
export const mision = (e, id) => { const p = PRINCIPAL.find(m => m.id === id); if (p) return { ...p, principal: true }; const i = +id.slice(1), s = SECUNDARIAS[e.casa][i]; return s && { id, ...s }; };
export const pasosHechos = (e, id) => id === 'prologo' ? [e.hechos.anda, e.hablados.filter(x => CASAS[e.casa].orden.includes(x)).length >= 2, e.hechos.mapa] : id === 'sangre' ? [!!e.rival, !!e.hechos.investiga] : [];
export const hecha = (e, id) => !!e.hechos['fin-' + id];
export const abierta = (e, id) => { const i = PRINCIPAL.findIndex(m => m.id === id); return i < 1 || hecha(e, PRINCIPAL[i - 1].id); };
export function objetivo(e) { const m = mision(e, e.seguida); if (!m) return ''; if (m.principal) { const i = pasosHechos(e, m.id).findIndex(x => !x); return m.pasos[i < 0 ? 0 : i]; } if (hecha(e, m.id)) return ''; const l = NODOS.find(n => n.id === m.lugar); return e.zona === m.lugar ? `${m.nombre}: revisa los lugares marcados (${e.hechos['n-' + m.id] ?? 0} de 3)` : `${m.nombre}: viaja a ${l.nombre}`; }
export function abreDiario(e, { alSeguir, alCerrar }) {
  let sel = e.seguida, p; const lista = h('nav.indice', { 'aria-label': 'Misiones' }), hoja = h('article.hoja');
  const item = m => boton([h('span', {}, m.nombre), h('small', {}, hecha(e, m.id) ? 'Cumplida' : e.seguida === m.id ? 'Siguiendo' : abierta(e, m.id) ? '' : 'Más adelante')], () => { sel = m.id; pinta(); }, { clase: 'entrada', 'aria-current': String(sel === m.id), ...(sel === m.id ? { 'data-foco': true } : {}) });
  const pinta = () => {
    const s = SECUNDARIAS[e.casa].map((x, i) => ({ ...x, id: 's' + i })); lista.replaceChildren(h('h3', {}, 'La conquista'), ...PRINCIPAL.map(item), h('h3', {}, `Encargos de la casa ${CASAS[e.casa].nombre}`), ...s.map(item)); const m = mision(e, sel), pr = pasosHechos(e, sel), ab = abierta(e, sel), fin = hecha(e, sel);
    hoja.replaceChildren(h('h2', {}, m.nombre), h('p.lema-mision', {}, m.texto), m.principal ? h('ul.pasos', {}, m.pasos.map((t, i) => h('li' + (pr[i] || fin ? '.hecho' : ''), {}, t))) : h('dl', {}, h('dt', {}, 'Clase'), h('dd', {}, m.tipo), h('dt', {}, 'Lugar'), h('dd', {}, NODOS.find(n => n.id === m.lugar).nombre), h('dt', {}, 'Recompensa'), h('dd', {}, Object.entries(m.premio).map(([k, v]) => `${v} de ${RECURSOS[k].toLowerCase()}`).join(', '))), fin ? h('p.estado', {}, 'Cumplida. La casa toma nota.') : !ab ? h('p.estado', {}, 'Termina antes lo que tienes entre manos.') : e.seguida === sel ? h('p.estado', {}, 'Es lo que estás siguiendo ahora.') : boton('Seguir', () => { alSeguir(sel); pinta(); }, { clase: 'boton.fuerte' }));
  };
  pinta(); p = abre(h('div.velo.centro', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Diario de misiones' }, h('div.panel.grande.diario', {}, h('header', {}, h('h2', {}, 'Diario')), h('div.dos', {}, lista, hoja), h('footer', {}, boton('Cerrar', () => cierra(p))))), { alCerrar, nombre: 'diario' });
}
