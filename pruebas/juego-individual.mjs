import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const lee = p => readFile(new URL('../' + p, import.meta.url), 'utf8');
const [
  principal, campo, vuelo, servidor, vite, menu, dialogo, paseantes, combate,
  monturas, hueste, naves, gente, hud, paquete, workflow
] = await Promise.all([
  'src/cliente/principal.js','src/cliente/escenas/campo.js','src/cliente/escenas/vuelo.js',
  'servidor/index.mjs','vite.config.js','src/cliente/pantallas/portada.js',
  'src/cliente/pantallas/dialogo.js','src/mundo/paseantes.js','src/mundo/combate.js',
  'src/mundo/monturas.js','src/mundo/hueste.js','src/mundo/naves.js','src/mundo/gente.js','src/cliente/pantallas/hud.js','package.json',
  '.github/workflows/validacion-vuelo-mundo-pc.yml'
].map(lee));

for (const [file, text] of [
  ['principal.js', principal], ['campo.js', campo], ['vuelo.js', vuelo],
  ['servidor/index.mjs', servidor], ['vite.config.js', vite]
]) {
  assert.doesNotMatch(text, /multiplayer|multijugador|remoteSnapshot|WebSocket|\/ws|room:create|room:join|player:state/i,
    `No debe quedar multijugador en ${file}`);
}
assert.doesNotMatch(servidor, /server\.on\(['"]upgrade['"]/,
  'el servidor individual no acepta upgrades WebSocket');
assert.doesNotMatch(paquete, /prueba:[^"\n]*multijugador|multijugador/i,
  'package.json no debe conservar tareas multijugador');
assert.doesNotMatch(workflow, /multijugador|prueba:multijugador/i,
  'CI no debe ejecutar suites de multijugador');

const acciones = [...menu.matchAll(/op\('([^']+)'/g)].map(m => m[1]);
assert.deepEqual(acciones, ['jugar','cargar','ajustes','creditos','salir'],
  'el menú inicial tiene exactamente cinco entradas y en el orden solicitado');
for (const label of ['Jugar','Cargar Partida','Ajustes','Créditos','Salir','Play','Load Game','Settings','Credits','Exit']) {
  assert.ok(menu.includes(label), `falta la etiqueta de menú ${label}`);
}
assert.match(principal, /E\.estado\.casa !== 'targaryen'/,
  'el vuelo global debe reservarse a la casa Targaryen');
assert.match(principal, /Los dragones son exclusivos de la casa Targaryen/,
  'los demás linajes deben recibir una explicación clara');
assert.match(principal, /!\['caballo','barco'\]\.includes\(m\.tipo\)/,
  'los caballos y barcos pueden continuar el viaje entre zonas por el mapa');
assert.match(monturas, /class MonturaCaballo/);
assert.match(monturas, /class MonturaBarco/);
assert.match(monturas, /Acércate a la costa o a un puerto para desembarcar/,
  'un barco no permite desembarcar en mar abierto');
assert.match(monturas, /pulsada\('adelante'\)/, 'los transportes se controlan con las entradas del jugador');
assert.match(hueste, /export const SOLDADOS_POR_EJERCITO = 100/);
assert.match(hueste, /tr: SOLDADOS_POR_EJERCITO/);
assert.match(hueste, /lin: SOLDADOS_POR_EJERCITO/);
assert.match(naves, /export const SOLDADOS_EMBARCADOS = 10/);
assert.equal((naves.match(/new Multitud\(h, SOLDADOS_EMBARCADOS\)/g) ?? []).length, 1,
  'cada barco crea una sola tripulación de diez NPC');
assert.doesNotMatch(naves, /new Multitud\(h, 10\)/,
  'no se crea un segundo grupo de diez soldados en cubierta');
const huesteNaval = await lee('src/mundo/hueste.js');
assert.match(huesteNaval, /\[\[a\.rem, c\], \[b\.rem, c\]\]/,
  'el combate naval reutiliza la misma tripulación de diez soldados, sin duplicarla');
assert.doesNotMatch(huesteNaval, /new Multitud\(h, 2\)/,
  'no se crean soldados extra durante el abordaje');

for (const [file, text] of [
  ['principal.js',principal],['dialogo.js',dialogo],['paseantes.js',paseantes]
]) {
  assert.doesNotMatch(text, /murmullo\s*\(/, `${file} no reproduce voz de personaje`);
}
assert.doesNotMatch(principal, /murmullo|oidos\s*=\s*new Set/,
  'no debe haber saludo ni subtítulo automático por proximidad');
const tramoAntesDeInteractuar = gente.slice(0, gente.indexOf('  habla(k) {'));
assert.doesNotMatch(tramoAntesDeInteractuar, /this\.ui\.dice\s*\(/,
  'guardias y grupos no generan subtítulos automáticos por proximidad o combate');
assert.match(hud, /this\.nombres\.style\.display = 'none'/,
  'no aparecen etiquetas flotantes de personajes al acercarse');
assert.doesNotMatch(dialogo, /\.di\s*\(/,
  'el texto de diálogo no mueve la boca con voz simulada');
const persona = await lee('src/personajes/persona.js');
const dragonConfig = await lee('src/dragones/dragon.js');
const audio = await lee('src/cliente/nucleo/audio.js');
assert.match(persona, /di\(\) \{ \/\* Las conversaciones usan texto/,
  'los personajes no hacen lip-sync ni siquiera si otra escena pide di()');
assert.match(persona, /const habla = 0/,
  'la cabeza no anima sílabas ni frases habladas');
assert.doesNotMatch(persona, /this\.vozT|this\.voz\s*=/,
  'Persona no conserva estado de voz para futuras emisiones');
assert.match(persona, /this\.av\.setExpression\('mouthFunnel', 0\)/,
  'la boca permanece inmóvil cuando el texto aparece en diálogo');
assert.match(persona, /const hb = 0/,
  'la mandíbula no se abre con una pista vocal');
assert.doesNotMatch(persona, /di\(seg\) \{ this\.vozT = seg; \}/,
  'no se puede activar sincronización labial de diálogo');
assert.doesNotMatch(combate, /garganta|this\.tono\s*=/,
  'el combate no conserva perfiles de garganta o timbres vocales de personajes');
assert.doesNotMatch(dragonConfig, /\bvoz\s*:/,
  'los dragones no configuran perfiles de voz');
assert.doesNotMatch(audio, /son\.(?:voz|habla|grito|duele|gemido|quejido|murmullo)\s*:/,
  'el motor de audio no expone efectos de voz de personajes');
assert.doesNotMatch(combate, /son\.(grito|aviso|duele)\s*\(/,
  'el combate no reproduce gritos ni quejidos humanos');

const dragon = await lee('src/dragones/companero.js');
const dragonModel = await lee('src/dragones/dragon.js');
assert.match(combate, /garra\(p, rumbo/,
  'Angōs debe disponer de un zarpazo, no de otro ataque de fuego');
assert.match(combate, /obra\.dentro\(x,z,y\)/,
  'el zarpazo debe respetar la línea de visión de las estructuras');
assert.match(dragon, /fase:'aproxima', montado:T/,
  'Angōs tiene estados separados para aproximarse y golpear, montado o libre');
assert.match(dragonModel, /limite = 62/,
  'las partículas de Dracarys deben aceptar una distancia de seguridad');
assert.match(dragon, /acude\(q,dt,sig\)/,
  'Dohaerās ejecuta una aproximación terrestre al jugador');
assert.match(dragon, /abrasa\(q,dt,sig\)/,
  'Dracarys ejecuta un ataque de fuego dirigido');
assert.match(dragon, /if\(o==='Lykirī'[\s\S]*?this\.aCasa\(\)/,
  'Lykirī llama al dragón a su guarida y permite que descanse');
assert.match(monturas, /usaHabilidad\(\) \{ return null; \}/,
  'pulsar habilidad montado a caballo o en barco no provoca errores');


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
const modulos = await recorre(srcRoot);
for (const url of modulos) {
  const source = await readFile(url, 'utf8');
  const nombre = url.pathname;
  assert.doesNotMatch(source, /murmullo\s*\(/, `no debe haber voces de personajes en ${nombre}`);
  assert.doesNotMatch(source, /(?:son|this\.son)\??\.(?:voz|habla|gruñe|grito|duele|gemido|quejido|murmullo)\s*\(/, `no debe haber llamadas vocales de personajes en ${nombre}`);
  if (!nombre.endsWith('/personajes/persona.js')) {
    assert.doesNotMatch(source, /\.di\s*\(/, `no debe haber labios sincronizados con voz en ${nombre}`);
  }
}

console.log('Juego individual: sin salas ni WebSocket; cinco opciones; dragones Targaryen; caballo/barco controlables; 100 soldados por ejército, diez embarcados; sin voces ni saludos automáticos.');
