import assert from 'node:assert/strict';
import { estadoMontura } from '../src/dragones/estado-montura.js';

assert.equal(estadoMontura({ lleva: null, desmontando: false }), 'libre');
assert.equal(estadoMontura({ lleva: {}, modo: 'vuela', desmontando: false }), 'montado');
assert.equal(estadoMontura({ lleva: {}, modo: 'baja', desmontando: false }), 'montado');
assert.equal(estadoMontura({ lleva: {}, modo: 'posado', desmontando: false }), 'montado', 'aterrizar mantiene al jinete en la silla');
assert.equal(estadoMontura({ lleva: {}, modo: 'posado', desmontando: true }), 'desmontando', 'solo la orden explícita inicia la bajada');
assert.equal(estadoMontura({ lleva: null, desmontando: false }), 'libre', 'la bajada termina liberando al jinete');
console.log('Montura: aterrizar conserva al jinete; desmontar requiere orden propia y libera al terminar.');
