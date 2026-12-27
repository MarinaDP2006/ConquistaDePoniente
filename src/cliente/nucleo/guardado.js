// Partidas: diez ranuras manuales y una automática, con versión y miniatura.
const CLAVE = 'poniente.partidas', VERSION = 1; export const RANURAS = 10;
const lee = () => { try { const p = JSON.parse(localStorage.getItem(CLAVE)); return p && typeof p === 'object' ? p : {}; } catch { return {}; } };
const valida = p => p?.v === VERSION && p.estado?.casa && p.estado?.persona && p.estado?.zona;
export const partidas = () => { const p = lee(); return Object.entries(p).filter(([, x]) => valida(x)).map(([id, x]) => ({ id, ...x })).sort((a, b) => b.fecha - a.fecha); };
export function guarda(id, estado, mini) { const p = lee(); p[id] = { v: VERSION, fecha: Date.now(), mini, estado }; try { localStorage.setItem(CLAVE, JSON.stringify(p)); return true; } catch { p[id].mini = null; try { localStorage.setItem(CLAVE, JSON.stringify(p)); return true; } catch { return false; } } }
export const carga = id => { const p = lee()[id]; return valida(p) ? structuredClone(p.estado) : null; };
export function borra(id) { const p = lee(); delete p[id]; localStorage.setItem(CLAVE, JSON.stringify(p)); }
export const ultima = () => partidas()[0] ?? null;
export const libre = () => { const p = lee(); for (let i = 1; i <= RANURAS; i++) if (!valida(p['r' + i])) return 'r' + i; return null; };
