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
  stark: { campo: '#e4e8ea', carga: () => LOBO_CORRIENDO() },
  // León rampante de oro en campo carmesí.
  lannister: { campo: '#8c0f1c', carga: () => coloca(carga('lionRampant', { fill: '#e2ae3a', stroke: '#3b1d05', secondary: '#e2ae3a', tertiary: '#b3121f' }), 100, 102, 1.95) },
  // Venado coronado de sable, rampante, en campo de oro.
  baratheon: { campo: '#e9b92c', carga: () => VENADO_RAMPANTE() },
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
  // Halcón de plata en vuelo sobre luna creciente, en campo azul cielo.
  arryn: { campo: '#5d8fc4', carga: () => {
    const luna = '<path d="M145 145A62 62 0 1 1 76 42A49 49 0 1 0 145 145Z" fill="#f4f3ec" stroke="#c9ccd0" stroke-width="1.4"/>';
    const halcon = coloca(carga('falcon', { fill: '#f4f3ec', stroke: '#34475b', secondary: '#f4f3ec', tertiary: '#d8dde2' }), 102, 91, 1.5, -20, -1, 1);
    return luna + halcon;
  } },
  // Trucha de plata saltando sobre ondas horizontales de azur y gules.
  tully: { campo: 'ondas', carga: () => TRUCHA() },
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
function LOBO_CORRIENDO() {
  // Silueta vectorial original: huargo en carrera, con cuatro patas extendidas y cola espesa.
  return `<g fill="#7b858d" stroke="#1b2126" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M45 103C58 87 79 82 101 88C117 92 128 86 140 78L151 82L166 77L159 91L145 98L133 112C117 121 97 120 78 112L63 126L48 129L55 114L43 119L32 114Z"/>
    <path d="M47 103L28 83L31 105L19 119L34 120L53 113Z"/>
    <path d="M79 111L68 132L49 149L42 146L56 127L59 111Z"/>
    <path d="M95 115L109 135L128 146L124 153L114 150L96 139L83 119Z"/>
    <path d="M124 108L145 111L164 126L159 133L148 128L131 119Z"/>
    <path d="M119 102L134 91L150 94L157 101L146 108L131 108Z"/>
    <path d="M136 82L143 67L149 72L147 85L158 78L169 81L158 89L145 91Z"/>
    <path d="M141 73L140 59L146 66L152 55L156 69Z"/>
    <path d="M154 96L171 99L163 105L151 103Z"/>
    <circle cx="153" cy="86" r="2.3" fill="#171c20" stroke="none"/>
  </g>`;
}
function VENADO_RAMPANTE() {
  // Silueta vectorial original: cuerpo erguido, patas delanteras alzadas y cornamenta coronada.
  return `<g fill="#17130f" stroke="#7a5a14" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">
    <path d="M47 132C51 116 68 105 91 104C106 104 119 111 128 106L137 92L151 87L160 91L153 99L142 101L136 116C127 127 111 131 94 128L82 143L70 153L61 151L69 137L59 143L46 157L37 154L48 137Z"/>
    <path d="M72 126L69 150L55 167L47 164L57 146L55 129Z"/>
    <path d="M87 126L91 150L85 174L77 177L80 165L76 142Z"/>
    <path d="M125 116L140 106L151 107L161 99L166 104L154 117L141 118L132 132Z"/>
    <path d="M118 110L128 96L141 94L151 85L156 90L144 103L134 105L128 122Z"/>
    <path d="M127 106L136 82L144 72L151 76L146 87L141 107Z"/>
    <path d="M137 83L132 67L123 57L127 52L140 63L144 78L149 61L159 51L164 55L154 70L151 88Z"/>
    <path d="M144 72L143 55L136 42L141 39L151 53L153 70L162 57L174 51L177 56L164 67L154 83Z"/>
    <path d="M131 83L122 70L110 64L113 59L128 64L139 76Z"/>
    <path d="M129 91L139 88L148 91L145 98L136 99Z" fill="#17130f"/>
    <path d="M134 77L146 73L157 76L154 82L143 83Z" fill="#f0c84b" stroke="#4a350c" stroke-width="1.3"/>
    <path d="M132 72L136 61L142 68L148 60L153 69L159 64L157 78L135 80Z" fill="#f0c84b" stroke="#4a350c" stroke-width="1.3"/>
    <path d="M53 128L42 117L38 120L47 135Z"/>
  </g>`;
}
function TRUCHA() {
  // Trucha original en salto ascendente; no reutiliza la carga heráldica de un salmón.
  return `<g transform="rotate(-34 100 100)" fill="#d3dade" stroke="#1c2a35" stroke-width="2.1" stroke-linejoin="round">
    <path d="M43 101C59 81 83 75 109 84C124 89 135 91 147 84L167 68L161 96L179 103L161 111L167 139L147 121C135 114 124 117 109 122C83 131 59 122 43 101Z"/>
    <path d="M94 83L104 64L119 85Z"/><path d="M101 121L113 141L126 117Z"/><path d="M145 87L154 74L157 91Z"/><path d="M145 118L156 132L157 113Z"/>
    <path d="M43 101L25 82L29 102L25 122Z"/>
    <path d="M75 88Q91 81 108 88M73 113Q91 121 108 115" fill="none" stroke="#eef2f3" stroke-width="2.4"/>
    <g fill="#617482" stroke="none"><circle cx="82" cy="96" r="2"/><circle cx="96" cy="92" r="1.8"/><circle cx="109" cy="97" r="1.7"/><circle cx="91" cy="108" r="1.7"/><circle cx="105" cy="110" r="1.6"/></g>
    <circle cx="151" cy="100" r="2.8" fill="#101820"/><path d="M163 105l7 2" fill="none"/>
  </g>`;
}

const ondas = `<g><rect x="-20" y="-20" width="240" height="280" fill="#23508e"/>${[0, 1, 2, 3, 4].map(i => { const y = -12 + i * 48; const d = `M-20 ${y + 12} C10 ${y - 10} 34 ${y + 34} 64 ${y + 12} S118 ${y - 10} 148 ${y + 12} S202 ${y + 34} 220 ${y + 12} L220 ${y + 34} C190 ${y + 56} 166 ${y + 12} 136 ${y + 34} S82 ${y + 56} 52 ${y + 34} S-2 ${y + 12} -20 ${y + 34}Z`; return `<path d="${d}" fill="#9f1d2b"/>`; }).join('')}</g>`;
const ESC = 'M8 8H192V118C192 172 150 210 100 232C50 210 8 172 8 118Z';

for (const [id, c] of Object.entries(casas)) {
  n = 0;
  const g = c.carga(), campo = c.campo === 'ondas' ? ondas : `<rect x="-20" y="-20" width="240" height="280" fill="${c.campo}"/>`;
  const marca = ({ targaryen: 'dragon-tricefalo', stark: 'huargo-corriendo', lannister: 'leon-rampante', baratheon: 'venado-rampante', tyrell: 'rosa-dorada', martell: 'sol-atravesado-por-lanza', greyjoy: 'kraken', arryn: 'halcon-y-luna-creciente', tully: 'trucha-sobre-ondas' })[id] ?? id;
  const pre = s => s.replace(/id="([rk])(\d+)/g, `id="${id}$1$2`).replace(/(href="|url\()#([rk])(\d+)/g, `$1#${id}$2$3`);
  fs.writeFileSync(new URL(`${id}.svg`, sal), pre(`<svg xmlns="http://www.w3.org/2000/svg" data-charge="${marca}" viewBox="0 0 200 240"><defs><clipPath id="esc"><path d="${ESC}"/></clipPath><linearGradient id="luz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient></defs><g clip-path="url(#esc)">${campo}<g transform="translate(0 6)">${g}</g><path d="${ESC}" fill="url(#luz)"/></g><path d="${ESC}" fill="none" stroke="#2a221a" stroke-width="7"/><path d="${ESC}" fill="none" stroke="#a58e63" stroke-width="2.6"/></svg>`));
  fs.writeFileSync(new URL(`${id}-carga.svg`, sal), pre(`<svg xmlns="http://www.w3.org/2000/svg" data-charge="${marca}" viewBox="0 0 200 200" width="512" height="512">${g}</svg>`));
  fs.writeFileSync(new URL(`${id}-pano.svg`, sal), pre(`<svg xmlns="http://www.w3.org/2000/svg" data-charge="${marca}" viewBox="0 -40 200 280" width="512" height="717"><g transform="scale(1 1.3) translate(0 -20)">${campo}</g>${g}</svg>`));
}
console.log('Blasones listos');
