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
  const timer=setTimeout(()=>reject(new Error('timeout '+type)),2000);
  const fn=e=>{const m=JSON.parse(e.data);if(m.type==='error'||m.type===type||m.type==='room:joined'){clearTimeout(timer);s.removeEventListener('message',fn);resolve(m);}};
  s.addEventListener('message',fn);s.send(JSON.stringify({type,...payload}));
});
try {
  const health=await fetch(base+'/healthz').then(r=>r.json());
  assert.equal(health.ok,true);
  const owner=await connect();
  const made=await message(owner,'room:create',{name:'Host',house:'stark'});
  assert.equal(made.type,'room:joined');
  const code=made.code;
  const member=await connect();
  const joined=await message(member,'room:join',{code,name:'Invitada',house:'tully'});
  assert.equal(joined.type,'room:joined');
  const invalid=await message(member,'room:join',{code:'NOEXISTE',name:'Invitada',house:'tully'});
  assert.equal(invalid.code,'ROOM_NOT_FOUND');

  const tokens=await fetch(base+'/api/session',{method:'POST'}).then(r=>r.json());
  const saved=await fetch(base+'/api/save',{method:'PUT',headers:{authorization:'Bearer '+tokens.token,'content-type':'application/json'},body:JSON.stringify({estado:{zona:'invernalia',tiempo:12}})});
  assert.equal(saved.status,200);
  const loaded=await fetch(base+'/api/save',{headers:{authorization:'Bearer '+tokens.token}}).then(r=>r.json());
  assert.equal(loaded.estado.zona,'invernalia');
  assert.equal((await fetch(base+'/api/save')).status,401);

  const targaryens=[];
  for(let i=0;i<3;i++){const s=await connect();targaryens.push(s);const m=await message(s,'room:create',{name:'J'+i,house:'targaryen',rider:true});assert.equal(m.type,'room:joined');}
  const fourthRider=await connect();
  const riderDenied=await message(fourthRider,'room:create',{name:'J4',house:'targaryen',rider:true});
  assert.equal(riderDenied.code,'RIDER_LIMIT');
  for(let i=3;i<20;i++){const s=await connect();targaryens.push(s);const m=await message(s,'room:create',{name:'T'+i,house:'targaryen'});assert.equal(m.type,'room:joined');}
  const twentyFirst=await connect();
  const denied=await message(twentyFirst,'room:create',{name:'T20',house:'targaryen'});
  assert.equal(denied.code,'TARGARYEN_LIMIT');
  const health2=await fetch(base+'/healthz').then(r=>r.json());
  assert.equal(health2.targaryen,20);
  assert.equal(health2.riders,3);
  console.log('Multijugador: salas, conexión WebSocket, límite 20 Targaryen, 3 jinetes y guardado remoto: correcto.');
} finally {
  for(const s of sockets) try{s.close();}catch{}
  await new Promise(r=>server.close(r));
  await rm(dir,{recursive:true,force:true});
}
