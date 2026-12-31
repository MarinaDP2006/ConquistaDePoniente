// Si el Caníbal ya es tuyo. Aparte del combate, para que las fortalezas no carguen con él.
import { DRAGONES, CANIBAL } from '../dragones/dragon.js';
export const reclamado = e => e?.mundo?.canibal?.est === 'mio';
/** Si lo amansó alguien de la casa Targaryen, en su silla va el aliado y no se monta. Con una de esa casa al mando, tampoco. */
export const delAliado = e => reclamado(e) && (e.mundo.canibal.de === 'aliado' || e.casa === 'targaryen');
/** Un dragón bien comido quema más. */
export const mimado = (e, id) => (e?.mundo?.cuidado?.[id] ?? 0) > e?.tiempo ? 1.15 : 1;
/** Los que puedes llamar: los de siempre y, si te lo has ganado, él. */
export const monturas = e => [...Object.entries(DRAGONES), ...(reclamado(e) && !delAliado(e) ? [[CANIBAL, DRAGONES[CANIBAL]]] : [])];
