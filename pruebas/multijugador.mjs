import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from '../servidor/index.mjs';

const dir=await mkdtemp(join(tmpdir(),'poniente-mp-'));
const server=createServer({saveDir:dir,staticDir:join(dir,'dist')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port, base='http://127.0.0.1:'+port, ws='ws://127.0.0.1:'+port+'/ws';
const sockets=[];
const connect=()=>new Promise((resolve,reject)=>{
  const s=new WebSocket(ws); sockets.push(s);
  const timer=setTimeout(()=>reject(new Error('timeout WebSocket')),3000);
  s.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.type==='connected'){clearTimeout(timer);resolve(s);}});
  s.addEventListener('error',reject);
});
const message=(s,type,payload={})=>new Promise((resolve,reject)=>{
  const expected = type==='room:create' || type==='room:join' ? 'room:joined' : type==='room:leave' ? 'room:left' : type;
  const timer=setTimeout(()=>reject(new Error('timeout '+expected)),3000);
  const fn=e=>{const m=JSON.parse(e.data);if(m.type==='error'||m.type===expected){clearTimeout(timer);s.removeEventListener('message',fn);resolve(m);}};
  s.addEventListener('message',fn);s.send(JSON.stringify({type,...payload}));
});
const waitFor=(s,predicate,label)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('timeout '+label)),3000);
  const fn=e=>{const m=JSON.parse(e.data);if(!predicate(m))return;clearTimeout(timer);s.removeEventListener('message',fn);resolve(m);};
  s.addEventListener('message',fn);
});
try {
  const health=await fetch(base+'/healthz').then(r=>r.json());
  assert.equal(health.ok,true);
  const owner=await connect();
  const made=await message(owner,'room:create',{name:'Host',house:'stark'});
  assert.equal(made.type,'room:joined');
  assert.equal(made.session.zone,'invernalia');
  assert.equal(made.you.persona,'ned');
  const soloStart=await message(owner,'room:start');
  assert.equal(soloStart.code,'ROOM_NEEDS_PLAYER','una sala vacía no puede iniciar partida');
  const code=made.code;
  const member=await connect();
  const joined=await message(member,'room:join',{code,name:'Invitada',house:'tully'});
  assert.equal(joined.type,'room:joined');
  assert.equal(joined.session.id,made.session.id);
  assert.equal(joined.you.persona,'catelyn');
  const deniedStart=await message(member,'room:start');
  assert.equal(deniedStart.code,'HOST_ONLY','solo el anfitrión puede iniciar la partida');
  const hostStarted=waitFor(owner,m=>m.type==='session:ready','host session start');
  const guestStarted=waitFor(member,m=>m.type==='session:ready','guest session start');
  owner.send(JSON.stringify({type:'room:start'}));
  const [hostSession,guestSession]=await Promise.all([hostStarted,guestStarted]);
  assert.equal(hostSession.session.id,guestSession.session.id);
  assert.equal(hostSession.session.zone,'invernalia');
  assert.equal(guestSession.session.started,true);
  assert.equal(hostSession.session.revision,1);
  const movement=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('timeout player:state')),2000);
    const on=e=>{const m=JSON.parse(e.data);if(m.type==='player:state'){clearTimeout(timer);member.removeEventListener('message',on);resolve(m);}};
    member.addEventListener('message',on);
  });
  owner.send(JSON.stringify({type:'player:state',sessionId:hostSession.session.id,zone:'invernalia',position:{x:12,y:3,z:-8},heading:1.2,mode:'foot'}));
  const replicated=await movement;
  assert.equal(replicated.zone,'invernalia');
  assert.equal(replicated.position.x,12);
  assert.equal(replicated.mode,'foot');
  assert.equal(replicated.sessionId,hostSession.session.id);
  assert.equal(replicated.persona,'ned');
  const hostTravel=waitFor(owner,m=>m.type==='session:ready'&&m.session.revision===2,'host zone transition');
  const guestTravel=waitFor(member,m=>m.type==='session:ready'&&m.session.revision===2,'guest zone transition');
  member.send(JSON.stringify({type:'room:travel',zone:'rocacasterly'}));
  const [hostMoved,guestMoved]=await Promise.all([hostTravel,guestTravel]);
  assert.equal(hostMoved.session.zone,'rocacasterly');
  assert.equal(guestMoved.session.id,hostSession.session.id);
  const badTravel=await message(member,'room:travel',{zone:'zona-inventada'});
  assert.equal(badTravel.code,'ZONE_INVALID');
  const invalid=await message(member,'room:join',{code:'NOEXISTE',name:'Invitada',house:'tully'});
  assert.equal(invalid.code,'ROOM_NOT_FOUND');

  const tokens=await fetch(base+'/api/session',{method:'POST'}).then(r=>r.json());
  const saved=await fetch(base+'/api/save',{method:'PUT',headers:{authorization:'Bearer '+tokens.token,'content-type':'application/json'},body:JSON.stringify({estado:{zona:'invernalia',tiempo:12}})});
  assert.equal(saved.status,200);
  const loaded=await fetch(base+'/api/save',{headers:{authorization:'Bearer '+tokens.token}}).then(r=>r.json());
  assert.equal(loaded.estado.zona,'invernalia');
  assert.equal((await fetch(base+'/api/save')).status,401);

  const targaryens=[];
  for(let i=0;i<3;i++){const s=await connect();targaryens.push(s);const m=await message(s,'room:join',{code,name:'J'+i,house:'targaryen',rider:true});assert.equal(m.type,'room:joined');}
  const fourthRider=await connect();
  const riderDenied=await message(fourthRider,'room:join',{code,name:'J4',house:'targaryen',rider:true});
  assert.equal(riderDenied.code,'RIDER_LIMIT');
  for(let i=3;i<20;i++){const s=await connect();targaryens.push(s);const m=await message(s,'room:join',{code,name:'T'+i,house:'targaryen'});assert.equal(m.type,'room:joined');}
  const twentyFirst=await connect();
  const deniedTargaryen=await message(twentyFirst,'room:join',{code,name:'T20',house:'targaryen'});
  assert.equal(deniedTargaryen.code,'TARGARYEN_LIMIT');
  const secondRoom=await connect();
  const secondCreated=await message(secondRoom,'room:create',{name:'Otra sala',house:'stark'});
  assert.equal(secondCreated.type,'room:joined','el servidor admite una segunda sala independiente');
  const health2=await fetch(base+'/healthz').then(r=>r.json());
  assert.equal(health2.rooms,2);
  assert.equal(health2.maxRooms,50);
  assert.equal(health2.targaryen,20);
  assert.equal(health2.riders,3);
  for(const s of [owner,member,...targaryens]) await message(s,'room:leave');
  const health3=await fetch(base+'/healthz').then(r=>r.json());
  assert.equal(health3.rooms,1,'la segunda sala permanece activa al cerrar la primera');
  const thirdRoom=await connect();
  const reopened=await message(thirdRoom,'room:create',{name:'Nueva sala',house:'stark'});
  assert.equal(reopened.type,'room:joined','se puede crear otra sala tras liberar una plaza de sala');
  const health4=await fetch(base+'/healthz').then(r=>r.json());
  assert.equal(health4.rooms,2);
  console.log('Multijugador: sesión compartida, inicio del anfitrión, zona común, viaje sincronizado, replicación de movimiento, varias salas y límites: correcto.');
} finally {
  for(const s of sockets) try{s.close();}catch{}
  await new Promise(r=>server.close(r));
  await rm(dir,{recursive:true,force:true});
}
