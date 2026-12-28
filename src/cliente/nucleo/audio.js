// Sonido sintetizado en vivo: viento, mar, lluvia, fuego, pasos, música modal por casa y el rugido de turno.
import { ajustes, alCambiar } from './ajustes.js';
let c, bus = {}, ruido, amb = [], mus = null, casaMus = 'targaryen';\nlet pistaActiva = null, versionPista = 0;\nconst cachePistas = new Map();
const vol = () => { if (!c) return; for (const [k, a] of [['general', 'volGeneral'], ['musica', 'volMusica'], ['ambiente', 'volAmbiente'], ['efectos', 'volEfectos'], ['interfaz', 'volInterfaz']]) bus[k].gain.setTargetAtTime((ajustes[a] / 100) ** 1.6, c.currentTime, .05); };
export function despierta() {
  if (c) { if (c.state === 'suspended') c.resume(); return; } const A = window.AudioContext; if (!A) return; c = new A();
  bus.general = c.createGain(); const lim = c.createDynamicsCompressor(); bus.general.connect(lim).connect(c.destination); for (const k of ['musica', 'ambiente', 'efectos', 'interfaz']) (bus[k] = c.createGain()).connect(bus.general);
  const n = c.sampleRate * 4; ruido = c.createBuffer(1, n, c.sampleRate); const d = ruido.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; d[i] = (Math.random() * 2 - 1) * .35 + b * 4; }
  const L = c.sampleRate * 2.6, ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < L; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 2.6; } bus.eco = c.createConvolver(); bus.eco.buffer = ir; const g = c.createGain(); g.gain.value = .3; bus.eco.connect(g).connect(bus.musica);
  vol(); if (!pistaActiva) musica(casaMus); if (ultimoAmb) ambiente(...ultimoAmb);
}
alCambiar(vol); let ultimoAmb = null;
const capa = (tipo, f, q, g, lfo, prof) => { const s = c.createBufferSource(), fi = c.createBiquadFilter(), ga = c.createGain(), o = c.createOscillator(), og = c.createGain(); s.buffer = ruido; s.loop = true; s.playbackRate.value = .9 + Math.random() * .2; fi.type = tipo; fi.frequency.value = f; fi.Q.value = q; ga.gain.value = g; o.frequency.value = lfo; og.gain.value = g * prof; o.connect(og).connect(ga.gain); s.connect(fi).connect(ga).connect(bus.ambiente); s.start(0, Math.random() * 3); o.start(); amb.push(s, o); };
export function ambiente(bioma, cielo, mar, fuego) {
  ultimoAmb = [bioma, cielo, mar, fuego]; if (!c) return; for (const n of amb) { try { n.stop ? n.stop() : clearInterval(n); } catch { clearInterval(n); } } amb = []; if (!bioma) return;
  capa('bandpass', { nieve: 420, montana: 520, desierto: 300, volcan: 220 }[bioma] ?? 360, .7, { montana: .34, nieve: .26, costa: .28 }[bioma] ?? .15, .11, .55); if (mar) capa('lowpass', 480, .4, .22, .13, .7); if (cielo === 'tormenta') capa('highpass', 2600, .3, .1, .3, .15); if (fuego) capa('bandpass', 900, 2.2, .035, 6.3, .8); if (bioma === 'volcan') capa('lowpass', 70, 1, .6, .07, .6);
  if (['verde', 'dominio'].includes(bioma)) amb.push(setInterval(() => { if (Math.random() < .5) { const f = 2300 + Math.random() * 1700; for (let i = 0; i < 2 + Math.random() * 4; i++) nota(f * (1 + Math.random() * .12), .07, .025, 'sine', bus.ambiente, i * .11, f * .85); } }, 1900)); if (['costa'].includes(bioma)) amb.push(setInterval(() => { if (Math.random() < .35) for (let i = 0; i < 3; i++) nota(1250, .22, .02, 'triangle', bus.ambiente, i * .3, 820); }, 4200));
}
function nota(f, d, v, tipo, sal, ret = 0, f2) { if (!c || c.state !== 'running') return; const t = c.currentTime + ret, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(sal); o.start(t); o.stop(t + d + .05); }
function soplo(f, d, v, sal, tipo = 'bandpass', q = 1, f2, ret = 0) { if (!c || c.state !== 'running') return; const t = c.currentTime + ret, s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain(); s.buffer = ruido; fi.type = tipo; fi.frequency.setValueAtTime(f, t); if (f2) fi.frequency.exponentialRampToValueAtTime(f2, t + d); fi.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .08); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fi).connect(g).connect(sal); s.start(t, Math.random() * 3); s.stop(t + d + .05); }
// --- música: cuerda pulsada y bordón, un modo y un pulso por casa
const MODOS = { targaryen: [98, [0, 1, 4, 5, 7, 8, 10], .62], stark: [87.3, [0, 2, 3, 5, 7, 8, 10], .82], lannister: [110, [0, 2, 3, 5, 7, 8, 11], .66], baratheon: [98, [0, 2, 3, 5, 7, 9, 10], .5], tyrell: [130.8, [0, 2, 4, 5, 7, 9, 11], .5], martell: [110, [0, 1, 4, 5, 7, 8, 11], .44], greyjoy: [82.4, [0, 1, 3, 5, 7, 8, 10], .78], arryn: [123.5, [0, 2, 4, 6, 7, 9, 11], .74], tully: [116.5, [0, 2, 4, 5, 7, 9, 10], .58] };
function cuerda(f, v, ret) { const t = c.currentTime + ret, g = c.createGain(), fi = c.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.setValueAtTime(f * 9, t); fi.frequency.exponentialRampToValueAtTime(f * 1.6, t + 1.4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + 2.4); for (const [m, k] of [[1, 1], [2.003, .28]]) { const o = c.createOscillator(), q = c.createGain(); o.type = 'triangle'; o.frequency.value = f * m; q.gain.value = k; o.connect(q).connect(fi); o.start(t); o.stop(t + 2.5); } fi.connect(g); g.connect(bus.musica); g.connect(bus.eco); }
export function musica(casa) {
  casaMus = casa; if (!c || pistaActiva) return; if (mus?.casa === casa) return; if (mus) { clearInterval(mus.i); mus.g.gain.setTargetAtTime(0, c.currentTime, .6); const v = mus; setTimeout(() => v.o.forEach(o => o.stop()), 3000); }
  const [r, m, p] = MODOS[casa] ?? MODOS.targaryen, g = c.createGain(), fi = c.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.value = 520; g.gain.value = 0; g.gain.setTargetAtTime(.055, c.currentTime, 2.5); const o = [r, r * 1.5, r * 2.004].map((f, i) => { const x = c.createOscillator(), h = c.createGain(); x.type = 'sawtooth'; x.frequency.value = f; h.gain.value = [1, .45, .3][i]; x.connect(h).connect(fi); x.start(); return x; }); fi.connect(g); g.connect(bus.musica); g.connect(bus.eco);
  let gr = 4, paso = 0; const i = setInterval(() => { if (c.state !== 'running') return; paso++; const sil = paso % 32 > 23; if (sil && Math.random() < .8) return; if (paso % 8 === 1) cuerda(r * [1, 1, 1.5, 4 / 3][(paso >> 3) % 4], .16, 0); if (Math.random() < (paso % 2 ? .72 : .4)) { gr = Math.max(0, Math.min(13, gr + [-2, -1, -1, 1, 1, 2, 3, -3][Math.random() * 8 | 0])); cuerda(r * 2 * 2 ** ((m[gr % 7] + 12 * (gr / 7 | 0)) / 12), .085, Math.random() * .02); } }, p * 1000); mus = { casa, i, g, o };
}
function detieneProcedural(fade = .6) {
  if (!mus || !c) return;
  const previous = mus; mus = null; clearInterval(previous.i);
  const now = c.currentTime, duration = Math.max(0, Number(fade) || 0);
  previous.g.gain.cancelScheduledValues(now);
  previous.g.gain.setValueAtTime(previous.g.gain.value, now);
  previous.g.gain.linearRampToValueAtTime(0, now + duration);
  setTimeout(() => previous.o.forEach(o => { try { o.stop(); } catch {} }), duration * 1000 + 80);
}

/**
 * Reproduce una pista original desde /audio/... con caché y crossfade.
 * Debe llamarse tras un gesto del usuario para respetar las políticas del navegador.
 */
export async function reproducePista(url, { loop = true, fade = 1.2, volumen = 1 } = {}) {
  if (typeof url !== 'string' || !url.trim()) throw new TypeError('La URL de audio es obligatoria.');
  despierta(); if (!c) return false;
  if (c.state === 'suspended') await c.resume();
  const version = ++versionPista;
  let buffer = cachePistas.get(url);
  if (!buffer) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('No se pudo cargar la pista (' + response.status + ').');
    buffer = await c.decodeAudioData(await response.arrayBuffer());
    if (version !== versionPista) return false;
    if (cachePistas.size >= 8) cachePistas.delete(cachePistas.keys().next().value);
    cachePistas.set(url, buffer);
  }
  if (version !== versionPista) return false;
  const source = c.createBufferSource(), gain = c.createGain();
  source.buffer = buffer; source.loop = loop;
  source.connect(gain).connect(bus.musica);
  const now = c.currentTime, duration = Math.max(0, Number(fade) || 0);
  const level = Math.max(0, Math.min(1, Number(volumen) || 0));
  gain.gain.setValueAtTime(0, now);
  if (duration) gain.gain.linearRampToValueAtTime(level, now + duration);
  else gain.gain.setValueAtTime(level, now);
  const previous = pistaActiva;
  if (previous) {
    previous.gain.gain.cancelScheduledValues(now);
    previous.gain.gain.setValueAtTime(previous.gain.gain.value, now);
    previous.gain.gain.linearRampToValueAtTime(0, now + duration);
    try { previous.source.stop(now + duration + .04); } catch {}
  }
  detieneProcedural(duration);
  pistaActiva = { url, source, gain };
  source.onended = () => { if (pistaActiva?.source === source) pistaActiva = null; };
  source.start(now);
  return true;
}

/** Detiene la pista externa y, por defecto, recupera la música procedural por casa. */
export function detienePista(fade = 1, { fallback = true } = {}) {
  versionPista++;
  const previous = pistaActiva; pistaActiva = null;
  if (!previous || !c) { if (fallback && c) musica(casaMus); return; }
  const now = c.currentTime, duration = Math.max(0, Number(fade) || 0);
  previous.gain.gain.cancelScheduledValues(now);
  previous.gain.gain.setValueAtTime(previous.gain.gain.value, now);
  previous.gain.gain.linearRampToValueAtTime(0, now + duration);
  try { previous.source.stop(now + duration + .04); } catch {}
  if (fallback) setTimeout(() => { if (!pistaActiva && c?.state === 'running') musica(casaMus); }, duration * 1000 + 60);
}

export const son = {
  pasa: () => nota(620, .06, .05, 'triangle', bus.interfaz), pulsa: () => { nota(330, .16, .1, 'triangle', bus.interfaz, 0, 220); soplo(1800, .07, .1, bus.interfaz, 'highpass'); }, abre: () => soplo(700, .35, .22, bus.interfaz, 'bandpass', .8, 2200), cierra: () => soplo(1900, .28, .2, bus.interfaz, 'bandpass', .8, 500), no: () => nota(150, .25, .14, 'triangle', bus.interfaz, 0, 110),
  jura: () => { for (const [i, k] of [1, 1.5, 2, 3].entries()) nota(196 * k, 2.2, .09, 'triangle', bus.interfaz, i * .12); soplo(5200, .9, .1, bus.interfaz, 'bandpass', 9, 6100); }, logro: () => [1, 1.25, 1.5, 2].forEach((k, i) => nota(392 * k, .7, .07, 'triangle', bus.interfaz, i * .1)),
  paso: (t, r) => soplo({ nieve: 1500, arena: 1100, piedra: 420, madera: 240, tierra: 330 }[t] ?? 360, t === 'nieve' ? .17 : .1, r ? .34 : .2, bus.efectos, 'bandpass', t === 'madera' ? 3 : 1), salto: () => soplo(500, .2, .16, bus.efectos), cae: f => { soplo(140, .3, Math.min(.8, .2 + f * .05), bus.efectos, 'lowpass'); }, agua: () => soplo(900, .5, .24, bus.efectos, 'bandpass', .7, 380), duele: () => nota(130, .3, .2, 'sawtooth', bus.efectos, 0, 70), habilidad: () => { soplo(300, .9, .35, bus.efectos, 'bandpass', 1.4, 2400); nota(220, 1, .1, 'triangle', bus.efectos, 0, 440); },
  desenvaina: () => { soplo(3200, .42, .16, bus.efectos, 'bandpass', 6, 6800); nota(2100, .5, .03, 'triangle', bus.efectos, .1, 2600); }, tajo: p => soplo(p ? 420 : 760, p ? .4 : .22, .3, bus.efectos, 'bandpass', 1.6, p ? 1500 : 2300), golpe: () => { soplo(260, .16, .75, bus.efectos, 'lowpass', .8, 90); soplo(2400, .07, .22, bus.efectos, 'highpass'); }, choque: () => { for (const [f, d] of [[1720, .5], [2630, .36], [4150, .22]]) nota(f * (1 + Math.random() * .04), d, .075, 'triangle', bus.efectos); soplo(4200, .1, .32, bus.efectos, 'highpass'); }, desvio: () => { for (const f of [2093, 3136, 4700]) nota(f, .9, .09, 'triangle', bus.efectos); soplo(5000, .16, .4, bus.efectos, 'highpass'); }, cuerpo: () => { soplo(120, .35, .7, bus.efectos, 'lowpass'); soplo(1600, .2, .12, bus.efectos, 'bandpass', 2); }, madera: () => { soplo(310, .2, .8, bus.efectos, 'bandpass', 2.4, 140); nota(170, .16, .16, 'square', bus.efectos, 0, 80); }, orden: () => { nota(196, .5, .12, 'sawtooth', bus.efectos, 0, 262); nota(294, .45, .06, 'sawtooth', bus.efectos, .05, 392); }, cuerno: () => { nota(110, 2, .22, 'sawtooth', bus.efectos, 0, 147); nota(165, 1.9, .1, 'sawtooth', bus.efectos, .05, 220); }, ballesta: () => { soplo(900, .14, .6, bus.efectos, 'bandpass', 3, 240); nota(95, .3, .22, 'triangle', bus.efectos, 0, 55); }, arde: () => soplo(700, 1.4, .4, bus.efectos, 'bandpass', .7, 260),
  ruge: (k = 1) => { nota(95 * k, 1.9, .4, 'sawtooth', bus.efectos, 0, 46 * k); nota(142 * k, 1.6, .22, 'square', bus.efectos, .05, 61 * k); soplo(700, 1.9, .7, bus.efectos, 'bandpass', .8, 190); }, voz: (v, k = 1) => {
    if (v === 'silbo') { for (const [f, g, r] of [[1480, .06, 0], [1510, .045, .02], [2230, .025, .05]]) { nota(f, .5, g * k, 'sine', bus.efectos, r, f * 1.42); nota(f * 1.42, 1.1, g * k, 'sine', bus.efectos, r + .42, f * .7); } soplo(2100, 1.5, .5 * k, bus.efectos, 'bandpass', 5, 1300); nota(210, 1.2, .16 * k, 'sawtooth', bus.efectos, .1, 96); }
    else if (v === 'clara') { nota(128, 1.8, .36 * k, 'sawtooth', bus.efectos, 0, 62); nota(256, 1.3, .14 * k, 'triangle', bus.efectos, .06, 118); soplo(1050, 1.8, .6 * k, bus.efectos, 'bandpass', 1.1, 300); }
    else { nota(92, 2, .42 * k, 'sawtooth', bus.efectos, 0, 40); nota(139, 1.6, .24 * k, 'square', bus.efectos, .05, 58); nota(310, .9, .06 * k, 'sawtooth', bus.efectos, .04, 130); soplo(760, 2, .8 * k, bus.efectos, 'bandpass', .8, 180); }
  }, fuego: () => soplo(420, 2.3, .85, bus.efectos, 'lowpass', .6, 1500), aleteo: () => soplo(130, .45, .5, bus.efectos, 'lowpass', .7, 60),
};
/** Voz: un murmullo tonal al ritmo de la frase (no hay actores contratados; el presupuesto se lo comió un dragón). */
export function murmullo(txt, grave = 1) { if (!c || c.state !== 'running') return; const n = Math.min(26, txt.length / 5); for (let i = 0; i < n; i++) { const f = (105 + Math.random() * 45) * grave; nota(f, .13, .05, 'sawtooth', bus.efectos, i * .115 + Math.random() * .03, f * (.85 + Math.random() * .25)); } }
