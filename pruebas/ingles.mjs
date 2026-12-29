// Nada en español cuando se juega en inglés. Saca del código todas las frases, las fijas y las que se montan con datos, y las pasa por el traductor de verdad;
// luego recorre el menú y una partida mirando lo que queda en pantalla. npm run build && node pruebas/ingles.mjs
import { preview } from 'vite';
import { readdirSync, readFileSync } from 'node:fs';
import { chromium } from './playwright.mjs';
const SRC = new URL('../src/', import.meta.url).pathname, anda = d => readdirSync(d, { withFileTypes: true }).flatMap(e => /^(node_modules|public|taller|humanforge)$/.test(e.name) && e.isDirectory() ? [] : e.isDirectory() ? anda(d + e.name + '/') : e.name.endsWith('.js') ? [d + e.name] : []);
/** Literales de un archivo: comillas, y plantillas con sus huecos vacíos. Salta comentarios y expresiones regulares. */
function literales(s) {
  const l = []; let i = 0, previo = '';
  const consola = () => /(console\.\w+|Error)\(\s*$/.test(s.slice(Math.max(0, i - 24), i)); // eso lo lee quien programa, no quien juega
  const lee = fin => { while (i < s.length) { const c = s[i]; if (fin && c === '}') { i++; return; }
    if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); if (i < 0) i = s.length; continue; } if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i) + 2; continue; }
    if (c === '/' && /[(,=:[!&|?{};\n]|^$/.test(previo)) { let k = i + 1, cl = false; for (; k < s.length && s[k] !== '\n'; k++) { if (s[k] === '\\') k++; else if (s[k] === '[') cl = true; else if (s[k] === ']') cl = false; else if (s[k] === '/' && !cl) break; } i = k + 1; previo = ')'; continue; }
    if (c === "'" || c === '"') { let t = ''; const calla = consola(); i++; while (i < s.length && s[i] !== c) { if (s[i] === '\\') { i++; t += s[i] === 'n' ? '\n' : s[i]; } else t += s[i]; i++; } i++; if (!calla) l.push([t]); previo = ')'; continue; }
    if (c === '`') { const t = [''], calla = consola(); i++; while (i < s.length && s[i] !== '`') { if (s[i] === '\\') { t[t.length - 1] += s[++i]; i++; } else if (s[i] === '$' && s[i + 1] === '{') { i += 2; lee(true); t.push(''); } else t[t.length - 1] += s[i++]; } i++; if (!calla) l.push(t); previo = ')'; continue; }
    if (c === '{') { i++; previo = '{'; lee(true); previo = '}'; continue; } if (!/\s/.test(c) || c === '\n') previo = c; i++; } };
  lee(false); return l;
}
const frases = new Set(); for (const f of anda(SRC)) for (const t of literales(readFileSync(f, 'utf8'))) frases.add(JSON.stringify([f.slice(SRC.length), t]));
const srv = await preview({ configFile: new URL('../vite.config.js', import.meta.url).pathname, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), base = `http://127.0.0.1:${srv.httpServer.address().port}/`, nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await nav.newPage({ viewport: { width: 1280, height: 720 } }); await p.addInitScript(a => localStorage.setItem('poniente.ajustes', a), JSON.stringify({ calidad: 'personal', escala: 50, sombras: 'no', aa: 'no', pos: false, vegetacion: 'baja', fps: '0.3', pausaOculta: false }));
await p.goto(base + '?prueba&idioma=en'); await p.waitForFunction(() => window.poniente && !poniente.ocupado && document.querySelector('.menu-lista'), null, { timeout: 90000 });
const malas = await p.evaluate(l => {
  // lo que delata al español: sus letras propias o palabras que el inglés no tiene
  const huele = t => /[áéíóúñ¿¡]/i.test(t) || /(^|[^\p{L}])(el|la|los|las|un|una|de|del|al|que|en|con|por|para|tu|te|se|no hay|y|es|su|sus|sin|ya|más|lo|casa|dragón)(?=[^\p{L}]|$)/iu.test(t), r = [];
  for (const j of l) { const [f, t0] = JSON.parse(j), u = t0[0], t = t0.length > 1 || !/^ | $/.test(u) ? t0 : [...(u[0] === ' ' ? [''] : []), u, ...(u.at(-1) === ' ' ? [''] : [])], junto = t.join(''); if (!/\p{L}{2}/u.test(junto) || !/\s/.test(junto.trim()) || !huele(junto) || /[<>={}]|^\.|^[a-z-]+\.|px|rgba?\(/.test(junto)) continue; const s = t.join('Westeros'), x = poniente.tr(s); if (huele(x.replaceAll('Westeros', '')) && huele(poniente.tr(t.join('3')))) r.push(`${f}: «${s}» → «${x}»`); }
  // en los menús, una palabra suelta que no cambia también es un descuido, salvo nombres propios y las que son iguales
  const IGUALES = /^(Ultra|Audio|Español|English|Protanopia|Deuteranopia|Tritanopia|Escape|Conquest of|Westeros|Three\.js\.|Arrow\w+)$/;
  for (const j of l) { const [f, t] = JSON.parse(j); if (f.startsWith('cliente/pantallas/') && t.length === 1 && /^[A-ZÁÉÍÓÚ][\p{L}. ]{2,}$/u.test(t[0]) && !IGUALES.test(t[0]) && poniente.tr(t[0]) === t[0]) r.push(`${f}: «${t[0]}» no cambia`); }
  return r;
}, [...frases]);
console.log(malas.join('\n')); console.log(frases.size, 'literales;', malas.length, 'con restos de español');
// y ahora en pantalla: menú, ajustes, elección, patio, mapa, diario, consejo, pausa y vuelo
const listo = () => p.waitForFunction(() => !poniente.ocupado && !document.querySelector('.carga'), null, { timeout: 90000 }), visto = new Map();
const mira = async sitio => { await p.waitForTimeout(150); const l = await p.evaluate(() => { const r = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, t = n.data.trim(); if (t && t !== 'Español' && !n.parentElement.closest('style,script,[lang=es],[lang=x-valyrio]') && (/[áéíóúñ¿¡]/i.test(t) || /(^|\s)(el|la|los|las|una|del|que|con|para|está|muy)(\s|$)/i.test(t))) r.push(t); } for (const e of document.querySelectorAll('[aria-label],[title],[placeholder]')) for (const a of ['aria-label', 'title', 'placeholder']) { const t = e.getAttribute(a); if (t && !e.closest('[lang=es]') && /[áéíóúñ¿¡]|(^|\s)(el|la|los|las|del|para)\s/i.test(t)) r.push(t); } return r; }); for (const t of l) if (!visto.has(t)) visto.set(t, sitio); };
const boton = t => p.locator('button', { hasText: t }).first().click({ timeout: 20000 });
try {
  await mira('menú'); for (const t of ['Credits', 'Settings']) { await boton(t); await mira(t); for (const q of await p.locator('.pestana').all()) { await q.click(); await mira(t); } const v = p.locator('[aria-label=Multiplayer] button', { hasText: /Back|Close|Cancel/ }); if (await v.count()) await v.first().click(); else await p.keyboard.press('Escape'); await p.waitForTimeout(400); }
  await boton('Play'); await p.locator('[data-casa="targaryen"]').click({ timeout: 30000 }); await p.waitForSelector('[data-persona]', { timeout: 100000 }); await mira('elección'); await p.locator('.etiqueta').first().click(); await mira('charla'); await p.locator('.respuesta.jura').click(); await mira('juramento'); await p.locator('[data-empezar]').click(); await p.waitForTimeout(300); await listo(); await mira('patio');
  for (const k of ['m', 'j', 'b', 'Escape']) { await p.keyboard.press(k); await p.waitForTimeout(500); await mira('tecla ' + k); for (const q of await p.locator('.velo .pestana, .velo [role=tab]').all()) { await q.click({ timeout: 3000 }).catch(() => {}); await mira('tecla ' + k); } await p.keyboard.press('Escape'); await p.waitForTimeout(400); }
  await p.evaluate(() => poniente.alMundo('drogon')); await listo(); await p.waitForFunction(() => poniente.vuelo?.fase === 'vuela', null, { timeout: 60000 }); await p.waitForTimeout(1500); await mira('vuelo');
} catch (e) { visto.set('el recorrido se ha cortado: ' + e.message.split('\n')[0], 'recorrido'); }
for (const [t, s] of visto) console.log(`En pantalla (${s}): «${t}»`); malas.push(...visto.keys()); console.log(visto.size, 'textos en español vistos en pantalla');
// lo que el propio traductor dio por perdido durante el recorrido: quitando nombres de tecla, unidades y el título partido, no puede quedar nada
const VALE = /^(\p{Lu}|NE|SE|NW|SW|W A S D|MSAA \dx|\d+ km\/h|Three\.js\.|Wester|s)$/u; for (const t of await p.evaluate(() => poniente.sinTraducir())) if (!VALE.test(t)) { malas.push(t); console.log(`Sin clave: «${t}»`); }
if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '/ingles.jpg', type: 'jpeg' });
await nav.close(); srv.httpServer.close(); process.exit(malas.length ? 1 : 0);
