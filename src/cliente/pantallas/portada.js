// Portada de Conquista Westerros: cinco acciones, sin modos en línea ni accesos secundarios.
import { h, raiz, boton, abre, cierra, confirma } from './ui.js';
import { abrePartidas } from './partidas.js';
import { abreAjustes } from './ajustes.js';
import { idioma, alIdioma } from '../idiomas/idioma.js';

const ingles = () => idioma() === 'en';
const textos = () => ingles()
  ? { jugar:'Play', cargar:'Load Game', ajustes:'Settings', creditos:'Credits', salir:'Exit' }
  : { jugar:'Jugar', cargar:'Cargar Partida', ajustes:'Ajustes', creditos:'Créditos', salir:'Salir' };

function titulo() {
  const en = ingles();
  return h('h1.nombre-juego', { 'aria-label': en ? 'Conquest Westerros' : 'Conquista Westerros', translate: 'no' },
    h('span.nombre-chico', {}, en ? 'CROWNS OF DESTINY' : 'LAS CORONAS DEL DESTINO'),
    h('span.nombre-grande', {}, 'CONQUISTA'),
    h('span.nombre-subtitulo', {}, 'WESTERROS'));
}

export function abreCreditos() {
  const en=ingles(); let p;
  const par=(a,b)=>h('p',{},h('b',{},a),' ',b);
  p=abre(h('div.velo.centro',{role:'dialog','aria-modal':'true','aria-label':en?'Credits':'Créditos'},
    h('div.panel.medio.creditos',{},
      h('header',{},h('h2',{},en?'Credits':'Créditos')),
      h('div.creditos-cuerpo',{},
        par(en?'The game':'El juego',en?'Conquest Westerros is an independent fan project and is not affiliated with the rights holders of the works that inspired it.':'Conquista Westerros es un proyecto de aficionados, sin relación comercial con los titulares de las obras que lo inspiran.'),
        par(en?'The world':'El mundo',en?'Inspired by A Song of Ice and Fire by George R. R. Martin and its screen adaptations.':'Inspirado en Canción de hielo y fuego, de George R. R. Martin, y sus adaptaciones audiovisuales.'),
        par(en?'Characters':'Los cuerpos','MakeHuman and HumanForge.'),
        par(en?'Stone and wood':'La piedra y la madera','Poly Haven and ambientCG resources, subject to their respective licenses.'),
        par(en?'Heraldry':'Los blasones','Wikimedia Commons resources, under each creator’s license.'),
        par(en?'Typefaces':'Las letras','Fontsource, under the open SIL license.'),
        par(en?'Engine':'El motor','Three.js.')),
      h('footer',{},boton(en?'Back':'Volver',()=>cierra(p),{clase:'boton.fuerte'})))));
}

export function menuPortada(esc, motor, acc) {
  raiz.querySelector('.menu-portada')?.remove();
  const op=(clave,accion)=>boton(h('span',{},textos()[clave]),accion,{
    clase:'opcion opcion-principal',
    'data-menu':clave
  });
  let rotulo=titulo();
  const n=h('main.menu-portada',{},
    h('div.portada-ornamento',{'aria-hidden':'true'},
      h('span.ornamento-linea'),h('span.ornamento-sello',{},'✦'),h('span.ornamento-linea')),
    h('div.portada-izq',{},
      rotulo,
      h('p.portada-lema',{},ingles()?'THE FATE OF KINGDOMS IS IN YOUR HANDS':'EL DESTINO DE LOS REINOS ESTÁ EN TUS MANOS'),
      h('nav.menu-lista',{'aria-label':ingles()?'Main menu':'Menú principal'},
        op('jugar',()=>acc.seleccion('stark')),
        op('cargar',()=>abrePartidas('carga',{alCargar:acc.entra})),
        op('ajustes',()=>abreAjustes()),
        op('creditos',abreCreditos),
        op('salir',()=>confirma(ingles()?'Exit the game':'Salir del juego',ingles()?'Do you want to close Conquest Westerros?':'¿Quieres cerrar Conquista Westerros?',textos().salir,acc.sale,ingles()?'Stay':'Quedarme')))),
    h('div.portada-pie',{},h('span',{},ingles()?'ONE LAND. NINE HOUSES. ONE CROWN.':'UNA TIERRA. NUEVE CASAS. UNA CORONA.')));
  const quita=alIdioma(()=>{
    if(!n.isConnected)return;
    const t=titulo();rotulo.replaceWith(t);rotulo=t;
    for(const [clave,valor] of Object.entries(textos())){
      const span=n.querySelector('[data-menu="'+clave+'"] span'); if(span)span.textContent=valor;
    }
    const nav=n.querySelector('nav.menu-lista'); if(nav)nav.setAttribute('aria-label',ingles()?'Main menu':'Menú principal');
    const lema=n.querySelector('.portada-lema'); if(lema)lema.textContent=ingles()?'THE FATE OF KINGDOMS IS IN YOUR HANDS':'EL DESTINO DE LOS REINOS ESTÁ EN TUS MANOS';
    const pie=n.querySelector('.portada-pie span'); if(pie)pie.textContent=ingles()?'ONE LAND. NINE HOUSES. ONE CROWN.':'UNA TIERRA. NUEVE CASAS. UNA CORONA.';
  });
  raiz.append(n);
  n.querySelector('[data-menu="jugar"]')?.focus({preventScroll:true});
  const gesto=()=>esc.salta();
  const mueve=e=>{if(e.pointerType==='mouse')esc.raton.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);};
  addEventListener('pointerdown',gesto);addEventListener('pointermove',mueve);
  const sigue=()=>{
    if(!n.isConnected){quita();removeEventListener('pointerdown',gesto);removeEventListener('pointermove',mueve);return;}
    requestAnimationFrame(sigue);
  };
  sigue();return n;
}
