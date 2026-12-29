// Portada de Conquista Westerros: cinco acciones, sin modos en línea ni accesos secundarios.
import { h, raiz, boton, abre, cierra, confirma } from './ui.js';
import { son } from '../nucleo/audio.js';
import { abrePartidas } from './partidas.js';
import { abreAjustes } from './ajustes.js';
import { idioma, alIdioma } from '../idiomas/idioma.js';

function titulo() {
  const es = idioma() !== 'en';
  return h('h1.nombre-juego', { 'aria-label': es ? 'Conquista Westerros' : 'Conquest Westerros', translate: 'no' },
    h('span.nombre-chico', {}, es ? 'LAS CORONAS DEL DESTINO' : 'CROWNS OF DESTINY'),
    h('span.nombre-grande', {}, 'CONQUISTA'),
    h('span.nombre-subtitulo', {}, 'WESTERROS'));
}

export function abreCreditos() {
  let p;
  const par = (a, b) => h('p', {}, h('b', {}, a), ' ', b);
  p = abre(h('div.velo.centro', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Créditos' },
    h('div.panel.medio.creditos', {},
      h('header', {}, h('h2', {}, 'Créditos')),
      h('div.creditos-cuerpo', {},
        par('El juego', 'Conquista Westerros es un proyecto de aficionados, sin relación comercial con los titulares de las obras que lo inspiran.'),
        par('El mundo', 'Inspirado en Canción de hielo y fuego, de George R. R. Martin, y sus adaptaciones audiovisuales.'),
        par('Los cuerpos', 'MakeHuman y HumanForge.'),
        par('La piedra y la madera', 'Recursos visuales de Poly Haven y ambientCG, sujetos a sus licencias respectivas.'),
        par('Los blasones', 'Recursos heráldicos de Wikimedia Commons, con las licencias de cada autor.'),
        par('Las letras', 'Fontsource, con licencia abierta SIL.'),
        par('El motor', 'Three.js.')),
      h('footer', {}, boton('Volver', () => cierra(p), { clase: 'boton.fuerte' })))));
}

export function menuPortada(esc, motor, acc) {
  raiz.querySelector('.menu-portada')?.remove();
  const op = (texto, data, accion) => boton(h('span', {}, texto), accion, {
    clase: 'opcion opcion-principal',
    ...(data ? { 'data-menu': data } : {})
  });
  let rotulo = titulo();
  const n = h('main.menu-portada', {},
    h('div.portada-ornamento', { 'aria-hidden': 'true' },
      h('span.ornamento-linea'), h('span.ornamento-sello', {}, '✦'), h('span.ornamento-linea')),
    h('div.portada-izq', {},
      rotulo,
      h('p.portada-lema', {}, idioma() === 'en' ? 'THE FATE OF KINGDOMS IS IN YOUR HANDS' : 'EL DESTINO DE LOS REINOS ESTÁ EN TUS MANOS'),
      h('nav.menu-lista', { 'aria-label': 'Menú principal' },
        op('Jugar', 'jugar', () => acc.seleccion('stark')),
        op('Cargar Partida', 'cargar', () => abrePartidas('carga', { alCargar: acc.entra })),
        op('Ajustes', 'ajustes', () => abreAjustes()),
        op('Créditos', 'creditos', abreCreditos),
        op('Salir', 'salir', () => confirma('Salir del juego', '¿Quieres cerrar Conquista Westerros?', 'Salir', acc.sale, 'Quedarme')))),
    h('div.portada-pie', {}, h('span', {}, 'UNA TIERRA. NUEVE CASAS. UNA CORONA.')));
  const quita = alIdioma(() => {
    if (!n.isConnected) return;
    const t = titulo();
    rotulo.replaceWith(t);
    rotulo = t;
    const lema = n.querySelector('.portada-lema');
    if (lema) lema.textContent = idioma() === 'en' ? 'THE FATE OF KINGDOMS IS IN YOUR HANDS' : 'EL DESTINO DE LOS REINOS ESTÁ EN TUS MANOS';
    const pie = n.querySelector('.portada-pie span');
    if (pie) pie.textContent = idioma() === 'en' ? 'ONE LAND. NINE HOUSES. ONE CROWN.' : 'UNA TIERRA. NUEVE CASAS. UNA CORONA.';
  });
  raiz.append(n);
  n.querySelector('[data-menu="jugar"]')?.focus({ preventScroll: true });
  const gesto = () => esc.salta();
  const mueve = e => {
    if (e.pointerType === 'mouse') esc.raton.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  };
  addEventListener('pointerdown', gesto);
  addEventListener('pointermove', mueve);
  const sigue = () => {
    if (!n.isConnected) {
      quita();
      removeEventListener('pointerdown', gesto);
      removeEventListener('pointermove', mueve);
      return;
    }
    requestAnimationFrame(sigue);
  };
  sigue();
  return n;
}
