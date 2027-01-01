// El freno de la calidad frente a equipos de mentira: no molesta al rápido, afina el justo, salva al lento en segundos (no en minutos), no cede nitidez si el tapón no son los píxeles, y no va y viene.
const guarda = {}; globalThis.localStorage = { getItem: k => guarda[k] ?? null, setItem: (k, v) => { guarda[k] = v; } };
const { Ritmo } = await import('../src/cliente/nucleo/ritmo.js'); let mal = 0;
// px: lo que cuestan los píxeles; cpu: lo que no depende de ellos; con[n]: lo que queda del coste en cada escalón
const corre = ({ px, cpu = 4, con = [1, .7, .5, .35], cpuCon = [1, .9, .75, .55] }, s = 90, r = new Ritmo('x' + Math.random())) => { const h = []; let t = 0, bien = null, cambios = 0, tarde = 0; while (t < s * 1000) { const ms = Math.max(16.7, px * con[r.n] * r.a ** 2 + cpu * cpuCon[r.n]); t += ms; if (r.cuadro(ms)) { cambios++; if (t > 45000) tarde++; h.push(`${(t / 1000).toFixed(1)}s a${r.a.toFixed(2)} n${r.n}`); } if (ms < 22 && bien === null) bien = t / 1000; if (ms > 40) bien = null; } const ms = Math.max(16.7, px * con[r.n] * r.a ** 2 + cpu * cpuCon[r.n]); return { a: r.a, n: r.n, ms, bien, cambios, tarde, h: h.slice(0, 14) }; };
const ok = (n, v, d) => { if (!v) mal++; console.log(v ? '  bien ' : '  MAL  ', n, v ? '' : JSON.stringify(d)); };
const rapido = corre({ px: 8 }), justo = corre({ px: 22 }), lento = corre({ px: 60 }), video = corre({ px: 230, cpu: 12 }), cpu = corre({ px: 3, cpu: 34 }), ruina = corre({ px: 900, cpu: 20 });
ok('equipo rápido: ni se entera', rapido.cambios === 0 && rapido.a === 1 && rapido.n === 0, rapido);
ok('equipo justo: cede nitidez, no efectos', justo.n === 0 && justo.a >= .7 && justo.ms < 22, justo);
ok('equipo lento: fluido en menos de ocho segundos', lento.ms < 22 && lento.bien < 8, lento);
ok('el del vídeo, a cuatro por segundo: sale del pozo en menos de quince', video.ms < 34 && video.h.length && parseFloat(video.h[Math.min(5, video.h.length - 1)]) < 15, video);
ok('si el tapón es el procesador, no emborrona para nada', cpu.a === 1 && cpu.n > 0, cpu);
ok('ni el peor equipo baja de la mitad', ruina.a >= .5 && ruina.n === 3, ruina);
ok('a partir de los 45 segundos no va y viene', [rapido, justo, lento, video, cpu, ruina].every(x => x.tarde <= 3), [justo, lento, video, cpu, ruina]);
{ const r = new Ritmo('fijo'); corre({ px: 60 }, 60, r); const q = new Ritmo('fijo'), o = new Ritmo('otro'); ok('recuerda lo que necesita este equipo, y solo este', q.a === r.a && q.n === r.n && (q.a < 1 || q.n > 0) && o.a === 1 && o.n === 0, [r.a, r.n, q.a, q.n]); }
{ const r = new Ritmo('carga'); for (let i = 0; i < 20; i++) r.cuadro(i % 5 ? 16.7 : 180); ok('un tirón suelto no cuenta', r.a === 1 && r.n === 0, [r.a, r.n]); r.cuadro(3000); r.cuadro(16.7); r.cuadro(2500); ok('ni una carga', r.a === 1, r.a); }
{ const r = new Ritmo('hundido'); for (let i = 0; i < 9; i++) r.cuadro(2400); ok('a cuadro cada dos segundos, también reacciona', r.n > 0 && r.a < 1, [r.a, r.n]); }
console.log(mal ? mal + ' MAL' : 'Todo en orden'); process.exit(mal ? 1 : 0);
