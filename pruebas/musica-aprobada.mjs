import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const audio = readFileSync(new URL('../src/cliente/nucleo/audio.js', import.meta.url), 'utf8');
const principal = readFileSync(new URL('../src/cliente/principal.js', import.meta.url), 'utf8');
const casas = readFileSync(new URL('../src/cliente/datos/casas.js', import.meta.url), 'utf8');

const pistas = [
  ['Arryn_Donde_reinan_las_alturas.mp3', "arryn: '/music/Arryn_Donde_reinan_las_alturas.mp3'"],
  ['Tully_El_juramento_de_las_aguas.mp3', "tully: '/music/Tully_El_juramento_de_las_aguas.mp3'"],
];
for (const [archivo, referencia] of pistas) {
  const ruta = new URL('../src/cliente/public/music/' + archivo, import.meta.url);
  assert.ok(statSync(ruta).size > 1_000_000, archivo + ': MP3 incompleto o vacío');
  assert.ok(audio.includes(referencia), archivo + ': el reproductor no lo tiene conectado');
}
assert.ok(audio.includes("new Audio('/music/the-crown-realm-track-2.mp3')"), 'La portada debe reservar el tema 2 exacto');
assert.ok(principal.includes('musicaPortada') && principal.includes('else void musicaPortada()'), 'La portada no llama a su pista propia');
for (const titulo of [
  'El legado del dragón', 'El invierno no olvida', 'El precio del oro',
  'La furia de la tormenta', 'Bajo la rosa dorada', 'El sol nunca se arrodilla',
  'Nacidos del hierro y el mar', 'Donde reinan las alturas', 'El juramento de las aguas',
]) assert.ok(casas.includes(titulo), 'Falta el título musical: ' + titulo);

console.log('Música: Arryn y Tully están empaquetadas y conectadas; la portada conserva el tema 2 exacto; los nueve títulos están registrados.');
