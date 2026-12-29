// Calca la interfaz de siempre en un lienzo: la página no se ve con las gafas puestas, así que se fotografía a sí misma. Marcos, letras y texturas de cada casa salen igual que en el PC.
const XH = 'http://www.w3.org/1999/xhtml', datos = new Map(), raster = new Map(), miniaturas = new WeakMap(); let letras = null, hojas = '', firmaLetras = '';
const lee = b => new Promise((r, x) => { const l = new FileReader(); l.onload = () => r(l.result); l.onerror = x; l.readAsDataURL(b); });
/** Una dirección convertida en datos: una imagen SVG no puede pedir nada de fuera. */
const incrusta = u => { if (u.startsWith('data:')) return u; const k = new URL(u, document.baseURI).href; if (!datos.has(k)) { datos.set(k, ''); datos.set(k, fetch(k).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(lee).then(t => { datos.set(k, t); return t; }).catch(() => { datos.set(k, ''); return ''; })); } return datos.get(k); };
/** Las telas de las casas llevan ruido calculado: se hornean una vez a JPEG. */
function hornea(v) { const m = /^url\("(data:image\/svg\+xml,[\s\S]+)"\)$/.exec(v.trim()); if (!m || !m[1].includes('feTurbulence')) return v; if (!raster.has(v)) { raster.set(v, new Promise(r => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); const t = `url("${c.toDataURL('image/jpeg', .86)}")`; raster.set(v, t); r(t); }; i.onerror = () => { raster.set(v, v); r(v); }; i.src = m[1]; })); } return raster.get(v); }
const textos = new Map();
/** El texto tal como se escribió. `cssText` no vale: Chrome vacía los bordes y las letras puestos con variables, y el calco salía sin marcos y con los botones corridos respecto a los que se pulsan. */
function textoDe(h, reglas) { const n = h.ownerNode, poda = t => t.replace(/@font-face\s*\{[^}]*\}/g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, ''), sucedaneo = () => [...reglas].filter(r => !(r instanceof CSSFontFaceRule) && !(r instanceof CSSKeyframesRule)).map(r => r.cssText).join('\n'); if (!h.href) return n?.textContent.trim() ? poda(n.textContent) : sucedaneo(); if (!textos.has(h.href)) textos.set(h.href, fetch(h.href).then(r => { if (!r.ok) throw r.status; return r.text(); }).then(poda).catch(() => { textos.delete(h.href); return sucedaneo(); })); return textos.get(h.href); }
async function preparaHojas() {
  const usadas = [...document.fonts].filter(f => f.status === 'loaded'), firma = usadas.map(f => f.family + f.weight + f.style + f.unicodeRange).join(); if (letras !== null && firma === firmaLetras) return; firmaLetras = firma;
  const clave = (a, b, c, d) => [a, b, c, d].map(x => String(x ?? '').replace(/["'\s]/g, '').toLowerCase()).join('|'), quiero = new Set(usadas.map(f => clave(f.family, f.weight, f.style, f.unicodeRange))), caras = [], css = [];
  for (const h of document.styleSheets) { let l; try { l = h.cssRules; } catch { continue; } for (const r of l) { if (r instanceof CSSFontFaceRule) { const s = r.style, q = p => s.getPropertyValue(p); if (!quiero.has(clave(q('font-family'), q('font-weight') || 'normal', q('font-style') || 'normal', q('unicode-range') || 'U+0-10FFFF'))) continue; const u = /url\("?([^")]+)"?\)/.exec(q('src'))?.[1]; if (u) caras.push(Promise.resolve(incrusta(new URL(u, h.href ?? document.baseURI).href)).then(d => d && `@font-face{font-family:${q('font-family')};font-weight:${q('font-weight') || 400};font-style:${q('font-style') || 'normal'};${q('unicode-range') ? `unicode-range:${q('unicode-range')};` : ''}src:url("${d}")}`)); } } css.push(textoDe(h, l)); }
  letras = (await Promise.all(caras)).filter(Boolean).join(''); hojas = (await Promise.all(css)).join('\n');
}
const FIJO = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scrollbar-width:none!important}html,body{background:none!important;margin:0}#lienzo{display:none!important}';
/** Copia el árbol con lo que el HTML no cuenta solo: casillas, listas, barras de desplazamiento, imágenes y lienzos. */
async function copia(raiz, quita, lienzos, barras) {
  const c = raiz.cloneNode(true), A = [raiz, ...raiz.querySelectorAll('*')], B = [c, ...c.querySelectorAll('*')], fuera = [], espera = [];
  for (let i = 0; i < A.length; i++) {
    const a = A[i], b = B[i]; if (quita && a.matches(quita)) { fuera.push(b); continue; }
    if (a.scrollHeight > a.clientHeight + 1 && a.clientHeight > 40) { const s = getComputedStyle(a); if (/auto|scroll/.test(s.overflowY)) { /* el hueco de la barra, igual que en la página; la barra se pinta aparte, que la del navegador en una foto siempre está arriba del todo */ const hueco = a.offsetWidth - a.clientWidth - parseFloat(s.borderLeftWidth) - parseFloat(s.borderRightWidth), q = a.getBoundingClientRect(), x = q.left + a.clientLeft + a.clientWidth + hueco - 7, y = q.top + a.clientTop + 4, L = a.clientHeight - 8; if (hueco > .5) b.style.paddingRight = parseFloat(s.paddingRight) + hueco + 'px'; if (a.contains(document.elementFromPoint(x, y + L / 2))) { const t = Math.max(24, L * a.clientHeight / a.scrollHeight); barras.push([x, y, L, y + (L - t) * a.scrollTop / (a.scrollHeight - a.clientHeight), t]); } } }
    if (a.scrollTop || a.scrollLeft) for (const h of b.children) h.style.translate = `${-a.scrollLeft}px ${-a.scrollTop}px`;
    switch (a.tagName) {
      case 'IMG': { b.removeAttribute('loading'); espera.push(Promise.resolve(incrusta(a.currentSrc || a.src)).then(d => b.setAttribute('src', d))); break; }
      case 'INPUT': if (a.type === 'checkbox') a.checked ? b.setAttribute('checked', '') : b.removeAttribute('checked'); else b.setAttribute('value', a.value); break;
      case 'TEXTAREA': b.textContent = a.value; break;
      case 'SELECT': [...a.options].forEach((o, j) => { o.selected ? b.children[j]?.setAttribute('selected', '') : b.children[j]?.removeAttribute('selected'); }); break;
      case 'CANVAS': { const r = a.getBoundingClientRect(); if (!r.width || !r.height) break; if (r.width * r.height > 60000) { lienzos.push([a, r]); b.style.visibility = 'hidden'; for (let p = b.parentElement; p; p = p.parentElement) p.style.background = 'none'; } else { let d = miniaturas.get(a); if (!d) { try { d = a.toDataURL(); } catch { d = ''; } miniaturas.set(a, d); } const m = document.createElement('img'); for (const t of a.attributes) if (t.name !== 'width' && t.name !== 'height') m.setAttribute(t.name, t.value); m.setAttribute('src', d); m.style.width = r.width + 'px'; m.style.height = r.height + 'px'; b.replaceWith(m); } break; }
    }
  }
  for (const b of fuera) b.remove(); await Promise.all(espera); return c;
}
/** Lo ya convertido en base64 pasa tal cual: recodificar un mega de letras en cada foto era lo que más tardaba. */
const codifica = s => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').split(/(base64,[A-Za-z0-9+/=]{200,})/).map((t, i) => i % 2 ? t : encodeURIComponent(t)).join('');
let antes = '', ultimo = null;
/** Dibuja `#ui` tal como está ahora. Devuelve si ha cambiado algo desde la última vez. */
export const tramos = {};
export async function calca(g, ancho, alto, escala, quita) { const T = performance.now(), mide = k => { tramos[k] = Math.round(performance.now() - T); };
  await preparaHojas(); mide('letras'); const d = document.documentElement, lienzos = [], barras = [], ui = await copia(document.getElementById('ui'), quita, lienzos, barras), est = []; for (const k of d.style) est.push([k, await hornea(d.style.getPropertyValue(k))]);
  const estilo = est.map(([k, v]) => `${k}:${v}`).join(';'), html = document.createElementNS(XH, 'html'); for (const a of d.attributes) if (a.name !== 'style') html.setAttribute(a.name, a.value); html.style.cssText = 'display:block;width:100%;height:100%'; const body = document.createElementNS(XH, 'body'); body.append(ui); html.append(body);
  mide('copia'); const cuerpo = new XMLSerializer().serializeToString(html), firma = cuerpo + barras + estilo.length + ancho + 'x' + alto + letras.length; if (firma === antes && !lienzos.length) return false; antes = firma;
  const cd = s => `<![CDATA[${s.replaceAll(']]>', '')}]]>`, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" class="${d.className}"><style>${cd(`:root{${estilo}}${letras}${hojas}${FIJO}`)}</style><foreignObject x="0" y="0" width="100%" height="100%">${cuerpo}</foreignObject></svg>`;
  const i = new Image(); i.width = ancho; i.height = alto; await new Promise((r, x) => { i.onload = r; i.onerror = () => x(new Error('La interfaz no se ha podido calcar.')); i.src = 'data:image/svg+xml;charset=utf-8,' + codifica(svg); }); mide('carga'); await i.decode?.().catch(() => {});
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.setTransform(escala, 0, 0, escala, 0, 0); for (const [c, r] of lienzos) if (c.width && c.height) g.drawImage(c, r.left, r.top, r.width, r.height); g.drawImage(i, 0, 0, ancho, alto); for (const [x, y, L, ty, t] of barras) for (const [c, a, l] of [['rgba(0,0,0,.45)', y, L], ['rgba(236,226,204,.8)', ty, t]]) { g.fillStyle = c; g.beginPath(); g.roundRect(x, a, 5, l, 2.5); g.fill(); } mide('dibuja'); ultimo = svg.length; return true;
}
export const pesoCalco = () => ultimo;
