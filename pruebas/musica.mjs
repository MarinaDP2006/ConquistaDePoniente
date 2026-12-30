// Las diez pistas de música y quién suena en cada momento. npm run build && node pruebas/musica.mjs
// PARTE=archivos mira solo los MP3 · PARTE=juego solo el juego. No sustituye a un par de oídos: mide, no juzga.
import { existsSync, readFileSync } from 'node:fs'; import { preview } from 'vite'; import { chromium } from './playwright.mjs';
const CASAS = ['targaryen', 'stark', 'lannister', 'baratheon', 'tyrell', 'martell', 'greyjoy', 'arryn', 'tully'], PISTAS = ['menu-principal', ...CASAS.map(c => 'casas/' + c)], PARTE = process.env.PARTE;
const srv = await preview({ configFile: new URL('../vite.config.js', import.meta.url).pathname, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'silent' }), base = `http://127.0.0.1:${srv.httpServer.address().port}/`;
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let mal = 0;
const ok = (c, t, d = '') => { console.log(`${c ? 'bien' : 'MAL '}  ${t}${c ? '' : ' ' + JSON.stringify(d)}`); if (!c) mal++; };
const POCO = { idioma: 'es', calidad: 'personal', escala: 50, sombras: 'no', aa: 'no', pos: false, vegetacion: 'baja', rayos: 'no', fps: '0.3', pausaOculta: false };

async function archivos() {
  for (const k of PISTAS) { // el archivo en sí: cabecera de la primera trama
    const f = new URL(`../src/cliente/public/music/${k}.mp3`, import.meta.url); if (!existsSync(f)) { ok(false, `${k}: existe`); continue; }
    const b = readFileSync(f); let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0; while (!(b[i] === 0xff && (b[i + 1] & 0xe0) === 0xe0) && i < 9000) i++;
    ok(b.length > 1e6 && b[i + 1] >> 1 === 0x7d && b[i + 2] >> 4 === 14 && (b[i + 2] >> 2 & 3) === 0 && b[i + 3] >> 6 !== 3, `${k}: MP3 de 320 kb/s, 44,1 kHz y estéreo (${(b.length / 1e6).toFixed(1)} MB)`, [b.length, ...b.subarray(i, i + 4)]);
  }
  const p = await nav.newPage(); await p.route('**/vacia', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await p.goto(base + 'vacia'); const L = [];
  for (const k of PISTAS) L.push([k, await p.evaluate(async url => {
    const c = new OfflineAudioContext(2, 48000, 48000), r = await fetch(url); if (!r.ok) return { estado: r.status }; const b = await c.decodeAudioData(await r.arrayBuffer()), sr = 48000, [x, y] = [b.getChannelData(0), b.getChannelData(1)], n = b.length;
    // sonoridad percibida (BS.1770: realce de agudos, corte de graves y dos puertas)
    const K = (e, B, A) => { const s = new Float64Array(e.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < e.length; i++) { const v = B[0] * e[i] + B[1] * x1 + B[2] * x2 - A[0] * y1 - A[1] * y2; x2 = x1; x1 = e[i]; y2 = y1; y1 = v; s[i] = v; } return s; };
    const pesa = e => K(K(e, [1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, .73248077421585]), [1, -2, 1], [-1.99004745483398, .99007225036621]), X = pesa(x), Y = pesa(y), P = []; for (let i = 0; i + .4 * sr <= n; i += .1 * sr | 0) { let e = 0; for (let j = i; j < i + .4 * sr; j++) e += X[j] ** 2 + Y[j] ** 2; P.push(e / (.4 * sr)); }
    const lu = e => -.691 + 10 * Math.log10(e), media = q => q.reduce((a, v) => a + v, 0) / q.length, q1 = P.filter(v => lu(v) > -70), q2 = q1.filter(v => lu(v) > lu(media(q1)) - 10); let pico = 0, hueco = 0, h = 0, raro = 0; for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(x[i]), Math.abs(y[i])); if (a > pico) pico = a; if (!Number.isFinite(x[i])) raro++; h = a < .0008 ? h + 1 : 0; if (h > hueco) hueco = h; }
    const rms = (a, l) => { let e = 0; for (let i = 0; i < l; i++) { const j = (a + i + n) % n; e += x[j] ** 2 + y[j] ** 2; } return 10 * Math.log10(e / l + 1e-12); }; return { dura: b.duration, canales: b.numberOfChannels, lufs: lu(media(q2)), pico, hueco: hueco / sr, raro, antes: rms(n - .4 * sr | 0, .4 * sr | 0), despues: rms(0, .4 * sr | 0) };
  }, base + `music/${k}.mp3`)]);
  for (const [k, r] of L) { ok(r.dura >= 90 && r.dura <= 150 && r.canales === 2 && !r.raro, `${k}: se descodifica y dura ${r.dura?.toFixed(1)} s`, r); ok(r.pico < 1 && r.hueco < .25, `${k}: ni satura (${r.pico?.toFixed(2)}) ni tiene silencios`, r); ok(Math.abs(r.antes - r.despues) < 9, `${k}: el final y el principio casan (${r.antes?.toFixed(0)} y ${r.despues?.toFixed(0)} dB)`, r); }
  const V = L.map(([, r]) => r.lufs); ok(Math.max(...V) - Math.min(...V) < 1.5, `sonoridad pareja: de ${Math.min(...V).toFixed(1)} a ${Math.max(...V).toFixed(1)} LUFS`, V); await p.close();
}

/** Espía de Web Audio: cuántas pistas largas hay sonando de verdad y con cuánta ganancia sale la música. */
const espia = () => { const vivas = new Set(), S = AudioBufferSourceNode.prototype, a = S.start, z = S.stop; S.start = function (...q) { if (this.loop && this.buffer?.duration > 60) { vivas.add(this); this.addEventListener('ended', () => vivas.delete(this)); } return a.apply(this, q); }; window.__pistas = () => vivas.size; };
async function abre(cx, avisos) { const p = await cx.newPage(); p.on('pageerror', e => avisos.push(e.message)); p.on('console', m => m.type() === 'error' && avisos.push(m.text())); p.on('response', r => r.status() >= 400 && avisos.push(r.status() + ' ' + r.url())); await p.addInitScript(espia); return p; }
const suena = p => p.evaluate(() => window.poniente?.queSuena()), espera = (p, casa, t = 20000) => p.waitForFunction(c => { const q = window.poniente?.queSuena(); return q?.casa === c && window.__pistas() === 1; }, casa, { timeout: t }).then(() => true, () => false), menu = p => p.waitForSelector('.menu-lista button', { timeout: 60000 });
async function juego() {
  const avisos = [], cx = await nav.newContext({ viewport: { width: 1280, height: 720 } }), p = await abre(cx, avisos); await p.addInitScript(a => { if (!localStorage.getItem('poniente.ajustes')) localStorage.setItem('poniente.ajustes', a); }, JSON.stringify(POCO));
  await p.goto(base + '?prueba'); await menu(p); await p.waitForFunction(() => window.poniente, null, { timeout: 60000 }); ok(!await suena(p) && !avisos.length, 'antes de tocar nada no suena ni protesta', avisos);
  await p.mouse.click(5, 5); ok(await espera(p, 'poniente'), 'con el primer toque entra la música del menú', await suena(p)); const q = await suena(p); ok(q && q.bucle[1] - q.bucle[0] > 90 && q.bucle[1] - q.bucle[0] === q.T, `el bucle va de ${q?.bucle[0].toFixed(4)} a ${q?.bucle[1].toFixed(3)} s`, q);
  await p.waitForTimeout(2500); const m1 = await suena(p); await p.locator('.menu-lista button', { hasText: 'Un jugador' }).click(); await p.waitForSelector('nav.casas button', { timeout: 90000 }); ok(await espera(p, 'stark'), 'al elegir casa suena la suya', await suena(p));
  const a = await suena(p); await p.evaluate(() => document.querySelector('nav.casas button[data-casa=stark]').click()); await p.waitForTimeout(1500); const b = await suena(p); ok(b.casa === 'stark' && b.seg > a.seg, 'pulsar la misma casa no la reinicia', [a, b]);
  for (const c of ['tully', 'martell', 'greyjoy']) await p.evaluate(c => document.querySelector(`nav.casas button[data-casa=${c}]`).click(), c); await p.waitForTimeout(300); const max = await p.evaluate(() => window.__pistas()); ok(await espera(p, 'greyjoy') && max <= 2, 'cambiando deprisa se queda la última, y sola', [max, await suena(p)]);
  for (const c of CASAS.filter(c => c !== 'greyjoy')) { await p.evaluate(c => document.querySelector(`nav.casas button[data-casa=${c}]`).click(), c); ok(await espera(p, c), `suena ${c}`, await suena(p)); }
  await p.evaluate(() => window.poniente.ajusta({ volMusica: 0 })); await p.evaluate(() => document.querySelector('nav.casas button[data-casa=stark]').click()); await espera(p, 'stark');
  await p.keyboard.press('Escape'); if (!await p.locator('.menu-lista').count()) await p.keyboard.press('Escape'); await menu(p); ok(await espera(p, 'poniente', 60000), 'al volver al menú vuelve la suya', await suena(p)); const m2 = await suena(p); ok(m2 && m2.seg >= m1.seg - .2, `y sigue por donde iba (${m1.seg.toFixed(1)} → ${m2?.seg.toFixed(1)} s)`, m2); ok(await p.evaluate(() => window.poniente.ajustes.volMusica === 0), 'el silencio aguanta los cambios de pantalla');
  await p.reload(); await menu(p); await p.waitForFunction(() => window.poniente, null, { timeout: 60000 }); await p.mouse.click(5, 5); ok(await espera(p, 'poniente') && await p.evaluate(() => window.poniente.ajustes.volMusica === 0), 'y al recargar la página sigue en silencio'); await p.evaluate(() => window.poniente.ajusta({ volMusica: 60 }));
  ok(!avisos.length, 'sin errores, sin archivos perdidos y sin pistas dobles', avisos); await cx.close();
}
/** El mundo de verdad: la partida suena a su casa, y la tierra ajena a la de su dueño. */
async function mundo() {
  const avisos = [], cx = await nav.newContext({ viewport: { width: 640, height: 360 } }), p = await abre(cx, avisos); await p.addInitScript(a => localStorage.setItem('poniente.ajustes', a), JSON.stringify(POCO)); await p.goto(base + '?prueba'); await menu(p); await p.waitForFunction(() => window.poniente, null, { timeout: 60000 }); await p.mouse.click(5, 5);
  const llega = async (casa, persona, zona, debe) => { await p.evaluate(([c, q, z]) => { const e = window.poniente.estado?.casa === c ? window.poniente.estado : window.poniente.nueva(c, q); e.zona = z; e.pos = null; window.poniente.entra(e); }, [casa, persona, zona]); const bien = await espera(p, debe, 30000); await p.waitForFunction(z => !window.poniente.ocupado && window.poniente.campo && window.poniente.estado.zona === z, zona, { timeout: 200000 }); ok(bien && (await suena(p))?.casa === debe, `${casa} en ${zona}: suena ${debe}`, await suena(p)); };
  await llega('stark', 'ned', 'invernalia', 'stark'); const a = await suena(p); await p.keyboard.press('KeyO'); await p.waitForTimeout(1200); await p.keyboard.press('Escape'); await p.waitForTimeout(800); const b = await suena(p); ok(b.casa === 'stark' && b.seg !== a.seg && await p.evaluate(() => window.__pistas()) === 1, 'abrir y cerrar los ajustes no la toca', [a, b]);
  await llega('stark', 'ned', 'aguasdulces', 'tully'); ok(!avisos.length, 'el mundo suena sin errores', avisos); await cx.close();
}
async function falta() {
  const avisos = [], cx = await nav.newContext({ viewport: { width: 1280, height: 720 } }), p = await abre(cx, avisos); await p.addInitScript(a => localStorage.setItem('poniente.ajustes', a), JSON.stringify(POCO)); await p.route('**/music/casas/tully.mp3', r => r.fulfill({ status: 404, body: '' }));
  await p.goto(base + '?prueba'); await menu(p); await p.mouse.click(5, 5); await p.locator('.menu-lista button', { hasText: 'Un jugador' }).click(); await p.waitForSelector('nav.casas button', { timeout: 90000 }); await espera(p, 'stark'); await p.evaluate(() => document.querySelector('nav.casas button[data-casa=tully]').click());
  ok(await p.waitForFunction(() => window.__pistas() === 0 && !window.poniente.queSuena(), null, { timeout: 15000 }).then(() => true, () => false), 'si falta la pista de una casa, no suena la de otra en su lugar', await suena(p)); ok(avisos.some(t => /Música: no se ha podido cargar .*tully\.mp3/.test(t)), 'y lo dice claro en la consola', avisos);
  await p.evaluate(() => document.querySelector('nav.casas button[data-casa=stark]').click()); ok(await espera(p, 'stark'), 'el juego sigue y la siguiente casa suena'); await cx.close();
}
if (PARTE !== 'juego') await archivos(); if (PARTE !== 'archivos') await Promise.all([juego().then(falta), mundo()]);
await nav.close(); srv.httpServer.close(); console.log(mal ? mal + ' MAL' : 'Todo en orden'); process.exit(mal ? 1 : 0);
