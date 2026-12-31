// Español e inglés. El texto en español es la clave: el juego se escribe en español y aquí se traduce lo que llega a la pantalla.
import { ajustes, alCambiar } from '../nucleo/ajustes.js'; import { huella, LARGO } from './huella.js';
// Husos horarios de países donde se habla español. No se consulta ninguna dirección IP: el país se deduce del reloj del dispositivo.
const HISPANO = /^(Europe\/(Madrid|Andorra)|Africa\/(Ceuta|Malabo)|Atlantic\/Canary|Pacific\/(Easter|Galapagos)|Chile\/|Mexico\/|America\/(Argentina\/.+|Buenos_Aires|Catamarca|Cordoba|Jujuy|Mendoza|Rosario|Asuncion|Bogota|Caracas|Guayaquil|La_Paz|Lima|Montevideo|Punta_Arenas|Santiago|Coyhaique|Costa_Rica|El_Salvador|Guatemala|Havana|Managua|Panama|Santo_Domingo|Tegucigalpa|Puerto_Rico|Bahia_Banderas|Cancun|Chihuahua|Ciudad_Juarez|Ensenada|Hermosillo|Matamoros|Mazatlan|Merida|Mexico_City|Monterrey|Ojinaga|Santa_Isabel|Tijuana)$)/;
/** Idioma según el país del dispositivo; inglés si no se puede saber. */
export function detecta() { try { return HISPANO.test(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '') ? 'es' : 'en'; } catch { return 'en'; } }
const url = new URLSearchParams(location.search), pedido = url.get('idioma'), fijo = ['es', 'en'].includes(pedido) ? pedido : null;
let actual = 'es', dic = null, moldes = [], memoria = new Map(), sueltos = new Set();
export const idioma = () => actual, region = () => actual === 'en' ? 'en-GB' : 'es-ES';
/** Lo que toca ahora: lo elegido a mano manda; las pruebas automáticas usan español salvo que pidan otra cosa. */
export const elegido = () => ajustes.idioma !== 'auto' ? ajustes.idioma : fijo ?? (url.has('prueba') ? 'es' : detecta());
const LETRA = /\p{L}/u, esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function prepara(d) {
  dic = new Map(d.v.map((v, i) => [d.h.slice(i * LARGO, i * LARGO + LARGO), v])); moldes = [];
  for (const [k, v] of Object.entries(d.m)) {
    const fija = k.replace(/\{\d+\}/g, ''); if (!LETRA.test(fija)) continue; const ids = [];
    const re = k.split(/((?:\{\d+\})+)/).map(p => /^\{\d+\}/.test(p) ? (ids.push(p.match(/\d+/g)), '([\\s\\S]*?)') : esc(p)).join('');
    moldes.push({ re: new RegExp(`^${re}$`), ids, v, n: fija.replace(/[^\p{L}]/gu, '').length });
  }
  moldes.sort((a, b) => b.n - a.n);
}
const baja = s => s[0].toLowerCase() + s.slice(1), sube = s => s[0].toUpperCase() + s.slice(1);
const halla = t => dic.get(huella(t));
function busca(t) { const x = halla(t); if (x != null) return x; const M = sube(t), a = M !== t ? halla(M) : null; if (a != null) return baja(a); const m = baja(t), b = m !== t ? halla(m) : null; return b != null ? sube(b) : null; }
/** Devuelve la traducción, o null si no hay ninguna. */
function nucleo(t, hondo = 0) {
  if (!LETRA.test(t)) return t; const x = busca(t); if (x != null) return x; if (hondo > 4) return null;
  for (const m of moldes) { const g = m.re.exec(t); if (!g) continue; const pon = {}; m.ids.forEach((ids, i) => ids.forEach((n, j) => { pon[n] = j ? '' : trozo(g[i + 1], hondo + 1); })); return m.v.replace(/\{(\d+)\}/g, (_, n) => pon[n] ?? ''); }
  for (const corte of [/(?<=[.!?…»)])(\s+)/, /(\s*[·|]\s*|: |, )/]) { const p = t.split(corte); if (p.length < 2) continue; let algo = false; const falta = [], r = p.map((q, i) => { if (i % 2 || !LETRA.test(q)) return q; const z = nucleo(q, hondo + 1); if (z != null) algo = true; else falta.push(q); return z ?? q; }); if (algo) { for (const q of falta) sueltos.add(q); return r.join(''); } }
  return null;
}
const trozo = (t, hondo) => { const [, a, c, z] = /^(\s*)([\s\S]*?)(\s*)$/.exec(t); return c ? a + (nucleo(c, hondo) ?? c) + z : t; };
/** Traduce una frase suelta. La usan los lienzos (mapa) y todo lo que no es un nodo de la página. */
export function tr(t) {
  if (actual === 'es' || !dic || typeof t !== 'string' || !LETRA.test(t)) return t; let r = memoria.get(t); if (r != null) return r;
  const [, a, c, z] = /^(\s*)([\s\S]*?)(\s*)$/.exec(t), x = nucleo(c); if (x == null) sueltos.add(c); r = a + (x ?? c) + z; if (memoria.size > 4000) memoria.clear(); memoria.set(t, r); return r;
}
export const sinTraducir = () => [...sueltos];
// ---- la página: se vigila lo que se escribe en ella y se guarda siempre el original
const ATR = ['aria-label', 'title', 'placeholder', 'alt'], textos = new WeakMap(), atrs = new WeakMap();
function texto(n) { const m = textos.get(n), v = n.data; if (!LETRA.test(v) && !m) return; if (/^(STYLE|SCRIPT)$/.test(n.parentNode?.tagName ?? '')) return; const o = m && v === m.puesto ? m.original : v, p = tr(o); textos.set(n, { original: o, puesto: p }); if (p !== v) n.data = p; }
function atributos(e) { for (const a of ATR) { if (!e.hasAttribute(a)) continue; const v = e.getAttribute(a); let m = atrs.get(e); if (!m) atrs.set(e, m = {}); const o = m[a] && v === m[a].puesto ? m[a].original : v, p = tr(o); m[a] = { original: o, puesto: p }; if (p !== v) e.setAttribute(a, p); } }
function recorre(n) { if (n.nodeType === 3) return texto(n); if (n.nodeType !== 1) return; atributos(n); for (const e of n.querySelectorAll('[aria-label],[title],[placeholder],[alt]')) atributos(e); const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(texto); }
const ojo = new MutationObserver(l => { for (const m of l) if (m.type === 'childList') { for (const n of m.addedNodes) recorre(n); } else if (m.type === 'characterData') texto(m.target); else atributos(m.target); });
/** Pone el idioma en toda la página. Se puede llamar en plena partida. */
export async function ponIdioma(i = elegido()) {
  if (i === 'en' && !dic) { try { prepara((await import('./en.json')).default); } catch (e) { console.error('No se ha podido cargar el inglés; se sigue en español.', e); i = 'es'; } }
  if (i !== elegido() && i !== 'es') return; // cambiaron de idea mientras cargaba
  actual = i; memoria.clear(); document.documentElement.lang = i; ojo.disconnect();
  recorre(document.body); if (i === 'en') ojo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
  document.title = tr('Conquista de Poniente'); for (const f of oyen) f(i);
}
const oyen = new Set(); export const alIdioma = f => { oyen.add(f); return () => oyen.delete(f); };
alCambiar(k => { if (k === 'idioma' || k === 'todo') ponIdioma(); });
