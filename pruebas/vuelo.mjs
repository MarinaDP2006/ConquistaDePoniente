// Vuelo por todo Poniente en PC: la tecla monta, los mandos van hacia donde dicen y al volver a tierra la cámara queda como estaba.
import { preview } from 'vite';
import { chromium } from './playwright.mjs';
await preview({ preview: { port: 4191, host: '127.0.0.1' }, logLevel: 'error' });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }), errores = []; let mal = 0;
const ok = (x, t, d) => { console.log(x ? '  bien ' : '  MAL  ', t, x ? '' : d ?? ''); if (!x) mal++; };
p.on('pageerror', e => errores.push(e.message)); p.on('console', m => m.type() === 'error' && errores.push(m.text()));
await p.addInitScript(() => localStorage.setItem('poniente.ajustes', JSON.stringify({ calidad: 'personal', escala: 25, sombras: 'no', aa: 'no', pos: false, vegetacion: 'baja', pausaOculta: false })));
const listo = () => p.waitForFunction(() => window.poniente && !poniente.ocupado && !document.querySelector('.carga'), null, { timeout: 60000 }), rumbo = () => p.evaluate(() => poniente.vuelo.telemetria.heading), dif = (a, c) => Math.atan2(Math.sin(a - c), Math.cos(a - c));
await p.goto('http://127.0.0.1:4191/?prueba'); await listo();
await p.evaluate(() => poniente.entra(poniente.nueva('targaryen', 'daenerys'))); await listo();
const antes = await p.evaluate(() => [poniente.motor.cam.near, poniente.motor.cam.far]);
await p.evaluate(() => void poniente.sale()); await p.waitForFunction(() => poniente.vuelo && !poniente.ocupado, null, { timeout: 30000 }).catch(() => {});
ok(await p.evaluate(() => !!poniente.vuelo), 'se sale a volar por el reino');
await p.waitForSelector('.en-vuelo', { timeout: 15000 }).catch(() => {});
await p.setViewportSize({ width: 1280, height: 720 }); // el mapa se comprueba a tamaño de PC
await p.keyboard.press('KeyM');
await p.locator('.pantalla-mapa').waitFor({ timeout: 15000 });
ok(await p.locator('.pantalla-mapa').getByRole('button', { name: 'Dónde estoy' }).count() === 1, 'el mapa se abre durante el vuelo y permite centrar la posición actual');
ok(await p.evaluate(() => !!poniente.vuelo && poniente.motor.congela), 'el vuelo se pausa mientras se consulta el mapa');
await p.locator('.pantalla-mapa').getByRole('button', { name: 'Dónde estoy' }).click();
await p.locator('.pantalla-mapa').getByRole('button', { name: 'Cerrar' }).click();
await p.waitForFunction(() => !document.querySelector('.pantalla-mapa') && !poniente.motor.congela, null, { timeout: 15000 });
ok(true, 'al cerrar el mapa se reanuda el vuelo'); await p.setViewportSize({ width: 480, height: 270 });
ok(await p.locator('.en-vuelo .mandos').textContent().then(t => /aterrizar/.test(t) && !/andar/.test(t)), 'los mandos en pantalla son los del vuelo');
const gira = async k => { const a = await rumbo(); await p.keyboard.down('KeyW'); await p.keyboard.down(k); await p.waitForFunction(a => Math.abs(Math.sin((poniente.vuelo.telemetria.heading - a) / 2)) > .1, a, { timeout: 30000 }).catch(() => {}); await p.keyboard.up(k); await p.keyboard.up('KeyW'); return dif(await rumbo(), a); };
ok(await gira('KeyD') < -.1, 'D gira a la derecha'); ok(await gira('KeyA') > .1, 'A gira a la izquierda');
const y0 = await p.evaluate(() => poniente.vuelo.telemetria.position.y); await p.keyboard.down('Space'); await p.waitForFunction(y => poniente.vuelo.telemetria.position.y > y + 8, y0, { timeout: 30000 }).then(() => ok(true, 'Espacio sube'), () => ok(false, 'Espacio sube')); await p.keyboard.up('Space');
ok(await p.evaluate(() => { const v = poniente.vuelo, a = v.jinete?.raiz.position, d = v.mundo.dragon.raiz.position; return !!a && a.distanceTo(d) < 6 && a.y > d.y; }), 'quien monta va sentado en su silla');
await p.mouse.move(240, 135); await p.mouse.down(); await p.waitForFunction(() => poniente.vuelo.fuego.on && poniente.vuelo.aliento < 98, null, { timeout: 30000 }).then(() => ok(true, 'el clic echa fuego y gasta aliento'), () => ok(false, 'el clic echa fuego y gasta aliento')); await p.mouse.up();
await p.evaluate(() => poniente.entra(poniente.estado)); await listo();
ok(await p.evaluate(([n, f]) => !poniente.vuelo && poniente.motor.cam.near === n && poniente.motor.cam.far === f, antes), 'de vuelta en tierra, la cámara recupera su alcance');
// Volando junto a un castillo no hay muro: al alejarse se abre el mapa entero. En pleno asalto, en cambio, el dragón da la vuelta y no se pierde en la nada.
{ const saca = hostil => p.evaluate(h => { const c = poniente.campo, d = c.dr; if (!c.j.monta) { d.monta(c.j); d.trepa = null; c.j.persona.monta = true; } d.enTierra = false; d.desp = null; c.combate.activo = h; d.p.set(0, 90, 205); d.rumbo = c.j.yaw = 0; if (!h) return 0; let m = 0; for (let i = 0; i < 1800; i++) { c.j.quieto = false; d.vuela(1 / 60, c.j, poniente.motor.cam); m = Math.max(m, Math.hypot(d.p.x, d.p.z)); } const fin = Math.hypot(d.p.x, d.p.z); c.combate.activo = false; return [m, fin]; }, hostil), [m, f] = await saca(true); ok(m > 240 && m < 560, `en pleno asalto vuelve solo (${m | 0} m como mucho)`); await saca(false); await p.waitForFunction(() => poniente.vuelo && !poniente.ocupado, null, { timeout: 60000 }).then(() => ok(true, "al alejarse del castillo se abre el mapa entero"), () => ok(false, "al alejarse del castillo se abre el mapa entero")); }
{ // a pie por el mundo: el dragón acude, baja la cabeza a la altura de la cara y se monta andando hasta su hombro, no deslizándose
  const r = await p.evaluate(() => { const v = poniente.vuelo, cam = poniente.motor.cam, D = v.mundo.dragon, y = v.yo.raiz.position, o = D.raiz.position, s = v.mundo.state, paso = (t, f) => { for (let i = 0; i < t * 30; i++) { v.avanza(1 / 30, cam); if (f?.()) return i / 30; } return null; }, r = {}; poniente.motor.congela = true; s.position.x += 2600; s.position.z += 900; s.position.y = v.cota(s.position.x, s.position.z) + 40; paso(3); v.aterriza(); r.tierra = paso(90, () => v.fase === 'tierra'); paso(1); v.desmonta(); r.pie = paso(10, () => /* por el ala de Drogon se tarda casi siete segundos */ v.fase === 'pie'); for (let a = 0; a < 6.3; a += .5) { const x = o.x + Math.sin(s.heading + a) * 45, z = o.z + Math.cos(s.heading + a) * 45; if (Math.abs(v.cota(x, z) - v.cota(o.x, o.z)) < 5 && !v.tropieza(x, v.cota(x, z) + 1, z, .6, 1)) { y.set(x, v.cota(x, z), z); break; } } v.ordena('Dohaerās'); r.viene = paso(60, () => v.saludo && D.sa > .97); paso(4); const m = D.cabeza.matrixWorld.elements; r.alto = m[13] - y.y; r.lejos = Math.hypot(m[12] - y.x, m[14] - y.z); r.cerca = v.cercaDelDragon(); v.monta(); const ant = y.clone(); r.v = 0; r.hombro = paso(15, () => { const d = y.distanceTo(ant) * 30; ant.copy(y); if (v.esc?.anda) r.v = Math.max(r.v, d); return !v.esc?.anda; }); r.silla = paso(10, () => !v.esc && v.fase === 'tierra' && v.yo.monta); poniente.motor.congela = false; return r; });
  ok(r.viene != null && r.alto > .7 && r.alto < 2.6 && r.lejos > 1.5 && r.lejos < 7, 'en el mapa grande acude y baja la cabeza a la altura de la cara', JSON.stringify(r)); ok(r.cerca && r.v > 1 && r.v < 5 && r.silla != null, 'y se monta andando hasta su hombro', JSON.stringify(r)); }
ok(!errores.length, 'sin errores ' + errores.join(' | ').slice(0, 300)); console.log(mal ? mal + ' mal' : 'todo bien'); process.exit(mal ? 1 : 0);
