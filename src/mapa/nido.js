// Si el Caníbal ya es tuyo. Aparte del combate, para que las fortalezas no carguen con él.
import { DRAGONES, CANIBAL } from '../dragones/dragon.js';
export const reclamado = e => e?.mundo?.canibal?.est === 'mio';
/** Los que puedes llamar: los de siempre y, si te lo has ganado, él. */
export const monturas = e => [...Object.entries(DRAGONES), ...(reclamado(e) ? [[CANIBAL, DRAGONES[CANIBAL]]] : [])];
