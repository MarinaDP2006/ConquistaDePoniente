const casas = [
  ['targaryen','Targaryen'],['stark','Stark'],['lannister','Lannister'],['baratheon','Baratheon'],
  ['tyrell','Tyrell'],['martell','Martell'],['greyjoy','Greyjoy'],['arryn','Arryn'],['tully','Tully']
];
const nodo=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};

export function abreMultijugador(){
  const root=document.getElementById('ui');
  if(!root)return;
  let socket=null, roomCode='';
  const overlay=nodo('div','velo centro');
  const panel=nodo('section','panel aviso');
  panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Multijugador');
  const title=nodo('h2','', 'Salas de Poniente');
  const status=nodo('p','', 'Conectando con el servidor…');
  const limits=nodo('p','', 'Máximo 20 Targaryen conectados · 3 jinetes');
  const name=nodo('input');name.type='text';name.maxLength=24;name.value='Viajero';name.placeholder='Nombre visible';name.setAttribute('aria-label','Nombre visible');
  const house=nodo('select');house.setAttribute('aria-label','Casa');
  for(const [id,label] of casas){const o=nodo('option','',label);o.value=id;house.append(o);}
  const riderLabel=nodo('label','fila');
  const rider=nodo('input');rider.type='checkbox';rider.disabled=true;
  riderLabel.append(rider,document.createTextNode(' Solicitar plaza de jinete (solo Targaryen)'));
  house.addEventListener('change',()=>{rider.disabled=house.value!=='targaryen';if(rider.disabled)rider.checked=false;});
  const code=nodo('input');code.type='text';code.maxLength=6;code.placeholder='Código de sala';code.setAttribute('aria-label','Código de sala');
  const roster=nodo('ul','');
  const room=nodo('p','', 'Aún no estás en una sala.');
  const row=nodo('div','fila');
  const create=nodo('button','boton fuerte','Crear sala');
  const join=nodo('button','boton','Unirse');
  const leave=nodo('button','boton','Salir de sala');leave.disabled=true;
  const close=nodo('button','boton','Cerrar');
  const refresh=nodo('button','boton','Actualizar salas');
  const rooms=nodo('ul','');
  const sync=()=>{const ok=socket?.readyState===WebSocket.OPEN;create.disabled=join.disabled=!ok;};
  const send=(type,extra={})=>{if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type,...extra}));};
  const identity=()=>({name:name.value.trim(),house:house.value,rider:rider.checked});
  const showRoster=list=>{roster.replaceChildren();for(const p of list){const li=nodo('li','',p.name+' · '+p.house+(p.rider?' · jinete':'')+(p.host?' · anfitrión':''));roster.append(li);}};
  const refreshRooms=async()=>{try{const data=await fetch('/api/rooms',{cache:'no-store'}).then(r=>r.json());rooms.replaceChildren();for(const r of data.rooms||[]){const li=nodo('li','',r.code+' · '+r.players+' jugadores');rooms.append(li);}}catch{rooms.replaceChildren(nodo('li','','Lista de salas no disponible.'));}};
  create.addEventListener('click',()=>send('room:create',identity()));
  join.addEventListener('click',()=>send('room:join',{...identity(),code:code.value.trim().toUpperCase()}));
  leave.addEventListener('click',()=>send('room:leave'));
  refresh.addEventListener('click',refreshRooms);
  const closePanel=()=>{if(socket&&socket.readyState<2)socket.close();overlay.remove();};
  close.addEventListener('click',closePanel);
  row.append(create,join,leave,close);
  panel.append(title,status,limits,name,house,riderLabel,code,row,nodo('h3','','Tu sala'),room,roster,nodo('h3','','Salas activas'),refresh,rooms);
  overlay.append(panel);root.append(overlay);
  const protocol=location.protocol==='https:'?'wss:':'ws:';
  try{socket=new WebSocket(protocol+'//'+location.host+'/ws');}catch{status.textContent='No se pudo abrir la conexión.';}
  if(socket){
    socket.addEventListener('open',()=>{status.textContent='Conectado. Crea una sala o introduce un código.';sync();refreshRooms();});
    socket.addEventListener('message',event=>{
      let m;try{m=JSON.parse(event.data);}catch{return;}
      if(m.type==='connected'){limits.textContent='Límites del servidor: '+m.limits.targaryen+' Targaryen conectados · '+m.limits.riders+' jinetes';}
      if(m.type==='room:joined'){roomCode=m.code;room.textContent='Código de sala: '+roomCode+' · compártelo con quienes quieras invitar.';leave.disabled=false;status.textContent='Has entrado en la sala.';refreshRooms();}
      if(m.type==='room:state'){showRoster(m.room.players);room.textContent='Sala '+m.room.code+' · '+m.room.players.length+' jugadores';}
      if(m.type==='room:left'){roomCode='';room.textContent='Has salido de la sala.';roster.replaceChildren();leave.disabled=true;refreshRooms();}
      if(m.type==='error')status.textContent=m.message||'No se pudo completar la acción.';
    });
    socket.addEventListener('close',()=>{status.textContent='Conexión cerrada. El servidor no está disponible.';sync();});
    socket.addEventListener('error',()=>{status.textContent='No se pudo conectar. Comprueba el servidor de preview.';});
  }
  refreshRooms();
  closePanel.focus?.();
}
