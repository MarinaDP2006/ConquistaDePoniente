import assert from 'node:assert/strict';
import { loadWorldSimulationState, saveWorldSimulationState } from '../servidor/persistencia-mundo.mjs';
const env={SUPABASE_URL:'https://example-project.supabase.co',SUPABASE_SECRET_KEY:'server-secret'};
const calls=[];
const fetchImpl=async(url,options)=>{
  calls.push({url,options});
  const data=options.method==='POST'
    ? [{world_id:'poniente-eu',state:JSON.parse(options.body).state,version:2,updated_at:'2026-12-28T00:00:00Z'}]
    : [{world_id:'poniente-eu',state:{tick:4},version:2,updated_at:'2026-12-28T00:00:00Z'}];
  return {ok:true,status:200,text:async()=>JSON.stringify(data)};
};
const loaded=await loadWorldSimulationState({env,fetchImpl});
assert.equal(loaded.state.tick,4);
const saved=await saveWorldSimulationState({worldId:'poniente-eu',state:{tick:5,events:[]},env,fetchImpl});
assert.equal(saved.state.tick,5);
assert.equal(calls.length,2);
assert.equal(calls[1].options.method,'POST');
assert.match(calls[1].url,/on_conflict=world_id/);
assert.equal(calls[1].options.headers.apikey,'server-secret');
assert.equal(calls[1].options.headers.authorization,'Bearer server-secret');
assert.match(calls[1].options.headers.prefer,/resolution=merge-duplicates/);
await assert.rejects(()=>loadWorldSimulationState({env:{},fetchImpl}),/Faltan SUPABASE_URL/);
await assert.rejects(()=>saveWorldSimulationState({worldId:'',state:{},env,fetchImpl}),/worldId no válido/);
await assert.rejects(()=>saveWorldSimulationState({state:{payload:'x'.repeat(1024*1024)},env,fetchImpl}),/supera 1 MiB/);
console.log('Persistencia del mundo en Supabase: lectura, upsert, claves privadas y límites OK');
