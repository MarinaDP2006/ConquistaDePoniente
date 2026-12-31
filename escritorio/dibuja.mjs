// Las máquinas de prueba no tienen tarjeta gráfica: se dibuja con el procesador. En las de Mac depende de la máquina, así que se busca una manera que dé 3D antes de empezar.
/** Los argumentos con los que este programa consigue 3D en esta máquina. */
export async function comoDibuja(pw, exe, datos, busca = process.platform === 'darwin') {
  if (!busca) return process.platform === 'linux' ? ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] : [];
  for (const m of [[], ['--use-angle=metal'], ['--use-gl=angle', '--use-angle=swiftshader', '--disable-gpu-sandbox'], ['--use-angle=swiftshader-webgl', '--disable-gpu-sandbox'], ['--use-angle=gl'], ['--in-process-gpu', '--use-angle=swiftshader']]) {
    let r = 'no abre', a = null; try { a = await pw._electron.launch({ executablePath: exe, timeout: 30000, args: [`--user-data-dir=${datos}-3d`, '--prueba', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...m] }); const p = await a.firstWindow(); await p.waitForSelector('.menu-lista button', { timeout: 60000 }); /* antes, la ventana aún está cargando y no sabe contestar */ r = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'); return g ? 'bien ' + g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) : 'sin 3D'; }); } catch (e) { r = e.message.split('\n')[0]; } await a?.close().catch(() => {});
    console.log(`      dibujar con ${m.join(' ') || 'lo normal'}: ${r}`); if (r.startsWith('bien')) return m;
  }
  return [];
}
