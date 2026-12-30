// El trazador en su propio hilo: el juego sigue mientras la luz se va afinando vuelta a vuelta.
import { Trazo } from './trazador.js';
onmessage = ({ data: { o, vueltas, desde } }) => { const t0 = performance.now(), t = new Trazo(o); let rayos = 0; for (const [i, r] of vueltas.entries()) { for (const _ of t.pasa(r)); rayos = t.A.rayos; if (i < desde) continue; const a = t.atlas(); postMessage({ atlas: a, vuelta: i + 1, de: vueltas.length, ms: performance.now() - t0, arbol: t.obraMs, tri: t.A.n, rayos, puntos: t.N }, [a.buffer]); } close(); };
