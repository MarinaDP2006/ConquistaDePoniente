// Juego sin conexión. Vite rellena la versión y la lista al construir; ver vite.config.js.
// No guarda nada por su cuenta: solo lo que ya has cargado y, si lo pides en el menú, el juego entero.
const V = 'poniente-__VERSION__', LISTA = '__LISTA__', raiz = new URL('./', location).href, clave = u => { const x = new URL(u, raiz); return x.origin + (x.href.split('?')[0] === raiz ? new URL('index.html', raiz).pathname : x.pathname); };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  // Al actualizar se tira lo antiguo; si estaba completo, se vuelve a bajar entero para no dejar a nadie sin juego en el tren.
  const viejas = (await caches.keys()).filter(k => k.startsWith('poniente-') && k !== V); let entero = false; for (const k of viejas) if (await (await caches.open(k)).match('completo')) entero = true;
  await self.clients.claim(); if (entero) try { await todo(); } catch { return; /* sin red: se conserva la versión anterior */ } for (const k of viejas) await caches.delete(k);
})()));
async function todo(di = () => {}) {
  const c = await caches.open(V), total = LISTA.reduce((a, x) => a + x[1], 0); let va = 0; const cola = [...LISTA];
  const uno = async () => { for (let x; (x = cola.shift());) { const u = new URL(x[0], raiz).href; if (!await c.match(clave(u))) { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw Error(x[0]); await c.put(clave(u), r); } va += x[1]; di(va / total); } };
  await Promise.all([uno(), uno(), uno(), uno()]); await c.put('completo', new Response('sí'));
}
self.addEventListener('message', e => { const p = e.ports[0]; if (e.data === 'guarda') e.waitUntil(todo(x => p.postMessage({ x })).then(() => p.postMessage({ listo: true }), err => p.postMessage({ error: String(err.message) }))); if (e.data === 'estado') e.waitUntil(caches.open(V).then(c => c.match('completo')).then(r => p.postMessage({ completo: !!r, peso: LISTA.reduce((a, x) => a + x[1], 0) }))); });
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || !q.url.startsWith(raiz) || /^\/(api|ws|healthz)\b/.test(new URL(q.url).pathname)) return; /* las salas, siempre en vivo */ const k = clave(q.url), pagina = q.mode === 'navigate';
  e.respondWith((async () => {
    const c = await caches.open(V), g = await c.match(k);
    // La página, primero de la red, para que las novedades lleguen; lo demás lleva la versión puesta y puede salir de aquí.
    if (g && !pagina) return g; try { const r = await fetch(q); if (r.ok && r.status === 200) e.waitUntil(c.put(k, r.clone())); return r; } catch (x) { if (g) return g; const v = await caches.match(k); if (v) return v; throw x; }
  })());
});
