// Pasa un dragón del juego a GLB: malla con huesos, colores, materia y cada movimiento grabado como animación.
// Corre dentro del navegador (lo lanza exporta.mjs): el dragón que sale es el mismo que vuela en la web, no una copia hecha a mano.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { Dragon, DRAGONES } from '../../src/dragones/dragon.js';
import { GESTOS_DRAGON } from '../../src/dragones/gestos.js';
import { ensilla } from '../../src/dragones/montura.js';
import { graba, imagen, aPNG, base64, repasa } from './comun.js';
import { ligeras } from './ligeras.js';

const NIVELES = [{ n: 'media', desde: 25, tope: 26000, error: .0175 }, { n: 'lejos', desde: 70, tope: 8000, error: .05, una: true }, { n: 'minima', desde: 300, tope: 1500, error: .2, una: true }];

const GESTO = { 'Sōvēs': 'orden_vuela', 'Dohaerās': 'orden_sirve', 'Lykirī': 'orden_calma', 'Angōs': 'orden_ataca', 'Rȳbās': 'orden_escucha', 'Umbās': 'orden_espera', 'Naejot': 'orden_adelante' };

/** Cada movimiento: cómo está el cuerpo mientras dura. `ciclo` es el periodo que tiene que encajar; sin él, se reproduce una vez. */
function movimientos(D) {
  const d = D.d, M = d.tierra, tierra = { pose: 1, batir: .4 }, aire = { pose: 0 }, ala = bt => Math.PI * 2 / (2.6 * d.ritmo * THREE.MathUtils.lerp(.78, 1.35, THREE.MathUtils.smoothstep(bt, .5, 1.8))), L = [
    { n: 'reposo', e: tierra, ciclo: 6 }, { n: 'anda', e: { ...tierra, andar: 1, velTierra: M.anda }, ciclo: Math.PI * 2 / (M.anda * M.paso) },
    { n: 'duerme', e: { ...tierra, duerme: 1 }, ciclo: Math.PI * 2 / (M.pulso * .42) }, { n: 'amenaza', e: { ...tierra, amenaza: 1 }, ciclo: 6 }, { n: 'despereza', e: { ...tierra, estira: 1 }, ciclo: 7 },
    { n: 'aletea', e: { ...aire, batir: 1.7 }, ciclo: ala(1.7) }, { n: 'planea', e: { ...aire, batir: .2 }, ciclo: 6 }, { n: 'frena', e: { ...aire, batir: 1.7, freno: 1 }, ciclo: ala(1.7) },
    { n: 'vira_izquierda', e: { ...aire, batir: .6, giro: 1 }, ciclo: 5 }, { n: 'vira_derecha', e: { ...aire, batir: .6, giro: -1 }, ciclo: 5 },
    { n: 'fuego_tierra', e: tierra, fuego: 1, ciclo: Math.PI / M.furia.barre[1] }, { n: 'fuego_aire', e: { ...aire, batir: .8 }, fuego: 1, ciclo: Math.PI / M.furia.barre[1] },
    { n: 'ruge_tierra', e: tierra, al: () => D.ruge(), dura: 2.4 }, { n: 'ruge_aire', e: { ...aire, batir: .8 }, al: () => D.ruge(), dura: 2.4 },
    { n: 'posa', e: tierra, al: () => D.pisa(1), dura: 1.6 },
  ];
  for (const [g, [dura]] of Object.entries(GESTOS_DRAGON)) L.push({ n: GESTO[g] ?? g, e: tierra, al: () => D.gesto(g, false), dura: dura + .3 });
  for (const g of ['Angōs', 'Naejot', 'Lykirī']) L.push({ n: `${GESTO[g]}_aire`, e: { ...aire, batir: .8 }, al: () => D.gesto(g, false), dura: GESTOS_DRAGON[g][0] + .3 });
  return L;
}
const LIMPIO = { pose: 1, batir: .4, andar: 0, velTierra: 0, duerme: 0, amenaza: 0, estira: 0, freno: 0, giro: 0, agacha: 0, fauces: 0, carga: 0, gritoT: 0, gestoQ: null, echando: false };

export const IDS = Object.keys(DRAGONES);
export async function exporta(id, detalle = .62) {
  const D = new Dragon(id, { detalle }), d = D.d; D.raiz.name = id; D.cuerpo.name = 'cuerpo'; Object.assign(D, LIMPIO); D.t = 1; D.anima(0); D.raiz.updateMatrixWorld(true);
  // nombres propios y estables: Unity busca los huesos por ellos
  const pon = (o, n) => { o.name = n; }, lado = i => i ? 'der' : 'izq'; pon(D.pecho, 'pecho'); pon(D.cadera, 'cadera'); pon(D.cabeza, 'cabeza'); pon(D.mandibula, 'quijada'); D.cuello.forEach((b, i) => pon(b, `cuello_${i}`)); D.cola.forEach((b, i) => pon(b, `cola_${i}`));
  const izq = b => b.getWorldPosition(new THREE.Vector3()).x > 0 ? 0 : 1; // de frente a +Z, la izquierda del dragón cae en +X
  for (const [a, b, c, , de] of D.alas) { const L = lado(izq(a)); pon(a, `ala_${L}`); pon(b, `antebrazo_${L}`); pon(c, `muneca_${L}`); de.forEach((n, i) => pon(n, `dedo_${L}_${i}`)); }
  for (const [a, b, c] of D.patas) { const L = lado(izq(a)); pon(a, `muslo_${L}`); pon(b, `pierna_${L}`); pon(c, `pie_${L}`); }
  (D.ojos ?? []).forEach(o => pon(o, `ojo_${lado(izq(o))}`));
  // el sitio del jinete y la boca del fuego, como puntos vacíos colgados de su hueso
  const silla = ensilla(D); D.raiz.updateMatrixWorld(true);
  const boca = new THREE.Object3D(); boca.name = 'punto_fuego'; boca.position.copy(D.cabeza.worldToLocal(D.boca())); D.cabeza.add(boca);
  const mallas = []; D.cuerpo.traverse(o => { if (o.isSkinnedMesh) mallas.push(o); }); const fisico = [];
  mallas.forEach((o, i) => { // el sombreado de escamas se rehace en Unity: aquí viajan los datos que necesita
    o.name = i ? 'membrana' : 'piel'; const g = o.geometry, mz = g.attributes.mz;
    if (mz) { const n = mz.count, a = new Float32Array(n * 2), b = new Float32Array(n * 2); for (let k = 0; k < n; k++) { a[k * 2] = mz.getX(k); a[k * 2 + 1] = mz.getY(k); b[k * 2] = mz.getZ(k); } g.setAttribute('uv1', new THREE.BufferAttribute(a, 2)); g.setAttribute('uv2', new THREE.BufferAttribute(b, 2)); g.deleteAttribute('mz'); }
    const s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; o.material.onBeforeCompile?.(s); if (s.uniforms.tE) fisico.push(['escamas', s.uniforms.tE.value], ['escamas_normal', s.uniforms.tN.value]);
    o.material = Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.material.roughness, metalness: o.material.metalness ?? 0, side: o.material.side, map: imagen(o.material.map), normalMap: imagen(o.material.normalMap) }), { name: `${id}_${o.name}` });
  });
  (D.ojos ?? []).forEach(o => { o.material = Object.assign(new THREE.MeshStandardMaterial({ map: o.material.map, roughness: .1 }), { name: `${id}_ojo` }); });
  const vistos = new Set(); D.raiz.traverse(o => { for (const t of [].concat(o.material ?? [])) if (!vistos.has(t)) { vistos.add(t); t.name ||= `${id}_montura_${vistos.size}`; for (const k in t) if (t[k]?.isTexture) t[k] = imagen(t[k]); } });
  // de lejos: un dragón de sesenta metros llena la vista a la distancia a la que una persona ya es un punto. La silla y los ojos solo van en las dos primeras
  const enteros = mallas.map(o => [o.geometry.attributes.position.count, (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3]), escala = D.cuerpo.getWorldScale(new THREE.Vector3()).x; for (const o of mallas) if (o.parent !== mallas[0].parent || !o.bindMatrix.equals(mallas[0].bindMatrix) || !o.matrix.equals(mallas[0].matrix)) throw new Error(`${id}: las mallas no comparten sitio`);
  const Lg = await ligeras(id, mallas.map(o => [o, null]), NIVELES, escala); for (const [o] of Lg.salen) { const m = mallas[0]; o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale); m.parent.add(o); o.updateMatrixWorld(true); o.bind(D.esq, m.bindMatrix); }
  const testigo = []; for (const o of mallas) { const n = o.geometry.attributes.position.count; for (let j = 0; j < n; j += Math.floor(n / 60)) { testigo.push({ o, j, malla: o.name, i: j }); for (const q of Lg.sigue(o.name, j)) testigo.push({ o, j, ...q }); } }
  const nombres = new Set(); D.esq.bones.forEach(b => { if (!b.name || nombres.has(b.name)) throw new Error(`${id}: hueso sin nombre propio (${b.name})`); nombres.add(b.name); });
  const piezas = [D.cuerpo, ...D.esq.bones, ...(D.ojos ?? [])], reposa = () => { Object.assign(D, LIMPIO, { t: 1, fase: 0, pasoF: 0, amp: 0 }); D.anima(0); D.raiz.updateMatrixWorld(true); return piezas.map(o => ({ p: o.position.toArray(), s: o.scale.toArray() })); };
  for (let i = 0; i < 240; i++) { Object.assign(D, LIMPIO); D.anima(1 / 60); } const quieto = reposa(), G = movimientos(D).map(m => { Object.assign(D, LIMPIO, { t: 1, fase: 0, pasoF: 0, amp: null }, m.e); return graba({ m, piezas, quieto, huesos: D.esq.bones, paso() { for (let i = 0; i < 2; i++) { if (m.fuego) D.sopla(true, 1 / 60); D.anima(1 / 60); } D.raiz.updateMatrixWorld(true); }, testigos: () => testigo.map(({ o, j, malla, i }) => ({ malla, i, p: o.localToWorld(o.getVertexPosition(j, new THREE.Vector3())) })) }); }); for (let i = 0; i < 240; i++) { Object.assign(D, LIMPIO); D.anima(1 / 60); } reposa().forEach((q, i) => { piezas[i].position.fromArray(quieto[i].p); piezas[i].scale.fromArray(quieto[i].s); }); D.raiz.updateMatrixWorld(true);
  const glb = await new GLTFExporter().parseAsync(D.raiz, { binary: true, animations: G.map(g => g.clip), onlyVisible: false });
  const revisa = await repasa(glb, G, D.esq.bones);
  const V = v => v.toArray().map(x => +x.toFixed(4)), W = o => V(o.getWorldPosition(new THREE.Vector3()));
  return {
    glb: await base64(glb), texturas: Object.fromEntries(await Promise.all(fisico.map(async ([n, t]) => [n, await aPNG(t)]))), revisa,
    ficha: { id, nombre: d.nombre, apodo: d.apodo, jinete: d.jinete, genio: d.tierra.genio, tam: d.tam, apoyo: +(D.apoyo * d.tam).toFixed(4), escama: d.escama, luzAla: d.luzAla, anda: d.tierra.anda, vuelo: d.vuelo, aliento: d.aliento, coraza: d.coraza, fuego: d.fuego, fuegoHab: d.fuegoHab ?? null, voz: d.voz, habilidad: { id: d.habilidad.id, nombre: d.habilidad.nombre, dura: d.habilidad.dura, espera: d.habilidad.espera },
      silla: silla ? { hueso: 'pecho', lugar: W(D.raiz.getObjectByName('montura') ?? D.pecho) } : null, boca: W(boca), choques: D.bultos().map(([p, r], i) => ({ hueso: [D.pecho, D.cadera, D.cabeza, ...D.cuello, ...D.cola, ...D.patas.flat()][i].name, radio: +r.toFixed(3) })),
      movimientos: G.map(({ m, dura, ciclo }) => ({ nombre: m.n, dura: +dura.toFixed(4), ciclo })), niveles: Lg.ficha, vertices: enteros.reduce((s, e) => s + e[0], 0), triangulos: enteros.reduce((s, e) => s + e[1], 0), huesos: D.esq.bones.length },
  };
}
