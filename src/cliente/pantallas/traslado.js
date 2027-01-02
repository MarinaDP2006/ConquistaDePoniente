// En Ajustes › Juego: llevarse las partidas de un aparato a otro con un archivo, y de cuándo es esta versión.
import { region } from '../idiomas/idioma.js'; import { h, boton, avisa } from './ui.js'; import { saca, mete } from '../nucleo/guardado.js';
const PROGRAMA = location.protocol === 'poniente:' || location.hostname === 'appassets.androidplatform.net';
const fila = (t, n, ...b) => h('div.ajuste', {}, h('span', {}, t, h('small', {}, n)), h('div.fila', {}, b));
function guarda() { const t = saca(); if (!t) return avisa('Todavía no hay partidas que guardar.'); if (window.Aparato?.guarda) return window.Aparato.guarda('partidas-poniente.json', t); const u = URL.createObjectURL(new Blob([t], { type: 'application/json' })), a = h('a', { href: u, download: 'partidas-poniente.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); }
/** Guardar y traer partidas. Quien esté mirando el menú se entera por el suceso `poniente-partidas`. */
export function filaPartidas() {
  const elige = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = elige.files[0]; elige.value = ''; if (!f) return; const n = f.size < 6e7 ? mete(await f.text()) : null; avisa(n == null ? 'Ese archivo no es de partidas de Poniente.' : n ? 'Partidas traídas. Las tienes en «Cargar partida».' : 'No había partidas nuevas o no quedan huecos libres.'); if (n) dispatchEvent(new Event('poniente-partidas')); } });
  return fila('Tus partidas', 'Se guardan en este aparato. Con un archivo las llevas de un sitio a otro.', boton('Traer', () => elige.click(), { 'data-traer': true }), boton('Guardar', guarda, { 'data-guardar': true }), elige);
}
/** En el juego instalado: de cuándo es. El de Android, además, sabe ponerse al día. */
export function filaVersion() {
  if (!PROGRAMA) return null; const n = h('div', { hidden: true });
  fetch('./_programa.json').then(r => r.json()).then(v => { const dia = f => new Date(f).toLocaleDateString(region(), { day: 'numeric', month: 'long', year: 'numeric' }), q = fila(`Versión del ${dia(v.fecha)}`, v.fijo ? 'El juego entero está en tu ordenador: no necesita internet.' : v.instala ? 'Hay una versión nueva que pide volver a instalar el juego.' : v.espera ? 'Hay una versión nueva lista. Cierra el juego y vuelve a abrirlo para estrenarla.' : 'Se pone al día sola cuando hay internet.'); q.dataset.version = v.espera ? 'espera' : 'al-dia'; n.replaceWith(q); }).catch(() => {}); return n;
}
