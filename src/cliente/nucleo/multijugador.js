const remotePlayers = new Map();
const remoteListeners = new Set();
export const multiplayer = {
  socket:null, id:null, room:null, region:null,
  attach(socket, region){
    this.disconnect();
    this.socket=socket;this.region=region;this.id=null;this.room=null;remotePlayers.clear();
    socket.addEventListener('message',event=>{
      let m;try{m=JSON.parse(event.data);}catch{return;}
      if(m.type==='connected')this.id=m.id;
      if(m.type==='room:joined')this.room=m.code;
      if(m.type==='room:left'){this.room=null;remotePlayers.clear();this.notify();}
      if(m.type==='room:state'){
        this.room=m.room?.code??this.room;
        const alive=new Set((m.room?.players??[]).map(p=>p.id));
        for(const id of remotePlayers.keys())if(!alive.has(id))remotePlayers.delete(id);
        for(const p of m.room?.players??[])if(p.id!==this.id&&p.state)remotePlayers.set(p.id,{id:p.id,name:p.name,house:p.house,rider:p.rider,...p.state});
        this.notify();
      }
      if(m.type==='player:state'&&m.player){
        remotePlayers.set(m.player,{id:m.player,name:m.name,house:m.house,rider:m.rider,zone:m.zone,position:m.position,heading:m.heading,mode:m.mode,dragon:m.dragon,updatedAt:Date.now()});
        this.notify();
      }
      if(m.type==='player:left'&&m.player){remotePlayers.delete(m.player);this.notify();}
    });
    socket.addEventListener('close',()=>{if(this.socket===socket){this.socket=null;this.room=null;this.id=null;remotePlayers.clear();this.notify();}});
  },
  sendState(state){if(this.socket?.readyState===WebSocket.OPEN&&this.room)this.socket.send(JSON.stringify({type:'player:state',...state}));},
  onRemoteUpdate(fn){remoteListeners.add(fn);fn([...remotePlayers.values()]);return()=>remoteListeners.delete(fn);},
  notify(){const list=[...remotePlayers.values()];for(const fn of remoteListeners)fn(list);},
  disconnect(){if(this.socket&&this.socket.readyState<2)this.socket.close();this.socket=null;this.room=null;this.id=null;remotePlayers.clear();this.notify();}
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
  const name=el('input');name.type='text';name.maxLength=24;name.value='Viajero';name.placeholder='Nombre visible';name.setAttribute('aria-label','Nombre visible');
  const house=el('select');house.setAttribute('aria-label','Casa');
  for(const [id,label] of [['stark','Stark'],['targaryen','Targaryen'],['lannister','Lannister'],['baratheon','Baratheon'],['tyrell','Tyrell'],['martell','Martell'],['greyjoy','Greyjoy'],['arryn','Arryn'],['tully','Tully']]){const o=el('option','',label);o.value=id;house.append(o);}
  const riderLabel=el('label','fila');
  const rider=el('input');rider.type='checkbox';rider.disabled=true;
  riderLabel.append(rider,document.createTextNode(' Solicitar plaza de jinete (solo Targaryen)'));
  house.addEventListener('change',()=>{rider.disabled=house.value!=='targaryen';if(rider.disabled)rider.checked=false;});
  const code=el('input');code.type='text';code.maxLength=6;code.placeholder='Código de sala';code.setAttribute('aria-label','Código de sala');
  const roomInfo=el('p','','Aún no estás en una sala.');
  const roster=el('ul');
  const roomsTitle=el('h3','','Salas activas en el servidor europeo');
  const rooms=el('ul');
  const row=el('div','fila');
  const create=el('button','boton fuerte','Crear sala');
  const join=el('button','boton','Unirse con código');
  const leave=el('button','boton','Salir de sala');leave.disabled=true;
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
  const connect=()=>{
    disconnect();inRoom=false;leave.disabled=true;roster.replaceChildren();roomInfo.textContent='Conectando con el servidor europeo…';status.textContent='Conectando…';syncButtons();
    try{socket=new WebSocket(wsUrl());multiplayer.attach(socket,selected.id);}catch{status.textContent='No se pudo abrir la conexión.';return;}
    socket.addEventListener('open',()=>{status.textContent='Conectado al servidor europeo.';syncButtons();refreshRooms();});
    socket.addEventListener('message',event=>{
      let m;try{m=JSON.parse(event.data);}catch{return;}
      if(m.type==='connected')status.textContent='Servidor europeo disponible. Puedes crear una sala o unirte a otra.';
      if(m.type==='room:joined'){inRoom=true;roomInfo.textContent='Código de sala: '+m.code+' · compártelo con quienes quieras invitar.';leave.disabled=false;status.textContent='Has entrado en la sala multijugador.';syncButtons();refreshRooms();}
      if(m.type==='room:state'){showRoster(m.room.players);roomInfo.textContent='Sala '+m.room.code+' · '+m.room.players.length+' jugadores';}
      if(m.type==='room:left'){inRoom=false;roomInfo.textContent='Has salido de la sala.';roster.replaceChildren();leave.disabled=true;syncButtons();refreshRooms();}
      if(m.type==='error'){status.textContent=m.message||'No se pudo completar la acción.';if(m.code==='ROOM_LIMIT'||m.code==='ROOM_FULL')refreshRooms();}
    });
    socket.addEventListener('close',()=>{if(!closed){status.textContent='Conexión cerrada. Comprueba el estado del servidor.';inRoom=false;syncButtons();}});
    socket.addEventListener('error',()=>{status.textContent='No se pudo conectar. El servidor puede estar aún sin desplegar.';});
  };
  create.addEventListener('click',()=>send('room:create',identity()));
  join.addEventListener('click',()=>send('room:join',{...identity(),code:code.value.trim().toUpperCase()}));
  leave.addEventListener('click',()=>send('room:leave'));
  refresh.addEventListener('click',refreshRooms);
  close.addEventListener('click',()=>{closed=true;if(!inRoom)disconnect();overlay.remove();});
  row.append(create,join,leave,close);
  panel.append(title,status,region,name,house,riderLabel,code,row,roomInfo,roster,roomsTitle,refresh,rooms);
  overlay.append(panel);root.append(overlay);
  connect();
}
