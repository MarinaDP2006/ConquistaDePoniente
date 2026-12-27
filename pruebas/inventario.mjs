import assert from 'node:assert/strict';
import { CASAS } from '../src/cliente/datos/casas.js';
import { FICHAS } from '../src/personajes/fichas.js';
import { VOCES } from '../src/cliente/datos/voces.js';
import { NODOS } from '../src/mapa/geografia.js';
import { LUGARES } from '../src/mundo/lugares.js';

const casas=Object.keys(CASAS), personajes=Object.keys(FICHAS), voces=Object.keys(VOCES);
assert.equal(casas.length,9,'hay nueve casas');
assert.equal(personajes.length,27,'hay 27 fichas jugables');
assert.equal(voces.length,27,'hay 27 perfiles de voz');
for(const id of personajes){
  assert.ok(VOCES[id],id+' tiene voz y diálogo propio');
  assert.ok(CASAS[FICHAS[id].casa]?.orden.includes(id),id+' pertenece a su casa');
}
assert.equal(NODOS.length,31,'el mapa contiene 31 localizaciones');
const jugables=NODOS.filter(n=>n.zona);
assert.equal(jugables.length,26,'hay 26 nodos de zona 3D jugable');
assert.equal(Object.keys(LUGARES).length,26,'hay 26 definiciones de zonas 3D');
for(const n of jugables){
  assert.ok(LUGARES[n.id],n.id+' tiene geometría 3D');
  assert.ok(LUGARES[n.id].casa,n.id+' tiene casa local');
  assert.equal(LUGARES[n.id].gente.length,2,n.id+' define dos puntos para NPC');
}
for(const id of Object.keys(LUGARES)) assert.ok(jugables.some(n=>n.id===id),id+' corresponde a un nodo jugable del mapa');
assert.ok(NODOS.filter(n=>!n.zona).every(n=>!LUGARES[n.id]),'los cinco nodos no jugables no prometen zona 3D');

console.log('Inventario/canon estructural: 26 comprobaciones correctas (9 casas, 27 personajes y voces, 31 nodos, 26 zonas).');
