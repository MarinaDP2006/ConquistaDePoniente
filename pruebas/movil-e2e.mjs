import { chromium } from 'playwright';
import { preview } from 'vite';

const srv = await preview({ configFile: new URL('../vite.config.js', import.meta.url).pathname, preview: { port: 4202, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
try {
  await page.goto('http://127.0.0.1:4202/?prueba-movil');
  await page.waitForFunction(() => window.poniente && !poniente.ocupado, null, { timeout: 60000 });
  const inicial = await page.evaluate(() => ({
    dpr: devicePixelRatio,
    pixelRatio: poniente.motor?.r?.getPixelRatio?.() ?? 0,
    ancho: document.documentElement.clientWidth,
    scrollAncho: document.documentElement.scrollWidth,
    calidad: poniente.ajustes?.calidad ?? 'auto'
  }));
  if (inicial.scrollAncho > inicial.ancho + 1) throw new Error('La página presenta desbordamiento horizontal en móvil');
  if (inicial.pixelRatio > 1.26) throw new Error('El renderizador no limita el pixel ratio en móvil: ' + inicial.pixelRatio);
  await page.evaluate(() => { const e = poniente.nueva('stark', 'jon'); poniente.entra(e); });
  await page.waitForFunction(() => poniente.campo?.z?.id === 'invernalia' && !poniente.ocupado, null, { timeout: 90000 });
  await page.waitForTimeout(5000);
  const metrics = await page.evaluate(() => ({
    fps: poniente.motor?.fps ?? 0,
    pixelRatio: poniente.motor?.r?.getPixelRatio?.() ?? 0,
    canvas: [poniente.motor?.r?.domElement?.width ?? 0, poniente.motor?.r?.domElement?.height ?? 0],
    viewport: [innerWidth, innerHeight],
    geometries: poniente.motor?.r?.info?.memory?.geometries ?? 0
  }));
  if (!metrics.fps) throw new Error('No se pudo medir el renderizado 3D en viewport móvil');
  if (errors.length) throw new Error('Errores de navegador: ' + errors.join(' | '));
  console.log('Móvil emulado Chromium/SwiftShader (no sustituye pruebas en dispositivos físicos): ' + JSON.stringify({ inicial, ...metrics }));
} finally {
  await context.close();
  await browser.close();
  await new Promise(resolve => srv.httpServer.close(resolve));
}
