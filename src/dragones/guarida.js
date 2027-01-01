// Guaridas y posaderos: el sitio, la roca y los metadatos (`Roost`). Quién va, cuándo y por qué lo decide quien lleve al dragón.
import * as THREE from 'three';
import { DRAGONES } from './dragon.js';
import { semilla } from '../cliente/nucleo/texturas.js';
import { ENTRANAS, encierra, contorno, cotas } from '../mundo/entranas.js';
const { sin, cos, sqrt, max, abs, hypot: H } = Math, T = 2 * Math.PI;
/** Lo que se cuenta de cada una. Los dragones viven en las cavernas de Montedragón (libros y serie); el reparto de las camas y lo que hay en cada una es del juego. */
export const GUARIDAS = {
  drogon: { titulo: 'El lecho de Drogon', dice: 'Piedra fundida, huesos negros y ni una brizna de paja. Eligió el fondo, de cara al túnel: así ve venir la cena.', suelo: 'negra', resto: 'huesos' },
  syrax: { titulo: 'El lecho de Syrax', dice: 'La única con olor a cordero reciente. Come mejor que medio Poniente y duerme como quien lo sabe.', suelo: 'ocre', resto: 'nido' },
  caraxes: { titulo: 'El lecho de Caraxes', dice: 'La roca está pulida en espiral, de tanto enroscarse. Los arañazos llegan más arriba de lo que apetece mirar.', suelo: 'rojiza', resto: 'surcos' },
};
/** Medidas a escala de cada cuerpo: boca, fondo, alto y plaza de giro. */
export const medidas = id => { const d = DRAGONES[id], k = d.tam * d.grosor; return { ancho: Math.max(5.6 * k, 6.6 * d.tam), fondo: Math.max(8.4 * k, 7.4 * d.tam), alto: 7 * d.tam, plaza: 6.2 * d.tam }; };

/** Busca sitio en tierra firme, lejos de tejados, con cielo delante para llegar volando. */
function busca(z, o, id, ya) {
  const m = medidas(id), [ix, iz] = z.d.inicio, agua = z.d.agua ?? -1e9, R = m.ancho + 3, L = m.fondo + m.plaza * 2; let mejor = null, nota = 1e9;
  for (let i = 0; i < 1500; i++) {
    const r = 30 + 165 * Math.sqrt(i / 1500), a = i * 2.399963, x = ix * .5 + sin(a) * r, k = iz * .5 + cos(a) * r; if (H(x, k) > 200) continue; const y = o.alt(x, k); if (y < agua + 2.5 || z.camino(x, k) > .05 || ya.some(q => H(q.centro.x - x, q.centro.z - k) < 52)) continue;
    let mal = false, des = 0; for (let j = 0; j < 12 && !mal; j++) for (const q of [R * .55, R + 1]) { const X = x + sin(j * .5236) * q, Z = k + cos(j * .5236) * q; if (o.dentro(X, Z, o.alt(X, Z))) mal = true; des = Math.max(des, Math.abs(o.alt(X, Z) - y)); } if (mal || des > 9) continue;
    for (let j = 0; j < 16; j++) { const ry = j * T / 16, s = sin(ry), c = cos(ry); let n = 0, d = 0; for (let l = 4; l <= L; l += 4) for (const w of [-1, 0, 1]) { const X = x + s * l + c * w * m.plaza * .75, Z = k + c * l - s * w * m.plaza * .75, h = o.alt(X, Z); if (h < agua + .8 || o.dentro(X, Z, h) || H(X, Z) > 212) { n = 1e9; break; } d = Math.max(d, Math.abs(h - y)); } const v = n + d * 6 + des * 1.5 + Math.abs(r - 95) * .06; if (d < 4.6 && v < nota) { nota = v; mejor = [x, k, ry]; } }
  }
  return mejor;
}
/** Rocadragón: una sola caverna bajo Montedragón, con una cama para cada uno. Devuelve sus Roost. Se llama antes de fundir la cantería. */
export function levanta(z, o, ids) {
  encierra(z, o); const V3 = (x, k, h) => new THREE.Vector3(x, h ?? o.alt(x, k), k), [rx, rz, rc, rr] = ENTRANAS.repisa, [bx, bz] = ENTRANAS.boca, [sx, sz, A, F] = ENTRANAS.sala, r = semilla(97), id0 = z.id + ':entranas', borde = contorno().map(([x, k]) => V3(x, k)), techos = o.col.filter(c => c.tipo === 'techo').map(c => c.id);
  const piedra = (mat, x, k, t, sy = 1, h = 0) => { const G = new THREE.SphereGeometry(t, 20, 14), v = G.attributes.position, w = r() * 9; for (let i = 0; i < v.count; i++) { const f = 1 + .2 * sin(v.getX(i) * 2.6 / t + w) * cos(v.getZ(i) * 2.9 / t) + .1 * sin(v.getY(i) * 6 / t + w) + .05 * sin(v.getX(i) * 11 / t + v.getZ(i) * 9 / t); v.setXYZ(i, v.getX(i) * f, v.getY(i) * f, v.getZ(i) * f); } G.computeVertexNormals(); const y = o.alt(x, k) + h; o.mete(mat, G, x, y, k, r() * 6, 0, 0, 1, sy, 1); if (t > 1.2 && h < 1) { o.chocaC(x, k, t * .85, y - 1, y + t * sy * .8); o.col.at(-1).tipo = 'roca'; } };
  // la grieta: derrumbe a los lados y la repisa quemada de tanto posarse
  for (const l of [-1, 1]) { piedra('rocaNegra', bx + l * 11.6, bz + 3.6, 2.7, 1.6); piedra('rocaNegra', bx + l * 14.5, bz + 6, 1.9, 1.2); piedra('rocaNegra', bx + l * 17, bz + 3.5, 3, 1.4); piedra('rocaNegra', rx + l * (rr + 4), rz + 5, 1 + r() * .5); }
  for (let i = 0; i < 18; i++) { const a = r() * T, q = sqrt(r()) * rr, x = rx + sin(a) * q, k = rz + cos(a) * q; o.mete('rocaNegra', new THREE.CircleGeometry(.8 + r() * 1.7, 9).rotateX(-Math.PI / 2), x, o.alt(x, k) + .05, k, r() * 6); } o.antorcha(bx - 9.2, bz - 2, o.alt(bx, bz) + 3.2, true); o.antorcha(bx + 9.2, bz - 2, o.alt(bx, bz) + 3.2, false);
  // la caverna: columnas, agujas, grietas encendidas y fuegos de los cuidadores
  const colgante = (x, k, l, g) => o.mete('rocaNegra', new THREE.ConeGeometry(g, l, 7, 3).rotateX(Math.PI), x, cotas.techo(x, k) - l / 2 + .6, k, r() * 6), libre = (x, k, m) => Object.values(ENTRANAS.camas).every(([a, b]) => H(a - x, b - k) > m) && H(x - sx, k + 160) > 13 && abs(x + 58) > 6 && H(x + 38, k + 159) > 9; /* ni delante de la salida al castillo */
  for (let i = 0; i < 150; i++) { const a = r() * T, q = sqrt(r()) * .93, x = sx + sin(a) * A * q, k = sz + cos(a) * F * q; if (cotas.hondo(x, k) < .93) colgante(x, k, 1.6 + r() * r() * 7, .3 + r() * .7); }
  let col = 0; for (let i = 0; i < 260 && col < 7; i++) { const a = r() * T, q = .5 + r() * .38, x = sx + sin(a) * A * q, k = sz + cos(a) * F * q; if (!libre(x, k, 15.5)) continue; const y = o.alt(x, k), h = cotas.techo(x, k) - y, G = new THREE.CylinderGeometry(2.7, 3.3, h + 2, 14, 9), v = G.attributes.position; for (let j = 0; j < v.count; j++) { const t = v.getY(j) / (h / 2), g = .55 + .5 * t * t + .1 * sin(v.getY(j) * 2.1 + j); v.setX(j, v.getX(j) * g); v.setZ(j, v.getZ(j) * g); } G.computeVertexNormals(); o.mete('rocaNegra', G, x, y + h / 2, k); o.chocaC(x, k, 2.3, y - 1, y + h); o.col.at(-1).tipo = 'roca'; col++; }
  for (const [i, p] of borde.entries()) { if (i % 2 && p.z > -156) continue; const a = Math.atan2(sx - p.x, sz - p.z), L = 2.2 + r() * 3, G = new THREE.PlaneGeometry(1, L, 1, 9), gv = G.attributes.position; /* una grieta: quebrada, fina y acabada en punta; antes eran óvalos que parecían farolillos */ for (let n = 0; n < 10; n++) { const u = n / 9, m = (r() - .5) * .42 * sin(Math.PI * u), w = .012 + (.04 + r() * .09) * sin(Math.PI * u); gv.setX(n * 2, m - w); gv.setX(n * 2 + 1, m + w); } o.mete('brasaRoca', G, p.x + sin(a) * .7, p.y + 1 + r() * 3, p.z + cos(a) * .7, a, 0, (r() - .5) * 1.1); }
  for (const [x, k, l] of [[-46, -156, true], [-71, -156, false], [-42, -199, true], [-76, -199, true]]) o.brasero(x, k, l);
  return ids.filter(id => ENTRANAS.camas[id]).map(id => {
    const [x, k, ry] = ENTRANAS.camas[id], g = GUARIDAS[id], m = medidas(id), R = max(m.ancho, m.fondo) * .78, idd = `${z.id}:guarida:${id}`, cama = V3(x, k), repisa = V3(rx, rz), umbral = V3(bx, bz + 3), garganta = V3(-61, -138), sala = V3(sx, -164);
    if (g.resto === 'huesos') for (let i = 0; i < 40; i++) { const a = r() * T, q = R * (.55 + r() * .6), X = x + sin(a) * q, Z = k + cos(a) * q, y = o.alt(X, Z); r() < .6 ? o.mete('hueso', new THREE.CapsuleGeometry(.07 + r() * .06, .7 + r() * 1.3, 3, 7), X, y + .1, Z, r() * 6, 0, Math.PI / 2) : o.mete('hueso', new THREE.TorusGeometry(.6 + r() * .6, .06, 6, 12, 2.4), X, y, Z, r() * 6); }
    else if (g.resto === 'nido') { for (let i = 0; i < 130; i++) { const a = r() * T, q = R * (.92 + r() * .14), X = x + sin(a) * q, Z = k + cos(a) * q; o.mete(i % 4 ? 'paja' : 'tablas', new THREE.CylinderGeometry(.05, .08, 2.4 + r() * 1.6, 5), X, o.alt(X, Z) + .25 + r() * .5, Z, a + Math.PI / 2 + (r() - .5) * .7, 0, Math.PI / 2 + (r() - .5) * .3); } for (const a of [-1, 0, 1]) { const X = x + 13.2, Z = k + a * 1.1; o.mete(['oro', 'marmol', 'ocre'][a + 1], new THREE.SphereGeometry(.42, 16, 12).scale(1, 1.35, 1), X, o.alt(X, Z) + .45, Z, a, .2); } }
    else for (let j = 0; j < 3; j++) for (let i = 0; i < 26; i++) { const a = i * .27 + j * 2.1, q = R * (.4 + i * .028), X = x + sin(a) * q, Z = k + cos(a) * q; o.mete('rocaNegra' /* surcos de garra, no tizas */, new THREE.BoxGeometry(.13, .04, 1.25), X, o.alt(X, Z) + .01, Z, a + Math.PI / 2); }
    const reposo = [{ id: idd + ':reposo:cama', p: cama, rumbo: ry, dentro: true }, { id: id0 + ':reposo:sala', p: sala, rumbo: 0, dentro: true }, { id: id0 + ':reposo:repisa', p: repisa, rumbo: 0, dentro: false }], alto = cotas.techo(bx, bz - 2) - o.alt(bx, bz - 2), cartel = V3(x + sin(ry) * (R + 2), k + cos(ry) * (R + 2));
    return { homeRoostId: idd, comparte: id0, dragon: id, centro: cama, rumbo: ry, plataforma: { p: repisa, r: rr }, umbral, cama, medidas: m, entrada: { p: umbral, rumbo: Math.PI, ancho: ENTRANAS.ancho * 2, alto }, salida: { p: umbral, rumbo: 0, ancho: ENTRANAS.ancho * 2, alto }, limites: borde, suelo: cama.y, alturaLibre: cotas.techo(x, k) - cama.y, colisiones: techos, aproximacion: { p: V3(rx - 20, rz + 34, rc + 24), rumbo: Math.atan2(20, -34) }, despegue: { p: repisa, rumbo: -.5 }, reposo, aterrizajes: [{ id: id0 + ':aterrizaje:repisa', p: repisa, r: rr }], ruta: { entrar: [repisa, umbral, garganta, sala, cama], salir: [cama, sala, garganta, umbral, repisa] }, territoryRadius: 120, ocupado: false, titulo: g.titulo, dice: g.dice, cartel };
  });
}
/** Fuera de Rocadragón no hay cueva: un claro fijo por dragón, el mismo para todos los que entren en el lugar, venga quien venga. */
export function posaderos(z, o, ids) {
  const l = []; for (const id of ids) { const s = busca(z, o, id, l); if (!s) continue; const [x, k, ry] = s, m = medidas(id), p = new THREE.Vector3(x, o.alt(x, k), k), id0 = `${z.id}:posadero:${id}`, r = m.plaza;
    l.push({ homeRoostId: id0, dragon: id, centro: p, rumbo: ry, plataforma: { p, r }, umbral: p, cama: p, medidas: m, entrada: null, salida: null, limites: [], suelo: p.y, alturaLibre: null, colisiones: [], aproximacion: { p: new THREE.Vector3(x + sin(ry) * 38, p.y + 24, k + cos(ry) * 38), rumbo: ry + Math.PI }, despegue: { p, rumbo: ry }, reposo: [{ id: id0 + ':reposo:claro', p, rumbo: ry, dentro: false }], aterrizajes: [{ id: id0 + ':aterrizaje:claro', p, r }], ruta: { entrar: [p], salir: [p] }, territoryRadius: 90, ocupado: false, abierta: true }); } return l;
}
