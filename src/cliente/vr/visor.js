// ¿Lleva gafas quien abre la página? Se mira al entrar, y otra vez cuando se enchufan. Con ellas se trae lo de VR; sin ellas ni se descarga.
import { GAFAS } from '../../mundo/recorte.js';
export const busca = () => Promise.race([Promise.resolve(globalThis.navigator?.xr?.isSessionSupported('immersive-vr')).then(Boolean, () => false), new Promise(r => setTimeout(r, 2000, false))]);
/** hay: se puede entrar en VR. dentro: se está jugando con las gafas puestas, y los rótulos hablan de mandos y no de teclas. */
export const visor = { hay: GAFAS || !!globalThis.navigator?.xr && await busca(), dentro: GAFAS };
