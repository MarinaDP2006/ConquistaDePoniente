/**
 * Capa de runtime para el mundo explorable y el vuelo continuo.
 * No renderiza ni crea terreno: define coordenadas, regiones, chunks y dinámica
 * de vuelo para que el renderer Three.js consuma un único contrato.
 */
import { REGIONES, NODOS } from './geografia.js';

export const WORLD = Object.freeze({
  mapWidth: 1000,
  mapDepth: 1960,
  metersPerMapUnit: 100,
  chunkSize: 16000,
  streamRadius: 1,
  minAltitude: 2,
  maxAltitude: 12000,
});

export const DRAGON_HANDLING = Object.freeze(Object.defineProperty({
  // Parámetros iniciales de jugabilidad, no medidas canónicas.
  drogon: Object.freeze({ acceleration: 34, maxSpeed: 260, turnRate: 0.72, climbRate: 62, drag: 0.22, bank: 0.58 }),
  caraxes: Object.freeze({ acceleration: 43, maxSpeed: 285, turnRate: 1.02, climbRate: 78, drag: 0.19, bank: 0.82 }),
  syrax: Object.freeze({ acceleration: 38, maxSpeed: 252, turnRate: 0.9, climbRate: 64, drag: 0.22, bank: 0.72 }),
}, 'canibal', { value: Object.freeze({ acceleration: 36, maxSpeed: 275, turnRate: 0.62, climbRate: 66, drag: 0.2, bank: 0.5 }) /* salvaje: no está en el reparto hasta que se le gana */ }));

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const finite = v => Number.isFinite(v) ? v : 0;

export function mapToWorld(mapX, mapY, altitude = 0) {
  const s = WORLD.metersPerMapUnit;
  return { x: (finite(mapX) - WORLD.mapWidth / 2) * s, y: finite(altitude), z: (finite(mapY) - WORLD.mapDepth / 2) * s };
}

export function worldToMap(position) {
  const s = WORLD.metersPerMapUnit;
  return { x: position.x / s + WORLD.mapWidth / 2, y: position.z / s + WORLD.mapDepth / 2 };
}

function insidePolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    const crosses = ((yi > y) !== (yj > y)) &&
      (x < (xj - xi) * (y - yi) / ((yj - yi) || Number.EPSILON) + xi);
    if (crosses) inside = !inside;
  }
  return inside;
}

export function regionAtMapPoint(x, y) {
  // La primera región que contiene el punto es la región política del mapa.
  for (const [id, region] of Object.entries(REGIONES)) {
    if (region.p?.length >= 3 && insidePolygon(x, y, region.p)) return id;
  }
  return null; // mar, islas no regionalizadas o zonas sin dato: no inventar dueño.
}

export function locationById(id) {
  return NODOS.find(node => node.id === id) ?? null;
}

export function chunkAtWorld(x, z) {
  const size = WORLD.chunkSize;
  return { x: Math.floor(x / size), z: Math.floor(z / size) };
}

export function chunkId(cx, cz) {
  return `poniente:${cx}:${cz}`;
}

export function visibleChunkIds(position, radius = WORLD.streamRadius) {
  const center = chunkAtWorld(position.x, position.z);
  const ids = [];
  for (let z = center.z - radius; z <= center.z + radius; z++) {
    for (let x = center.x - radius; x <= center.x + radius; x++) ids.push(chunkId(x, z));
  }
  return ids;
}

export function createFlightState({ x, y = 120, z, heading = 0, speed = 0 } = {}) {
  return {
    position: { x: finite(x), y: Math.max(WORLD.minAltitude, finite(y)), z: finite(z) },
    velocity: { x: Math.sin(heading) * speed, y: 0, z: Math.cos(heading) * speed },
    heading: finite(heading),
    bank: 0,
    pitch: 0,
    yawRate: 0,
    grounded: false,
  };
}

/**
 * Avanza un estado de vuelo. input: {forward, turn, climb, brake, boost, roll}, valores -1..1.
 * La velocidad gira con el cuerpo: lo que va de lado se agarra al aire y vuelve al morro, sin perder marcha.
 * terrainHeight(x,z) debe devolver altura de suelo en metros o null si aún no
 * está cargado. Delta se limita y subdivide para evitar saltos por pérdida de FPS.
 */
export function stepDragonFlight(state, input, dragon = 'drogon', deltaSeconds = 1 / 60, terrainHeight = () => 0) {
  const profile = DRAGON_HANDLING[dragon] ?? DRAGON_HANDLING.drogon;
  const dt = clamp(finite(deltaSeconds), 0, 0.1);
  if (!dt) return state;
  const steps = Math.max(1, Math.ceil(dt / (1 / 60)));
  const h = dt / steps;
  const controls = {
    forward: clamp(finite(input?.forward), -1, 1),
    turn: clamp(finite(input?.turn), -1, 1),
    climb: clamp(finite(input?.climb), -1, 1),
    brake: clamp(finite(input?.brake), 0, 1),
    boost: clamp(finite(input?.boost), 0, 1),
    roll: clamp(finite(input?.roll), -1, 1),
  };
  for (let i = 0; i < steps; i++) {
    state.yawRate = finite(state.yawRate) + (controls.turn * profile.turnRate - finite(state.yawRate)) * (1 - Math.exp(-3.4 * h)); // tarda en entrar en la curva y en salir de ella: pesa toneladas
    state.heading += state.yawRate * h;
    const sin = Math.sin(state.heading), cos = Math.cos(state.heading);
    let along = state.velocity.x * sin + state.velocity.z * cos, side = state.velocity.x * cos - state.velocity.z * sin;
    const targetSpeed = controls.forward >= 0
      ? controls.forward * profile.maxSpeed * (1 + controls.boost * 0.3) * (1 - controls.brake * 0.82)
      : controls.forward * profile.maxSpeed * 0.35;
    const grip = side * Math.exp(-2.8 * h);
    along = (along < 0 ? -1 : 1) * Math.sqrt(along * along + side * side - grip * grip);
    side = grip;
    // lo ganado en un picado se conserva un buen rato: se sale de él planeando, no frenando en seco
    const sobra = along > targetSpeed && targetSpeed > 0 && !controls.brake;
    const response = 1 - Math.exp(-profile.acceleration / Math.max(1, profile.maxSpeed) * (sobra ? 2 : 5) * h);
    along += (targetSpeed - along) * response;
    // cambia altura por velocidad: en picado gana, y al remontar la gasta
    along += (state.velocity.y < 0 ? -.95 * clamp(2 - along / (profile.maxSpeed * .95), 0, 1) : sobra ? -.8 : -.4) * state.velocity.y * h * clamp(along / 40, 0, 1);
    state.velocity.x = sin * along + cos * side;
    state.velocity.z = cos * along - sin * side;
    state.velocity.y += (controls.climb * profile.climbRate * (controls.climb > 0 ? clamp(.8 + Math.abs(along) / profile.maxSpeed * .45, .85, 1.5) : 1.15) - state.velocity.y) * (1 - Math.exp(-2.2 * h));
    const damping = Math.exp(-profile.drag * h);
    // La resistencia actúa al soltar el avance o frenar; con impulso sostenido
    // el dragón puede alcanzar su velocidad de crucero configurada.
    if (controls.forward <= 0 || controls.brake > 0) {
      state.velocity.x *= damping;
      state.velocity.z *= damping;
    }
    state.position.x += state.velocity.x * h;
    state.position.y += state.velocity.y * h;
    state.position.z += state.velocity.z * h;
    const ground = terrainHeight(state.position.x, state.position.z);
    if (Number.isFinite(ground)) {
      const floor = ground + WORLD.minAltitude;
      if (state.position.y <= floor) {
        state.position.y = floor;
        state.velocity.y = Math.max(0, state.velocity.y);
        state.grounded = true;
      } else state.grounded = false;
    }
    state.position.y = clamp(state.position.y, WORLD.minAltitude, WORLD.maxAltitude);
    state.bank += (clamp(-state.yawRate / profile.turnRate * profile.bank * 1.35 + controls.roll, -1.3, 1.3) - state.bank) * (1 - Math.exp(-3.6 * h));
    // Subiendo casi parado no se pone en vertical: levanta el pecho y bate más.
    const lean = Math.atan2(state.velocity.y, Math.max(34, Math.abs(along)));
    state.pitch = finite(state.pitch) + (clamp(lean, -.95, .8) - finite(state.pitch)) * (1 - Math.exp(-4 * h));
  }
  return state;
}

export function canLandAt(position, terrainHeight, slopeRadians = 0, clearance = true, horizontalSpeed = 0, verticalSpeed = 0, isClear = () => true) {
  const ground = terrainHeight?.(position.x, position.z);
  return clearance && isClear(position) && Number.isFinite(ground) &&
    position.y - ground <= 8 && position.y >= ground + WORLD.minAltitude &&
    Math.abs(slopeRadians) <= 0.22 && horizontalSpeed <= 18 && Math.abs(verticalSpeed) <= 8;
}
