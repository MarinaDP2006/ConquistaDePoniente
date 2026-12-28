import assert from 'node:assert/strict';
import { Zona } from '../src/mundo/zona.js';

// Pruebas geométricas sin cargar una escena WebGL.
const zona = Object.create(Zona.prototype);
zona.obra = {
  cerca: () => [{ x: 0, z: 0, hx: .5, hz: 2, c: 1, s: 0, y0: 0, y1: 4, r: 2.1 }],
};
const p = { x: -3, y: 0, z: 0 };
zona.mueve(p, 6, 0, .36, 1.7);
assert.ok(p.x <= -.85, `el actor atravesó la pared: x=${p.x}`);
assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z));

// Deslizamiento paralelo: una pared no debe bloquear el eje tangencial.
const q = { x: -.86, y: 0, z: -3 };
zona.mueve(q, .04, 5, .36, 1.7);
assert.ok(q.x <= -.84, `el actor penetró la pared: x=${q.x}`);
assert.ok(q.z > 1, `el actor no pudo deslizarse junto a la pared: z=${q.z}`);

console.log('Colisiones barridas: pared, no tunneling y deslizamiento correctos.');
