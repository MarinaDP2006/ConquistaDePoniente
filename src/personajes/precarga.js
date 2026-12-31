// Lo que se puede ir haciendo mientras se mira el menú o se elige persona, para que luego no haya que esperarlo.
import { cargarHumanos } from './persona.js';
import { molde, Copia } from './tropas.js';
import { LIGERO } from '../mundo/recorte.js';
import { suave } from './taller.js';
import { teje } from '../cliente/nucleo/texturas.js';
const TELAS = [['lana'], ['cuero'], ['gambeson'], ['acero'], ['martillado'], ['lino'], ['martillado', 256], ['acero', 256], ['cuero', 256], ['malla']], espera = ms => new Promise(r => setTimeout(r, ms));
/** Con el menú delante: los cuerpos y las telas que lleva casi todo el mundo. `libre()` deja de cumplirse en cuanto se entra a jugar. */
export async function precalienta(libre) { await cargarHumanos(); for (const [n, tam] of TELAS) { if (!libre()) return; await teje(n, tam && { tam }, libre); } }
/** Hablando con quien vas a ser: la guardia y los vecinos de su casa, a sorbos para que la charla no dé tirones. */
export async function previene(casa, libre) { await espera(700); for (const id of ['guardia-' + casa, 'vecina-' + casa, 'vecino-' + casa]) { if (!libre()) return; suave(libre); try { const m = await molde(id); if (LIGERO && libre()) { const { amasa } = await import('../cliente/vr/dieta.js'); const k = new Copia(m); amasa(k); k.quita(); } } finally { suave(null); } await espera(60); } }
