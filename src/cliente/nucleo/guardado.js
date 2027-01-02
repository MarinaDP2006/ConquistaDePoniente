// Partidas: diez ranuras manuales y una automática. Viven en este ordenador y de aquí no salen.
const CLAVE = 'poniente.partidas', VERSION = 1;
export const RANURAS = 10;
const lee = () => { try { const p = JSON.parse(localStorage.getItem(CLAVE)); return p && typeof p === 'object' && !Array.isArray(p) ? p : {}; } catch { return {}; } };
const valida = p => p?.v === VERSION && p.estado?.casa && p.estado?.persona && p.estado?.zona;
export const partidas = () => { const p = lee(); return Object.entries(p).filter(([, x]) => valida(x)).map(([id, x]) => ({ id, ...x })).sort((a, b) => b.fecha - a.fecha); };
/** ¿Son dos momentos de la misma partida? Las antiguas no llevan nombre propio: se mira si una continúa a la otra. */
export function misma(a, b) {
  if (a.id && b.id) return a.id === b.id; if (a.casa !== b.casa || a.persona !== b.persona) return false; const [v, n] = (a.tiempo ?? 0) <= (b.tiempo ?? 0) ? [a, b] : [b, a], hay = new Set(n.visitados ?? []);
  return Object.keys(v.hechos ?? {}).every(k => n.hechos?.[k]) && (v.visitados ?? []).every(z => hay.has(z)) && (v.cronica ?? []).every((x, i) => String(x) === String(n.cronica?.[i]));
}
/** El autoguardado y la partida que acabas de guardar o traer son el mismo momento: se enseñan una vez. `ids`: todos los huecos que representa. */
export const sinGemelas = l => l.reduce((r, x) => { const g = r.find(y => misma(y.estado, x.estado) && Math.abs((y.estado.tiempo ?? 0) - (x.estado.tiempo ?? 0)) < 60); if (g) g.ids.push(x.id); else r.push({ ...x, ids: [x.id] }); return r; }, []);
export function guarda(id, estado, mini) {
  const p = lee(); p[id] = { v: VERSION, fecha: Date.now(), mini, estado };
  try { localStorage.setItem(CLAVE, JSON.stringify(p)); return true; }
  catch { p[id].mini = null; try { localStorage.setItem(CLAVE, JSON.stringify(p)); return true; } catch { return false; } }
}
export const carga = id => { const p = lee()[id]; return valida(p) ? structuredClone(p.estado) : null; };
export function borra(...ids) { const p = lee(); for (const id of ids) delete p[id]; localStorage.setItem(CLAVE, JSON.stringify(p)); return true; }
export const ultima = () => partidas()[0] ?? null;
export const libre = () => { const p = lee(); for (let i = 1; i <= RANURAS; i++) if (!valida(p['r' + i])) return 'r' + i; return null; };
/** Todas las partidas en un texto, para llevarlas a otro ordenador. */
export const saca = () => { const p = Object.fromEntries(Object.entries(lee()).filter(([, x]) => valida(x))); return Object.keys(p).length ? JSON.stringify({ poniente: 'partidas', partidas: p }) : null; };
/** Trae las de un archivo: de cada partida, solo su último momento. Si aquí ya está y va por detrás, se pone al día; si va igual o por delante, se queda la de aquí. Devuelve cuántas entran, o null si el archivo no vale. */
export function mete(texto) {
  let d; try { d = JSON.parse(texto); } catch { return null; } if (d?.poniente !== 'partidas' || !d.partidas || typeof d.partidas !== 'object') return null; const p = lee(), vistas = []; let n = 0;
  for (const [id, x] of Object.entries(d.partidas).filter(([, x]) => valida(x) && Number.isFinite(x.fecha)).sort((a, b) => b[1].fecha - a[1].fecha)) {
    if (vistas.some(y => misma(y, x.estado))) continue; vistas.push(x.estado); const aqui = Object.entries(p).filter(([, y]) => valida(y) && misma(y.estado, x.estado)).sort((a, b) => b[1].fecha - a[1].fecha)[0]; if (aqui?.[1].fecha >= x.fecha) continue;
    let sitio = aqui?.[0] ?? (/^r([1-9]|10)$/.test(id) && !valida(p[id]) ? id : null); for (let i = 1; !sitio && i <= RANURAS; i++) if (!valida(p['r' + i])) sitio = 'r' + i; if (!sitio && !valida(p.auto)) sitio = 'auto';
    if (!sitio) continue; p[sitio] = { v: VERSION, fecha: x.fecha, mini: /^data:image\/(jpeg|png|webp);base64,/.test(x.mini) ? x.mini : null, estado: x.estado }; n++;
  }
  if (n) try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch { return 0; } return n;
}
