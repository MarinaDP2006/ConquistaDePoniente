// El menú sale sin esperar por el mundo, y quien pulsa antes de que el mundo llegue entra igual. Sin `?prueba`, como lo abre cualquiera. npm run build && node pruebas/arranque.mjs
import { preview } from 'vite';
import { gzipSync } from 'node:zlib';
import { chromium } from './playwright.mjs';
const srv = await preview({ configFile: new URL('../vite.config.js', import.meta.url).pathname, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'silent' }), base = `http://127.0.0.1:${srv.httpServer.address().port}/`, nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let fallos = 0;
const ok = (c, t) => { console.log(`${c ? 'bien' : 'MAL '}  ${t}`); if (!c) fallos++; }, POCO = { idioma: 'es', calidad: 'personal', escala: 50, sombras: 'no', aa: 'no', pos: false, vegetacion: 'baja', fps: '0.3', pausaOculta: false }, TOPE = 300_000 /* lo escrito para el juego */, TOPE_MOTOR = 450_000 /* Babylon, que también dibuja la portada */, MUNDO = /\/(juego|historia|arquero)-[^/]*\.js$/; // el mundo y lo que trae consigo: baja de fondo, y el menú tiene que salir sin nada de ello
async function caso(nombre, f) {
  const cx = await nav.newContext({ viewport: { width: 1280, height: 720 } }), p = await cx.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); await p.addInitScript(a => localStorage.setItem('poniente.ajustes', a), JSON.stringify(POCO));
  try { await f(p); ok(!err.length, `${nombre}: sin errores ${err.join(' | ')}`); } catch (e) { ok(false, `${nombre}: ${e.message.split('\n')[0]}`); } await cx.close();
}
const menu = p => p.waitForSelector('.menu-lista button', { timeout: 60000 }), nuevo = p => p.locator('.menu-lista button', { hasText: /^Jugar/ }).click();
await Promise.all([
  caso('menú solo', async p => {
    const codigo = [], motor = []; let suelta; const espera = new Promise(r => { suelta = r; }); await p.route(MUNDO, async r => { await espera; await r.continue(); });
    p.on('response', async r => { if (/\.(js|css)$/.test(r.url()) && !MUNDO.test(r.url())) (/\/babylon[^/]*\.js$/.test(r.url()) ? motor : codigo).push(r.body().then(b => gzipSync(b).length)); });
    await p.goto(base); await menu(p); const suma = async l => (await Promise.all(l)).reduce((a, b) => a + b, 0), kb = await suma(codigo), mo = await suma(motor); ok(kb < TOPE, `el menú sale con el mundo sin descargar y ${Math.round(kb / 1000)} kB de código (tope ${TOPE / 1000})`); ok(mo > 0 && mo < TOPE_MOTOR, `y el motor de dibujo pesa ${Math.round(mo / 1000)} kB (tope ${TOPE_MOTOR / 1000})`);
    await nuevo(p); await p.waitForSelector('.carga'); ok(true, 'al pulsar antes de tiempo sale la pantalla de carga'); suelta(); await p.waitForSelector('[data-persona]', { timeout: 120000 }); await p.waitForFunction(() => !document.querySelector('.carga'), null, { timeout: 20000 }); ok(true, 'y se llega a elegir persona');
  }),
  caso('sin conexión', async p => {
    await p.route('**/juego-*.js', r => r.abort()); await p.goto(base); await menu(p); await nuevo(p); await p.waitForSelector('.fallo', { timeout: 20000 }); ok(await p.locator('.fallo button', { hasText: 'Reintentar' }).count() === 1, 'si el mundo no llega, lo dice y deja reintentar');
    await p.unroute('**/juego-*.js'); await p.locator('.fallo button').click(); await menu(p); await nuevo(p); await p.waitForSelector('[data-persona]', { timeout: 120000 }); ok(true, 'y al reintentar entra');
  }),
]);
await nav.close(); srv.httpServer.close(); process.exit(fallos ? 1 : 0);
