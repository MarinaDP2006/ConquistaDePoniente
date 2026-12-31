// En las gafas el juego entero se queda guardado: la primera vez se baja todo mientras se juega, y desde entonces se abre sin internet. Después solo baja lo que cambie (nucleo/instala.js).
import * as D from '../nucleo/descarga.js';
const NO = 'poniente.sinCopia', QUIERE = !new URLSearchParams(location.search).has('prueba') || location.search.includes('copia'); let va = null;
/** `dice(texto, ofrece)`: lo que se lee en la entrada. `ofrece` es la función que lo guarda, cuando la persona lo quitó y tiene que pedirlo ella. */
export function guarda(dice, pedido = false) {
  if (!D.posible() || !QUIERE) return; if (pedido) localStorage.removeItem(NO);
  return va ??= (async () => {
    if (await D.guardada()) return dice('El juego está guardado en las gafas: se abre y se juega sin internet. Pon esta página en favoritos y la tendrás a un toque.');
    if (localStorage.getItem(NO)) { va = null; return dice('', () => guarda(dice, true)); }
    let antes = -1; const n = () => dice(`Guardando el juego en las gafas: ${antes} %. Puedes entrar ya.`);
    try { await D.descarga((b, t) => { const k = Math.min(99, Math.floor(b / t * 100)); if (k !== antes) { antes = k; n(); } }); dice('El juego está guardado en las gafas: se abre y se juega sin internet. Pon esta página en favoritos y la tendrás a un toque.'); }
    catch (e) { va = null; console.warn('Copia en las gafas:', e.message); dice(e.name === 'QuotaExceededError' ? 'No cabe entero en las gafas. Con internet se juega igual.' : 'No se ha podido guardar entero. Con internet se juega igual, y la próxima vez sigue por donde iba.'); }
  })();
}
/** Quien quita la copia no la quiere de vuelta a la siguiente visita. */
export const olvida = () => localStorage.setItem(NO, '1');
