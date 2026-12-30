import assert from 'node:assert/strict';
import { apartaDeLaVista, debeLlevarEscolta, formacionEscolta } from '../src/mundo/escolta.js';
import { CASAS } from '../src/cliente/datos/casas.js';

for (const [casa, datos] of Object.entries(CASAS)) {
  for (const id of datos.orden) assert.equal(debeLlevarEscolta(id, casa === 'targaryen' ? { transporte: 'dragon' } : {}), casa !== 'targaryen', casa + '/' + id);
  assert.equal(debeLlevarEscolta('guardia-' + casa, { soldado: true }), false, casa + ' guardia');
  assert.equal(debeLlevarEscolta('capitan-' + casa, { soldado: true }), false, casa + ' capitán');
}
for (const [id, ficha, esperado] of [
  ['daenerys', { soldado: false, transporte: 'dragon' }, false],
  ['tyrion', { soldado: false }, true],
  ['guardia-stark', { soldado: true }, false],
  ['soldado-prueba', {}, false],
]) assert.equal(debeLlevarEscolta(id, ficha), esperado, id);
for (const rumbo of [0, Math.PI / 2, Math.PI, -Math.PI / 2, .73]) {
  const x = 120, z = -45, escolta = formacionEscolta(x, z, rumbo);
  assert.equal(escolta.length, 2);
  const fx = Math.sin(rumbo), fz = Math.cos(rumbo), rx = Math.cos(rumbo), rz = -Math.sin(rumbo);
  const mx = (escolta[0].x + escolta[1].x) / 2, mz = (escolta[0].z + escolta[1].z) / 2;
  assert.ok(Math.abs(mx - (x - fx * 2.8)) < 1e-9);
  assert.ok(Math.abs(mz - (z - fz * 2.8)) < 1e-9);
  const lateral = (escolta[1].x - escolta[0].x) * rx + (escolta[1].z - escolta[0].z) * rz;
  assert.ok(Math.abs(lateral - 2.5) < 1e-9);
}
// Mire hacia donde mire la cámara, nadie se queda en medio, y quien ya no estorba no se mueve.
for (let yaw = -3; yaw < 3.2; yaw += .3) for (let rumbo = -3; rumbo < 3.2; rumbo += .3) for (const h of formacionEscolta(5, -8, rumbo, 1.8, .9)) {
  const x = h.x, z = h.z, o = apartaDeLaVista(h, { x: 5, z: -8 }, yaw, h.lado), dx = o.x - 5, dz = o.z + 8;
  assert.ok(Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) > 1.59, 'tapa: cámara ' + yaw + ', rumbo ' + rumbo);
  assert.ok(Math.abs((o.x - x) * Math.sin(yaw) + (o.z - z) * Math.cos(yaw)) < 1e-9, 'solo se aparta de lado');
}
console.log('Escolta: dos guardias para cada personaje no soldado; ninguno para soldados ni para quien monta dragón; formación simétrica.');
