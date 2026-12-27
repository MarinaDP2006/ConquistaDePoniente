import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { NODOS } from '../src/mapa/geografia.js';
import { calculaRuta } from '../src/mapa/rutas.js';

const nodo=id=>NODOS.find(n=>n.id===id);
const nombres=new Set(NODOS.map(n=>n.nombre));
for(const nombre of ['Invernalia','Castillo Negro y el Muro','Pyke','Nido de Águilas','Aguasdulces','Harrenhal','Roca Casterly','Desembarco del Rey','Rocadragón','Altojardín','Bastión de Tormentas','Lanza del Sol']) assert.ok(nombres.has(nombre),'el mapa incluye '+nombre);
const mapaFuente=await readFile(new URL('../src/mapa/mapa.js',import.meta.url),'utf8');
assert.ok(mapaFuente.includes("['Foso Cailin'") && mapaFuente.includes("['El Cuello'"),'el mapa etiqueta Foso Cailin y El Cuello según la geografía de los libros');
const invernalia=nodo('invernalia'), desembarco=nodo('desembarco');
const tierra=calculaRuta(invernalia,desembarco,'caballo');
assert.ok(tierra.length>2,'la ruta terrestre sigue varios tramos de caminos');
assert.deepEqual(tierra[0],[invernalia.x,invernalia.y],'la ruta comienza en el origen');
assert.deepEqual(tierra.at(-1),[desembarco.x,desembarco.y],'la ruta termina en el destino');
assert.ok(tierra.some(([x,y])=>Math.hypot(x-invernalia.x,y-invernalia.y)>30),'la ruta contiene nodos intermedios y no un atajo recto');

const pyke=nodo('pyke'), rocadragon=nodo('rocadragon');
const mar=calculaRuta(pyke,rocadragon,'barco');
assert.ok(mar.length>2,'la ruta marítima recorre la red de navegación');
assert.deepEqual(mar[0],[pyke.x,pyke.y]);
assert.deepEqual(mar.at(-1),[rocadragon.x,rocadragon.y]);

const dragon=calculaRuta(invernalia,desembarco,'dragon');
assert.equal(dragon.length,3,'el vuelo directo solo está permitido al dragón');
assert.deepEqual(calculaRuta(invernalia,desembarco,'caballo').slice(0,1),[[invernalia.x,invernalia.y]]);
assert.deepEqual(calculaRuta(invernalia,pyke,'caballo'),[],'no inventa un camino terrestre a una isla sin carretera');
assert.deepEqual(calculaRuta(null,desembarco,'barco'),[],'rechaza un origen ausente');
assert.deepEqual(calculaRuta(invernalia,desembarco,'teletransporte'),[],'rechaza transportes no definidos');

console.log('Mapa/rutas/geografía: 14 comprobaciones correctas.');
