// Lo que cada cual necesita para no marearse. Se guarda aparte de los ajustes del juego.
const CLAVE = 'poniente.vr', DE = { vista: 'primera', giro: 'saltos', vineta: true, zurdo: false, cruza: false, tamano: 1 };
let d; try { d = { ...DE, ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') }; } catch { d = { ...DE }; }
export const prefs = d;
export const ponPref = (k, v) => { d[k] = v; try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch { /* sin sitio donde guardar */ } };
export const restauraPrefs = () => { for (const [k, v] of Object.entries(DE)) ponPref(k, v); };
