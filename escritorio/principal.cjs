// El programa de Windows y Mac: una ventana con el juego dentro. Todo se lee del disco; no abre puertos ni necesita internet. Si la hay, se pone al día solo (actualiza.cjs).
const { app, BrowserWindow, Menu, net, protocol, session, shell } = require('electron'); const { readFile } = require('node:fs/promises'); const { extname, resolve, sep, join, relative } = require('node:path'); const { Actualiza } = require('./actualiza.cjs');
const JUEGO = join(__dirname, 'juego'), INICIO = 'poniente://juego/index.html', PRUEBA = process.argv.includes('--prueba'), SITIO = PRUEBA && process.env.PONIENTE_SITIO || 'https://conquista-de-poniente.onrender.com/';
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
protocol.registerSchemesAsPrivileged([{ scheme: 'poniente', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
app.commandLine.appendSwitch('force_high_performance_gpu'); // en portátiles con dos tarjetas, la buena
app.commandLine.appendSwitch('ignore-gpu-blocklist'); // Chrome apaga el 3D en tarjetas y controladores viejos aunque puedan con él: aquí se intenta siempre
if (!app.requestSingleInstanceLock()) app.quit();
let v = null; const PRISA = 8000, espera = () => `<!doctype html><meta charset=utf-8><style>html,body{height:100%;margin:0;background:#0f0d0c;color:#efe6d2;font:20px Georgia,serif;display:grid;place-items:center;cursor:default}p{opacity:0;animation:a .6s .5s forwards}@keyframes a{to{opacity:.85}}</style><p>${/^es/i.test(app.getLocale() || 'es') ? 'Preparando el juego…' : 'Getting the game ready…'}</p>`;
app.on('second-instance', () => { if (v) { if (v.isMinimized()) v.restore(); v.focus(); } });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(async () => {
  const nueva = new Actualiza({ juego: JUEGO, datos: join(app.getPath('userData'), 'version'), sitio: SITIO, pide: (u, o) => net.fetch(u, o) }); await nueva.prepara().catch(e => console.error('actualiza', e.message));
  // si hay versión nueva y da tiempo a bajarla enseguida, se estrena ya; si no, sigue bajando y espera a la próxima vez
  const ventana = () => new BrowserWindow({ width: 1280, height: 720, show: true, fullscreen: !PRUEBA, autoHideMenuBar: true, backgroundColor: '#0f0d0c', title: 'Conquista de Poniente', icon: join(JUEGO, 'iconos/512.png'), webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
  protocol.handle('poniente', async q => {
    let ruta; try { ruta = decodeURIComponent(new URL(q.url).pathname); } catch { return new Response(null, { status: 400 }); }
    const f = resolve(JUEGO, '.' + (ruta === '/' ? '/index.html' : ruta)); if (!f.startsWith(JUEGO + sep) || q.method !== 'GET') return new Response(null, { status: 404 });
    const n = relative(JUEGO, f).split(sep).join('/'), de = n === '_programa.json' ? f : nueva.donde(n); if (!de) return new Response(null, { status: 404 });
    if (n === '_programa.json') { let t = {}; try { t = JSON.parse(await readFile(f, 'utf8')); } catch {} return Response.json(nueva.dice(t.fecha)); }
    try { return new Response(await readFile(de), { headers: { 'content-type': TIPO[extname(f)] ?? 'application/octet-stream' } }); } catch { return new Response(null, { status: 404 }); }
  });
  // solo lo que el juego usa: pantalla completa y el ratón
  const deja = p => p === 'fullscreen' || p === 'pointerLock'; session.defaultSession.setPermissionRequestHandler((_, p, f) => f(deja(p))); session.defaultSession.setPermissionCheckHandler((_, p) => deja(p));
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null); // en el Mac, sin menú no hay Cmd+Q
  v = ventana(); v.on('closed', () => { v = null; }); v.webContents.on('page-title-updated', e => e.preventDefault());
  v.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && (k.key === 'F11' || k.key === 'Enter' && k.alt)) { v.setFullScreen(!v.isFullScreen()); e.preventDefault(); } });
  // un enlace se abre en el navegador de siempre; dentro de la ventana solo vive el juego
  v.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\/github\.com\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  v.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('poniente://juego/')) e.preventDefault(); });
  // si la página se cae (memoria, controlador de la tarjeta), se vuelve a abrir: la partida está guardada
  let caidas = 0; v.webContents.on('render-process-gone', (_, d) => { console.error('caida', d.reason); if (d.reason !== 'clean-exit' && ++caidas < 4) v?.webContents.reload(); });
  let mira = null; const pregunta = () => mira ??= nueva.busca(); // una sola vez por apertura
  if (!(PRUEBA && process.env.PONIENTE_SIN_PRISA)) { v.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(espera())); const r = await Promise.race([pregunta().catch(e => { console.log('actualiza', e.message); }), new Promise(r => setTimeout(r, PRISA, 'tarde'))]); console.log('actualiza', r); if (r === 'lista') await nueva.prepara().catch(e => console.error('actualiza', e.message)); if (!v) return; }
  v.loadURL(INICIO + (PRUEBA ? '?prueba' : ''));
  // con el menú a la vista, la versión estrenada se da por buena; después, y sin prisa, se mira si hay otra
  const menu = () => v?.webContents.executeJavaScript("!!document.querySelector('.menu-lista button')").catch(() => false); let i = 0; while (v && !await menu() && i++ < 240) await new Promise(r => setTimeout(r, 500)); if (!v || i > 240) return; await nueva.sirve().catch(() => {});
  setTimeout(async () => { try { const antes = !!mira, r = await pregunta(); if (!antes) console.log('actualiza', r); if (r === 'lista' && nueva.estado.espera) v?.webContents.executeJavaScript("dispatchEvent(new Event('poniente-nueva'))"); } catch (e) { console.log('actualiza', e.message); } }, PRUEBA ? 500 : 8000);
});
