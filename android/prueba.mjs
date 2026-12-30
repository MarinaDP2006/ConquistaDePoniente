// Instala la aplicación en un Android (emulador o teléfono con depuración), le quita la red y juega. node android/prueba.mjs
import { execFileSync } from 'node:child_process'; import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
const aqui = fileURLToPath(new URL('.', import.meta.url)), adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 5e7 }).trim(), espera = ms => new Promise(r => setTimeout(r, ms)), P = 'juego.poniente'; let fallos = 0; const ok = (c, t) => { console.log(`${c ? 'bien' : 'MAL '}  ${t}`); if (!c) fallos++; };
const foto = n => { if (process.env.FOTO) writeFileSync(join(process.env.FOTO, n), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 5e7 })); };
/** Habla con la página de dentro por el puerto de depuración, que solo existe en la versión de prueba. */
async function entra() {
  for (let i = 0; ; i++) try {
    const pid = adb('shell', 'pidof', P); adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`); const l = await (await fetch('http://127.0.0.1:9333/json')).json(), t = l.find(x => x.type === 'page' && x.url.includes('/juego/')); if (!t) throw new Error('sin página');
    const w = new WebSocket(t.webSocketDebuggerUrl), vuelve = new Map(), err = []; await new Promise((r, x) => { w.onopen = r; w.onerror = () => x(new Error('no conecta')); }); let n = 0;
    w.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { vuelve.get(d.id)?.(d); vuelve.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') err.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); };
    const pide = (method, params = {}) => new Promise((r, x) => { const id = ++n; vuelve.set(id, r); w.send(JSON.stringify({ id, method, params })); setTimeout(() => x(new Error('no contesta: ' + method)), 600000 /* lo mismo que se espera a Invernalia: sin tarjeta gráfica, la página no contesta mientras la levanta */); }); await pide('Runtime.enable');
    // Una página que no está delante se queda parada y no contesta. Si el emulador ha puesto otra cosa encima (su lanzador, que se cuelga y revive), se dice y se vuelve al juego.
    // Al volver, la pregunta que se quedó a medias puede haberse perdido por el camino: se repite por una línea nueva. Si tampoco contesta por esa, está colgado de verdad.
    const linea = { pide, w }; let fuera = false;
    const dice = async (e, veces = 0) => {
      const f = linea.pide('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); let r;
      for (let i = 0; ; i++) { let t; r = await Promise.race([f, new Promise(r => { t = setTimeout(r, 25000, 'tarda'); })]); clearTimeout(t); if (r !== 'tarda') break; const q = delante(); console.log('      tarda en contestar; delante está ' + q); if (!q.includes(P + '/')) { fuera = true; await mando(true); } else if (fuera && veces < 2) { fuera = false; console.log('      ha vuelto y sigue callado: pregunto por otra línea'); const v = await entra(); Object.assign(linea, v.linea); return dice(e, veces + 1); } else if (i === 12) console.log(adb('shell', 'top', '-b', '-n', '1', '-H', '-m', '14')); }
      r = r.result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const hasta = async (e, t, ms = 240000) => { for (const f = Date.now() + ms; ;) { if (await dice(`!!(${e})`)) return; if (Date.now() > f) throw new Error('no llega: ' + t); await espera(1000); } };
    return { err, dice, hasta, linea, cierra: () => linea.w.close() };
  } catch (e) { if (i > 60) throw e; await espera(2000); }
}
/** Espera a tener el mando. Si se ha colgado otra aplicación del emulador, su aviso se queda con las pulsaciones: se cierra esa. Si la colgada es el juego, eso es un fallo. */
const delante = () => /mCurrentFocus=(.*)/.exec(adb('shell', 'dumpsys', 'window'))?.[1] ?? 'nada';
async function mando(trae) {
  for (let i = 0; i < 60; i++) { const w = adb('shell', 'dumpsys', 'window'), x = /Application Not Responding: ([\w.]+)/.exec(w)?.[1]; if (x === P) throw new Error('el juego no responde'); if (x) { console.log(`      cierro ${x}, que se ha colgado`); adb('shell', 'am', 'force-stop', x); } else if (new RegExp(`mCurrentFocus=.*${P}/`).test(w)) return; else if (trae) abre(); await espera(1500); }
  throw new Error('la ventana del juego no tiene el mando');
}
const abre = () => adb('shell', 'am', 'start', '-W', '-n', P + '/.Principal'), MENU = `document.querySelector('.menu-lista button')`, LISTO = `window.poniente && !poniente.ocupado && !document.querySelector('.carga')`;
try {
  try { adb('uninstall', P); } catch { /* no estaba */ } console.log(adb('install', '-r', join(aqui, 'salida/prueba.apk'))); adb('shell', 'cmd', 'connectivity', 'airplane-mode', 'enable');
  adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed'); // el aviso «pantalla completa» de Android sale una vez en la vida del aparato y se queda con la primera pulsación
  adb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1'); adb('shell', 'wm', 'size', '720x1600'); adb('shell', 'wm', 'density', '280'); // un emulador sin tarjeta gráfica se ahoga dibujando a pantalla entera, y es el propio Android quien deja de contestar
  abre();
  let v = await entra(); await v.hasta(MENU, 'el menú'); ok(true, 'el menú sale en modo avión'); ok(await v.dice('innerWidth > innerHeight'), 'en horizontal'); ok(await v.dice(`isSecureContext && !!document.createElement('canvas').getContext('webgl2')`), 'página segura y con WebGL 2'); ok(await v.dice(`fetch('./../../AndroidManifest.xml').then(r => r.status)`) === 404, 'no sirve nada fuera del juego');
  await v.dice(`localStorage.setItem('poniente.ajustes', ${JSON.stringify(JSON.stringify({ idioma: 'es', calidad: 'personal', escala: 50, sombras: 'no', aa: 'no', pos: false, vegetacion: 'baja', fps: '0.3', pausaOculta: false }))})`); v.cierra(); await espera(1500); adb('shell', 'am', 'force-stop', P); abre();
  v = await entra(); await v.hasta(MENU, 'el menú otra vez'); await v.hasta(LISTO, 'el juego listo'); await espera(2000); await mando(); foto('android-menu.png');
  await v.dice(`[...document.querySelectorAll('.menu-lista button')].find(b => b.textContent.includes('Descargar el juego')).click()`); await v.hasta(`document.querySelector('.descarga')`, 'la pantalla de descarga'); ok(!await v.dice(`!!document.querySelector('[data-descargar]')`), 'dentro de la aplicación no se ofrece descargarlo otra vez');
  await mando();
  adb('shell', 'input', 'keyevent', 'BACK'); await v.hasta(`!document.querySelector('.descarga')`, 'atrás cierra la pantalla', 60000); ok(true, 'el botón de atrás cierra la pantalla');
  adb('shell', 'input', 'keyevent', 'HOME'); await espera(5000); abre(); await mando(true); ok(await v.dice(`new Promise(r => setTimeout(r, 200, 'viva'))`) === 'viva', 'se sale a la pantalla de inicio, se vuelve y la página sigue viva');
  await v.dice(`void poniente.entra(poniente.nueva('stark', 'jon'))`); await v.hasta(`poniente.campo && ${LISTO}`, 'Invernalia', 600000); ok(true, 'se entra en Invernalia'); await espera(4000); foto('android-invernalia.png'); ok(await v.dice(`JSON.stringify(poniente.queSuena()).includes('stark')`), 'suena su música'); ok(!v.err.length, 'sin errores ' + v.err.join(' | ')); v.cierra();
  await espera(1500); adb('shell', 'am', 'force-stop', P); abre(); v = await entra(); await v.hasta(MENU, 'el menú al volver'); ok(await v.dice(`[...document.querySelectorAll('.menu-lista button')].some(b => b.textContent.includes('Continuar'))`), 'al volver a abrirla, la partida sigue ahí'); v.cierra();
  // la que se publica es la misma sin la puerta de depuración: que se instale encima de nada y arranque
  adb('uninstall', P); adb('install', '-r', join(aqui, 'salida/Conquista-de-Poniente-Android.apk')); adb('logcat', '-c'); abre(); await espera(25000); foto('android-publicada.png'); ok(/\d+/.test(adb('shell', 'pidof', P)) && !adb('logcat', '-d', '-s', 'AndroidRuntime:E').includes('FATAL'), 'la versión que se publica arranca');
} catch (e) { foto('android-fallo.png'); ok(false, e.message.split('\n')[0]); }
console.log(fallos ? `${fallos} fallos` : 'Todo en orden'); process.exit(fallos ? 1 : 0);
