/**
 * Escena de vuelo libre sobre el mapa global. La cámara y el input pertenecen
 * al cliente; esta clase concentra terreno, dragón, física y telemetría.
 */
import * as THREE from 'three';
import { Dragon, DRAGONES } from '../dragones/dragon.js';
import { racha } from '../efectos/temporal.js';
import { locationById, mapToWorld, worldToMap, createFlightState, stepDragonFlight, canLandAt, DRAGON_HANDLING } from './mundo-vuelo.js';
import { TerrainStreamer, terrainHeightAtWorld, landRegionAtMapPoint, seaNameAtMapPoint } from './mundo-terreno.js';

const clamp = THREE.MathUtils.clamp;
const groundAt = (x, z) => terrainHeightAtWorld(x, z) ?? -4;

/** Valida el identificador del personaje que pilota; el canon del dragón no limita el control del jugador. */
export function validaPiloto(riderId) {
  if (typeof riderId !== 'string' || !riderId.trim()) throw new Error('MundoVolable necesita el identificador del personaje que lleva las riendas');
  return riderId;
}

export class MundoVolable {
  constructor({ scene, dragonId = 'drogon', riderId = null, startLocation = 'rocadragon', heading = 0, streamRadius = 1, terrainSegments = 64, dragon = null } = {}) {
    if (!scene?.isScene) throw new TypeError('MundoVolable necesita una THREE.Scene');
    if (!DRAGON_HANDLING[dragonId] || !DRAGONES[dragonId]) throw new RangeError('Dragón no reconocido: ' + dragonId);
    validaPiloto(riderId);
    const node = locationById(startLocation);
    if (!node) throw new RangeError('Lugar inicial no reconocido: ' + startLocation);
    this.scene = scene;
    this.dragonId = dragonId;
    this.streamer = new TerrainStreamer({ radius: streamRadius, segments: terrainSegments });
    this.scene.add(this.streamer.root);
    this.dragon = dragon ?? new Dragon(dragonId, { detalle: .8 });
    this.dragon.raiz.name = 'Dragon_Jugador_' + dragonId;
    this.dragon.raiz.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.scene.add(this.dragon.raiz);
    const start = mapToWorld(node.x, node.y, 0);
    const altitude = (terrainHeightAtWorld(start.x, start.z) ?? 0) + 85;
    this.state = createFlightState({ ...start, y: altitude, heading });
    this.controls = { forward: 0, turn: 0, climb: 0, brake: 0, boost: 0 };
    this.elapsed = 0;
    // Evita un pico de CPU al montar: el terreno se precarga progresivamente.
    this.streamer.update(this.state.position, { budget: 1 });
    this.syncDragon();
  }
  setControls(next = {}) {
    this.controls = {
      forward: clamp(Number(next.forward) || 0, -1, 1),
      turn: clamp(Number(next.turn) || 0, -1, 1),
      climb: clamp(Number(next.climb) || 0, -1, 1),
      brake: clamp(Number(next.brake) || 0, 0, 1),
      boost: clamp(Number(next.boost) || 0, 0, 1),
      roll: clamp(Number(next.roll) || 0, -1, 1),
    };
  }
  syncDragon() {
    const { position, heading, bank, pitch } = this.state;
    this.dragon.raiz.position.set(position.x, position.y + (this.flota ?? 0), position.z);
    this.dragon.raiz.rotation.set(-pitch, heading, bank, 'YXZ');
    this.dragon.raiz.updateMatrixWorld(true);
  }
  update(deltaSeconds) {
    const dt = clamp(Number(deltaSeconds) || 0, 0, .1);
    if (!dt) return this.telemetry();
    this.elapsed += dt;
    stepDragonFlight(this.state, this.controls, this.dragonId, dt, groundAt);
    // Un chunk por frame mantiene acotado el trabajo de generación del mundo.
    this.streamer.update(this.state.position, { budget: 1, ms: 4 }); // a tandas: entero eran tres cuadros perdidos
    // con temporal el aire zarandea: alabea, y a ratos lo levanta o lo hunde
    { const k = Math.max(0, racha.value - 1.15) * (1 - (this.dragon.pose ?? 0)), t = this.elapsed, s = this.state; if (k > 0) { s.bank += k * dt * (.5 * Math.sin(t * 1.9) + .35 * Math.sin(t * 4.3 + 1)); s.velocity.y += k * dt * (9 * Math.sin(t * 1.3 + 2) + 7 * Math.sin(t * 3.1)); } }
    // recién salido de un picado, sube con lo que trae puesto: alas tendidas y ni un aletazo hasta que se le acaba
    const lleva = Math.hypot(this.state.velocity.x, this.state.velocity.z), trae = lleva > 45 && lleva > 1.15 * Math.max(0, this.controls.forward) * (DRAGON_HANDLING[this.dragonId] ?? DRAGON_HANDLING.drogon).maxSpeed * (1 + .3 * (this.controls.boost ?? 0));
    this.dragon.batir = THREE.MathUtils.damp(this.dragon.batir, trae && this.controls.brake < .5 ? .2 : this.state.velocity.y > 5 ? 1.6 : this.state.velocity.y < -10 ? .2 : this.controls.boost > .5 ? 1.3 : Math.hypot(this.state.velocity.x, this.state.velocity.z) < 25 ? 1.5 : .8, 2.2, dt);
    this.dragon.freno = THREE.MathUtils.damp(this.dragon.freno ?? 0, this.controls.brake > .5 ? 1 : 0, 2.4, dt);
    this.dragon.anima(dt);
    // aleteando sube y planeando se deja caer: la cámara no, y así se le nota el peso
    this.flota = THREE.MathUtils.damp(this.flota ?? 0, ((this.dragon.amp ?? .5) - .5) * 4.4 * (1 - (this.dragon.pose ?? 0)), .9, dt);
    this.syncDragon();
    return this.telemetry();
  }
  slopeAt(x, z) {
    const d = 3, h = groundAt(x, z);
    if (!Number.isFinite(h)) return Infinity;
    const dx = (groundAt(x + d, z) - groundAt(x - d, z)) / (2 * d);
    const dz = (groundAt(x, z + d) - groundAt(x, z - d)) / (2 * d);
    return Math.atan(Math.hypot(dx, dz));
  }
  canLand(clearance = true) {
    const p = this.state.position;
    const horizontalSpeed = Math.hypot(this.state.velocity.x, this.state.velocity.z);
    return canLandAt(p, terrainHeightAtWorld, this.slopeAt(p.x, p.z), clearance, horizontalSpeed, this.state.velocity.y, point => this.streamer.isClearToLand(point.x, point.y, point.z));
  }
  telemetry() {
    const map = worldToMap(this.state.position);
    return {
      dragon: this.dragonId,
      position: { ...this.state.position },
      map,
      heading: this.state.heading,
      speed: Math.hypot(this.state.velocity.x, this.state.velocity.y, this.state.velocity.z),
      altitudeAGL: this.state.position.y - groundAt(this.state.position.x, this.state.position.z),
      region: map.y < 296 && landRegionAtMapPoint(map.x, map.y) ? 'mas-alla-del-muro' : (landRegionAtMapPoint(map.x, map.y) ?? seaNameAtMapPoint(map.x, map.y) ?? 'mar-abierto'),
      chunksLoaded: this.streamer.loaded.size,
      chunksPending: this.streamer.pending.length,
      landmarksLoaded: this.streamer.landmarks.size,
      landmarksPending: this.streamer.landmarkPending.size,
      landmarkIds: [...this.streamer.landmarks.keys()],
      grounded: this.state.grounded,
    };
  }
  dispose() {
    this.dragon.raiz.removeFromParent();
    const geometries = new Set(), materials = new Set();
    this.dragon.raiz.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      for (const material of (Array.isArray(object.material) ? object.material : object.material ? [object.material] : [])) materials.add(material);
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    this.streamer.dispose();
  }
}
