// Partidas: diez ranuras manuales y una automática, con validación antes de cargar.
import { CASAS, RECURSOS } from '../datos/casas.js';
import { NODOS } from '../../mapa/geografia.js';

const CLAVE = 'poniente.partidas', VERSION = 1;
export const RANURAS = 10;
const IDS = new Set(['auto', ...Array.from({ length: RANURAS }, (_, i) => 'r' + (i + 1))]);
const ZONAS = new Set(NODOS.map(n => n.id));
const CASAS_IDS = new Set(Object.keys(CASAS));
const PERSONAS = new Set(Object.values(CASAS).flatMap(c => c.orden));
const RECURSOS_IDS = Object.keys(RECURSOS);

const objeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const finito = v => typeof v === 'number' && Number.isFinite(v);
const listaDe = (v, conjunto) => Array.isArray(v) && v.every(x => typeof x === 'string' && conjunto.has(x));
const lee = () => {
  try {
    const p = JSON.parse(localStorage.getItem(CLAVE) ?? '{}');
    return objeto(p) ? p : {};
  } catch {
    return {};
  }
};

/** Rechaza partidas incompletas o alteradas antes de que lleguen al motor 3D. */
const validaEstado = e => {
  if (!objeto(e) || !CASAS_IDS.has(e.casa) || !PERSONAS.has(e.persona)) return false;
  if (!CASAS[e.casa].orden.includes(e.persona) || !ZONAS.has(e.zona)) return false;
  if (!objeto(e.recursos) || !RECURSOS_IDS.every(k => finito(e.recursos[k]) && e.recursos[k] >= 0)) return false;
  if (!listaDe(e.abiertos, ZONAS) || !listaDe(e.visitados, ZONAS) || !listaDe(e.hablados, PERSONAS)) return false;
  if (!objeto(e.hechos) || !Object.values(e.hechos).every(v => typeof v === 'boolean' || (finito(v) && v >= 0))) return false;
  if (!finito(e.vida) || e.vida < 0 || e.vida > 100 || !finito(e.aguante) || e.aguante < 0 || e.aguante > 100 || !finito(e.tiempo) || e.tiempo < 0) return false;
  if (e.pos !== null && e.pos !== undefined) {
    if (!objeto(e.pos) || e.pos.zona !== e.zona || !['x', 'y', 'z', 'r'].every(k => finito(e.pos[k]))) return false;
  }
  if (e.rival !== null && e.rival !== undefined) {
    if (!objeto(e.rival) || !CASAS_IDS.has(e.rival.casa) || !['trato', 'asalto'].includes(e.rival.via)) return false;
  }
  return typeof e.seguida === 'string';
};
const valida = (p, id) => IDS.has(id) && objeto(p) && p.v === VERSION &&
  finito(p.fecha) && p.fecha > 0 &&
  (p.mini === null || (typeof p.mini === 'string' && p.mini.startsWith('data:image/jpeg;base64,') && p.mini.length <= 300_000)) &&
  validaEstado(p.estado);

export const partidas = () => Object.entries(lee())
  .filter(([id, p]) => valida(p, id))
  .map(([id, p]) => ({ id, ...p }))
  .sort((a, b) => b.fecha - a.fecha);

export function guarda(id, estado, mini = null) {
  if (!IDS.has(id) || !validaEstado(estado)) return false;
  const miniatura = typeof mini === 'string' && mini.startsWith('data:image/jpeg;base64,') && mini.length <= 300_000 ? mini : null;
  const sincroniza = async estado => {
    try {
      let token = localStorage.getItem('poniente.remote.token');
      if (!token) {
        const sesion = await fetch('/api/session', { method: 'POST' });
        if (!sesion.ok) return;
        token = (await sesion.json()).token;
        if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return;
        localStorage.setItem('poniente.remote.token', token);
      }
      await fetch('/api/save', { method: 'PUT', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify({ estado }) });
    } catch { /* el guardado local sigue disponible sin conexión */ }
  };
  const p = lee();
  p[id] = { v: VERSION, fecha: Date.now(), mini: miniatura, estado };
  try {
    localStorage.setItem(CLAVE, JSON.stringify(p));
    if (id === 'auto') void sincroniza(estado);
    return true;
  } catch {
    p[id].mini = null;
    try {
      localStorage.setItem(CLAVE, JSON.stringify(p));
      if (id === 'auto') void sincroniza(estado);
      return true;
    } catch {
      return false;
    }
  }
}

export const carga = id => {
  if (!IDS.has(id)) return null;
  const p = lee()[id];
  return valida(p, id) ? structuredClone(p.estado) : null;
};

export function borra(id) {
  if (!IDS.has(id)) return false;
  const p = lee();
  delete p[id];
  try {
    localStorage.setItem(CLAVE, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}

export const ultima = () => partidas()[0] ?? null;
export const libre = () => {
  const p = lee();
  for (let i = 1; i <= RANURAS; i++) if (!valida(p['r' + i], 'r' + i)) return 'r' + i;
  return null;
};

/** Recupera el autoguardado remoto si este navegador no conserva una partida local. */
export async function recuperaRemota() {
  try {
    const token = localStorage.getItem('poniente.remote.token');
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return false;
    const r = await fetch('/api/save', { headers: { authorization: 'Bearer ' + token }, cache: 'no-store' });
    if (!r.ok) return false;
    const data = await r.json();
    if (!validaEstado(data.estado)) return false;
    return guarda('auto', structuredClone(data.estado));
  } catch { return false; }
}
