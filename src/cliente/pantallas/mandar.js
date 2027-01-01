// Órdenes de guerra desde el mapa: declarar, firmar tregua y mandar ejército, flota o dragones con su jinete contra una fortaleza enemiga.
import { h, boton } from './ui.js';
import * as K from '../nucleo/campana.js';
import { CASAS } from '../datos/casas.js';
import { DRAGONES } from '../../dragones/dragon.js';
import { Frentes, dueno } from '../../mapa/frentes.js';
export const COSTE = { hueste: { tropas: 40, comida: 20 }, flota: { tropas: 40, materiales: 25 }, dragon: { comida: 25 } };
/** Los dragones que puedes mandar: los de tu lado que no llevas tú. */
export const disponibles = e => e.casa === 'targaryen' || ['aliada', 'vasalla', 'conquistada'].includes(e.reino?.targaryen?.est) ? Object.keys(DRAGONES).filter(d => DRAGONES[d].jinete !== e.persona) : [];
export function manda(e, n, tipo, ids, f = new Frentes(e), ya = false) { if (!K.puede(e, COSTE[tipo])) return null; const u = f.manda(e.casa, n.id, tipo, { ids, ya }); if (u) K.paga(e, COSTE[tipo]); return u; }
export function mandatos(e, n, { alMandar, alCambiar }) {
  const d = dueno(e, n.id); if (d === e.casa || !CASAS[d] || !n.zona) return null; const caja = h('div.acciones.mandatos', { role: 'group', 'aria-label': 'Guerra' }), N = CASAS[d].nombre, repite = () => { alCambiar(); };
  if (K.puedeGuerra(e, d)) { let seguro = false; const b = boton('Declarar la guerra', () => { if (!seguro) { seguro = true; b.textContent = `¿Guerra con la casa ${N}? Pulsa otra vez`; return; } K.declara(e, d); repite(); }, { 'data-guerra': d }); caja.append(b); return caja; }
  if (e.reino[d]?.est !== 'guerra') return null; const va = (e.mundo?.unidades ?? []).some(u => u.mando && u.casa === e.casa && u.a === n.id); if (va) caja.append(h('p', {}, 'Ya hay un ataque tuyo en camino.')); else {
    const f = new Frentes(e), pon = (t, tipo, ids = []) => { const c = COSTE[tipo], hay = K.puede(e, c); if (!f.salida(e.casa, n.id, tipo)) return; caja.append(boton([t, h('small', {}, hay ? K.lista(c) : `Falta ${K.falta(e, c)}`)], () => { if (hay) alMandar(n, tipo, ids); }, { clase: 'opcion', 'aria-disabled': String(!hay), 'data-manda': [tipo, ...ids].join('-') })); };
    pon('Mandar el ejército', 'hueste'); pon('Mandar la flota', 'flota'); const l = disponibles(e); for (const id of l) pon(`Mandar a ${DRAGONES[id].nombre}`, 'dragon', [id]); if (l.length === 2) pon('Mandar a los dos dragones', 'dragon', l); if (l.length && n.base) caja.append(h('p', {}, `Si el fuego vence, la casa ${N} desaparece hasta otra partida y sus tierras son tuyas.`));
  }
  if (K.puedeTregua(e, d)) caja.append(boton([`Firmar tregua`, h('small', {}, K.lista({ influencia: 10 }))], () => { if (K.tregua(e, d)) repite(); }, { clase: 'opcion', 'data-tregua': d, 'aria-disabled': String(!K.puede(e, { influencia: 10 })) })); return caja;
}
