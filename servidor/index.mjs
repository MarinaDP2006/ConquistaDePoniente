// Servidor de un jugador: archivos estáticos y guardado personal remoto.
import http from 'node:http';
import crypto from 'node:crypto';
import { readFile, mkdir, rename, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../dist/', import.meta.url)));
const PORT = Number(process.env.PORT || 10000);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_SAVE = 512 * 1024;
const MIME = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.mp3':'audio/mpeg',
  '.webmanifest':'application/manifest+json'
};

const json = (res, status, value) => {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'content-type':'application/json; charset=utf-8',
    'cache-control':'no-store',
    'content-length':Buffer.byteLength(body)
  });
  res.end(body);
};
const readJson = async req => {
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_SAVE) throw Object.assign(new Error('El cuerpo supera el límite permitido.'), { status:413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('JSON no válido.'), { status:400 }); }
};
const bearer = req => /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '')?.[1] || null;
const safeId = () => crypto.randomBytes(32).toString('hex');
const hashSaveToken = token => crypto.createHash('sha256').update(token).digest('hex');

async function supabaseRest(path, { method='GET', body, prefer }={}) {
  const base = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!base || !key) throw new Error('El almacenamiento persistente no está configurado.');
  const response = await fetch(base + '/rest/v1/' + path, {
    method,
    headers: { apikey:key, 'content-type':'application/json', ...(prefer ? { Prefer:prefer } : {}) },
    ...(body === undefined ? {} : { body:JSON.stringify(body) })
  });
  if (!response.ok) throw new Error('Supabase respondió con HTTP ' + response.status + '.');
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export function createServer({ saveDir=process.env.SAVE_DIR || resolve('data/saves'), staticDir=ROOT }={}) {
  const saveRoot = resolve(saveDir);
  const publicRoot = resolve(staticDir);
  return http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && u.pathname === '/healthz') {
      return json(res, 200, { ok:true, region:process.env.SERVER_REGION || 'unknown', mode:'single-player' });
    }
    // El token es aleatorio por instalación de navegador. En el almacén solo se guarda su hash.
    if (req.method === 'POST' && u.pathname === '/api/session') {
      return json(res, 201, { token:safeId() });
    }
    if (u.pathname === '/api/save' && (req.method === 'PUT' || req.method === 'GET')) {
      const token = bearer(req);
      if (!token) return json(res, 401, { error:'Sesión no válida.' });
      const tokenHash = hashSaveToken(token);
      if (process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
        try {
          if (req.method === 'GET') {
            const rows = await supabaseRest('player_saves?select=version,payload,updated_at&token_hash=eq.' + tokenHash + '&limit=1');
            if (!rows?.length) return json(res, 404, { error:'No hay partida remota.' });
            return json(res, 200, { version:rows[0].version, updatedAt:new Date(rows[0].updated_at).getTime(), estado:rows[0].payload });
          }
          const payload = await readJson(req);
          if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !payload.estado || typeof payload.estado !== 'object' || Array.isArray(payload.estado)) {
            return json(res, 400, { error:'Formato de partida no válido.' });
          }
          const now = new Date().toISOString();
          await supabaseRest('player_profiles?on_conflict=token_hash', {
            method:'POST', body:{ token_hash:tokenHash, updated_at:now },
            prefer:'resolution=merge-duplicates,return=minimal'
          });
          await supabaseRest('player_saves?on_conflict=token_hash', {
            method:'POST', body:{ token_hash:tokenHash, version:1, payload:payload.estado, updated_at:now },
            prefer:'resolution=merge-duplicates,return=minimal'
          });
          return json(res, 200, { ok:true, updatedAt:Date.now() });
        } catch (e) {
          if (e.status) return json(res, e.status, { error:e.message || 'Solicitud de guardado no válida.' });
          console.error('Error de almacenamiento persistente:', e.message);
          return json(res, 503, { error:'El almacenamiento remoto no está disponible temporalmente.' });
        }
      }
      const file = resolve(saveRoot, tokenHash + '.json');
      if (req.method === 'GET') {
        try { return json(res, 200, JSON.parse(await readFile(file, 'utf8'))); }
        catch (e) {
          if (e.code === 'ENOENT') return json(res, 404, { error:'No hay partida remota.' });
          return json(res, 500, { error:'No se pudo leer la partida.' });
        }
      }
      try {
        const payload = await readJson(req);
        if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !payload.estado || typeof payload.estado !== 'object' || Array.isArray(payload.estado)) {
          return json(res, 400, { error:'Formato de partida no válido.' });
        }
        await mkdir(saveRoot, { recursive:true });
        const tmp = file + '.' + safeId() + '.tmp';
        await writeFile(tmp, JSON.stringify({ version:1, updatedAt:Date.now(), estado:payload.estado }), { mode:0o600 });
        await rename(tmp, file);
        return json(res, 200, { ok:true, updatedAt:Date.now() });
      } catch (e) { return json(res, e.status || 500, { error:e.message || 'No se pudo guardar.' }); }
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 404, { error:'Ruta no encontrada.' });
    let path;
    try { path = decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname); }
    catch { return json(res, 400, { error:'Ruta no válida.' }); }
    const file = resolve(publicRoot, '.' + path);
    if (file !== publicRoot && !file.startsWith(publicRoot + sep)) return json(res, 403, { error:'Ruta no permitida.' });
    try {
      const data = await readFile(file);
      res.writeHead(200, {
        'content-type':MIME[extname(file)] || 'application/octet-stream',
        'cache-control':/\.html$|(^|[\\/])(sw\.js|descarga\.json)$/.test(file) ? 'no-cache' : 'public, max-age=86400',
        'content-length':data.length
      });
      return res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      try {
        const data = await readFile(resolve(publicRoot, 'index.html'));
        res.writeHead(200, { 'content-type':MIME['.html'], 'cache-control':'no-cache' });
        return res.end(req.method === 'HEAD' ? undefined : data);
      } catch { return json(res, 503, { error:'La compilación del juego no está disponible.' }); }
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = createServer();
  server.listen(PORT, HOST, () => console.log('Conquista Westerros en ' + HOST + ':' + PORT));
}
