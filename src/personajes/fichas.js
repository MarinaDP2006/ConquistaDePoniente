// Las 27 personas: cuerpo, cara, porte, vestimenta canónica fija y arma. Nada de trajes que se cambian: cada cual es quien es.
import * as THREE from 'three';
import * as A from './armas.js';
import * as P from './piezas.js';
import { NOMBRES } from './nombres.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), R = (x, y, z) => new THREE.Euler(x, y, z);

// ---------- hechuras que se repiten en el patrón (no en el resultado) ----------
const calzas = (t, color, tela = 'lana') => t.prenda({ pierna: [0, 1.75], torso: [-1, .12], grosor: .005, tela, color, sub: 0 });
const botas = (t, color, alto = 1.18, o = {}) => t.prenda({ pierna: [alto, 9], pie: true, grosor: (h, a, z) => z === 4 ? .011 : .012, alisa: 2, tela: 'cuero', color, escala: .16, brillo: .15, ribete: { tela: 'cuero', color, r: .004 }, ...o });
const cinto = (t, color, h = .16, o = {}) => t.pano({ tipo: 'cinto', de: h + .045, a: h - .045, margen: .03, filas: 2, tela: 'cuero', color, escala: .12, ribete: { tela: 'cuero', color, r: .003 }, ...o });
const hebilla = (t, color = '#c9a24a', h = .16, piedra) => t.cuelga(A.broche(color, .024, piedra), 'Spine', t.punto(h, 0, .036));
const guantes = (t, color) => t.prenda({ piel: true, brazo: [1.68, 9], grosor: .0028, alisa: 0, sub: 0, tela: 'cuero', color, escala: .1 });
const envaina = (t, obj, r) => ((t.vainas ??= []).push(obj), r);
const alCinto = (t, obj, lado = 1, h = .13, ang = 1.45, inc = .28) => envaina(t, obj, t.cuelga(obj, 'Hips', t.punto(h, lado * ang, .045), R(Math.PI - inc, 0, lado * -.12)));
const aLaEspalda = (t, obj, lado = 1, h = .98, inc = .55) => envaina(t, obj, t.cuelga(obj, 'Spine2', t.punto(h, Math.PI, .11).add(V(lado * .2, .12, 0)), R(.1, 0, lado * (Math.PI - inc))));
const enMano = (t, obj, L = 'Right', rot = R(0, 0, 0)) => (t.manos ??= []).push({ obj, L, rot });
const enCabeza = (t, obj, dy = .15, dz = .012, inc = -.12) => t.cuelga(obj, 'Head', t.h.Head.pos.clone().add(V(0, dy, dz)), R(inc, 0, 0));
const enPecho = (t, obj, h, ang, sep = .02, hueso = 'Spine2') => t.cuelga(obj, hueso, t.punto(h, ang, sep), R(0, ang, 0));
const pieles = (t, color, o = {}) => t.pelaje({ corte: { torso: [.86, 1.2], brazo: [0, .16] }, n: 2100, largo: .085, ancho: .05, color, cae: .55, base: .02, ...o });
const capa = (t, color, o = {}) => t.pano({ tipo: 'capa', de: 1.0, a: 10.05, ang: [1.4, 4.88], brazos: .06, margen: .03, vuelo: .13, pliegues: .022, nP: 5, tela: 'lana', color, escala: .3, ...o });
const falda = (t, o) => t.pano({ de: .2, a: 10.012, margen: .016, vuelo: .27, pliegues: .018, nP: 8, ...o });
const correas = async (t, color, lado = 1) => { const pos = [], uv = [], ix = [], n = 28, X = V(0, 0, 1); for (let i = 0; i <= n; i++) { const s = i / n, a = lado * (-.95 + 2.1 * s), p = t.punto(1.02 - s * .84, a, .034), q = t.punto(1.02 - (s + .02) * .84, lado * (-.95 + 2.1 * (s + .02)), .034), d = q.sub(p).normalize(), nn = V(Math.sin(a), 0, Math.cos(a)), w = d.cross(nn).normalize(); for (const k of [-1, 1]) { pos.push(...p.clone().addScaledVector(w, k * .02).toArray()); uv.push(k * .1, s * 4); } if (i) { const o = i * 2; ix.push(o - 2, o - 1, o, o - 1, o + 1, o); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return t.cuelga(new THREE.Mesh(g, await t.material({ tela: 'cuero', color, escala: 1 })), 'Spine1', V(0, 0, 0)); };
const placas = async (t, o) => { await t.prenda({ torso: [.14, .93], grosor: .024, alisa: 7, ...o }); await t.prenda({ brazo: [-.2, .52], torso: [.82, 9], borde: 3, grosor: .026, alisa: 6, abierto: 1.02, ...o }); await t.prenda({ brazo: [1.18, 1.86], grosor: .017, alisa: 3, ...o }); };
const grebas = (t, o) => t.prenda({ pierna: [1.08, 1.88], grosor: .02, alisa: 3, ...o });

const mechon = (t, i) => t.av.getConfig().hairColor;
const diadema = (t, { y = .1, r = .01 } = {}) => { const h = t.h.Head.pos, p = []; for (let i = 0; i <= 18; i++) { const a = -1.25 - i / 18 * 3.78; p.push(V(Math.sin(a) * .088, h.y + y - .03 * Math.cos(a) * -1, h.z + .012 + Math.cos(a) * .104)); } return t.trenza(p, { r, color: mechon(t) }); };
const colgante = (t, lado, { r = .0105, largo = .3 } = {}) => { const h = t.h.Head.pos, b = t.punto(.86, lado * .5, .045), c = t.punto(.86 - largo, lado * .42, .05); return t.trenza([V(lado * .082, h.y + .07, h.z + .0), V(lado * .086, h.y - .02, h.z + .01), b.clone().lerp(V(lado * .1, h.y - .07, h.z + .03), .5), b, c], { r, color: mechon(t) }); };

const F = {};
const pon = (id, casa, d) => F[id] = { id, casa, nombre: NOMBRES[id], ...d };

// ============ TARGARYEN ============
pon('daenerys', 'targaryen', { titulo: 'Madre de Dragones', transporte: 'dragon', estilo: 'Mando', sexo: 'f', humor: 'altivez', porte: { pose: 'juntas', pecho: .5, contoneo: 1.2, zancada: .92 },
  cuerpo: { age: .07, muscle: .45, weight: .4, height: .36, cupSize: .4, skin: 'young_caucasian_female', skinTint: '#fff3ec', eyes: 'violeta', eyebrows: 'eyebrow009', eyebrowColor: '#8d7a63', hair: 'long01', hairColor: '#f1e8d6', detalle: { headOval: .5, cheekBones: .2, eyeSize: .4, noseWidth: -.3, noseLength: -.2, noseTip: .2, upperLip: .35, lowerLip: .45, jaw: -.55, chinHeight: -.15, browAngle: .25, chinWidth: -.3, eyeSpacing: .15, noseTipWidth: -.2, cupidsBow: .4 } },
  async viste(t) {
    await calzas(t, '#1c1a1d', 'cuero'); await botas(t, '#151216', 1.02);
    await t.prenda({ torso: [-.1, 1.06], cuello: 1.14, brazo: [0, 1.93], grosor: .013, tela: 'escamas', color: '#4a454c', escala: .2, metal: .55, ribete: { tela: 'cuero', color: '#17141a', r: .004 } });
    await t.pano({ de: .2, a: 10.2, ang: [.16, 6.12], vuelo: .3, pliegues: .02, margen: .02, tela: 'terciopelo', color: '#26222a', escala: .3, ribete: { tela: 'martillado', color: '#a9adb4', r: .003 } });
    await t.prenda({ brazo: [-.2, .42], torso: [.86, 9], abierto: .95, grosor: .026, tela: 'escamasGrandes', color: '#6b1218', escala: .2, alisa: 4, ribete: { tela: 'martillado', color: '#c2c6cc', r: .003 } });
    await capa(t, '#7a0f18', { tela: 'terciopelo', ang: [1.35, 4.93], cola: .1 }); await cinto(t, '#17141a', .16);
    for (const [r, dy] of [[.5, 0], [.62, -.05], [.74, -.1]]) t.cuelga(A.cadena([t.punto(.96, -.85, .035), t.punto(.8 + dy, -.4 * r, .035), t.punto(.74 + dy, 0, .035), t.punto(.8 + dy, .4 * r, .035), t.punto(.96, .85, .035)], { color: '#d5d8dc' }), 'Spine2', V(0, 0, 0));
    diadema(t); diadema(t, { y: .07, r: .008 }); colgante(t, 1); colgante(t, -1);
    for (const s of [-1, 1]) enPecho(t, A.broche('#d5d8dc', .026, '#8a0d18'), .96, s * .85, .042); enPecho(t, A.broche('#d5d8dc', .022, '#8a0d18'), .74, 0, .036);
    await P.cuelloAlto(t, { tela: 'escamas', color: '#3b373d', metal: .5, escala: .2, alto: .05, abre: .012, hueco: .35 });
  } });
pon('rhaenyra', 'targaryen', { titulo: 'La Reina Negra', transporte: 'dragon', estilo: 'Mando', sexo: 'f', humor: 'serio', porte: { pose: 'juntas', abre: .1, pecho: .6, zancada: .9, contoneo: 1.1 },
  cuerpo: { age: .2, muscle: .5, weight: .56, height: .47, cupSize: .55, skin: 'young_caucasian_female2', skinTint: '#fff1ea', eyes: 'violeta', eyebrows: 'eyebrow008', eyebrowColor: '#9b8767', hair: 'long01', hairColor: '#eadab4', detalle: { headSquare: .25, jaw: -.15, cheekBones: .3, noseHump: .15, eyeTilt: .15, upperLip: .1, lowerLip: .25, browDepth: .2, chinProminence: .25, faceFat: .1, chinWidth: -.1, headHeight: .2, noseLength: .15, nostrils: -.2, mouthWidth: .1 } },
  async viste(t) {
    await t.prenda({ torso: [-.2, 1.02], brazo: [0, 1.9], uve: [.42, .82], grosor: .011, color: '#17131a', hilo: '#8c1a22', motivos: 4, escala: .34, ribete: { tela: 'martillado', color: '#b88a3a', r: .0035 } });
    await falda(t, { color: '#17131a', hilo: '#7d161e', motivos: 3, escala: .5, vuelo: .33, ang: [.28, 6.0], cola: .16, ribete: { tela: 'martillado', color: '#b88a3a', r: .004 } });
    await falda(t, { tela: 'seda', color: '#8a131d', escala: .4, vuelo: .29, margen: .01 }); await botas(t, '#120d10', 1.6);
    await t.prenda({ brazo: [-.2, .4], torso: [.88, 9], abierto: 1.0, grosor: .022, tela: 'escamas', color: '#7e1a20', escala: .2, alisa: 4, ribete: { tela: 'martillado', color: '#b88a3a', r: .003 } });
    await cinto(t, '#8c6a2a', .17, { tela: 'martillado' }); await capa(t, '#120f14', { tela: 'terciopelo', ang: [1.5, 4.78], cola: .2, vuelo: .15 }); enCabeza(t, A.corona('targaryen', .088, .106)); diadema(t, { y: .05, r: .012 });
    t.cuelga(A.cadena([t.punto(1.0, -.7, .02), t.punto(.88, -.2, .018), t.punto(.84, 0, .018), t.punto(.88, .2, .018), t.punto(1.0, .7, .02)], { color: '#6d7177', r: .006 }), 'Spine2', V(0, 0, 0)); enPecho(t, A.broche('#6d7177', .018, '#a3101c'), .84, 0, .02);
    await P.mangas(t, { tela: 'terciopelo', color: '#17131a', forro: '#8a131d', filo: '#b88a3a', caida: .3 }); await P.cuelloAlto(t, { tela: 'terciopelo', color: '#17131a', alto: .07 });
  } });
pon('daemon', 'targaryen', { titulo: 'El Príncipe Canalla', transporte: 'dragon', estilo: 'Duelo', sexo: 'm', humor: 'burla', sombra: 0, porte: { pose: 'empunadura', pecho: .6, zancada: 1.06, hombros: .02, cabeza: .06 },
  cuerpo: { age: .29, muscle: .64, weight: .43, height: .6, skin: 'middleage_caucasian_male', skinTint: '#fff0e8', eyes: 'violeta', eyebrows: 'eyebrow010', eyebrowColor: '#a4977f', hair: 'long01', hairColor: '#eee6d4', detalle: { headRectangular: 0, headHeight: .25, foreheadHeight: .3, browDepth: .45, cheekBones: .6, cheekVolume: -.5, jaw: .3, chinHeight: .3, noseLength: .2, noseHump: .2, lowerLip: -.2, eyeOpening: -.2, headWidth: -.2, eyeSpacing: -.15, noseTipWidth: -.2, chinProminence: .25 } },
  async viste(t) {
    await calzas(t, '#16151a', 'cuero'); await botas(t, '#0f0e12', 1.1); await grebas(t, { tela: 'acero', color: '#2b2d33', metal: 1, ribete: { tela: 'martillado', color: '#6e1a1d', r: .003 } });
    await t.prenda({ torso: [-.25, 1.05], cuello: 1.12, brazo: [0, 1.95], grosor: .01, tela: 'malla', color: '#53565d', escala: .09 });
    await placas(t, { tela: 'escamas', color: '#3a3c45', escala: .2, metal: .9, ribete: { tela: 'martillado', color: '#8a1c20', r: .004 } }); await t.blason({ h: .68, tam: .27, tinte: '#a41c22', metal: .5, grosor: .031 });
    await t.pano({ de: .2, a: -.55, ang: [-Math.PI, Math.PI], vuelo: .22, margen: .02, tela: 'escamas', color: '#33353d', metal: .8, ribete: { tela: 'martillado', color: '#8a1c20', r: .003 } }); await cinto(t, '#1b1214', .17); hebilla(t, '#a3a7ad', .17, '#8a0d18');
    await capa(t, '#5d0d13', { ang: [1.4, 4.88] }); alCinto(t, A.espada({ l: .88, w: .042, guarda: '#6d6f76', guardaL: .19, valyrio: 1, vaina: '#1a1416', piedra: '#8a0d18' })); await guantes(t, '#141116');
    await P.lamas(t, { n: 5, perfil: 'punta', color: '#30323a', filo: '#8a1c20' }); await P.gorjal(t, { color: '#30323a', filo: '#8a1c20' }); await P.escarcelas(t, { n: 4, perfil: 'punta', color: '#30323a', filo: '#8a1c20' });
  } });
// ============ STARK ============
pon('ned', 'stark', { titulo: 'Señor de Invernalia', estilo: 'Mando', sexo: 'm', humor: 'serio', barba: { estilo: 'cerrada', largo: .02, color: '#4a3c31' }, porte: { pose: 'firme', peso: 1.1, ritmo: 1.2, brazos: .8 },
  cuerpo: { age: .3, muscle: .62, weight: .53, height: .52, skin: 'middleage_caucasian_male', eyes: 'grey', eyebrows: 'eyebrow012', eyebrowColor: '#3b2d24', hair: 'long01', hairColor: '#4a382b', detalle: { headHeight: .35, headWidth: -.1, noseLength: .3, noseBridge: .2, browDepth: .3, eyeBags: .4, eyeTilt: -.25, jaw: .15, mouthCorners: -.2, cheekVolume: -.2, eyeSpacing: -.1, noseTipWidth: .2, foreheadHeight: .2 } },
  async viste(t) {
    await calzas(t, '#2c2723'); await botas(t, '#2a1d15', 1.1); await t.prenda({ torso: [-.3, 1.05], cuello: 1.1, brazo: [0, 1.95], grosor: .012, tela: 'gambeson', color: '#5b5750', escala: .3 });
    await t.prenda({ torso: [-.12, .95], grosor: .021, tela: 'cuero', color: '#3d2f25', escala: .22, remaches: { cada: 23, color: '#9aa0a6', r: .005 }, ribete: { tela: 'cuero', color: '#241a14' } }); await t.pano({ de: .18, a: -.75, vuelo: .24, pliegues: .012, margen: .02, tela: 'lana', color: '#4c4943' });
    await t.prenda({ brazo: [1.2, 1.86], grosor: .016, tela: 'cuero', color: '#33251c', ribete: { tela: 'cuero', color: '#201610' } }); await cinto(t, '#2b1d14', .16); hebilla(t, '#a9adb2');
    await capa(t, '#4a4843', { ang: [1.4, 4.88], pliegues: .03, vuelo: .15 }); await pieles(t, '#8a8177', { n: 2600, largo: .1 }); for (const s of [-1, 1]) enPecho(t, A.broche('#b9bec4', .024), .9, s * .5, .055);
    aLaEspalda(t, A.espada({ l: 1.18, w: .075, puno: .3, guardaL: .27, valyrio: 1, vaina: '#4a382b', guarda: '#787c82' }), -1, .9, .5);
    await correas(t, '#2b1d14', 1); await correas(t, '#2b1d14', -1); await P.enCinto(t, 'bolsa', -.95, { color: '#3a281c', metal: '#a9adb2' });
  } });
pon('jon', 'stark', { soldado: true, titulo: 'Hermano de la Guardia de la Noche', estilo: 'Duelo', sexo: 'm', humor: 'tristeza', barba: { estilo: 'cerrada', largo: .012, color: '#1f1814', n: 1300 }, porte: { pose: 'empunadura', cabeza: -.03, encorva: .06 },
  cuerpo: { age: .06, muscle: .6, weight: .42, height: .44, skin: 'young_caucasian_male', eyes: 'grey', eyebrows: 'eyebrow012', eyebrowColor: '#17110e', hair: 'rehmanpolanski_hair_bun_brown', hairColor: '#2b201b', detalle: { headHeight: .3, headWidth: -.25, noseLength: .1, noseWidth: -.15, lowerLip: .35, upperLip: .1, eyeTilt: -.2, browDepth: .25, cheekVolume: -.25, jaw: -.1, cheekBones: .2, eyeSize: .15, chinHeight: -.1 } },
  async viste(t) {
    await calzas(t, '#141416'); await botas(t, '#121113', 1.05); await t.prenda({ torso: [-.3, 1.05], cuello: 1.1, brazo: [0, 1.95], grosor: .013, tela: 'gambeson', color: '#232327', escala: .26 });
    await t.prenda({ torso: [-.15, .96], grosor: .022, tela: 'cuero', color: '#1b1a1c', escala: .2, ribete: { tela: 'cuero', color: '#0d0d0f' }, remaches: { cada: 31, color: '#5b5f65' } }); await t.pano({ de: .18, a: -.8, ang: [.18, 6.1], vuelo: .22, margen: .02, pliegues: .01, tela: 'cuero', color: '#1c1b1d' });
    await cinto(t, '#0f0e10', .16); hebilla(t, '#8f949a'); await correas(t, '#121113', 1); await guantes(t, '#111012'); await capa(t, '#121214', { ang: [1.4, 4.88], pliegues: .032, vuelo: .15 }); await pieles(t, '#2a2725', { n: 3000, largo: .115 });
    alCinto(t, A.espada({ l: .92, w: .052, puno: .19, pomo: 'lobo', valyrio: 1, vaina: '#17151a', guarda: '#7d8188' }));
    await correas(t, '#121113', -1); await P.cordones(t, { de: .5, a: .22, n: 5 });
  } });
pon('arya', 'stark', { titulo: 'La niña sin nombre, ya mujer', estilo: 'Sigilo', sexo: 'f', humor: 'serio', porte: { pose: 'espalda', zancada: .88, brazos: .7, ritmo: 2, contoneo: .5 },
  cuerpo: { age: 0, muscle: .52, weight: .38, height: .24, cupSize: .12, skin: 'young_caucasian_female2', eyes: 'grey', eyebrows: 'eyebrow001', eyebrowColor: '#2e211a', hair: 'culturalibre_hair_01', hairColor: '#4b382b', detalle: { headHeight: .35, headRound: .1, noseLength: .15, noseWidth: -.1, eyeSize: .4, jaw: -.2, lowerLip: -.1, upperLip: -.25, browHeight: -.2, earSize: .15, headWidth: -.15, chinProminence: .15 } },
  async viste(t) {
    await calzas(t, '#33302e'); await botas(t, '#2b1f18', 1.05); await t.prenda({ torso: [-.25, 1.02], brazo: [0, 1.9], grosor: .01, tela: 'lana', color: '#4c4f52', escala: .22, sub: 1 });
    await t.prenda({ torso: [-.12, .98], brazo: [0, .3], grosor: .018, tela: 'gambeson', color: '#4a3628', escala: .3, ribete: { tela: 'cuero', color: '#241710' } }); await t.pano({ de: .16, a: -.55, vuelo: .2, margen: .018, tela: 'cuero', color: '#4a3628', ang: [.2, 6.08] }); await cinto(t, '#20150f', .15); hebilla(t, '#9aa0a6', .15);
    await t.prenda({ brazo: [1.15, 1.85], grosor: .014, tela: 'cuero', color: '#2b1e17', ribete: { tela: 'cuero', color: '#17100c' } }); await capa(t, '#3a3c3d', { ang: [2.0, 5.5], a: 10.45, pliegues: .015 });
    alCinto(t, A.espada({ l: .66, w: .02, puno: .11, guardaL: .08, vaina: '#1f1712', guarda: '#aeb3b9' }), 1); alCinto(t, A.daga({ vaina: '#2b1c14', guarda: '#cdb27a', piedra: '#8a0d18' }), -1, .12, 1.3);
    await P.capucha(t, { color: '#34373a' }); await P.cordones(t, { de: .9, a: .28, n: 8 }); await P.enCinto(t, 'bolsa', -.5, { color: '#3a281c' });
  } });
// ============ LANNISTER ============
pon('tyrion', 'lannister', { titulo: 'El Gnomo', estilo: 'Intriga', sexo: 'm', humor: 'burla', enano: 1.16, barba: { estilo: 'cerrada', largo: .011, color: '#8a6a3f', n: 1100 }, porte: { pose: 'copa', contoneo: 2.6, apertura: .1, zancada: .8 },
  cuerpo: { age: .22, muscle: .55, weight: .56, height: 0, proportions: 0, extra: {}, skin: 'middleage_caucasian_male', eyes: 'green', eyebrows: 'eyebrow012', eyebrowColor: '#8f7444', hair: 'short04', hairColor: '#d8b878', detalle: { foreheadHeight: .6, foreheadSlope: .5, browDepth: .6, noseWidth: .3, noseDepth: -.4, jaw: .3, chinWidth: .3, headWidth: .3, eyeBags: .3, mouthWidth: .15 } },
  async viste(t) {
    await calzas(t, '#1a1214', 'cuero'); await botas(t, '#1d1010', 1.15); await t.prenda({ torso: [-.25, 1.04], cuello: 1.1, brazo: [0, 1.9], grosor: .011, color: '#5b0f16', hilo: '#a57b32', motivos: 4, escala: .28, ribete: { tela: 'martillado', color: '#c79a42', r: .003 } });
    await t.prenda({ torso: [-.1, .98], brazo: [0, .26], abierto: .2, grosor: .02, tela: 'cuero', color: '#231518', escala: .2, ribete: { tela: 'martillado', color: '#c79a42', r: .003 } }); await t.pano({ de: .16, a: -.7, ang: [.25, 6.03], vuelo: .25, margen: .02, tela: 'cuero', color: '#231518', ribete: { tela: 'martillado', color: '#c79a42', r: .003 } });
    await cinto(t, '#1a1011', .15); hebilla(t, '#d3a54a', .15); enPecho(t, A.broche('#d3a54a', .018), .84, .42, .03); enMano(t, A.copa(), 'Right');
    await P.botones(t, { ang: .2, n: 7, a: .3, r: .0075, color: '#d3a54a' }); await P.enCinto(t, 'bolsa', .75, { color: '#4a1218', metal: '#d3a54a' }); await P.cuelloAlto(t, { tela: 'cuero', color: '#231518', alto: .055, abre: .02 });
  } });
pon('jaime', 'lannister', { soldado: true, titulo: 'El Matarreyes, de la Guardia Real', estilo: 'Duelo', sexo: 'm', humor: 'burla', sombra: .28, porte: { pose: 'empunadura', pecho: .7, zancada: 1.05, ritmo: 1.3 },
  cuerpo: { age: .2, muscle: .68, weight: .46, height: .6, skin: 'young_caucasian_male2', eyes: 'green', eyebrows: 'eyebrow010', eyebrowColor: '#8a6b3b', hair: 'short01', hairColor: '#e0b765', detalle: { headSquare: .35, jaw: .45, chinWidth: .2, chinCleft: .4, cheekBones: .5, noseLength: .1, noseBridge: .2, eyeOpening: -.1, lowerLip: .1, mouthCorners: .25, headHeight: .15, noseTipWidth: -.1, cheekVolume: -.2, eyeSpacing: .1 } },
  async viste(t) {
    await calzas(t, '#ded7c6'); await botas(t, '#5a4024', 1.1); await grebas(t, { tela: 'martillado', color: '#d7a548', ribete: { tela: 'martillado', color: '#f3dfae', r: .003 } });
    await t.prenda({ torso: [-.25, 1.06], cuello: 1.12, brazo: [0, 1.95], grosor: .01, tela: 'malla', color: '#cfb37a', escala: .09 }); await placas(t, { tela: 'martillado', color: '#d8a84c', escala: .4, ribete: { tela: 'martillado', color: '#f6e6bd', r: .004 } }); await t.blason({ h: .68, tam: .22, tinte: '#8c5a16', metal: .8, grosor: .031 });
    await t.pano({ de: .2, a: -.45, vuelo: .28, margen: .02, tela: 'martillado', color: '#d1a046', ribete: { tela: 'martillado', color: '#f6e6bd', r: .004 } }); await cinto(t, '#efe8d8', .17); hebilla(t, '#e3b75a', .17);
    await capa(t, '#efece4', { ang: [1.4, 4.88], pliegues: .028, vuelo: .15 }); await guantes(t, '#5a4024'); alCinto(t, A.espada({ l: .88, w: .05, pomo: 'leon', guarda: '#d9a63e', vaina: '#efe8d8' })); for (const s of [-1, 1]) enPecho(t, A.broche('#f0d28a', .026), .93, s * .6, .05);
    await P.lamas(t, { n: 5, color: '#d8a84c', tela: 'martillado', filo: '#f6e6bd' }); await P.gorjal(t, { color: '#d8a84c', tela: 'martillado', filo: '#f6e6bd' }); await P.escarcelas(t, { n: 5, color: '#d8a84c', tela: 'martillado', filo: '#f6e6bd' });
  } });
pon('cersei', 'lannister', { titulo: 'La Leona de la Roca', estilo: 'Intriga', sexo: 'f', humor: 'altivez', porte: { pose: 'juntas', pecho: .6, zancada: .85, cabeza: .05, contoneo: 1.3 },
  cuerpo: { age: .2, muscle: .42, weight: .46, height: .52, cupSize: .55, skin: 'young_caucasian_female', eyes: 'green', eyebrows: 'eyebrow004', eyebrowColor: '#8c6c3c', hair: 'long01', hairColor: '#e3b964', detalle: { headHeight: .15, cheekBones: .4, cheekVolume: -.2, noseLength: .1, noseWidth: -.35, upperLip: .25, lowerLip: .1, mouthCorners: -.2, jaw: -.25, eyeTilt: .35, browAngle: .4, chinWidth: -.25, eyeSpacing: -.15, noseTipWidth: -.35, cupidsBow: .4 } },
  async viste(t) {
    await t.prenda({ torso: [-.2, 1.0], brazo: [0, 1.0], uve: [.46, .8], grosor: .01, color: '#6e0f19', hilo: '#c1933c', motivos: 4, escala: .36, ribete: { tela: 'martillado', color: '#d8aa4c', r: .004 } });
    await t.prenda({ brazo: [1.0, 1.9], grosor: .012, tela: 'seda', color: '#8a1522', ribete: { tela: 'martillado', color: '#d8aa4c', r: .003 } }); await falda(t, { color: '#6e0f19', hilo: '#b2852f', motivos: 3, escala: .55, vuelo: .33, cola: .22, ang: [.2, 6.08], ribete: { tela: 'martillado', color: '#d8aa4c', r: .004 } });
    await falda(t, { tela: 'seda', color: '#c49a48', vuelo: .28, margen: .01 }); await botas(t, '#3a1512', 1.7); await cinto(t, '#c99b40', .16, { tela: 'martillado', escala: .1 }); hebilla(t, '#e4bb62', .16, '#8a0d18'); enCabeza(t, A.corona('oro', .083, .1)); enPecho(t, A.broche('#e4bb62', .02, '#a01522'), .8, 0, .014);
    t.cuelga(A.cadena([t.punto(1.02, -.8, .012), t.punto(.86, -.25, .012), t.punto(.82, 0, .012), t.punto(.86, .25, .012), t.punto(1.02, .8, .012)], { color: '#e4bb62', r: .0035 }), 'Spine2', V(0, 0, 0));
    await P.mangas(t, { color: '#6e0f19', hilo: '#c1933c', motivos: 4, escala: .36, forro: '#c49a48', filo: '#d8aa4c', caida: .36, vuelo: .09 }); await P.cabos(t, { lado: 0, w: .02, largo: .5, tela: 'martillado', color: '#c99b40' });
  } });
// ============ BARATHEON ============
pon('robert', 'baratheon', { titulo: 'El Rey, el Demonio del Tridente', estilo: 'Fuerza', sexo: 'm', humor: 'risa', barba: { estilo: 'cerrada', largo: .07, color: '#1b1614', n: 2600 }, porte: { pose: 'jarra', peso: 1.8, apertura: .11, contoneo: 1.8, zancada: .95, ritmo: 1.1 },
  cuerpo: { age: .33, muscle: .52, weight: 1, height: .78, skin: 'middleage_caucasian_male', skinTint: '#ffe4d8', eyes: 'deepblue', eyebrows: 'eyebrow012', eyebrowColor: '#14100e', hair: 'culturalibre_hair_02', hairColor: '#1d1816', detalle: { faceFat: .65, belly: 1, waist: .6, neckWidth: .5, headWidth: .3, jaw: .3, noseWidth: .35, cheekVolume: .4, eyeBags: .4, shoulders: .35 } },
  async viste(t) {
    await calzas(t, '#1f1b19'); await botas(t, '#2a1c13', 1.12); await t.prenda({ torso: [-.35, 1.04], cuello: 1.08, brazo: [0, 1.92], grosor: .012, color: '#1d1a18', hilo: '#c08f2f', motivos: 4, escala: .4, ribete: { tela: 'martillado', color: '#cf9f3f', r: .004 } });
    await t.prenda({ torso: [-.2, .96], brazo: [0, .22], abierto: .32, grosor: .024, tela: 'terciopelo', color: '#b27f1f', ribete: { tela: 'martillado', color: '#e0b558', r: .004 } }); await t.pano({ de: .14, a: -.75, ang: [.3, 5.98], vuelo: .24, margen: .024, pliegues: .012, tela: 'terciopelo', color: '#b27f1f' }); await t.pano({ de: .14, a: -.6, vuelo: .2, margen: .014, color: '#1d1a18', hilo: '#a87b28', escala: .4 });
    await cinto(t, '#2a1a10', .1, { margen: .036 }); hebilla(t, '#d9a63e', .1); await capa(t, '#26211d', { ang: [1.4, 4.88], pliegues: .03, vuelo: .15 }); await pieles(t, '#3a2c22', { n: 2800, largo: .1 }); enCabeza(t, A.corona('astas', .09, .107));
    aLaEspalda(t, A.martillo(), 1, .5, .55);
    await P.enCinto(t, 'cuerno', -.85, { metal: '#d9a63e' }); await P.collar(t, { h: .72, r: .011, sep: .05 });
  } });
pon('stannis', 'baratheon', { titulo: 'Señor de Rocadragón', estilo: 'Mando', sexo: 'm', humor: 'serio', barba: { estilo: 'cerrada', largo: .009, color: '#2a2422', n: 1500 }, porte: { pose: 'espalda', pecho: .4, brazos: .7, ritmo: 1.1 },
  cuerpo: { age: .34, muscle: .6, weight: .42, height: .66, skin: 'middleage_caucasian_male', eyes: 'deepblue', eyebrows: 'eyebrow012', eyebrowColor: '#1c1715', hair: 'short04', hairColor: '#231e1c', detalle: { foreheadHeight: .8, cheekVolume: -.8, cheekBones: .5, jaw: .55, browDepth: .6, eyeBags: .5, mouthHeight: -.2, upperLip: -.5, lowerLip: -.4, noseLength: .25, chinWidth: .2, headHeight: .25, eyeSpacing: -.15, nostrils: -.2 } },
  async viste(t) {
    await calzas(t, '#2a2623'); await botas(t, '#241a14', 1.08); await t.prenda({ torso: [-.3, 1.05], cuello: 1.12, brazo: [0, 1.95], grosor: .011, tela: 'malla', color: '#6b6f74', escala: .09 }); await t.prenda({ torso: [-.15, .98], brazo: [0, .4], grosor: .021, tela: 'cuero', color: '#4a3b2e', escala: .22, ribete: { tela: 'cuero', color: '#251a12' }, remaches: { cada: 17, color: '#8f8a7d' } });
    await t.prenda({ brazo: [1.15, 1.88], grosor: .017, tela: 'acero', color: '#7f858b', ribete: { tela: 'cuero', color: '#2b1d14' } }); await t.pano({ de: .18, a: -.9, ang: [.15, 6.13], vuelo: .22, margen: .02, tela: 'cuero', color: '#43352a' }); await cinto(t, '#1f150f', .16); hebilla(t, '#b98d3b'); await capa(t, '#3b3630', { ang: [1.4, 4.88] }); await t.blason({ h: .68, tam: .15, tinte: '#16110d', grosor: .03 });
    await guantes(t, '#231812'); alCinto(t, A.espada({ l: .92, w: .052, guarda: '#b8862f', guardaL: .22, vaina: '#2b1d14', piedra: '#a01522' }));
    await P.tirillas(t, { n: 14, largo: .34, color: '#3a2c20', filo: '#8f8a7d' }); await P.lamas(t, { n: 3, tela: 'cuero', color: '#4a3b2e', filo: '#7f858b' }); await P.gorjal(t, { color: '#6f757b' });
  } });
pon('renly', 'baratheon', { titulo: 'Señor de Bastión de Tormentas', estilo: 'Mando', sexo: 'm', humor: 'sonrisa', sombra: .25, porte: { pose: 'jarra', pecho: .5, contoneo: 1.2 },
  cuerpo: { age: .07, muscle: .62, weight: .43, height: .7, skin: 'young_caucasian_male', eyes: 'deepblue', eyebrows: 'eyebrow009', eyebrowColor: '#17120f', hair: 'long01', hairColor: '#1c1715', detalle: { headOval: .3, jaw: .25, cheekBones: .35, noseLength: 0, mouthCorners: .35, lowerLip: .25, eyeSize: .15, chinCleft: .2, cheekVolume: .1, eyeSpacing: .15, mouthWidth: .15 } },
  async viste(t) {
    await calzas(t, '#1f2a20'); await botas(t, '#2b2015', 1.05); await grebas(t, { tela: 'acero', color: '#3f6a4a', ribete: { tela: 'martillado', color: '#d2a445', r: .003 } }); await t.prenda({ torso: [-.25, 1.05], cuello: 1.12, brazo: [0, 1.95], grosor: .01, tela: 'malla', color: '#a88b4f', escala: .09 });
    await placas(t, { tela: 'acero', color: '#2f6b42', escala: .4, ribete: { tela: 'martillado', color: '#dcae4e', r: .0045 } }); await t.blason({ h: .68, tam: .25, tinte: '#d9a63e', metal: .7, grosor: .031 }); await t.pano({ de: .2, a: -.6, vuelo: .24, margen: .02, color: '#1c1916', hilo: '#c08f2f', escala: .4, ribete: { tela: 'martillado', color: '#dcae4e', r: .003 } });
    await cinto(t, '#23180f', .17); hebilla(t, '#e0b558', .17); await capa(t, '#c79a35', { tela: 'terciopelo', ang: [1.4, 4.88] }); alCinto(t, A.espada({ l: .86, guarda: '#d9a63e', vaina: '#1f3b28', piedra: '#1f6b3c' })); enCabeza(t, A.corona('astas', .085, .1)); await guantes(t, '#2b2015');
    await P.lamas(t, { n: 4, perfil: 'concha', color: '#2f6b42', filo: '#dcae4e' }); await P.gorjal(t, { color: '#2f6b42', filo: '#dcae4e' }); await P.escarcelas(t, { n: 3, perfil: 'concha', color: '#2f6b42', filo: '#dcae4e' });
  } });
// ============ TYRELL ============
pon('margaery', 'tyrell', { titulo: 'La Rosa de Altojardín', estilo: 'Intriga', sexo: 'f', humor: 'sonrisa', porte: { pose: 'juntas', contoneo: 1.4, zancada: .88, cabeza: .07 },
  cuerpo: { age: .03, muscle: .42, weight: .42, height: .46, cupSize: .45, skin: 'young_caucasian_female2', eyes: 'brownlight', eyebrows: 'eyebrow009', eyebrowColor: '#4b3324', hair: 'long01', hairColor: '#6d4b32', detalle: { headHeart: .4, cheekBones: .25, eyeTilt: .4, noseTip: .35, noseWidth: -.25, mouthCorners: .5, upperLip: .25, lowerLip: .2, dimples: .4, chinHeight: -.1, jaw: -.45, chinWidth: -.35, eyeSize: .25, mouthWidth: .2 } },
  async viste(t) {
    await t.prenda({ torso: [-.15, .98], brazo: [0, .2], uve: [.5, .74], grosor: .01, color: '#3c7d78', hilo: '#d3b061', motivos: 5, escala: .36, ribete: { tela: 'martillado', color: '#d8b04f', r: .0035 } }); await falda(t, { color: '#3c7d78', hilo: '#c4a252', motivos: 4, escala: .55, vuelo: .31, cola: .14, pliegues: .024 }); await botas(t, '#5a4a2c', 1.72);
    await t.pano({ tipo: 'cinto', de: .27, a: .13, margen: .018, filas: 3, tela: 'martillado', color: '#c9a045', escala: .12, ribete: { tela: 'martillado', color: '#e6c674', r: .003 } }); hebilla(t, '#e6c674', .2); await capa(t, '#6fa79a', { tela: 'seda', ang: [2.0, 4.28], vuelo: .15, cola: .1, brazos: .05 }); enCabeza(t, A.corona('rosas', .084, .102), .155);
    for (const s of [-1, 1]) enPecho(t, A.broche('#d8b04f', .024), .97, s * .8, .022);
    await P.cabos(t, { lado: 0, w: .022, largo: .62, tela: 'martillado', color: '#c9a045' });
  } });
pon('olenna', 'tyrell', { titulo: 'La Reina de las Espinas', estilo: 'Intriga', sexo: 'f', humor: 'burla', porte: { pose: 'juntas', abre: .3, encorva: .28, zancada: .62, amplitud: .7, brazos: .6, ritmo: 1.8 },
  cuerpo: { age: .86, muscle: .3, weight: .48, height: .24, cupSize: .5, skin: 'old_caucasian_female', eyes: 'blue', eyebrows: 'eyebrow009', eyebrowColor: '#b5aca0', hair: null, hairColor: '#d8d3ca', clothes: ['amira01'], garmentColors: {}, detalle: { faceFat: .1, noseLength: .35, noseHump: .2, eyeBags: .5, upperLip: -.4, mouthCorners: .15, cheekBones: .4, chinProminence: .3 } },
  async viste(t) {
    const p = t.av.proxies.get('clothes:amira01'); if (p) { const m = await t.material({ tela: 'seda', color: '#cdbf9c', escala: 1 }); p.mesh.material = m; const g = p.mesh.geometry, ix = g.index.array, y = g.attributes.position, k = [], lim = t.y(1) - .035; for (let i = 0; i < ix.length; i += 3) if (y.getY(ix[i]) > lim && y.getY(ix[i + 1]) > lim && y.getY(ix[i + 2]) > lim) k.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(k); }
    await t.prenda({ torso: [-.2, 1.0], brazo: [0, 1.9], grosor: .012, color: '#54603c', hilo: '#b7994f', motivos: 4, escala: .34, ribete: { tela: 'martillado', color: '#c9a550', r: .003 } }); await falda(t, { color: '#54603c', hilo: '#a88b46', motivos: 3, escala: .5, vuelo: .3, pliegues: .02 });
    await t.prenda({ torso: [.1, .98], brazo: [0, .9], abierto: .35, grosor: .02, tela: 'terciopelo', color: '#7d6b3a', ribete: { tela: 'martillado', color: '#c9a550', r: .004 } }); await t.pano({ de: .2, a: 10.05, ang: [.45, 5.83], vuelo: .32, margen: .024, pliegues: .02, tela: 'terciopelo', color: '#7d6b3a', ribete: { tela: 'martillado', color: '#c9a550', r: .004 } }); await botas(t, '#3a3020', 1.7); enPecho(t, A.broche('#d8b04f', .028, '#3f7a45'), .8, 0, .02);
    await P.mangas(t, { tela: 'terciopelo', color: '#7d6b3a', forro: '#54603c', filo: '#c9a550', caida: .24 }); await P.collar(t, { h: .66, r: .006, sep: .034 });
  } });
pon('loras', 'tyrell', { soldado: true, titulo: 'El Caballero de las Flores', estilo: 'Duelo', sexo: 'm', humor: 'altivez', porte: { pose: 'empunadura', pecho: .6, zancada: 1, contoneo: 1.1 },
  cuerpo: { age: 0, muscle: .6, weight: .4, height: .52, skin: 'young_caucasian_male2', eyes: 'brownlight', eyebrows: 'eyebrow009', eyebrowColor: '#5a3f2a', hair: 'culturalibre_hair_01', hairColor: '#8a623d', detalle: { headOval: .4, jaw: -.1, cheekBones: .55, noseWidth: -.25, noseTip: .15, upperLip: .3, lowerLip: .4, eyeSize: .25, chinHeight: -.1, chinWidth: -.2, headHeight: .15 } },
  async viste(t) {
    await calzas(t, '#2e4a34'); await botas(t, '#4a3a28', 1.05); await grebas(t, { tela: 'acero', color: '#dfe4e8', ribete: { tela: 'martillado', color: '#c7a24b', r: .003 } }); await t.prenda({ torso: [-.25, 1.05], cuello: 1.12, brazo: [0, 1.95], grosor: .01, tela: 'malla', color: '#b8bec4', escala: .09 });
    await placas(t, { color: '#c9d0d6', hilo: '#8fa0ab', motivos: 6, alfa: .7, metal: 1.4, rug: .7, escala: .4, ribete: { tela: 'martillado', color: '#c7a24b', r: .004 } }); await t.blason({ h: .68, tam: .2, tinte: '#d9ae4a', metal: .8, grosor: .031 }); await t.pano({ de: .2, a: -.65, vuelo: .24, margen: .02, color: '#2f5a3b', hilo: '#c7a24b', escala: .4, ribete: { tela: 'martillado', color: '#c7a24b', r: .003 } });
    await cinto(t, '#3a2c1c', .17); hebilla(t, '#d9ae4a', .17); await capa(t, '#2f6040', { ang: [1.4, 4.88], tela: 'terciopelo' }); alCinto(t, A.espada({ guarda: '#d9ae4a', vaina: '#2b4a33', piedra: '#2f7d46' })); for (const s of [-1, 1]) enPecho(t, A.broche('#d9ae4a', .026), .93, s * .6, .05);
    await P.lamas(t, { n: 5, perfil: 'concha', color: '#d5dbe0', filo: '#c7a24b' }); await P.gorjal(t, { color: '#d5dbe0', filo: '#c7a24b' }); await P.escarcelas(t, { n: 4, perfil: 'concha', color: '#d5dbe0', filo: '#c7a24b' });
  } });
// ============ MARTELL ============
const pielDorne = '#dcc6b2';
pon('oberyn', 'martell', { titulo: 'La Víbora Roja', estilo: 'Duelo', sexo: 'm', humor: 'burla', barba: { estilo: 'candado', largo: .011, color: '#1a1412', n: 750 }, sombra: .25, porte: { pose: 'lanza', contoneo: 1.8, zancada: .98, puno: 'R', cabeza: .08 },
  cuerpo: { age: .27, muscle: .62, weight: .38, height: .56, skin: 'middleage_caucasian_male', skinTint: pielDorne, eyes: 'brown', eyebrows: 'eyebrow012', eyebrowColor: '#15100e', hair: 'short02', hairColor: '#1b1513', detalle: { cheekBones: .6, cheekVolume: -.45, noseLength: .3, noseHump: .35, eyeTilt: .15, eyeOpening: -.2, jaw: .1, mouthCorners: .3, browAngle: .3, foreheadHeight: .25, headHeight: .2, noseTipWidth: -.25, chinProminence: .2 } },
  async viste(t) {
    await calzas(t, '#4a2c18', 'cuero'); await botas(t, '#3a2214', 1.0); await t.prenda({ torso: [-.2, 1.0], brazo: [0, 1.0], uve: [.5, .62], grosor: .011, color: '#c9852c', hilo: '#8c3a16', motivos: 4, escala: .34, ribete: { tela: 'martillado', color: '#d9a63e', r: .0035 } }); await t.pano({ de: .2, a: 10.3, ang: [.3, 5.98], vuelo: .3, margen: .016, pliegues: .022, color: '#c9852c', hilo: '#96421a', motivos: 3, escala: .5, ribete: { tela: 'martillado', color: '#d9a63e', r: .004 } });
    await t.prenda({ torso: [.1, .9], abierto: .55, grosor: .02, tela: 'escamas', color: '#8a5a26', escala: .22, metal: .8, ribete: { tela: 'cuero', color: '#3a2214' } }); await t.prenda({ brazo: [1.1, 1.86], grosor: .016, tela: 'cuero', color: '#4a2a16', ribete: { tela: 'martillado', color: '#d9a63e', r: .003 } });
    await t.pano({ tipo: 'cinto', de: .24, a: .08, margen: .026, filas: 3, tela: 'seda', color: '#9c3a18' }); await cinto(t, '#3a2012', .17, { margen: .034 }); hebilla(t, '#e0b050', .17); enMano(t, A.lanza(), 'Right', R(0, 0, 0)); alCinto(t, A.daga({ vaina: '#4a2a16', guarda: '#d9a63e' }), 1);
    await P.cabos(t, { lado: -.45, color: '#9c3a18', largo: .5 }); await P.cuelloAlto(t, { color: '#c9852c', hilo: '#8c3a16', escala: .34, alto: .06, hueco: .75 }); await P.banda(t, { w: .02, color: '#4a2a16', lado: -1 });
  } });
pon('doran', 'martell', { titulo: 'Príncipe de Dorne', estilo: 'Mando', sexo: 'm', humor: 'serio', barba: { estilo: 'cerrada', largo: .014, color: '#6e655c', n: 1500 }, porte: { pose: 'apoyo', encorva: .22, zancada: .58, amplitud: .6, brazos: .5, ritmo: 1, puno: 'R' },
  cuerpo: { age: .5, muscle: .4, weight: .66, height: .5, skin: 'middleage_caucasian_male', skinTint: pielDorne, eyes: 'brown', eyebrows: 'eyebrow012', eyebrowColor: '#4a413a', hair: 'short04', hairColor: '#59504a', detalle: { faceFat: .35, eyeBags: .6, eyeTilt: -.2, noseWidth: .2, noseLength: .2, cheekVolume: .15, belly: .3, foreheadHeight: .4 } },
  async viste(t) {
    await t.prenda({ torso: [-.25, 1.03], cuello: 1.06, brazo: [0, 1.9], grosor: .013, tela: 'seda', color: '#d39a3a', escala: .4, ribete: { tela: 'martillado', color: '#b8862f', r: .003 } }); await falda(t, { tela: 'seda', color: '#d39a3a', vuelo: .24, pliegues: .022 }); await t.prenda({ torso: [0, 1.0], brazo: [0, .7], abierto: .4, grosor: .024, color: '#8a3414', hilo: '#d9a63e', motivos: 3, escala: .42, ribete: { tela: 'martillado', color: '#d9a63e', r: .004 } });
    await t.pano({ de: .2, a: 10.06, ang: [.48, 5.8], vuelo: .27, margen: .028, pliegues: .02, color: '#8a3414', hilo: '#c9913a', motivos: 3, escala: .5, ribete: { tela: 'martillado', color: '#d9a63e', r: .004 } }); await cinto(t, '#5c3a1c', .16); hebilla(t, '#e0b050'); await botas(t, '#5a3a20', 1.75); enMano(t, A.baston(), 'Right', R(0, Math.PI, 0)); enPecho(t, A.broche('#e0b050', .026, '#c2521a'), .82, 0, .02);
    await P.mangas(t, { color: '#8a3414', hilo: '#d9a63e', motivos: 3, escala: .42, forro: '#d39a3a', filo: '#d9a63e', caida: .26 }); await P.collar(t, { h: .7, r: .008, color: '#e0b050' });
  } });
pon('arianne', 'martell', { titulo: 'Princesa de Dorne', estilo: 'Intriga', sexo: 'f', humor: 'sonrisa', porte: { pose: 'jarra', contoneo: 1.9, zancada: .86, cabeza: .08 },
  cuerpo: { age: .07, muscle: .45, weight: .53, height: .26, cupSize: .6, skin: 'young_caucasian_female', skinTint: '#d8b89c', eyes: 'brown', eyebrows: 'eyebrow012', eyebrowColor: '#15100e', hair: 'long01', hairColor: '#1c1412', detalle: { headRound: .2, eyeSize: .45, eyeTilt: .25, upperLip: .5, lowerLip: .6, noseWidth: .1, cheekBones: .15, mouthWidth: .2, jaw: -.35, chinWidth: -.2, noseTipWidth: .15, nostrils: .15 } },
  async viste(t) {
    await t.prenda({ torso: [-.15, .98], brazo: [0, .16], uve: [.4, .8], grosor: .01, color: '#cf6d1e', hilo: '#e6b957', motivos: 5, escala: .36, ribete: { tela: 'martillado', color: '#e0b050', r: .004 } }); await falda(t, { tela: 'seda', color: '#d2761f', vuelo: .3, pliegues: .03, nP: 10, cola: .1 }); await botas(t, '#7a4a20', 1.75);
    await t.pano({ tipo: 'cinto', de: .25, a: .1, margen: .018, filas: 3, tela: 'martillado', color: '#d3a042', escala: .12 }); hebilla(t, '#f0cc7a', .18, '#c23a14'); await capa(t, '#e0a24a', { tela: 'seda', ang: [2.1, 4.18], brazos: .02, cola: .1, vuelo: .15 }); await t.prenda({ brazo: [.42, .54], grosor: .009, tela: 'martillado', color: '#dcae4e', ribete: { tela: 'martillado', color: '#f0cc7a', r: .004 } }); await t.prenda({ brazo: [1.72, 1.9], grosor: .008, tela: 'martillado', color: '#dcae4e' });
    t.cuelga(A.cadena([t.punto(1.02, -.8, .012), t.punto(.88, -.3, .012), t.punto(.85, 0, .012), t.punto(.88, .3, .012), t.punto(1.02, .8, .012)], { color: '#f0cc7a', r: .005 }), 'Spine2', V(0, 0, 0)); enPecho(t, A.broche('#f0cc7a', .022, '#d2561a'), .85, 0, .014);
    await P.cabos(t, { lado: .3, color: '#e0a24a', largo: .6, w: .045 });
  } });
// ============ GREYJOY ============
pon('euron', 'greyjoy', { titulo: 'Ojo de Cuervo', estilo: 'Fuerza', sexo: 'm', humor: 'burla', labios: '#4b5f86', barba: { estilo: 'cerrada', largo: .014, color: '#17130f', n: 1500 }, porte: { pose: 'jarra', contoneo: 2, apertura: .09, cabeza: .1, zancada: 1.05 },
  cuerpo: { age: .3, muscle: .64, weight: .42, height: .6, skin: 'middleage_caucasian_male', skinTint: '#f7e9e2', eyes: 'ice', eyebrows: 'eyebrow012', eyebrowColor: '#120e0c', hair: 'culturalibre_hair_01', hairColor: '#191411', detalle: { cheekBones: .7, cheekVolume: -.6, noseLength: .15, noseHump: .25, eyeSize: .2, jaw: .25, mouthWidth: .35, mouthCorners: .35, browDepth: .4 } },
  async viste(t) {
    await calzas(t, '#17171a', 'cuero'); await botas(t, '#131214', .95); await t.prenda({ torso: [-.2, 1.0], brazo: [0, 1.92], uve: [.4, .7], grosor: .009, tela: 'lino', color: '#3a3f44' }); await t.prenda({ torso: [-.15, .99], brazo: [0, .5], abierto: .3, grosor: .021, tela: 'cuero', color: '#1d1c20', escala: .2, brillo: .3, ribete: { tela: 'martillado', color: '#8f7a3a', r: .003 }, remaches: { cada: 27, color: '#a08a48' } });
    await t.pano({ de: .18, a: 10.42, ang: [.4, 5.88], vuelo: .3, margen: .022, tela: 'cuero', color: '#1d1c20', brillo: .3, ribete: { tela: 'martillado', color: '#8f7a3a', r: .003 } }); await cinto(t, '#0f0e10', .16); hebilla(t, '#b89a45'); await correas(t, '#0f0e10', -1); await guantes(t, '#121114'); await t.blason({ h: .66, tam: .14, atras: true, tinte: '#b89a45', grosor: .026 });
    const h = t.h.Head.pos; t.cuelga(A.parche(), 'Head', OJO(t, 1).add(V(.003, -.013, .007)), R(-.12, .2, 0)); const c = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * 2 * Math.PI; c.push(V(Math.sin(a) * .0785, h.y + .072 + .028 * Math.cos(a - .6), h.z + .022 + Math.cos(a) * .098)); } t.cuelga(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c, true), 48, .0022, 5), await t.material({ tela: 'cuero', color: '#17120f', escala: 1 })), 'Head', V(0, 0, 0));
    aLaEspalda(t, A.hacha(), 1, .7, .5); alCinto(t, A.daga({ vaina: '#17120f', guarda: '#8f7a3a' }), 1);
    await P.cuelloAlto(t, { tela: 'cuero', color: '#1d1c20', brillo: .3, alto: .1, abre: .05, hueco: .6 }); await P.enCinto(t, 'bolsa', -.8, { color: '#2b2420' }); await P.cabos(t, { lado: -.4, color: '#3a1518', largo: .36 });
  } });
pon('yara', 'greyjoy', { titulo: 'Capitana del Viento Negro', estilo: 'Fuerza', sexo: 'f', humor: 'burla', porte: { pose: 'jarra', apertura: .08, contoneo: 1, zancada: 1.04, brazos: 1.1 },
  cuerpo: { age: .14, muscle: .66, weight: .43, height: .52, cupSize: .32, skin: 'young_caucasian_female2', skinTint: '#f3dccb', eyes: 'brown', eyebrows: 'eyebrow012', eyebrowColor: '#1a1411', hair: 'culturalibre_hair_01', hairColor: '#241b17', detalle: { noseLength: .35, noseHump: .3, noseDepth: .2, jaw: .05, cheekBones: .25, upperLip: -.15, mouthCorners: .3, headSquare: .2, browHeight: -.2, nostrils: .2 } },
  async viste(t) {
    await calzas(t, '#26211d', 'cuero'); await botas(t, '#1d1613', .98); await t.prenda({ torso: [-.25, 1.0], brazo: [0, 1.9], grosor: .009, tela: 'lana', color: '#4a4f50' }); await t.prenda({ torso: [-.15, .98], brazo: [0, .32], grosor: .019, tela: 'cuero', color: '#31271f', escala: .2, ribete: { tela: 'cuero', color: '#17110d' }, remaches: { cada: 29, color: '#8f8a7d' } }); await t.pano({ de: .16, a: -.5, ang: [.2, 6.08], vuelo: .22, margen: .02, tela: 'cuero', color: '#31271f' });
    await t.prenda({ brazo: [1.1, 1.88], grosor: .015, tela: 'cuero', color: '#1f1713', ribete: { tela: 'cuero', color: '#0f0b09' } }); await cinto(t, '#17110d', .15); hebilla(t, '#b89a45', .15); await correas(t, '#17110d', 1); await t.blason({ h: .7, tam: .14, tinte: '#b89a45', grosor: .028 }); for (const s of [-1, 1]) alCinto(t, A.hacha(), s, .1, 1.5, .1);
    await P.cordones(t, { de: .62, a: .24, n: 6 }); await P.enCinto(t, 'cabo', -.75); await P.lamas(t, { n: 3, r: .068, tela: 'cuero', color: '#31271f', filo: '#8f7a3a' });
  } });
pon('theon', 'greyjoy', { titulo: 'El último hijo de Pyke', estilo: 'Sigilo', sexo: 'm', humor: 'burla', sombra: .4, porte: { pose: 'natural', contoneo: 1.4, puno: 'L', cabeza: .05 },
  cuerpo: { age: .03, muscle: .52, weight: .34, height: .5, skin: 'young_caucasian_male', eyes: 'bluegreen', eyebrows: 'eyebrow010', eyebrowColor: '#2b1f18', hair: 'short02', hairColor: '#3a2b21', detalle: { headHeight: .2, headWidth: -.2, noseLength: .2, noseWidth: .1, jaw: -.05, eyeSize: .3, mouthWidth: .2, mouthCorners: .3, earSize: .2, cheekVolume: -.4, noseTipWidth: .15, eyeSpacing: .15 } },
  async viste(t) {
    await calzas(t, '#28282b'); await botas(t, '#1f1815', 1.05); await t.prenda({ torso: [-.25, 1.04], cuello: 1.08, brazo: [0, 1.92], grosor: .01, tela: 'lana', color: '#33363a' }); await t.prenda({ torso: [-.15, .98], grosor: .02, color: '#1a1a1e', hilo: '#9c8238', motivos: 3, alfa: .55, escala: .4, ribete: { tela: 'cuero', color: '#0f0e10' } }); await t.pano({ de: .16, a: -.55, ang: [.2, 6.08], vuelo: .22, margen: .02, tela: 'cuero', color: '#1d1c1f' });
    await t.prenda({ brazo: [1.15, 1.86], grosor: .014, tela: 'cuero', color: '#241c17' }); await cinto(t, '#121013', .15); hebilla(t, '#b89a45', .15); await capa(t, '#2b2f33', { ang: [1.6, 4.68], a: 10.3 }); enMano(t, A.arco(), 'Left', R(0, Math.PI, 0)); t.cuelga(A.carcaj(), 'Spine2', t.punto(.72, Math.PI, .09).add(V(-.1, .06, 0)), R(.08, 0, .32)); alCinto(t, A.espada({ l: .72, vaina: '#1d1613', guarda: '#7d7f84' }), 1);
    await P.capucha(t, { color: '#262a2e' }); await P.banda(t, { w: .016, color: '#241c17', lado: 1 });
  } });
// ============ ARRYN ============
pon('jonarryn', 'arryn', { titulo: 'Mano del Rey, Defensor del Oriente', estilo: 'Mando', sexo: 'm', humor: 'serio', barba: { estilo: 'cerrada', largo: .022, color: '#cfcac2', n: 1600 }, porte: { pose: 'espalda', encorva: .12, zancada: .8, ritmo: 1.1 },
  cuerpo: { age: .74, muscle: .5, weight: .44, height: .6, skin: 'old_caucasian_male', eyes: 'blue', eyebrows: 'eyebrow012', eyebrowColor: '#bdb7ad', hair: 'short01', hairColor: '#d3cec5', detalle: { shoulders: .3, noseLength: .3, noseHump: .3, cheekVolume: -.3, eyeBags: .3, browDepth: .3, jaw: .2, mouthCorners: .1, headHeight: .25, noseTipWidth: .2, earSize: .35 } },
  async viste(t) {
    await calzas(t, '#3a4452'); await botas(t, '#2a2723', 1.15); await t.prenda({ torso: [-.25, 1.04], cuello: 1.1, brazo: [0, 1.92], grosor: .012, color: '#3f6187', hilo: '#c5ced8', motivos: 4, escala: .34, ribete: { tela: 'martillado', color: '#c9ced4', r: .003 } }); await t.prenda({ torso: [-.1, .99], brazo: [0, .55], abierto: .32, grosor: .021, tela: 'terciopelo', color: '#27405f', ribete: { tela: 'martillado', color: '#c9ced4', r: .004 } });
    await t.pano({ de: .18, a: 10.12, ang: [.4, 5.88], vuelo: .26, margen: .022, pliegues: .018, tela: 'terciopelo', color: '#27405f', ribete: { tela: 'martillado', color: '#c9ced4', r: .004 } }); await t.pano({ de: .18, a: -.9, vuelo: .2, margen: .014, color: '#3f6187', hilo: '#b2bdc9', escala: .4 }); await cinto(t, '#33302c', .16); hebilla(t, '#d5d9de'); enPecho(t, A.broche('#e0b558', .024), .84, .42, .028); await pieles(t, '#d5d0c6', { corte: { torso: [.92, 1.2] }, n: 900, largo: .05 });
    await P.collar(t, { h: .66, r: .013, sep: .036, w: 1 }); await P.mangas(t, { tela: 'terciopelo', color: '#27405f', forro: '#8fa3b8', filo: '#c9ced4', de: .5, caida: .3 });
  } });
pon('lysa', 'arryn', { titulo: 'Señora del Nido de Águilas', estilo: 'Intriga', sexo: 'f', humor: 'miedo', porte: { pose: 'juntas', abre: .3, zancada: .8, ritmo: 2.4, encorva: .08 },
  cuerpo: { age: .24, muscle: .35, weight: .66, height: .46, cupSize: .7, skin: 'middleage_caucasian_female', eyes: 'blue', eyebrows: 'eyebrow008', eyebrowColor: '#7a4326', hair: 'long01', hairColor: '#8d4a28', detalle: { faceFat: .4, eyeSize: .5, eyeBags: .4, lowerLip: -.1, upperLip: -.25, noseLength: .1, jaw: -.2, chinProminence: -.35, browHeight: .3, cheekBones: -.3, eyeSpacing: .2, noseTipWidth: .25, headRound: .3 } },
  async viste(t) {
    await t.prenda({ torso: [-.2, 1.0], brazo: [0, 1.88], uve: [.36, .84], grosor: .011, color: '#4b7aa8', hilo: '#dfe5ec', motivos: 4, alfa: .6, escala: .36, ribete: { tela: 'martillado', color: '#cdd3da', r: .0035 } }); await falda(t, { color: '#4b7aa8', hilo: '#cfd8e2', motivos: 3, alfa: .55, escala: .52, vuelo: .32, cola: .14 }); await botas(t, '#39434f', 1.72); await cinto(t, '#c3cad2', .16, { tela: 'martillado', escala: .1 }); hebilla(t, '#e4e8ed', .16, '#2f5f96');
    await capa(t, '#d9dde2', { tela: 'terciopelo', ang: [1.4, 4.88], cola: .16 }); await pieles(t, '#e6e2da', { corte: { torso: [.92, 1.2] }, n: 1000, largo: .05 }); enPecho(t, A.broche('#e4e8ed', .024, '#2f5f96'), .82, 0, .016);
    await P.mangas(t, { color: '#4b7aa8', hilo: '#dfe5ec', motivos: 4, alfa: .6, escala: .36, forro: '#d9dde2', filo: '#cdd3da', caida: .3 });
  } });
pon('robin', 'arryn', { titulo: 'Señor del Valle', estilo: 'Sigilo', sexo: 'm', nino: .74, humor: 'altivez', porte: { pose: 'natural', encorva: .14, zancada: .85, brazos: .8, ritmo: 2.2 },
  cuerpo: { age: 0, muscle: .28, weight: .28, height: .34, skin: 'young_caucasian_male2', skinTint: '#fff4f0', eyes: 'lightblue', eyebrows: 'eyebrow009', eyebrowColor: '#4a3627', hair: 'toigo_curled_under_bob', hairColor: '#4d3828', detalle: { headHeight: .35, headWidth: -.2, eyeSize: .75, eyeBags: .3, cheekVolume: .35, noseLength: -.6, jaw: -.65, chinProminence: -.6, browHeight: .3, neckWidth: -.4, shoulders: -.4, earSize: .3 } },
  async viste(t) {
    await calzas(t, '#4a5260'); await botas(t, '#3a322b', 1.1); await t.prenda({ torso: [-.25, 1.04], cuello: 1.1, brazo: [0, 1.92], grosor: .011, color: '#7fa6c9', hilo: '#eef2f6', motivos: 4, escala: .34, ribete: { tela: 'martillado', color: '#cdd3da', r: .003 } }); await t.pano({ de: .16, a: -.6, vuelo: .26, margen: .016, pliegues: .014, color: '#7fa6c9', hilo: '#e2e9f0', escala: .4, ribete: { tela: 'martillado', color: '#cdd3da', r: .003 } });
    await cinto(t, '#5a4a3a', .15); hebilla(t, '#d5d9de', .15); await capa(t, '#2f5580', { ang: [1.4, 4.88], tela: 'terciopelo', ribete: { tela: 'martillado', color: '#cdd3da', r: .003 } }); enPecho(t, A.broche('#e4e8ed', .026), .92, .45, .045); alCinto(t, A.daga({ vaina: '#2f4560', guarda: '#d5d9de' }), 1);
    await P.botones(t, { n: 8, a: .24, color: '#d5d9de', r: .006 }); await P.cuelloAlto(t, { tela: 'terciopelo', color: '#2f5580', alto: .05, abre: .015 });
  } });
// ============ TULLY ============
pon('catelyn', 'tully', { titulo: 'Hija de Aguasdulces, señora Stark', estilo: 'Mando', sexo: 'f', humor: 'serio', porte: { pose: 'juntas', zancada: .9, pecho: .3 },
  cuerpo: { age: .24, muscle: .42, weight: .48, height: .52, cupSize: .5, skin: 'middleage_caucasian_female', eyes: 'deepblue', eyebrows: 'eyebrow010', eyebrowColor: '#6e3a20', hair: 'long01', hairColor: '#8a4323', detalle: { cheekBones: .3, noseLength: .25, eyeSize: .1, eyeTilt: -.1, jaw: -.25, headOval: .3, lowerLip: .1, browDepth: .1, headHeight: .25, noseWidth: -.2, eyeBags: .2 } },
  async viste(t) {
    await t.prenda({ torso: [-.2, 1.04], cuello: 1.06, brazo: [0, 1.9], grosor: .012, tela: 'lana', color: '#3f5266', escala: .24, ribete: { tela: 'martillado', color: '#a9b2bb', r: .003 } }); await falda(t, { tela: 'lana', color: '#3f5266', vuelo: .3, pliegues: .024 }); await botas(t, '#2b231d', 1.65); await t.prenda({ torso: [.12, .97], abierto: .3, grosor: .02, color: '#5a2028', hilo: '#a9b2bb', motivos: 4, alfa: .5, escala: .36, ribete: { tela: 'cuero', color: '#2b1a18' } });
    await cinto(t, '#33261d', .16); hebilla(t, '#b4bcc4'); await capa(t, '#4a4f55', { ang: [1.4, 4.88], pliegues: .028 }); await pieles(t, '#77706a', { corte: { torso: [.9, 1.2] }, n: 1300, largo: .06 }); enPecho(t, A.broche('#c3cad2', .026, '#2c4a7a'), .88, 0, .035); diadema(t, { y: .08, r: .013 }); colgante(t, 1, { r: .015 });
    await P.mangas(t, { tela: 'lana', color: '#3f5266', escala: .24, forro: '#5a2028', caida: .2, vuelo: .05 }); await P.enCinto(t, 'bolsa', 1.15, { color: '#3a2a20', metal: '#b4bcc4' });
  } });
pon('edmure', 'tully', { titulo: 'Heredero de Aguasdulces', estilo: 'Mando', sexo: 'm', humor: 'sonrisa', barba: { estilo: 'cerrada', largo: .02, color: '#8a4423', n: 1700 }, porte: { pose: 'jarra', pecho: .4, contoneo: 1.2 },
  cuerpo: { age: .14, muscle: .6, weight: .52, height: .52, skin: 'young_caucasian_male', eyes: 'blue', eyebrows: 'eyebrow010', eyebrowColor: '#7a3f22', hair: 'short02', hairColor: '#8f4825', detalle: { headSquare: .2, jaw: .2, noseWidth: .2, eyeSize: .2, mouthCorners: .3, cheekVolume: .15, earSize: .15 } },
  async viste(t) {
    await calzas(t, '#2c3a52'); await botas(t, '#33241a', 1.08); await t.prenda({ torso: [-.25, 1.05], cuello: 1.08, brazo: [0, 1.95], grosor: .01, tela: 'gambeson', color: '#7a1f27', escala: .3 }); await t.prenda({ torso: [-.1, .96], brazo: [0, .5], grosor: .021, tela: 'escamasGrandes', color: '#a9b4c0', escala: .26, metal: 1.6, ribete: { tela: 'cuero', color: '#2f1d16', r: .005 } }); await t.pano({ de: .18, a: -.62, vuelo: .26, margen: .02, tela: 'escamasGrandes', color: '#9aa6b3', escala: .26, metal: 1.6, ribete: { tela: 'cuero', color: '#2f1d16' } });
    await t.pano({ de: .18, a: -.9, vuelo: .24, margen: .012, tela: 'lana', color: '#2f4a78' }); await t.prenda({ brazo: [1.15, 1.86], grosor: .016, tela: 'acero', color: '#9aa1a9', ribete: { tela: 'cuero', color: '#2f1d16' } }); await cinto(t, '#33211a', .16); hebilla(t, '#c3cad2'); await capa(t, '#2f4a78', { ang: [1.4, 4.88] }); alCinto(t, A.espada({ vaina: '#5a1a20', guarda: '#b4bcc4' })); for (const s of [-1, 1]) enPecho(t, A.broche('#c3cad2', .026), .93, s * .55, .045);
    await P.lamas(t, { n: 4, perfil: 'concha', color: '#a3adb8', filo: '#7a1f27' }); await P.gorjal(t, { color: '#a3adb8', filo: '#7a1f27' }); await P.banda(t, { w: .045, tela: 'lana', color: '#2f4a78', pliegues: .003, lado: 1, sep: .042 });
  } });
pon('brynden', 'tully', { soldado: true, titulo: 'El Pez Negro', estilo: 'Fuerza', sexo: 'm', humor: 'serio', barba: { estilo: 'cerrada', largo: .016, color: '#8b8782', n: 1500 }, porte: { pose: 'empunadura', peso: 1.2, brazos: .9, ritmo: 1.2 },
  cuerpo: { age: .56, muscle: .64, weight: .46, height: .6, skin: 'old_caucasian_male', eyes: 'deepblue', eyebrows: 'eyebrow012', eyebrowColor: '#6e6a66', hair: 'short04', hairColor: '#8f8b86', detalle: { cheekBones: .5, cheekVolume: -.4, jaw: .45, browDepth: .5, noseLength: .25, noseHump: .3, eyeOpening: -.2, neckWidth: .2, shoulders: .2, headWidth: .1, chinWidth: .25, noseTipWidth: .1 } },
  async viste(t) {
    await calzas(t, '#1c1e22'); await botas(t, '#191513', 1.05); await grebas(t, { tela: 'acero', color: '#3a3f46', ribete: { tela: 'cuero', color: '#17120f' } }); await t.prenda({ torso: [-.25, 1.05], cuello: 1.12, brazo: [0, 1.95], grosor: .01, tela: 'malla', color: '#5b6067', escala: .09 }); await t.prenda({ torso: [-.12, .97], brazo: [0, .55], grosor: .023, tela: 'escamasGrandes', color: '#4a4f57', escala: .24, metal: 1.6, ribete: { tela: 'cuero', color: '#121011', r: .005 } });
    await t.pano({ de: .18, a: -.65, vuelo: .25, margen: .022, tela: 'escamasGrandes', color: '#444951', escala: .24, metal: 1.6, ribete: { tela: 'cuero', color: '#121011' } }); await t.prenda({ brazo: [1.15, 1.88], grosor: .017, tela: 'acero', color: '#4a5058', ribete: { tela: 'cuero', color: '#17120f' } }); await cinto(t, '#17120f', .16); hebilla(t, '#8f949a'); await capa(t, '#1f2126', { ang: [1.4, 4.88] }); await guantes(t, '#17120f');
    alCinto(t, A.espada({ l: .9, vaina: '#17120f', guarda: '#7d8188' })); enPecho(t, A.broche('#23262b', .03), .9, .45, .05);
    await P.lamas(t, { n: 5, color: '#343941' }); await P.gorjal(t, { color: '#343941' }); await P.escarcelas(t, { n: 5, color: '#343941' });
  } });

/** Centro del ojo en postura de reposo (lado +1 = ojo izquierdo de la persona). */
function OJO(t, lado) { const p = t.av.proxies.get('eyes').mesh.geometry.attributes.position, c = V(0, 0, 0); let n = 0, z = -9; for (let i = 0; i < p.count; i++) if (Math.sign(p.getX(i)) === lado) { c.x += p.getX(i); c.y += p.getY(i); z = Math.max(z, p.getZ(i)); n++; } c.x /= n; c.y /= n; c.z = z; return c; }

export const FICHAS = F;
export const util = { calzas, botas, cinto, hebilla, guantes, capa, falda, pieles, placas, grebas, enMano, enCabeza, enPecho, alCinto, R, P };
export const POR_CASA = {}; for (const f of Object.values(F)) (POR_CASA[f.casa] ??= []).push(f.id);
