// Renderiza diez muestras musicales de 30 segundos y comprueba nivel, silencio y diferencias.
import { chromium } from './playwright.mjs';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const casas = ['portada', 'targaryen', 'stark', 'lannister', 'baratheon', 'tyrell', 'martell', 'greyjoy', 'arryn', 'tully'];
const sv = await createServer({ server: { port: +(process.env.PUERTO ?? 5392), host: '127.0.0.1', hmr: false }, logLevel: 'error' });
await sv.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
const errores = [];
page.on('pageerror', e => errores.push(e.message));
await page.route('**/vacia', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
await page.goto(sv.resolvedUrls.local[0] + 'vacia');
let fallos = 0;
const firmas = new Set();
const wavDir = process.env.WAV_MUSICA || process.env.WAV;
if (wavDir) mkdirSync(wavDir, { recursive: true });

for (const casa of casas) {
  try {
    const r = await page.evaluate(async ({ casa, guardar }) => {
      Math.random = () => .37; // semilla fija: la diferencia medida debe venir del diseño de cada casa, no del azar.
      const tasa = 44100, duracion = 30;
      const ctx = new OfflineAudioContext(1, tasa * duracion, tasa);
      const { crearMusica } = await import('/nucleo/musica.js');
      const motor = crearMusica(ctx, ctx.destination);
      motor.renderizar(casa, duracion, 'calma');
      const audio = await ctx.startRendering(), x = audio.getChannelData(0);
      let pico = 0, energia = 0, cruces = 0, nan = false, hash = 2166136261;
      for (let i = 0; i < x.length; i++) {
        const v = x[i];
        if (!Number.isFinite(v)) nan = true;
        pico = Math.max(pico, Math.abs(v)); energia += v * v;
        if (i && x[i - 1] * v < 0) cruces++;
        if (i % 97 === 0) hash = Math.imul(hash ^ (Math.round(v * 100000) | 0), 16777619) >>> 0;
      }
      let base64 = null;
      if (guardar) {
        const bytes = new Uint8Array(44 + x.length * 2), view = new DataView(bytes.buffer);
        const put = (s, at) => { for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i); };
        put('RIFF', 0); view.setUint32(4, 36 + x.length * 2, true); put('WAVEfmt ', 8);
        view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
        view.setUint32(24, tasa, true); view.setUint32(28, tasa * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
        put('data', 36); view.setUint32(40, x.length * 2, true);
        for (let i = 0; i < x.length; i++) view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), true);
        let bin = ''; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
        base64 = btoa(bin);
      }
      return { pico, rms: Math.sqrt(energia / x.length), cruces, nan, hash, base64 };
    }, { casa, guardar: !!wavDir });
    firmas.add(r.hash);
    const bien = !r.nan && r.pico > .002 && r.pico < .98 && r.rms > .0005 && r.rms < .3;
    if (!bien) fallos++;
    console.log((bien ? 'bien ' : 'MAL  ') + casa + ': pico ' + r.pico.toFixed(3) + ', RMS ' + r.rms.toFixed(4) + ', cruces ' + r.cruces);
    if (wavDir && r.base64) writeFileSync(join(wavDir, casa + '-30s.wav'), Buffer.from(r.base64, 'base64'));
  } catch (e) { fallos++; console.error('MAL  ' + casa + ': ' + e.message); }
}
if (firmas.size !== casas.length) { fallos++; console.error('MAL  Los diez temas no han generado firmas distintas.'); }
if (errores.length) { fallos += errores.length; console.error('Errores de navegador:', errores); }
await browser.close();
await sv.close();
console.log(wavDir ? 'WAV de 30 segundos guardados en ' + wavDir : 'Para exportar WAV: WAV=carpeta node pruebas/musica.mjs');
console.log(fallos ? fallos + ' comprobaciones fallidas' : 'Diez temas distintos, sin saturación ni errores.');
process.exit(fallos ? 1 : 0);
