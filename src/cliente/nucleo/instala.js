// El juego se juega en el navegador: no se ofrece instalar nada, tampoco cuando lo propone él.
addEventListener('beforeinstallprompt', e => e.preventDefault());
// quien ya tiene el juego guardado se lleva lo nuevo mientras juega
if (navigator.serviceWorker?.controller) setTimeout(() => import('./descarga.js').then(m => m.alDia()).catch(() => {}), 20000);
