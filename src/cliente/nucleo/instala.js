// El navegador no interrumpe para proponer que se instale. En las gafas, si lo permite, se ofrece en la entrada con un botón (vr/vr.js).
export const instalable = { pide: null, al: null };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalable.pide = e; instalable.al?.(); });
// quien ya tiene el juego guardado se lleva lo nuevo mientras juega
if (navigator.serviceWorker?.controller) setTimeout(() => import('./descarga.js').then(m => m.alDia()).catch(() => {}), 20000);
