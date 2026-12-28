import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from '../servidor/index.mjs';

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
  clear() { this.values.clear(); }
}
const dir = await mkdtemp(join(tmpdir(), 'poniente-save-'));
const server = createServer({ saveDir: dir, staticDir: join(dir, 'dist') });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const nativeFetch = globalThis.fetch;
globalThis.fetch = (url, options) => nativeFetch(new URL(url, base), options);
globalThis.location = { origin: base };
globalThis.localStorage = new MemoryStorage();

try {
  const guardado = await import('../src/cliente/nucleo/guardado.js');
  const estado = { casa: 'stark', persona: 'jon', zona: 'invernalia', recursos: { oro: 20 } };
  assert.equal(guardado.guarda('r1', estado, null), true);
  assert.equal(await guardado.sincronizaRemoto(), true);
  const token = localStorage.getItem('poniente.remote.token');
  assert.match(token, /^[a-f0-9]{64}$/);
  const remote = await nativeFetch(base + '/api/save', { headers: { authorization: 'Bearer ' + token } }).then(r => r.json());
  assert.equal(remote.estado.partidas.r1.estado.persona, 'jon');

  globalThis.localStorage = new MemoryStorage();
  localStorage.setItem('poniente.remote.token', token);
  assert.equal(await guardado.sincronizaRemoto(), true);
  assert.equal(guardado.carga('r1').zona, 'invernalia');
  assert.equal(guardado.partidas().length, 1);

  assert.equal(await guardado.borra('r1'), true, 'el borrado espera a que el servidor confirme la sincronización');
  const empty = await nativeFetch(base + '/api/save', { headers: { authorization: 'Bearer ' + token } }).then(r => r.json());
  assert.equal(Object.keys(empty.estado.partidas).length, 0);
  console.log('Guardado remoto: creación de sesión, subida, recuperación en almacenamiento nuevo y borrado: correcto.');
} finally {
  globalThis.fetch = nativeFetch;
  await new Promise(resolve => server.close(resolve));
  await rm(dir, { recursive: true, force: true });
}
