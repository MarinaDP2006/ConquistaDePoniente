import assert from 'node:assert/strict';

const store = new Map();
let bloqueaEscritura = false;
globalThis.localStorage = {
  getItem: key => store.get(key) ?? null,
  setItem: (key, value) => {
    if (bloqueaEscritura) throw new Error('QuotaExceededError');
    store.set(key, String(value));
  },
  removeItem: key => store.delete(key),
};

const { partidas, guarda, carga, borra, libre } = await import('../src/cliente/nucleo/guardado.js');

const estado = {
  casa: 'stark',
  persona: 'jon',
  zona: 'invernalia',
  pos: null,
  recursos: { oro: 260, comida: 420, materiales: 360, influencia: 340, tropas: 2400 },
  abiertos: ['invernalia'],
  visitados: ['invernalia'],
  hablados: [],
  hechos: { anda: true, 'n-prologo': 2 },
  seguida: 'prologo',
  rival: null,
  vida: 100,
  aguante: 87,
  tiempo: 125.5,
};

assert.equal(guarda('r1', estado), true, 'guarda un estado válido');
assert.equal(partidas().length, 1, 'enumera la ranura válida');
assert.deepEqual(carga('r1'), estado, 'recupera el estado íntegro');
const recuperada = carga('r1');
recuperada.recursos.oro = 0;
assert.equal(carga('r1').recursos.oro, 260, 'la carga no comparte referencias mutables');

assert.equal(guarda('r2', { ...estado, persona: 'rhaenyra' }), false, 'rechaza persona que no pertenece a la casa');
assert.equal(guarda('r2', { ...estado, zona: 'lugar-inexistente' }), false, 'rechaza zonas desconocidas');
assert.equal(guarda('r2', { ...estado, recursos: { ...estado.recursos, oro: Infinity } }), false, 'rechaza recursos no finitos');
assert.equal(guarda('__proto__', estado), false, 'rechaza identificadores de ranura no permitidos');

const raw = JSON.parse(store.get('poniente.partidas'));
raw.r2 = { v: 1, fecha: Date.now(), mini: null, estado: { casa: 'stark', persona: 'rhaenyra', zona: 'invernalia' } };
store.set('poniente.partidas', JSON.stringify(raw));
assert.equal(partidas().length, 1, 'omite partidas corruptas al enumerar');
assert.equal(carga('r2'), null, 'no carga partidas corruptas');

store.set('poniente.partidas', '{json roto');
assert.equal(partidas().length, 0, 'tolera almacenamiento con JSON inválido');
assert.equal(libre(), 'r1', 'recupera ranuras libres ante datos dañados');

store.set('poniente.partidas', JSON.stringify({ r1: { v: 1, fecha: Date.now(), mini: null, estado } }));
assert.equal(borra('r1'), true, 'borra una ranura válida');
assert.equal(carga('r1'), null, 'la ranura borrada deja de cargarse');

bloqueaEscritura = true;
assert.equal(guarda('r1', estado), false, 'informa del almacenamiento bloqueado o lleno');
assert.equal(borra('r1'), false, 'informa si no puede borrar por error de almacenamiento');

console.log('Guardado: 16 comprobaciones correctas.');
