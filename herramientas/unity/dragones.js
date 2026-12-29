// Pasa un dragón del juego a GLB: malla con huesos, colores, materia y cada movimiento grabado como animación.
// Corre dentro del navegador (lo lanza exporta.mjs): el dragón que sale es el mismo que vuela en la web, no una copia hecha a mano.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Dragon, DRAGONES } from '../../src/dragones/dragon.js';
import { GESTOS_DRAGON } from '../../src/dragones/gestos.js';
import { ensilla } from '../../src/dragones/montura.js';

const FPS = 30, cose = N => Math.min(45, Math.round(N * .35)); // fotogramas por segundo, y cuántos se funden para que un ciclo de N cierre sin tirón
const GESTO = { 'Sōvēs': 'orden_vuela', 'Dohaerās': 'orden_sirve', 'Lykirī': 'orden_calma', 'Angōs': 'orden_ataca', 'Rȳbās': 'orden_escucha', 'Umbās': 'orden_espera', 'Naejot': 'orden_adelante' };

/** Cada movimiento: cómo está el cuerpo mientras dura. `ciclo` es el periodo que tiene que encajar; sin él, se reproduce una vez. */
function movimientos(D) {
  const d = D.d, M = d.tierra, tierra = { pose: 1, batir: .4 }, aire = { pose: 0 }, ala = bt => Math.PI * 2 / (2.6 * d.ritmo * THREE.MathUtils.lerp(.78, 1.35, THREE.MathUtils.smoothstep(bt, .5, 1.8))), L = [
    { n: 'reposo', e: tierra, ciclo: 6 }, { n: 'anda', e: { ...tierra, andar: 1, velTierra: M.anda }, ciclo: Math.PI * 2 / (M.anda * M.paso) },
    { n: 'duerme', e: { ...tierra, duerme: 1 }, ciclo: Math.PI * 2 / (M.pulso * .42) }, { n: 'amenaza', e: { ...tierra, amenaza: 1 }, ciclo: 6 }, { n: 'despereza', e: { ...tierra, estira: 1 }, ciclo: 7 },
    { n: 'aletea', e: { ...aire, batir: 1.7 }, ciclo: ala(1.7) }, { n: 'planea', e: { ...aire, batir: .2 }, ciclo: 6 }, { n: 'frena', e: { ...aire, batir: 1.7, freno: 1 }, ciclo: ala(1.7) },
    { n: 'vira_izquierda', e: { ...aire, batir: .6, giro: 1 }, ciclo: 5 }, { n: 'vira_derecha', e: { ...aire, batir: .6, giro: -1 }, ciclo: 5 },
    { n: 'fuego_tierra', e: tierra, fuego: 1, ciclo: Math.PI / M.furia.barre[1] }, { n: 'fuego_aire', e: { ...aire, batir: .8 }, fuego: 1, ciclo: Math.PI / M.furia.barre[1] },
    { n: 'ruge_tierra', e: tierra, al: D => D.ruge(), dura: 2.4 }, { n: 'ruge_aire', e: { ...aire, batir: .8 }, al: D => D.ruge(), dura: 2.4 },
    { n: 'posa', e: tierra, al: D => D.pisa(1), dura: 1.6 },
  ];
  for (const [g, [dura]] of Object.entries(GESTOS_DRAGON)) L.push({ n: GESTO[g] ?? g, e: tierra, al: D => D.gesto(g, false), dura: dura + .3 });
  for (const g of ['Angōs', 'Naejot', 'Lykirī']) L.push({ n: `${GESTO[g]}_aire`, e: { ...aire, batir: .8 }, al: D => D.gesto(g, false), dura: GESTOS_DRAGON[g][0] + .3 });
  return L;
}
const LIMPIO = { pose: 1, batir: .4, andar: 0, velTierra: 0, duerme: 0, amenaza: 0, estira: 0, freno: 0, giro: 0, agacha: 0, fauces: 0, carga: 0, gritoT: 0, gestoQ: null, echando: false };

/** Reproduce un movimiento y apunta cada hueso en cada fotograma. */
function graba(D, m, piezas, quieto) {
  Object.assign(D, LIMPIO, { t: 1, fase: 0, pasoF: 0, amp: null }, m.e);
  const paso = () => { for (let i = 0; i < 2; i++) { if (m.fuego) D.sopla(true, 1 / 60); D.anima(1 / 60); } };
  for (let i = 0; i < 4 * FPS; i++) paso(); // que se asiente: nada de lo anterior se cuela
  m.al?.(D);
  const veces = m.ciclo ? Math.max(1, Math.round(4 / m.ciclo)) : 1, dura = m.ciclo ? m.ciclo * veces : m.dura, N = Math.round(dura * FPS), COSE = m.ciclo ? cose(N) : 0, n = N + 1 + COSE, T = piezas.map(() => ({ q: [], p: [], s: [] })), mundo = [];
  for (let f = 0; f < n; f++) {
    if (f || !m.al) paso(); D.raiz.updateMatrixWorld(true);
    piezas.forEach((o, i) => { T[i].q.push(o.quaternion.clone()); T[i].p.push(o.position.clone()); T[i].s.push(o.scale.clone()); }); mundo.push(D.esq.bones.map(b => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld)));
  }
  if (m.ciclo) for (const t of T) { // el final se funde con lo que venía antes del principio, y el último fotograma es el primero
    for (let k = 0; k < COSE; k++) { const w = 1 - THREE.MathUtils.smoothstep(k / COSE, 0, 1); t.q[k].slerp(t.q[N + k], w); t.p[k].lerp(t.p[N + k], w); t.s[k].lerp(t.s[N + k], w); }
    t.q.length = t.p.length = t.s.length = N + 1; t.q[N] = t.q[0].clone(); t.p[N] = t.p[0].clone(); t.s[N] = t.s[0].clone();
  }
  const tiempos = Float32Array.from({ length: N + 1 }, (_, i) => i * dura / N), pistas = [], cambia = (L, de) => L.some(v => v.toArray().some((x, j) => Math.abs(x - de[j]) > 1e-5)); // distinto de como viene en el archivo, aunque no se mueva
  piezas.forEach((o, i) => {
    const { q, p, s } = T[i]; for (let k = 1; k < q.length; k++) if (q[k].dot(q[k - 1]) < 0) q[k].set(-q[k].x, -q[k].y, -q[k].z, -q[k].w);
    pistas.push(new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, tiempos, q.flatMap(v => v.toArray())));
    if (cambia(p, quieto[i].p)) pistas.push(new THREE.VectorKeyframeTrack(`${o.name}.position`, tiempos, p.flatMap(v => v.toArray()))); if (cambia(s, quieto[i].s)) pistas.push(new THREE.VectorKeyframeTrack(`${o.name}.scale`, tiempos, s.flatMap(v => v.toArray())));
  });
  return { clip: new THREE.AnimationClip(m.n, dura, pistas), mundo, dura, ciclo: !!m.ciclo, N };
}

const lienzo = t => { const { width, height, data } = t.image, c = document.createElement('canvas'); c.width = width; c.height = height; const g = c.getContext('2d'); if (data) g.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0); else g.drawImage(t.image, 0, 0); return c; }, aPNG = t => lienzo(t).toDataURL('image/png').split(',')[1];
/** Las texturas hechas a base de números, en un lienzo: el escritor de GLB solo sabe copiar imágenes. */
const imagen = t => { if (!t?.image?.data) return t; const c = new THREE.CanvasTexture(lienzo(t)); c.wrapS = t.wrapS; c.wrapT = t.wrapT; c.flipY = t.flipY; c.colorSpace = t.colorSpace; c.repeat.copy(t.repeat); return c; };
const base64 = b => new Promise(si => { const r = new FileReader(); r.onload = () => si(r.result.split(',')[1]); r.readAsDataURL(new Blob([b])); });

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
  const nombres = new Set(); D.esq.bones.forEach(b => { if (!b.name || nombres.has(b.name)) throw new Error(`${id}: hueso sin nombre propio (${b.name})`); nombres.add(b.name); });
  const piezas = [D.cuerpo, ...D.esq.bones, ...(D.ojos ?? [])], reposa = () => { Object.assign(D, LIMPIO, { t: 1, fase: 0, pasoF: 0, amp: 0 }); D.anima(0); D.raiz.updateMatrixWorld(true); return piezas.map(o => ({ p: o.position.toArray(), s: o.scale.toArray() })); };
  for (let i = 0; i < 240; i++) { Object.assign(D, LIMPIO); D.anima(1 / 60); } const quieto = reposa(), G = movimientos(D).map(m => ({ m, ...graba(D, m, piezas, quieto) })); for (let i = 0; i < 240; i++) { Object.assign(D, LIMPIO); D.anima(1 / 60); } reposa().forEach((q, i) => { piezas[i].position.fromArray(quieto[i].p); piezas[i].scale.fromArray(quieto[i].s); }); D.raiz.updateMatrixWorld(true);
  const glb = await new GLTFExporter().parseAsync(D.raiz, { binary: true, animations: G.map(g => g.clip), onlyVisible: false });
  const revisa = await repasa(glb, G, D);
  const V = v => v.toArray().map(x => +x.toFixed(4)), W = o => V(o.getWorldPosition(new THREE.Vector3()));
  return {
    glb: await base64(glb), texturas: Object.fromEntries(await Promise.all(fisico.map(async ([n, t]) => [n, await aPNG(t)]))), revisa,
    ficha: { id, nombre: d.nombre, apodo: d.apodo, jinete: d.jinete, genio: d.tierra.genio, tam: d.tam, apoyo: +(D.apoyo * d.tam).toFixed(4), escama: d.escama, luzAla: d.luzAla, anda: d.tierra.anda, vuelo: d.vuelo, aliento: d.aliento, coraza: d.coraza, fuego: d.fuego, fuegoHab: d.fuegoHab ?? null, voz: d.voz, habilidad: { id: d.habilidad.id, nombre: d.habilidad.nombre, dura: d.habilidad.dura, espera: d.habilidad.espera },
      silla: silla ? { hueso: 'pecho', lugar: W(D.raiz.getObjectByName('montura') ?? D.pecho) } : null, boca: W(boca), choques: D.bultos().map(([p, r], i) => ({ hueso: [D.pecho, D.cadera, D.cabeza, ...D.cuello, ...D.cola, ...D.patas.flat()][i].name, radio: +r.toFixed(3) })),
      movimientos: G.map(({ m, dura, ciclo }) => ({ nombre: m.n, dura: +dura.toFixed(4), ciclo })), vertices: mallas.reduce((s, o) => s + o.geometry.attributes.position.count, 0), triangulos: mallas.reduce((s, o) => s + o.geometry.index.count / 3, 0), huesos: D.esq.bones.length },
  };
}
/** Abre el archivo recién hecho y comprueba que cada hueso cae donde caía en el juego. Medido en metros. */
async function repasa(glb, G, D) {
  const g = await new GLTFLoader().parseAsync(glb.slice(0), ''), raiz = g.scene, mix = new THREE.AnimationMixer(raiz), v = new THREE.Vector3(), H = D.esq.bones.map(b => raiz.getObjectByName(b.name)); let peor = 0, donde = '', costura = 0, dondeC = '';
  if (H.some(h => !h)) throw new Error('Faltan huesos en el archivo');
  const mide = (clip, t) => { mix.stopAllAction(); mix.clipAction(clip).reset().play(); mix.setTime(t); raiz.updateMatrixWorld(true); return H.map(h => v.setFromMatrixPosition(h.matrixWorld).clone()); };
  for (const x of G) {
    const clip = g.animations.find(a => a.name === x.m.n); if (!clip) throw new Error(`Falta ${x.m.n}`);
    for (const f of [x.ciclo ? cose(x.N) + 1 : 3, Math.round(x.N * .5), Math.round(x.N * .8)]) mide(clip, f * x.dura / x.N).forEach((p, i) => { const e = p.distanceTo(x.mundo[f][i]); if (e > peor) { peor = e; donde = `${x.m.n} · ${H[i].name}`; } });
    if (x.ciclo) { const h = x.dura / x.N, W = x.mundo, propio = H.map((_, i) => { let m = 0; for (let f = 1; f < W.length - 1; f++) m = Math.max(m, W[f][i].clone().multiplyScalar(2).sub(W[f - 1][i]).sub(W[f + 1][i]).length()); return m; }), a = mide(clip, x.dura - h), b = mide(clip, 0), c = mide(clip, h); a.forEach((p, i) => { const salto = Math.max(0, b[i].clone().sub(p).distanceTo(c[i].clone().sub(b[i])) - propio[i]); /* lo que tira de más respecto al meneo propio del movimiento */ if (salto > costura) { costura = salto; dondeC = `${x.m.n} · ${H[i].name}`; } }); }
  }
  return { peor: +peor.toFixed(4), donde, costura: +costura.toFixed(4), dondeC, materiales: [...new Set((() => { const l = []; raiz.traverse(o => o.isMesh && l.push(o.material.name)); return l; })())] };
}
