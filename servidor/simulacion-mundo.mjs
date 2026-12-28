import { DragonAutonomyRegistry } from './dragon-autonomia.mjs';
import { FamilyAutonomyRegistry } from './familia-autonomia.mjs';
import { WorldEventScheduler } from './eventos-mundo.mjs';

/**
 * Fachada de simulación para el único servidor autoritativo europeo.
 * Consume señales calculadas por el servidor, no órdenes de posición de clientes.
 */
export class WorldSimulation {
  constructor({ seed=1, eventInterval=90, maxActiveEvents=12 }={}) {
    this.dragons=new DragonAutonomyRegistry();
    this.events=new WorldEventScheduler({seed,interval:eventInterval,maxActive:maxActiveEvents});
    this.families=new Map();
  }
  registerRoost(data) { return this.dragons.registerRoost(data); }
  registerDragon(data) { return this.dragons.spawn(data); }
  registerFamily(homeId, anchors) {
    if(this.families.has(homeId)) throw new Error('Grupo familiar ya registrado: '+homeId);
    const group=new FamilyAutonomyRegistry(anchors);
    this.families.set(homeId,group); return group;
  }
  registerLocation(data) { return this.events.registerLocation(data); }
  registerSeaRoute(data) { return this.events.registerSeaRoute(data); }
  tick({dt,now,dragonSignals={},familySignals={}}) {
    if(!Number.isFinite(dt)||dt<0||!Number.isFinite(now)) throw new TypeError('Tick de mundo no válido.');
    const dragons=this.dragons.tickAll(dragonSignals,dt,now);
    const families={};
    for(const [id,group] of this.families) families[id]=group.tickAll(familySignals[id]??{});
    const events=this.events.tick(dt,now);
    return {now,dragons,families,events};
  }
  finishEvent(id) { return this.events.finish(id); }
  snapshot() {
    const families={};
    for(const [id,group] of this.families) families[id]=group.snapshots();
    return {dragons:this.dragons.snapshots(),families,events:this.events.snapshot()};
  }
  exportState() {
    return {
      events:this.events.exportState(),
      dragons:this.dragons.exportState(),
      families:Object.fromEntries([...this.families].map(([id,g])=>[id,g.exportState()])),
    };
  }
  restoreState(state) {
    if(!state?.events || !state?.dragons || !state?.families || typeof state.families!=='object') throw new TypeError('Estado de simulación no válido.');
    this.events.restoreState(state.events);
    this.dragons.restoreState(state.dragons);
    this.families.clear();
    for(const [id,groupState] of Object.entries(state.families)) {
      const group=new FamilyAutonomyRegistry(groupState.anchors);
      group.restoreState(groupState);
      this.families.set(id,group);
    }
    return this;
  }
}
