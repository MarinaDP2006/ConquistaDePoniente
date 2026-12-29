// El juego ya no se guarda en el navegador. Este archivo solo existe para retirar la copia antigua de quien la tuviera; sin él, seguiría viendo la versión vieja.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('poniente-')) await caches.delete(k); await self.registration.unregister(); })()));
