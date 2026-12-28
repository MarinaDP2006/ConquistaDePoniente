// Partidas: diez ranuras manuales y una automática, con copia remota best-effort.
const CLAVE = 'poniente.partidas', TOKEN = 'poniente.remote.token', VERSION = 1;
export const RANURAS = 10;
const lee = () => { try { const p = JSON.parse(localStorage.getItem(CLAVE)); return p && typeof p === 'object' && !Array.isArray(p) ? p : {}; } catch { return {}; } };
const valida = p => p?.v === VERSION && p.estado?.casa && p.estado?.persona && p.estado?.zona;
export const partidas = () => { const p = lee(); return Object.entries(p).filter(([, x]) => valida(x)).map(([id, x]) => ({ id, ...x })).sort((a, b) => b.fecha - a.fecha); };
let sincronizando = null;
let colaSubidas = Promise.resolve();
const encolaSubida = () => {
  colaSubidas = colaSubidas.catch(() => false).then(() => subeRemoto());
  return colaSubidas;
};
const tokenActual = () => { try { return localStorage.getItem(TOKEN); } catch { return null; } };
async function subeRemoto(token = tokenActual()) {
  if (!token || typeof fetch !== 'function') return false;
  try {
    const response = await fetch('/api/save', { method: 'PUT', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ estado: { partidas: lee() } }) });
    return response.ok;
  } catch { return false; }
}
export async function sincronizaRemoto() {
  if (sincronizando) return sincronizando;
  sincronizando = (async () => {
    if (typeof fetch !== 'function' || typeof location === 'undefined' || !location.origin) return false;
    let token = tokenActual();
    try {
      if (!token) {
        const created = await fetch('/api/session', { method: 'POST' });
        if (!created.ok) return false;
        token = (await created.json()).token;
        if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return false;
        localStorage.setItem(TOKEN, token);
      }
      const response = await fetch('/api/save', { headers: { authorization: 'Bearer ' + token, 'cache': 'no-store' } });
      if (response.status === 200) {
        const remote = await response.json();
        const merged = lee();
        const remoteSlots = remote?.estado?.partidas;
        if (remoteSlots && typeof remoteSlots === 'object' && !Array.isArray(remoteSlots)) {
          for (const [id, save] of Object.entries(remoteSlots)) {
            if (!valida(save)) continue;
            if (!valida(merged[id]) || Number(save.fecha) > Number(merged[id].fecha)) merged[id] = save;
          }
          localStorage.setItem(CLAVE, JSON.stringify(merged));
        }
      } else if (response.status !== 404) return false;
      return await subeRemoto(token);
    } catch { return false; }
  })();
  try { return await sincronizando; } finally { sincronizando = null; }
}
export function guarda(id, estado, mini) {
  const p = lee(); p[id] = { v: VERSION, fecha: Date.now(), mini, estado };
  try { localStorage.setItem(CLAVE, JSON.stringify(p)); void encolaSubida(); return true; }
  catch { p[id].mini = null; try { localStorage.setItem(CLAVE, JSON.stringify(p)); void subeRemoto(); return true; } catch { return false; } }
}
export const carga = id => { const p = lee()[id]; return valida(p) ? structuredClone(p.estado) : null; };
export async function borra(id) { const p = lee(); delete p[id]; localStorage.setItem(CLAVE, JSON.stringify(p)); return await encolaSubida(); }
export const ultima = () => partidas()[0] ?? null;
export const libre = () => { const p = lee(); for (let i = 1; i <= RANURAS; i++) if (!valida(p['r' + i])) return 'r' + i; return null; };
