// El programa de Windows y Mac: una ventana con el juego dentro. Todo se lee del disco; no abre puertos ni pide nada a internet.
const { app, BrowserWindow, Menu, protocol, session, shell } = require('electron'); const { readFile, rm } = require('node:fs/promises'); const { extname, resolve, sep, join } = require('node:path');
const JUEGO = app.isPackaged ? join(__dirname, 'juego') : join(__dirname, '../dist') /* sin empaquetar, lo recién compilado */, INICIO = 'poniente://juego/index.html', PRUEBA = process.argv.includes('--prueba');
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
protocol.registerSchemesAsPrivileged([{ scheme: 'poniente', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
app.commandLine.appendSwitch('force_high_performance_gpu'); // en portátiles con dos tarjetas, la buena
app.commandLine.appendSwitch('ignore-gpu-blocklist'); // Chrome apaga el 3D en tarjetas y controladores viejos aunque puedan con él: aquí se intenta siempre
if (!app.requestSingleInstanceLock()) app.quit();
let v = null;
app.on('second-instance', () => { if (v) { if (v.isMinimized()) v.restore(); v.focus(); } });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(async () => {
  rm(join(app.getPath('userData'), 'version'), { recursive: true, force: true }).catch(() => {}); // lo que bajaba el programa cuando se ponía al día por internet
  const ventana = () => new BrowserWindow({ width: 1280, height: 720, show: true, fullscreen: !PRUEBA, autoHideMenuBar: true, backgroundColor: '#0f0d0c', title: 'Conquista de Poniente', icon: join(JUEGO, 'iconos/512.png'), webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
  protocol.handle('poniente', async q => {
    let ruta; try { ruta = decodeURIComponent(new URL(q.url).pathname); } catch { return new Response(null, { status: 400 }); }
    const f = resolve(JUEGO, '.' + (ruta === '/' ? '/index.html' : ruta)); if (!f.startsWith(JUEGO + sep) || q.method !== 'GET') return new Response(null, { status: 404 });
    if (ruta === '/_programa.json') { let t = {}; try { t = JSON.parse(await readFile(f, 'utf8')); } catch {} return Response.json({ fecha: t.fecha ?? new Date().toISOString(), fijo: true }); }
    try { return new Response(await readFile(f), { headers: { 'content-type': TIPO[extname(f)] ?? 'application/octet-stream' } }); } catch { return new Response(null, { status: 404 }); }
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
  v.loadURL(INICIO + (PRUEBA ? '?prueba' : ''));
});
