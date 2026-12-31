// Partidas: diez ranuras manuales y una automática, con copia remota best-effort.
const CLAVE = 'poniente.partidas', TOKEN = 'poniente.remote.token', VERSION = 1;
export const RANURAS = 10;
const lee = () => { try { const p = JSON.parse(localStorage.getItem(CLAVE)); return p && typeof p === 'object' && !Array.isArray(p) ? p : {}; } catch { return {}; } };
const valida = p => p?.v === VERSION && p.estado?.casa && p.estado?.persona && p.estado?.zona;
export const partidas = () => { const p = lee(); return Object.entries(p).filter(([, x]) => valida(x)).map(([id, x]) => ({ id, ...x })).sort((a, b) => b.fecha - a.fecha); };
/** El juego instalado es solo tuyo y de tu aparato: ni sube las partidas ni pregunta por ellas. */
const SOLO = typeof location !== 'undefined' && (location.protocol === 'poniente:' || location.hostname === 'appassets.androidplatform.net');
let sincronizando = null;
let colaSubidas = Promise.resolve();
const encolaSubida = () => {
  colaSubidas = colaSubidas.catch(() => false).then(() => subeRemoto());
  return colaSubidas;
};
const tokenActual = () => { try { return localStorage.getItem(TOKEN); } catch { return null; } };
async function subeRemoto(token = tokenActual()) {
  if (SOLO || !token || typeof fetch !== 'function') return false;
  try {
    const response = await fetch('/api/save', { method: 'PUT', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ estado: { partidas: lee() } }) });
    return response.ok;
  } catch { return false; }
}
export async function sincronizaRemoto() {
  if (sincronizando) return sincronizando;
  sincronizando = (async () => {
    if (SOLO || typeof fetch !== 'function' || typeof location === 'undefined' || !location.origin) return false;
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
/** Todas las partidas en un texto, para llevarlas a otro navegador o al programa de Windows. */
export const saca = () => { const p = Object.fromEntries(Object.entries(lee()).filter(([, x]) => valida(x))); return Object.keys(p).length ? JSON.stringify({ poniente: 'partidas', partidas: p }) : null; };
/** Trae las de un archivo sin pisar ninguna: si el hueco está ocupado, van a uno libre. Devuelve cuántas entran, o null si el archivo no vale. */
export function mete(texto) {
  let d; try { d = JSON.parse(texto); } catch { return null; } if (d?.poniente !== 'partidas' || !d.partidas || typeof d.partidas !== 'object') return null; const p = lee(); let n = 0;
  for (const [id, x] of Object.entries(d.partidas)) {
    if (!valida(x) || !Number.isFinite(x.fecha) || Object.values(p).some(y => y?.fecha === x.fecha)) continue;
    let sitio = /^(auto|r([1-9]|10))$/.test(id) && !valida(p[id]) ? id : null; for (let i = 1; !sitio && i <= RANURAS; i++) if (!valida(p['r' + i])) sitio = 'r' + i;
    if (!sitio) break; p[sitio] = { v: VERSION, fecha: x.fecha, mini: /^data:image\/(jpeg|png|webp);base64,/.test(x.mini) ? x.mini : null, estado: x.estado }; n++;
  }
  if (n) try { localStorage.setItem(CLAVE, JSON.stringify(p)); void encolaSubida(); } catch { return 0; } return n;
}
