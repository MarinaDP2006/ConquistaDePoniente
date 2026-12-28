import assert from 'node:assert/strict';
import {
  WORLD, mapToWorld, worldToMap, chunkAtWorld, chunkId,
} from '../src/mapa/mundo-vuelo.js';
import { ISLAS, NODOS } from '../src/mapa/geografia.js';
import { LUGARES } from '../src/mundo/lugares.js';
import {
  landRegionAtMapPoint, seaNameAtMapPoint, terrainHeightAtWorld, buildTerrainChunk, TerrainStreamer,
} from '../src/mapa/mundo-terreno.js';

const invernalia = mapToWorld(440, 560, 0);
assert.ok(landRegionAtMapPoint(440, 560), 'Invernalia debe pertenecer a tierra');
assert.equal(landRegionAtMapPoint(237, 1090), 'hierro', 'Pyke debe quedar dentro de las Islas del Hierro');
assert.equal(landRegionAtMapPoint(776, 1262), 'rocadragon', 'Rocadragón debe conservar su condición insular');
assert.equal(seaNameAtMapPoint(90, 1420), 'Mar del Ocaso', 'el mar occidental debe conservar su nombre');
for (const [region, x, y] of ISLAS) assert.equal(landRegionAtMapPoint(x, y), region, 'isla cartográfica ' + region + ' debe tener territorio');
for (const node of NODOS) {
  const point = mapToWorld(node.x, node.y, 0), roundTrip = worldToMap(point);
  assert.ok(Math.abs(roundTrip.x - node.x) < 1e-8 && Math.abs(roundTrip.y - node.y) < 1e-8, 'coordenadas de ' + node.nombre + ' deben conservarse');
}
assert.ok(Number.isFinite(terrainHeightAtWorld(invernalia.x, invernalia.z)), 'el terreno de Invernalia debe tener altura');
for (const node of NODOS.filter(n => n.zona && LUGARES[n.id])) {
  const p = mapToWorld(node.x, node.y, 0), local = LUGARES[node.id].alt(0, 0);
  assert.ok(Math.abs(terrainHeightAtWorld(p.x, p.z) - local) < 1e-8, 'el terreno global debe encajar con la base del landmark ' + node.id);
}
const mar = mapToWorld(0, 1000, 0);
assert.equal(terrainHeightAtWorld(mar.x, mar.z), null, 'el punto oceánico no debe generar tierra');

const { ficha, DISTANCIAS } = await import('../src/mundo/hitos.js');
for (const node of NODOS.filter(n => n.zona)) assert.ok(ficha(node.id), 'falta landmark para ' + node.id);
const invernaliaFicha = ficha('invernalia');
assert.equal(invernaliaFicha.id, 'invernalia', 'el catálogo expone Invernalia como landmark');
assert.deepEqual(invernaliaFicha.distancias, DISTANCIAS, 'los landmarks comparten umbrales LOD');
assert.equal(ficha('lugar-inexistente'), undefined, 'el catálogo rechaza IDs de landmark desconocidos');

const chunk = buildTerrainChunk(-1, -4, { segments: 32 });
assert.equal(chunk.getAttribute('position').count, 33 * 33);
assert.ok(chunk.index.count > 0, 'el chunk debe contener triángulos de terreno');
assert.ok(chunk.boundingSphere.radius > 0, 'el chunk debe tener bounds para culling');
chunk.dispose();

const center = chunkAtWorld(invernalia.x, invernalia.z);
const priorityStreamer = new TerrainStreamer({ radius: 2, segments: 8 });
const firstChunk = priorityStreamer.update(invernalia, { budget: 1 });
assert.ok(firstChunk.includes(chunkId(center.x, center.z)), 'el primer chunk generado debe rodear al jugador');
priorityStreamer.dispose();

const streamer = new TerrainStreamer({ radius: 1, segments: 16 });
assert.equal(streamer.isClearToLand(invernalia.x, terrainHeightAtWorld(invernalia.x, invernalia.z) + 4, invernalia.z), false, 'el aterrizaje espera a que el landmark cercano esté cargado');
const hydro = streamer.root.getObjectByName('Hidrografia_Poniente');
assert.ok(hydro && hydro.children.length >= 10, 'el mundo incluye ríos y lagos cartográficos');
const roads = streamer.root.getObjectByName('Caminos_Poniente');
assert.ok(roads && roads.children.length >= 6, 'el mundo incluye la red de caminos cartográficos');
let loaded = [];
for (let i = 0; i < 5; i++) loaded = streamer.update(invernalia);
assert.equal(loaded.length, 9, 'se carga la ventana 3x3 alrededor del dragón sin bloquear un solo frame');
const loadedAgain = streamer.update(invernalia);
assert.deepEqual(new Set(loadedAgain), new Set(loaded), 'no duplica chunks en el mismo sector');
let next = [];
for (let i = 0; i < 3; i++) next = streamer.update({ x: invernalia.x + WORLD.chunkSize * 2, z: invernalia.z });
assert.equal(next.length, 9, 'mantiene una ventana 3x3 tras desplazarse');
assert.ok(streamer.loaded.size === 9, 'descarga chunks fuera de la ventana');
streamer.dispose();

console.log('Mundo-terreno: geografía, altura, geometría y streaming correctos.');
