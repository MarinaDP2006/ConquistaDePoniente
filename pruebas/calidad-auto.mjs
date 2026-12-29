// La calidad automática frente a tres equipos de mentira: no molesta al rápido, afina el justo y salva al lento, sin vaivenes.
import fs from 'fs';
const t = fs.readFileSync(new URL('../src/cliente/nucleo/motor.js', import.meta.url), 'utf8'), i = t.indexOf('  regula(meta) {'), j = t.indexOf('  foto(w = 256'); let mal = 0;
const Motor = new Function('ajustes', `return class { mide() { this.n = (this.n ?? 0) + 1; } compon() { this.mide(); } sombras() {} ${t.slice(i, j)} }`)({});
const corre = coste => { const r = new Motor(); r.adapta = 1; r.perfilAuto = 'alta'; let ult = 0; for (let k = 0; k < 200; k++) { const n = r.n; r.media = Math.max(16.7, coste[r.perfilAuto] * (.3 + .7 * r.adapta ** 2)); r.regula(16.7); if (r.n !== n) ult = k; } return { nivel: r.perfilAuto, a: r.adapta, ms: Math.max(16.7, coste[r.perfilAuto] * (.3 + .7 * r.adapta ** 2)), ult }; };
const ok = (n, v, d) => { if (!v) mal++; console.log(v ? '  bien ' : '  MAL  ', n, v ? '' : JSON.stringify(d)); };
const a = corre({ alta: 10, media: 8, baja: 4 }), b = corre({ alta: 24, media: 15, baja: 8 }), c = corre({ alta: 80, media: 50, baja: 22 });
ok('equipo rápido: todo encendido y nítido', a.nivel === 'alta' && a.a === 1 && a.ult === 0, a); ok('equipo justo: cede algo de resolución, no efectos', b.nivel === 'alta' && b.a >= .8 && b.ms < 21.1, b); ok('equipo lento: baja efectos hasta ir fluido', c.nivel === 'baja' && c.ms < 21.1, c); ok('sin vaivenes', Math.max(a.ult, b.ult, c.ult) < 40, [a, b, c]);
console.log(mal ? mal + ' MAL' : 'Todo en orden'); process.exit(mal ? 1 : 0);
