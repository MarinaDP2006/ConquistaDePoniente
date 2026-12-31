import assert from 'node:assert/strict';
import * as THREE from 'three';
import { validaPiloto } from '../src/mapa/mundo-volable.js';
import { DRAGONES } from '../src/dragones/dragon.js';
import {
  WORLD, DRAGON_HANDLING, mapToWorld, worldToMap, regionAtMapPoint, chunkAtWorld,
  visibleChunkIds, createFlightState, stepDragonFlight, canLandAt,
} from '../src/mapa/mundo-vuelo.js';

const world = mapToWorld(440, 560, 120);
const map = worldToMap(world);
assert.ok(Math.abs(map.x - 440) < 1e-9);
assert.ok(Math.abs(map.y - 560) < 1e-9);
assert.equal(world.y, 120);
const muro = mapToWorld(530, 300, 0), dorne = mapToWorld(610, 1726, 0);
assert.ok(muro.z < dorne.z, 'el eje Z crece hacia el sur: el Muro queda al norte de Dorne');
assert.equal(regionAtMapPoint(440, 560), 'norte');
assert.equal(regionAtMapPoint(-100, -100), null);
assert.deepEqual(chunkAtWorld(0, 0), { x: 0, z: 0 });
assert.equal(visibleChunkIds({ x: 0, z: 0 }, 1).length, 9);
assert.ok(WORLD.chunkSize > 0);

for (const dragon of ['drogon', 'syrax', 'caraxes']) {
  const state = createFlightState({ x: 0, y: 120, z: 0 });
  for (let i = 0; i < 120; i++) stepDragonFlight(state, { forward: 1, turn: 0.2, climb: 0.25 }, dragon, 1 / 60, () => 0);
  assert.ok(Number.isFinite(state.position.x) && Number.isFinite(state.position.y) && Number.isFinite(state.position.z));
  assert.ok(state.position.y > 2);
}
assert.notDeepEqual(DRAGON_HANDLING.drogon, DRAGON_HANDLING.syrax, 'Drogon y Syrax tienen manejo diferenciado');
assert.notDeepEqual(DRAGON_HANDLING.syrax, DRAGON_HANDLING.caraxes, 'Syrax y Caraxes tienen manejo diferenciado');
assert.notDeepEqual(DRAGON_HANDLING.drogon, DRAGON_HANDLING.caraxes, 'Drogon y Caraxes tienen manejo diferenciado');
assert.deepEqual(Object.keys(DRAGONES).sort(), ['caraxes', 'drogon', 'syrax'], 'el modelo contiene únicamente los tres dragones definitivos');
assert.equal(DRAGONES.syrax.jinete, 'rhaenyra');
assert.equal(DRAGONES.syrax.voz, 'clara', 'Syrax conserva la voz propia del modelo de origen');
assert.equal(DRAGONES.syrax.habilidad.id, 'guarda', 'Syrax conserva la habilidad Guardiana del modelo de origen');
assert.equal(DRAGONES.drogon.voz, 'grave');
assert.equal(DRAGONES.caraxes.voz, 'silbo');
assert.notEqual(DRAGONES.drogon.habilidad.id, DRAGONES.syrax.habilidad.id);
assert.notEqual(DRAGONES.syrax.habilidad.id, DRAGONES.caraxes.habilidad.id);
assert.equal(canLandAt({ x: 0, y: 4, z: 0 }, () => 0, 0, true), true);
assert.equal(canLandAt({ x: 0, y: 40, z: 0 }, () => 0, 0, true), false);
assert.equal(canLandAt({ x: 0, y: 4, z: 0 }, () => 0, 0.8, true), false);
assert.equal(canLandAt({ x: 0, y: 4, z: 0 }, () => 0, 0, true, 2, 0, () => false), false, 'no aterriza dentro de un landmark o edificio');
assert.equal(canLandAt({ x: 0, y: 4, z: 0 }, () => 0, 0, true, 80, 0), false, 'no aterriza con demasiada velocidad horizontal');
assert.equal(canLandAt({ x: 0, y: 4, z: 0 }, () => 0, 0, true, 2, 12), false, 'no aterriza con descenso demasiado rápido');

const normal = createFlightState({ x: 0, y: 120, z: 0 });
const boost = createFlightState({ x: 0, y: 120, z: 0 });
for (let i = 0; i < 120; i++) {
  stepDragonFlight(normal, { forward: 1 }, 'drogon', 1 / 60, () => 0);
  stepDragonFlight(boost, { forward: 1, boost: 1 }, 'drogon', 1 / 60, () => 0);
}
assert.ok(Math.hypot(boost.velocity.x, boost.velocity.z) > Math.hypot(normal.velocity.x, normal.velocity.z), 'el impulso aumenta la velocidad máxima');

const hz30 = createFlightState({ x: 0, y: 120, z: 0 });
const hz60 = createFlightState({ x: 0, y: 120, z: 0 });
for (let i = 0; i < 30; i++) stepDragonFlight(hz30, { forward: 1, turn: .2, climb: .1 }, 'caraxes', 1 / 30, () => 0);
for (let i = 0; i < 60; i++) stepDragonFlight(hz60, { forward: 1, turn: .2, climb: .1 }, 'caraxes', 1 / 60, () => 0);
assert.ok(Math.abs(hz30.position.x - hz60.position.x) < 1, 'el vuelo mantiene comportamiento similar a 30 y 60 FPS');
assert.ok(Math.abs(hz30.position.z - hz60.position.z) < 1, 'la distancia recorrida no depende de la frecuencia de actualización');

for (const [dragonId, riderId] of [['drogon', 'arya'], ['syrax', 'oberyn'], ['caraxes', 'yara']]) {
  assert.equal(validaPiloto(riderId), riderId, `${riderId} puede llevar las riendas de ${dragonId}`);
}
assert.throws(() => validaPiloto(''), /identificador del personaje/, 'el piloto debe estar identificado');
assert.deepEqual(Object.keys(DRAGON_HANDLING).sort(), ['caraxes', 'drogon', 'syrax'], 'el roster final contiene únicamente Drogon, Syrax y Caraxes');
assert.equal(DRAGONES.syrax.jinete, 'rhaenyra', 'se conserva el jinete canónico como dato de lore, no como bloqueo de control');
// La escena Three.js real se valida en navegador; Node prueba aquí la física y el contrato de montura.

// Recorrido continuo de distancia comparable al eje norte-sur de Poniente, sin teletransporte.
const norte = mapToWorld(530, 300, 0);
const travesia = createFlightState({ ...norte, y: 100, heading: 0 });
const chunkInicial = chunkAtWorld(travesia.position.x, travesia.position.z);
for (let i = 0; i < 33000; i++) stepDragonFlight(travesia, { forward: 1 }, 'drogon', 1 / 60, () => 0);
const destino = worldToMap(travesia.position);
const chunkFinal = chunkAtWorld(travesia.position.x, travesia.position.z);
assert.ok(destino.y > 1650 && destino.y < 1800, 'el vuelo continuo cubre del Norte hasta Dorne');
assert.notDeepEqual(chunkFinal, chunkInicial, 'la travesía cruza múltiples chunks sin reiniciar la posición');

// Travesía independiente entre dos territorios insulares: Pyke -> Tarth.
// La posición solo cambia mediante la física; no hay salto ni teletransporte.
const pyke = mapToWorld(237, 1090, 0);
const tarth = mapToWorld(850, 1466, 0);
const islandDx = tarth.x - pyke.x, islandDz = tarth.z - pyke.z;
const islandDistance = Math.hypot(islandDx, islandDz);
const islandHeading = Math.atan2(islandDx, islandDz);
const islandFlight = createFlightState({ x: pyke.x, y: 180, z: pyke.z, heading: islandHeading });
const islandStart = { ...islandFlight.position };
const islandSteps = Math.ceil(islandDistance / DRAGON_HANDLING.syrax.maxSpeed * 60) + 360;
for (let i = 0; i < islandSteps; i++) stepDragonFlight(islandFlight, { forward: 1 }, 'syrax', 1 / 60, () => 0);
const islandRemaining = Math.hypot(tarth.x - islandFlight.position.x, tarth.z - islandFlight.position.z);
assert.ok(Math.hypot(islandFlight.position.x - islandStart.x, islandFlight.position.z - islandStart.z) > islandDistance * .95, 'el vuelo recorre físicamente la distancia entre islas');
assert.ok(islandRemaining < 2500, 'Syrax alcanza la zona de Tarth sin teletransporte');
assert.notDeepEqual(chunkAtWorld(islandFlight.position.x, islandFlight.position.z), chunkAtWorld(islandStart.x, islandStart.z), 'el vuelo insular atraviesa varios chunks');

{ // cambia altura por velocidad: el picado acelera y la remontada frena
  const v = c => { const s = createFlightState({ x: 0, y: 3000, z: 0, heading: 0 }); for (let i = 0; i < 480; i++) stepDragonFlight(s, { forward: .5, climb: c }, 'drogon', 1 / 60, () => 0); return Math.hypot(s.velocity.x, s.velocity.z); };
  assert.ok(v(-1) > v(0) * 1.2, 'en picado se gana velocidad'); assert.ok(v(1) < v(0) * .95, 'al remontar se gasta');
}
console.log('Mundo-vuelo: conversiones, regiones, chunks, vuelo, aterrizaje y pilotaje libre por cualquier personaje correctos.');
