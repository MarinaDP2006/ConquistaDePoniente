/**
 * Adaptador entre los anclajes visuales Roost de src/dragones/guarida.js
 * y el contrato plano que consume la IA del servidor.
 *
 * No importa Three.js ni inventa posiciones canónicas. Los puntos de entrada,
 * aterrizaje y descanso proceden directamente de la escena. La patrulla se
 * genera alrededor del centro real de esa guarida, dentro de su territorio.
 */
const point = p => p && ['x','y','z'].every(k => Number.isFinite(p[k]));
const plain = p => ({x:p.x,y:p.y,z:p.z});

export function toServerDragonRoost(visual, {region=''}={}) {
  if(!visual || typeof visual.homeRoostId!=='string' || !visual.homeRoostId.trim()) {
    throw new TypeError('La guarida visual necesita homeRoostId.');
  }
  if(typeof visual.dragon!=='string' || !visual.dragon.trim()) throw new TypeError('La guarida necesita un dragón asignado.');
  if(!point(visual.centro) || !point(visual.umbral) || !point(visual.cama) || !point(visual.plataforma?.p)) {
    throw new TypeError('La guarida visual no contiene centro, umbral, cama y plataforma XYZ válidos.');
  }
  const territory=Number.isFinite(visual.territoryRadius)?visual.territoryRadius:0;
  if(territory<10) throw new RangeError('El territorio de la guarida es demasiado pequeño para una patrulla.');
  const radius=Math.max(12,Math.min(territory*.45,80));
  const altitude=Math.max(24,Number(visual.medidas?.alto)||0)*1.6;
  const patrol=Array.from({length:4},(_,i)=>{
    const a=i*Math.PI/2;
    return {x:visual.centro.x+Math.cos(a)*radius,y:visual.centro.y+altitude,z:visual.centro.z+Math.sin(a)*radius};
  });
  return Object.freeze({
    id:visual.homeRoostId,
    region:String(region||''),
    home:plain(visual.cama),
    entrance:Object.freeze([plain(visual.umbral)]),
    landing:Object.freeze([plain(visual.plataforma.p)]),
    patrol:Object.freeze(patrol),
    rest:Object.freeze([plain(visual.cama)]),
    noFlyRadius:0,
  });
}

export function registerVisualDragonRoost(simulation, visual, options={}) {
  if(!simulation || typeof simulation.registerRoost!=='function') throw new TypeError('WorldSimulation no válido.');
  const roost=toServerDragonRoost(visual,options);
  simulation.registerRoost(roost);
  if(options.spawn!==false) {
    simulation.registerDragon({
      id:options.dragonId||visual.dragon,
      roostId:roost.id,
      seed:options.seed??1,
      now:options.now??0,
    });
  }
  return roost;
}
