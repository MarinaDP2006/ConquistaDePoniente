// Cómo consigue un dragón quien no lo tiene. Un dragón no cambia de jinete: lo que se gana es sitio en su silla, y eso se pacta con Rocadragón.
// El precio depende de cómo estés con la casa Targaryen. Siempre hay un camino, así que ninguna casa se queda sin volar.
import { DRAGONES, CANIBAL } from '../../dragones/dragon.js';
import * as K from './campana.js';
import { delAliado, reclamado } from '../../mapa/nido.js';
/** Tu dragón: el de siempre o, si no naciste con uno, el Caníbal si te lo has ganado. */
export const propio = e => Object.keys(DRAGONES).find(id => DRAGONES[id].jinete === e.persona) ?? (reclamado(e) && !delAliado(e) ? CANIBAL : null);
/** { hecho, texto, precio, boton, alcanza } */
export function trato(e) {
  if (propio(e) || e.casa === 'targaryen' || e.hechos.pacto) return { hecho: true }; const est = e.reino.targaryen?.est ?? 'neutral', da = (texto, precio, boton) => ({ hecho: false, texto, precio, boton, alcanza: Object.entries(precio).every(([k, v]) => e.recursos[k] + v >= 0) });
  if (['aliada', 'vasalla', 'conquistada'].includes(est)) return da('Rocadragón está de tu lado. Basta un cuervo para que un jinete venga a buscarte.', {}, 'Enviar un cuervo');
  if (est === 'ruina') return da('Ya no queda señor en Rocadragón, pero quedan jinetes. Uno te debe la vida y acude si lo llamas.', {}, 'Llamar al jinete');
  if (est === 'guerra') return da('Estás en guerra con la casa Targaryen. Una tregua de vuelo cuesta oro, y se paga por adelantado.', { oro: -60, influencia: -5 }, 'Pagar la tregua');
  return da('Tu casa no tiene dragones. Rocadragón sí, y sus jinetes aceptan llevar a quien sepa pedirlo.', { influencia: -10 }, 'Enviar un cuervo');
}
/** Cierra el trato. `fiado`: sin pagar, a cambio de deber un favor. Devuelve lo que ha cambiado. */
export function pacta(e, fiado = false) { const t = trato(e); if (t.hecho) return []; if (!fiado && !t.alcanza) return null; const d = K.aplica(e, fiado ? { confianza: -8 } : t.precio); e.hechos.pacto = true; return d; }
