// Nadie atraviesa a nadie: se camina de frente contra un vecino y contra un dragón posado, y se vuela contra un bosque.
import { chromium } from './playwright.mjs'; import { preview } from 'vite';
const sv = process.env.URL0 ? null : await preview({ preview: { port: +(process.env.PUERTO ?? 4215), host: '127.0.0.1' }, logLevel: 'error' }), url = (process.env.URL0 ?? sv.resolvedUrls.local[0]) + '?prueba';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }), err = []; p.setDefaultTimeout(180000); p.on('pageerror', e => err.push(e.message)); let mal = 0; const ok = (n, v, d) => { if (!v) mal++; console.log(v ? '  bien ' : '  MAL  ', n, v ? '' : JSON.stringify(d)); };
await p.addInitScript(() => localStorage.setItem('poniente.ajustes', JSON.stringify({ calidad: 'baja', escala: 25, sombras: 'no', aa: 'no', vegetacion: 'baja', pausaOculta: false }))); await p.goto(url); await p.waitForFunction(() => window.poniente && !poniente.ocupado); await p.evaluate(() => { const e = poniente.nueva('targaryen', 'daemon'); e.hechos['fin-p1'] = true; poniente.entra(e); }); await p.waitForTimeout(300); await p.waitForFunction(() => poniente.campo && !poniente.ocupado && !document.querySelector('.carga')); await p.evaluate(() => { poniente.motor.congela = true; poniente.motor.vista = null; });
const volumen = await p.evaluate(() => {
  const z = poniente.campo.z, c = z.obra.col.find(o => o.y1 - o.y0 > .5 && o.r > 1);
  if (!c) return null;
  const y = (c.y0 + c.y1) / 2;
  const a = poniente.campo.j.p.clone().set(c.x - c.r - 3, y, c.z);
  const b = poniente.campo.j.p.clone().set(c.x + c.r + 3, y, c.z);
  return { centro: !!z.tocaVolumen(c.x, y, c.z, .12), arriba: !!z.tocaVolumen(c.x, c.y1 + 1, c.z, .12), barrido: !z.volumenLibre(a, b, .12, .25) };
});
ok('la esfera respeta altura, cajas y barrido continuo', !!volumen && volumen.centro && !volumen.arriba && volumen.barrido, volumen);
const camina = (que, s) => p.evaluate(([que, s]) => { const c = poniente.campo, j = c.j, cam = poniente.motor.cam, d = c.drs.find(d => d.modo === 'posado' || d.modo === 'espera'), n = c.npcs[0], T = que === 'dragon' ? d.p : n.raiz.position, r0 = que === 'dragon' ? 17 : 3, hasta = que === 'dragon' ? .5 : .8; let pos = null; for (let i = 0; i < 48 && !pos; i++) { const a = i * .131, q = { x: T.x + Math.sin(a) * r0, z: T.z + Math.cos(a) * r0 }; let vale = true; for (let k = 0; k < 1; k += .06) { const v = j.p.clone().set(T.x + Math.sin(a) * r0 * (1 - k * hasta), 0, T.z + Math.cos(a) * r0 * (1 - k * hasta)); v.y = c.z.suelo(v.x, v.z, T.y + 1); const w = v.clone(); c.z.empuja(w); if (Math.hypot(w.x - v.x, w.z - v.z) > .02 || Math.abs(v.y - T.y) > (que === 'dragon' ? 9 : 2.6)) vale = false; } if (vale) pos = q; } if (!pos) return null;
  j.coloca(pos.x, pos.z, Math.atan2(T.x - pos.x, T.z - pos.z)); j.p.y = c.z.suelo(pos.x, pos.z, T.y + 1); const hueco = () => que === 'dragon' ? Math.min(...d.d.bultos().map(([b, r]) => { const y = Math.max(j.p.y + .15, Math.min(j.p.y + 1.6, b.y)) - b.y; return Math.hypot(j.p.x - b.x, j.p.z - b.z, y) - r; })) : Math.hypot(j.p.x - n.raiz.position.x, j.p.z - n.raiz.position.z); let min = 1e9, anduvo = 0; const o = j.p.clone(); for (let i = 0; i < s * 60; i++) { j.yaw = Math.atan2(T.x - j.p.x, T.z - j.p.z); c.avanza(1 / 60, cam); min = Math.min(min, hueco()); } return { min, anduvo: j.p.distanceTo(o), monta: c.cerca()?.txt, modo: d?.modo, lejos: d?.p.distanceTo(j.p) }; }, [que, s]);
await p.keyboard.down('w'); const n = await camina('vecino', 1.9), d = await camina('dragon', 12); await p.keyboard.up('w');
ok('un vecino te para', n && n.min > .5 && n.anduvo > 1, n); ok('el dragón posado te para', d && d.min > .1 && d.anduvo > 5, d);
const barridoDragon = await p.evaluate(() => {
  const c = poniente.campo, D = c.drs[0], s = c.z.obra.col.find(o => o.y1 - o.y0 > 2 && o.r > 5);
  if (!D || !s) return null;
  const antes = { p: D.p.clone(), rumbo: D.rumbo, modo: D.modo, meta: D.meta.clone() };
  D.rumbo = Math.PI / 2; D.p.set(s.x + s.r + 10, 0, s.z); D.pinta(0, 0, c.j, false);
  const cuerpo = D.d.bultos(), mayor = cuerpo.reduce((a, b) => a[1] > b[1] ? a : b);
  D.p.y = (s.y0 + s.y1) / 2 - (mayor[0].y - D.p.y); D.pinta(0, 0, c.j, false);
  const desde = D.p.clone(); desde.x = s.x - s.r - 10;
  const hasta = D.p.clone(); hasta.x = s.x + s.r + 10;
  const resultado = D.libreEnBarrido(desde, hasta, D.rumbo, D.rumbo);
  D.p.copy(antes.p); D.rumbo = antes.rumbo; D.modo = antes.modo; D.meta.copy(antes.meta); D.pinta(0, 0, c.j, false);
  return { libre: resultado.libre, bultos: cuerpo.length, collider: s.tipo };
});
ok('el volumen corporal del dragón detecta una estructura durante el barrido', !!barridoDragon && !barridoDragon.libre, barridoDragon);
const e = await p.evaluate(() => { const c = poniente.campo, d = c.drs.find(d => d.modo === 'posado' || d.modo === 'espera'), [x, z] = d.pie(), v = c.j.p.clone().set(x, c.z.suelo(x, z, d.p.y + 2), z), w = v.clone(); c.cuerpos(w, 0); return { corrido: Math.hypot(w.x - v.x, w.z - v.z), modo: d.modo }; }); ok('el sitio por donde se sube al dragón queda libre', e.corrido < .8, e);
const m = await p.evaluate(async () => { const c = poniente.campo; c.empujon = 0; c.pasa = null; const k = c.npcs[0], q = k.raiz.position, v = c.j.p.clone().set(q.x + .3, q.y, q.z); let i = 0; for (; i < 120; i++) { v.x = q.x + .5; v.z = q.z; if (!c.cuerpos(v, 1 / 60)) break; } return i / 60; }); ok('si te cierra el paso, acaba cediendo', m > .5 && m < 1.2, m);
await p.keyboard.press('KeyV'); await p.waitForFunction(() => poniente.vuelo && !poniente.ocupado); const v = await p.evaluate(async () => { poniente.motor.congela = true; const v = poniente.vuelo, s = v.mundo.state, A = v.arbolado, x = 15000, z = 52000; poniente.motor.vista = null; Object.assign(s.position, { x, z, y: v.cota(x, z) + 60 }); for (let i = 0; i < 700; i++) { s.position.x = x; s.position.z = z; s.position.y = v.cota(x, z) + 60; s.velocity.x = s.velocity.y = s.velocity.z = 0; v.avanza(1 / 60, poniente.motor.cam); if (i % 20 === 19) await new Promise(r => setTimeout(r)); } const t = A.sitios.filter(t => t[3] > 60)[0]; if (!t) return null; const dx = t[0] - s.position.x, dz = t[2] - s.position.z; s.heading = Math.atan2(dx, dz); s.position.x = t[0] - Math.sin(s.heading) * 55; s.position.z = t[2] - Math.cos(s.heading) * 55; s.position.y = v.cota(s.position.x, s.position.z) + v.apoyo + 2; let min = 1e9; for (let i = 0; i < 240; i++) { s.velocity.x = Math.sin(s.heading) * 16; s.velocity.z = Math.cos(s.heading) * 16; v.avanza(1 / 60, poniente.motor.cam); if (Math.hypot(s.position.x - t[0], s.position.z - t[2]) < 3) min = Math.min(min, s.position.y - t[1] - 7 * t[4]); } return { min, arboles: A.sitios.length }; }); ok('volando bajo se salta la copa', v && v.min > -1.5 && v.min < 60, v);
// Sentarse con la espada al cinto es atravesar la silla: al montar va al costado, por encima de la piel del dragón, y al bajar vuelve a su dueño.
{ const r = await p.evaluate(() => { const v = poniente.vuelo, y = v.jinete, a = v.asiento, o = y.taller.vainas?.[0], u = v.mundo.dragon.raiz.scale.x; if (!o) return { sin: y.id }; y.monta = true; v.fase = 'aire'; v.sentados(.02); a.updateWorldMatrix(true, true); const B = o.position.clone(), l = []; o.traverse(m => { if (!m.isMesh) return; const g = m.geometry.attributes.position; for (let i = 0; i < g.count; i += 5) { B.fromBufferAttribute(g, i).applyMatrix4(m.matrixWorld); a.worldToLocal(B).multiplyScalar(u); l.push(B.y - a.piel(B.x, B.z, 0).y); } }); const silla = o.parent === a; y.monta = false; y.anima(.02); return { silla, hunde: +Math.min(...l).toFixed(3), cinto: o.parent !== a && !!o.parent?.isBone }; }); ok('montando, la espada va colgada de la silla', r.silla, r); ok('y no se hunde en el dragón', r.hunde > -.03, r); ok('al bajar vuelve al cinto', r.cinto, r); }
// Las nueve sedes: cuerpos completos de personajes y dragones frente a estructuras y entre sí.
const sedes = [
  ['rocadragon', 'targaryen', 'daemon'], ['invernalia', 'stark', 'ned'], ['rocacasterly', 'lannister', 'tyrion'],
  ['bastion', 'baratheon', 'robert'], ['altojardin', 'tyrell', 'margaery'], ['lanzadelsol', 'martell', 'oberyn'],
  ['pyke', 'greyjoy', 'yara'], ['nido', 'arryn', 'jonarryn'], ['aguasdulces', 'tully', 'edmure']
];
for (const [Z, casa, quien] of sedes) {
  await p.evaluate(([Z, c, q]) => { const e = poniente.nueva(c, q); e.hechos['fin-p1'] = true; e.zona = Z; poniente.entra(e); }, [Z, casa, quien]);
  await p.waitForTimeout(300);
  await p.waitForFunction(Z => poniente.campo?.z?.id === Z && !poniente.ocupado && !document.querySelector('.carga'), Z);
  const r = await p.evaluate(async () => {
    poniente.motor.congela = true;
    const c = poniente.campo, muro = [], juntos = [], dragones = [];
    let n = 0;
    for (let t = 0; t < 600; t++) {
      c.avanza(.05, poniente.motor.cam);
      if (t % 100 === 0) await new Promise(r => setTimeout(r));
      if (t < 40 || t % 10) continue;
      const entidades = [...new Set([
        ...(c.npcs ?? []), ...(c.vecinos ?? []), ...(c.gente?.l ?? []),
        ...(c.combate?.aliados ?? []).map(s => s.p), ...(c.combate?.enemigos ?? []).map(s => s.p)
      ])].filter(k => k?.raiz?.position && k.raiz.visible && !k.tendido && !k.sol);
      const l = entidades.map(k => [k, k.raiz.position]); n += l.length;
      for (const [k, w] of l) {
        const golpe = c.z.tocaVolumen(w.x, w.y + .9, w.z, .28);
        if (golpe) muro.push([k.id, golpe.tipo].join(' '));
      }
      const jugador = c.j.p, tocaJugador = c.z.tocaVolumen(jugador.x, jugador.y + .9, jugador.z, .28);
      if (tocaJugador) muro.push(['jugador', tocaJugador.tipo].join(' '));
      for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) {
        const a = l[i][1], b = l[j][1];
        if (Math.hypot(a.x - b.x, a.z - b.z) < .5 && Math.abs(a.y - b.y) < 1.2) juntos.push(l[i][0].id + ' ' + l[j][0].id);
      }
      for (const d of c.drs ?? []) if (d.modo === 'posado' || d.modo === 'espera') for (const [b, radio] of d.d.bultos()) {
        const golpe = c.z.tocaVolumen(b.x, b.y, b.z, Math.max(.04, radio - .16));
        if (golpe) dragones.push([d.d.id, golpe.tipo].join(' '));
      }
    }
    return { n, muro: [...new Set(muro)], juntos: [...new Set(juntos)], dragones: [...new Set(dragones)] };
  });
  ok(`${Z}: personas y jugador sin penetrar estructuras (${r.n} muestras)`, r.n > 50 && !r.muro.length, r.muro.slice(0, 5));
  ok(`${Z}: personas sin solaparse`, !r.juntos.length, r.juntos.slice(0, 5));
  ok(`${Z}: volumen del dragón sin penetrar edificios`, !r.dragones.length, r.dragones.slice(0, 5));
}
ok('sin errores', !err.length, err[0]); await b.close(); sv?.httpServer.close(); console.log(mal ? mal + ' MAL' : 'Todo en orden'); process.exit(mal ? 1 : 0);
