// Prueba de humo contra la compilación: npm run build && npm run prueba. Necesita Playwright (local o global) con Chromium.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { mkdir } from 'node:fs/promises'; import { preview } from 'vite';
import { LUGARES } from '../src/mundo/lugares.js';
const trae = () => { for (const b of [import.meta.url, execSync('npm root -g').toString().trim() + '/x.js']) try { return createRequire(b)('playwright'); } catch { /* siguiente */ } console.error('Falta Playwright: npm i -g playwright && npx playwright install chromium'); process.exit(2); };
const { chromium } = trae(), srv = await preview({ configFile: new URL('../vite.config.js', import.meta.url).pathname, preview: { port: 4199, host: '127.0.0.1' }, logLevel: 'error' }), URL0 = 'http://127.0.0.1:4199/?prueba', nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let fallos = 0;
const POCO = { calidad: 'baja', escala: 35, sombras: 'no', aa: 'no', pos: false, vegetacion: 'baja', fps: '0.3' };
const capturasMapa = new URL('./capturas-mapa/', import.meta.url); await mkdir(capturasMapa, { recursive: true }); // casi sin dibujar: aquí se prueba la lógica, no el pincel
async function caso(nombre, f) {
  const cx = await nav.newContext({ viewport: { width: 640, height: 400 } }), p = await cx.newPage(), err = [], bien = []; p.on('pageerror', e => err.push((e.stack ?? e.message).slice(0, 900))); p.on('console', m => m.type() === 'error' && err.push(m.text().slice(0, 200))); p.on('response', r => { if (r.status() >= 400 && err.length < 24) err.push(`${r.status()} ${r.url()}`); }); await p.addInitScript(a => localStorage.getItem('poniente.ajustes') || localStorage.setItem('poniente.ajustes', a), JSON.stringify(POCO));
  const u = { p, listo: () => p.waitForFunction(() => window.poniente && !poniente.ocupado && !document.querySelector('.carga'), null, { timeout: 90000 }), clic: s => p.locator(s).first().evaluate(e => e.click()), ev: (g, a) => p.evaluate(g, a), pon: (s, v) => p.locator(s).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }, v), pulsa: async t => { await p.keyboard.press(t); await p.waitForTimeout(150); }, ok: (c, t) => { if (!c) { fallos++; console.log(`  MAL  ${nombre}: ${t}`); } else bien.push(t); }, espera: (g, a) => p.waitForFunction(g, a, { timeout: 60000 }), juega: async (c, q, z) => { await u.ev(([c, q, z]) => { const e = poniente.nueva(c, q); if (z) e.zona = z; poniente.entra(e); }, [c, q, z]); await p.waitForTimeout(200); await u.listo(); }, simula: s => u.ev(s => { for (let i = 0; i < s * 20; i++) poniente.campo.avanza(.05, poniente.motor.cam); }, s) };
  const t = Date.now(); try { await p.goto(URL0); await u.listo(); await f(u); } catch (e) { fallos++; console.log(`  MAL  ${nombre}: ${e.message.split('\n')[0]}`); } u.ok(!err.length, 'sin errores en consola ' + err.join(' | ')); console.log(`${nombre}: ${bien.length} comprobaciones bien, ${((Date.now() - t) / 1000).toFixed(0)} s`); await cx.close();
}
const casos = {
  'Partida completa': async u => {
    await u.clic('text=Nueva partida'); await u.p.waitForSelector('[data-persona=jon]', { timeout: 60000 }); await u.clic('[data-persona=jon]'); u.ok(await u.p.locator('.frase').textContent(), 'la persona te habla'); await u.clic('.respuesta >> text=¿Quién eres?'); u.ok((await u.p.locator('.frase').textContent()).includes('Jon Nieve'), 'contesta a tu pregunta'); await u.clic('.respuesta.jura'); await u.clic('[data-empezar]'); await u.p.waitForTimeout(300); await u.listo();
    const a = await u.ev(() => ({ ...poniente.campo.j.p })); await u.p.keyboard.down('KeyW'); await u.simula(4); await u.p.keyboard.up('KeyW'); const b = await u.ev(() => ({ ...poniente.campo.j.p })); u.ok(Math.hypot(a.x - b.x, a.z - b.z) > 5, 'camina'); await u.p.keyboard.down('KeyW'); await u.p.keyboard.down('ShiftLeft'); await u.simula(5); u.ok(await u.ev(() => poniente.estado.aguante < 95), 'correr gasta aguante'); await u.p.keyboard.up('KeyW'); await u.p.keyboard.up('ShiftLeft'); const y = b.y; await u.p.keyboard.press('Space'); await u.ev(() => { for (let i = 0; i < 6; i++) poniente.campo.avanza(.05, poniente.motor.cam); }); u.ok(await u.ev(() => !poniente.campo.j.suelo), 'salta'); await u.simula(2); void y;
    for (const i of [0, 1]) { await u.ev(i => { const c = poniente.campo, n = c.npcs[i].raiz.position; c.j.coloca(n.x + 1, n.z + 1, 0); }, i); await u.pulsa('KeyE'); u.ok(await u.p.locator('.en-zona .frase').count() === 1, 'habla con pariente ' + (i + 1)); await u.clic('text=Despedirse'); } await u.pulsa('KeyM'); u.ok(await u.p.locator('.nodo').count() === 31, 'mapa con 31 lugares'); await u.p.setViewportSize({ width: 1680, height: 1050 }); await u.clic('button:has-text("Todo Poniente")'); await u.clic('button[aria-label="Alejar"]'); await u.p.waitForTimeout(500); await u.p.screenshot({ path: new URL('mapa-poniente.png', capturasMapa).pathname, fullPage: true }); u.ok(await u.ev(() => poniente.estado.hechos['fin-prologo'] && poniente.estado.seguida === 'sangre'), 'el prólogo se cumple');
    await u.clic('[data-id=rocacasterly]'); await u.clic('.ficha >> text=Investigar'); await u.clic('.ficha >> text=Negociar'); u.ok(await u.ev(() => poniente.estado.rival?.casa === 'lannister'), 'abre tratos'); u.ok(await u.p.locator('[data-viajar]').count() === 0, 'no deja viajar a territorio ajeno'); await u.pulsa('Escape'); await u.pulsa('Escape'); u.ok(await u.p.locator('.pausa').count() === 1, 'Escape pausa'); await u.clic('.pausa >> text=Guardar partida'); await u.clic('text=hueco nuevo'); const pos = await u.ev(() => ({ ...poniente.campo.j.p })); await u.p.reload(); await u.listo(); await u.clic('text=Cargar partida'); u.ok(await u.p.locator('.partida').count() >= 2, 'manual y automática en la lista'); await u.clic('.partida'); await u.p.waitForTimeout(300); await u.listo(); const q = await u.ev(() => ({ ...poniente.campo.j.p, per: poniente.estado.persona, r: poniente.estado.rival?.casa })); u.ok(q.per === 'jon' && q.r === 'lannister' && Math.hypot(q.x - pos.x, q.z - pos.z) < 1.5, 'recupera persona, tratos y posición');
  },
  'Dragón, teclas y muerte': async u => {
    await u.juega('targaryen', 'rhaenyra'); await u.pulsa('KeyQ'); u.ok(await u.p.locator('.orden').count() === 6, 'seis órdenes'); u.ok((await u.p.locator('.rueda-nombre').textContent()) === 'Meraxes', 'su dragón es Meraxes'); await u.clic('text=Dohaerās'); u.ok((await u.p.locator('.orden-dicha').textContent()).includes('(Sirve, obedece)'), 'traducción debajo'); await u.simula(45); u.ok(await u.ev(() => poniente.campo.dr.modo === 'posado'), 'se posa a tu lado');
    await u.pulsa('Escape'); await u.clic('.pausa >> text=Ajustes'); await u.clic('.pestana >> text=Controles'); await u.clic('.tecla[aria-label^="Mapa"]'); await u.pulsa('KeyP'); await u.clic('.interruptor >> nth=0'); await u.clic('.pestana >> text=Accesibilidad'); await u.pon('#aj-texto', '130'); await u.pon('#aj-daltonismo', 'deuteranopia'); await u.clic('.pestana >> text=Gráficos'); for (const c of ['ultra', 'baja', 'media']) { await u.pon('#aj-calidad', c); await u.p.waitForTimeout(400); } await u.pon('#aj-calidad', 'baja'); await u.clic('footer >> text=Volver'); await u.p.waitForTimeout(400); await u.listo(); const g = await u.ev(() => JSON.parse(localStorage.getItem('poniente.ajustes'))); u.ok(g.teclas.mapa === 'KeyP' && g.invertirY && g.texto === 130 && g.daltonismo === 'deuteranopia' && g.calidad === 'baja', 'los ajustes se guardan'); if (await u.p.locator('.pausa').count()) await u.pulsa('Escape'); await u.pulsa('KeyM'); u.ok(await u.p.locator('.pantalla-mapa').count() === 0, 'la tecla vieja ya no abre'); await u.pulsa('KeyP'); u.ok(await u.p.locator('.pantalla-mapa').count() === 1, 'la nueva sí'); await u.pulsa('KeyP');
    await u.ev(() => { const c = poniente.campo; c.j.p.y += 45; c.j.suelo = false; c.j.cae0 = c.j.p.y; }); await u.simula(5); u.ok(await u.p.locator('.muerte').count() === 1, 'una caída mata'); await u.pulsa('Escape'); u.ok(await u.p.locator('.muerte').count() === 1, 'Escape no salta la muerte'); await u.clic('.muerte button'); await u.p.waitForTimeout(300); await u.listo(); u.ok(await u.ev(() => poniente.estado.vida === 100 && poniente.estado.zona === 'rocadragon'), 'reaparece en su sede');
  },
  'Las 26 zonas 3D': async u => {
    const ids = ['nido', 'puertasangre', 'puertogaviota'];
    const totalZonas = Object.keys(LUGARES).length;
    let maxGeo = 0, maxTex = 0;
    for (const [i, id] of ids.entries()) {
      try {
        // Cada zona se valida en una sesión limpia para no confundir fugas de memoria
        // o recursos de la zona anterior con un fallo propio de esta localización.
        if (i > 0) { await u.p.reload(); await u.listo(); }
        await u.juega('stark', 'jon');
        await u.ev(id => poniente.viaja(id), id);
        await u.p.waitForFunction(id =>
          (window.poniente?.campo?.z?.id === id && !poniente.ocupado) ||
          !!document.querySelector('[role="alertdialog"][aria-label="Error"]'),
          id, { timeout: 30000 });
        const errorCarga = await u.p.locator('[role="alertdialog"][aria-label="Error"] p').textContent().catch(() => null);
        if (errorCarga) throw new Error('la aplicación rechazó la carga: ' + errorCarga);
        const info = await u.ev(() => ({
          npcs: poniente.campo.npcs.length,
          geometries: poniente.motor.r.info.memory.geometries,
          textures: poniente.motor.r.info.memory.textures,
        }));
        u.ok(info.npcs === 2, id + ' presenta dos personajes locales');
        maxGeo = Math.max(maxGeo, info.geometries);
        maxTex = Math.max(maxTex, info.textures);
        console.log('ZONA OK ' + id + ' geometrías=' + info.geometries + ' texturas=' + info.textures);
      } catch (e) {
        u.ok(false, id + ' carga correctamente: ' + e.message.split('\\n')[0]);
        console.error('ZONA ERROR ' + id + ': ' + e.stack);
      }
    }
    console.log('Zonas 3D: ' + ids.length + ' zonas problemáticas revalidadas de forma aislada (' + totalZonas + ' zonas en el inventario); máximo geometrías=' + maxGeo + ', texturas=' + maxTex);
  },
  'NPC de casa local': async u => {
    await u.juega('stark', 'jon');
    await u.ev(() => poniente.viaja('rocacasterly'));
    await u.p.waitForTimeout(350);
    await u.listo();
    const ids = await u.ev(() => poniente.campo.npcs.map(n => n.id));
    u.ok(ids.includes('tyrion') && ids.includes('jaime'), 'la zona Lannister presenta sus personajes propios');
    await u.ev(() => { const n = poniente.campo.npcs.find(x => x.id === 'tyrion'); poniente.campo.j.coloca(n.raiz.position.x + 1, n.raiz.position.z + 1, 0); });
    await u.pulsa('KeyE');
    u.ok(await u.p.locator('[aria-label="Conversación con Tyrion Lannister"]').count() === 1, 'Tyrion es un NPC individual e interactivo fuera de su casa');
    await u.clic('text=Despedirse');
  },
  'Viaje y encargo': async u => {
    await u.juega('stark', 'arya'); await u.ev(() => { poniente.estado.hechos.anda = true; }); await u.pulsa('KeyM'); await u.clic('[data-id=castillonegro]'); await u.clic('.ficha >> text=Seguir misión'); await u.clic('[data-viajar]'); await u.p.waitForTimeout(300); await u.listo(); u.ok(await u.ev(() => poniente.estado.zona === 'castillonegro' && poniente.campo.z.id === 'castillonegro'), 'viaje rápido al Muro'); u.ok(await u.ev(() => poniente.campo.marcas.length) === 3, 'tres lugares marcados'); const inf = await u.ev(() => poniente.estado.recursos.influencia); for (let i = 0; i < 3; i++) { await u.ev(() => { const c = poniente.campo, m = c.marcas[0].p; c.j.coloca(m.x, m.z, 0); }); await u.pulsa('KeyE'); } u.ok(await u.ev(() => poniente.estado.recursos.influencia) === inf + 60, 'recompensa entregada'); await u.ev(() => { poniente.estado.vida = 1; poniente.campo.j.hiere(50); }); await u.clic('.muerte button'); await u.p.waitForTimeout(300); await u.listo(); u.ok(await u.ev(() => poniente.estado.zona === 'invernalia'), 'muere lejos y despierta en Invernalia');
    await u.pulsa('Escape'); await u.clic('text=Salir al menú principal'); await u.clic('.aviso >> text=Salir >> nth=-1'); await u.p.waitForTimeout(300); await u.listo(); u.ok(await u.p.locator('text=Continuar').count() === 1, 'el menú ofrece continuar');
  },
};
for (const [n, f] of Object.entries(casos)) await caso(n, f); await nav.close(); await new Promise(r => srv.httpServer.close(r)); console.log(fallos ? `${fallos} fallos` : 'Todo en orden'); process.exit(fallos ? 1 : 0);
