// Unas Quest 3 emuladas (IWER, de Meta) para jugar la versión de gafas sin gafas. Como en el visor real, con la sesión abierta la página deja de recibir requestAnimationFrame.
import { readFileSync } from 'node:fs'; import { preview } from 'vite'; import { chromium } from './playwright.mjs';
const raiz = new URL('..', import.meta.url).pathname;
export async function abreGafas({ ancho = 1280, alto = 720, ajustes = {}, prefs = {}, idioma = 'es' } = {}) {
  let iwer; try { iwer = readFileSync(raiz + 'node_modules/iwer/build/iwer.js', 'utf8'); } catch { throw new Error('Falta el emulador: npm install --no-save iwer@2.10.0'); }
  const srv = await preview({ root: raiz + 'src/cliente', configFile: false, build: { outDir: raiz + 'dist-vr' }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'silent' }), nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await nav.newPage({ viewport: { width: ancho, height: alto } }), errores = []; p.setDefaultTimeout(60000);
  p.on('pageerror', e => errores.push(e.stack.slice(0, 500))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errores.push(m.text().slice(0, 400)); });
  await p.addInitScript('window.__raf=window.requestAnimationFrame.bind(window);' + iwer.replace(/(globalThis|window)\s*\.\s*requestAnimationFrame\(/g, 'window.__raf(')); await p.addInitScript(([a, v]) => { const d = window.gafas = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); d.stereoEnabled = false; localStorage.setItem('poniente.ajustes', a); localStorage.setItem('poniente.vr', v); }, [JSON.stringify({ idioma, volGeneral: 0, calidad: 'baja', escala: 100, sombras: 'no', aa: 'no', pos: false, vegetacion: 'baja', distancia: 70, ...ajustes }), JSON.stringify(prefs)]);
  await p.addInitScript(() => { const P=HTMLImageElement.prototype,d=Object.getOwnPropertyDescriptor(P,'src'); Object.defineProperty(P,'src',{configurable:true,get(){return d.get.call(this);},set(v){if(typeof v==='string'&&v.startsWith('data:image/svg+xml;charset=utf-8,'))window.__calco=v;d.set.call(this,v);}}); });
  await p.goto(`http://127.0.0.1:${srv.httpServer.address().port}/?prueba`); await p.waitForFunction(() => window.vr && window.poniente?.motor); await p.waitForSelector('.menu-lista button');
  const G = {
    p, errores, entra: async () => { await p.addStyleTag({ content: '[data-webxr_runtime],[data-webxr_runtime] *{pointer-events:none!important}' }); /* el emulador se pone encima de la página */ await p.click('.vr-boton'); await p.waitForFunction(() => vr.sesion && vr.cuadros > 2); },
    cuadros: async (n = 2) => { const c = await p.evaluate(() => vr.cuadros); await p.waitForFunction(([c, n]) => vr.cuadros >= c + n, [c, n]); },
    boton: async (mano, b, ms = 0) => { await p.evaluate(([m, b]) => gafas.controllers[m].updateButtonValue(b, 1), [mano, b]); await G.cuadros(2); if (ms) await p.waitForTimeout(ms); await p.evaluate(([m, b]) => gafas.controllers[m].updateButtonValue(b, 0), [mano, b]); await G.cuadros(2); },
    aprieta: (mano, b, v) => p.evaluate(([m, b, v]) => gafas.controllers[m].updateButtonValue(b, v), [mano, b, v]), palanca: (mano, x, y) => p.evaluate(([m, x, y]) => gafas.controllers[m].updateAxes('thumbstick', x, y), [mano, x, y]),
    /** Lleva una mano a un sitio, medido desde los ojos (derecha, arriba, atrás). `q`: hacia dónde apunta. */
    mano: async (m, x, y, z, q = [0, 0, 0, 1]) => { await p.evaluate(([m, x, y, z, q]) => { const c = gafas.controllers[m], e = gafas.position; c.position.set(e.x + x, e.y + y, e.z + z); c.quaternion.set(...q); }, [m, x, y, z, q]); await G.cuadros(3); },
    /** Gira la cabeza: grados a la izquierda y hacia arriba. */
    mira: (iz, ar = 0) => p.evaluate(([y, x]) => { const c = Math.cos, s = Math.sin; gafas.quaternion.set(s(x / 2) * c(y / 2), c(x / 2) * s(y / 2), -s(x / 2) * s(y / 2), c(x / 2) * c(y / 2)); }, [iz * Math.PI / 180, ar * Math.PI / 180]),
    /** Apunta con la derecha al centro de un elemento de la página, a través de la pantalla flotante. */
    apunta: async sel => { const e = typeof sel === 'string' ? p.locator(sel).first() : sel; await e.waitFor(); await e.evaluate(n => n.scrollIntoView({ block: 'center' })); await p.waitForFunction(() => vr.panel.m.visible); await G.cuadros(2); const b = await e.boundingBox(); await p.evaluate(([x, y]) => { const m = vr.panel.m, u = m.position.clone().set(x / innerWidth - .5, .5 - y / innerHeight, 0), c = gafas.controllers.right; m.updateWorldMatrix(true, false); u.applyMatrix4(m.matrixWorld); vr.carro.worldToLocal(u); const o = vr.cabeza.p.clone().add(u.clone().set(.18, -.3, -.25)); const d = u.sub(o).normalize(), q = vr.ojo.quaternion.clone().setFromUnitVectors(d.clone().set(0, 0, -1), d); c.position.set(o.x, o.y + 1.6, o.z) /* la referencia local nace a la altura de los ojos */; c.quaternion.set(q.x, q.y, q.z, q.w); }, [b.x + b.width / 2, b.y + b.height / 2]); await G.cuadros(3); },
    pulsa: async sel => { await G.apunta(sel); await G.boton('right', 'trigger'); },
    foto: async ruta => { await p.waitForTimeout(500); await G.cuadros(3); await p.screenshot(/\.png$/.test(ruta) ? { path: ruta } : { path: ruta, quality: 82, type: 'jpeg' }); },
    /** Compara las coordenadas de la UI real con su representación flotante del visor. */
    desvio: async sel => {
      await p.waitForTimeout(900); await G.cuadros(3);
      const data=await p.evaluate(()=>window.__calco);
      if(!data) return ['sin calco',1000];
      const svg=decodeURIComponent(data.split(/,(.*)/s)[1]), cx=await nav.newContext({viewport:{width:ancho,height:alto}}), q=await cx.newPage();
      const mide=n=>n.evaluate(s=>[...document.querySelectorAll('#ui '+s)].map(e=>{const r=e.getBoundingClientRect();return [e.textContent.slice(0,24),r.x,r.y,r.right,r.bottom];}),sel);
      await q.route('http://calco/',r=>r.fulfill({contentType:'image/svg+xml',body:svg}));
      await q.goto('http://calco/');
      const a=await mide(p),b=await mide(q);await cx.close();
      return a.length&&a.length===b.length?a.map((x,i)=>[x[0],Math.round(Math.max(...[1,2,3,4].map(k=>Math.abs(x[k]-b[i][k]))))]).sort((x,y)=>y[1]-x[1])[0]:[`${a.length} piezas frente a ${b.length}`,1000];
    },
    dentro: () => p.waitForFunction(() => window.poniente.campo && !document.querySelector('.carga') && vr.estado !== 'menu', null, { timeout: 90000 }), cierra: async () => { await nav.close(); srv.httpServer.close(); },
  }; return G;
}
