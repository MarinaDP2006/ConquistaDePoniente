import assert from 'node:assert/strict';
import { WorldSimulation } from '../servidor/simulacion-mundo.mjs';
import { toServerDragonRoost, registerVisualDragonRoost } from '../servidor/adaptador-guaridas.mjs';
const v=(x,y,z)=>({x,y,z});
const visual={
  homeRoostId:'rocadragon:guarida:drogon',dragon:'drogon',
  centro:v(120,18,-45),umbral:v(124,18,-39),cama:v(119,18,-48),
  plataforma:{p:v(128,18,-32),r:24},territoryRadius:120,
  medidas:{alto:42},
};
const input=toServerDragonRoost(visual,{region:'rocadragon'});
assert.equal(input.id,visual.homeRoostId);
assert.deepEqual(input.entrance,[visual.umbral]);
assert.deepEqual(input.landing,[visual.plataforma.p]);
assert.deepEqual(input.rest,[visual.cama]);
assert.equal(input.patrol.length,4);
assert.ok(input.patrol.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)));
assert.ok(input.patrol.every(p=>Math.abs(p.y-(visual.centro.y+67.2))<1e-8));
const sim=new WorldSimulation();
registerVisualDragonRoost(sim,visual,{region:'rocadragon',seed:42});
const snapshot=sim.snapshot();
assert.equal(snapshot.dragons.length,1);
assert.equal(snapshot.dragons[0].roostId,visual.homeRoostId);
assert.deepEqual(snapshot.dragons[0].target,visual.cama);
assert.throws(()=>toServerDragonRoost({...visual,umbral:null}),/centro, umbral/);
assert.throws(()=>toServerDragonRoost({...visual,territoryRadius:0}),/territorio/);
console.log('Adaptador de guaridas visuales Claude → IA servidor: OK');
