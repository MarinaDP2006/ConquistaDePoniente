/**
 * Máquina de estados determinista para dragones autónomos.
 *
 * Este módulo no mueve entidades ni crea coordenadas. Produce objetivos de navegación
 * a partir de puntos de guarida registrados por el mundo. El servidor que lo use
 * debe aplicar movimiento físico/colisiones y replicar snapshots a los clientes.
 */
export const DRAGON_STATES = Object.freeze([
  'ROOST_IDLE', 'ROOST_REST', 'ROOST_EXIT', 'PATROL_GROUND',
  'PATROL_AIR', 'CIRCLE', 'INVESTIGATE', 'DEFEND',
  'RETURN_HOME', 'LAND', 'MOUNTED',
]);

const finitePoint = p => p && ['x', 'y', 'z'].every(k => Number.isFinite(p[k]));
const copyPoint = p => ({ x: p.x, y: p.y, z: p.z });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const clonePoints = (points, label) => {
  if (!Array.isArray(points) || !points.length || points.some(p => !finitePoint(p))) {
    throw new TypeError(label + ' debe contener puntos XYZ finitos.');
  }
  return points.map(copyPoint);
};
const rng = seed => {
  let x = (Number(seed) >>> 0) || 0x6d2b79f5;
  return () => { x += 0x6d2b79f5; let t = x; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
};

/** Valida y congela los anclajes visuales que Claude entregue para una guarida. */
export function defineDragonRoost(input) {
  if (!input || typeof input.id !== 'string' || !input.id.trim()) throw new TypeError('La guarida necesita un id estable.');
  const home = copyPoint(input.home);
  if (!finitePoint(input.home)) throw new TypeError('La posición de reposo de la guarida no es válida.');
  const entrance = clonePoints(input.entrance, 'entrance');
  const landing = clonePoints(input.landing, 'landing');
  const patrol = clonePoints(input.patrol, 'patrol');
  const rest = clonePoints(input.rest, 'rest');
  return Object.freeze({
    id: input.id.trim(), region: String(input.region || ''),
    home: Object.freeze(home),
    entrance: Object.freeze(entrance.map(Object.freeze)),
    landing: Object.freeze(landing.map(Object.freeze)),
    patrol: Object.freeze(patrol.map(Object.freeze)),
    rest: Object.freeze(rest.map(Object.freeze)),
    noFlyRadius: Number.isFinite(input.noFlyRadius) ? Math.max(0, input.noFlyRadius) : 0,
  });
}

/** Crea un cerebro reproducible. La posición física siempre pertenece al motor de movimiento. */
export function createDragonBrain({ id, roost, seed = 1, now = 0 }) {
  if (typeof id !== 'string' || !id.trim()) throw new TypeError('El dragón necesita un id.');
  if (!roost?.id) throw new TypeError('El dragón necesita una guarida registrada.');
  return {
    id, roostId: roost.id, state: 'ROOST_IDLE', target: copyPoint(roost.home),
    routeIndex: 0, seed: Number(seed) >>> 0, rngState: Number(seed) >>> 0,
    stateSince: now, lastDecision: now, threatId: null, investigationId: null,
    mounted: false, revision: 1,
  };
}

export function stepDragonBrain(brain, roost, signals = {}, dt = 0, now = 0) {
  if (!brain || !roost || brain.roostId !== roost.id) throw new TypeError('Cerebro y guarida no coinciden.');
  if (!Number.isFinite(dt) || dt < 0 || !Number.isFinite(now)) throw new TypeError('Tiempo no válido.');
  const next = { ...brain, target: copyPoint(brain.target) };
  const random = rng(next.rngState || next.seed);
  const choose = points => {
    const index = Math.floor(random() * points.length);
    next.routeIndex = index; next.target = copyPoint(points[index]);
    next.rngState = (next.seed + Math.floor(random() * 0xffffffff)) >>> 0;
  };
  const transition = state => {
    if (next.state !== state) { next.state = state; next.stateSince = now; next.revision++; }
  };

  if (signals.mounted === true) {
    next.mounted = true; next.threatId = null; next.investigationId = null;
    transition('MOUNTED'); return next;
  }
  if (next.mounted && signals.mounted !== true) {
    next.mounted = false; transition('RETURN_HOME'); next.target = copyPoint(roost.entrance[0]);
    return next;
  }
  if (signals.threat && typeof signals.threat.id === 'string') {
    next.threatId = signals.threat.id; transition('DEFEND');
    if (finitePoint(signals.threat.position)) next.target = copyPoint(signals.threat.position);
    return next;
  }
  if (signals.investigation && typeof signals.investigation.id === 'string' && finitePoint(signals.investigation.position)) {
    next.investigationId = signals.investigation.id; transition('INVESTIGATE');
    next.target = copyPoint(signals.investigation.position); return next;
  }
  if (signals.returnHome === true || signals.lowHealth === true || signals.lowStamina === true) {
    next.threatId = null; next.investigationId = null;
    transition('RETURN_HOME'); next.target = copyPoint(roost.entrance[0]); return next;
  }

  const arrived = finitePoint(signals.position) && distance(signals.position, next.target) <= (signals.arrivalRadius ?? 5);
  if (next.state === 'DEFEND' || next.state === 'INVESTIGATE') {
    if (signals.clear === true || arrived && now - next.stateSince >= 3) {
      next.threatId = null; next.investigationId = null;
      transition('RETURN_HOME'); next.target = copyPoint(roost.entrance[0]);
    }
    return next;
  }
  if (next.state === 'RETURN_HOME') {
    if (arrived) { transition('LAND'); choose(roost.landing); }
    return next;
  }
  if (next.state === 'LAND') {
    if (arrived) { transition('ROOST_REST'); choose(roost.rest); }
    return next;
  }
  if (next.state === 'ROOST_REST') {
    if (now - next.stateSince >= (signals.restDuration ?? 30)) {
      transition('ROOST_EXIT'); choose(roost.entrance);
    }
    return next;
  }
  if (next.state === 'ROOST_EXIT') {
    if (arrived) { transition('PATROL_AIR'); choose(roost.patrol); }
    return next;
  }
  if (next.state === 'ROOST_IDLE') {
    if (signals.startPatrol === true) { transition('ROOST_EXIT'); choose(roost.entrance); }
    return next;
  }
  if (next.state === 'PATROL_AIR' || next.state === 'PATROL_GROUND' || next.state === 'CIRCLE') {
    if (arrived) {
      if (next.state === 'PATROL_AIR' && signals.circle === true) transition('CIRCLE');
      else transition('PATROL_AIR');
      choose(roost.patrol);
    }
  }
  return next;
}

/** Serialización pequeña y estable: no incluye meshes, rutas completas ni objetos Three.js. */
export function dragonBrainSnapshot(brain) {
  return {
    id: brain.id, roostId: brain.roostId, state: brain.state,
    target: copyPoint(brain.target), routeIndex: brain.routeIndex,
    revision: brain.revision, stateSince: brain.stateSince,
    threatId: brain.threatId, investigationId: brain.investigationId,
  };
}


/** Registro autoritativo listo para que el servidor de salas lo conecte. */
export class DragonAutonomyRegistry {
  constructor() { this.roosts = new Map(); this.brains = new Map(); }
  registerRoost(input) {
    const roost=defineDragonRoost(input); this.roosts.set(roost.id,roost); return roost;
  }
  spawn({id,roostId,seed=1,now=0}) {
    if(this.brains.has(id)) throw new Error('El dragón ya está registrado.');
    const roost=this.roosts.get(roostId);
    if(!roost) throw new Error('La guarida no está registrada: '+roostId);
    const brain=createDragonBrain({id,roost,seed,now});
    this.brains.set(id,brain); return dragonBrainSnapshot(brain);
  }
  tick(id,serverSignals={},dt=0,now=0) {
    const brain=this.brains.get(id);
    if(!brain) throw new Error('Dragón no registrado: '+id);
    const next=stepDragonBrain(brain,this.roosts.get(brain.roostId),serverSignals,dt,now);
    this.brains.set(id,next); return dragonBrainSnapshot(next);
  }
  tickAll(signalsById={},dt=0,now=0) {
    const out=[];
    for(const id of this.brains.keys()) out.push(this.tick(id,signalsById[id]??{},dt,now));
    return out;
  }
  snapshot(id) {
    const brain=this.brains.get(id);
    return brain?dragonBrainSnapshot(brain):null;
  }
  snapshots() { return [...this.brains.values()].map(dragonBrainSnapshot); }
  exportState() {
    return {roosts:[...this.roosts.values()],brains:[...this.brains.values()].map(b=>({...b,target:copyPoint(b.target)}))};
  }
  restoreState(state) {
    if(!state||!Array.isArray(state.roosts)||!Array.isArray(state.brains)) throw new TypeError('Estado de dragones no válido.');
    this.roosts.clear(); this.brains.clear();
    for(const roost of state.roosts) this.registerRoost(roost);
    for(const brain of state.brains) {
      if(!this.roosts.has(brain.roostId)||!finitePoint(brain.target)||!DRAGON_STATES.includes(brain.state)) throw new TypeError('Cerebro de dragón no válido.');
      this.brains.set(brain.id,{...brain,target:copyPoint(brain.target)});
    }
    return this;
  }
  remove(id) { return this.brains.delete(id); }
}
