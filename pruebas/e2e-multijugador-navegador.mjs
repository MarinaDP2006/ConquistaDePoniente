import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from './playwright.mjs';
import { createServer } from '../servidor/index.mjs';

const artifacts=resolve('artifacts/multijugador');
await mkdir(artifacts,{recursive:true});
const saveDir=await mkdtemp(join(tmpdir(),'poniente-browser-mp-'));
const server=createServer({saveDir,staticDir:resolve('dist')});
const sockets=new Set();
server.on('connection',socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
const base='http://127.0.0.1:'+server.address().port;
const launch={headless:true,args:['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-backgrounding-occluded-windows','--disable-background-timer-throttling','--disable-renderer-backgrounding']};
const browserA=await chromium.launch(launch),browserB=await chromium.launch(launch);
const errors=[];
const contextA=await browserA.newContext({viewport:{width:960,height:600},deviceScaleFactor:1});
const contextB=await browserB.newContext({viewport:{width:960,height:600},deviceScaleFactor:1});
const host=await contextA.newPage(), guest=await contextB.newPage();
for(const page of [host,guest]) page.on('pageerror',error=>errors.push(error.stack||String(error)));
const openLobby=async(page,name,house)=>{
  await page.addInitScript(()=>localStorage.setItem('poniente.ajustes',JSON.stringify({calidad:'personal',escala:25,sombras:'no',aa:'no',pos:false,vegetacion:'baja',distancia:70,pausaOculta:false})));
  await page.goto(base+'/?prueba=1',{waitUntil:'domcontentloaded'});
  await page.locator('.menu-portada').waitFor({timeout:30000});
  await page.locator('.menu-lista button').filter({hasText:'Multijugador'}).click();
  await page.locator('[data-testid="multiplayer-name"]').fill(name);
  await page.locator('[data-testid="multiplayer-house"]').selectOption(house);
};
const waitForGame=page=>page.waitForFunction(()=>window.poniente?.modo==='juego'&&!!window.poniente?.campo,null,{timeout:120000});
try{
  await Promise.all([openLobby(host,'Anfitriona','stark'),openLobby(guest,'Invitada','tully')]);
  console.log('[E2E] Dos clientes han abierto el lobby.');
  await host.locator('[data-testid="multiplayer-start"]').waitFor();
  assert.equal(await host.locator('[data-testid="multiplayer-start"]').isDisabled(),true,'no se debe poder iniciar una sala con un solo jugador');
  await host.locator('[data-testid="multiplayer-create"]').click();
  await host.locator('[data-testid="multiplayer-room-info"]').waitFor();
  await host.waitForFunction(()=>/Sala [A-F0-9]{6}/.test(document.querySelector('[data-testid="multiplayer-room-info"]')?.textContent||''),null,{timeout:15000});
  const info=await host.locator('[data-testid="multiplayer-room-info"]').textContent();
  const code=info.match(/([A-F0-9]{6})/)[1];
  await guest.locator('[data-testid="multiplayer-code"]').fill(code);
  await guest.locator('[data-testid="multiplayer-join"]').click();
  await guest.waitForFunction(c=>(document.querySelector('[data-testid="multiplayer-room-info"]')?.textContent||'').includes(c),code);
  await Promise.all([
    host.waitForFunction(()=>{const b=document.querySelector('[data-testid="multiplayer-start"]');return !!b&&!b.disabled;}),
    guest.waitForFunction(()=>{const b=document.querySelector('[data-testid="multiplayer-start"]');return !!b&&b.disabled;})
  ]);
  assert.equal(await host.locator('[data-testid="multiplayer-start"]').textContent(),'Jugar','el anfitrión debe tener una acción Jugar visible');
  await host.locator('[data-testid="multiplayer-start"]').click();
  await Promise.all([waitForGame(host),waitForGame(guest)]);
  console.log('[E2E] Ambos clientes han cargado la partida.');
  const inspect=page=>page.evaluate(()=>({
    zone:window.poniente.estado.zona,
    campoZone:window.poniente.campo.e.zona,
    multiplayerSessionId:window.poniente.multiplayer.session?.id,
    remoteStateChecks:[...window.poniente.campo.remoteStates.values()].map(p=>({id:p.id,sessionId:p.sessionId,zone:p.zone,hasPosition:!!p.position,sessionMatches:p.sessionId===window.poniente.multiplayer.session?.id,zoneMatches:p.zone===window.poniente.campo.e.zona})),
    room:window.poniente.multiplayer.room,
    id:window.poniente.multiplayer.id,
    profile:window.poniente.multiplayer.profile,
    sharedSession:window.poniente.multiplayer.session,
    socketState:window.poniente.multiplayer.socket?.readyState,
    sentCount:window.poniente.multiplayer.sentCount,
    receivedCount:window.poniente.multiplayer.receivedCount,
    messageCount:window.poniente.multiplayer.messageCount,
    incomingPlayerStateCount:window.poniente.multiplayer.incomingPlayerStateCount,
    lastIncomingPlayerState:window.poniente.multiplayer.lastIncomingPlayerState,
    lastStateSent:window.poniente.multiplayer.lastStateSent,
    localPosition:window.poniente.campo.j.p.toArray(),
    activeScene:window.poniente.motor.vista===window.poniente.campo,
    motorFrozen:window.poniente.motor.congela,
    inside:!!window.poniente.campo.dentro,
    remoteUpdateCount:window.poniente.campo.remoteUpdateCount,
    hasTick:typeof window.poniente.campo.alTic==='function',
    hidden:document.hidden,
    visibility:document.visibilityState,
    remoteStates:[...window.poniente.campo.remoteStates.values()],
    remoteCount:window.poniente.campo.remotos?.l?.size ?? 0,
    remoteFigurePositions:[...(window.poniente.campo.remotos?.l?.entries() ?? [])].map(([id,f])=>({id,visible:!!f.yo?.raiz?.visible,x:f.p.x,y:f.p.y,z:f.p.z})),
    visible:[...(window.poniente.campo.remotos?.l?.values() ?? [])].filter(f=>!!f.yo?.raiz?.visible).length
  }));
  const waitForRemoteState=async(page,label)=>{
    const deadline=Date.now()+120000;
    let last=null;
    while(Date.now()<deadline){
      try{
        last=await inspect(page);
        const matchingState=last.remoteStates.some(p=>
          p?.position &&
          p.sessionId===last.sharedSession?.id &&
          p.zone===last.zone
        );
        if(last.activeScene && last.socketState===1 && matchingState && last.visible>0){
          console.log(`[E2E] ${label}: estado remoto confirmado en ${last.zone}; avatar visible=${last.visible}.`);
          return last;
        }
      }catch(error){
        last={inspectionError:String(error)};
      }
      await page.waitForTimeout(250);
    }
    console.error(label+' remote state diagnostic: '+JSON.stringify(last)+' pageErrors='+JSON.stringify(errors));
    throw new Error(label+': no se confirmó un avatar remoto visible con estado de la misma sesión y zona en 120 segundos');
  };
  const remoteChecks=await Promise.allSettled([waitForRemoteState(host,'host'),waitForRemoteState(guest,'guest')]);
  if(remoteChecks.some(r=>r.status==='rejected')){
    console.error('host final diagnostic: '+JSON.stringify(await inspect(host)));
    console.error('guest final diagnostic: '+JSON.stringify(await inspect(guest)));
    throw remoteChecks.find(r=>r.status==='rejected').reason;
  }
  console.log('[E2E] Los dos clientes reciben el estado remoto del otro.');
  assert.deepEqual(errors,[],'no debe haber errores JavaScript en ninguno de los dos navegadores');
  for(const [page,label] of [[host,'host'],[guest,'guest']]){
    const state=await inspect(page);
    assert.equal(state.activeScene,true,label+' debe tener la escena de juego activa');
    assert.equal(state.motorFrozen,false,label+' no debe tener el motor congelado');
  }
  await host.waitForFunction(()=>{const figures=window.poniente?.campo?.remotos?.l;return !!figures&&figures.size>=1&&[...figures.values()].some(f=>!!f.yo?.raiz?.visible);},null,{timeout:30000});
  await guest.waitForFunction(()=>{const figures=window.poniente?.campo?.remotos?.l;return !!figures&&figures.size>=1&&[...figures.values()].some(f=>!!f.yo?.raiz?.visible);},null,{timeout:30000});
  let a=await inspect(host),b=await inspect(guest);
  assert.equal(a.zone,b.zone,'ambos clientes deben cargar la misma zona');
  assert.equal(a.zone,'invernalia');
  assert.ok(a.visible>=1&&b.visible>=1,'ambos canvas deben dibujar al otro jugador');
  assert.ok(a.remoteStates.some(p=>p.sessionId===a.sharedSession.id&&p.zone===a.zone),'el anfitrión debe recibir un estado remoto de su sesión y zona');
  assert.ok(b.remoteStates.some(p=>p.sessionId===b.sharedSession.id&&p.zone===b.zone),'la invitada debe recibir un estado remoto de su sesión y zona');

  const hostPosition=await host.evaluate(()=>{
    const p=window.poniente,j=window.poniente.campo.j;
    j.coloca(j.p.x+8,j.p.z+4,j.rumbo);
    const position={x:j.p.x,y:j.p.y,z:j.p.z};
    p.multiplayer.sendState({zone:p.estado.zona,position,heading:j.rumbo,mode:'foot'});
    return {x:position.x,z:position.z};
  });
  await guest.waitForFunction(pos=>{
    const state=[...window.poniente.campo.remoteStates.values()].find(p=>p.id!==window.poniente.multiplayer.id&&p.position);
    const remote=[...window.poniente.campo.remotos.l.values()].find(f=>f.yo?.raiz?.visible);
    return state&&Math.hypot(state.position.x-pos.x,state.position.z-pos.z)<0.5&&remote&&Math.hypot(remote.p.x-pos.x,remote.p.z-pos.z)<3;
  },hostPosition,{timeout:30000}).catch(async error=>{
    console.error('host -> guest movement diagnostic: '+JSON.stringify(await inspect(guest)));
    throw error;
  });
  console.log('[E2E] Movimiento anfitrión -> invitada replicado.');

  const guestPosition=await guest.evaluate(()=>{
    const p=window.poniente,j=window.poniente.campo.j;
    j.coloca(j.p.x-6,j.p.z+5,j.rumbo);
    const position={x:j.p.x,y:j.p.y,z:j.p.z};
    p.multiplayer.sendState({zone:p.estado.zona,position,heading:j.rumbo,mode:'foot'});
    return {x:position.x,z:position.z};
  });
  await host.waitForFunction(pos=>{
    const state=[...window.poniente.campo.remoteStates.values()].find(p=>p.id!==window.poniente.multiplayer.id&&p.position);
    return state&&Math.hypot(state.position.x-pos.x,state.position.z-pos.z)<0.5;
  },guestPosition,{timeout:30000}).catch(async error=>{
    console.error('guest -> host network-state diagnostic: '+JSON.stringify(await inspect(host)));
    throw error;
  });
  await host.waitForFunction(pos=>{
    const remote=[...window.poniente.campo.remotos.l.values()].find(f=>f.yo?.raiz?.visible);
    return remote&&Math.hypot(remote.p.x-pos.x,remote.p.z-pos.z)<3;
  },guestPosition,{timeout:10000}).catch(async error=>{
    console.error('guest -> host rendered-avatar diagnostic: '+JSON.stringify(await inspect(host)));
    throw error;
  });

  console.log('[E2E] Movimiento invitada -> anfitrión replicado.');
  await Promise.all([host.bringToFront(),guest.bringToFront()]);
  await host.evaluate(()=>window.poniente.viaja('rocacasterly'));
  await Promise.all([
    host.waitForFunction(()=>window.poniente?.modo==='juego'&&window.poniente.estado.zona==='rocacasterly',null,{timeout:120000}),
    guest.waitForFunction(()=>window.poniente?.modo==='juego'&&window.poniente.estado.zona==='rocacasterly',null,{timeout:120000})
  ]);
  const postTravelChecks=await Promise.allSettled([
    waitForRemoteState(host,'host tras viaje'),
    waitForRemoteState(guest,'guest tras viaje')
  ]);
  if(postTravelChecks.some(result=>result.status==='rejected')){
    console.error('[E2E] Diagnóstico tras viaje compartido: '+JSON.stringify({
      host:await inspect(host).catch(error=>({inspectionError:String(error)})),
      guest:await inspect(guest).catch(error=>({inspectionError:String(error)})),
      pageErrors:errors
    }));
    throw postTravelChecks.find(result=>result.status==='rejected').reason;
  }
  console.log('[E2E] Ambos clientes han llegado a Roca Casterly.');
  a=await inspect(host);b=await inspect(guest);
  assert.equal(a.zone,'rocacasterly');
  assert.equal(a.zone,b.zone);

  const waitForFlight=page=>page.waitForFunction(()=>!!window.poniente?.vuelo&&window.poniente.motor.vista===window.poniente.vuelo,null,{timeout:120000});
  await Promise.all([host.evaluate(()=>window.poniente.alMundo('drogon')),guest.evaluate(()=>window.poniente.alMundo('syrax'))]);
  await Promise.all([waitForFlight(host),waitForFlight(guest)]);
  console.log('[E2E] Ambos jugadores han entrado en vuelo global.');
  const inspectFlight=page=>page.evaluate(()=>({zone:window.poniente.estado.zona,sessionId:window.poniente.multiplayer.session?.id,states:[...window.poniente.vuelo.remoteStates.values()],figures:[...(window.poniente.vuelo.remotos?.l?.entries() ?? [])].map(([id,f])=>({id,visible:!!f.d?.raiz?.visible,x:f.p.x,z:f.p.z})),active:window.poniente.motor.vista===window.poniente.vuelo}));
  const waitForFlightPeer=async(page,label)=>{const deadline=Date.now()+120000;let last=null;while(Date.now()<deadline){last=await inspectFlight(page);const matching=last.states.some(s=>s.sessionId===last.sessionId&&s.zone===last.zone&&s.mode==='flight');if(last.active&&matching&&last.figures.some(f=>f.visible)){console.log('[E2E] '+label+': dragón remoto visible en vuelo compartido.');return last;}await page.waitForTimeout(250);}throw new Error(label+': no aparece el dragón remoto en la misma sesión de vuelo: '+JSON.stringify(last));};
  await Promise.all([waitForFlightPeer(host,'anfitriona'),waitForFlightPeer(guest,'invitada')]);
  const hostFlightPosition=await host.evaluate(()=>{const m=window.poniente.vuelo.mundo;m.state.position.x+=120;m.syncDragon();return{x:m.state.position.x,z:m.state.position.z};});
  await guest.waitForFunction(pos=>{const f=[...(window.poniente.vuelo.remotos?.l?.values() ?? [])].find(x=>x.d?.raiz?.visible);return f&&Math.hypot(f.p.x-pos.x,f.p.z-pos.z)<12;},hostFlightPosition,{timeout:30000});
  const guestFlightPosition=await guest.evaluate(()=>{const m=window.poniente.vuelo.mundo;m.state.position.x-=90;m.syncDragon();return{x:m.state.position.x,z:m.state.position.z};});
  await host.waitForFunction(pos=>{const f=[...(window.poniente.vuelo.remotos?.l?.values() ?? [])].find(x=>x.d?.raiz?.visible);return f&&Math.hypot(f.p.x-pos.x,f.p.z-pos.z)<12;},guestFlightPosition,{timeout:30000});
  console.log('[E2E] Movimiento de dragones replicado en ambas direcciones.');
  await host.keyboard.press('KeyM');await host.locator('.pantalla-mapa').waitFor({timeout:15000});
  assert.equal(await host.locator('.pantalla-mapa').getByRole('button',{name:'Dónde estoy'}).count(),1,'el mapa debe abrirse durante el vuelo y centrar la posición actual');
  assert.equal(await host.evaluate(()=>!!window.poniente.vuelo&&window.poniente.motor.congela),true,'el vuelo se pausa mientras se consulta el mapa');
  await host.locator('.pantalla-mapa').getByRole('button',{name:'Dónde estoy'}).click();await host.locator('.pantalla-mapa').getByRole('button',{name:'Cerrar'}).click();
  await host.waitForFunction(()=>!document.querySelector('.pantalla-mapa')&&!window.poniente.motor.congela,null,{timeout:15000});
  console.log('[E2E] Mapa abierto y cerrado durante el vuelo sin perder la partida.');

  await host.screenshot({path:join(artifacts,'anfitrion.png'),fullPage:false,animations:'disabled',timeout:90000});
  await guest.screenshot({path:join(artifacts,'invitada.png'),fullPage:false,animations:'disabled',timeout:90000});
  console.log(JSON.stringify({ok:true,room:code,initialZone:'invernalia',remotePlayersVisible:true,movementBothDirections:true,sharedTravel:'rocacasterly',pageErrors:errors,screenshots:artifacts},null,2));
}catch(error){
  await Promise.allSettled([
    host.screenshot({path:join(artifacts,'fallo-anfitrion.png'),fullPage:false,animations:'disabled',timeout:15000}),
    guest.screenshot({path:join(artifacts,'fallo-invitada.png'),fullPage:false,animations:'disabled',timeout:15000})
  ]);
  throw error;
}finally{
  await Promise.all([browserA.close(),browserB.close()]);
  for(const socket of sockets)socket.destroy();
  await new Promise(resolve=>server.close(resolve));
  await rm(saveDir,{recursive:true,force:true});
}
