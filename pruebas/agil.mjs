// El cuerpo responde: del clic al acero, del segundo clic al segundo golpe, de parado a la carrera, y de frente a la espalda. Uso: npm run build && node pruebas/agil.mjs · MIDE=1 solo cuenta, no juzga
import { chromium } from './playwright.mjs'; import { preview } from 'vite';
const v = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), base = `http://127.0.0.1:${v.httpServer.address().port}/?prueba`;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }), err = []; p.setDefaultTimeout(90000); p.on('pageerror', e => err.push(e.message)); let mal = 0; const ok = (c, t, d) => { if (!c && !process.env.MIDE) mal++; console.log(c ? '  bien ' : '  MAL  ', t, c ? '' : JSON.stringify(d ?? '')); };
await p.addInitScript(() => localStorage.setItem('poniente.ajustes', JSON.stringify({ calidad: 'baja', escala: 25, sombras: 'no', aa: 'no', vegetacion: 'baja', pausaOculta: false })));
await p.goto(base); await p.waitForFunction(() => window.poniente && !poniente.ocupado); await p.evaluate(() => { const e = poniente.nueva('stark', 'jon'); Object.assign(e.hechos, { anda: true, mapa: true, 'fin-p1': true, 'fin-p2': true }); poniente.entra(e); }); await p.waitForTimeout(300); await p.waitForFunction(() => poniente.campo && !poniente.ocupado && !document.querySelector('.carga'));
await p.evaluate(() => {
  poniente.motor.congela = true; const c = poniente.campo, k = c.combate, j = c.j; window.dt = 1 / 60; window.corre = (s, f) => { for (let i = 0; i < s * 60; i++) { c.avanza(dt, poniente.motor.cam); if (f?.(i)) return (i + 1) / 60; } };
  window.rival = async (d = 1.7) => { for (const s of [...k.enemigos]) s.p.quita(); k.enemigos = []; k.gol = null; k.lenta = 0; j.yaw = j.rumbo = Math.PI; j.quieto = false; c.e.aguante = 100; c.e.vida = 999; const q = j.p.clone(); q.z -= d; const s = await k.recluta('guardia-lannister', 0, q, { r: 0 }); s.cd = 99; s.paraT = 99; s.vida = s.max = 9999; return s; };
  window.tecla = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
});
// del clic al impacto, y lo que tarda en poder repetirse
const g = await p.evaluate(async () => { const c = poniente.campo, k = c.combate, y = c.yo, o = {}; for (const [n, pes] of [['ligero', false], ['fuerte', true]]) { const s = await rival(), da = []; const f = k.dana.bind(k); let t = 0; k.dana = (...a) => { if (a[2] === c.j.p) da.push(t); return f(...a); }; k.ataca(pes); corre(1.6, i => { t = (i + 1) / 60; if (t < 1.4 && i % 3 === 0) k.ataca(pes); }); delete k.dana; o[n] = { primero: +da[0]?.toFixed(3), segundo: da[1] && +(da[1] - da[0]).toFixed(3), golpes: da.length }; corre(1.5); }
  // un solo clic de más, a mitad del golpe: ¿se pierde?
  { const s = await rival(), da = []; const f = k.dana.bind(k); k.dana = (...a) => { if (a[2] === c.j.p) da.push(1); return f(...a); }; k.ataca(false); corre(.3); k.ataca(false); corre(1.4); delete k.dana; o.clicDeMas = da.length; }
  // la hoja: velocidad de la mano en el tramo que corta, y ningún tirón de un cuadro a otro fuera de él
  { await rival(9); y.golpe('tajo'); const V = c.j.p.clone(), A = V.clone(); let m = 0; for (let i = 0; i < 40; i++) { y.anima(dt); y.raiz.updateMatrixWorld(true); y.h.RightHand.getWorldPosition(V); if (i) m = Math.max(m, V.distanceTo(A) / dt); A.copy(V); } o.mano = +m.toFixed(1); } return o; });
console.log('  golpes', JSON.stringify(g));
const m = await p.evaluate(async () => { const c = poniente.campo, k = c.combate, j = c.j, o = {}, dif = a => Math.atan2(Math.sin(a), Math.cos(a)), H = Math.hypot; for (const s of [...k.enemigos]) s.p.quita(); k.enemigos = []; corre(2); const ori = j.p.clone();
  // un pasillo libre de verdad para correr
  let mejor = null; for (let r = 0; r < 6.28; r += .2) { let L = 0; for (; L < 26; L += .5) { const q = ori.clone(); q.x += Math.sin(r) * L; q.z += Math.cos(r) * L; q.y = c.z.suelo(q.x, q.z, c.z.terr.y(q.x, q.z) + .5); const w = q.clone(); c.z.empuja(w); if (H(w.x - q.x, w.z - q.z) > .02 || Math.abs(q.y - ori.y) > 3) break; } if (!mejor || L > mejor[1]) mejor = [r, L]; } o.pasillo = mejor[1];
  const pon = () => { j.p.copy(ori); j.v.set(0, 0, 0); j.yaw = j.rumbo = mejor[0]; j.foco.copy(ori); c.e.aguante = 100; corre(.4); };
  pon(); tecla('ShiftLeft', true); tecla('KeyW', true); o.corre90 = +(corre(2, () => H(j.v.x, j.v.z) > 5.04) ?? 9).toFixed(3); corre(.6); const q = j.p.clone(); tecla('KeyW', false); tecla('ShiftLeft', false); o.para = +(corre(2, () => H(j.v.x, j.v.z) < .4) ?? 9).toFixed(3); o.frenaM = +H(j.p.x - q.x, j.p.z - q.z).toFixed(2);
  pon(); tecla('KeyS', true); o.mediaVuelta = +(corre(2, () => Math.abs(dif(j.rumbo - j.yaw)) > 2.8) ?? 9).toFixed(3); tecla('KeyS', false); corre(.5);
  // y las piernas, ¿siguen al cuerpo o van con retraso?
  pon(); tecla('KeyW', true); o.pasos = +(corre(2, () => c.yo.mezclaAndar > .85) ?? 9).toFixed(3); tecla('KeyW', false); return o; });
console.log('  cuerpo', JSON.stringify(m));
ok(g.ligero.primero <= .22, `del clic al acero, ${g.ligero.primero * 1000 | 0} ms`, g); ok(g.fuerte.primero <= .46, `el golpe fuerte llega en ${g.fuerte.primero * 1000 | 0} ms, y se ve venir`, g); ok(g.fuerte.primero > g.ligero.primero * 1.5, 'lo pesado sigue pesando más que lo ligero', g);
ok(g.ligero.segundo <= .4, `el siguiente golpe enlaza a los ${g.ligero.segundo * 1000 | 0} ms`, g); ok(g.clicDeMas === 2, 'el clic que se da en mitad de un golpe no se pierde', g.clicDeMas); ok(g.mano > 9 && g.mano < 40, `la mano corta a ${g.mano} m/s`, g.mano);
ok(m.corre90 <= .2, `de parado a la carrera, ${m.corre90} s`, m); ok(m.para <= .24 && m.frenaM > .12, `frena en ${m.para} s y ${m.frenaM} m: ni patina ni se clava`, m); ok(m.mediaVuelta <= .19, `media vuelta en ${m.mediaVuelta} s`, m); ok(m.pasos <= .2, `las piernas arrancan en ${m.pasos} s`, m);
ok(!err.length, 'sin errores ' + err.join(' | ').slice(0, 300)); console.log(mal ? mal + ' MAL' : 'Todo en orden'); await b.close(); v.httpServer.close(); process.exit(mal ? 1 : 0);
