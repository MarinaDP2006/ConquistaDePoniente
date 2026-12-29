// Portada y primer acceso a Conquista Westerros en tres resoluciones de PC.
import { preview } from 'vite';
import { chromium } from './playwright.mjs';

const filtro = new RegExp(process.argv[2] || '.');
const srv = await preview({
  configFile: new URL('../vite.config.js', import.meta.url).pathname,
  preview: { port: 0, host: '127.0.0.1' },
  logLevel: 'error'
});
const base = `http://127.0.0.1:${srv.httpServer.address().port}/`;
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let fallos = 0;
const POCO = { calidad:'personal', escala:50, sombras:'no', aa:'no', pos:false, vegetacion:'baja', fps:'0.3', pausaOculta:false };
const PANTALLAS = {
  'PC 1280×720': { viewport:{ width:1280, height:720 } },
  'portátil 1366×768': { viewport:{ width:1366, height:768 } },
  'monitor 1920×1080': { viewport:{ width:1920, height:1080 } }
};

for (const [nombre, opciones] of Object.entries(PANTALLAS).filter(([n]) => filtro.test(n))) {
  const t0 = Date.now(), cx = await nav.newContext(opciones), p = await cx.newPage(), errores = [];
  let bien = 0;
  const ok = (condicion, texto) => {
    if (condicion) bien++;
    else { fallos++; console.log(`  MAL  ${nombre}: ${texto}`); }
  };
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => {
    if (m.type() === 'error' && !/ERR_|onrender/.test(m.text())) errores.push(m.text().slice(0,200));
  });
  await p.addInitScript(a => {
    if (!localStorage.getItem('poniente.ajustes')) localStorage.setItem('poniente.ajustes', a);
  }, JSON.stringify(POCO));
  const listo = () => p.waitForFunction(
    () => window.poniente && !poniente.ocupado && !document.querySelector('.carga'),
    null, { timeout:90000 }
  );
  const abre = async () => {
    await p.goto(base + '?prueba');
    await listo();
    await p.waitForSelector('.menu-lista button');
    await p.evaluate(() => poniente.motor.vista.salta());
  };
  const opcion = clave => p.locator(`.menu-lista [data-menu="${clave}"]`).first();
  const pulsa = elemento => elemento.click({ timeout:20000 });

  try {
    await abre();
    const nombres = await p.locator('.menu-lista button').evaluateAll(l => l.map(b => b.innerText.trim()));
    ok(JSON.stringify(nombres) === JSON.stringify(['Jugar','Cargar Partida','Ajustes','Créditos','Salir']),
      'el menú contiene exactamente Jugar, Cargar Partida, Ajustes, Créditos y Salir: ' + JSON.stringify(nombres));
    ok(await p.locator('h1.nombre-juego').textContent().then(t => /CONQUISTA\s*WESTERROS/i.test(t)),
      'la marca de inicio muestra Conquista Westerros');
    ok(await p.locator('.menu-lista button').count() === 5, 'no hay accesos secundarios ni multijugador');
    const cajas = await p.locator('.menu-lista button').evaluateAll(l => l.map(e => {
      const r=e.getBoundingClientRect(), q=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return [e.dataset.menu, r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<=innerHeight+1, e.contains(q)];
    }));
    for (const [clave, dentro, libre] of cajas) ok(dentro && libre, `«${clave}» se ve y se puede pulsar (dentro ${dentro}, libre ${libre})`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'la portada no se sale por los lados');

    await pulsa(opcion('creditos'));
    ok(await p.locator('.creditos').count() === 1 && await p.locator('.creditos footer button').count() === 1,
      'Créditos abre un panel con un único botón Volver');
    await pulsa(p.locator('.creditos footer button'));
    await p.waitForFunction(() => !document.querySelector('.creditos'));
    ok(true, 'Créditos se cierra sin dejar capas bloqueadas');

    await pulsa(opcion('cargar'));
    ok(await p.locator('.partidas').count() === 1 && /Cargar partida/.test(await p.locator('.panel h2').last().textContent()),
      'Cargar Partida abre la lista de guardados');
    await pulsa(p.locator('.panel.medio footer button').last());
    await p.waitForFunction(() => !document.querySelector('.partidas'));
    ok(true, 'la lista de guardados se cierra correctamente');

    await pulsa(opcion('ajustes'));
    ok(await p.locator('#aj-idioma').count() === 1, 'Ajustes conserva el selector de idioma');
    await pulsa(p.locator('.velo footer button', { hasText:'Volver' }).last());
    await p.waitForFunction(() => !document.querySelector('.velo'));

    await pulsa(opcion('salir'));
    ok(await p.locator('[role="dialog"]').count() >= 1, 'Salir pide confirmación');
    const quedarse = p.getByRole('button', { name:'Quedarme', exact:true });
    if (await quedarse.count()) await pulsa(quedarse);
    else await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.querySelector('[aria-label="Salir del juego"]'));

    // Solo en el primer tamaño se recorre el arranque completo: Jugar -> casa -> personaje -> mundo.
    if (nombre === 'PC 1280×720') {
      await pulsa(opcion('jugar'));
      await p.waitForSelector('.seleccion', { timeout:60000 });
      await pulsa(p.locator('.casa[data-casa="greyjoy"]'));
      await p.waitForSelector('.etiqueta[data-persona]', { timeout:100000 });
      ok(await p.locator('.casa[data-casa="greyjoy"][aria-current="true"]').count() === 1,
        'Jugar permite elegir la casa Greyjoy');
      const personas = await p.locator('.etiqueta[data-persona]').count();
      ok(personas > 0, 'la elección de casa muestra personajes seleccionables');
      await pulsa(p.locator('.etiqueta[data-persona]').first());
      await p.waitForSelector('.respuesta.jura');
      await pulsa(p.locator('.respuesta.jura').first());
      await p.waitForSelector('[data-empezar]');
      const quien = await p.locator('.etiqueta[data-persona]').first().getAttribute('data-persona');
      await pulsa(p.locator('[data-empezar]'));
      await p.waitForFunction(q => poniente.campo?.yo.id === q && poniente.campo.z.id === 'pyke' && !poniente.ocupado,
        quien, { timeout:120000 });
      ok(true, 'la partida empieza en Pyke con el personaje elegido');
    }
  } catch (e) {
    if (process.env.FOTO) await p.screenshot({ path:process.env.FOTO + '/fallo-' + opciones.viewport.width + '.jpg', type:'jpeg' }).catch(() => {});
    fallos++;
    console.log(`  MAL  ${nombre}: ${e.message.split('\n').slice(0,3).join(' ')}`);
  }
  ok(!errores.length, 'sin errores en consola ' + errores.join(' | '));
  console.log(`${nombre}: ${bien} comprobaciones bien, ${((Date.now()-t0)/1000).toFixed(0)} s`);
  await cx.close();
}
await nav.close();
srv.httpServer.close();
process.exit(fallos ? 1 : 0);
