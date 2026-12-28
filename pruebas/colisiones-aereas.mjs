import assert from 'node:assert/strict';
import { Zona } from '../src/mundo/zona.js';
const zona = Object.create(Zona.prototype);
const solid = { x: 0, z: 0, rad: 3, y0: 0, y1: 30 };
zona.obra = { zonasVueloProhibido: [], dentro(x, z, y) { return y < solid.y1 + .2 && y >= solid.y0 - .2 && Math.hypot(x - solid.x, z - solid.z) < solid.rad + .2; }, vueloProhibido(x, z, y, radio, alto) { return this.zonasVueloProhibido.some(v => y + alto > v.y0 && y < v.y1 && Math.hypot(x - v.x, z - v.z) < v.r + radio); } };
const p = { x: -12, y: 12, z: 0 };
zona.mueveAereo(p, 24, 0, 2, 8);
assert.ok(p.x < -5, `el dragón atravesó el sólido: x=${p.x}`);
assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z));
const q = { x: -5.3, y: 12, z: -8 };
zona.mueveAereo(q, 0, 12, 2, 8);
assert.ok(q.z > 0, `el dragón no pudo continuar junto al obstáculo: z=${q.z}`);
console.log('Colisiones aéreas: obstáculo sólido y deslizamiento verificados.');

const zonaInterior = Object.create(Zona.prototype);
zonaInterior.obra = { dentro() { return false; }, vueloProhibido(x, z, y, radio, alto) { return y + alto > 0 && y < 24 && Math.hypot(x, z) < 18 + radio; } };
assert.equal(zonaInterior.bloqueadoAereo({ x: 0, y: 8, z: 0 }, 3, 7), true, 'el volumen interior debe estar prohibido aunque no haya collider');
assert.equal(zonaInterior.bloqueadoAereo({ x: 30, y: 8, z: 0 }, 3, 7), false, 'el exterior del volumen debe seguir disponible');
console.log('Volúmenes semánticos no-fly: interior bloqueado y exterior libre.');
