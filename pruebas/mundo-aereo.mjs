import test from 'node:test';
import assert from 'node:assert/strict';
import { NODOS } from '../src/mapa/geografia.js';
import {
  aCoordenadaMundo, aCoordenadaMapa, sectorDe, idSector,
  puntosDeInteresAereos, validaMundoAereo, regionesEn,
} from '../src/mapa/mundo-aereo.js';

test('la cartografía aérea conserva todos los nodos existentes', () => {
  assert.equal(puntosDeInteresAereos().length, NODOS.length);
  assert.deepEqual(validaMundoAereo(), []);
});

test('la conversión de coordenadas es reversible', () => {
  const mundo = aCoordenadaMundo(440, 560, 72);
  assert.deepEqual(aCoordenadaMapa(mundo), { x: 440, y: 560 });
  assert.equal(mundo.y, 72);
});

test('los sectores son estables y deterministas', () => {
  assert.deepEqual(sectorDe(0, -60), { x: 0, y: 0 });
  assert.equal(idSector(10, 10), idSector(10, 10));
  assert.notEqual(idSector(10, 10), idSector(600, 1200));
});

test('las regiones interiores no devuelven identificadores desconocidos', () => {
  for (const id of regionesEn(440, 560)) assert.ok(['norte', 'rios', 'valle', 'occidente', 'corona', 'tormentas', 'dominio', 'dorne', 'hierro'].includes(id));
});
