// Sonido sintetizado en vivo: ráfagas, olas que rompen, hoguera que chasca, pasos de talón y punta, acero que vibra y gargantas de dragón.
// Nada es una grabación: todo sale de fórmulas, así que no pesa, no se repite igual dos veces y no debe derechos a nadie.
import { ajustes, alCambiar } from './ajustes.js';
let c, bus = {}, ruido, amb = [], mus = null, casaMus = 'targaryen', pistaCasa = null, pistaPortada = null;
const volumenPista = () => Math.min(1, Math.max(0, (ajustes.volGeneral / 100) ** 1.6 * (ajustes.volMusica / 100) ** 1.6));
const detienePista = a => { if (!a) return; a.pause(); try { a.currentTime = 0; } catch { /* el archivo aún no está listo */ } };
const detieneSintetizador = () => { if (!mus) return; clearInterval(mus.i); if (c) mus.g.gain.setTargetAtTime(0, c.currentTime, .35); const anterior = mus; mus = null; setTimeout(() => anterior.o.forEach(o => { try { o.stop(); } catch { /* ya terminó */ } }), 3000); };
const vol = () => { const v = volumenPista(); if (pistaCasa) pistaCasa.volume = v; if (pistaPortada) pistaPortada.volume = v; if (!c) return; for (const [k, a] of [['general', 'volGeneral'], ['musica', 'volMusica'], ['ambiente', 'volAmbiente'], ['efectos', 'volEfectos'], ['interfaz', 'volInterfaz']]) bus[k].gain.setTargetAtTime((ajustes[a] / 100) ** 1.6, c.currentTime, .05); };
export function despierta() {
  if (c) { if (c.state === 'suspended') c.resume(); for (const a of [pistaCasa, pistaPortada]) if (a?.paused) a.play().catch(() => false); return; } const A = window.AudioContext; if (!A) return; c = new A();
  bus.general = c.createGain(); const lim = c.createDynamicsCompressor(); bus.general.connect(lim).connect(c.destination); for (const k of ['musica', 'ambiente', 'efectos', 'interfaz']) (bus[k] = c.createGain()).connect(bus.general);
  const n = c.sampleRate * 4; ruido = c.createBuffer(1, n, c.sampleRate); const d = ruido.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; d[i] = (Math.random() * 2 - 1) * .35 + b * 4; }
  const L = c.sampleRate * 2.6, ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < L; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 2.6; } bus.eco = c.createConvolver(); bus.eco.buffer = ir; const g = c.createGain(); g.gain.value = .3; bus.eco.connect(g).connect(bus.musica);
  const rf = bus.sala = c.createConvolver(), rg = c.createGain(); rf.buffer = ir; rg.gain.value = .16; bus.efectos.connect(rf).connect(rg).connect(bus.general); vol(); if (casaMus) musica(casaMus); for (const a of [pistaCasa, pistaPortada]) if (a?.paused) a.play().catch(() => false); if (ultimoAmb) ambiente(...ultimoAmb);
}
alCambiar(vol); let ultimoAmb = null;
const hace = {}, cabe = (n, s) => { const t = c.currentTime; if (t - (hace[n] ?? -9) < s) return false; hace[n] = t; return true; }; // veinte aceros a la vez no son una batalla, son un cajón de cubiertos
const azar = (a, b) => a + Math.random() * (b - a), uno = l => l[Math.random() * l.length | 0], viva = () => c && c.state === 'running';
/** Salida colocada a izquierda o derecha y más o menos lejos. */
function lado(sal, x = azar(-.8, .8), lejos = 0) { const p = c.createStereoPanner(), f = c.createBiquadFilter(); p.pan.value = Math.max(-1, Math.min(1, x)); f.type = 'lowpass'; f.frequency.value = 16000 * (1 - lejos * .85); p.connect(f).connect(sal); return p; }
/** Por dónde sale un golpe: `en` es [cuánto se oye 0..1, lado -1..1]. Sin él, delante de las narices. */
function desde(en) { if (!en) return bus.efectos; const g = c.createGain(); g.gain.value = en[0]; g.connect(bus.efectos); return lado(g, en[1], (1 - en[0]) * .75); }
const oido = en => viva() && !(en && en[0] < .03);
/** Fondo continuo de ruido con dos vaivenes que nunca cuadran entre sí: así una ráfaga no se parece a la anterior. */
const capa = (tipo, f, q, g, lfo, prof, barre = 0) => { const s = c.createBufferSource(), fi = c.createBiquadFilter(), ga = c.createGain(); s.buffer = ruido; s.loop = true; s.playbackRate.value = .9 + Math.random() * .2; fi.type = tipo; fi.frequency.value = f; fi.Q.value = q; ga.gain.value = g; for (const [v, k] of [[lfo, .6], [lfo * .377, .4]]) { const o = c.createOscillator(), og = c.createGain(), ob = c.createGain(); o.frequency.value = v * azar(.85, 1.15); og.gain.value = g * prof * k; ob.gain.value = f * barre * k; o.connect(og).connect(ga.gain); o.connect(ob).connect(fi.frequency); o.start(); amb.push(o); } s.connect(fi).connect(ga).connect(bus.ambiente); s.start(0, Math.random() * 3); amb.push(s); };
const cada = (min, max, f) => { const o = { stop() { clearTimeout(this.i); } }, va = () => { o.i = setTimeout(() => { if (viva()) f(); va(); }, azar(min, max) * 1000); }; va(); amb.push(o); };
/** Una ola: se hincha, rompe y se retira siseando entre los guijarros. */
function ola(v) { const s = lado(bus.ambiente, azar(-.6, .6)), d = azar(3.6, 6); lenta(260, 1100, 420, d, v, s, 'lowpass', .45); lenta(2600, 5200, 3000, d * .9, v * .2, s, 'bandpass', .62, d * .28); }
/** Soplo con subida lenta: `pico` es en qué parte del tiempo llega arriba. */
function lenta(f0, f1, f2, d, v, sal, tipo = 'bandpass', pico = .4, ret = 0, q = .8) { if (!viva()) return; const t = c.currentTime + ret, s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain(); s.buffer = ruido; s.loop = true; fi.type = tipo; fi.Q.value = q; fi.frequency.setValueAtTime(f0, t); fi.frequency.exponentialRampToValueAtTime(f1, t + d * pico); fi.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d * pico); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fi).connect(g).connect(sal); s.start(t, Math.random() * 3); s.stop(t + d + .05); }
const chasca = (sal, v) => { for (let i = 0, n = 1 + Math.random() * 3 | 0; i < n; i++) soplo(azar(1400, 5200), azar(.012, .04), v * azar(.4, 1), sal, 'bandpass', azar(2, 7), undefined, i * azar(.02, .09)); };
const trino = (sal, v) => { const f = azar(2400, 4300), n = 2 + Math.random() * 5 | 0, m = uno([.8, 1.25, 1.5]); for (let i = 0; i < n; i++) { nota(f * (1 + .05 * i), .06, v, 'sine', sal, i * .105, f * m); nota(f * m * .98, .045, v * .6, 'sine', sal, i * .105 + .05, f); } };
const gaviota = sal => { const f = azar(900, 1150); for (let i = 0, n = 2 + Math.random() * 3 | 0; i < n; i++) { nota(f * 1.5, .3, .02, 'sawtooth', sal, i * .36, f); nota(f * 1.52, .28, .012, 'triangle', sal, i * .36 + .01, f * 1.01); } };
const cuervo = sal => { for (let i = 0, n = 1 + Math.random() * 3 | 0; i < n; i++) { const r = i * .42; nota(520, .22, .025, 'sawtooth', sal, r, 390); soplo(1300, .24, .09, sal, 'bandpass', 3, 900, r); } };
const trueno = () => { const s = lado(bus.ambiente, azar(-.9, .9)), d = azar(3, 6); if (Math.random() < .4) soplo(2600, .35, .3, s, 'bandpass', .6, 300); lenta(140, 90, 45, d, .75, s, 'lowpass', .12); lenta(70, 120, 40, d * 1.2, .5, s, 'lowpass', .3, .5); };
const yunque = () => { const s = lado(bus.ambiente, azar(-.7, .7), .55), n = 3 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) metal(1050 * azar(.985, 1.015), .5, i % 2 ? .014 : .026, s, i * azar(.5, .56)); };
export function ambiente(bioma, cielo, mar, fuego) {
  ultimoAmb = [bioma, cielo, mar, fuego]; if (!c) return; for (const n of amb) { try { n.stop(); } catch { /* ya callaba */ } } amb = []; son.llama(0); son.aire(0); if (!bioma) return;
  capa('bandpass', { nieve: 420, montana: 520, desierto: 300, volcan: 220 }[bioma] ?? 360, .7, { montana: .3, nieve: .24, costa: .24, volcan: .16 }[bioma] ?? .12, .11, .6, .45); if (['nieve', 'norte', 'montana', 'volcan'].includes(bioma)) capa('bandpass', 1150, 14, .05, .07, .95, .3); if (['verde', 'dominio', 'norte'].includes(bioma)) capa('highpass', 3400, .3, .016, .17, .9);
  if (mar) { capa('lowpass', 260, .4, .17, .09, .4); cada(2.6, 5.2, () => ola(.24)); } if (cielo === 'tormenta') { capa('highpass', 2600, .3, .075, .3, .2); capa('bandpass', 900, .5, .06, .21, .3); cada(11, 30, trueno); }
  if (fuego) { capa('lowpass', 420, .6, .035, 2.3, .5); cada(.25, 1.5, () => chasca(lado(bus.ambiente), .05)); } if (bioma === 'volcan') { capa('lowpass', 70, 1, .5, .07, .6); cada(14, 34, () => lenta(45, 80, 38, azar(3, 6), .6, bus.ambiente, 'lowpass', .4)); }
  if (['verde', 'dominio', 'norte'].includes(bioma) && cielo !== 'tormenta') cada(1.4, 5.5, () => trino(lado(bus.ambiente, undefined, azar(.1, .7)), .016)); if (['norte', 'nieve', 'montana', 'volcan'].includes(bioma)) cada(9, 26, () => cuervo(lado(bus.ambiente, undefined, .5))); if (mar || bioma === 'costa') cada(5, 15, () => gaviota(lado(bus.ambiente, undefined, .4))); if (bioma === 'desierto') cada(.9, 2.6, () => { const s = lado(bus.ambiente, undefined, .3); for (let i = 0; i < 9; i++) nota(4700, .025, .006, 'sine', s, i * .036); }); if (fuego) cada(16, 45, yunque);
}
function nota(f, d, v, tipo, sal, ret = 0, f2) { if (!c || c.state !== 'running') return; const t = c.currentTime + ret, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(sal); o.start(t); o.stop(t + d + .05); }
function soplo(f, d, v, sal, tipo = 'bandpass', q = 1, f2, ret = 0) { if (!c || c.state !== 'running') return; const t = c.currentTime + ret, s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain(); s.buffer = ruido; fi.type = tipo; fi.frequency.setValueAtTime(f, t); if (f2) fi.frequency.exponentialRampToValueAtTime(f2, t + d); fi.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .08); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fi).connect(g).connect(sal); s.start(t, Math.random() * 3); s.stop(t + d + .05); }
// --- música: cuerda pulsada y bordón, un modo y un pulso por casa
const MODOS = { targaryen: [98, [0, 1, 4, 5, 7, 8, 10], .62], stark: [87.3, [0, 2, 3, 5, 7, 8, 10], .82], lannister: [110, [0, 2, 3, 5, 7, 8, 11], .66], baratheon: [98, [0, 2, 3, 5, 7, 9, 10], .5], tyrell: [130.8, [0, 2, 4, 5, 7, 9, 11], .5], martell: [110, [0, 1, 4, 5, 7, 8, 11], .44], greyjoy: [82.4, [0, 1, 3, 5, 7, 8, 10], .78], arryn: [123.5, [0, 2, 4, 6, 7, 9, 11], .74], tully: [116.5, [0, 2, 4, 5, 7, 9, 10], .58] };
function cuerda(f, v, ret) { const t = c.currentTime + ret, g = c.createGain(), fi = c.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.setValueAtTime(f * 9, t); fi.frequency.exponentialRampToValueAtTime(f * 1.6, t + 1.4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + 2.4); for (const [m, k] of [[1, 1], [2.003, .28]]) { const o = c.createOscillator(), q = c.createGain(); o.type = 'triangle'; o.frequency.value = f * m; q.gain.value = k; o.connect(q).connect(fi); o.start(t); o.stop(t + 2.5); } fi.connect(g); g.connect(bus.musica); g.connect(bus.eco); }
const PISTAS_CASA = {
  arryn: '/music/Arryn_Donde_reinan_las_alturas.mp3',
  tully: '/music/Tully_El_juramento_de_las_aguas.mp3',
};
function musicaSintetica(casa) {
  if (!c || mus?.casa === casa) return;
  detieneSintetizador();
  const [r, m, p] = MODOS[casa] ?? MODOS.targaryen, g = c.createGain(), fi = c.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.value = 520; g.gain.value = 0; g.gain.setTargetAtTime(.055, c.currentTime, 2.5); const o = [r, r * 1.5, r * 2.004].map((f, i) => { const x = c.createOscillator(), h = c.createGain(); x.type = 'sawtooth'; x.frequency.value = f; h.gain.value = [1, .45, .3][i]; x.connect(h).connect(fi); x.start(); return x; }); fi.connect(g); g.connect(bus.musica); g.connect(bus.eco);
  let gr = 4, paso = 0; const i = setInterval(() => { if (c.state !== 'running') return; paso++; const sil = paso % 32 > 23; if (sil && Math.random() < .8) return; if (paso % 8 === 1) cuerda(r * [1, 1, 1.5, 4 / 3][(paso >> 3) % 4], .16, 0); if (Math.random() < (paso % 2 ? .72 : .4)) { gr = Math.max(0, Math.min(13, gr + [-2, -1, -1, 1, 1, 2, 3, -3][Math.random() * 8 | 0])); cuerda(r * 2 * 2 ** ((m[gr % 7] + 12 * (gr / 7 | 0)) / 12), .085, Math.random() * .02); } }, p * 1000); mus = { casa, i, g, o };
}
export function musica(casa) {
  if (casa == null) { casaMus = null; detieneSintetizador(); detienePista(pistaCasa); pistaCasa = null; return; }
  casaMus = casa;
  if (pistaPortada) { detienePista(pistaPortada); pistaPortada = null; }
  const ruta = PISTAS_CASA[casa];
  if (ruta && typeof Audio !== 'undefined') {
    detieneSintetizador();
    if (pistaCasa?.dataset.casa === casa) { if (pistaCasa.paused) pistaCasa.play().catch(() => false); return; }
    detienePista(pistaCasa);
    const audio = new Audio(ruta);
    audio.dataset.casa = casa; audio.loop = true; audio.preload = 'auto'; audio.volume = volumenPista();
    audio.addEventListener('error', () => { if (pistaCasa === audio) { pistaCasa = null; console.error('No se pudo cargar la pista local de ' + casa); } }, { once: true });
    pistaCasa = audio; audio.play().catch(() => false);
    return;
  }
  detienePista(pistaCasa); pistaCasa = null;
  musicaSintetica(casa);
}
/** The Crowned Realm, segunda versión elegida para el menú. No se sustituye por otra pista si falta el MP3 autorizado. */
export function musicaPortada() {
  casaMus = null; detieneSintetizador(); detienePista(pistaCasa); pistaCasa = null;
  if (typeof Audio === 'undefined') return false;
  if (!pistaPortada) {
    const audio = new Audio('/music/the-crown-realm-track-2.mp3');
    audio.loop = true; audio.preload = 'auto';
    audio.addEventListener('error', () => { if (pistaPortada === audio) { pistaPortada = null; console.error('Falta el MP3 autorizado The Crowned Realm, tema 2.'); } }, { once: true });
    pistaPortada = audio;
  }
  pistaPortada.volume = volumenPista();
  return pistaPortada.play().catch(() => false);
}
/** Acero: parciales que no son armónicos, cada uno con su batido, y los agudos mueren antes. */
function metal(f, d, v, sal, ret = 0) { [[1, 1], [1.483, .72], [2.09, .6], [2.76, .5], [3.61, .36], [4.93, .22], [6.31, .13]].forEach(([k, a]) => { const q = f * k * azar(.992, 1.008); nota(q, d / k ** .55, v * a, 'sine', sal, ret); nota(q * 1.0035, d / k ** .6, v * a * .5, 'sine', sal, ret); }); }
const golpazo = (f, d, v, sal = bus.efectos, ret = 0) => nota(f, d, v, 'sine', sal, ret, f * .4);
let onda; /** Garganta: dos cuerdas flojas y su subgrave, un temblor que las rasga, y tres cavidades que se abren y se cierran. `F`: formantes. */
function garganta({ f, d, v, F, sube = 1.25, cae = .5, temblor = 27, aire = .5, sal = bus.efectos, ret = 0 }) {
  if (!viva()) return; if (!onda) { onda = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; onda[i] = Math.tanh(x * 3.4 + .25 * x * x); } } const t = c.currentTime + ret, mz = c.createGain(), ra = c.createGain(), sh = c.createWaveShaper(), env = c.createGain(), fin = c.createBiquadFilter(), T = [], para = t + d + .1; sh.curve = onda; mz.gain.value = .5; ra.gain.value = .62; fin.type = 'lowpass'; fin.frequency.value = 4200;
  const tono = (p, m) => { p.setValueAtTime(f * m * .8, t); p.linearRampToValueAtTime(f * m * sube, t + d * .2); p.linearRampToValueAtTime(f * m, t + d * .55); p.exponentialRampToValueAtTime(f * m * cae, t + d); }; for (const [m, a, o] of [[1, .5, 'sawtooth'], [1.013, .4, 'sawtooth'], [.5, .5, 'triangle'], [1.98, .13, 'square']]) { const x = c.createOscillator(), g = c.createGain(); x.type = o; tono(x.frequency, m); g.gain.value = a; x.connect(g).connect(mz); T.push(x); }
  const w = c.createOscillator(), wg = c.createGain(), rn = c.createBufferSource(), rf = c.createBiquadFilter(), rg = c.createGain(); w.type = 'triangle'; w.frequency.setValueAtTime(temblor * 1.3, t); w.frequency.linearRampToValueAtTime(temblor * .6, t + d); wg.gain.value = .3; w.connect(wg).connect(ra.gain); rn.buffer = ruido; rn.loop = true; rn.playbackRate.value = .35; rf.type = 'lowpass'; rf.frequency.value = 55; rg.gain.value = 1.4; rn.connect(rf).connect(rg).connect(ra.gain); T.push(w, rn);
  const so = c.createBufferSource(), sg = c.createGain(); so.buffer = ruido; so.loop = true; sg.gain.value = aire; so.connect(sg).connect(mz); T.push(so); mz.connect(ra).connect(sh); F.forEach(([a, b, q, g]) => { const x = c.createBiquadFilter(), y = c.createGain(); x.type = 'bandpass'; x.Q.value = q; x.frequency.setValueAtTime(a, t); x.frequency.linearRampToValueAtTime(b, t + d * .25); x.frequency.linearRampToValueAtTime(a * .8, t + d); y.gain.value = g; sh.connect(x).connect(y).connect(env); });
  env.gain.setValueAtTime(.0001, t); env.gain.exponentialRampToValueAtTime(v, t + d * .13); env.gain.setValueAtTime(v, t + d * .45); env.gain.exponentialRampToValueAtTime(.0001, t + d); env.connect(fin).connect(sal); for (const x of T) { x.start(t); x.stop(para); }
}
/** Un fondo que se enciende y se apaga con suavidad: el chorro de fuego y el aire en la cara. */
const lazo = capas => { let n, v = 0; return k => { if (!c || k === v || !n && !k) return; v = k; n ??= capas.map(([tipo, f, q, g, sube]) => { const s = c.createBufferSource(), fi = c.createBiquadFilter(), ga = c.createGain(); s.buffer = ruido; s.loop = true; fi.type = tipo; fi.frequency.value = f; fi.Q.value = q; ga.gain.value = 0; s.connect(fi).connect(ga).connect(bus.efectos); s.start(0, Math.random() * 3); return { fi, ga, f, g, sube }; }); for (const x of n) { x.ga.gain.setTargetAtTime(x.g * k, c.currentTime, k ? .07 : .22); x.fi.frequency.setTargetAtTime(x.f * (1 + x.sube * k), c.currentTime, .2); } }; };
const llama = lazo([['lowpass', 170, .7, .75, .5], ['bandpass', 520, .6, .42, .7], ['highpass', 2400, .3, .05, .4]]), aire = lazo([['bandpass', 240, .6, .3, 2.2], ['bandpass', 900, 2.2, .07, 1.2]]); let tCh = 0;
const ARMA = { // tono y largo del mazazo sordo · agudeza del aire que corta
  filo: [128, .13, .34, 1], fino: [165, .09, .24, 1.45], hacha: [92, .18, .46, .74], mazo: [64, .28, .62, .55], punta: [142, .1, .32, 1.3] };
let ten = 0, tenV = 0, tenI = null;
/** Tambores de pelea: 0 calla, 1 refriega, 2 hay un campeón delante. Se pide en cada cuadro; si dejan de pedirlo (pausa, viaje), calla solo. */
export function tension(k) {
  ten = k; tenV = performance.now(); if (!k || tenI || !c) return; let i = 0;
  tenI = setInterval(() => { if (!ten || performance.now() - tenV > 600) { clearInterval(tenI); tenI = null; return; } if (!viva()) return; const p = i++ % 16, s = bus.musica, da = (f, v) => { golpazo(f, .34, v, s); soplo(f * 5, .09, v * .5, s, 'lowpass', .7, 90); }; if ([0, 6, 10].includes(p)) da(p ? 66 : 54, p ? .3 : .46); if (p === 3 || p === 13 || ten > 1 && p % 2) da(98, .12); if (ten > 1 && !p) cuerda((MODOS[casaMus] ?? MODOS.targaryen)[0] / 2 * (i % 32 > 16 ? 1.06 : 1), .3, 0); }, 190);
}
const PISA = { // talón: tono y fuerza · suela: filtro, dureza y duración
  nieve: { g: [70, .1], s: [1900, 1.2, .13, .3], grano: 5 }, arena: { g: [70, .07], s: [1500, .6, .14, .16], grano: 3 }, piedra: { g: [118, .16], s: [2300, 1.6, .035, .2], grano: 0 }, madera: { g: [185, .14], s: [900, 2.4, .05, .14], grano: 0 }, tierra: { g: [88, .16], s: [760, .8, .08, .17], grano: 2 },
};
export const son = {
  /** Goznes, madera y tranca. Quien se ocupe del sonido puede afinarlos sin tocar a quien llama. */
  puerta: (que = 'abre', material = 'madera', en) => { if (!oido(en)) return; const s = en ? desde(en) : bus.efectos, a = que === 'abre'; for (let i = 0; i < 4; i++) { const f = azar(210, 330) * (a ? 1 + i * .09 : 1.3 - i * .08); lenta(f, f * 1.25, f * .95, .16, .07, s, 'bandpass', 9, i * .14, 14); } golpazo(material === 'hierro' ? 150 : 82, .16, a ? .22 : .5, s); if (!a) soplo(700, .09, .16, s, 'lowpass', .8, 200); },
  campana: () => { if (!viva()) return; for (let i = 0; i < 4; i++) for (const [k, v, d] of [[1, .15, 3], [2.02, .09, 2.2], [2.76, .06, 1.5], [5.4, .03, .7]]) nota(312 * k, d, v, 'sine', bus.efectos, i * 1.15); },
  pasa: () => nota(620, .06, .05, 'triangle', bus.interfaz), pulsa: () => { nota(330, .16, .1, 'triangle', bus.interfaz, 0, 220); soplo(1800, .07, .1, bus.interfaz, 'highpass'); }, abre: () => soplo(700, .35, .22, bus.interfaz, 'bandpass', .8, 2200), cierra: () => soplo(1900, .28, .2, bus.interfaz, 'bandpass', .8, 500), no: () => nota(150, .25, .14, 'triangle', bus.interfaz, 0, 110),
  jura: () => { for (const [i, k] of [1, 1.5, 2, 3].entries()) nota(196 * k, 2.2, .09, 'triangle', bus.interfaz, i * .12); if (c) metal(980, 1.8, .035, bus.interfaz); }, logro: () => [1, 1.25, 1.5, 2].forEach((k, i) => nota(392 * k, .7, .07, 'triangle', bus.interfaz, i * .1)), aro: () => { if (c) metal(1320, 1.3, .03, bus.interfaz); },
  paso: (t, r) => { if (!viva()) return; const p = PISA[t] ?? PISA.tierra, s = lado(bus.efectos, son.pie = son.pie > 0 ? -.12 : .12), k = (r ? 1.5 : 1) * azar(.8, 1.15), a = azar(.9, 1.12), dt = r ? .035 : .075; golpazo(p.g[0] * a, .09, p.g[1] * k, s); soplo(p.s[0] * a, p.s[2], p.s[3] * k, s, 'bandpass', p.s[1]); soplo(p.s[0] * a * 1.25, p.s[2] * .8, p.s[3] * k * .55, s, 'bandpass', p.s[1], undefined, dt); for (let i = 0; i < p.grano; i++) soplo(azar(1600, 4200), .02, p.s[3] * k * .4, s, 'bandpass', 3, undefined, azar(0, p.s[2])); },
  salto: () => { soplo(500, .2, .13, bus.efectos); soplo(1500, .12, .08, bus.efectos, 'bandpass', .8, 2600); }, cae: f => { if (!viva()) return; const v = Math.min(.8, .25 + f * .06); golpazo(95, .22, v); soplo(420, .16, v * .5, bus.efectos, 'lowpass', .8, 120); soplo(2100, .08, v * .18, bus.efectos, 'bandpass', 1); }, agua: () => { if (!viva()) return; lenta(500, 1900, 600, .5, .2, bus.efectos, 'bandpass', .25); for (let i = 0; i < 4; i++) { const f = azar(380, 900); nota(f, .07, .05, 'sine', bus.efectos, azar(.05, .35), f * 1.7); } },
  duele: sexo => garganta({ f: azar(125, 145) * (sexo === 'f' ? 1.6 : 1), d: .34, v: .3, F: [[620, 760, 5, 1], [1150, 1250, 7, .6], [2500, 2500, 8, .2]], sube: 1.3, cae: .7, temblor: 60, aire: .25 }), habilidad: () => { soplo(300, .9, .35, bus.efectos, 'bandpass', 1.4, 2400); nota(220, 1, .1, 'triangle', bus.efectos, 0, 440); },
  desenvaina: () => { if (!viva()) return; lenta(2600, 6800, 7600, .38, .15, bus.efectos, 'bandpass', .8, 0, 5); metal(1980, .9, .022, bus.efectos, .3); }, tajo: (p, { arma = 'filo', en } = {}) => { if (!oido(en)) return; const m = ARMA[arma][3] * azar(.93, 1.07), s = en ? desde(en) : lado(bus.efectos, azar(-.3, .3)); lenta((p ? 260 : 480) * m, (p ? 1500 : 2500) * m, (p ? 300 : 600) * m, (p ? .42 : .24) / m ** .4, .34, s, 'bandpass', .45, 0, 1.6); if (arma !== 'mazo') lenta(3400 * m, 6200 * m, 3000 * m, p ? .3 : .17, .05, s, 'bandpass', .5, .02, 5); },
  /** Un arma que da en alguien. `arma`: con qué. `sobre`: lo que lleva puesto. `k`: con cuánta gana. */
  golpe: ({ arma = 'filo', sobre = 'cuero', k = 1, en } = {}) => {
    if (!oido(en) || !cabe('golpe', .035)) return; const s = desde(en), [f, d, v] = ARMA[arma], u = Math.min(1.35, k); golpazo(f * azar(.9, 1.12), d * u, v * u, s); soplo(1100, .11, .6 * u, s, 'lowpass', .8, 200);
    if (sobre === 'placa') { metal(azar(560, 820), .3, .05 * u, s); soplo(3100, .045, .3 * u, s, 'bandpass', 1.4); } else if (sobre === 'malla') { soplo(5200, .06, .16 * u, s, 'highpass'); for (let i = 0; i < 5; i++) nota(azar(2600, 5200), .05, .02 * u, 'triangle', s, azar(0, .09)); } else if (sobre === 'hueso') { for (let i = 0; i < 4; i++) soplo(azar(1500, 3200), .022, .5 * u, s, 'bandpass', 4, undefined, azar(0, .08)); } else soplo(2600, .035, .24 * u, s, 'bandpass', 1);
    if (arma !== 'mazo' && sobre !== 'hueso') lenta(2300, 1300, 520, .13, .13 * u, s, 'bandpass', .2, .015, 2.2);
  },
  choque: ({ arma = 'filo', sobre, en } = {}) => { if (!oido(en) || !cabe('choque', .05)) return; const s = desde(en), m = arma === 'mazo' ? .55 : arma === 'hacha' ? .78 : 1; if (sobre === 'escudo') { golpazo(135 * m, .16, .4, s); for (const f of [235, 390, 610]) nota(f * azar(.95, 1.05), .1, .15, 'triangle', s, 0, f * .8); metal(azar(820, 1050), .2, .02, s); soplo(1500, .05, .4, s, 'bandpass', 1.2); return; } metal(azar(1250, 1600) * m, .55, .06, s); soplo(4600, .05, .34, s, 'highpass'); golpazo(180 * m, .06, .2, s); },
  /** Una guardia que se rompe: el acero se aparta y el brazo con él. */
  quiebra: en => { if (!oido(en)) return; const s = desde(en); golpazo(74, .3, .6, s); metal(azar(640, 760), .8, .07, s); lenta(4200, 2200, 900, .3, .2, s, 'bandpass', .15, .02, 3); for (let i = 0; i < 4; i++) soplo(azar(900, 2600), .03, .3, s, 'bandpass', 3, undefined, azar(.01, .12)); },
  /** Coge aire y levanta el arma: lo que viene pesa. Quien lo oye, se aparta. */
  aviso: (f, en) => { if (!oido(en)) return; const s = desde(en); garganta({ f: f * .8, d: .55, v: .34, F: [[420, 640, 4, 1], [980, 1200, 6, .5]], sube: 1.35, cae: .9, temblor: 34, aire: .5, sal: s }); lenta(900, 3600, 5200, .5, .1, s, 'bandpass', .85, 0, 7); },
  /** Voces de pelea. `f`: el tono de cada garganta, siempre el mismo para la misma persona. */
  grito: (tipo, f, en) => { if (!oido(en) || !cabe('grito', .16)) return; const [d, v, sube, cae, te, aire] = { esfuerzo: [azar(.16, .26), .36, 1.12, .8, 30, .35], dolor: [azar(.26, .4), .27, 1.45, .7, 55, .3], muerte: [azar(.6, .95), .3, 1.3, .42, 42, .5] }[tipo], a = azar(.9, 1.12), g = f > 170 ? 1.16 : 1; garganta({ f: f * a, d, v, F: [[560 * g, 790 * g, 5, 1], [1080 * g, 1320 * g, 7, .6], [2550 * g, 2700 * g, 8, .22]], sube, cae, temblor: te, aire, sal: desde(en) }); },
  desvio: () => { if (!viva()) return; metal(azar(1850, 2100), 1.25, .07, bus.efectos); lenta(3000, 7200, 5200, .3, .16, bus.efectos, 'bandpass', .3, 0, 4); },
  cuerpo: ({ sobre = 'malla', suelo = 'tierra', en } = {}) => { if (!oido(en) || !cabe('cuerpo', .06)) return; const s = desde(en), duro = suelo === 'piedra' || suelo === 'madera'; for (const [r, v] of [[0, .16], [.17, .28]]) { golpazo(duro ? 104 : 80, .26, v, s, r); soplo(duro ? 900 : 560, .22, v * 1.4, s, 'lowpass', .8, 140, r); } if (suelo === 'nieve' || suelo === 'arena') soplo(1900, .3, .16, s, 'bandpass', 1, 900, .17); if (sobre === 'placa' || sobre === 'malla') for (let i = 0; i < (sobre === 'placa' ? 5 : 3); i++) metal(sobre === 'placa' ? azar(620, 1500) : azar(1900, 3100), .16, sobre === 'placa' ? .018 : .01, s, .1 + i * .07); }, madera: () => { if (!viva()) return; golpazo(150, .1, .2); for (const f of [310, 480, 790]) nota(f, .13, .2, 'triangle', bus.efectos, 0, f * .85); for (let i = 0; i < 5; i++) soplo(azar(900, 2800), .03, .24, bus.efectos, 'bandpass', 3, undefined, azar(.01, .16)); },
  orden: () => { for (const [f, r] of [[196, 0], [262, .17]]) garganta({ f, d: .3, v: .16, F: [[560, 640, 6, 1], [1050, 1300, 7, .6], [2600, 2600, 8, .25]], sube: 1.05, cae: .85, temblor: 5, aire: .06, ret: r }); }, cuerno: () => { for (const [f, v, r] of [[110, .4, 0], [165, .16, .04]]) garganta({ f, d: 2.3, v, F: [[230, 420, 2, 1], [520, 780, 2.4, .55], [1100, 1300, 4, .16]], sube: 1.02, cae: .96, temblor: 4.5, aire: .05, ret: r }); }, ballesta: () => { if (!viva()) return; golpazo(130, .2, .4); nota(210, .22, .16, 'triangle', bus.efectos, 0, 150); soplo(1700, .05, .5, bus.efectos, 'bandpass', 2); lenta(3200, 1500, 700, .32, .14, bus.efectos, 'bandpass', .12, .03, 4); },
  arde: () => { if (!viva()) return; lenta(180, 900, 260, 1.7, .5, bus.efectos, 'lowpass', .2); for (let i = 0; i < 12; i++) chasca(bus.efectos, azar(.1, .24)); },
  ruge: (k = 1) => { garganta({ f: 74 * k, d: 2.5, v: 1, F: [[260, 520, 2.6, 1], [620, 1150, 3.4, .7], [1700, 2300, 4, .22]], temblor: 24 }); golpazo(48 * k, 1.4, .4); },
  voz: (v, k = 1) => { // cada uno con su garganta: Drogon ronca desde el pecho, Syrax canta limpio, Caraxes silba por ese cuello interminable
    if (v === 'silbo') { garganta({ f: 168, d: 1.7, v: .55 * k, F: [[900, 1700, 6, 1], [2100, 3100, 9, .8], [420, 520, 3, .4]], sube: 1.9, cae: .45, temblor: 38, aire: .9 }); if (viva()) { lenta(1500, 3300, 1200, 1.5, .5 * k, bus.efectos, 'bandpass', .35, .08, 13); nota(1480, 1.1, .035 * k, 'sine', bus.efectos, .15, 2350); } }
    else if (v === 'clara') { garganta({ f: 118, d: 2.1, v: .8 * k, F: [[420, 820, 4, 1], [980, 1650, 6, .75], [2300, 2900, 7, .28]], sube: 1.7, cae: .55, temblor: 17, aire: .35 }); garganta({ f: 236, d: 1.5, v: .16 * k, F: [[800, 1500, 6, 1]], sube: 1.8, cae: .6, temblor: 9, aire: .1, ret: .1 }); }
    else { garganta({ f: 58, d: 2.9, v: 1.05 * k, F: [[250, 520, 2.4, .8], [620, 1150, 3, 1], [1600, 2400, 4, .42]], sube: 1.35, cae: .55, temblor: 21, aire: .6 }); garganta({ f: 87, d: 2.1, v: .35 * k, F: [[330, 700, 3, 1], [1200, 1500, 5, .4]], temblor: 33, ret: .12 }); if (viva()) golpazo(48, 1.6, .25 * k); }
  },
  /** Lo que contesta un dragón a media voz: ni rugido ni silencio. */
  gruñe: v => { const f = v === 'silbo' ? 122 : v === 'clara' ? 84 : 46; garganta({ f, d: azar(.9, 1.3), v: .5, F: v === 'silbo' ? [[700, 1100, 6, 1], [1900, 2400, 9, .5]] : [[210, 340, 3, 1], [560, 760, 4, .4]], sube: 1.12, cae: .7, temblor: v === 'silbo' ? 30 : 15, aire: .5 }); if (viva()) lenta(300, 700, 200, 1.1, .16, bus.efectos, 'bandpass', .7, .2); },
  /** Una pata que cae. `k`: lo que pesa. */
  zarpa: (k = 1) => { if (!viva()) return; const s = lado(bus.efectos, azar(-.4, .4)); golpazo(52, .3, .3 * k, s); soplo(240, .22, .5 * k, s, 'lowpass', .8, 90); for (let i = 0; i < 3; i++) soplo(azar(900, 2400), .03, .08 * k, s, 'bandpass', 3, undefined, azar(.02, .14)); },
  /** Cuero, hebillas y mano en la escama: quien sube o baja de la silla. */
  cuero: () => { if (!viva()) return; lenta(520, 1100, 640, .34, .12, bus.efectos, 'bandpass', .5, 0, 6); metal(azar(2300, 2900), .2, .012, bus.efectos, .12); soplo(1500, .06, .12, bus.efectos, 'bandpass', 2, undefined, .05); },
  /** Acero que resbala por acero cuando dos filos se traban. */
  traba: ({ en } = {}) => { if (!oido(en) || !cabe('choque', .05)) return; const s = en ? desde(en) : lado(bus.efectos, azar(-.3, .3)); metal(azar(1500, 2300), .4, .045, s); lenta(4200, 7400, 3600, .26, .12, s, 'bandpass', .35, .02, 5); },
  /** Una batalla o un abordaje que suena a lo lejos. `k`: 0..1 según lo cerca que esté; `x`: a qué lado. */
  refriega: (k, x = 0) => { if (!viva() || k < .02) return; const s = lado(bus.efectos, x + azar(-.25, .25), 1 - k), r = Math.random(); if (r < .16) son.golpe({ arma: uno(['filo', 'hacha', 'mazo', 'punta']), sobre: uno(['placa', 'malla', 'cuero']), en: [k * .8, x] }); else if (r < .28) son.choque({ sobre: 'escudo', en: [k * .8, x] }); else if (r < .55) metal(azar(1100, 2400), azar(.25, .7), .05 * k, s); else if (r < .75) golpazo(azar(90, 160), .14, .25 * k, s); else garganta({ f: azar(115, 175), d: azar(.3, .8), v: .2 * k, F: [[600, 820, 5, 1], [1150, 1400, 7, .5]], sube: 1.3, cae: .75, temblor: azar(8, 40), aire: .3, sal: s }); },
  /** Andanada: cuerdas primero, silbido después. */
  andanada: (k, x = 0) => { if (!viva() || k < .02) return; const s = lado(bus.efectos, x, 1 - k); for (let i = 0; i < 6; i++) nota(azar(150, 230), .1, .07 * k, 'triangle', s, azar(0, .3), 110); lenta(3800, 2400, 1100, 1.1, .16 * k, s, 'bandpass', .3, .15, 3); },
  /** Madera que cruje, se parte y se va al fondo. */
  naufragio: (k, x = 0) => { if (!viva() || k < .02) return; const s = lado(bus.efectos, x, 1 - k); for (let i = 0; i < 5; i++) { const f = azar(120, 420), r = azar(0, 1.6); nota(f, .35, .16 * k, 'triangle', s, r, f * .7); soplo(azar(700, 2000), .06, .3 * k, s, 'bandpass', 3, undefined, r); } lenta(160, 700, 90, 3, .5 * k, s, 'lowpass', .5, .4); },
  fuego: () => { if (!viva()) return; lenta(120, 1500, 420, .9, .8, bus.efectos, 'lowpass', .22); golpazo(62, .4, .5); },
  /** El chorro mientras dura, de 0 a 1. Se llama en cada cuadro. */
  llama: k => { llama(k); if (k && viva() && c.currentTime > tCh) { tCh = c.currentTime + azar(.05, .2); chasca(bus.efectos, .11); } },
  /** El aire en la cara según se vuela, de 0 a 1. */
  aire: k => aire(Math.round(k * 12) / 12),
  aleteo: () => { if (!viva()) return; const s = lado(bus.efectos, azar(-.15, .15)); lenta(70, 330, 85, .62, .7, s, 'lowpass', .38); lenta(380, 1150, 450, .5, .34, s, 'bandpass', .42); golpazo(62, .22, .2, s, .16); for (let i = 0; i < 3; i++) soplo(azar(700, 1500), .03, .1, s, 'bandpass', 2, undefined, .2 + i * .03); },
};
const VOCAL = { a: [760, 1250], e: [480, 1850], i: [310, 2250], o: [500, 900], u: [340, 760] };
/** Voz: el murmullo de quien habla en la habitación de al lado, con las vocales de la propia frase. No hay actores contratados; el presupuesto se lo comió un dragón. */
export function murmullo(txt, grave = 1) {
  if (!viva()) return; const l = [...txt.normalize('NFD').toLowerCase().matchAll(/([aeiou])|([.,;:!?…])/g)].slice(0, 40), t0 = c.currentTime + .04, o = c.createOscillator(), a = c.createBiquadFilter(), b = c.createBiquadFilter(), ga = c.createGain(), gb = c.createGain(), e = c.createGain(), base = azar(98, 116) * grave, alto = grave > 1.3 ? 1.16 : 1; let t = t0; o.type = 'sawtooth'; a.type = b.type = 'bandpass'; a.Q.value = 5; b.Q.value = 9; ga.gain.value = .9; gb.gain.value = .4; e.gain.setValueAtTime(0, t0);
  const fin = l.length * .15; for (const [m, v] of l) { if (!v) { t += .16; continue; } const d = azar(.11, .18), [x, y] = VOCAL[m], f = base * (1.22 - .34 * Math.min(1, (t - t0) / (fin || 1))) * azar(.93, 1.09); o.frequency.setTargetAtTime(f, t, .03); a.frequency.setTargetAtTime(x * alto, t, .022); b.frequency.setTargetAtTime(y * alto, t, .022); e.gain.setTargetAtTime(azar(.16, .24), t, .016); e.gain.setTargetAtTime(.012, t + d * .68, .02); if (Math.random() < .35) soplo(azar(2800, 5200), .035, .03, bus.efectos, 'bandpass', 1.5, undefined, t - c.currentTime - .02); t += d; }
  e.gain.setTargetAtTime(0, t, .04); o.connect(a).connect(ga).connect(e); o.connect(b).connect(gb).connect(e); e.connect(bus.efectos); o.start(t0); o.stop(t + .3);
}
