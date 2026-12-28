const MAX_STATE_BYTES=1024*1024;
const validWorldId=id=>typeof id==='string'&&id.trim().length>0&&id.trim().length<=80;

function config(env=process.env) {
  const url=String(env.SUPABASE_URL||'').replace(/\/$/,'');
  const key=env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY;
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||typeof key!=='string'||!key.trim()) {
    throw new Error('Faltan SUPABASE_URL o SUPABASE_SECRET_KEY para persistir el estado global.');
  }
  return {url,key};
}

async function request(path,{method='GET',body,env=process.env,fetchImpl=globalThis.fetch}={}) {
  const {url,key}=config(env);
  const response=await fetchImpl(url+'/rest/v1/'+path,{
    method,
    headers:{
      apikey:key,
      authorization:'Bearer '+key,
      'content-type':'application/json',
      ...(method==='POST'?{prefer:'resolution=merge-duplicates,return=representation'}:{}),
    },
    ...(body===undefined?{}:{body:JSON.stringify(body)}),
  });
  const raw=await response.text();
  if(!response.ok) throw new Error('Supabase world state HTTP '+response.status+': '+raw.slice(0,400));
  return raw?JSON.parse(raw):null;
}

export async function loadWorldSimulationState({worldId='poniente-eu',env=process.env,fetchImpl=globalThis.fetch}={}) {
  if(!validWorldId(worldId)) throw new TypeError('worldId no válido.');
  const rows=await request('world_simulation_state?world_id=eq.'+encodeURIComponent(worldId)+'&select=world_id,state,version,updated_at',{env,fetchImpl});
  if(!Array.isArray(rows)) throw new Error('Respuesta inesperada al leer el estado del mundo.');
  return rows[0]??null;
}

export async function saveWorldSimulationState({worldId='poniente-eu',state,env=process.env,fetchImpl=globalThis.fetch}={}) {
  if(!validWorldId(worldId)) throw new TypeError('worldId no válido.');
  if(!state||typeof state!=='object'||Array.isArray(state)) throw new TypeError('El estado del mundo debe ser un objeto.');
  const serialized=JSON.stringify(state);
  if(Buffer.byteLength(serialized,'utf8')>MAX_STATE_BYTES) throw new RangeError('El estado del mundo supera 1 MiB.');
  const rows=await request('world_simulation_state?on_conflict=world_id',{
    method:'POST',body:{world_id:worldId,state},env,fetchImpl,
  });
  if(!Array.isArray(rows)||!rows[0]) throw new Error('Supabase no devolvió el estado guardado.');
  return rows[0];
}
