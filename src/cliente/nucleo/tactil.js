// Joysticks táctiles y acciones contextuales. Cámara por arrastre en el espacio libre.
import { pulsaVirtual, ejecutaVirtual, raton, activa } from './entrada.js';

const coarse = () => matchMedia('(pointer: coarse)').matches;
export function instalaTactil(raiz) {
  if (!coarse()) return () => {};
  const root=document.createElement('div');
  root.className='controles-tactiles';
  root.setAttribute('aria-label','Controles táctiles');
  Object.assign(root.style,{position:'fixed',inset:'0',zIndex:'90',pointerEvents:'none',touchAction:'none',userSelect:'none',WebkitUserSelect:'none'});
  const style=(el,css)=>Object.assign(el.style,css);
  const base=(side)=>{const b=document.createElement('div');b.className='joystick-base '+side;style(b,{position:'absolute',bottom:'max(22px,env(safe-area-inset-bottom))',width:'142px',height:'142px',borderRadius:'50%',border:'2px solid rgba(236,218,180,.55)',background:'radial-gradient(circle,rgba(210,190,150,.13),rgba(12,13,17,.62))',boxShadow:'0 4px 18px #0008',pointerEvents:'auto',touchAction:'none'});b.style[side]='max(18px,env(safe-area-inset-'+side+'))';return b;};
  const left=base('left'), knob=document.createElement('div');
  style(knob,{position:'absolute',width:'62px',height:'62px',left:'40px',top:'40px',borderRadius:'50%',border:'2px solid rgba(255,244,218,.9)',background:'radial-gradient(circle at 35% 30%,#bca77d,#493b31 72%)',boxShadow:'0 3px 12px #0009',pointerEvents:'none'});
  left.append(knob);
  const right=base('right'), rightKnob=document.createElement('div');
  style(rightKnob,{position:'absolute',width:'62px',height:'62px',left:'40px',top:'40px',borderRadius:'50%',border:'2px solid rgba(255,244,218,.65)',background:'rgba(180,160,130,.35)',pointerEvents:'none'});
  right.append(rightKnob);
  const actions=document.createElement('div');
  style(actions,{position:'absolute',right:'max(16px,env(safe-area-inset-right))',bottom:'max(28px,env(safe-area-inset-bottom))',display:'grid',gridTemplateColumns:'repeat(2,minmax(58px,68px))',gap:'9px',pointerEvents:'auto'});
  const menu=document.createElement('button');menu.type='button';menu.textContent='☰';menu.setAttribute('aria-label','Menú');style(menu,{position:'absolute',top:'max(14px,env(safe-area-inset-top))',right:'max(14px,env(safe-area-inset-right))',width:'48px',height:'48px',borderRadius:'14px',border:'1px solid #d5bd8c',background:'#171412dd',color:'#fff',fontSize:'24px',pointerEvents:'auto',touchAction:'none'});
  let mode='foot';
  const btn=(label,action,{hold=false,hidden=false}={})=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.action=action;b.setAttribute('aria-label',label);style(b,{minWidth:'58px',height:'58px',padding:'5px',borderRadius:'17px',border:'1px solid rgba(239,219,177,.8)',background:'linear-gradient(145deg,#514238ee,#171412ee)',color:'#fff',font:'600 12px system-ui',boxShadow:'0 3px 12px #0008',touchAction:'none',display:hidden?'none':'grid',placeItems:'center'});let down=e=>{e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch{}b.style.filter='brightness(1.5)';if(hold)pulsaVirtual(action,true);else ejecutaVirtual(action)};let up=e=>{e.preventDefault();b.style.filter='none';if(hold)pulsaVirtual(action,false)};b.addEventListener('pointerdown',down);for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,up);return b;};
  const foot=[btn('Saltar','saltar'),btn('Interactuar','interactuar'),btn('Correr','correr',{hold:true}),btn('Habilidad','habilidad')];
  const flight=[btn('Ascender','saltar',{hold:true}),btn('Descender','agachar',{hold:true}),btn('Impulso','correr',{hold:true}),btn('Frenar','interactuar',{hold:true}),btn('Aterrizar','montar')];
  const dragon=[btn('Órdenes','dragon'),btn('Dracarys','habilidad')];
  const all=[...foot,...flight,...dragon]; all.forEach(b=>actions.append(b));
  const refresh=()=>{const flying=mode==='dragon';for(const b of all)b.style.display=(flying?flight.includes(b)||dragon.includes(b):foot.includes(b))?'grid':'none';left.style.display='block';right.style.display='block';};
  menu.addEventListener('pointerdown',e=>{e.preventDefault();ejecutaVirtual('escape')});
  root.append(left,right,actions,menu);raiz.append(root);refresh();
  const max=43;let leftId=null,rightId=null,leftCenter=null,rightLast=null;
  const clearAxes=()=>{for(const a of ['adelante','atras','izquierda','derecha'])pulsaVirtual(a,false);knob.style.transform='translate(0px,0px)';};
  const setAxes=(dx,dy)=>{const x=Math.max(-1,Math.min(1,dx/max)),y=Math.max(-1,Math.min(1,dy/max));pulsaVirtual('izquierda',x<-.22);pulsaVirtual('derecha',x>.22);pulsaVirtual('adelante',y<-.22);pulsaVirtual('atras',y>.22);knob.style.transform='translate('+Math.max(-max,Math.min(max,dx))+'px,'+Math.max(-max,Math.min(max,dy))+'px)';};
  const leftDown=e=>{if(leftId!==null)return;e.preventDefault();leftId=e.pointerId;left.setPointerCapture(e.pointerId);const r=left.getBoundingClientRect();leftCenter={x:r.left+r.width/2,y:r.top+r.height/2};leftMove(e);};
  const leftMove=e=>{if(e.pointerId!==leftId||!leftCenter)return;setAxes(e.clientX-leftCenter.x,e.clientY-leftCenter.y);};
  const leftUp=e=>{if(e.pointerId!==leftId)return;leftId=null;leftCenter=null;clearAxes();};
  left.addEventListener('pointerdown',leftDown);left.addEventListener('pointermove',leftMove);left.addEventListener('pointerup',leftUp);left.addEventListener('pointercancel',leftUp);left.addEventListener('lostpointercapture',leftUp);
  // El joystick derecho es una zona de gesto: arrastrar mueve la cámara. No usa botones.
  const rightDown=e=>{if(rightId!==null)return;e.preventDefault();rightId=e.pointerId;right.setPointerCapture(e.pointerId);rightLast={x:e.clientX,y:e.clientY};};
  const rightMove=e=>{if(e.pointerId!==rightId||!rightLast||!activa.juego)return;raton.x+=e.clientX-rightLast.x;raton.y+=e.clientY-rightLast.y;rightLast={x:e.clientX,y:e.clientY};};
  const rightUp=e=>{if(e.pointerId!==rightId)return;rightId=null;rightLast=null;};
  right.addEventListener('pointerdown',rightDown);right.addEventListener('pointermove',rightMove);right.addEventListener('pointerup',rightUp);right.addEventListener('pointercancel',rightUp);right.addEventListener('lostpointercapture',rightUp);
  // En vuelo la cámara se controla con el área derecha completa, no con el joystick izquierdo.
  const canvas=document.getElementById('lienzo');let camId=null,last=null;
  const camDown=e=>{if(e.target.closest?.('.controles-tactiles')||camId!==null)return;camId=e.pointerId;last={x:e.clientX,y:e.clientY};};
  const camMove=e=>{if(e.pointerId!==camId||!last||!activa.juego)return;raton.x+=e.clientX-last.x;raton.y+=e.clientY-last.y;last={x:e.clientX,y:e.clientY};};
  const camUp=e=>{if(e.pointerId===camId){camId=null;last=null;}};
  canvas?.addEventListener('pointerdown',camDown);canvas?.addEventListener('pointermove',camMove);canvas?.addEventListener('pointerup',camUp);canvas?.addEventListener('pointercancel',camUp);
  const setMode=m=>{mode=m==='dragon'?'dragon':m==='boat'?'boat':'foot';refresh();};
  const cleanup=()=>{clearAxes();for(const a of ['correr','saltar','agachar','interactuar'])pulsaVirtual(a,false);root.remove();canvas?.removeEventListener('pointerdown',camDown);canvas?.removeEventListener('pointermove',camMove);canvas?.removeEventListener('pointerup',camUp);canvas?.removeEventListener('pointercancel',camUp);};
  cleanup.setMode=setMode;cleanup.getMode=()=>mode;return cleanup;
}
