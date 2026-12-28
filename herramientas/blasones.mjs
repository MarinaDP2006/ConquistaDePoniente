// Compone los nueve blasones canónicos a partir de cargas heráldicas (herramientas/cargas).
// Salida por casa: <casa>.svg (escudo completo), <casa>-carga.svg (solo el emblema) y <casa>-paño.svg (campo cuadrado para estandartes).
// Uso: node herramientas/blasones.mjs
import fs from 'node:fs';
const aqui = new URL('./cargas/', import.meta.url), sal = new URL('../src/cliente/public/blasones/', import.meta.url);
let n = 0;
const carga = (nombre, { fill, stroke = '#1a0d08', secondary = fill, tertiary = fill, extra = '' }) => {
  let s = fs.readFileSync(new URL(nombre + '.svg', aqui), 'utf8');
  s = s.replace(/<metadata[^>]*\/>/, '').replace(/<\/?svg[^>]*>/g, '');
  const k = 'k' + ++n; // ids únicos: algunas cargas (el kraken) se reflejan a sí mismas con <use>
  s = s.replace(/ id="([^"]*)"/g, ` id="${k}$1"`).replace(/href="#([^"]*)"/g, `href="#${k}$1"`).replace(/url\(#([^)]*)\)/g, `url(#${k}$1)`);
  s = s.replace(/class="secondary"/g, `fill="${secondary}"`).replace(/class="tertiary"/g, `fill="${tertiary}"`);
  return `<g fill="${fill}" stroke="${stroke}" ${extra}>${s}</g>`;
};
// Cargas centradas en (100,100). coloca() las lleva a su sitio.
const coloca = (g, x, y, k, rot = 0, sx = 1, sy = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k * sx} ${k * sy}) translate(-100 -100)">${g}</g>`;
const recorta = (g, puntos) => { const id = 'r' + ++n; return `<clipPath id="${id}"><polygon points="${puntos}"/></clipPath><g clip-path="url(#${id})">${g}</g>`; };


const casas = {
  // Dragón tricéfalo de gules exhalando llamas, en campo de sable.
  targaryen: { campo: '#0b0909', carga: () => {
    const d = () => carga('wyvernWithWingsDisplayed', { fill: '#c8102e', stroke: '#1d0406', secondary: '#c8102e', tertiary: '#f1d9b0' });
    return DRAGON(d);
  } },
  // Huargo gris corriendo en campo blanco de hielo.
  stark: { campo: '#e4e8ea', carga: () => LOBO(o => carga('martenCourant', o), o => carga('wolfPassant', o)) },
  // León rampante de oro en campo carmesí.
  lannister: { campo: '#8c0f1c', carga: () => coloca(carga('lionRampant', { fill: '#e2ae3a', stroke: '#3b1d05', secondary: '#e2ae3a', tertiary: '#b3121f' }), 100, 102, 1.95) },
  // Venado coronado de sable, rampante, en campo de oro.
  baratheon: { campo: '#e9b92c', carga: () => VENADO() },
  // Rosa de oro en campo de sinople.
  tyrell: { campo: '#2f6b35', carga: () => coloca(carga('rose', { fill: '#e6b93f', stroke: '#4a3208', secondary: '#c98f1f', tertiary: '#3f8a45' }), 100, 100, 1.85) },
  // Sol de gules atravesado por una lanza de oro, en campo naranja.
  martell: { campo: '#e8792a', carga: () => {
    const sol = coloca(carga('sun', { fill: '#b3141f', stroke: '#3c0508' }), 100, 100, 1.75);
    const asta = (y1, y2) => `<path d="M-2.6 ${y1}h5.2V${y2}h-5.2z" fill="#f0c24a" stroke="#4a2505" stroke-width="1.1"/>`;
    const punta = '<path d="M0-104 8-82 3.4-70h-6.8L-8-82Z" fill="#f7dc8a" stroke="#4a2505" stroke-width="1.1"/><path d="M0-104V-70" stroke="#4a2505" stroke-width=".8"/><path d="M-5-70H5v5H-5z" fill="#c78a1e" stroke="#4a2505" stroke-width="1"/>';
    const g = c => `<g transform="translate(100 100) rotate(45)">${c}</g>`;
    return g(asta(-66, 0) + punta) + sol + g(asta(-6, 98) + '<ellipse rx="6" ry="3.4" cy="-6" fill="#5e0a10"/>' + asta(-5, 40));
  } },
  // Kraken de oro en campo de sable.
  greyjoy: { campo: '#0c0d0e', carga: () => coloca(carga('kraken', { fill: '#e0a92e', stroke: '#2c1a02', secondary: '#e0a92e', tertiary: '#7d1a12' }), 100, 101, 2.05) },
  // Halcón azul celeste en vuelo sobre luna blanca, en campo celeste.
  arryn: { campo: '#5d8fc4', carga: () => `<circle cx="100" cy="100" r="70" fill="#f4f3ec" stroke="#c9ccd0" stroke-width="1.4"/>` + coloca(carga('falcon', { fill: '#3f78b8', stroke: '#0e2440', secondary: '#3f78b8', tertiary: '#e8c25a' }), 102, 99, 1.5, -20, -1, 1) },
  // Trucha de plata saltando sobre ondas de azur y gules.
  tully: { campo: 'ondas', carga: () => coloca(carga('salmon', { fill: '#d3dade', stroke: '#1c2a35', secondary: '#eef2f3', tertiary: '#aab6bd' }), 100, 100, 2.1, -44, -1, 1.25) },
};

function DRAGON(d) {
  // Un cuerpo, tres cuellos: la cabeza original se repite a izquierda y derecha desde la misma raíz.
  const cuello = () => recorta(d(), '84,64 114,64 118.6,71.5 117,75 109,79 108,84 109,95 108,104 91,104 90,93 94,84 90,81 86,80 82.4,77');
  const raiz = (g, r, sx, dx, dy, k) => `<g transform="translate(${100 + dx} ${102 + dy}) rotate(${r}) scale(${k * sx} ${k}) translate(-100 -102)">${g}</g>`;
  const alaI = `<g transform="translate(-13 6) rotate(-14 86 98)">${recorta(d(), '50,50 80,50 86,80 88,92 92,104 84,112 50,112')}</g>`;
  const alaD = `<g transform="translate(12 5) rotate(12 114 98)">${recorta(d(), '150,50 122,50 119,78 110,84 110,98 113,103 136,97 150,86')}</g>`;
  const tronco = recorta(d(), '88,92 112,88 116,102 150,92 150,150 50,150 50,108 84,103');
  return `<g transform="translate(100 112) scale(1.8) translate(-100 -102)">${alaI}${alaD}${tronco}${raiz(cuello(), 34, -1, 6, 1, .98)}${raiz(cuello(), -30, 1, -6, 1, .98)}${raiz(cuello(), 12, 1, 0, -6, 1.2)}</g>`;
}
function LOBO(cuerpo, cabeza) {
  const o = { fill: '#7b858d', stroke: '#1b2126', secondary: '#7b858d', tertiary: '#a51c26' };
  const c = cuerpo({ ...o, tertiary: '#7b858d' });
  return `<g transform="translate(6 4)">${coloca(recorta(c, '74,60 150,60 150,140 60,140 60,102 72,101'), 104, 100, 1.95, 0, 1, 1.75)}${coloca(recorta(cabeza(o), '55,78 90,78 97,92 93,106 82,110 74,101 55,101'), 98, 100, 2.15, 0)}</g>`;
}
function VENADO() {
  const o = { fill: '#17130f', stroke: '#7a5a14', secondary: '#17130f', tertiary: '#17130f' };
  const corona = coloca(carga('crown', { fill: '#f4d36a', stroke: '#2a1c04', secondary: '#c4161c' }), 85.5, 74.6, .17, 8);
  return `<g transform="translate(102 104) rotate(30) scale(1.78) translate(-100 -100)">${carga('stagPassant', o)}${corona}</g>`;
}

const ondas = `<g><rect x="-20" y="-20" width="240" height="280" fill="#23508e"/>${[0, 1, 2, 3, 4].map(i => { const x = -8 + i * 48; let d = `M${x} -20`; for (let y = -20; y < 260; y += 40) d += `q12 10 0 20t0 20`; d += `h24`; for (let y = 260; y > -20; y -= 40) d += `q12 -10 0 -20t0 -20`; return `<path d="${d}z" fill="#9f1d2b"/>`; }).join('')}</g>`;
const ESC = 'M8 8H192V118C192 172 150 210 100 232C50 210 8 172 8 118Z';

for (const [id, c] of Object.entries(casas)) {
  n = 0;
  const g = c.carga(), campo = c.campo === 'ondas' ? ondas : `<rect x="-20" y="-20" width="240" height="280" fill="${c.campo}"/>`;
  const pre = s => s.replace(/id="([rk])(\d+)/g, `id="${id}$1$2`).replace(/(href="|url\()#([rk])(\d+)/g, `$1#${id}$2$3`);
  fs.writeFileSync(new URL(`${id}.svg`, sal), pre(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240"><defs><clipPath id="esc"><path d="${ESC}"/></clipPath><linearGradient id="luz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient></defs><g clip-path="url(#esc)">${campo}<g transform="translate(0 6)">${g}</g><path d="${ESC}" fill="url(#luz)"/></g><path d="${ESC}" fill="none" stroke="#2a221a" stroke-width="7"/><path d="${ESC}" fill="none" stroke="#a58e63" stroke-width="2.6"/></svg>`));
  fs.writeFileSync(new URL(`${id}-carga.svg`, sal), pre(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="512" height="512">${g}</svg>`));
  fs.writeFileSync(new URL(`${id}-pano.svg`, sal), pre(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -40 200 280" width="512" height="717"><g transform="scale(1 1.3) translate(0 -20)">${campo}</g>${g}</svg>`));
}
console.log('Blasones listos');
