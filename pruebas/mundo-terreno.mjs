import assert from 'node:assert/strict';
import {
  WORLD, mapToWorld, worldToMap, chunkAtWorld, chunkId,
} from '../src/mapa/mundo-vuelo.js';
import { torrente } from '../src/mapa/cascadas.js';
import { eje, encajona, fondo, PASO } from '../src/mapa/canon.js';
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

// ningún castillo en el fondo de un pozo: alrededor del recinto, el terreno no lo encierra
for (const n of NODOS.filter(n => n.zona)) { const p = mapToWorld(n.x, n.y); let m = 0; for (let i = 0; i < 24; i++) m += (terrainHeightAtWorld(p.x + Math.cos(i * .262) * 420, p.z + Math.sin(i * .262) * 420) ?? -5) / 24; assert.ok(m - (terrainHeightAtWorld(p.x, p.z) ?? 0) < 40, n.nombre + ' no queda hundido entre paredes: ' + Math.round(m)); }
{ const n = NODOS.find(n => n.id === 'nido'), p = mapToWorld(n.x, n.y), l = torrente(p.x + 95, p.z - 150); assert.ok(l && l[0][1] - l.at(-1)[1] > 100, 'las Lágrimas de Alyssa caen junto al Nido'); for (let i = 1; i < l.length; i++) assert.ok(l[i][1] < l[i - 1][1] + 3, 'el agua no sube cuestas'); }

// el paso de la Puerta de la Sangre: encajonado, con sitio para las alas del mayor (56 m) y sin tocar el castillo
for (let v = 480; v <= 1700; v += 20) { const z = PASO.z - v, c = eje(v), h = d => terrainHeightAtWorld(c + d, z), f = fondo(v); for (let d = -34; d <= 34; d += 4) assert.ok(Math.abs(h(d) - f) < 6, `a ${v} m el fondo está despejado: ${d} ${Math.round(h(d) - f)}`); for (const l of [-1, 1]) assert.ok(Math.max(h(l * 100), h(l * 140)) - f > 60, `a ${v} m hay pared`); }
for (let i = 0; i < 24; i++) { const x = PASO.x + Math.cos(i * .262) * 245, z = PASO.z + Math.sin(i * .262) * 245; assert.equal(encajona(x, z, 7), 7, 'el recinto del castillo se queda como estaba'); }

console.log('Mundo-terreno: geografía, altura, geometría y streaming correctos.');
