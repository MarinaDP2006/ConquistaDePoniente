// El navegador avisa una sola vez, y pronto, de que el juego se puede instalar: se guarda el aviso para cuando se pida.
export const instala = { aviso: null, hecho: () => !!matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && !document.fullscreenElement || !!navigator.standalone };
const oyen = new Set(); export const alInstalable = f => { oyen.add(f); return () => oyen.delete(f); };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instala.aviso = e; for (const f of oyen) f(); });
addEventListener('appinstalled', () => { instala.aviso = null; for (const f of oyen) f(); });
// quien ya tiene el juego guardado se lleva lo nuevo mientras juega
if (navigator.serviceWorker?.controller) setTimeout(() => import('./descarga.js').then(m => m.alDia()).catch(() => {}), 20000);
