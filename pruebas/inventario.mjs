import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
assert.equal(new Set(personajes.map(id=>JSON.stringify(FICHAS[id].cuerpo))).size,27,'cada personaje tiene una configuración corporal y facial propia');
assert.equal(new Set(personajes.map(id=>FICHAS[id].viste)).size,27,'cada personaje tiene una definición de vestimenta canónica propia');
const blasones={
  targaryen:['data-charge="dragon-tricefalo"'],
  stark:['data-charge="huargo-corriendo"'],
  lannister:['data-charge="leon-rampante"'],
  baratheon:['data-charge="venado-rampante"'],
  tyrell:['data-charge="rosa-dorada"'],
  martell:['data-charge="sol-atravesado-por-lanza"'],
  greyjoy:['data-charge="kraken"'],
  arryn:['data-charge="halcon-y-luna-creciente"'],
  tully:['data-charge="trucha-sobre-ondas"'],
};
for(const [casa,marcas] of Object.entries(blasones)){
  const svg=await readFile(new URL('../src/cliente/public/blasones/'+casa+'.svg',import.meta.url),'utf8');
  assert.ok(svg.startsWith('<svg'),casa+' tiene un SVG válido');
  for(const marca of marcas) assert.ok(svg.includes(marca),casa+' contiene su carga heráldica '+marca);
}
const generador=await readFile(new URL('../herramientas/blasones.mjs',import.meta.url),'utf8');
assert.ok(generador.includes("raiz(cuello(), 34") && generador.includes("raiz(cuello(), -30") && generador.includes("raiz(cuello(), 12"),'el blasón Targaryen compone tres cabezas');
assert.ok(generador.includes('LOBO_CORRIENDO()'),'el blasón Stark usa un huargo vectorial en carrera');
assert.ok(generador.includes('VENADO_RAMPANTE') && !generador.includes('stagPassant'),'el Baratheon usa un venado rampante, no passant');
assert.ok(generador.includes('TRUCHA()') && !generador.includes("carga('salmon'"),'el Tully usa una trucha original');
assert.ok(generador.includes('luna creciente') && generador.includes('halcon-y-luna-creciente'),'el Arryn combina halcón y luna creciente');


console.log('Inventario: 9 casas, 27 personajes individualizados con voz, 31 nodos, 26 zonas 3D y 9 blasones con cargas canónicas.');
