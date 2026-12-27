// La partida en curso. Todo lo que hay aquí se guarda.
import { CASAS, INICIO, RECURSOS } from '../datos/casas.js';
import { LEALES } from '../../mapa/geografia.js';
export let estado = null;
export const pon = e => (estado = e);
export function nueva(casa, persona) {
  const r = Object.keys(RECURSOS); return estado = { casa, persona, zona: CASAS[casa].base, pos: null, recursos: Object.fromEntries(r.map((k, i) => [k, INICIO[casa][i]])), abiertos: [...LEALES[casa]], visitados: [CASAS[casa].base], hablados: [], hechos: {}, seguida: 'prologo', rival: null, vida: 100, aguante: 100, tiempo: 0 };
}
export const base = () => CASAS[estado.casa].base;
