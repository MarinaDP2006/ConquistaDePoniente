// Pasa a GLB un personaje con su ropa: las sesenta piezas sueltas que usa la web se juntan por material, porque a unas gafas cada pieza suelta les cuesta.
// El cuerpo, la piel y el pelo de partida son de MakeHuman / HumanForge (CC0 y MIT, ver documentacion/CREDITOS.md); la ropa, las armas y los movimientos, del juego.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { Persona, GOLPES } from '../../src/personajes/persona.js';
import { FICHAS } from '../../src/personajes/fichas.js';
import { CLIPS } from '../../src/personajes/clips.js';
import { graba, imagen, base64, repasa, desgrana } from './comun.js';
import { ligeras } from './ligeras.js';

// desde qué distancia vale cada una: en las gafas, un punto de la pantalla son unos 0,7 mm por cada metro que te alejas
const NIVELES = [{ n: 'media', desde: 4, tope: 24000, error: .003, pelusa: 3500, sin: /^(teeth|tongue|eyelashes)/ }, { n: 'lejos', desde: 12, tope: 8000, error: .008, una: true, pelusa: 700, sin: /^(teeth|tongue|eyelashes|pelo_puntas)/ }, { n: 'minima', desde: 35, tope: 1500, error: .035, una: true, pelusa: 130, sin: /^(teeth|tongue|eyelashes|eyebrows|pelo_puntas)/ }];

const LIMPIO = { vel: 0, monta: false, tendido: false, rinde: false, enGuardia: false, bloquea: false, aire: 0, agacha: 0, gp: null, gesto: null, clip: null, mira: null, caida: 0, caidaL: 1, dlF: 1, dlL: 1, hielo: 0, rasgo: .5 };

function movimientos(P) {
  const paso = () => { const f = P.fase, dt = 1 / 60; P.anima(dt); return Math.PI * 2 * dt / Math.abs(P.fase - f); }, L = [{ n: 'reposo', ciclo: 6 }, { n: 'camina', e: { vel: 1.4 }, ciclo: paso }, { n: 'corre', e: { vel: 4.6 }, ciclo: paso, largo: 2 }, { n: 'monta', e: { monta: true }, ciclo: 5 }];
  for (const [n, c] of Object.entries(CLIPS)) if (!c.util && n !== 'susto') L.push({ n, clip: n, ciclo: 6 }); // los oficios con herramienta son cosa de los vecinos
  L.push({ n: 'susto', al: () => P.haz('susto'), dura: 1.6 }); for (const [g, s] of [['saluda', 2.2], ['jura', 2.6], ['explica', 2.8], ['niega', 2.2]]) L.push({ n: g, al: () => P.haceGesto(g), dura: s + .2 });
  if (!P.f.nino) { // Robin es un crío: ni pelea ni lo pelean
    const G = { enGuardia: true }; L.push({ n: 'guardia', e: G, ciclo: 4 }, { n: 'guardia_anda', e: { ...G, vel: 1.4 }, ciclo: paso }, { n: 'bloquea', e: { ...G, bloquea: true }, ciclo: 4 }, { n: 'se_rinde', e: { rinde: true }, ciclo: 5 }, { n: 'encaja', e: G, al: () => { P.dl = 1; }, dura: .9 });
    for (const [n, g] of Object.entries(GOLPES)) L.push({ n: `golpe_${n}`, e: G, al: () => P.golpe(n), dura: g.T + .3 }); ['espaldas', 'bruces', 'costado'].forEach((n, i) => L.push({ n: `cae_${n}`, al: () => { P.caida = i; P.tendido = true; }, dura: 1.8 }));
  }
  return L;
}

const V = new THREE.Vector3(), M = new THREE.Matrix4(), hueso = o => { while (o && !o.isBone) o = o.parent; return o; };
/** Una pieza, puesta en la postura del esqueleto y con su color en los vértices. `padre`: si va colgada de un objeto suelto (arma, vaina) en vez de la piel. */
function prepara(o, huesos, padre) {
  const g = o.geometry, n = g.attributes.position.count, m = [].concat(o.material)[0], s = new THREE.BufferGeometry(), t = m.map ?? m.normalMap, uv = new Float32Array(n * 2), uv1 = new Float32Array(n * 2), col = new Float32Array(n * 3).fill(1), c = m.color ?? new THREE.Color(1, 1, 1), w = new THREE.Vector2(); t?.updateMatrix?.();
  for (let i = 0; i < n; i++) { if (g.attributes.uv) { w.fromBufferAttribute(g.attributes.uv, i); if (t) w.applyMatrix3(t.matrix); uv[i * 2] = w.x; uv[i * 2 + 1] = w.y; } uv1[i * 2] = g.attributes.caida?.getX(i) ?? 0; const v = m.vertexColors && g.attributes.color; ['r', 'g', 'b'].forEach((k, j) => { col[i * 3 + j] = Math.min(1, c[k] * (v ? v.getComponent(i, j) : 1)); }); }
  const pos = new THREE.Float32BufferAttribute(n * 3, 3), nor = new THREE.Float32BufferAttribute(n * 3, 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n * 3; i++) { pos.array[i] = g.attributes.position.getComponent(i / 3 | 0, i % 3); nor.array[i] = g.attributes.normal.getComponent(i / 3 | 0, i % 3); }
  s.setAttribute('position', pos); s.setAttribute('normal', nor); s.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); s.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); s.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (padre) M.copy(padre.matrixWorld).invert().multiply(o.matrixWorld);
  else if (o.isSkinnedMesh) { M.copy(o.bindMatrix); for (let i = 0; i < n * 4; i++) { si[i] = g.attributes.skinIndex.getComponent(i / 4 | 0, i % 4); sw[i] = g.attributes.skinWeight.getComponent(i / 4 | 0, i % 4); } }
  else { const b = hueso(o), k = huesos.bones.indexOf(b); if (k < 0) throw new Error(`Pieza que no cuelga de ningún hueso: ${o.name || o.uuid}`); M.copy(huesos.boneInverses[k]).invert().multiply(new THREE.Matrix4().copy(b.matrixWorld).invert()).multiply(o.matrixWorld); for (let i = 0; i < n; i++) { si[i * 4] = k; sw[i * 4] = 1; } }
  if (!padre) { s.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); s.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
  const ix = g.index ? Array.from(g.index.array).slice(g.drawRange.start, Number.isFinite(g.drawRange.count) ? g.drawRange.start + g.drawRange.count : undefined) : Array.from({ length: n }, (_, i) => i); if (M.determinant() < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  s.setIndex(ix); s.applyMatrix4(M); return s;
}
/** Quita los puntos que ningún triángulo usa (la piel que tapa la ropa) y devuelve de dónde venía cada uno. */
function limpia(g, morfos) {
  const n = g.attributes.position.count, nuevo = new Int32Array(n).fill(-1), de = [], ix = Array.from(g.index.array, i => { if (nuevo[i] < 0) { nuevo[i] = de.length; de.push(i); } return nuevo[i]; }), s = new THREE.BufferGeometry(), corta = a => { const k = a.itemSize, b = new a.array.constructor(de.length * k); de.forEach((v, i) => { for (let j = 0; j < k; j++) b[i * k + j] = a.array[v * k + j]; }); return new THREE.BufferAttribute(b, k, a.normalized); };
  for (const [k, a] of Object.entries(g.attributes)) s.setAttribute(k, corta(a)); s.setIndex(ix); if (morfos) { s.morphAttributes.position = morfos.map(a => { const b = new Float32Array(de.length * 3); de.forEach((v, i) => { for (let j = 0; j < 3; j++) b[i * 3 + j] = a.getComponent(v, j); }); return new THREE.BufferAttribute(b, 3); }); s.morphTargetsRelative = true; } return { g: s, de, nuevo };
}
const parte = (g, vale) => { const a = [], b = [], x = g.index.array; for (let i = 0; i < x.length; i += 3) (vale(x[i]) || vale(x[i + 1]) || vale(x[i + 2]) ? a : b).push(x[i], x[i + 1], x[i + 2]); return [a, b].map(ix => { const s = g.clone(); s.setIndex(ix); return s; }); };

export const IDS = Object.keys(FICHAS);
export async function exporta(id) {
  const P = await new Persona(id).montar({ calidad: 'baja' }), f = P.f, esq = P.av.body.skeleton, dt = 1 / 60; let gasto = 0; P.raiz.name = id; P.raiz.position.set(0, 0, 0); P.raiz.rotation.set(0, 0, 0); esq.bones.forEach(b => { b.name = b.name.replace('mixamorig:', ''); });
  const dePie = () => { Object.assign(P, LIMPIO, { t: 1, fase: 0, fR: 1.5, jad: 0, util: null, ryA: 0, dirA: 0, poA: null }); }, reposa = () => { dePie(); for (let i = 0; i < 240; i++) P.anima(dt); P.raiz.updateMatrixWorld(true); }; reposa();
  const repes = []; P.raiz.traverse(o => { if (o.isInstancedMesh) repes.push(o); }); for (const o of repes) { o.parent.add(desgrana(o)); o.removeFromParent(); } P.raiz.updateMatrixWorld(true);
  // lo que se quita o se empuña va suelto, con su nombre; todo lo demás se funde con el cuerpo
  const sueltos = [...(P.taller.manos ?? []).map(m => [m.obj, m.obj.name === 'escudo' ? 'escudo' : `mano_${m.L === 'Left' ? 'izq' : 'der'}`]), ...(P.taller.vainas ?? []).map(o => [o, 'funda'])].filter(([o]) => hueso(o)); sueltos.forEach(([o, n], i) => { o.name = sueltos.findIndex(q => q[1] === n) === i ? n : `${n}_${i}`; });
  const deQuien = o => { for (let p = o; p; p = p.parent) { const s = sueltos.find(q => q[0] === p); if (s) return s[0]; } return null; }, todas = [], huecas = []; P.raiz.traverse(o => { if (o.isMesh) (o.geometry.attributes.position?.count ? todas : huecas).push(o); }); const antes = { piezas: todas.length };
  const visible = o => { for (let p = o; p && p !== P.raiz; p = p.parent) if (!p.visible && !sueltos.some(q => q[0] === p)) return false; return true; }, grupos = new Map(), rasga = m => [m.map?.source.uuid ?? '-', m.normalMap?.source.uuid ?? '-', m.transparent && !(m.alphaTest > .1) ? 'T' : m.alphaTest > .1 || m.transparent ? 'C' : 'O', m.side === 2 ? 2 : 0, Math.round((m.metalness ?? 0) * 4), Math.round((m.roughness ?? 1) * 5)].join('|');
  for (const o of todas) if (visible(o)) { if (o.isInstancedMesh || o.isLine || o.isPoints) throw new Error(`Pieza que no sé pasar: ${o.name || o.type}`); const m = [].concat(o.material)[0], padre = deQuien(o), cara = !!o.morphTargetInfluences?.length, k = padre ? `${padre.name}|${rasga(m)}` : cara ? `cara|${o.name}` : rasga(m); if (!grupos.has(k)) grupos.set(k, { m, padre, cara, l: [] }); grupos.get(k).l.push(o); }
  const nuevas = [], testigo = []; let nM = 0;
  const sube = (nombre, g, m, padre, dicc) => { const q = m, mat = Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, map: imagen(q.map), normalMap: imagen(q.normalMap), roughnessMap: imagen(q.roughnessMap), roughness: q.roughness ?? 1, metalness: q.metalness ?? 0, side: q.side, transparent: q.transparent && !(q.alphaTest > .1), alphaTest: q.alphaTest > .1 ? q.alphaTest : 0 }), { name: `${id}_${nombre}` }); for (const t of [mat.map, mat.normalMap, mat.roughnessMap]) if (t) { t.repeat.set(1, 1); t.offset.set(0, 0); t.updateMatrix(); }
    const o = padre ? new THREE.Mesh(g, mat) : new THREE.SkinnedMesh(g, mat); o.name = nombre; if (dicc) { o.morphTargetDictionary = dicc; o.morphTargetInfluences = Object.values(dicc).map(() => 0); } nuevas.push([o, padre]); return o; };
  for (const { m, padre, cara, l } of grupos.values()) {
    const G = l.map(o => prepara(o, esq, padre)); let off = 0; const g = G.length > 1 ? mergeGeometries(G) : G[0], origen = []; l.forEach((o, i) => { origen.push([o, off]); off += G[i].attributes.position.count; }); if (!g) throw new Error(`No se han podido juntar piezas de ${id}`);
    const apunta = (nombre, nuevo) => { if (!padre) for (const [o, de] of origen) { const n = o.geometry.attributes.position.count; let k = 0; for (let j = 0; j < n && k < 4; j += Math.max(1, Math.floor(n / 9))) if (nuevo[de + j] >= 0) { testigo.push({ o, j, malla: nombre, i: nuevo[de + j] }); k++; } } };
    if (cara) { // solo lo que gesticula lleva gestos; el resto del cuerpo, sin ese peso
      const o = l[0], mo = o.geometry.morphAttributes.position, seMueve = i => mo.some(a => Math.abs(a.getX(i)) + Math.abs(a.getY(i)) + Math.abs(a.getZ(i)) > 1e-5), base = o.name === 'body' ? 'cuerpo' : o.name.split('-')[0] || 'barba'; const [a, b] = parte(g, seMueve), dicc = { ...o.morphTargetDictionary };
      if (a.index.count) { const x = limpia(a, mo), n = o.name === 'body' ? 'cara' : base; sube(n, x.g, m, null, dicc); apunta(n, x.nuevo); } if (b.index.count) { const x = limpia(b), n = o.name === 'body' ? 'cuerpo' : `${base}_fijo`; sube(n, x.g, m); apunta(n, x.nuevo); }
    } else { const x = limpia(g), n = padre ? `${padre.name}_malla_${nM++}` : l.some(o => o.name.startsWith('hair')) ? (l.some(o => /tips/.test(o.name)) ? 'pelo_puntas' : 'pelo') : l.some(o => o.name === 'mechones') ? 'mechones' : l.some(o => o.name === 'barba') ? 'barba' : l.some(o => o.name.startsWith('eyes')) ? 'ojos' : `ropa_${nM++}`; sube(n, x.g, m, padre); apunta(n, x.nuevo); }
  }
  const L = await ligeras(id, nuevas, NIVELES), enteras = nuevas.length; for (const t of [...testigo]) for (const q of L.sigue(t.malla, t.i)) testigo.push({ o: t.o, j: t.j, ...q }); nuevas.push(...L.salen);
  // dónde agarra cada mano, para colgar ahí las armas
  for (const [L, n] of [['Left', 'izq'], ['Right', 'der']]) { const o = new THREE.Object3D(); o.name = `agarre_${n}`; P.agarre[L].decompose(o.position, o.quaternion, o.scale); P.h[`${L}Hand`].add(o); }
  const piezas = [...esq.bones, ...sueltos.map(q => q[0])], quieto = piezas.map(o => ({ p: o.position.toArray(), s: o.scale.toArray(), q: o.quaternion.toArray() })), cara0 = P.av.setExpression; P.av.setExpression = () => {}; for (const o of todas) if (o.morphTargetInfluences) o.morphTargetInfluences.fill(0);
  const G = movimientos(P).map(m => { dePie(); P.anima(dt); Object.assign(P, m.e); if (m.clip) P.haz(m.clip); return graba({ m, piezas, quieto, huesos: esq.bones, paso() { P.anima(dt); P.anima(dt); P.raiz.updateMatrixWorld(true); }, testigos: () => testigo.map(({ o, j, malla, i }) => ({ malla, i, p: o.localToWorld(o.getVertexPosition(j, V)).clone() })) }); });
  P.av.setExpression = cara0; piezas.forEach((o, i) => { o.position.fromArray(quieto[i].p); o.scale.fromArray(quieto[i].s); o.quaternion.fromArray(quieto[i].q); });
  P.raiz.updateMatrixWorld(true); for (const h of esq.bones) if (!h.parent?.isBone) P.raiz.attach(h); // el esqueleto colgaba del cuerpo viejo
  for (const o of [...todas, ...huecas]) o.removeFromParent(); P.raiz.traverse(o => { if (o.isMesh) gasto++; }); if (gasto) throw new Error('Han quedado piezas viejas'); P.raiz.updateMatrixWorld(true);
  for (const [o, padre] of nuevas) if (padre) { padre.visible = true; padre.add(o); } else { P.raiz.add(o); o.updateMatrixWorld(true); o.bind(esq, new THREE.Matrix4()); }
  P.raiz.updateMatrixWorld(true); const glb = await new GLTFExporter().parseAsync(P.raiz, { binary: true, animations: G.map(g => g.clip), onlyVisible: false }), revisa = await repasa(glb, G, esq.bones), suma = k => nuevas.slice(0, enteras).reduce((s, [o]) => s + (k ? o.geometry.index.count / 3 : o.geometry.attributes.position.count), 0);
  return { glb: await base64(glb), texturas: {}, revisa, ficha: { id, nombre: f.nombre, casa: f.casa, alto: +P.alto.toFixed(3), ojos: +P.yCabeza.toFixed(3), sexo: f.sexo, crio: !!f.nino, humor: f.humor ?? null, suelto: sueltos.map(q => q[0].name), mallas: nuevas.slice(0, enteras).map(([o]) => o.name), niveles: L.ficha, piezasEnLaWeb: antes.piezas, movimientos: G.map(({ m, dura, ciclo }) => ({ nombre: m.n, dura: +dura.toFixed(4), ciclo })), vertices: suma(0), triangulos: suma(1), huesos: esq.bones.length } };
}
