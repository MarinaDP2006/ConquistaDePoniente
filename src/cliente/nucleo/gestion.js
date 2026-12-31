// Lo que se decide de un día para otro: dinero, pueblo, ejército y dragones. Cada cosa, una vez por jornada.
import * as K from './campana.js';
export const GESTIONES = {
  dinero: ['Dinero', 'Vender lo que sobra', 'Los mercaderes pagan bien un granero ajeno.', { comida: 40 }, { oro: 35 }],
  pueblo: ['Pueblo', 'Abrir los graneros', 'Hoy nadie se acuesta sin cenar. Se acordarán, unos días.', { comida: 35 }, { confianza: 4, influencia: 3 }],
  ejercito: ['Ejército', 'Levar soldados', 'Los hijos menores de media comarca, con lanza nueva.', { oro: 45, comida: 15 }, { tropas: 35 }],
};
export const RACION = { comida: 20 }, REGALO = { oro: 30 };
const G = e => ((e.mundo ??= {}).gestion ??= {}), marca = (e, k) => { G(e)[k] = e.tiempo + K.JORNADA; };
/** ¿Ya se ha hecho en esta jornada? */
export const hecho = (e, k) => (e.mundo?.gestion?.[k] ?? 0) > e.tiempo;
const paga = (e, k, c) => !hecho(e, k) && K.paga(e, c) && (marca(e, k), true);
export const gestiona = (e, k) => paga(e, k, GESTIONES[k][3]) ? K.aplica(e, GESTIONES[k][4]) : null;
/** Un presente a una casa de tu lado. */
export const regala = (e, c) => paga(e, 'don-' + c, REGALO) ? K.aplica(e, { gobierna: c, lealtad: 10 }) : null;
/** Un dragón bien comido quema más durante diez jornadas. */
export const ceba = (e, id) => K.paga(e, RACION) && !!((e.mundo.cuidado ??= {})[id] = e.tiempo + K.JORNADA * 10);
