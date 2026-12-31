// El juego guardado en el aparato: lo baja, lo comprueba, lo pone al día y lo quita. Lo sirve `public/sw.js`.
const ESTADO = 'juego-estado', base = new URL('./', location.href.split(/[?#]/)[0]).href, FICHA = base + '_estado', A_LA_VEZ = GAFAS ? 3 : 6; // en las gafas se baja mientras se juega: sin prisa
import { GAFAS } from '../../mundo/recorte.js';
export const PROGRAMA = location.protocol === 'poniente:' || location.hostname === 'appassets.androidplatform.net'; // el programa y la aplicación ya lo llevan todo dentro
export const posible = () => !PROGRAMA && isSecureContext && 'serviceWorker' in navigator && 'caches' in window;
export const guardada = async () => { if (!posible()) return null; try { const r = await caches.match(FICHA, { cacheName: ESTADO }); return r ? await r.json() : null; } catch { return null; } };
export async function lista() { const r = await fetch(base + 'descarga.json', { cache: 'no-store' }); if (!r.ok) throw new Error('Sin lista de descarga: ' + r.status); return r.json(); }
const huella = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
async function baja(ruta, sello, corta) {
  for (let i = 0; ; i++) try {
    const r = await fetch(base + ruta + '?baja', { cache: i ? 'reload' : 'no-cache', signal: corta }); if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
    const b = await r.arrayBuffer(); if (await huella(b) !== sello) throw new Error(`${ruta}: no coincide`);
    return new Response(b, { headers: { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream', 'content-length': String(b.byteLength) } });
  } catch (e) { if (corta?.aborted || i > 1) throw e; await new Promise(s => setTimeout(s, 700 * (i + 1))); }
}
/** Baja lo que falte. `avance(bytes, total)`. Si se corta, la próxima vez sigue por donde iba. */
export async function descarga(avance = () => {}, corta) {
  const antes = await guardada(), l = await lista(); if (antes?.version === l.version) { avance(l.bytes, l.bytes); return antes; }
  const nueva = await caches.open('juego-' + l.version), vieja = antes && await caches.open('juego-' + antes.version), iguales = new Set((antes?.ficheros ?? []).map(f => f[0] + f[2])); let hecho = 0;
  const cola = [...l.ficheros].sort((a, b) => b[1] - a[1]); // lo gordo primero: si no cabe, que se sepa pronto
  await Promise.all(Array.from({ length: A_LA_VEZ }, async () => { for (let f; (f = cola.shift());) {
    const [ruta, bytes, sello] = f, url = base + ruta;
    try { if (!await nueva.match(url)) { const copia = vieja && iguales.has(ruta + sello) ? await vieja.match(url) : null; await nueva.put(url, copia ?? await baja(ruta, sello, corta)); } } catch (e) { cola.length = 0; throw e; }
    hecho += bytes; avance(hecho, l.bytes);
  } }));
  const e = { ...l, fecha: Date.now() }; await (await caches.open(ESTADO)).put(FICHA, new Response(JSON.stringify(e)));
  await navigator.serviceWorker.register(base + 'sw.js'); await navigator.serviceWorker.ready; navigator.storage?.persist?.().catch(() => {}); return e;
}
export async function quita() { for (const k of await caches.keys()) if (k.startsWith('juego-')) await caches.delete(k); await (await navigator.serviceWorker.getRegistration(base))?.unregister(); }
/** Con el juego ya descargado, baja en silencio lo que haya cambiado. Se estrena al abrirlo la próxima vez. */
export async function alDia() { const e = await guardada(); if (!e || !navigator.onLine) return; try { if ((await lista()).version !== e.version) await descarga(); } catch { /* sin red, o a medio publicar: otra vez será */ } }
