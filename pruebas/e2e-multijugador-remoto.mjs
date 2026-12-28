import assert from 'node:assert/strict';

const base = (process.env.E2E_BASE_URL || 'https://conquista-de-poniente.onrender.com').replace(/\/$/, '');
const wsUrl = base.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:') + '/ws';
const timeoutMs = 12000;
const sockets = [];

function waitFor(socket, predicate, label, timeout = timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.removeEventListener('message', onMessage);
      reject(new Error(`Tiempo agotado esperando ${label}`));
    }, timeout);
    const onMessage = event => {
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (!predicate(message)) return;
      clearTimeout(timer);
      socket.removeEventListener('message', onMessage);
      resolve(message);
    };
    socket.addEventListener('message', onMessage);
    socket.addEventListener('error', () => {
      clearTimeout(timer);
      socket.removeEventListener('message', onMessage);
      reject(new Error(`Error WebSocket mientras esperaba ${label}`));
    }, { once: true });
  });
}

async function connect() {
  const socket = new WebSocket(wsUrl);
  sockets.push(socket);
  const connected = await waitFor(socket, m => m.type === 'connected' || m.type === 'error', 'conexión WebSocket');
  assert.equal(connected.type, 'connected', 'el servidor debe aceptar la conexión');
  return socket;
}

async function sendAndWait(socket, payload, expectedType, label) {
  const pending = waitFor(socket, m => m.type === expectedType || m.type === 'error', label);
  socket.send(JSON.stringify(payload));
  const result = await pending;
  assert.equal(result.type, expectedType, result.message || `respuesta inesperada al ejecutar ${label}`);
  return result;
}

try {
  assert.ok(typeof WebSocket === 'function', 'Node debe proporcionar WebSocket nativo (Node 22)');
  const healthResponse = await fetch(base + '/healthz', { signal: AbortSignal.timeout(timeoutMs) });
  assert.equal(healthResponse.status, 200, 'health check debe responder 200');
  const health = await healthResponse.json();
  assert.equal(health.ok, true, 'health check debe indicar ok');
  assert.equal(health.maxRooms, 50);
  assert.equal(health.maxPlayersPerRoom, 32);

  const host = await connect();
  const guest = await connect();
  const suffix = Date.now().toString(36).slice(-6);
  const created = await sendAndWait(host, {
    type: 'room:create', name: 'E2E-' + suffix, house: 'stark'
  }, 'room:joined', 'crear sala remota');
  assert.match(created.code, /^[A-F0-9]{6}$/);

  const joined = await sendAndWait(guest, {
    type: 'room:join', code: created.code, name: 'Prueba-' + suffix, house: 'tully'
  }, 'room:joined', 'unir segundo cliente');
  assert.equal(joined.code, created.code);

  const roomsResponse = await fetch(base + '/api/rooms', { signal: AbortSignal.timeout(timeoutMs) });
  assert.equal(roomsResponse.status, 200);
  const rooms = await roomsResponse.json();
  const room = rooms.rooms.find(item => item.code === created.code);
  assert.ok(room, 'la sala creada debe aparecer en el listado público');
  assert.equal(room.players, 2, 'la sala debe mostrar a ambos clientes');

  const movement = waitFor(guest, m => m.type === 'player:state', 'replicación de movimiento');
  host.send(JSON.stringify({
    type: 'player:state', zone: 'invernalia',
    position: { x: 18, y: 4, z: -9 }, heading: 1.25, mode: 'foot'
  }));
  const replicated = await movement;
  assert.equal(replicated.zone, 'invernalia');
  assert.deepEqual(replicated.position, { x: 18, y: 4, z: -9 });
  assert.equal(replicated.mode, 'foot');

  console.log(JSON.stringify({
    ok: true,
    base,
    region: health.region,
    room: created.code,
    players: room.players,
    movementReplication: 'ok'
  }, null, 2));
} finally {
  for (const socket of sockets) {
    try { socket.close(); } catch {}
  }
}
