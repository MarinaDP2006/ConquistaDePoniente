import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium } from 'playwright';

const out = new URL('./capturas-mapa/', import.meta.url);
await mkdir(out, { recursive: true });
const server = await preview({
  configFile: new URL('../vite.config.js', import.meta.url).pathname,
  preview: { port: 4201, host: '127.0.0.1', strictPort: true },
  logLevel: 'error',
});
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const pageErrors = [], consoleErrors = [], failedRequests = [], badResponses = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('requestfailed', request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', response => { if (response.status() >= 400) badResponses.push({ status: response.status(), url: response.url() }); });
  await page.addInitScript(() => {
    localStorage.setItem('poniente.ajustes', JSON.stringify({
      calidad: 'baja', escala: 55, sombras: 'no', aa: 'no',
      pos: false, vegetacion: 'baja', distancia: 70, fps: '0',
    }));
  });
  await page.goto('http://127.0.0.1:4201/?prueba');
  await page.waitForFunction(() => window.poniente && !poniente.ocupado, null, { polling: 100, timeout: 90000 });
  const entry = await page.evaluate(async () => {
    const partida = poniente.nueva('targaryen', 'daenerys');
    await poniente.entra(partida);
    return {
      modo: poniente.modo,
      persona: poniente.estado?.persona ?? null,
      zona: poniente.estado?.zona ?? null,
      ocupado: poniente.ocupado,
      campo: !!poniente.campo,
      dragon: !!poniente.campo?.dr,
      alert: document.querySelector('[role="alertdialog"]')?.textContent?.trim() ?? null,
    };
  });
  console.log('Estado tras entrar en partida:', JSON.stringify(entry));
  console.log('Diagnóstico navegador:', JSON.stringify({ pageErrors, consoleErrors, failedRequests, badResponses }));
  assert.equal(entry.modo, 'juego', 'la partida debe entrar en modo juego');
  assert.equal(entry.campo, true, 'la escena de juego debe estar cargada: ' + JSON.stringify(entry));
  assert.equal(entry.dragon, true, 'Daenerys debe tener a Drogon disponible: ' + JSON.stringify(entry));
  assert.equal(entry.ocupado, false, 'la transición debe terminar antes de montar');
  const inputActive = await page.evaluate(() => poniente.inputActive);
  console.log('Input activo tras entrar:', inputActive);
  assert.equal(inputActive, true, 'los controles deben estar activos tras entrar en partida');
  await page.keyboard.press('KeyV');
  await page.waitForFunction(() => poniente.vuelo && poniente.motor.vista === poniente.vuelo && !poniente.ocupado, null, { polling: 100, timeout: 90000 });
  await page.waitForFunction(() => document.querySelector('.hud-vuelo')?.textContent.includes('km/h'), null, { polling: 100, timeout: 30000 });
  await page.waitForFunction(() => { if (!poniente.vuelo) return false; poniente.vuelo.avanza(1 / 60, poniente.motor.cam); return poniente.vuelo.telemetria?.landmarksLoaded > 0; }, null, { polling: 100, timeout: 90000 });
  await page.screenshot({ path: new URL('vuelo-rocadragon-landmark.png', out).pathname, fullPage: false });

  const landmarksBefore = await page.evaluate(() => poniente.vuelo.telemetria.landmarksLoaded);
  assert.ok(landmarksBefore > 0, 'se ha cargado un landmark cercano antes del recorrido');
  const before = await page.evaluate(() => ({ ...poniente.vuelo.telemetria.position }));
  await page.keyboard.down('KeyW');
  const during = await page.evaluate(() => {
    // Avanza el controlador con delta fijo para que SwiftShader no convierta la E2E en una prueba de velocidad del runner.
    for (let i = 0; i < 120; i++) poniente.vuelo.avanza(1 / 60, poniente.motor.cam);
    poniente.motor.r.render(poniente.vuelo.escena, poniente.motor.cam);
    return {
      ...poniente.vuelo.telemetria.position,
      speed: poniente.vuelo.telemetria.speed,
      chunks: poniente.vuelo.telemetria.chunksLoaded,
      landmarks: poniente.vuelo.telemetria.landmarksLoaded,
      region: poniente.vuelo.telemetria.region,
      controls: { ...poniente.vuelo.mundo.controls },
    };
  });
  await page.keyboard.up('KeyW');
  const displacement = Math.hypot(during.x - before.x, during.z - before.z);
  await page.screenshot({ path: new URL('vuelo-mar-abierto.png', out).pathname, fullPage: false });
  console.log('Telemetría vuelo E2E:', JSON.stringify({ before, during, displacement }));
  assert.equal(during.controls.forward, 1, 'W se traduce en avance durante el vuelo');
  assert.ok(during.speed > 25, 'el dragón acelera al mantener avance');
  assert.ok(displacement > 5, 'el dragón se desplaza por el mundo');
  assert.ok(during.chunks >= 9, 'se han cargado chunks alrededor del jugador');
  assert.ok(await page.locator('.hud-vuelo').count() === 1, 'se muestra la telemetría de vuelo');

  await page.keyboard.press('KeyV');
  await page.waitForTimeout(250);
  assert.ok(await page.evaluate(() => !!poniente.vuelo && poniente.motor.vista === poniente.vuelo), 'rechaza el aterrizaje desde gran altura');
  await page.screenshot({ path: new URL('vuelo-aterrizaje-rechazado.png', out).pathname, fullPage: false });
  assert.equal(pageErrors.length, 0, 'la vista de vuelo no produce excepciones JavaScript: ' + pageErrors.join(' | '));
  assert.equal(consoleErrors.length, 0, 'el navegador no registra errores de consola: ' + consoleErrors.join(' | '));
  assert.equal(failedRequests.length, 0, 'no hay peticiones de red fallidas: ' + JSON.stringify(failedRequests));
  assert.equal(badResponses.length, 0, 'no hay respuestas HTTP fallidas: ' + JSON.stringify(badResponses));
  console.log('Vuelo E2E: montaje, cámara, HUD, movimiento, streaming y rechazo de aterrizaje prematuro correctos.');
} finally {
  await browser.close();
  await server.close();
}
