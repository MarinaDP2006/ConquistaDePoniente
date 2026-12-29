// El camino a casa de cada dragón, en coordenadas de Rocadragón. Es el contrato de documentacion/guaridas.json (lo comprueba pruebas/moradas.mjs):
// se posan en la repisa, entran andando por la grieta y duermen siempre en su cama, bajo Montedragón.
const comun = [[-64, 26, -91], [-64, 26, -116], [-61, 18.96, -138], [-58, 5.53, -164]];
export const ACERCA = [-84, 50, -57];
export const MORADAS = { drogon: [...comun, [-58, 4.94, -193]], syrax: [...comun, [-27, 5, -178]], caraxes: [...comun, [-89, 5, -178]] };
export const RUMBO = { drogon: 0, syrax: -1.05, caraxes: 1.05 };
