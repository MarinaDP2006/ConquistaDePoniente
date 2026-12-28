const remotePlayers = new Map();
const remoteListeners = new Set();
const sessionListeners = new Set();
export const multiplayer = {
  socket:null, id:null, room:null, region:null, session:null, profile:null, sentCount:0, receivedCount:0, lastStateSent:null, messageCount:0, incomingPlayerStateCount:0, lastIncomingPlayerState:null,
  attach(socket, region){
    this.disconnect();
    this.socket=socket;this.region=region;this.id=null;this.room=null;remotePlayers.clear();
    socket.addEventListener('message',event=>{
      let m;try{m=JSON.parse(event.data);}catch{return;}
      this.messageCount++;
      if(m.type==='player:state'){this.incomingPlayerStateCount++;this.lastIncomingPlayerState=m;}
      if(m.type==='connected')this.id=m.id;
      if(m.type==='room:joined'){this.room=m.code;this.profile=m.you||null;this.setSession(m.session);}
      if(m.type==='session:ready')this.setSession(m.session);
      if(m.type==='room:left'){this.room=null;this.session=null;this.profile=null;remotePlayers.clear();this.notify();this.notifySession();}
      if(m.type==='room:state'){
        this.room=m.room?.code??this.room;
        if(m.room?.session)this.setSession(m.room.session);
        const alive=new Set((m.room?.players??[]).map(p=>p.id));
        for(const id of remotePlayers.keys())if(!alive.has(id))remotePlayers.delete(id);
        for(const p of m.room?.players??[])if(p.id===this.id)this.profile={id:p.id,house:p.house,persona:p.persona,rider:p.rider,host:p.host};
        for(const p of m.room?.players??[])if(p.id!==this.id)remotePlayers.set(p.id,{id:p.id,name:p.name,house:p.house,persona:p.persona,rider:p.rider,...(p.state||{})});
        this.notify();
      }
      if(m.type==='player:state'&&m.player&&m.sessionId===this.session?.id){
        this.receivedCount++;
        remotePlayers.set(m.player,{id:m.player,name:m.name,house:m.house,persona:m.persona,rider:m.rider,sessionId:m.sessionId,zone:m.zone,position:m.position,heading:m.heading,mode:m.mode,dragon:m.dragon,updatedAt:Date.now()});
        this.notify();
      }
      if(m.type==='player:left'&&m.player){remotePlayers.delete(m.player);this.notify();}
    });
    socket.addEventListener('close',()=>{if(this.socket===socket){this.socket=null;this.room=null;this.id=null;this.session=null;this.profile=null;remotePlayers.clear();this.notify();this.notifySession();}});
  },
  setSession(session){if(!session||session.version!==1||typeof session.id!=='string')return;const changed=this.session?.id!==session.id||this.session?.revision!==session.revision;this.session=session;if(changed)this.notifySession();},
  onSessionReady(fn){sessionListeners.add(fn);if(this.session?.started)fn(this.session);return()=>sessionListeners.delete(fn);},
  notifySession(){for(const fn of sessionListeners)fn(this.session);},
  requestStart(){if(this.socket?.readyState===WebSocket.OPEN&&this.room)this.socket.send(JSON.stringify({type:'room:start'}));},
  requestTravel(zone){if(this.socket?.readyState===WebSocket.OPEN&&this.room)this.socket.send(JSON.stringify({type:'room:travel',zone}));},
  leaveRoom(){if(this.socket?.readyState===WebSocket.OPEN&&this.room)this.socket.send(JSON.stringify({type:'room:leave'}));},
  sendState(state){if(this.socket?.readyState===WebSocket.OPEN&&this.room&&this.session?.started){this.sentCount++;this.lastStateSent={...state,sessionId:this.session.id};this.socket.send(JSON.stringify({type:'player:state',sessionId:this.session.id,...state}));}},
  onRemoteUpdate(fn){remoteListeners.add(fn);fn([...remotePlayers.values()]);return()=>remoteListeners.delete(fn);},
  remoteSnapshot(){return [...remotePlayers.values()];},
  notify(){const list=[...remotePlayers.values()];for(const fn of remoteListeners)fn(list);},
  disconnect(){if(this.socket&&this.socket.readyState<2)this.socket.close();this.socket=null;this.room=null;this.id=null;this.session=null;this.profile=null;remotePlayers.clear();this.notify();this.notifySession();}
};
const SERVER = { id:'europe', label:'Europa', url:location.protocol+'//'+location.host };
const el=(tag,cls='',value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};

export function abreMultijugador(){
  const root=document.getElementById('ui');
  if(!root)return;
  let socket=null, selected=SERVER, inRoom=false, closed=false;
  const overlay=el('div','velo centro');
  const panel=el('section','panel aviso');
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Multijugador');
  const title=el('h2','','Salas de Poniente');
  const status=el('p','','Conectando al servidor europeo de Poniente…');
  const region=el('p','', 'Servidor único europeo · '+SERVER.label);
  const name=el('input');name.type='text';name.maxLength=24;name.value='Viajero';name.placeholder='Nombre visible';name.setAttribute('aria-label','Nombre visible');name.dataset.testid='multiplayer-name';
  const house=el('select');house.setAttribute('aria-label','Casa');house.dataset.testid='multiplayer-house';
  for(const [id,label] of [['stark','Stark'],['targaryen','Targaryen'],['lannister','Lannister'],['baratheon','Baratheon'],['tyrell','Tyrell'],['martell','Martell'],['greyjoy','Greyjoy'],['arryn','Arryn'],['tully','Tully']]){const o=el('option','',label);o.value=id;house.append(o);}
  const riderLabel=el('label','fila');
  const rider=el('input');rider.type='checkbox';rider.disabled=true;
  riderLabel.append(rider,document.createTextNode(' Solicitar plaza de jinete (solo Targaryen)'));
  house.addEventListener('change',()=>{rider.disabled=house.value!=='targaryen';if(rider.disabled)rider.checked=false;});
  const code=el('input');code.type='text';code.maxLength=6;code.placeholder='Código de sala';code.setAttribute('aria-label','Código de sala');code.dataset.testid='multiplayer-code';
  const roomInfo=el('p','','Aún no estás en una sala.');roomInfo.dataset.testid='multiplayer-room-info';
  const roster=el('ul');roster.dataset.testid='multiplayer-roster';
  const roomsTitle=el('h3','','Salas activas en el servidor europeo');
  const rooms=el('ul');
  const row=el('div','fila');
  const create=el('button','boton fuerte','Crear sala');create.dataset.testid='multiplayer-create';
  const join=el('button','boton','Unirse con código');join.dataset.testid='multiplayer-join';
  const leave=el('button','boton','Salir de sala');leave.disabled=true;
  const start=el('button','boton fuerte','Iniciar partida');start.dataset.testid='multiplayer-start';start.disabled=true;
  const refresh=el('button','boton','Actualizar');
  const close=el('button','boton','Cerrar');
  const base=()=>selected.url;
  const send=(type,extra={})=>{if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type,...extra}));};
  const identity=()=>({name:name.value.trim(),house:house.value,rider:rider.checked});
  const wsUrl=()=>base().replace(/^https:/,'wss:').replace(/^http:/,'ws:')+'/ws';
  const syncButtons=()=>{const ready=socket?.readyState===WebSocket.OPEN;create.disabled=!ready||inRoom;join.disabled=!ready||inRoom;};
  const showRoster=list=>{roster.replaceChildren();for(const p of list){roster.append(el('li','',p.name+' · '+p.house+(p.rider?' · jinete':'')+(p.host?' · anfitrión':'')));}};
  const refreshRooms=async()=>{
    try{
      const data=await fetch(base()+'/api/rooms',{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();});
      rooms.replaceChildren();
      const active=data.rooms||[];
      for(const room of active){
        const li=el('li','','Sala '+room.code+' · '+room.players+'/'+(data.maxPlayersPerRoom||32)+' jugadores ');
        const enter=el('button','boton','Usar este código');enter.type='button';enter.disabled=room.players >= (data.maxPlayersPerRoom||32);enter.addEventListener('click',()=>{code.value=room.code;});
        li.append(enter);rooms.append(li);
      }
      if(!active.length) rooms.append(el('li','','No hay salas abiertas todavía. Puedes crear una nueva.'));
      create.disabled=socket?.readyState!==WebSocket.OPEN||inRoom||active.length >= (data.maxRooms||50);
    }catch{rooms.replaceChildren(el('li','','No se pudo consultar este servidor. Puede estar iniciándose o no estar desplegado.'));create.disabled=true;}
  };
  const disconnect=()=>{if(socket&&socket.readyState<2)socket.close();socket=null;};
  let offSession=()=>{};
  offSession=multiplayer.onSessionReady(session=>{if(session?.started){status.textContent='Partida compartida iniciada. Entrando en Poniente…';closed=true;overlay.remove();offSession();}});
  const connect=()=>{
    disconnect();inRoom=false;leave.disabled=true;roster.replaceChildren();roomInfo.textContent='Conectando con el servidor europeo…';status.textContent='Conectando…';syncButtons();
    try{socket=new WebSocket(wsUrl());multiplayer.attach(socket,selected.id);}catch{status.textContent='No se pudo abrir la conexión.';return;}
    socket.addEventListener('open',()=>{status.textContent='Conectado al servidor europeo.';syncButtons();refreshRooms();});
    socket.addEventListener('message',event=>{
      let m;try{m=JSON.parse(event.data);}catch{return;}
      if(m.type==='connected')status.textContent='Servidor europeo disponible. Puedes crear una sala o unirte a otra.';
      if(m.type==='room:joined'){inRoom=true;roomInfo.textContent='Código de sala: '+m.code+' · compártelo con quienes quieras invitar.';leave.disabled=false;start.disabled=true;status.textContent=m.you?.host?'Invita a otra persona para poder iniciar la partida.':'Has entrado. Esperando a que el anfitrión inicie la partida.';syncButtons();refreshRooms();}
      if(m.type==='room:state'){showRoster(m.room.players);roomInfo.textContent='Sala '+m.room.code+' · '+m.room.players.length+' jugadores · Código: '+m.room.code;const me=(m.room.players||[]).find(p=>p.id===multiplayer.id);if(me){start.disabled=!!m.room.session?.started||!me.host||m.room.players.length<2;if(!m.room.session?.started&&me.host)status.textContent=m.room.players.length<2?'Invita a otra persona para poder iniciar la partida.':'Sala lista. Puedes iniciar la partida.';}if(m.room.session?.started)status.textContent='Partida compartida en marcha.';}
      if(m.type==='room:left'){inRoom=false;roomInfo.textContent='Has salido de la sala.';roster.replaceChildren();leave.disabled=true;syncButtons();refreshRooms();}
      if(m.type==='error'){status.textContent=m.message||'No se pudo completar la acción.';if(m.code==='ROOM_LIMIT'||m.code==='ROOM_FULL')refreshRooms();}
    });
    socket.addEventListener('close',()=>{if(!closed){status.textContent='Conexión cerrada. Comprueba el estado del servidor.';inRoom=false;syncButtons();}});
    socket.addEventListener('error',()=>{status.textContent='No se pudo conectar. El servidor puede estar aún sin desplegar.';});
  };
  create.addEventListener('click',()=>send('room:create',identity()));
  join.addEventListener('click',()=>send('room:join',{...identity(),code:code.value.trim().toUpperCase()}));
  start.addEventListener('click',()=>{start.disabled=true;status.textContent='Preparando la partida compartida…';multiplayer.requestStart();});
  leave.addEventListener('click',()=>send('room:leave'));
  refresh.addEventListener('click',refreshRooms);
  close.addEventListener('click',()=>{closed=true;if(!inRoom)disconnect();overlay.remove();});
  row.append(create,join,start,leave,close);
  panel.append(title,status,region,name,house,riderLabel,code,row,roomInfo,roster,roomsTitle,refresh,rooms);
  overlay.append(panel);root.append(overlay);
  connect();
}
