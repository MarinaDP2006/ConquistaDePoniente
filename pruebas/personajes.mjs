import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'vite';
import { CASAS } from '../src/cliente/datos/casas.js';

const trae = () => {
  for (const base of [import.meta.url, process.cwd() + '/x.js']) {
    try { return createRequire(base)('playwright'); } catch { /* siguiente */ }
  }
  console.error('Falta Playwright: npm install --no-save playwright && npx playwright install chromium');
  process.exit(2);
};
const { chromium } = trae();
const salida = new URL('./capturas-personajes/', import.meta.url);
await mkdir(salida, { recursive: true });
const servidor = await createServer({
  configFile: new URL('../vite.config.js', import.meta.url).pathname,
  server: { host: '127.0.0.1', port: 4200, strictPort: true },
  logLevel: 'error',
});
let navegador;
const fallos = [];
try {
  await servidor.listen();
  const base = servidor.resolvedUrls.local[0];
  navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [casa, ficha] of Object.entries(CASAS)) {
    const ids = ficha.orden;
    assert.equal(ids.length, 3, casa + ' debe mostrar sus tres personajes');
    const pagina = await navegador.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
    const errores = [];
    pagina.on('pageerror', e => errores.push(e.message));
    pagina.on('console', m => { if (m.type() === 'error') errores.push(m.text().slice(0, 400)); });
    try {
      const url = new URL('/taller/personas.html', base);
      url.searchParams.set('ids', ids.join(','));
      url.searchParams.set('vista', 'cara');
      url.searchParams.set('vel', '0');
      await pagina.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await pagina.waitForFunction(() => document.title === 'listo', null, { timeout: 90000 });
      await pagina.waitForTimeout(350);
      const estado = await pagina.evaluate(() => ({
        ids: window.personasIds ?? [],
        errores: window.personasErrores ?? [],
        canvas: document.querySelectorAll('canvas').length,
        ancho: document.querySelector('canvas')?.width ?? 0,
        alto: document.querySelector('canvas')?.height ?? 0,
      }));
      if (estado.canvas === 1 && estado.ancho > 0 && estado.alto > 0) {
        await pagina.screenshot({ path: new URL(casa + '.png', salida).pathname, fullPage: true });
      }
      const fallo = {
        casa, esperados: ids, cargados: estado.ids,
        erroresModelo: estado.errores, erroresNavegador: errores,
        canvas: estado.canvas, resolucion: [estado.ancho, estado.alto],
      };
      if (estado.ids.join('|') !== ids.join('|') || estado.errores.length || errores.length || estado.canvas !== 1 || !estado.ancho || !estado.alto) {
        fallos.push(fallo);
        console.error('FALLO ' + casa + ': ' + JSON.stringify(fallo));
      } else {
        console.log(casa + ': ' + ids.join(', ') + ' renderizados; captura guardada.');
      }
    } finally {
      await pagina.close();
    }
  }
  if (fallos.length) throw new Error('Fallos de galería: ' + JSON.stringify(fallos));
  console.log('Galería de rostros: 27/27 personajes cargados en nueve grupos de casa.');
} finally {
  await navegador?.close();
  await servidor.close();
}
