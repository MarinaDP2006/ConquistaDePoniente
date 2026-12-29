// Música original y procedural de Poniente. No descarga recursos ni utiliza muestras externas.
const CASAS = {
  targaryen: { raiz: 73.42, escala: [0, 1, 4, 5, 7, 8, 10], tempo: 76, onda: 'sawtooth', bajo: 'triangle', aire: 0.08, brillo: 0.22, pulso: 0.7, estilo: 'coro', motivo: [0, 7, 8, 4, 1, 7] },
  stark: { raiz: 65.41, escala: [0, 2, 3, 5, 7, 8, 10], tempo: 62, onda: 'triangle', bajo: 'sine', aire: 0.24, brillo: 0.08, pulso: 0.18, estilo: 'cello', motivo: [0, 3, 7, 5, 2, 0] },
  lannister: { raiz: 82.41, escala: [0, 2, 3, 5, 7, 8, 11], tempo: 84, onda: 'sawtooth', bajo: 'triangle', aire: 0.04, brillo: 0.3, pulso: 0.3, estilo: 'laud', motivo: [0, 7, 11, 8, 5, 3] },
  baratheon: { raiz: 73.42, escala: [0, 2, 3, 5, 7, 9, 10], tempo: 92, onda: 'square', bajo: 'sawtooth', aire: 0.03, brillo: 0.12, pulso: 0.85, estilo: 'cuerno', motivo: [0, 5, 7, 3, 10, 7] },
  tyrell: { raiz: 98, escala: [0, 2, 4, 5, 7, 9, 11], tempo: 88, onda: 'sine', bajo: 'triangle', aire: 0.28, brillo: 0.42, pulso: 0.12, estilo: 'arpa', motivo: [0, 4, 7, 9, 7, 4] },
  martell: { raiz: 82.41, escala: [0, 1, 4, 5, 7, 8, 11], tempo: 96, onda: 'square', bajo: 'triangle', aire: 0.12, brillo: 0.36, pulso: 0.65, estilo: 'oud', motivo: [0, 1, 5, 7, 8, 4] },
  greyjoy: { raiz: 55, escala: [0, 1, 3, 5, 7, 8, 10], tempo: 70, onda: 'sawtooth', bajo: 'sine', aire: 0.1, brillo: 0.1, pulso: 0.58, estilo: 'canto', motivo: [0, 3, 7, 8, 5, 1] },
  arryn: { raiz: 92.5, escala: [0, 2, 4, 6, 7, 9, 11], tempo: 80, onda: 'sine', bajo: 'triangle', aire: 0.34, brillo: 0.46, pulso: 0.08, estilo: 'campana', motivo: [0, 4, 7, 11, 9, 6] },
  tully: { raiz: 87.31, escala: [0, 2, 4, 5, 7, 9, 10], tempo: 82, onda: 'triangle', bajo: 'triangle', aire: 0.16, brillo: 0.24, pulso: 0.25, estilo: 'violin', motivo: [0, 5, 7, 9, 7, 4] },
  portada: { raiz: 73.42, escala: [0, 2, 4, 5, 7, 9, 10], tempo: 78, onda: 'triangle', bajo: 'sine', aire: 0.2, brillo: 0.28, pulso: 0.2, estilo: 'neutral', motivo: [0, 4, 7, 9, 5, 2] }
};
const ESTADOS = {
  calma: { densidad: .48, grave: .55, percusion: 0, altura: 1, nivel: .72 },
  tension: { densidad: .7, grave: .82, percusion: .18, altura: .92, nivel: .8 },
  batalla: { densidad: 1, grave: 1, percusion: .82, altura: .84, nivel: .86 },
  vuelo: { densidad: .9, grave: .48, percusion: .08, altura: 1.55, nivel: .82 }
};
const elige = a => a[Math.floor(Math.random() * a.length)];
const hz = (raiz, semitonos) => raiz * 2 ** (semitonos / 12);

/** Crea un motor independiente. La salida se conecta al bus de música, nunca al de efectos de combate. */
export function crearMusica(ctx, salida, eco = null) {
  const maestro = ctx.createGain(), duck = ctx.createGain();
  maestro.gain.value = 0;
  duck.gain.value = 1;
  maestro.connect(duck).connect(salida);
  let casa = 'targaryen', estado = 'calma', pendiente = null, paso = 0, reloj = null, siguiente = 0, cambio = null;
  let cfg = CASAS[casa];
  const nota = (f, dur, nivel, onda, t, filtro = 5200, pan = 0, ataque = .035) => {
    if (!Number.isFinite(f) || f < 20 || f > 12000 || nivel <= .0001) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), fi = ctx.createBiquadFilter(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    o.type = onda; o.frequency.setValueAtTime(f, t); fi.type = 'lowpass'; fi.frequency.setValueAtTime(filtro, t);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, nivel), t + Math.min(ataque, dur * .35)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(fi).connect(g); if (p) { p.pan.setValueAtTime(pan, t); g.connect(p); p.connect(maestro); } else g.connect(maestro);
    if (eco) { const envio = ctx.createGain(); envio.gain.value = .12; g.connect(envio).connect(eco); }
    o.start(t); o.stop(t + dur + .03);
  };
  const golpe = (f, t, nivel, largo = .22) => {
    nota(f, largo, nivel, 'sine', t, 500, 0, .008);
    nota(f * 2.7, largo * .42, nivel * .22, 'triangle', t, 1800, .1, .004);
  };
  const tocarPaso = (t, n, est) => {
    const s = ESTADOS[est] ?? ESTADOS.calma, c = cfg, escala = c.escala, compas = Math.floor(n / 8), pulso = n % 8;
    const seccion = Math.floor(compas / 8) % 8;
    const transposicion = [0, 0, 2, 5, 0, -2, 4, 0][seccion];
    const giro = (compas * 5 + Math.floor(n / 3) + seccion * 2) % c.motivo.length;
    const grado = c.motivo[giro] + (Math.random() < .18 ? elige([-2, 2, 4]) : 0);
    if (pulso === 0) {
      nota(c.raiz * .5, 1.2, .045 * s.grave, c.bajo, t, 360, -.08, .12);
      if (est !== 'calma' && Math.random() < s.percusion) golpe(48 + (c.raiz % 22), t, .12 * s.percusion, .28);
      if (compas % 2 === 0) {
        const acorde = [0, escala[2], escala[4]];
        acorde.forEach((v, i) => nota(hz(c.raiz, v + transposicion + (i === 2 ? 12 : 0)), 2.1, .018 + c.brillo * .045, c.onda, t + i * .018, 1500, (i - 1) * .28, .18));
      }
    }
    if (pulso === 0) {
      if (c.estilo === 'coro') [0, 7, 12].forEach((v, i) => nota(hz(c.raiz * .5, v), 2.4, .025, 'sawtooth', t, 850, (i - 1) * .22, .3));
      else if (c.estilo === 'cello') nota(c.raiz * .5, 2.8, .045, 'triangle', t, 620, -.15, .24);
      else if (c.estilo === 'canto') { nota(c.raiz * .5, 2.8, .045, 'sawtooth', t, 620, -.15, .24); nota(c.raiz * .75, 2.4, .018, 'triangle', t + .08, 880, .18, .28); }
      else if (c.estilo === 'laud' || c.estilo === 'oud') nota(c.raiz * 2, .48, .045, c.estilo === 'oud' ? 'square' : 'triangle', t, 2400, .18, .008);
      else if (c.estilo === 'cuerno') nota(c.raiz, 1.5, .04, 'sawtooth', t, 1100, -.08, .18);
      else if (c.estilo === 'arpa') [0, 7, 12].forEach((v, i) => nota(hz(c.raiz, v + 12), .72, .027, 'sine', t + i * .12, 6800, .25, .012));
      else if (c.estilo === 'campana') { nota(c.raiz * 4, 1.9, .028, 'sine', t, 7600, .35, .012); nota(c.raiz * 2.5, 2.2, .014, 'triangle', t + .06, 4200, -.2, .24); nota(c.raiz * 3.01, 2, .01, 'sine', t + .12, 5600, .2, .28); }
      else if (c.estilo === 'violin') { nota(c.raiz * 2, 1.6, .035, 'triangle', t, 4200, -.12, .16); nota(c.raiz * 2.006, 1.6, .022, 'sawtooth', t, 3600, .12, .16); }
      else if (c.estilo === 'neutral') { [0, 7, 12, 16].forEach((v, i) => nota(hz(c.raiz, v + 12), 1.8, .023, i % 2 ? 'triangle' : 'sine', t + i * .045, 4200, (i - 1.5) * .18, .16)); }
    }
    const prob = s.densidad * (pulso % 2 ? .72 : .48);
    if (Math.random() < prob) {
      const oct = est === 'vuelo' ? 24 : (pulso > 4 ? 12 : 0);
      const indice = ((grado + pulso) % escala.length + escala.length) % escala.length;
      const f = hz(c.raiz, escala[indice] + oct + transposicion) * s.altura;
      const tipo = est === 'batalla' && pulso % 2 === 0 ? c.bajo : c.onda;
      nota(f, est === 'calma' ? 1.35 : .72, .025 + c.brillo * .12, tipo, t, est === 'vuelo' ? 6200 : 3600, Math.sin(n * .73) * .5, .025);
      if (est === 'vuelo' && pulso % 2 === 0) nota(f * 2, .48, .008 + c.aire * .05, 'sine', t + .035, 7000, -.35, .02);
    }
    if (est === 'batalla' && pulso % 2 === 1 && Math.random() < .7) {
      golpe(pulso === 3 ? 92 : 62, t, .055 + c.pulso * .08, .16);
    } else if (est === 'tension' && pulso === 6 && Math.random() < .55) {
      nota(hz(c.raiz, escala[1]) * .5, .6, .045, 'sawtooth', t, 900, .2, .08);
    }
    if (est === 'vuelo' && pulso === 5 && Math.random() < .65) {
      nota(hz(c.raiz, escala[4] + 24), 1.1, .035, 'sine', t, 7600, .55, .08);
    }
  };
  const intervalo = () => 60000 / cfg.tempo / 2;
  const tick = () => {
    if (ctx.state === 'suspended' || ctx.state === 'closed') return;
    const t = Math.max(ctx.currentTime + .025, siguiente || 0);
    siguiente = t + 60 / cfg.tempo / 2;
    tocarPaso(t, paso++, estado);
  };
  const iniciar = () => { if (reloj) return; siguiente = ctx.currentTime + .04; reloj = setInterval(tick, intervalo()); maestro.gain.setTargetAtTime(.055, ctx.currentTime, 1.8); };
  const parar = () => { if (reloj) clearInterval(reloj); reloj = null; maestro.gain.setTargetAtTime(0, ctx.currentTime, .35); };
  const setHouse = nombre => {
    const nueva = CASAS[nombre] ? nombre : 'targaryen';
    if (nueva === casa) return;
    casa = nueva; cfg = CASAS[casa]; paso = 0;
    if (reloj) { clearInterval(reloj); reloj = setInterval(tick, intervalo()); }
    maestro.gain.setTargetAtTime(.0001, ctx.currentTime, .35);
    maestro.gain.setTargetAtTime(.055, ctx.currentTime + 1.1, 1.8);
  };
  const setState = nombre => {
    const nuevo = ESTADOS[nombre] ? nombre : 'calma';
    if (nuevo === pendiente) return;
    if (nuevo === estado) { if (cambio) clearTimeout(cambio); cambio = null; pendiente = null; return; }
    if (cambio) clearTimeout(cambio);
    pendiente = nuevo;
    const espera = Math.max(0, (siguiente || ctx.currentTime) - ctx.currentTime);
    cambio = setTimeout(() => {
      estado = nuevo; pendiente = null; cambio = null;
      maestro.gain.setTargetAtTime(.055 * ESTADOS[estado].nivel, ctx.currentTime, 1.8);
    }, espera * 1000);
  };
  const cue = nombre => {
    if (ctx.state === 'suspended' || ctx.state === 'closed') return;
    const t = ctx.currentTime + .04, r = cfg.raiz;
    const secuencias = {
      victoria: [0, 4, 7, 12], derrota: [0, -2, -5], mision: [0, 5, 7, 12], coronacion: [0, 7, 12, 16, 19]
    };
    const seq = secuencias[nombre]; if (!seq) return;
    seq.forEach((v, i) => {
      const f = hz(r, v + (nombre === 'derrota' ? -12 : 12));
      nota(f, nombre === 'derrota' ? 1.15 : 1.35, .055, nombre === 'coronacion' ? 'sawtooth' : 'triangle', t + i * .24, 4200, 0, .05);
    });
  };
  const renderizar = (nombre, duracion = 30, modo = 'calma') => {
    setHouse(nombre); estado = ESTADOS[modo] ? modo : 'calma'; const pasoSeg = 60 / cfg.tempo / 2, total = Math.floor(duracion / pasoSeg);
    for (let i = 0; i < total; i++) tocarPaso(ctx.currentTime + .03 + i * pasoSeg, i, estado);
    maestro.gain.setValueAtTime(.055 * ESTADOS[estado].nivel, ctx.currentTime);
  };
  return {
    iniciar, parar, casa: setHouse, estado: setState, cue,
    duck: valor => duck.gain.setTargetAtTime(Math.max(.12, Math.min(1, valor)), ctx.currentTime, .18),
    renderizar,
    get casaActual() { return casa; }, get estadoActual() { return estado; }
  };
}
