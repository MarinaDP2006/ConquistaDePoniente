// Sirve el juego descargado. Solo se instala cuando alguien pulsa «Descargar el juego»; sin descarga no toca nada.
// La lista de archivos y la versión salen de `descarga.json`, que escribe la compilación. Quien descarga y pone al día es `nucleo/descarga.js`.
const AMBITO = self.registration.scope, ESTADO = 'juego-estado', FICHA = AMBITO + '_estado', INICIO = AMBITO + 'index.html', PACIENCIA = 1500;
const guardada = async () => { const r = await caches.match(FICHA, { cacheName: ESTADO }); return r ? r.json() : null; };
let hayNueva = false; // el servidor tiene una versión distinta de la descargada: manda la suya
const delAlmacen = async (url, v) => (await (await caches.open('juego-' + v)).match(url)) ?? caches.match(url);
async function pregunta() { const c = new AbortController(), t = setTimeout(() => c.abort(), PACIENCIA); try { const r = await fetch(AMBITO + 'descarga.json', { cache: 'no-store', signal: c.signal }); return r.ok ? (await r.json()).version : null; } catch { return null; } finally { clearTimeout(t); } }
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('poniente-')) await caches.delete(k); // copias de un sistema anterior
  if (await caches.has(ESTADO)) await self.clients.claim();
})()));
async function pagina(req) {
  const e = await guardada(); if (!e) return fetch(req);
  const v = await pregunta(); hayNueva = !!v && v !== e.version;
  for (const k of await caches.keys()) if (k.startsWith('juego-') && k !== ESTADO && k !== 'juego-' + e.version && k !== 'juego-' + v) await caches.delete(k);
  if (hayNueva) try { const r = await fetch(req); if (r.ok) return r; } catch { /* sin red a medio camino: la descargada */ }
  hayNueva = false; return await delAlmacen(INICIO, e.version) ?? fetch(req);
}
async function recurso(req, url) {
  const e = await guardada(); if (!e) return fetch(req);
  // lo de `assets/` lleva la huella en el nombre: si está, vale. Lo demás conserva el nombre entre versiones.
  if (hayNueva && !url.startsWith(AMBITO + 'assets/')) try { const r = await fetch(req, { cache: 'no-cache' }); if (r.ok) return r; } catch { /* sin red: la descargada */ }
  return await delAlmacen(url, e.version) ?? fetch(req);
}
self.addEventListener('fetch', e => {
  const { request: q } = e, u = new URL(q.url), url = u.origin + u.pathname;
  if (u.search === '?baja') return; // quien descarga habla con el servidor, no con lo guardado
  if (q.method !== 'GET' || !url.startsWith(AMBITO) || /^(api\/|healthz$|sw\.js$|descarga\.json$)/.test(url.slice(AMBITO.length))) return;
  if (q.mode === 'navigate') { if (url === AMBITO || url === INICIO) e.respondWith(pagina(q)); return; }
  e.respondWith(recurso(q, url));
});
