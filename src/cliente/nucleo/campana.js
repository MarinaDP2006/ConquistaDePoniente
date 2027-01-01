// La campaña sin gráficos: misiones y fases, reino, tratados, recursos, niveles. Todo funciona sobre el estado guardable.
import { CASAS, ORDEN, RECURSOS, INICIO } from '../datos/casas.js';
import { PRINCIPAL, SECUNDARIAS, TAREAS } from '../datos/misiones.js';
import { CRONICAS } from '../datos/cronicas.js';
import { RIVALES } from '../datos/rivales.js';
import { LEALES, NODOS } from '../../mapa/geografia.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), val = (f, ...a) => typeof f === 'function' ? f(...a) : f;
export const MEJORAS = {
  granero: { nombre: 'Granero', texto: 'Más comida en cada jornada', da: { comida: 14 }, coste: { oro: 90, materiales: 70 } },
  mercado: { nombre: 'Mercado', texto: 'Más oro en cada jornada', da: { oro: 12 }, coste: { oro: 60, materiales: 100 } },
  taller: { nombre: 'Taller', texto: 'Más materiales en cada jornada', da: { materiales: 11 }, coste: { oro: 110, comida: 60 } },
  cuartel: { nombre: 'Cuartel', texto: 'Más tropas en cada jornada y escoltas más duros', da: { tropas: 16 }, coste: { oro: 130, comida: 90 } },
  cuervos: { nombre: 'Torre de los cuervos', texto: 'Más influencia en cada jornada', da: { influencia: 7 }, coste: { oro: 100, materiales: 60 } },
};
export const TALENTOS = { acero: ['Acero', 'Golpeas un 6 % más fuerte'], temple: ['Temple', '10 puntos más de vida'], palabra: ['Palabra', '3 puntos más en cada trato'] };
export const EST = { neutral: 'Neutral', guerra: 'En guerra contigo', tratos: 'En tratos contigo', aliada: 'Aliada', vasalla: 'Vasalla por miedo', conquistada: 'Conquistada', ruina: 'Arrasada: sus tierras son tuyas' };
export const GANADA = ['aliada', 'vasalla', 'conquistada', 'ruina'];
/** Completa cualquier estado, también los de versiones anteriores. */
export function prepara(e) {
  e.id ??= Date.now().toString(36) + Math.random().toString(36).slice(2, 8); e.fama ??= { confianza: 0, miedo: 0 }; e.rivales ??= []; e.fase ??= {}; e.mejoras ??= {}; e.talentos ??= { acero: 0, temple: 0, palabra: 0 }; e.exp ??= 0; e.puntos ??= 0; e.pistas ??= {}; e.reloj ??= 0; e.cumplidas ??= 0; e.sem ??= 1 + (e.persona.length * 7919 + e.casa.length * 104729) % 9973; e.cronica ??= [];
  e.reino ??= {}; for (const c of ORDEN) if (c !== e.casa) e.reino[c] ??= { est: 'neutral', via: null, lealtad: 50, renta: 1, guarda: false };
  if (e.hechos['fin-prologo']) { e.hechos['fin-p1'] = true; delete e.hechos['fin-prologo']; } delete e.hechos['fin-sangre']; delete e.rival; if (!mision(e, e.seguida)) e.seguida = PRINCIPAL.find(m => !hecha(e, m.id))?.id ?? 'p20'; tareas(e); return e;
}
const azar = e => (e.sem = (e.sem * 48271) % 2147483647) / 2147483647;
function tareas(e) { e.tareas ??= []; for (let i = 0; i < 3; i++) if (!e.tareas[i]) { const reb = ORDEN.find(c => c !== e.casa && ['conquistada', 'vasalla', 'aliada'].includes(e.reino[c].est) && e.reino[c].lealtad < 25 && !e.tareas.some(t => t?.reb === c)); if (reb) { e.tareas[i] = { reb, l: CASAS[reb].base }; continue; } let k; do k = azar(e) * TAREAS.length | 0; while (e.tareas.some(t => t?.k === k)); const l = tierras(e).filter(z => !e.tareas.some(t => t?.l === z)); e.tareas[i] = { k, l: l[azar(e) * l.length | 0] ?? CASAS[e.casa].base }; } }
/** Lugares donde mandas o te reciben. */
export const tierras = e => [...new Set([...LEALES[e.casa], ...ORDEN.filter(c => c !== e.casa && GANADA.includes(e.reino?.[c]?.est)).flatMap(c => LEALES[c])])];
export const lugarDe = id => NODOS.find(n => n.id === id);
// ---------- misiones
export function mision(e, id) {
  if (!id) return null; const n = +id.slice(1); let m;
  if (id[0] === 'p') { m = PRINCIPAL[n - 1]; if (!m) return null; return { ...m, nombre: val(m.nombre, e), texto: val(m.texto, e), principal: true, num: n, fases: m.fases(e) }; }
  if (id[0] === 's') { m = SECUNDARIAS[e.casa][n]; return m && { id, ...m, fases: m.fases(e) }; }
  if (id[0] === 'c') { const c = casaCronica(id); m = CRONICAS[c]?.[n % 6]; return m ? { id, cronica: c, ...m } : null; }
  if (id[0] === 't') { const t = e.tareas?.[n]; if (!t) return null; if (t.reb) return { id, tarea: true, nombre: `Rebelión de la casa ${CASAS[t.reb].nombre}`, texto: 'Obedecían. Ya no. Alguien les ha explicado que pueden.', premio: { influencia: 60 }, exp: 60, min: 8, fases: [{ t: 'luchar', l: t.l, txt: 'Sofoca la rebelión', tropa: 'guardia-' + t.reb, oleadas: [4, 4] }, { t: 'elige', l: t.l, txt: 'Decide qué hacer con los rebeldes', pregunta: 'Han soltado las armas. Algunos, por fin, han soltado también las quejas.', ops: [{ t: 'Escuchar qué les falta', r: 'Pan, casi siempre es pan.', ef: { gobierna: t.reb, lealtad: 40, comida: -60 }, pide: { comida: 60 } }, { t: 'Dejar tropas en la plaza', r: 'La plaza queda muy tranquila. Demasiado.', ef: { gobierna: t.reb, lealtad: 22, guarda: true, miedo: 4 } }] }] }; const T = TAREAS[t.k]; return { id, tarea: true, exp: 40, min: 6, ...T, fases: T.fases(t.l, e.casa) }; }
  return null;
}
/** Las crónicas van de seis en seis por región: c0 a c5 son de la primera casa del orden, y así. */
export const casaCronica = id => ORDEN[Math.floor(id.slice(1) / 6)], cronicasDe = c => Array.from({ length: 6 }, (_, i) => 'c' + (ORDEN.indexOf(c) * 6 + i));
export const perdida = (e, id) => id[0] === 'c' && !hecha(e, id) && e.reino?.[casaCronica(id)]?.est === 'ruina';
export const hecha = (e, id) => id[0] !== 't' && !!e.hechos['fin-' + id];
export const abierta = (e, id) => id[0] === 'p' ? id === 'p1' || hecha(e, 'p' + (id.slice(1) - 1)) : id[0] === 'c' ? hecha(e, 'p3') && !perdida(e, id) && (id.slice(1) % 6 === 0 || hecha(e, 'c' + (id.slice(1) - 1))) : hecha(e, 'p2');
export const indice = (e, id) => e.fase[id] ?? 0;
export const fase = (e, id = e.seguida) => { const m = mision(e, id); return m && !hecha(e, id) && abierta(e, id) ? m.fases[indice(e, id)] ?? null : null; };
export const todas = e => [...PRINCIPAL.map(m => m.id), ...SECUNDARIAS[e.casa].map((_, i) => 's' + i), ...ORDEN.flatMap(cronicasDe), 't0', 't1', 't2'];
export const actual = e => PRINCIPAL.find(m => !hecha(e, m.id))?.id ?? null;
/** ¿Se puede viajar? Tierra propia o ganada, o una cita de una misión abierta. */
export const cita = (e, z) => todas(e).find(id => fase(e, id)?.l === z) ?? null;
export const accesible = (e, z) => tierras(e).includes(z) || e.mundo?.duenos?.[z] === e.casa || !!cita(e, z);
export function objetivo(e) { const f = fase(e); if (!f) return ''; return !f.l || f.l === e.zona ? f.txt : `Viaja a ${lugarDe(f.l).nombre}: ${f.txt[0].toLowerCase()}${f.txt.slice(1)}`; }
// ---------- cuentas
export const puede = (e, p) => !p || Object.entries(p).every(([k, v]) => e.recursos[k] >= v);
export const falta = (e, p) => Object.entries(p).filter(([k, v]) => e.recursos[k] < v).map(([k, v]) => `${v - e.recursos[k]} de ${RECURSOS[k].toLowerCase()}`).join(' y ');
export const lista = p => Object.entries(p).map(([k, v]) => `${v} de ${RECURSOS[k].toLowerCase()}`).join(', ');
const suma = (e, k, v) => { e.recursos[k] = Math.max(0, Math.round(e.recursos[k] + v)); };
export const paga = (e, p) => { if (!puede(e, p)) return false; for (const [k, v] of Object.entries(p ?? {})) suma(e, k, -v); return true; };
/** Aplica las consecuencias de una decisión y cuenta qué ha cambiado. */
export function aplica(e, ef = {}) {
  const d = [], g = ef.gobierna && e.reino[ef.gobierna];
  for (const [k, v] of Object.entries(ef)) if (k in RECURSOS) { suma(e, k, v); d.push(`${v > 0 ? '+' : ''}${v} de ${RECURSOS[k].toLowerCase()}`); } else if (k === 'confianza' || k === 'miedo') { e.fama[k] = cl(e.fama[k] + v, -50, 100); d.push(`${v > 0 ? 'Más' : 'Menos'} ${k}`); }
  if (g) { if (ef.lealtad) { g.lealtad = cl(g.lealtad + ef.lealtad, 0, 100); d.push(`${ef.lealtad > 0 ? 'Más' : 'Menos'} lealtad`); } if (ef.renta) g.renta = ef.renta; if (ef.guarda) g.guarda = true; }
  if (ef.pista) e.pistas[ef.pista] = (e.pistas[ef.pista] ?? 0) + 1; if (ef.conquista) toma(e, ef.conquista, 'conquistada'); if (ef.arrasa) toma(e, ef.arrasa, 'ruina'); if (ef.final) e.final = ef.final; if (ef.marca) e.hechos[ef.marca] = true; return d;
}
/** Una casa quemada no vuelve hasta otra partida: sus huestes se deshacen y lo que tuviera pasa a quien la quemó. */
function barre(e, c) { const m = e.mundo; for (const [id, d] of Object.entries(m?.duenos ?? {})) if (d === c || LEALES[c].includes(id)) delete m.duenos[id]; for (const u of m?.unidades ?? []) if (u.casa === c && !u.ref) u.fuera = true; if (e.tareas?.some(t => t?.reb === c)) { e.tareas = e.tareas.map(t => t?.reb === c ? null : t); tareas(e); } }
/** La quema en una guerra declarada, fuera de su misión. Si la historia andaba con ella, esa misión queda cumplida. */
export function arrasa(e, c) { const n = e.rivales.indexOf(c), m = n >= 0 && PRINCIPAL.find(m => m.conquista === n); e.reino[c].quemada = true; if (m && !hecha(e, m.id)) e.fase[m.id] = 0; toma(e, c, 'ruina'); }
export function toma(e, c, est) { const r = e.reino[c]; r.est = est; r.lealtad = { aliada: 74, vasalla: 38, conquistada: 46, ruina: 0 }[est]; const f = e.fama; if (est === 'aliada') f.confianza = cl(f.confianza + 10, -50, 100); if (est === 'vasalla') f.miedo = cl(f.miedo + 10, -50, 100); if (est === 'conquistada') { f.miedo = cl(f.miedo + 6, -50, 100); suma(e, 'oro', 120); } if (est === 'ruina') { f.miedo = cl(f.miedo + 24, -50, 100); f.confianza = cl(f.confianza - 18, -50, 100); for (const [k, x] of Object.entries(e.reino)) if (k !== c && ['aliada', 'conquistada'].includes(x.est)) x.lealtad = cl(x.lealtad - 8, 0, 100); barre(e, c); } e.cronica.push([c, est]); }
// ---------- niveles
export const nivel = e => cl(Math.floor(Math.sqrt((e.exp ?? 0) / 6.5)), 1, 30), expDe = n => 6.5 * n * n;
export const avanceNivel = e => { const n = nivel(e); return n >= 30 ? 1 : cl((e.exp - (n > 1 ? expDe(n) : 0)) / (expDe(n + 1) - (n > 1 ? expDe(n) : 0)), 0, 1); };
export const vidaMax = e => 100 + (nivel(e) - 1) * 2 + (e.talentos?.temple ?? 0) * 10;
export const fuerza = e => (1 + (nivel(e) - 1) * .022) * (1 + (e.talentos?.acero ?? 0) * .06);
export function talento(e, k) { if (e.puntos < 1 || e.talentos[k] >= 10) return false; e.puntos--; e.talentos[k]++; return true; }
// ---------- mejoras y jornadas
export const costeMejora = (e, k) => { const n = e.mejoras[k] ?? 0; return n >= 3 ? null : Object.fromEntries(Object.entries(MEJORAS[k].coste).map(([a, b]) => [a, b * (n + 1)])); };
export function mejora(e, k) { const c = costeMejora(e, k); if (!c || !paga(e, c)) return false; e.mejoras[k] = (e.mejoras[k] ?? 0) + 1; return true; }
export function rentas(e) { const r = { oro: 10, comida: 10, materiales: 9, influencia: 2, tropas: 12 }; for (const [k, n] of Object.entries(e.mejoras)) for (const [a, b] of Object.entries(MEJORAS[k].da)) r[a] += b * n; for (const [c, x] of Object.entries(e.reino)) if (['aliada', 'vasalla', 'conquistada'].includes(x.est) && x.lealtad >= 25) { const q = { aliada: .6, vasalla: .8, conquistada: 1 }[x.est] * x.renta * x.lealtad / 60; Object.keys(RECURSOS).forEach((k, i) => { r[k] += INICIO[c][i] * .012 * q; }); } for (const [c, x] of Object.entries(e.reino)) if (x.est === 'ruina') Object.keys(RECURSOS).forEach((k, i) => { r[k] += INICIO[c][i] * .012 * .3; }); /* la ceniza también da de comer, pero poco */ return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.round(v)])); }
export const JORNADA = 90;
/** Pasa el tiempo jugado: rentas y lealtades. Devuelve avisos. */
export function pasa(e, dt) { const a = []; e.reloj += dt; while (e.reloj >= JORNADA) { e.reloj -= JORNADA; for (const [k, v] of Object.entries(rentas(e))) suma(e, k, v); for (const [c, x] of Object.entries(e.reino)) if (['aliada', 'vasalla', 'conquistada'].includes(x.est)) { const meta = { aliada: 72, vasalla: 26 + e.fama.miedo * .25, conquistada: 48 }[x.est] + (x.guarda ? 14 : 0) + e.fama.confianza * .2 - (x.renta < 1 ? -10 : 0), antes = x.lealtad; x.lealtad = cl(x.lealtad + Math.sign(meta - x.lealtad) * Math.min(2, Math.abs(meta - x.lealtad)), 0, 100); if (antes >= 25 && x.lealtad < 25) a.push(`La casa ${CASAS[c].nombre} murmura contra ti.`); } } return a; }
// ---------- rivales y tratados
export const libres = e => ORDEN.filter(c => c !== e.casa && !e.rivales.includes(c) && !GANADA.includes(e.reino[c].est));
export function eligeRival(e, c) { const f = fase(e, actual(e) ?? 'p20'); if (f?.t !== 'rival' || !libres(e).includes(c)) return null; e.rivales[f.n] = c; e.reino[c].est = 'tratos'; return cumple(e, actual(e)); }
export function eligeVia(e, c, via) { const r = e.reino[c]; r.via = via; r.est = via === 'trato' ? 'tratos' : 'guerra'; e.fase[actual(e)] = 3; return cumple(e, actual(e)); }
/** Declarar la guerra o firmar tregua fuera de la conquista principal. La casa que te ocupa la campaña tiene su propio camino. */
export const puedeGuerra = (e, c) => e.reino?.[c]?.est === 'neutral' && !e.rivales.includes(c), puedeTregua = (e, c) => e.reino?.[c]?.est === 'guerra' && !e.rivales.includes(c);
export function declara(e, c) { if (!puedeGuerra(e, c)) return false; e.reino[c].est = 'guerra'; e.fama.miedo = cl(e.fama.miedo + 2, -50, 100); return true; }
export function tregua(e, c) { if (!puedeTregua(e, c) || !paga(e, { influencia: 10 })) return false; e.reino[c].est = 'neutral'; if (e.mundo?.unidades) e.mundo.unidades = e.mundo.unidades.filter(u => !(u.mando && u.casa === c) && !(u.mando && u.casa === e.casa && NODOS.find(n => n.id === u.a) && LEALES[c].includes(u.a))); return true; }
const VALE = { oro: .11, comida: .09, materiales: .09, influencia: .2, tropas: .05 };
/** Voluntad de un señor ante una oferta: 0 a 100. Con 60 firma. */
export function voluntad(e, c, { oferta = {}, charla = 0, ultimatum = false } = {}) {
  const R = RIVALES[c], p = Math.min(2, e.pistas[c] ?? 0) * 6, pal = (e.talentos.palabra ?? 0) * 3, r = Object.values(e.reino), l = [], pon = (t, v) => { v = Math.round(v); if (v) l.push([t, v]); };
  pon('Punto de partida', 14); if (ultimatum) { pon('Miedo que inspiras', e.fama.miedo * .5 + 14); pon('Tu ejército', Math.min(26, e.recursos.tropas / 90)); pon('Sus torres arden', 20); } else { pon('Le ayudaste', 12); pon('Confianza en tu palabra', e.fama.confianza * .3); pon('Miedo que inspiras', -Math.max(0, e.fama.miedo) * .12); }
  pon('Sabes lo que quiere', p); pon('Tu palabra', pal); pon('Orgullo', -R.orgullo * (ultimatum ? 1.4 : 1)); pon('Casas que ya están contigo', r.filter(x => x.est === 'aliada').length * 3 + r.filter(x => ['conquistada', 'vasalla'].includes(x.est)).length * 2); if (!ultimatum) pon('Casas que redujiste a cenizas', -r.filter(x => x.est === 'ruina').length * 6);
  pon('Lo que ofreces', Math.min(46, Object.entries(oferta).reduce((a, [k, v]) => a + v * VALE[k] * (R.gusta[k] ?? .6), 0))); pon('Lo que has dicho', charla); return { total: cl(l.reduce((a, x) => a + x[1], 0), 0, 100), detalle: l };
}
export const FIRMA = 60;
export function firma(e, c, o) { const v = voluntad(e, c, o); if (v.total < FIRMA || !paga(e, o.oferta ?? {})) return false; toma(e, c, o.ultimatum ? 'vasalla' : 'aliada'); return cumple(e, actual(e)); }
// ---------- avance
/** Da por hecha la fase en curso. Devuelve { fin, mision, premio, subio } para que la escena lo cuente. */
export function cumple(e, id = e.seguida, ef) {
  const n0 = nivel(e), cambios = ef ? aplica(e, ef) : []; e.fase[id] = indice(e, id) + 1; const m = mision(e, id); if (e.fase[id] < m.fases.length) return { fin: false, mision: m, cambios, fase: m.fases[e.fase[id]] };
  for (const [k, v] of Object.entries(m.premio ?? {})) suma(e, k, v); e.exp += m.exp ?? 40; const n1 = nivel(e); if (n1 > n0) e.puntos += n1 - n0;
  if (m.tarea) { e.tareas[+id[1]] = null; delete e.fase[id]; e.cumplidas++; tareas(e); } else { e.hechos['fin-' + id] = true; if (id === 'p2') e.hechos.encargos = true; } const vuelve = actual(e); if (e.seguida === id && vuelve) e.seguida = vuelve; else if (id[0] === 'p' && vuelve) e.seguida = vuelve;
  return { fin: true, mision: m, cambios, premio: m.premio ?? {}, subio: n1 > n0 ? n1 : 0 };
}
/** Fases que se cumplen mirando el estado, sin acto propio. */
export function yaCumplida(e, f) { switch (f?.t) { case 'anda': return !!e.hechos.anda; case 'mapa': return !!e.hechos.mapa; case 'casa': return !!e.hechos.consejo; case 'mejora': return Object.values(e.mejoras).reduce((a, b) => a + b, 0) >= f.n; case 'tarea': return e.cumplidas >= f.n; case 'rival': { const c = !e.rivales[f.n] && ORDEN.find(c => e.reino[c]?.quemada && !e.rivales.includes(c)); if (c) e.rivales[f.n] = c; /* la que quemaste por tu cuenta vale por una conquista */ return !!e.rivales[f.n]; } default: return false; } }
export function epilogo(e) {
  const r = Object.entries(e.reino).map(([c, x]) => ({ c, ...x })), n = s => r.filter(x => x.est === s).length, tono = n('ruina') >= 3 ? 'cenizas' : e.fama.miedo > e.fama.confianza + 10 ? 'miedo' : 'amor', N = { corona: 'Una corona', consejo: 'Nueve sillas', fundida: 'Hierro frío' }[e.final] ?? 'Una corona';
  const T = { cenizas: 'Reinas sobre un mapa con huecos. Los cartógrafos cobran menos; los enterradores, más.', miedo: 'Nadie levanta la voz. Tampoco la vista. Las murallas se mantienen en pie porque no se atreven a caerse.', amor: 'En las tabernas brindan por ti sin que nadie se lo ordene. Desafinan, pero de corazón.' }[tono];
  const F = { corona: 'La silla corta. Aprendes a sentarte sin apoyarte del todo, que es también la manera de gobernar.', consejo: 'El consejo discute cada mes durante tres días. Mientras discuten, nadie se mata. Funciona.', fundida: 'Del hierro salieron arados. Uno conserva la forma de una empuñadura; nadie quiere ese.' }[e.final] ?? '';
  return { titulo: N, tono, texto: [T, F], casas: r.map(x => [x.c, { aliada: 'Firmó. Y, contra todo pronóstico, cumple.', vasalla: 'Obedece. Duerme con un ojo abierto.', conquistada: 'Conserva su nombre y su blasón. El resto es tuyo.', ruina: 'Queda la piedra. Ya no queda quien la cuente.' }[x.est] ?? 'Sigue esperando noticias tuyas.']) };
}
