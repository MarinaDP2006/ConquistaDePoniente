import http from 'node:http';
import crypto from 'node:crypto';
import { readFile, mkdir, rename, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../dist/', import.meta.url)));
const PORT = Number(process.env.PORT || 10000);
const MAX_TARGARYEN = 20;
const MAX_RIDERS = 3;
const MAX_ROOMS = 50;
const MAX_PLAYERS_PER_ROOM = 32;
const HOUSE_BASES = { targaryen:'rocadragon', stark:'invernalia', lannister:'rocacasterly', baratheon:'bastion', tyrell:'altojardin', martell:'lanzadelsol', greyjoy:'pyke', arryn:'nido', tully:'aguasdulces' };
const HOUSE_PEOPLE = { targaryen:['daenerys','rhaenyra','daemon'], stark:['ned','jon','arya'], lannister:['tyrion','jaime','cersei'], baratheon:['robert','stannis','renly'], tyrell:['margaery','olenna','loras'], martell:['oberyn','doran','arianne'], greyjoy:['euron','yara','theon'], arryn:['jonarryn','lysa','robin'], tully:['catelyn','edmure','brynden'] };
const VALID_ZONES = new Set(['invernalia','castillonegro','puertoblanco','pyke','dieztorres','granwyk','nido','puertasangre','puertogaviota','aguasdulces','harrenhal','vadorubi','rocacasterly','lannisport','colmillodorado','rocadragon','bastion','caboira','tarth','altojardin','antigua','colinacuerno','puertomander','lanzadelsol','campoestrella','pasoprincipe']);
const HOUSE_BASES = { targaryen:'rocadragon', stark:'invernalia', lannister:'rocacasterly', baratheon:'bastion', tyrell:'altojardin', martell:'lanzadelsol', greyjoy:'pyke', arryn:'nido', tully:'aguasdulces' };
const HOUSE_PEOPLE = { targaryen:['daenerys','rhaenyra','daemon'], stark:['ned','jon','arya'], lannister:['tyrion','jaime','cersei'], baratheon:['robert','stannis','renly'], tyrell:['margaery','olenna','loras'], martell:['oberyn','doran','arianne'], greyjoy:['euron','yara','theon'], arryn:['jonarryn','lysa','robin'], tully:['catelyn','edmure','brynden'] };
const VALID_ZONES = new Set(['invernalia','castillonegro','puertoblanco','pyke','dieztorres','granwyk','nido','puertasangre','puertogaviota','aguasdulces','harrenhal','vadorubi','rocacasterly','lannisport','colmillodorado','rocadragon','bastion','caboira','tarth','altojardin','antigua','colinacuerno','puertomander','lanzadelsol','campoestrella','pasoprincipe']);
const MAX_FRAME = 64 * 1024;
const MAX_SAVE = 512 * 1024;
const MIME = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2' };

const json = (res, status, value) => {
  const body = JSON.stringify(value);
  res.writeHead(status, { 'content-type':'application/json; charset=utf-8', 'cache-control':'no-store', 'content-length':Buffer.byteLength(body) });
  res.end(body);
};
const readJson = async req => {
  const chunks=[]; let size=0;
  for await (const chunk of req) { size += chunk.length; if (size > MAX_SAVE) throw Object.assign(new Error('El cuerpo supera el límite permitido.'), { status:413 }); chunks.push(chunk); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('JSON no válido.'), { status:400 }); }
};
const bearer = req => /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '')?.[1] || null;
const safeId = () => crypto.randomBytes(16).toString('hex');
const hashSaveToken = token => crypto.createHash('sha256').update(token).digest('hex');

async function supabaseRest(path, { method='GET', body, prefer }={}) {
  const base = process.env.SUPABASE_URL?.replace(/\\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!base || !key) throw new Error('El almacenamiento persistente no está configurado.');
  const response = await fetch(base + '/rest/v1/' + path, { method, headers: { apikey:key, 'content-type':'application/json', ...(prefer ? { Prefer:prefer } : {}) }, ...(body === undefined ? {} : { body:JSON.stringify(body) }) });
  if (!response.ok) throw new Error('Supabase respondió con HTTP ' + response.status + '.');
  if (response.status === 204) return null;
  const text = await response.text(); return text ? JSON.parse(text) : null;
}
const code = () => crypto.randomBytes(3).toString('hex').toUpperCase();
const validName = s => typeof s === 'string' && s.trim().length > 0 && s.trim().length <= 24;
const finitePosition = p => p && typeof p === 'object' && ['x','y','z'].every(k => Number.isFinite(p[k]) && Math.abs(p[k]) <= 100000);

function frame(data, opcode=1) {
  const body = Buffer.from(data);
  let head;
  if (body.length < 126) { head=Buffer.from([0x80|opcode,body.length]); }
  else if (body.length < 65536) { head=Buffer.alloc(4); head[0]=0x80|opcode; head[1]=126; head.writeUInt16BE(body.length,2); }
  else { head=Buffer.alloc(10); head[0]=0x80|opcode; head[1]=127; head.writeBigUInt64BE(BigInt(body.length),2); }
  return Buffer.concat([head,body]);
}

export function createServer({ saveDir=process.env.SAVE_DIR || resolve('data/saves'), staticDir=ROOT }={}) {
  const players = new Map();
  const rooms = new Map();
  const saveRoot = resolve(saveDir);
  const broadcast = (room, message, except=null) => {
    const data=JSON.stringify(message);
    for (const id of room.players) { const p=players.get(id); if (p && p.socket !== except) send(p.socket,data); }
  };
  const send = (socket, value) => { if (!socket.destroyed) socket.write(frame(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value))); };
  const snapshot = room => ({ type:'room:state', room:{ code:room.code, host:room.host, session:room.session, players:[...room.players].map(id=>{ const p=players.get(id); return p && { id:p.id, name:p.name, house:p.house, persona:p.persona, rider:p.rider, host:p.id===room.host, state:p.lastState||null }; }).filter(Boolean) } });
  const leave = player => {
    if (!player?.room) return;
    const room=rooms.get(player.room);
    if (room) {
      room.players.delete(player.id);
      if (room.host===player.id) { room.host=room.players.values().next().value || null; if(room.session) room.session.host=room.host; }
      if (!room.players.size) rooms.delete(room.code);
      else { broadcast(room,{type:'player:left',player:player.id}); broadcast(room,snapshot(room)); }
    }
    player.room=null; player.lastState=null;
    if (player.house==='targaryen') player.house=null;
    player.rider=false;
  };
  const count = key => [...players.values()].filter(p=>p.house==='targaryen' && (key!=='rider' || p.rider)).length;
  const join = (player, room, payload) => {
    const house=String(payload.house||'').toLowerCase();
    const persona=String(payload.persona||HOUSE_PEOPLE[house]?.[0]||'').toLowerCase();
    const rider=payload.rider===true;
    if (!HOUSE_PEOPLE[house]) return send(player.socket,{type:'error',code:'HOUSE_INVALID',message:'Elige una de las nueve casas de Poniente.'});
    if (!HOUSE_PEOPLE[house].includes(persona)) return send(player.socket,{type:'error',code:'PERSONA_INVALID',message:'Ese personaje no pertenece a la casa elegida.'});
    if (!validName(payload.name)) return send(player.socket,{type:'error',code:'NAME_INVALID',message:'El nombre debe tener entre 1 y 24 caracteres.'});
    if (!room.players.has(player.id) && room.players.size >= MAX_PLAYERS_PER_ROOM) return send(player.socket,{type:'error',code:'ROOM_FULL',message:'Esta sala ha alcanzado su límite de 32 jugadores.'});
    if (rider && house!=='targaryen') return send(player.socket,{type:'error',code:'RIDER_TARGARYEN_ONLY',message:'Solo un personaje Targaryen puede ocupar una plaza de jinete.'});
    if (house==='targaryen' && count('all')>=MAX_TARGARYEN && player.house!=='targaryen') return send(player.socket,{type:'error',code:'TARGARYEN_LIMIT',message:'Ya hay 20 Targaryen conectados.'});
    if (rider && count('rider')>=MAX_RIDERS && !player.rider) return send(player.socket,{type:'error',code:'RIDER_LIMIT',message:'Ya hay 3 plazas de jinete ocupadas.'});
    leave(player);
    player.name=payload.name.trim(); player.house=house; player.persona=persona; player.rider=rider; player.room=room.code;
    room.players.add(player.id);
    send(player.socket,{type:'room:joined',code:room.code,you:{id:player.id,house:player.house,persona:player.persona,rider:player.rider,host:player.id===room.host},session:room.session});
    broadcast(room,snapshot(room));
    if (room.session?.started) broadcast(room,{type:'session:ready',session:room.session});
  };
  const onMessage = (player, raw) => {
    let m; try { m=JSON.parse(raw); } catch { return send(player.socket,{type:'error',code:'JSON_INVALID',message:'Mensaje no válido.'}); }
    if (!m || typeof m.type!=='string') return;
    if (m.type==='room:create') {
      if (rooms.size >= MAX_ROOMS) return send(player.socket,{type:'error',code:'ROOM_LIMIT',message:'El servidor ha alcanzado el límite de salas activas. Únete a una existente o inténtalo más tarde.'});
      let key=code(); while(rooms.has(key)) key=code();
      const house=String(m.house||'stark').toLowerCase();
      const room={code:key,host:player.id,players:new Set(),session:{version:1,id:key,seed:key,zone:HOUSE_BASES[house]||'invernalia',started:false,revision:0,host:player.id}};
      rooms.set(key,room); join(player,room,m); if (!room.players.size) rooms.delete(key); return;
    }
    if (m.type==='room:join') {
      const room=rooms.get(String(m.code||'').toUpperCase());
      if (!room) return send(player.socket,{type:'error',code:'ROOM_NOT_FOUND',message:'La sala no existe o ya se ha cerrado.'});
      join(player,room,m); return;
    }
    if (m.type==='room:start') {
      const room=rooms.get(player.room);
      if (!room) return send(player.socket,{type:'error',code:'ROOM_REQUIRED',message:'Primero debes entrar en una sala.'});
      if (room.host!==player.id) return send(player.socket,{type:'error',code:'HOST_ONLY',message:'Solo el anfitrión puede iniciar la partida.'});
      if (room.players.size<2) return send(player.socket,{type:'error',code:'ROOM_NEEDS_PLAYER',message:'Invita al menos a otra persona antes de iniciar.'});
      if (room.session.started) return send(player.socket,{type:'session:ready',session:room.session});
      room.session.started=true;
      room.session.revision=(room.session.revision||0)+1;
      broadcast(room,{type:'session:ready',session:room.session});
      return;
    }
    if (m.type==='room:travel') {
      const room=rooms.get(player.room);
      if (!room?.session?.started) return send(player.socket,{type:'error',code:'SESSION_NOT_STARTED',message:'La partida aún no ha comenzado.'});
      const zone=String(m.zone||'');
      if (!VALID_ZONES.has(zone)) return send(player.socket,{type:'error',code:'ZONE_INVALID',message:'Ese destino no es una zona explorable.'});
      room.session.zone=zone;
      room.session.revision=(room.session.revision||0)+1;
      broadcast(room,{type:'session:ready',session:room.session});
      return;
    }
    if (m.type==='room:leave') { const room=rooms.get(player.room); leave(player); send(player.socket,{type:'room:left'}); if(room) broadcast(room,snapshot(room)); return; }
    if (m.type==='player:state') {
      const room=rooms.get(player.room);
      if (!room?.session?.started || m.sessionId!==room.session.id || m.zone!==room.session.zone || !finitePosition(m.position)) return;
      const mode=m.mode==='flight'?'flight':'foot';
      const dragon=typeof m.dragon==='string'?m.dragon.slice(0,48):null;
      player.lastState={sessionId:room.session.id,zone:m.zone,position:{x:m.position.x,y:m.position.y,z:m.position.z},heading:Number.isFinite(m.heading)?m.heading:0,mode,dragon,updatedAt:Date.now()};
      broadcast(room,{type:'player:state',player:player.id,name:player.name,house:player.house,persona:player.persona,rider:player.rider,...player.lastState},player.socket);
      return;
    }
    if (m.type==='ping') send(player.socket,{type:'pong',at:Date.now()});
  };
  const server=http.createServer(async (req,res)=>{
    const u=new URL(req.url,'http://localhost');
    if (req.method==='GET' && u.pathname==='/healthz') return json(res,200,{ok:true,region:process.env.SERVER_REGION||'unknown',maxRooms:MAX_ROOMS,maxPlayersPerRoom:MAX_PLAYERS_PER_ROOM,rooms:rooms.size,players:players.size,targaryen:count('all'),riders:count('rider')});
    if (req.method==='GET' && u.pathname==='/api/rooms') return json(res,200,{maxRooms:MAX_ROOMS,maxPlayersPerRoom:MAX_PLAYERS_PER_ROOM,rooms:[...rooms.values()].map(r=>({code:r.code,players:r.players.size}))});
    if (req.method==='POST' && u.pathname==='/api/session') return json(res,201,{token:safeId()+safeId()});
    if (u.pathname==='/api/save' && (req.method==='PUT' || req.method==='GET')) {
      const token=bearer(req); if(!token) return json(res,401,{error:'Sesión no válida.'});
      const tokenHash=hashSaveToken(token);
      if (process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
        try {
          if (req.method==='GET') {
            const rows=await supabaseRest('player_saves?select=version,payload,updated_at&token_hash=eq.'+tokenHash+'&limit=1');
            if (!rows?.length) return json(res,404,{error:'No hay partida remota.'});
            return json(res,200,{version:rows[0].version,updatedAt:new Date(rows[0].updated_at).getTime(),estado:rows[0].payload});
          }
          const payload=await readJson(req);
          if(!payload || typeof payload!=='object' || Array.isArray(payload) || !payload.estado || typeof payload.estado!=='object' || Array.isArray(payload.estado)) return json(res,400,{error:'Formato de partida no válido.'});
          const now=new Date().toISOString();
          await supabaseRest('player_profiles?on_conflict=token_hash',{
            method:'POST',
            body:{token_hash:tokenHash,updated_at:now},
            prefer:'resolution=merge-duplicates,return=minimal'
          });
          const saved=await supabaseRest('player_saves?on_conflict=token_hash',{
            method:'POST',
            body:{token_hash:tokenHash,version:1,payload:payload.estado,updated_at:now},
            prefer:'resolution=merge-duplicates,return=minimal'
          });
          return json(res,200,{ok:true,updatedAt:Date.now()});
        } catch(e) {
          if (e.status) return json(res,e.status,{error:e.message||'Solicitud de guardado no válida.'});
          console.error('Error de almacenamiento persistente:',e.message);
          return json(res,503,{error:'El almacenamiento remoto no está disponible temporalmente.'});
        }
      }
      const file=resolve(saveRoot,tokenHash+'.json');
      if(req.method==='GET') { try { return json(res,200,JSON.parse(await readFile(file,'utf8'))); } catch(e) { if(e.code==='ENOENT') return json(res,404,{error:'No hay partida remota.'}); return json(res,500,{error:'No se pudo leer la partida.'}); } }
      try {
        const payload=await readJson(req);
        if(!payload || typeof payload!=='object' || Array.isArray(payload) || !payload.estado || typeof payload.estado!=='object' || Array.isArray(payload.estado)) return json(res,400,{error:'Formato de partida no válido.'});
        await mkdir(saveRoot,{recursive:true});
        const tmp=file+'.'+safeId()+'.tmp';
        await writeFile(tmp,JSON.stringify({version:1,updatedAt:Date.now(),estado:payload.estado}),{mode:0o600});
        await rename(tmp,file);
        return json(res,200,{ok:true,updatedAt:Date.now()});
      } catch(e) { return json(res,e.status||500,{error:e.message||'No se pudo guardar.'}); }
    }
    if (req.method!=='GET' && req.method!=='HEAD') return json(res,404,{error:'Ruta no encontrada.'});
    let path=decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname);
    const file=resolve(staticDir,'.'+path);
    if(file!==staticDir && !file.startsWith(staticDir+sep)) return json(res,403,{error:'Ruta no permitida.'});
    try {
      const data=await readFile(file);
      res.writeHead(200,{'content-type':MIME[extname(file)]||'application/octet-stream','cache-control':extname(file)==='.html'?'no-cache':'public, max-age=86400','content-length':data.length});
      return res.end(req.method==='HEAD'?undefined:data);
    } catch { try { const data=await readFile(resolve(staticDir,'index.html')); res.writeHead(200,{'content-type':MIME['.html'],'cache-control':'no-cache'}); return res.end(req.method==='HEAD'?undefined:data); } catch { return json(res,503,{error:'La compilación del juego no está disponible.'}); } }
  });
  server.on('upgrade',(req,socket,head)=>{
    const key=req.headers['sec-websocket-key'];
    if(new URL(req.url,'http://localhost').pathname!=='/ws' || req.headers.upgrade?.toLowerCase()!=='websocket' || !key) { socket.destroy(); return; }
    const accept=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
    const player={id:safeId(),socket,name:'Viajero',house:null,rider:false,room:null}; players.set(player.id,player);
    let buffer=Buffer.alloc(0);
    const parse=chunk=>{
      buffer=Buffer.concat([buffer,chunk]);
      while(buffer.length>=2){
        const a=buffer[0], b=buffer[1], opcode=a&15, masked=!!(b&128); let len=b&127, off=2;
        if(!masked){socket.destroy();return;}
        if(len===126){if(buffer.length<4)return;len=buffer.readUInt16BE(2);off=4;}
        else if(len===127){if(buffer.length<10)return;const big=buffer.readBigUInt64BE(2);if(big>BigInt(MAX_FRAME)){socket.destroy();return;}len=Number(big);off=10;}
        if(len>MAX_FRAME){socket.destroy();return;}
        if(buffer.length<off+4+len)return;
        const mask=buffer.subarray(off,off+4), data=Buffer.from(buffer.subarray(off+4,off+4+len));
        for(let i=0;i<data.length;i++) data[i]^=mask[i&3];
        buffer=buffer.subarray(off+4+len);
        if(opcode===8){socket.end(frame('',8));return;}
        if(opcode===9){socket.write(frame(data,10));continue;}
        if(opcode===1) onMessage(player,data.toString('utf8'));
      }
    };
    socket.on('data',parse); socket.on('close',()=>{leave(player);players.delete(player.id);});
    socket.on('error',()=>{leave(player);players.delete(player.id);});
    if(head?.length) parse(head);
    send(socket,{type:'connected',id:player.id,limits:{targaryen:MAX_TARGARYEN,riders:MAX_RIDERS}});
  });
  server.on('close',()=>{ for(const p of players.values()) p.socket.destroy(); });
  return server;
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const server=createServer();
  server.listen(PORT,'0.0.0.0',()=>console.log('Poniente online en puerto '+PORT));
}
