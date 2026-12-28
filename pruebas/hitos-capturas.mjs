// Fotografía aérea de los lugares principales. node pruebas/hitos-capturas.mjs [filtro] [carpeta]   (con npx vite --port 5173 en marcha, o URL0)
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright'), filtro = new RegExp(process.argv[2] || '.'), dir = process.argv[3] ?? 'pruebas/capturas/hitos', url = process.env.URL0 ?? 'http://localhost:5173/'; mkdirSync(dir, { recursive: true });
// lugar: [cámara, punto de mira], en metros sobre el suelo del recinto
const L = {
  invernalia: ['95,62,135', '0,8,-14'], castillonegro: ['70,30,120', '0,62,-60'], pyke: ['105,48,40', '-4,12,-62'], nido: ['62,34,104', '0,22,-14'], aguasdulces: ['88,62,128', '0,8,-6'], harrenhal: ['105,66,140', '0,34,-20'], rocacasterly: ['105,62,170', '-4,48,-60'],
  desembarco: ['96,84,100', '-6,8,-70'], rocadragon: ['82,52,118', '-6,22,-40'], bastion: ['-105,54,100', '8,26,0'], tarth: ['110,74,140', '-20,6,-20'], altojardin: ['100,78,140', '0,10,-10'], antigua: ['70,70,140', '-50,40,-30'], lanzadelsol: ['118,72,130', '0,16,-16'],
  granwyk: ['-125,46,80', '0,6,-10'], dieztorres: ['110,50,90', '0,12,-8'], lannisport: ['-140,60,110', '0,4,0'], // islas y mares
};
const cola = Object.entries(L).filter(([i]) => filtro.test(i)), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let mal = 0;
await Promise.all([1, 2, 3].map(async () => { for (let c; (c = cola.shift());) { const [id, [cam, mira]] = c, p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 }), err = []; p.on('pageerror', e => err.push(e.message));
  try { await p.goto(`${url}taller/zonas.html?id=${id}&cam=${cam}&mira=${mira}`); await p.waitForFunction(() => document.title === 'listo', null, { timeout: 90000 }); await p.screenshot({ path: `${dir}/${id}.jpg`, type: 'jpeg', quality: 80, timeout: 60000 }); if (err.length) throw new Error(err.join(' | ')); console.log('  bien ', id); } catch (e) { mal++; console.log('  MAL  ', id, e.message.split('\n')[0]); } await p.close(); } }));
await b.close(); process.exit(mal ? 1 : 0);
