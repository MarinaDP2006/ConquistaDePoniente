import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const lee = p => readFile(new URL('../' + p, import.meta.url), 'utf8');
const [
  principal, campo, vuelo, servidor, vite, menu, persona,
  hueste, naves, monturas, gente, paseantes, hud, paquete
] = await Promise.all([
  'src/cliente/principal.js',
  'src/cliente/escenas/campo.js',
  'src/cliente/escenas/vuelo.js',
  'servidor/index.mjs',
  'vite.config.js',
  'src/cliente/pantallas/portada.js',
  'src/personajes/persona.js',
  'src/mundo/hueste.js',
  'src/mundo/naves.js',
  'src/mundo/monturas.js',
  'src/mundo/gente.js',
  'src/mundo/paseantes.js',
  'src/cliente/pantallas/hud.js',
  'package.json'
].map(lee));

for (const [file, text] of [
  ['principal.js', principal],
  ['campo.js', campo],
  ['vuelo.js', vuelo],
  ['servidor/index.mjs', servidor],
  ['vite.config.js', vite]
]) {
  assert.doesNotMatch(text, /multiplayer|multijugador|remoteSnapshot|WebSocket|room:create|room:join|player:state/i,
    `No debe quedar infraestructura multijugador en ${file}`);
}
assert.doesNotMatch(servidor, /server\.on\(['"]upgrade['"]/,
  'el servidor individual no acepta conexiones WebSocket');
assert.doesNotMatch(paquete, /prueba:[^"\n]*multijugador|multijugador/i,
  'package.json no conserva tareas de multijugador');
assert.ok(paquete.includes('"prueba:individual"'), 'CI tiene una suite de modo individual');

const acciones = [...menu.matchAll(/op\('([^']+)'/g)].map(m => m[1]);
assert.deepEqual(acciones, ['jugar', 'cargar', 'ajustes', 'creditos', 'salir'],
  'el menú contiene exactamente las cinco opciones acordadas');
for (const label of ['Jugar', 'Cargar Partida', 'Ajustes', 'Créditos', 'Salir', 'Play', 'Load Game', 'Settings', 'Credits', 'Exit']) {
  assert.ok(menu.includes(label), `falta la etiqueta de menú ${label}`);
}
assert.match(principal, /E\.estado\.casa !== 'targaryen'/,
  'solo Targaryen pueden iniciar el vuelo con dragón');
assert.match(campo, /creaTransporte\(this, this\.j\.p\.x, this\.j\.p\.z, this\.j\.rumbo\)/,
  'las casas no Targaryen reciben transporte terrestre o naval');
assert.match(monturas, /class MonturaCaballo/);
assert.match(monturas, /class MonturaBarco/);
assert.match(monturas, /Acércate a la costa o a un puerto para desembarcar/,
  'el desembarco solo es posible junto a costa o puerto');
assert.match(monturas, /pulsada\('adelante'\)/,
  'las monturas responden a las entradas del jugador');
assert.match(hueste, /export const SOLDADOS_POR_EJERCITO = 100/);
assert.match(hueste, /tr: SOLDADOS_POR_EJERCITO/);
assert.match(hueste, /lin: SOLDADOS_POR_EJERCITO/);
assert.match(naves, /export const SOLDADOS_EMBARCADOS = 10/);
assert.match(naves, /new Multitud\(h, SOLDADOS_EMBARCADOS\)/);

assert.doesNotMatch(persona, /this\.voz|di\(seg\)|mouthFunnel',\s*this\.voz/,
  'los personajes no tienen voz ni sincronización de labios');
assert.match(persona, /const habla = 0/);
assert.match(persona, /const hb = 0/);
const antesDeDialogo = gente.slice(0, gente.indexOf('  habla(k) {'));
assert.doesNotMatch(antesDeDialogo, /this\.ui\.dice\s*\(/,
  'los guardias y grupos no lanzan subtítulos automáticos por proximidad');
const avancePaseantes = paseantes.slice(paseantes.indexOf('  avanza(dt) {'), paseantes.indexOf('  cerca(p) {'));
assert.doesNotMatch(avancePaseantes, /saluda\s*\(/,
  'los peatones no saludan con texto automáticamente al acercarse');
assert.match(paseantes, /usa: \(\) => this\.saluda\(q\)/,
  'el diálogo de peatones se abre mediante la acción Interactuar');
assert.match(hud, /this\.nombres\.style\.display = 'none'/,
  'no hay nombres flotantes de personajes al acercarse');



// No puede salir ninguna voz de personaje, dragón o combatiente por ninguna ruta.
const [audio, dialogo, companero, dragon, encargo, combate, escenaVuelo] = await Promise.all([
  'src/cliente/nucleo/audio.js','src/cliente/pantallas/dialogo.js','src/dragones/companero.js',
  'src/dragones/dragon.js','src/cliente/escenas/encargo.js','src/mundo/combate.js','src/cliente/escenas/vuelo.js'
].map(lee));
assert.doesNotMatch(audio, /function garganta|murmullo\s*\(/,
  'el motor de audio no contiene un generador de voz');
assert.match(audio, /musicaPortada/);
assert.match(audio, /the-crown-realm-track-2\.mp3/,
  'la portada carga el tema 2 elegido, sin sustituirlo por otra melodía');
assert.doesNotMatch(dialogo, /murmullo|persona\?\.di\?\./,
  'el diálogo presenta texto y gestos, nunca voz ni sincronía labial');
for (const source of [companero, encargo, escenaVuelo, combate]) {
  assert.doesNotMatch(source, /(?:son\.(?:duele|aviso|grito|ruge|voz|gruñe)|son\?\.(?:duele|aviso|grito|ruge|voz|gruñe)|this\.son\?\.(?:duele|aviso|grito|ruge|voz|gruñe))\s*\(/,
    'ningún sistema de personaje reproduce voces');
}
assert.doesNotMatch(dragon, /voz:\s*'(?:grave|clara|silbo)'/,
  'los perfiles de dragón no contienen pistas vocales');

// Recorre toda la carpeta src: impide que una llamada vocal se esconda en otra escena.
const srcRoot = new URL('../src/', import.meta.url);
async function recorre(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes:true })) {
    const child = new URL(encodeURIComponent(entry.name) + (entry.isDirectory() ? '/' : ''), dir);
    if (entry.isDirectory()) out.push(...await recorre(child));
    else if (/\.(?:js|mjs)$/.test(entry.name)) out.push(child);
  }
  return out;
}
for (const url of await recorre(srcRoot)) {
  const source = await readFile(url, 'utf8');
  assert.doesNotMatch(source, /murmullo\s*\(|function garganta\s*\(/,
    'no debe existir síntesis de voz');
  assert.doesNotMatch(source, /(?:son\.(?:duele|aviso|grito|ruge|voz|gruñe)|son\?\.(?:duele|aviso|grito|ruge|voz|gruñe)|this\.son\?\.(?:duele|aviso|grito|ruge|voz|gruñe))\s*\(/,
    'no debe haber llamadas vocales');
}

console.log('Modo individual: menú de cinco acciones, sin WebSocket, dragones Targaryen, caballo/barco, 100 soldados por ejército, 10 tripulantes y NPCs mudos hasta interactuar.');
