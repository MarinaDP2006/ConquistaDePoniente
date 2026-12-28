// Ebanistería de la interfaz: cada casa fabrica sus paneles con lo que tiene a mano. Todo se dibuja en SVG al vuelo.
const uri = s => `url("data:image/svg+xml,${encodeURIComponent(s.replace(/\s+/g, ' '))}")`;
const svg = (w, h, t, x = '') => uri(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' ${x}>${t}</svg>`);
/** Marco de 96×96 cortado a 32: una esquina y un tramo que se repite, girados a los cuatro lados. */
const marco = (esq, lado) => svg(96, 96, [0, 90, 180, 270].map(a => `<g transform='rotate(${a} 48 48)'>${esq}<g transform='translate(32 0)'>${lado}</g></g>`).join(''));
/** Materia: ruido con luz rasante encima de un color, sin costuras. */
const materia = ({ f, oct = 4, semilla = 3, alto = 3, luz = '#fff', color, tipo = 'fractalNoise', extra = '', w = 420, h = 420, az = 235, el = 52 }) => svg(w, h, `<filter id='a' x='0' y='0' width='100%' height='100%'><feTurbulence type='${tipo}' baseFrequency='${f}' numOctaves='${oct}' seed='${semilla}' stitchTiles='stitch' result='n'/><feDiffuseLighting in='n' surfaceScale='${alto}' lighting-color='${luz}' result='l'><feDistantLight azimuth='${az}' elevation='${el}'/></feDiffuseLighting></filter><rect width='${w}' height='${h}' fill='${color}'/><rect width='${w}' height='${h}' filter='url(#a)' style='mix-blend-mode:multiply'/>${extra}`);
const vetas = (f, color, tabla, sem) => `<filter id='v' x='0' y='0' width='100%' height='100%'><feTurbulence type='turbulence' baseFrequency='${f}' numOctaves='4' seed='${sem}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0'/><feComponentTransfer><feFuncA type='table' tableValues='${tabla}'/></feComponentTransfer><feComposite in2='SourceAlpha' operator='in' result='m'/><feFlood flood-color='${color}'/><feComposite in2='m' operator='in'/></filter><rect width='100%' height='100%' filter='url(#v)'/>`;
const estrella = (x, y, r, c, x2 = '') => `<g transform='translate(${x} ${y})' fill='${c}' ${x2}><rect x='${-r}' y='${-r}' width='${2 * r}' height='${2 * r}'/><rect x='${-r}' y='${-r}' width='${2 * r}' height='${2 * r}' transform='rotate(45)'/></g>`;
const hoja = (x, y, a, c, k = 1) => `<path transform='translate(${x} ${y}) rotate(${a}) scale(${k})' d='M0 0C3-6 9-7 13-4 10 1 5 3 0 0z' fill='${c}'/>`;
const rosa = (x, y, r) => `<g transform='translate(${x} ${y})'>${[0, 72, 144, 216, 288].map(a => `<circle cx='0' cy='${-r * .62}' r='${r * .52}' transform='rotate(${a})' fill='#d9b750' stroke='#7d6119' stroke-width='1'/>`).join('')}<circle r='${r * .34}' fill='#8a6a1b'/></g>`;
const remache = (x, y, r = 3.4) => `<circle cx='${x}' cy='${y + .8}' r='${r}' fill='#0b0a09'/><circle cx='${x}' cy='${y}' r='${r}' fill='#8d8779'/><circle cx='${x - .9}' cy='${y - 1}' r='${r * .4}' fill='#dcd6c6'/>`;

export const MARCOS = {
  // sin casa: piedra clara, y un filo de bronce gastado
  poniente: {
    tela: materia({ f: '.035 .05', oct: 5, semilla: 11, color: '#26333b', alto: 2.4, el: 56, luz: '#dfe8ec' }),
    marco: marco(`<path d='M4 32V12L12 4H32' fill='none' stroke='#0c1317' stroke-width='6'/><path d='M4 32V12L12 4H32' fill='none' stroke='#9a8458' stroke-width='2.400'/><path d='M10 32V15L15 10H32' fill='none' stroke='#9a8458' stroke-opacity='.45'/>`, `<path d='M0 4H32' stroke='#0c1317' stroke-width='6'/><path d='M0 4H32' stroke='#9a8458' stroke-width='2.400'/><path d='M0 10H32' stroke='#9a8458' stroke-opacity='.45'/>`),
  },
  targaryen: {
    tela: materia({ f: '.009 .021', color: '#1c1518', alto: 9, el: 40, tipo: 'turbulence', luz: '#cdbfc4', extra: vetas('.006 .011', '#ff4a1e', '.85 .3 .04 0 0 0 0 0', 8) }),
    marco: marco(`<path d='M2 30L2 14 0 0 14 2 30 2 24 8 12 8 8 12 8 24z' fill='#0a0809'/><path d='M10 32V11H32' fill='none' stroke='#a8161d' stroke-width='1.6'/><path d='M0 0L17 6 6 17z' fill='#c4262a'/>`, `<path d='M0 2L4 8 9 1 15 8 20 3 26 8 32 2V9H0z' fill='#0a0809'/><path d='M0 11H32' stroke='#a8161d' stroke-width='1.6'/>`),
    adorno: svg(200, 60, `<path d='M0 30L30 6 28 18 60 2 56 16 100 4 100 56 56 44 60 58 28 42 30 54z' fill='#000' opacity='.55'/>`),
  },
  stark: {
    tela: materia({ f: '.55 .035', oct: 3, color: '#343b41', alto: 1.6, luz: '#dfe6ec', extra: vetas('.004 .006', '#0d1114', '0 .1 .35 .6 .75', 5) }),
    marco: marco(`<path d='M0 3H32V13H0z' fill='#1b1f22'/><path d='M0 3H32' stroke='#8b949c'/><path d='M0 13H32' stroke='#000'/>${remache(13, 8)}`, ''),
    adorno: svg(330, 44, `<defs><linearGradient id='g' x2='0' y2='1'><stop stop-color='#5c646b'/><stop offset='.5' stop-color='#cfd6db'/><stop offset='1' stop-color='#41484e'/></linearGradient></defs><rect x='4' y='17' width='40' height='10' rx='3' fill='#2a1d15'/><path d='M8 17l4 10M16 17l4 10M24 17l4 10M32 17l4 10' stroke='#6d4a30' stroke-width='2'/><circle cx='4' cy='22' r='4' fill='url(#g)'/><path d='M44 2h8v40h-8z' fill='url(#g)'/>`),
  },
  lannister: {
    tela: materia({ f: '.8', oct: 2, color: '#5a0f19', alto: .9, luz: '#ffe9d8', w: 240, h: 240, extra: `<g fill='none' stroke='#d8a53c' stroke-opacity='.2' stroke-width='1.4'><path d='M0 60L60 0 120 60 60 120zM120 60L180 0 240 60 180 120zM0 180L60 120 120 180 60 240zM120 180L180 120 240 180 180 240z'/></g><g fill='#d8a53c' fill-opacity='.22'>${[[60, 60], [180, 60], [60, 180], [180, 180], [0, 0], [120, 0], [240, 0], [0, 120], [120, 120], [240, 120], [0, 240], [120, 240], [240, 240]].map(([x, y]) => `<path transform='translate(${x} ${y})' d='M0-15C6-6 6-6 15 0 6 6 6 6 0 15-6 6-6 6-15 0-6-6-6-6 0-15z'/>`).join('')}</g>` }),
    marco: marco(`<defs><linearGradient id='o' x2='1' y2='1'><stop stop-color='#fff0b5'/><stop offset='.45' stop-color='#c08a26'/><stop offset='1' stop-color='#6d4708'/></linearGradient></defs><path d='M3 32V3H32V8H8V32z' fill='url(#o)'/><path d='M14 32V14H32' fill='none' stroke='#e6b94f' stroke-width='1.5'/><circle cx='13' cy='13' r='10' fill='url(#o)' stroke='#5b3a06'/><path d='M13 5C15 11 15 11 21 13 15 15 15 15 13 21 11 15 11 15 5 13 11 11 11 11 13 5z' fill='#7a1019'/>`, `<path d='M0 3H32V8H0z' fill='#c08a26'/><path d='M0 4H32' stroke='#fff0b5' stroke-width='1.2'/><path d='M0 14H32' stroke='#e6b94f' stroke-width='1.5'/>`),
    ficha: svg(26, 22, `<ellipse cx='13' cy='11' rx='11.500' ry='10' fill='#000'/>`),
  },
  baratheon: {
    tela: materia({ f: '.032', oct: 2, color: '#3f3b33', alto: 11, el: 48, luz: '#fff3d6', w: 360, h: 360, extra: vetas('.02', '#6d3a12', '0 0 .02 .14 .4', 12) }),
    marco: marco(`<path d='M10 0H32V20H20V32H0V10z' fill='#25221d'/><path d='M10 1H32M1 32V10L10 1' stroke='#d6a528' stroke-width='1.6' fill='none'/><path d='M20 32V20H32' stroke='#000' stroke-width='1.6' fill='none'/>${remache(12, 12, 4.4)}`, `<path d='M0 0H32V20H0z' fill='#25221d'/><path d='M0 1H32' stroke='#d6a528' stroke-width='1.6'/><path d='M0 20H32' stroke='#000' stroke-width='1.6'/>${remache(16, 11, 3.6)}`),
  },
  tyrell: {
    tela: materia({ f: '.7', oct: 2, color: '#1d3b25', alto: .9, luz: '#f4ffe6', w: 200, h: 200, extra: `<g fill='none' stroke='#5d8a4a' stroke-opacity='.35' stroke-width='1.6'><path d='M50 0C20 50 80 50 50 100 20 150 80 150 50 200M150 0C180 50 120 50 150 100 180 150 120 150 150 200'/></g>${[[42, 40, -30], [58, 60, 200], [42, 140, -30], [58, 160, 200], [158, 40, 200], [142, 60, -30], [158, 140, 200], [142, 160, -30]].map(([x, y, a]) => hoja(x, y, a, "#5d8a4a' fill-opacity='.35")).join('')}` }),
    marco: marco(`<path d='M9 32C8 22 10 10 32 9' fill='none' stroke='#4c7a37' stroke-width='3'/>${hoja(9, 27, 120, '#6fa04c', .8)}${hoja(26, 9, -40, '#6fa04c', .8)}${rosa(12, 12, 11)}`, `<path d='M0 9C8 4 24 14 32 9' fill='none' stroke='#4c7a37' stroke-width='3'/>${hoja(8, 7, -45, '#7db257')}${hoja(22, 11, 35, '#5c8f41')}`),
    ficha: svg(30, 24, `<path d='M2 14C5 3 18 1 28 5 25 17 13 22 2 14z'/>`),
  },
  martell: {
    tela: materia({ f: '.5', oct: 2, color: '#3a2015', alto: .8, luz: '#ffe9cf', w: 160, h: 160, extra: `<g opacity='.3'>${[[40, 40], [120, 40], [40, 120], [120, 120]].map(([x, y]) => estrella(x, y, 17, 'none', "stroke='#f2a24a' stroke-width='1.6'") + estrella(x, y, 7, '#d8651c')).join('')}<path d='M0 0L16 16M64 64L96 96M160 0L144 16M96 64L64 96M0 160L16 144M160 160L144 144M80 0V16M80 160V144M0 80H16M160 80H144M64 40H96M64 120H96M40 64V96M120 64V96' stroke='#f2a24a' stroke-width='1.600'/></g>` }),
    marco: marco(`<path d='M0 0H32V22H22V32H0z' fill='#27406b'/><path d='M1 32V1H32' fill='none' stroke='#f2a24a' stroke-width='2'/><path d='M22 32V22H32' fill='none' stroke='#f2a24a' stroke-width='2'/>${estrella(11, 11, 6.5, '#e8e0cc')}${estrella(11, 11, 3, '#d8651c')}`, `<path d='M0 0H32V22H0z' fill='#d9cfb6'/><path d='M0 1H32M0 21H32' stroke='#f2a24a' stroke-width='2'/><path d='M0 11L8 3 16 11 24 3 32 11 24 19 16 11 8 19z' fill='#1f6a72'/>${estrella(8, 11, 3, '#d8651c')}${estrella(24, 11, 3, '#27406b')}`),
    adorno: svg(240, 240, `<g transform='translate(120 120)' fill='#d8651c'>${Array.from({ length: 16 }, (_, i) => `<path transform='rotate(${i * 22.5})' d='${i % 2 ? 'M-6-88L0-108 6-88z' : 'M-10-86L0-119 10-86z'}'/>`).join('')}</g>`),
  },
  greyjoy: {
    tela: materia({ f: '.012 .32', oct: 4, color: '#3c4143', alto: 3.4, luz: '#dfe9ea', w: 400, h: 400, extra: `<g fill='#07090a'><rect y='98' width='400' height='4'/><rect y='198' width='400' height='4'/><rect y='298' width='400' height='4'/><rect y='396' width='400' height='4'/><rect x='130' width='3' height='98'/><rect x='300' y='102' width='3' height='96'/><rect x='70' y='202' width='3' height='96'/><rect x='240' y='302' width='3' height='94'/></g>${[[122, 14], [140, 14], [292, 116], [310, 116], [62, 216], [80, 216], [232, 316], [250, 316]].map(([x, y]) => remache(x, y, 3)).join('')}${vetas('.01 .03', '#2f5a4a', '0 0 .05 .22 .5', 21)}` }),
    marco: marco(`<path d='M11 32C11 14 14 11 32 11' fill='none' stroke='#1b130a' stroke-width='14'/><path d='M11 32C11 14 14 11 32 11' fill='none' stroke='#a08a5e' stroke-width='11'/><path d='M6 28L16 24M7 20L17 19M10 12L18 16M19 6L20 16M28 6L25 16' stroke='#4e3d21' stroke-width='2'/><circle cx='12' cy='12' r='8' fill='#a08a5e' stroke='#1b130a' stroke-width='2'/><path d='M7 8C13 8 16 12 17 17M8 14C11 14 12 16 13 19' stroke='#4e3d21' stroke-width='1.800' fill='none'/>`, `<path d='M0 4H32V18H0z' fill='#1b130a'/><path d='M0 5.500H32V16.500H0z' fill='#a08a5e'/><path d='M2 17L8 5M10 17L16 5M18 17L24 5M26 17L32 5' stroke='#4e3d21' stroke-width='2'/><path d='M0 7H32' stroke='#d6c293' stroke-opacity='.5' stroke-width='1.5'/>`),
  },
  arryn: {
    tela: materia({ f: '.004 .007', oct: 3, color: '#eef2f6', alto: 1.2, el: 62, w: 500, h: 500, extra: vetas('.006 .012', '#6f8fae', '.5 .22 .06 0 0 0 0', 4) }),
    marco: marco(`<path d='M6 32V26M26 6H32' stroke='#4f7ba6' stroke-width='1.6'/><path d='M24 5A11 11 0 1 0 24 23 9 9 0 1 1 24 5z' fill='#4f8dc4'/>`, `<path d='M0 6H32' stroke='#4f7ba6' stroke-width='1.6'/>`),
  },
  tully: {
    tela: materia({ f: '.02 .05', oct: 5, color: '#e6d6b0', alto: 1.5, el: 60, luz: '#fff8e4', w: 440, h: 440, extra: vetas('.007', '#7c5a28', '0 0 .06 .16 .34', 9) }),
    marco: marco(`<path d='M0 0H32V20H20V32H0z' fill='#2c5ba8'/><path d='M20 32V20H32' stroke='#a32a30' stroke-width='3' fill='none'/><path d='M4 12C8 5 14 5 19 10L23 7V15L19 13C14 18 8 18 4 12z' fill='#d5dbe2'/><circle cx='8.500' cy='11' r='1.200' fill='#111'/>`, `<path d='M0 0H32V20H0z' fill='#2c5ba8'/><path d='M0 7C5 2 11 2 16 7S27 12 32 7M0 14C5 9 11 9 16 14S27 19 32 14' fill='none' stroke='#b9c9e4' stroke-width='1.800'/><path d='M0 20H32' stroke='#a32a30' stroke-width='3'/>`),
    ficha: svg(64, 20, `<path d='M0 8C8 0 24 0 32 8S56 16 64 8V20H0z'/>`),
  },
};
/** Cuelga del documento los materiales de la casa. */
export function viste(casa) { const d = document.documentElement.style, m = MARCOS[casa]; for (const k of ['tela', 'marco', 'adorno', 'ficha']) d.setProperty('--' + k + '-casa', m[k] ?? 'none'); }
