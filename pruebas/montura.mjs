import assert from 'node:assert/strict';
import { estadoMontura } from '../src/dragones/estado-montura.js';
assert.equal(estadoMontura({ lleva: null, desmontando: false }), 'libre');
assert.equal(estadoMontura({ lleva: {}, modo: 'vuela', desmontando: false }), 'montado');
assert.equal(estadoMontura({ lleva: {}, modo: 'baja', desmontando: false }), 'montado');
assert.equal(estadoMontura({ lleva: {}, modo: 'posado', desmontando: false }), 'montado', 'aterrizar conserva al jinete en la silla');
assert.equal(estadoMontura({ lleva: {}, modo: 'posado', desmontando: true }), 'desmontando', 'solo la orden expresa inicia el descenso');
console.log('Montura: aterrizar, permanecer montado y desmontar son estados separados.');
