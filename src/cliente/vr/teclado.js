// Teclado en pantalla para nombres y códigos de sala: con las gafas no hay otro a mano.
import { h, raiz } from '../pantallas/ui.js';
const FILAS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM-_']; let n = null;
export const cierraTeclado = () => { n?.remove(); n = null; };
export function abreTeclado(e) {
  cierraTeclado(); const pon = v => { const m = e.maxLength > 0 ? e.maxLength : 60; e.value = v.slice(0, m); e.dispatchEvent(new Event('input', { bubbles: true })); }, k = (t, f, c = '') => h('button.vr-tecla' + c, { type: 'button', onclick: f }, t);
  n = h('div.vr-teclado', { translate: 'no', role: 'group', 'aria-label': 'Teclado' }, FILAS.map(l => h('div', {}, [...l].map(c => k(c, () => pon(e.value + (e.value && !/\s$/.test(e.value) && !/^[A-Z0-9-]{2,}$/.test(e.value) ? c.toLowerCase() : c)))))), h('div', {}, k('⌫', () => pon(e.value.slice(0, -1)), '.ancha'), k('␣', () => pon(e.value + ' '), '.larga'), k('OK', () => { e.dispatchEvent(new Event('change', { bubbles: true })); cierraTeclado(); }, '.ancha')));
  raiz.append(n);
}
