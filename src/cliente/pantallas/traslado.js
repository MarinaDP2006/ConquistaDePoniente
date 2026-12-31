// En Ajustes › Juego: llevarse las partidas de un aparato a otro con un archivo y, para quien guardó el juego entero cuando se ofrecía, quitar esa copia.
import { region } from '../idiomas/idioma.js'; import { h, boton, confirma, avisa } from './ui.js'; import { saca, mete } from '../nucleo/guardado.js'; import { PROGRAMA } from '../nucleo/descarga.js'; import { GAFAS } from '../../mundo/recorte.js';
const fila = (t, n, ...b) => h('div.ajuste', {}, h('span', {}, t, h('small', {}, n)), h('div.fila', {}, b));
function guarda() { const t = saca(); if (!t) return avisa('Todavía no hay partidas que guardar.'); if (window.Aparato?.guarda) return window.Aparato.guarda('partidas-poniente.json', t); const u = URL.createObjectURL(new Blob([t], { type: 'application/json' })), a = h('a', { href: u, download: 'partidas-poniente.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); }
/** Guardar y traer partidas. Quien esté mirando el menú se entera por el suceso `poniente-partidas`. */
export function filaPartidas() {
  const elige = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = elige.files[0]; elige.value = ''; if (!f) return; const n = f.size < 6e7 ? mete(await f.text()) : null; avisa(n == null ? 'Ese archivo no es de partidas de Poniente.' : n ? 'Partidas traídas. Las tienes en «Cargar partida».' : 'No había partidas nuevas o no quedan huecos libres.'); if (n) dispatchEvent(new Event('poniente-partidas')); } });
  return fila('Tus partidas', PROGRAMA ? 'Se guardan en este aparato. Con un archivo las llevas de un sitio a otro.' : 'Cada navegador guarda las suyas. Con un archivo las llevas de un sitio a otro.', boton('Traer', () => elige.click(), { 'data-traer': true }), boton('Guardar', guarda, { 'data-guardar': true }), elige);
}
const SUELTA = 'https://github.com/MarinaDP2006/ConquistaDePoniente/releases/download/instaladores/Conquista-de-Poniente-';
/** Desde el navegador de un ordenador o de un Android: llevarse el juego entero. En las gafas y en el propio programa no pinta nada. */
export function filaInstala() {
  const movil = /Android/.test(navigator.userAgent); if (PROGRAMA || GAFAS || !movil && matchMedia('(pointer: coarse)').matches) return null; const va = (u, x) => () => h('a', { href: SUELTA + u + x, rel: 'noopener' }).click();
  return fila('Instalar el juego', 'Entero, para jugar sin internet y sin navegador.', ...movil ? [boton('Android', va('Android', '.apk'), { 'data-instala': 'android' })] : [boton('Windows', va('Windows', '.exe'), { 'data-instala': 'windows' }), boton('Mac', va('Mac', '.dmg'), { 'data-instala': 'mac' })]);
}
/** En el programa instalado: de cuándo es y si hay otra versión esperando. */
export function filaVersion() {
  if (!PROGRAMA) return null; const n = h('div', { hidden: true });
  fetch('./_programa.json').then(r => r.json()).then(v => { const dia = f => new Date(f).toLocaleDateString(region(), { day: 'numeric', month: 'long', year: 'numeric' }), q = fila(`Versión del ${dia(v.fecha)}`, v.instala ? 'Hay una versión nueva que pide volver a instalar el juego.' : v.espera ? 'Hay una versión nueva lista. Cierra el juego y vuelve a abrirlo para estrenarla.' : 'Se pone al día sola cuando hay internet.'); q.dataset.version = v.espera ? 'espera' : 'al-dia'; n.replaceWith(q); }).catch(() => {}); return n;
}
/** Solo aparece si este aparato tiene el juego guardado. */
export function filaCopia() {
  if (!navigator.serviceWorker?.controller) return null; const n = h('div', { hidden: true });
  import('../nucleo/descarga.js').then(async m => { const e = await m.guardada(); if (!e) return; n.replaceWith(fila('Copia guardada en este aparato', `${Math.round(e.bytes / 1e6)} MB. Se abre sin internet y se pone al día sola.`, boton('Quitar', ev => { const q = ev.currentTarget.closest('.ajuste'); confirma('Quitar la copia', 'Se borra la copia del juego. Tus partidas se quedan.', 'Quitar', async () => { await m.quita(); if (GAFAS) (await import('../vr/copia.js')).olvida(); q.remove(); }); }, { 'data-quitar': true }))); }).catch(() => {}); return n;
}
