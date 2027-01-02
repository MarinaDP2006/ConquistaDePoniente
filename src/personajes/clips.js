// Lo que hace la gente cuando no anda ni pelea: animación propia, escrita a mano sobre nuestro esqueleto (los mismos huesos que Mixamo).
// Cada clip devuelve una postura en el instante t: brazos L/R [[adelante(-), giro, separa], [codo, giro, lado], [mano]], piernas P.L/P.R [muslo, rodilla, pie],
// tronco [x, y, z], cabeza [x, y] y `baja` (metros que baja la cadera). `k` es el rasgo de cada persona (0..1): cambia ritmo, amplitud y mano.
import * as THREE from 'three';
import { postura } from './grabado.js';
const s = Math.sin, c = Math.cos, S = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const cic = (t, T) => (t / T % 1 + 1) % 1, onda = (t, T, f = 0) => s((t / T + f) * 6.28318);
/** Interpola claves [momento 0..1, valor]. */
const clave = (u, k) => { let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], S(u, k[i][0], k[i + 1][0])); };
export const CLIPS = {
  // ---------- estar
  espera: { f: (t, k) => { const u = onda(t, 7 + k * 4), v = Math.max(0, onda(t, 19 + k * 9, k)); return { L: [[.05, 0, .13 + .03 * u], [-.25 - .25 * v, 0, 0]], R: [[.05 - .12 * v, 0, .13], [-.25 - 1.5 * v * (k > .5 ? 1 : .2), -.6 * v, 0]], P: { L: [-.1 * Math.max(0, u), .18 * Math.max(0, u), -.08 * Math.max(0, u)], R: [-.1 * Math.max(0, -u), .18 * Math.max(0, -u), -.08 * Math.max(0, -u)] }, tronco: [.02, .06 * u, .03 * u], cabeza: [.05 * onda(t, 5.3), .5 * S(Math.abs(onda(t, 13 + k * 6)), .55, .9) * Math.sign(onda(t, 13 + k * 6))] }; } },
  cruzado: { f: (t, k) => ({ L: [[-.42, 0, .2], [-1.62, -1.12, 0]], R: [[-.5, 0, .2], [-1.72, -1.05, 0]], tronco: [-.05, .05 * onda(t, 9), .02], cabeza: [.04, .35 * onda(t, 11 + k * 5)] }) },
  otea: { f: (t, k) => ({ R: [[-1.75, 0, .5], [-1.95, -.5, 0], [.3, 0, 0]], L: [[.15, 0, .3], [-.9, -.6, 0]], tronco: [-.03, .35 * onda(t, 8 + k * 3), 0], cabeza: [-.08, .25 * onda(t, 8 + k * 3, -.05)] }) },
  // ---------- conversar
  habla1: { f: (t, k) => { const a = .5 + .5 * onda(t, 1.7 + k * .5), b = .5 + .5 * onda(t, 2.3 + k * .4, .3); return { R: [[-.25 - .25 * a, 0, .25 + .1 * b], [-1.15 - .35 * a, .1 + .4 * b, 0], [-.2 * a, 0, 0]], L: [[-.05, 0, .16], [-.55 - .25 * b, 0, 0]], tronco: [.04 * a, .08 * onda(t, 3.1), 0], cabeza: [.09 * onda(t, 1.15), .1 * onda(t, 2.9)] }; } },
  habla2: { f: (t, k) => { const a = S(onda(t, 3.4 + k), -.2, .6), b = .5 + .5 * onda(t, .9); return { R: [[-.45 * a - .05, 0, .22 + .22 * a], [-.4 - .95 * a, .45 * a, 0], [0, 0, 0]], L: [[-.45 * a - .05, 0, .22 + .22 * a], [-.4 - .95 * a, .45 * a, 0]], tronco: [.05 * a, .05 * onda(t, 4), .02 * onda(t, 5)], cabeza: [.07 * b * a, .16 * onda(t, 3.4 + k, .1)] }; } },
  escucha: { f: (t, k) => ({ L: [[-.02, 0, .17], [-1.12, -.98, 0]], R: [[-.02, 0, .17], [-1.2, -.92, 0]], tronco: [.03, .04 * onda(t, 7), .03 * onda(t, 9 + k)], cabeza: [.12 * S(onda(t, 1.1), .1, 1) * S(onda(t, 7 + k * 3), .2, .7) + .03, .05 * onda(t, 5)] }) },
  rie: { f: (t, k) => ({ R: [[-.15, 0, .2], [-1.35, -.95, 0]], L: [[.05, 0, .2], [-.5, 0, 0]], tronco: [-.12 + .05 * onda(t, .32), .05 * onda(t, 3 + k), 0], cabeza: [-.22 + .06 * onda(t, .32), .1] }) },
  // ---------- oficios
  martillea: { util: 'martillo', f: (t, k) => { const u = cic(t, 1.15 + k * .3), h = clave(u, [[0, 0], [.42, 1], [.56, -.12], [.64, 0], [1, 0]]); return { R: [[-.55 - 1.25 * Math.max(0, h), 0, .22 + .12 * h], [-1.05 - .75 * h, -.12, 0], [-.35 * h, 0, 0]], L: [[-.62, 0, .12], [-.95, -.32, 0]], P: { L: [-.28, .32, -.04], R: [.1, .12, -.12] }, tronco: [.3 - .16 * h, -.12 * h, 0], cabeza: [.22, 0], baja: .03 }; } },
  hachea: { util: 'hacha', f: (t, k) => { const u = cic(t, 1.9 + k * .5), h = clave(u, [[0, 0], [.5, 1], [.64, -.25], [.76, -.1], [1, 0]]); return { R: [[-.75 - 1.7 * h, 0, .1], [-.7 - .95 * Math.max(0, h), -.25, 0]], L: [[-.8 - 1.6 * h, 0, .02], [-.75 - .9 * Math.max(0, h), -.5, 0]], P: { L: [-.32, .4, -.08], R: [.14, .25, -.2] }, tronco: [.32 - .36 * h, -.2, 0], cabeza: [.18 - .1 * h, 0], baja: .05 }; } },
  barre: { util: 'escoba', f: (t, k) => { const u = onda(t, 1.5 + k * .5); return { R: [[-.3, 0, .34], [-1.85, -.3 + .08 * u, 0]], L: [[-.62, 0, .02 + .08 * u], [-.3, -.45 + .2 * u, 0]], P: { L: [-.16, .16, 0], R: [.06, .1, -.06] }, tronco: [.24, -.42 + (.3 * u) * .5, .03 * u], cabeza: [.24, -.12 * u] }; } },
  siembra: { util: 'cesto', f: (t, k) => { const u = cic(t, 2.2 + k), a = clave(u, [[0, 0], [.3, 0], [.55, 1], [.75, .8], [1, 0]]); return { L: [[-.42, 0, .2], [-1.25, -.3, 0]], R: [[-.35 - .5 * a, 0, .1 + .75 * a], [-1.3 + .95 * a, -.8 + .8 * a, 0]], tronco: [.12, .25 - .5 * a, 0], cabeza: [.18, -.3 * a] }; } },
  remueve: { util: 'cazo', f: (t, k) => { const a = t * (3.1 + k); return { R: [[-.95 + .07 * s(a), 0, .22 + .06 * c(a)], [-1.5 + .06 * c(a), -.75 + .1 * s(a), 0]], L: [[-.32, 0, .06], [-1.05, -.55, 0]], tronco: [.14, .06 * s(a), 0], cabeza: [.28, .05 * s(t)] }; } },
  amasa: { f: (t, k) => { const u = onda(t, 1.3 + k * .4), v = onda(t, 1.3 + k * .4, .12); return { L: [[-.72 - .22 * u, 0, .14], [-.78 + .32 * u, -.35, 0], [-.35, 0, 0]], R: [[-.72 - .22 * v, 0, .14], [-.78 + .32 * v, -.35, 0], [-.35, 0, 0]], tronco: [.34 + .09 * u, 0, 0], cabeza: [.2, .08 * onda(t, 6)], P: { L: [-.14, .1, .04], R: [.12, .05, -.1] } }; } },
  teje: { sienta: .43, f: (t, k) => { const u = onda(t, .8 + k * .3), v = onda(t, .8 + k * .3, .5); return { ...SENTADO, L: [[-.42, 0, .14], [-1.42 + .06 * u, -.62 + .12 * u, 0], [.1 * u, 0, 0]], R: [[-.42, 0, .14], [-1.42 + .06 * v, -.62 + .12 * v, 0], [.1 * v, 0, 0]], tronco: [.16, .03 * u, 0], cabeza: [.34, .1 * S(onda(t, 11), .8, 1)] }; } },
  acarrea: { util: 'saco', anda: true, f: (t, k) => ({ R: [[-1.35, 0, .5], [-2.05, -.15, 0]], L: [[.1, 0, .3], [-.5, 0, -.5]], tronco: [.14, 0, .07 + .02 * onda(t, 1)], cabeza: [-.02, .22, 0] }) },
  cubo: { util: 'cubo', anda: true, f: (t, k, p) => ({ R: [[.02, 0, p.f?.sexo === 'f' ? .6 : .34] /* lejos de la falda */, [-.12, 0, 0]], L: [[-.1, 0, .75], [-.25, 0, 0]], tronco: [.05, 0, -.11], cabeza: [0, 0] }) },
  // ---------- la mar
  cuerda: { f: (t, k) => { const u = cic(t, 1.9 + k * .3), a = clave(u, [[0, 0], [.45, 1], [1, 0]]), b = 1 - a; return { L: [[-1.15 + .75 * a, 0, .08], [-.35 - 1.15 * a, -.3, 0]], R: [[-1.15 + .75 * b, 0, .08], [-.35 - 1.15 * b, -.3, 0]], P: { L: [-.42, .38, .04], R: [.28, .22, -.34] }, tronco: [-.12 + .1 * onda(t, 1.9 + k * .3), .16 * (a - b), 0], cabeza: [-.06, 0], baja: .06 }; } },
  rema: { util: 'remo', sienta: .4, f: (t, k) => { const u = cic(t, 2.5), a = clave(u, [[0, 0], [.5, 1], [.62, 1], [1, 0]]); return { P: { L: [-1.25 - .15 * a, 1.0 - .35 * (1 - a), .25], R: [-1.25 - .15 * a, 1.0 - .35 * (1 - a), .25] }, baja: .3, L: [[-1.3 + .85 * a, 0, .1], [-.22 - 1.35 * a, -.25, 0]], R: [[-1.3 + .85 * a, 0, .1], [-.22 - 1.35 * a, -.25, 0]], tronco: [.42 - .75 * a, 0, 0], cabeza: [-.15 + .2 * a, 0] }; } },
  timon: { f: (t, k) => { const u = onda(t, 5 + k * 2); return { R: [[-.55, 0, .25 + .15 * u], [-.85, -.4 + .2 * u, 0]], L: [[.1, 0, .3], [-.7, -.3, 0]], P: { L: [-.12, .12, 0], R: [.05, .1, -.05] }, tronco: [0, .12 * u, .05 * onda(t, 4)], cabeza: [-.05, .3 * onda(t, 9)] }; } },
  // ---------- la guardia y el ejército
  marcha: { anda: true, f: (t, k, p) => { const u = s(p.fase); return { L: [[.42 * u, 0, .12], [-.28, 0, 0]], R: [[-.02, 0, .24], [-1.5, .1, 0], [-.42, 0, 0]], tronco: [-.03, .05 * u, 0], cabeza: [-.04, 0] }; } },
  // coger un arma del armero: se adelanta, echa las dos manos, tira hacia sí y la empuña
  toma: { f: (t, k) => { const u = Math.min(1, t / 1.5), a = clave(u, [[0, 0], [.4, 1], [.55, 1], [1, .25]]), b = clave(u, [[0, 0], [.5, 0], [.85, 1], [1, .8]]); return { R: [[-.2 - 1.15 * a - .35 * b, 0, .14], [-.5 - .15 * a - 1.05 * b, -.2 * b, 0], [-.15 * a, 0, 0]], L: [[-.15 - .95 * a, 0, .12], [-.45 - .2 * a - .9 * b, -.45 * b, 0]], P: { L: [-.42 * a, .42 * a, -.05], R: [.2 * a, .18 * a, -.24 * a] }, tronco: [.06 + .22 * a - .1 * b, -.12 * a + .2 * b, 0], cabeza: [.16 * a, 0], baja: .05 * a }; } },
  escudo: { anda: true, f: (t, k) => ({ L: [[-.78, 0, .22], [-1.45, -.75, 0]], R: [[-.2, 0, .3], [-1.05, -.1, 0]], tronco: [.12, .16, 0], cabeza: [-.02, -.12], P: { L: [-.34, .42, -.08], R: [.16, .3, -.3] }, baja: .06 }) },
  retirada: { anda: true, f: (t, k) => ({ L: [[-1.25, 0, .3], [-1.5, -.6, 0]], R: [[-.3, 0, .4], [-1.1, 0, 0]], tronco: [.14, .55 * S(onda(t, 2.4 + k), -.2, .5), 0], cabeza: [0, .8 * S(onda(t, 2.4 + k), -.2, .5)], baja: .04 }) },
  ordena: { f: (t, k) => { const a = S(onda(t, 2.6), -.3, .3); return { R: [[-1.5 * a - .1, 0, .2], [-1.3 + 1.15 * a, 0, 0], [-1, 0, 0]], L: [[.2, 0, .3], [-.92, -.28, 0]], tronco: [-.04, -.14 * a, 0], cabeza: [-.05, .2 * onda(t, 5)] }; } },
  celebra: { f: (t, k) => { const u = Math.abs(onda(t, 1.1 + k * .3)); return { R: [[-2.75 + .3 * u, 0, .35], [-.5 - .5 * u, 0, 0]], L: k > .5 ? [[-2.6 + .3 * u, 0, .4], [-.6 - .4 * u, 0, 0]] : [[.1, 0, .3], [-.9, -.3, 0]], tronco: [-.1, .08 * onda(t, 1.7), 0], cabeza: [-.25, 0], P: { L: [-.2 * (1 - u), .4 * (1 - u), -.2 * (1 - u)], R: [-.2 * (1 - u), .4 * (1 - u), -.2 * (1 - u)] }, baja: .035 * (1 - u) }; } },
  // ---------- sobresaltos
  susto: { f: (t, k) => { const a = clamp(t * 5, 0, 1) * (1 - .35 * S(t, .6, 1.6)); return { L: [[-1.15 * a, 0, .35], [-1.7 * a, -.35, 0], [-.6, 0, 0]], R: [[-1.25 * a, 0, .3], [-1.6 * a, -.4, 0], [-.6, 0, 0]], P: { L: [.22 * a, .3 * a, -.4 * a], R: [-.2 * a, .32 * a, 0] }, tronco: [-.24 * a, .1 * (k - .5), 0], cabeza: [-.05, 0], baja: .05 * a }; } },
  senala: { indice: true, f: (t, k) => ({ R: [[-1.5, 0, .1], [-.12, 0, 0], [-1, 0, 0]], L: [[-.3, 0, .2], [-1.75, -1, 0]], tronco: [.04, -.12, 0], cabeza: [-.04, 0] }) },
  /** Señala algo que pasa volando: el brazo bien alto y la otra mano de visera. */
  alcielo: { indice: true, f: (t, k) => { const a = clamp(t * 2.4, 0, 1), b = .04 * onda(t, 1.9 + k); return { R: [[(-2.35 + b) * a, 0, .1 + b], [-.06, 0, 0], [-1 * a, 0, 0]], L: k > .6 ? [[-.35 * a, 0, .16], [-1.55 * a, -1.05 * a, 0]] /* la otra, al pecho */ : [[.05, 0, .16], [-.3, 0, 0]], P: { L: [.1 * a, .06, -.12 * a], R: [-.12 * a, .1, 0] }, tronco: [-.16 * a, -.1 * a, 0], cabeza: [-.3 * a, 0] }; } },
  /** Hinca la rodilla derecha y baja la frente. */
  rodilla: { f: (t, k) => { const a = clamp(t * 1.5, 0, 1), u = .02 * onda(t, 3.4); return { P: { L: [-1.5 * a, 1.58 * a, -.08 * a], R: [.12 * a, 1.62 * a, .55 * a] }, L: [[-.75 * a, 0, .12], [-1.05 * a, -.45 * a, 0]], R: [[-.12, 0, .2], [-.25, 0, 0]], tronco: [(.24 + u) * a, 0, 0], cabeza: [(.42 + u) * a, 0], baja: .47 * a }; } },
  refugia: { f: (t, k) => { const u = onda(t, .5) * .02; return { L: [[-1.95 + u, 0, .3], [-2.15, -.6, 0]], R: [[-1.9 - u, 0, .3], [-2.2, -.6, 0]], P: { L: [-1.75, 2.0, .1], R: [-1.55, 2.1, -.5] }, tronco: [.62, 0, u], cabeza: [.5, .1 * onda(t, 2.3)], baja: .5 }; } },
  // ---------- sentarse y levantarse: `t` corre al revés al levantarse
  sentado: { sienta: .45, f: (t, k) => ({ ...SENTADO, tronco: [.05 + .02 * onda(t, 4), .05 * onda(t, 11 + k * 4), 0], cabeza: [.04 * onda(t, 6), .4 * S(Math.abs(onda(t, 12 + k * 5)), .5, .9) * Math.sign(onda(t, 12 + k * 5))] }) },
  bebe: { util: 'jarra', sienta: .45, f: (t, k) => { const a = clave(cic(t + k * 9, 6.5 + k * 3), [[0, 0], [.12, 1], [.26, 1], [.4, 0], [1, 0]]); return { ...SENTADO, R: [[-.45 - .35 * a, 0, .2], [-1.25 - 1.0 * a, -.35 - .25 * a, 0], [.1, 0, 0]], tronco: [.08 - .1 * a, .06 * onda(t, 7), 0], cabeza: [.08 - .35 * a, .3 * onda(t, 9 + k * 4) * (1 - a)] }; } },
  suelo: { f: (t, k) => ({ L: [[-.55, 0, .3], [-1.0, -.6, 0]], R: [[-.5, 0, .3], [-1.1, -.6, 0]], P: { L: [-2.2, 2.15, .05], R: [-2.12, 2.2, -.05] }, tronco: [.3, .06 * onda(t, 8), 0], cabeza: [-.05 + .06 * onda(t, 5), .35 * onda(t, 13 + k * 5)], baja: .74 }) },
  /** Trepando, los brazos arriba; por el lomo, abiertos para no perder pie. Manos y botas las lleva luego a la piel `dragones/escalada.js`. */
  trepa: { f: (t, k, p) => { const u = onda(t, 1.1), e = p?.trepando ?? 1, m = (a, b) => a + (b - a) * e; return { L: [[m(-.45 + .12 * u, -2.1), 0, m(.62, .3)], [m(-.75, -1.0), -.2, 0]], R: [[m(-.45 - .12 * u, -2.1), 0, m(.62, .3)], [m(-.75, -1.0), -.2, 0]], P: { L: [m(-.5, -1.1), m(.8, 1.5), m(.1, .3)], R: [m(-.5, -1.1), m(.8, 1.5), m(-.1, -.3)] }, tronco: [m(.12, .1), .06 * u, 0], cabeza: [m(-.2, -.35), 0] }; } },
};
// ---------- lo grabado (Universal Animation Library): toma el sitio de lo escrito a mano donde lo mejora. Cada cual va a su aire: `k` cambia el ritmo y hay quien se coge el codo del otro lado.
const grabada = (n, c, o) => { const f = postura(n, o), derecho = /quieto|brazos|charla|niega|asiente|sentado|tertulia/.test(n); return { ...c, f: (t, k) => { const p = f(t * (.85 + k * .3)); /* la animación va algo cargada de hombros: aquí se está más derecho */ if (derecho) { p.tronco[0] -= .2; p.cabeza[0] -= .16; } if (n === 'quieto') for (const [L, d] of [['L', 1], ['R', -1]]) { p[L][0][1] = -.55 * d; p[L][2] = [0, 0, 0]; } /* la palma, hacia el muslo */ if (c.sienta) { p.P = SENTADO.P; p.baja = SENTADO.baja; } return p; } }; };
const SENTADO = { P: { L: [-1.5, 1.5, 0], R: [-1.46, 1.42, .05] }, baja: .385, L: [[-.38, 0, .12], [-.95, -.35, 0]], R: [[-.38, 0, .12], [-.95, -.35, 0]] };
/** Qué hace cada oficio con las manos. Lo que no está aquí conversa, espera o acarrea. */
export const DE_OFICIO = [[/herrer|armer|fundid|canter|miner|orfebr|curtid|alfarer/i, 'martillea'], [/leñad|carpint/i, 'hachea'], [/pescad|barquer|cordel|redes|ribera/i, 'cuerda'], [/tejed|hiland|costur/i, 'teje'], [/panad|quese|pastel|ahumad/i, 'amasa'], [/cocin|cervec|tabern|posad|tintor/i, 'remueve'], [/campesin|granj|viñad|vendimi|jardin|florist|salin/i, 'siembra'], [/aguad|lavand/i, 'cubo'], [/moliner|carret|merca|buhon|vended/i, 'acarrea'], [/mozo|./i, 'barre']];
export const oficio = n => DE_OFICIO.find(([r]) => r.test(n ?? ''))?.[1] ?? 'barre';

// ---------- herramientas: geometría compartida
const mat = {}, M = (c, m = 0) => mat[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: m ? .45 : .9, metalness: m, side: THREE.DoubleSide /* cestos y cubos se ven por dentro */ }), pz = (g, c, x = 0, y = 0, z = 0, rx = 0, rz = 0, m) => { const q = new THREE.Mesh(g, M(c, m)); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); return q; }, G = {}, geo = (k, f) => G[k] ??= f(), palo = (r, l) => geo('p' + r + l, () => new THREE.CylinderGeometry(r, r * 1.15, l, 8));
const grupo = (n, ...l) => { const g = new THREE.Group(); g.name = n; g.add(...l); return g; };
const UTIL = {
  martillo: () => [pz(palo(.014, .42), '#6b4a2e', 0, .12), pz(geo('mz', () => new THREE.BoxGeometry(.06, .06, .15)), '#54575c', 0, .33, 0, 0, 0, .8)],
  hacha: () => [pz(palo(.016, .9), '#6b4a2e', 0, .15), pz(geo('hc', () => new THREE.BoxGeometry(.02, .13, .17)), '#6a6e74', 0, .55, .07, 0, 0, .8)],
  escoba: () => [pz(palo(.014, 1.62), '#7a5b39', 0, -.24), pz(geo('es', () => new THREE.ConeGeometry(.13, .4, 9)), '#a8905a', 0, -1.1)],
  cazo: () => [grupo('cazo', pz(palo(.011, .42), '#7a5b39', 0, -.1), pz(geo('cz', () => new THREE.SphereGeometry(.03, 10, 6)), '#7a5b39', 0, -.31)), grupo('cuenco', pz(geo('cn', () => new THREE.SphereGeometry(.14, 18, 9, 0, 6.2832, 1.5708, 1.5708).scale(1, .75, 1)), '#8a6a44', 0, .105), pz(geo('cg', () => new THREE.CircleGeometry(.128, 18).rotateX(-1.5708)), '#b08a52', 0, .07))],
  cesto: () => [pz(geo('ce', () => new THREE.CylinderGeometry(.18, .13, .17, 16, 1, true)), '#9a7a4a', 0, .09), pz(geo('cb', () => new THREE.CircleGeometry(.13, 16).rotateX(1.5708)), '#9a7a4a', 0, .006), pz(geo('cr', () => new THREE.TorusGeometry(.18, .012, 6, 20).rotateX(1.5708)), '#84663b', 0, .175), pz(geo('ct', () => new THREE.CircleGeometry(.165, 16).rotateX(-1.5708)), '#c2a55c', 0, .135)],
  saco: () => [pz(geo('sa', () => new THREE.SphereGeometry(.15, 16, 11).scale(1, .82, 1.8)), '#9c8a68'), pz(geo('sc', () => new THREE.ConeGeometry(.05, .13, 9, 1, true).rotateX(1.5708)), '#9c8a68', 0, .01, -.29), pz(geo('sn', () => new THREE.TorusGeometry(.03, .008, 5, 12)), '#5c4a30', 0, .01, -.262)], jarra: () => [pz(geo('ja', () => new THREE.CylinderGeometry(.04, .046, .13, 12)), '#6a4a2c', 0, .02), pz(geo('jf', () => new THREE.TorusGeometry(.043, .006, 6, 14)), '#7d8084', 0, .06, 0, 1.57, 0, .7)],
  cubo: () => [pz(geo('cu', () => new THREE.CylinderGeometry(.15, .12, .26, 14, 1, true)), '#6b4a2e', 0, -.28), pz(geo('cf', () => new THREE.CircleGeometry(.12, 14).rotateX(1.57)), '#6b4a2e', 0, -.405), pz(geo('ag', () => new THREE.CircleGeometry(.14, 14).rotateX(-1.57)), '#4a6670', 0, -.2), pz(geo('as', () => new THREE.TorusGeometry(.15, .008, 5, 16, 3.14)), '#54575c', 0, -.15, 0, 0, 0, .8)],
  remo: () => [pz(palo(.025, 3), '#7a5b39', 0, .9, .1), pz(geo('re', () => new THREE.BoxGeometry(.03, .7, .18)), '#7a5b39', 0, 2.6, .1)],
};
export function util(n) { const g = new THREE.Group(); g.name = 'util'; g.add(...UTIL[n]()); g.userData.compartida = true; return g; }
// La herramienta se coloca según el cuerpo, no según la muñeca: la escoba pasa por las dos manos y llega al suelo, el saco va al hombro, el cubo cuelga a plomo.
const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), D0 = new THREE.Vector3(), D1 = new THREE.Vector3(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M0 = new THREE.Matrix4(), ABAJO = new THREE.Vector3(0, -1, 0);
/** Pone `o` en el punto y con el giro que se le digan, en coordenadas del mundo, cuelgue de donde cuelgue. */
const clava = (o, p, q) => { o.parent.updateWorldMatrix(true, false); o.position.copy(o.parent.worldToLocal(P2.copy(p))); o.quaternion.copy(o.parent.getWorldQuaternion(Q2).invert().multiply(q)); };
export const puno = (p, L, v) => { const b = p.h[L + 'Hand']; b.updateWorldMatrix(true, false); return v.setFromMatrixPosition(M0.multiplyMatrices(b.matrixWorld, p.agarre[L])); }, cuerpo = (p, x, y, z) => P1.set(x, y, z).applyQuaternion(Q0);
const A_ = new THREE.Vector3(), B_ = new THREE.Vector3(), C_ = new THREE.Vector3(), T_ = new THREE.Vector3(), E_ = new THREE.Vector3(), R_ = new THREE.Quaternion(), S_ = new THREE.Quaternion();
export const girar = (b, q) => { b.parent.getWorldQuaternion(S_); b.quaternion.premultiply(S_.clone().invert().multiply(q).multiply(S_)); b.updateWorldMatrix(false, true); };
/** Lleva el puño `L` a un punto del mundo: el codo se abre o se cierra lo justo y el hombro apunta. Si no llega, el brazo se queda estirado, no se descoyunta. */
export function estira(p, L, punto) {
  const u = p.h[L + 'Arm'], f = p.h[L + 'ForeArm']; T_.copy(punto); u.updateWorldMatrix(true, true);
  for (let i = 0; i < 2; i++) {
    A_.setFromMatrixPosition(u.matrixWorld); B_.setFromMatrixPosition(f.matrixWorld); puno(p, L, C_);
    const a = A_.distanceTo(B_), b = B_.distanceTo(C_), d = Math.min(A_.distanceTo(T_), (a + b) * .985), va = A_.clone().sub(B_).normalize(), vc = C_.clone().sub(B_).normalize(), hay = va.angleTo(vc), quiere = Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b))));
    E_.crossVectors(va, vc); if (E_.lengthSq() > 1e-8) girar(f, R_.setFromAxisAngle(E_.normalize(), quiere - hay));
    puno(p, L, C_); girar(u, R_.setFromUnitVectors(C_.sub(A_).normalize(), E_.copy(T_).sub(A_).normalize()));
  }
}
const COLOCA = {
  hacha(p, u) {
    const R = puno(p, 'Right', new THREE.Vector3()).add(cuerpo(p, .15, .05, .03)), z = new THREE.Vector3(0, 0, 1).applyQuaternion(Q0), k = p.alto / 1.75, C = p.h.Spine.getWorldPosition(new THREE.Vector3());
    for (let i = 0; i < 2; i++) { estira(p, 'Right', R); u.updateWorldMatrix(true, false); P0.setFromMatrixPosition(u.matrixWorld).addScaledVector(D0.set(0, 1, 0).transformDirection(u.matrixWorld), -.17); const d = P0.y > C.y + .4 * k ? 0 : .245 * k - P1.copy(P0).sub(C).dot(z); if (d <= .002) break; R.addScaledVector(z, d); } // el mango no entra en la barriga
    for (let i = 0; i < 4; i++) { estira(p, 'Left', P0); const f = puno(p, 'Left', new THREE.Vector3()).sub(P0); if (f.lengthSq() < 4e-4) break; /* la izquierda no llega: se acerca el hacha */ estira(p, 'Right', R.add(f)); u.updateWorldMatrix(true, false); P0.setFromMatrixPosition(u.matrixWorld).addScaledVector(D0.set(0, 1, 0).transformDirection(u.matrixWorld), -.17); }
  },
  escoba(p, u) {
    const ra = p.rasgo ?? 0, v = p.clip ? onda(p.clip.t + ra * 7, 1.5 + ra * .5) : 0 /* al compás del cuerpo */, k = p.alto / 1.75, y = p.raiz.getWorldPosition(P1).y; p.h.Spine2.updateWorldMatrix(true, true);
    const M = new THREE.Vector3().setFromMatrixPosition(p.h.LeftArm.matrixWorld).add(P0.setFromMatrixPosition(p.h.RightArm.matrixWorld)).multiplyScalar(.5).add(cuerpo(p, (-.1 + .04 * v) * k, -.24 * k, .25 * k));
    D0.copy(cuerpo(p, .42 + .2 * v, -1, .42)).normalize(); estira(p, 'Right', M); puno(p, 'Right', M); estira(p, 'Left', P1.copy(M).addScaledVector(D0, .19 * k));
    P0.copy(M).addScaledVector(D0, (M.y - y - .03) / -D0.y - 1.27); clava(u, P0, Q1.setFromUnitVectors(ABAJO, D0));
  },
  cubo(p, u) { puno(p, 'Right', P0); clava(u, P0, Q0); },
  saco(p, u) { p.h.RightArm.updateWorldMatrix(true, false); P0.setFromMatrixPosition(p.h.RightArm.matrixWorld).add(cuerpo(p, -.09, .15, -.1)); clava(u, P0, Q1.copy(Q0).multiply(Q2.setFromEuler(new THREE.Euler(-.12, .1, .12)))); },
  cesto(p, u) { puno(p, 'Left', P0).add(cuerpo(p, 0, .03, .03)); clava(u, P0, Q0); },
  cazo(p, u) { const [a, b] = u.children; puno(p, 'Left', D0).add(cuerpo(p, 0, .03, .03)); clava(b, D0, Q0); puno(p, 'Right', P0); D0.add(cuerpo(p, 0, .035, 0)); D1.copy(D0); D0.sub(P0).normalize(); P0.copy(D1).addScaledVector(D0, -.31); /* la punta, siempre en el fondo del cuenco */ clava(a, P0, Q1.setFromUnitVectors(ABAJO, D0)); },
};
/** Las dos manos en la faena, si la herramienta las pide. */
export const A_DOS = { escoba: 1, hacha: 1 };
export function coloca(p) { const f = COLOCA[p.tieneUtil]; if (!f || !p.util?.visible || !p.agarre) return; p.raiz.updateWorldMatrix(true, false); p.raiz.getWorldQuaternion(Q0); f(p, p.util); }
for (const [k, n, o] of [['espera', 'quieto'], ['cruzado', 'brazos'], ['habla1', 'charla'], ['hachea', 'tala'], ['escudo', 'escudo'], ['sentado', 'sentado', { sin: ['piernas'] }]]) CLIPS[k] = grabada(n, CLIPS[k], o);
Object.assign(CLIPS, { arregla: grabada('arregla', {}), cosecha: grabada('cosecha', {}), riega: grabada('riega', {}), niega: grabada('niega', {}), asiente: grabada('asiente', {}), baranda: grabada('baranda', {}), tertulia: grabada('tertulia', { sienta: .45 }, { sin: ['piernas'] }), baila: grabada('baila', {}) });
