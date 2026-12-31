// Cambiar de personaje sin volver a empezar. En tu casa solo cambia quién mira por la ventana; si el relevo es de otra casa, ella sigue la historia en el mismo punto y la tuya ocupa el sitio que ella tenía en el mapa.
// El cambio es de ida y vuelta: si vuelves, todo está como lo dejaste.
import { CASAS } from '../datos/casas.js';
import { LEALES } from '../../mapa/geografia.js';
import { hecha, mision, prepara } from './campana.js';
const cambia = (o, a, b) => { if (!o) return; const x = o[a], y = o[b]; if (y === undefined) delete o[a]; else o[a] = y; if (x === undefined) delete o[b]; else o[b] = x; };
/** La fase equivalente cuando la misión cambia de pasos: la misma si el principio es igual, la misma contando desde el final si el final es igual y, si no, la más cercana. */
export function encaja(de, a, i) { if (i >= de.length) return a.length; if (de.slice(0, i + 1).every((t, k) => t === a[k])) return i; const q = de.length - i; if (q <= a.length && de.slice(i).every((t, k) => t === a[a.length - q + k])) return a.length - q; let c = 0; while (c < Math.min(de.length, a.length) && de.at(-1 - c) === a.at(-1 - c)) c++; return Math.max(0, Math.min(i, a.length - c - 1)); }
export const casaDe = id => Object.keys(CASAS).find(c => CASAS[c].orden.includes(id));
export function releva(e, id) {
  const N = casaDe(id), O = e.casa; if (!N || id === e.persona) return false; const abiertas = Object.keys(e.fase).filter(k => k[0] === 'p' && !hecha(e, k)), antes = abiertas.map(k => mision(e, k).fases.map(f => f.t)); e.persona = id; if (e.mundo) e.mundo.pasajero = null;
  if (N !== O) {
    e.casa = N; const otro = c => c === O ? N : c === N ? O : c; e.reino[O] = e.reino[N]; delete e.reino[N]; e.rivales = e.rivales.map(otro); cambia(e.pistas, O, N); cambia(e.charlas, O, N); e.cronica = e.cronica.map(([c, x]) => [otro(c), x]);
    const m = e.mundo; if (m?.duenos) for (const k in m.duenos) m.duenos[k] = otro(m.duenos[k]); for (const u of m?.unidades ?? []) if (u.mando) u.casa = otro(u.casa);
    // los cinco encargos son de cada casa: los suyos la esperan
    const p = (e.propios ??= {}), mio = p[O] = {}; for (const [de, a] of [[e.hechos, 'h'], [e.fase, 'f']]) for (const k of Object.keys(de)) if (/^(fin-)?s\d$/.test(k)) { (mio[a] ??= {})[k] = de[k]; delete de[k]; } Object.assign(e.hechos, p[N]?.h); Object.assign(e.fase, p[N]?.f); delete p[N]; if (!Object.keys(mio).length) delete p[O]; if (!Object.keys(p).length) delete e.propios;
    e.tareas = (e.tareas ?? []).map(t => t && (t.reb || LEALES[O].includes(t.l)) ? null : t); for (let i = 0; i < 3; i++) if (!e.tareas[i]) delete e.fase['t' + i];
    if (e.seguida?.[0] === 's') e.seguida = 'p1'; const s = LEALES[O].indexOf(e.zona); if (s >= 0) { e.zona = e.zona === CASAS[O].base ? CASAS[N].base : LEALES[N].filter(x => x !== CASAS[N].base)[s ? s - 1 : 0] ?? CASAS[N].base; e.pos = null; } if (!e.visitados.includes(e.zona)) e.visitados.push(e.zona);
  }
  abiertas.forEach((k, i) => { e.fase[k] = encaja(antes[i], mision(e, k).fases.map(f => f.t), e.fase[k]); }); if (hecha(e, e.seguida) || e.seguida === 'p1') e.seguida = Array.from({ length: 20 }, (_, i) => 'p' + (i + 1)).find(k => !hecha(e, k)) ?? 'p20';
  prepara(e); return true;
}
