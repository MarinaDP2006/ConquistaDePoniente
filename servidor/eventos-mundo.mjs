/**
 * Programador determinista de sucesos del mundo abierto.
 * Solo usa localizaciones y rutas marítimas registradas por el mapa maestro.
 * No crea ciudades, castillos, coordenadas ni rutas canónicas por su cuenta.
 */
const TYPES = Object.freeze({
  ground: ['GROUND_PATROL','LAND_SKIRMISH','CARAVAN','VILLAGE_DEFENCE','SIEGE'],
  naval: ['NAVAL_PATROL','NAVAL_ENGAGEMENT','PORT_BLOCKADE','CONVOY_ESCORT'],
  dragon: ['DRAGON_PATROL','DRAGON_CIRCLE','DRAGON_INVESTIGATE'],
});
const point = p => p && ['x','y','z'].every(k=>Number.isFinite(p[k]));
const clone = p => ({x:p.x,y:p.y,z:p.z});
const stableId = (seed, index, type) => 'world-'+(seed>>>0).toString(16)+'-'+index.toString(36)+'-'+type.toLowerCase();

export class WorldEventScheduler {
  constructor({seed=1, interval=90, maxActive=12, cooldown=240}={}) {
    this.seed=Number(seed)>>>0; this.rngState=this.seed||0x9e3779b9;
    this.interval=Math.max(15,interval); this.maxActive=Math.max(1,maxActive);
    this.cooldown=Math.max(this.interval,cooldown);
    this.locations=new Map(); this.seaRoutes=new Map(); this.active=new Map();
    this.lastAt=new Map(); this.index=0; this.elapsed=0;
  }
  registerLocation(input) {
    if(!input || typeof input.id!=='string' || !input.id.trim() || !point(input.position)) throw new TypeError('Localización sin id o coordenadas válidas.');
    if(!['castle','city','village','port','camp','landmark'].includes(input.kind)) throw new TypeError('Tipo de localización no permitido.');
    const location=Object.freeze({id:input.id,kind:input.kind,position:Object.freeze(clone(input.position)),region:String(input.region||''),safe:input.safe===true,siegeable:input.siegeable===true});
    this.locations.set(location.id,location); return location;
  }
  registerSeaRoute(input) {
    if(!input || typeof input.id!=='string' || !input.id.trim() || !Array.isArray(input.waypoints) || input.waypoints.length<2 || input.waypoints.some(p=>!point(p))) throw new TypeError('Ruta marítima incompleta.');
    const route=Object.freeze({id:input.id,from:String(input.from||''),to:String(input.to||''),waypoints:Object.freeze(input.waypoints.map(p=>Object.freeze(clone(p)))),portIds:Object.freeze([...(input.portIds||[])])});
    this.seaRoutes.set(route.id,route); return route;
  }
  candidates(domain) {
    if(domain==='ground') return [...this.locations.values()].filter(l=>!l.safe && (l.kind==='camp'||l.kind==='village'||l.kind==='castle'||l.kind==='landmark'));
    if(domain==='naval') return [...this.seaRoutes.values()].filter(r=>r.waypoints.length>=2);
    if(domain==='dragon') return [...this.locations.values()].filter(l=>!l.safe && ['castle','landmark','camp'].includes(l.kind));
    return [];
  }
  random() { let x=this.rngState>>>0; x^=x<<13; x^=x>>>17; x^=x<<5; this.rngState=x>>>0; return this.rngState/4294967296; }
  choose(list) { return list.length ? list[Math.floor(this.random()*list.length)] : null; }
  emit(domain, now=this.elapsed) {
    if(this.active.size>=this.maxActive || !TYPES[domain]) return null;
    const type=this.choose(TYPES[domain]);
    let candidates=this.candidates(domain);
    if(type==='SIEGE') candidates=candidates.filter(c=>c.kind==='castle'&&c.siegeable);
    if(type==='PORT_BLOCKADE') candidates=candidates.filter(c=>c.portIds?.length);
    const available=candidates.filter(c=>(now-(this.lastAt.get(domain+':'+c.id)??-Infinity))>=this.cooldown);
    const target=this.choose(available);
    if(!target) return null;
    const id=stableId(this.seed,this.index++,type);
    const event=Object.freeze({id,type,domain,seed:this.seed,createdAt:now,status:'ACTIVE',
      locationId:domain==='naval'?null:target.id,
      routeId:domain==='naval'?target.id:null,
      position:domain==='naval'?null:target.position,
      route:domain==='naval'?target.waypoints:null,
      portIds:domain==='naval'?target.portIds:[],
    });
    this.active.set(id,event); this.lastAt.set(domain+':'+target.id,now); return event;
  }
  tick(dt, now=this.elapsed+dt) {
    if(!Number.isFinite(dt)||dt<0||!Number.isFinite(now)) throw new TypeError('Tiempo no válido.');
    this.elapsed=now;
    const created=[];
    let steps=0;
    while(this.elapsed>=this.interval && this.active.size<this.maxActive && steps<3) {
      steps++; this.elapsed-=this.interval;
      const domains=['ground','naval','dragon'];
      const domain=domains[Math.floor(this.random()*domains.length)];
      const event=this.emit(domain,now);
      if(event) created.push(event);
      if(!event && domains.every(d=>!this.candidates(d).length)) break;
    }
    return created;
  }
  exportState() { return { seed:this.seed, rngState:this.rngState, interval:this.interval, maxActive:this.maxActive, cooldown:this.cooldown, elapsed:this.elapsed, index:this.index, lastAt:[...this.lastAt], active:[...this.active.values()], locations:[...this.locations.values()], seaRoutes:[...this.seaRoutes.values()] }; }
  restoreState(state) {
    if(!state || !Number.isInteger(state.seed) || !Number.isInteger(state.rngState) || !Array.isArray(state.active) || !Array.isArray(state.lastAt) || !Array.isArray(state.locations) || !Array.isArray(state.seaRoutes)) throw new TypeError('Estado de eventos no válido.');
    this.seed=state.seed>>>0; this.rngState=state.rngState>>>0; this.interval=Math.max(15,Number(state.interval)||90); this.maxActive=Math.max(1,Number(state.maxActive)||12); this.cooldown=Math.max(this.interval,Number(state.cooldown)||240); this.elapsed=Math.max(0,Number(state.elapsed)||0); this.index=Math.max(0,Number(state.index)||0);
    this.lastAt=new Map(state.lastAt); this.active=new Map(state.active.map(e=>[e.id,Object.freeze(e)]));\n    this.locations=new Map(state.locations.map(l=>[l.id,Object.freeze({...l,position:Object.freeze(clone(l.position))})]));\n    this.seaRoutes=new Map(state.seaRoutes.map(r=>[r.id,Object.freeze({...r,waypoints:Object.freeze(r.waypoints.map(p=>Object.freeze(clone(p)))),portIds:Object.freeze([...(r.portIds||[])])})]));\n    return this;
  }
  finish(id) { return this.active.delete(id); }
  snapshot() { return [...this.active.values()]; }
}
