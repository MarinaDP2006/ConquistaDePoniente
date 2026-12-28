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
    partida.zona = 'castillonegro';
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

  await page.evaluate(() => {
    poniente.vuelo.mundo.state.heading = Math.PI;
    poniente.vuelo.mundo.syncDragon();
    poniente.vuelo.telemetria = poniente.vuelo.mundo.telemetry();
  });
  const landmarksBefore = await page.evaluate(() => poniente.vuelo.telemetria.landmarksLoaded);
  assert.ok(landmarksBefore > 0, 'se ha cargado el landmark del Muro antes del recorrido');
  await page.screenshot({ path: new URL('vuelo-muro-landmark.png', out).pathname, fullPage: false });

  const before = await page.evaluate(() => ({ ...poniente.vuelo.telemetria.position }));
  await page.keyboard.down('KeyW');
  const beyond = await page.evaluate(() => {
    for (let i = 0; i < 1200; i++) poniente.vuelo.avanza(1 / 60, poniente.motor.cam);
    poniente.motor.r.render(poniente.vuelo.escena, poniente.motor.cam);
    return { ...poniente.vuelo.telemetria, position: { ...poniente.vuelo.telemetria.position } };
  });
  await page.keyboard.up('KeyW');
  assert.ok(beyond.map.y < 296, 'el vuelo cruza físicamente Más Allá del Muro');
  assert.equal(beyond.region, 'mas-alla-del-muro', 'la telemetría identifica Más Allá del Muro');
  await page.screenshot({ path: new URL('vuelo-mas-alla-del-muro.png', out).pathname, fullPage: false });

  const turn = await page.evaluate(() => {
    const map = poniente.vuelo.telemetria.map, dx = (840 - map.x) * 100, dz = (1714 - map.y) * 100;
    const target = Math.atan2(dx, dz), current = poniente.vuelo.telemetria.heading;
    const delta = ((target - current + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    return { key: delta >= 0 ? 'KeyD' : 'KeyA', frames: Math.ceil(Math.abs(delta) / .72 * 60) + 2, target };
  });
  await page.keyboard.down(turn.key);
  await page.evaluate(frames => { for (let i = 0; i < frames; i++) poniente.vuelo.avanza(1 / 60, poniente.motor.cam); }, turn.frames);
  await page.keyboard.up(turn.key);
  const alignment = await page.evaluate(target => {
    const current = poniente.vuelo.telemetria.heading;
    return Math.abs(((target - current + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
  }, turn.target);
  assert.ok(alignment < .08, 'el giro al sur se completa con controles de vuelo');

  await page.keyboard.down('KeyW');
  const end = await page.evaluate(async () => {
    const map = poniente.vuelo.telemetria.map;
    const distance = Math.hypot((840 - map.x) * 100, (1714 - map.y) * 100);
    const steps = Math.ceil(distance / 260 * 60) + 600;
    for (let i = 0; i < steps; i += 200) {
      const batch = Math.min(200, steps - i);
      for (let j = 0; j < batch; j++) poniente.vuelo.avanza(1 / 60, poniente.motor.cam);
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    poniente.motor.r.render(poniente.vuelo.escena, poniente.motor.cam);
    return {
      map: { ...poniente.vuelo.telemetria.map },
      region: poniente.vuelo.telemetria.region,
      speed: poniente.vuelo.telemetria.speed,
      chunks: poniente.vuelo.telemetria.chunksLoaded,
      landmarks: poniente.vuelo.telemetria.landmarksLoaded,
      landmarkIds: [...poniente.vuelo.telemetria.landmarkIds],
      position: { ...poniente.vuelo.telemetria.position },
    };
  });
  await page.keyboard.up('KeyW');
  const displacement = Math.hypot(end.position.x - before.x, end.position.z - before.z);
  console.log('Travesía E2E Más Allá del Muro -> Dorne:', JSON.stringify({ before, beyond: beyond.map, end, displacement, turn }));
  assert.ok(end.map.y > 1650, 'el vuelo continuo llega al sur de Poniente');
  assert.equal(end.region, 'dorne', 'la telemetría termina en Dorne');
  assert.ok(displacement > 100000, 'la travesía recorre más de 100 km sin teletransporte');
  assert.ok(end.chunks >= 9, 'se mantienen chunks cargados durante el recorrido largo');
  await page.waitForFunction(() => { if (!poniente.vuelo) return false; poniente.vuelo.avanza(1 / 60, poniente.motor.cam); return poniente.vuelo.telemetria?.landmarkIds?.includes('lanzadelsol'); }, null, { polling: 100, timeout: 90000 });
  const dorneLandmarks = await page.evaluate(() => [...poniente.vuelo.telemetria.landmarkIds]);
  assert.ok(dorneLandmarks.includes('lanzadelsol'), 'Lanza del Sol carga su landmark al llegar a Dorne');
  await page.screenshot({ path: new URL('vuelo-dorne.png', out).pathname, fullPage: false });

  await page.keyboard.press('KeyV');
  await page.waitForTimeout(250);
  assert.ok(await page.evaluate(() => !!poniente.vuelo && poniente.motor.vista === poniente.vuelo), 'rechaza el aterrizaje desde gran altura');
  await page.screenshot({ path: new URL('vuelo-aterrizaje-rechazado.png', out).pathname, fullPage: false });
  console.log('Diagnóstico final navegador:', JSON.stringify({ pageErrors, consoleErrors, failedRequests, badResponses }));
  assert.equal(pageErrors.length, 0, 'la vista de vuelo no produce excepciones JavaScript: ' + pageErrors.join(' | '));
  assert.equal(consoleErrors.length, 0, 'el navegador no registra errores de consola: ' + consoleErrors.join(' | '));
  assert.equal(failedRequests.length, 0, 'no hay peticiones de red fallidas: ' + JSON.stringify(failedRequests));
  assert.equal(badResponses.length, 0, 'no hay respuestas HTTP fallidas: ' + JSON.stringify(badResponses));
  console.log('Vuelo E2E: montaje, cámara, HUD, movimiento, streaming y rechazo de aterrizaje prematuro correctos.');
} finally {
  await browser.close();
  await server.close();
}
