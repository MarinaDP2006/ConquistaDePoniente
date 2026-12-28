// Controles táctiles funcionales: movimiento continuo, cámara por arrastre y acciones.
import { pulsaVirtual, ejecutaVirtual, raton, activa } from './entrada.js';

export function instalaTactil(raiz, acciones = {}) {
  if (!matchMedia('(pointer: coarse)').matches) return () => {};
  const panel = document.createElement('div');
  panel.className = 'controles-tactiles';
  panel.setAttribute('aria-label', 'Controles táctiles');
  Object.assign(panel.style, { position:'fixed', inset:'auto 0 max(12px, env(safe-area-inset-bottom)) 0', zIndex:'80', display:'flex', justifyContent:'space-between', alignItems:'end', padding:'12px', gap:'12px', pointerEvents:'none', touchAction:'none', userSelect:'none' });
  const grupo = document.createElement('div');
  Object.assign(grupo.style,{display:'grid',gridTemplateColumns:'repeat(3,52px)',gridTemplateRows:'repeat(3,52px)',gap:'5px',pointerEvents:'auto'});
  const boton = (texto, accion, mantener=false) => {
    const b=document.createElement('button'); b.type='button'; b.textContent=texto; b.setAttribute('aria-label',accion);
    Object.assign(b.style,{width:'52px',height:'52px',border:'1px solid rgba(240,225,190,.75)',borderRadius:'14px',background:'rgba(18,15,14,.78)',color:'#fff',font:'bold 20px system-ui',textAlign:'center',touchAction:'none',backdropFilter:'blur(5px)'});
    const down=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);b.style.background='rgba(150,45,38,.95)'; if(mantener) pulsaVirtual(accion,true); else ejecutaVirtual(accion);};
    const up=e=>{e.preventDefault();b.style.background='rgba(18,15,14,.78)';if(mantener)pulsaVirtual(accion,false);};
    b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);
    return b;
  };
  const vacio=()=>{const n=document.createElement('span');return n;};
  grupo.append(vacio(),boton('▲','adelante',true),vacio(),boton('◀','izquierda',true),boton('●','saltar'),boton('▶','derecha',true),vacio(),boton('▼','atras',true),vacio());
  const accionesBox=document.createElement('div');
  Object.assign(accionesBox.style,{display:'grid',gridTemplateColumns:'repeat(2,56px)',gap:'7px',pointerEvents:'auto'});
  accionesBox.append(boton('Correr','correr',true),boton('Hablar','interactuar'),boton('Dragón','montar'),boton('Mapa','mapa'),boton('Pausa','escape'),boton('Orden','dragon'));
  panel.append(grupo,accionesBox); raiz.append(panel);
  // Arrastrar sobre la escena rota la cámara. No captura los toques de los botones.
  const canvas=document.getElementById('lienzo'); let anterior=null;
  const inicio=e=>{if(e.target.closest?.('.controles-tactiles'))return; anterior={x:e.clientX,y:e.clientY};};
  const mueve=e=>{if(!anterior||!activa.juego)return;raton.x+=e.clientX-anterior.x;raton.y+=e.clientY-anterior.y;anterior={x:e.clientX,y:e.clientY};};
  const fin=()=>{anterior=null;};
  canvas?.addEventListener('pointerdown',inicio); canvas?.addEventListener('pointermove',mueve); canvas?.addEventListener('pointerup',fin); canvas?.addEventListener('pointercancel',fin);
  const resize=()=>{panel.style.padding='10px';};
  addEventListener('orientationchange',resize);
  return ()=>{pulsaVirtual('adelante',false);pulsaVirtual('atras',false);pulsaVirtual('izquierda',false);pulsaVirtual('derecha',false);pulsaVirtual('correr',false);panel.remove();canvas?.removeEventListener('pointerdown',inicio);canvas?.removeEventListener('pointermove',mueve);canvas?.removeEventListener('pointerup',fin);canvas?.removeEventListener('pointercancel',fin);removeEventListener('orientationchange',resize);};
}
