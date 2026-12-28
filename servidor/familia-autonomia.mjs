/**
 * Planificador de estados para familia, escoltas y guardia doméstica.
 * No mueve personajes: devuelve objetivos para el motor físico autoritativo.
 */
export const FAMILY_STATES = Object.freeze(['HOME','FOLLOW','TRAVEL','GUARD','EVACUATE','COMBAT','RETURN_HOME']);
const point = p => p && ['x','y','z'].every(k => Number.isFinite(p[k]));
const clone = p => ({ x:p.x, y:p.y, z:p.z });
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

export function defineFamilyAnchors(input) {
  if (!input || typeof input.homeId !== 'string' || !input.homeId.trim() || !point(input.home)) throw new TypeError('La residencia familiar necesita un anclaje estable.');
  if (typeof input.permanentGuardId !== 'string' || !input.permanentGuardId.trim()) throw new TypeError('Debe designarse una guardia permanente.');
  if (!point(input.guardPost)) throw new TypeError('El puesto de guardia permanente no tiene coordenadas válidas.');
  const route = (v,k) => {
    if (!Array.isArray(v) || !v.length || v.some(p=>!point(p))) throw new TypeError(k+' debe contener puntos XYZ válidos.');
    return Object.freeze(v.map(p=>Object.freeze(clone(p))));
  };
  return Object.freeze({
    homeId:input.homeId, home:Object.freeze(clone(input.home)),
    permanentGuardId:input.permanentGuardId,
    guardPost:Object.freeze(clone(input.guardPost)),
    evacuation:route(input.evacuation,'evacuation'),
    escort:route(input.escort,'escort'),
  });
}

export function createFamilyBrain({ id, role='family', anchors, seed=1 }) {
  if (!id || !anchors?.homeId) throw new TypeError('Miembro o anclajes ausentes.');
  const guard = id === anchors.permanentGuardId;
  return { id, role, homeId:anchors.homeId, permanentGuard:guard,
    state:guard?'GUARD':'HOME', target:clone(guard?anchors.guardPost:anchors.home),
    routeIndex:0, revision:1, threatId:null, seed:Number(seed)>>>0 };
}

export function stepFamilyBrain(brain, anchors, signals={}) {
  if (!brain || !anchors || brain.homeId!==anchors.homeId) throw new TypeError('Miembro y residencia no coinciden.');
  const next={...brain,target:clone(brain.target)};
  const move=(state,target)=>{ if(next.state!==state || dist(next.target,target)>.001) next.revision++; next.state=state; next.target=clone(target); };
  const arrived=point(signals.position)&&dist(signals.position,next.target)<=(signals.arrivalRadius??2.5);
  if(signals.threat && typeof signals.threat.id==='string' && point(signals.threat.position)){
    next.threatId=signals.threat.id; move('COMBAT',signals.threat.position); return next;
  }
  if(next.state==='COMBAT'){
    if(signals.combatClear===true){
      next.threatId=null;
      if(next.permanentGuard) move('GUARD',anchors.guardPost);
      else move('RETURN_HOME',anchors.home);
    }
    return next;
  }
  if(signals.evacuate===true && !next.permanentGuard){
    move('EVACUATE',anchors.evacuation[0]); return next;
  }
  if(next.state==='EVACUATE'){
    if(arrived && signals.safe===true) move('RETURN_HOME',anchors.home);
    return next;
  }
  if(next.permanentGuard){
    if(next.state!=='GUARD' || dist(next.target,anchors.guardPost)>.001) move('GUARD',anchors.guardPost);
    return next;
  }
  if(signals.follow && point(signals.follow.position)){
    move('FOLLOW',signals.follow.position); return next;
  }
  if(signals.travel && point(signals.travel.position)){
    move('TRAVEL',signals.travel.position); return next;
  }
  if(next.state==='FOLLOW' || next.state==='TRAVEL' || next.state==='EVACUATE'){
    if(signals.returnHome===true || signals.follow?.active===false) move('RETURN_HOME',anchors.home);
    return next;
  }
  if(next.state==='RETURN_HOME' && arrived) move('HOME',anchors.home);
  return next;
}

/** Comprueba que la formación nunca se quede sin el puesto doméstico asignado. */
export function validatePermanentGuard(brains, anchors) {
  const assigned=brains.filter(b=>b.id===anchors.permanentGuardId && b.permanentGuard);
  return { valid:assigned.length===1, guardId:anchors.permanentGuardId, count:assigned.length };
}


/** Registro de miembros familiares y verificación del puesto doméstico en cada tick. */
export class FamilyAutonomyRegistry {
  constructor(anchors) {
    if(!anchors?.homeId) throw new TypeError('Anclajes familiares ausentes.');
    this.anchors=anchors; this.members=new Map();
  }
  register({id,role='family',seed=1}) {
    if(this.members.has(id)) throw new Error('Miembro familiar ya registrado: '+id);
    const brain=createFamilyBrain({id,role,anchors:this.anchors,seed});
    this.members.set(id,brain); return { ...brain, target:clone(brain.target) };
  }
  tick(id,serverSignals={}) {
    const brain=this.members.get(id);
    if(!brain) throw new Error('Miembro familiar no registrado: '+id);
    const next=stepFamilyBrain(brain,this.anchors,serverSignals);
    this.members.set(id,next);
    const guard=validatePermanentGuard([...this.members.values()],this.anchors);
    if(!guard.valid) throw new Error('Se ha perdido la asignación de guardia permanente.');
    return { ...next, target:clone(next.target) };
  }
  snapshots() { return [...this.members.values()].map(b=>({...b,target:clone(b.target)})); }\n  exportState() { return { anchors:this.anchors, members:this.snapshots() }; }\n  restoreState(state) {\n    if(!state || state.anchors?.homeId!==this.anchors.homeId || !Array.isArray(state.members)) throw new TypeError('Estado familiar no válido.');\n    this.members.clear();\n    for(const member of state.members) {\n      if(!member.id || !FAMILY_STATES.includes(member.state) || !point(member.target)) throw new TypeError('Miembro familiar no válido.');\n      this.members.set(member.id,{...member,target:clone(member.target)});\n    }\n    if(this.members.size && !validatePermanentGuard([...this.members.values()],this.anchors).valid) throw new Error('El estado restaurado no conserva la guardia permanente.');\n    return this;\n  }\n  tickAll(signalsById={}) {\n    const out=[];\n    for(const id of this.members.keys()) out.push(this.tick(id,signalsById[id]??{}));\n    return out;\n  }
  remove(id) {
    const brain=this.members.get(id);
    if(brain?.permanentGuard) throw new Error('No se puede retirar la guardia permanente sin reasignarla primero.');
    return this.members.delete(id);
  }
}
