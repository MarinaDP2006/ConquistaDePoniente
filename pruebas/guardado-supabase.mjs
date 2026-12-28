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

process.env.SUPABASE_URL = 'https://supabase.mock.test';
process.env.SUPABASE_SECRET_KEY = 'test-secret-key';
const profiles = new Map();
const saves = new Map();
const dir = await mkdtemp(join(tmpdir(), 'poniente-supabase-'));
const server = createServer({ saveDir: dir, staticDir: join(dir, 'dist') });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const nativeFetch = globalThis.fetch;

globalThis.fetch = async (input, options={}) => {
  const url = new URL(input, base);
  if (url.origin === 'https://supabase.mock.test') {
    assert.equal(options.headers?.apikey, 'test-secret-key', 'la clave solo se envía en la petición servidor-servidor');
    assert.equal(options.headers?.authorization, undefined, 'no se filtra la clave como bearer en la API');
    const body = options.body ? JSON.parse(options.body) : null;
    if (url.pathname.endsWith('/player_profiles') && options.method === 'POST') {
      profiles.set(body.token_hash, body);
      return new Response(null, { status: 204 });
    }
    if (url.pathname.endsWith('/player_saves') && options.method === 'POST') {
      saves.set(body.token_hash, body);
      return new Response(null, { status: 204 });
    }
    if (url.pathname.endsWith('/player_saves') && (!options.method || options.method === 'GET')) {
      const hash = url.searchParams.get('token_hash')?.replace(/^eq\./, '');
      const row = saves.get(hash);
      return Response.json(row ? [{ version: row.version, payload: row.payload, updated_at: row.updated_at }] : []);
    }
    throw new Error('Ruta Supabase inesperada: ' + url.pathname);
  }
  return nativeFetch(url, options);
};
globalThis.location = { origin: base };
globalThis.localStorage = new MemoryStorage();

try {
  const guardado = await import('../src/cliente/nucleo/guardado.js');
  const estado = { casa: 'stark', persona: 'jon', zona: 'invernalia', recursos: { oro: 20 } };
  assert.equal(guardado.guarda('r1', estado, null), true);
  assert.equal(await guardado.sincronizaRemoto(), true);

  const token = localStorage.getItem('poniente.remote.token');
  assert.match(token, /^[a-f0-9]{64}$/);
  const hash = [...profiles.keys()][0];
  assert.equal(hash.length, 64);
  assert.notEqual(hash, token, 'la base de datos no almacena el token bearer original');
  assert.equal(saves.get(hash).payload.partidas.r1.estado.persona, 'jon');

  globalThis.localStorage = new MemoryStorage();
  localStorage.setItem('poniente.remote.token', token);
  assert.equal(await guardado.sincronizaRemoto(), true);
  assert.equal(guardado.carga('r1').zona, 'invernalia');

  const otherSession = await nativeFetch(base + '/api/session', { method: 'POST' }).then(r => r.json());
  const isolated = await nativeFetch(base + '/api/save', { headers: { authorization: 'Bearer ' + otherSession.token } });
  assert.equal(isolated.status, 404, 'un token distinto no puede recuperar la partida ajena');

  guardado.borra('r1');
  await new Promise(resolve => setTimeout(resolve, 40));
  assert.equal(Object.keys(saves.get(hash).payload.partidas).length, 0, 'el borrado se sincroniza como estado vacío');

  console.log('Supabase saves: creación, hash del token, persistencia, recuperación, aislamiento y borrado: correcto.');
} finally {
  globalThis.fetch = nativeFetch;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SECRET_KEY;
  await new Promise(resolve => server.close(resolve));
  await rm(dir, { recursive: true, force: true });
}
