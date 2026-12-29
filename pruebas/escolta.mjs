import assert from 'node:assert/strict';
import { debeLlevarEscolta, formacionEscolta } from '../src/mundo/escolta.js';
import { CASAS } from '../src/cliente/datos/casas.js';

for (const [casa, datos] of Object.entries(CASAS)) {
  for (const id of datos.orden) assert.equal(debeLlevarEscolta(id, {}), true, casa + '/' + id);
  assert.equal(debeLlevarEscolta('guardia-' + casa, { soldado: true }), false, casa + ' guardia');
  assert.equal(debeLlevarEscolta('capitan-' + casa, { soldado: true }), false, casa + ' capitán');
}

for (const [id, ficha, esperado] of [
  ['daenerys', { soldado: false }, true],
  ['jaime', { soldado: false }, true],
  ['guardia-stark', { soldado: true }, false],
  ['capitan-lannister', { soldado: true }, false],
  ['soldado-prueba', {}, false],
]) assert.equal(debeLlevarEscolta(id, ficha), esperado, id);

for (const rumbo of [0, Math.PI / 2, Math.PI, -Math.PI / 2, .73]) {
  const x = 120, z = -45, escolta = formacionEscolta(x, z, rumbo);
  assert.equal(escolta.length, 2, 'deben existir exactamente dos escoltas');
  const fx = Math.sin(rumbo), fz = Math.cos(rumbo), rx = Math.cos(rumbo), rz = -Math.sin(rumbo);
  const mx = (escolta[0].x + escolta[1].x) / 2, mz = (escolta[0].z + escolta[1].z) / 2;
  assert.ok(Math.abs(mx - (x - fx * 2.8)) < 1e-9, 'centro detrás del personaje');
  assert.ok(Math.abs(mz - (z - fz * 2.8)) < 1e-9, 'centro detrás del personaje');
  const lateral = (escolta[1].x - escolta[0].x) * rx + (escolta[1].z - escolta[0].z) * rz;
  assert.ok(Math.abs(lateral - 2.5) < 1e-9, 'formación simétrica a ambos lados');
}
console.log('Escolta: personajes no soldados llevan dos guardias; soldados ninguno; formación estable en cuatro rumbos y diagonales.');
