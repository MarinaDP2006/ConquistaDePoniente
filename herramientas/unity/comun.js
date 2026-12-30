// Lo que comparten dragones y personas al pasar a GLB: grabar movimientos, hacer imágenes y repasar el archivo una vez escrito.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const FPS = 30, cose = N => Math.min(45, Math.round(N * .35)); // fotogramas por segundo, y cuántos se funden para que un ciclo de N cierre sin tirón

/** Reproduce un movimiento y apunta cada pieza en cada fotograma. `paso()` avanza un fotograma y deja las matrices al día. `testigos(f)`: puntos de la piel que luego se buscan en el archivo. */
export function graba({ m, paso, huesos, piezas, quieto, testigos }) {
  for (let i = 0; i < 4 * FPS; i++) paso(); // que se asiente: nada de lo anterior se cuela
  m.al?.();
  const T = piezas.map(() => ({ q: [], p: [], s: [] })), mundo = [], ciclo = typeof m.ciclo === 'function' ? m.ciclo() : m.ciclo, veces = ciclo ? Math.max(1, Math.round((m.largo ?? 4) / ciclo)) : 1, dura = ciclo ? ciclo * veces : m.dura, N = Math.round(dura * FPS), COSE = ciclo ? cose(N) : 0, n = N + 1 + COSE, medio = Math.round(N * .5); let piel = null;
  for (let f = 0; f < n; f++) {
    if (f || !m.al) paso(); piezas.forEach((o, i) => { T[i].q.push(o.quaternion.clone()); T[i].p.push(o.position.clone()); T[i].s.push(o.scale.clone()); }); mundo.push(huesos.map(b => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld))); if (f === medio) piel = testigos?.();
  }
  if (ciclo) for (const t of T) { // el final se funde con lo que venía antes del principio, y el último fotograma es el primero
    for (let k = 0; k < COSE; k++) { const w = 1 - THREE.MathUtils.smoothstep(k / COSE, 0, 1); t.q[k].slerp(t.q[N + k], w); t.p[k].lerp(t.p[N + k], w); t.s[k].lerp(t.s[N + k], w); }
    t.q.length = t.p.length = t.s.length = N + 1; t.q[N] = t.q[0].clone(); t.p[N] = t.p[0].clone(); t.s[N] = t.s[0].clone();
  }
  const tiempos = Float32Array.from({ length: N + 1 }, (_, i) => i * dura / N), pistas = [], lejos = (L, de) => L.some(v => { const a = v.toArray(); return a.some((x, j) => Math.abs(x - de[j]) > 1e-5); }), pon = (Tipo, n, L) => pistas.push(lejos(L, L[0].toArray()) ? new Tipo(n, tiempos, L.flatMap(v => v.toArray())) : new Tipo(n, [0, dura], [...L[0].toArray(), ...L[0].toArray()])); // lo que no se mueve ocupa dos fotogramas, no cien
  piezas.forEach((o, i) => {
    const { q, p, s } = T[i]; for (let k = 1; k < q.length; k++) if (q[k].dot(q[k - 1]) < 0) q[k].set(-q[k].x, -q[k].y, -q[k].z, -q[k].w);
    pon(THREE.QuaternionKeyframeTrack, `${o.name}.quaternion`, q); if (lejos(p, quieto[i].p)) pon(THREE.VectorKeyframeTrack, `${o.name}.position`, p); if (lejos(s, quieto[i].s)) pon(THREE.VectorKeyframeTrack, `${o.name}.scale`, s); // distinto de como viene en el archivo, aunque no se mueva
  });
  return { m, clip: new THREE.AnimationClip(m.n, dura, pistas), mundo, dura, ciclo: !!ciclo, N, medio, piel };
}

export const lienzo = t => { const { width, height, data } = t.image, c = document.createElement('canvas'); c.width = width; c.height = height; const g = c.getContext('2d'); if (data) g.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0); else g.drawImage(t.image, 0, 0); return c; }, aPNG = t => lienzo(t).toDataURL('image/png').split(',')[1];
/** Las texturas hechas a base de números, en un lienzo: el escritor de GLB solo sabe copiar imágenes. */
const hechas = new Map();
export const imagen = t => { if (!t?.image?.data) return t; if (hechas.has(t)) return hechas.get(t); const c = new THREE.CanvasTexture(lienzo(t)); c.wrapS = t.wrapS; c.wrapT = t.wrapT; c.flipY = t.flipY; c.colorSpace = t.colorSpace; c.repeat.copy(t.repeat); hechas.set(t, c); return c; };
export const base64 = b => new Promise(si => { const r = new FileReader(); r.onload = () => si(r.result.split(',')[1]); r.readAsDataURL(new Blob([b])); });

/** Cadenas, botones, marcos de ventana: la web repite una pieza en la tarjeta gráfica; el archivo las necesita todas. */
export function desgrana(o) {
  const M = new THREE.Matrix4(), c = new THREE.Color(), l = Array.from({ length: o.count }, (_, i) => { o.getMatrixAt(i, M); const g = o.geometry.clone().applyMatrix4(M); if (o.instanceColor) { o.getColorAt(i, c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) c.toArray(a, k * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); } return g; }), mat = o.material.clone(); if (o.instanceColor) mat.vertexColors = true;
  const m = new THREE.Mesh(mergeGeometries(l), mat); m.name = o.name; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.visible = o.visible; return m;
}

/** Abre el archivo recién hecho y comprueba que huesos y piel caen donde caían en el juego. Medido en metros. */
export async function repasa(glb, G, huesos) {
  const g = await new GLTFLoader().parseAsync(glb.slice(0), ''), raiz = g.scene, mix = new THREE.AnimationMixer(raiz), v = new THREE.Vector3(), H = huesos.map(b => raiz.getObjectByName(b.name)), r = { peor: 0, donde: '', piel: 0, dondeP: '', costura: 0, dondeC: '' };
  if (H.some(h => !h)) throw new Error('Faltan huesos en el archivo');
  const pone = (clip, t) => { mix.stopAllAction(); mix.clipAction(clip).reset().play(); mix.setTime(t); raiz.updateMatrixWorld(true); }, mide = (clip, t) => { pone(clip, t); return H.map(h => v.setFromMatrixPosition(h.matrixWorld).clone()); };
  for (const x of G) {
    const clip = g.animations.find(a => a.name === x.m.n); if (!clip) throw new Error(`Falta ${x.m.n}`);
    for (const f of [x.ciclo ? cose(x.N) + 1 : 3, x.medio, Math.round(x.N * .8)]) mide(clip, f * x.dura / x.N).forEach((p, i) => { const e = p.distanceTo(x.mundo[f][i]); if (e > r.peor) { r.peor = e; r.donde = `${x.m.n} · ${H[i].name}`; } });
    if (x.piel) { pone(clip, x.medio * x.dura / x.N); const mallas = new Map(); for (const { malla, i, p } of x.piel) { let o = mallas.get(malla); if (!o) { raiz.traverse(q => { if (q.isMesh && q.name === malla) o = q; }); if (!o) throw new Error(`Falta la malla ${malla}`); mallas.set(malla, o); } const e = o.localToWorld(o.getVertexPosition(i, v)).distanceTo(p); if (e > r.piel) { r.piel = e; r.dondeP = `${x.m.n} · ${malla}`; } } }
    if (x.ciclo) { const h = x.dura / x.N, W = x.mundo, propio = H.map((_, i) => { let m = 0; for (let f = 1; f < W.length - 1; f++) m = Math.max(m, W[f][i].clone().multiplyScalar(2).sub(W[f - 1][i]).sub(W[f + 1][i]).length()); return m; }), a = mide(clip, x.dura - h), b = mide(clip, 0), c = mide(clip, h); a.forEach((p, i) => { const salto = Math.max(0, b[i].clone().sub(p).distanceTo(c[i].clone().sub(b[i])) - propio[i]); /* lo que tira de más respecto al meneo propio del movimiento */ if (salto > r.costura) { r.costura = salto; r.dondeC = `${x.m.n} · ${H[i].name}`; } }); }
  }
  for (const k of ['peor', 'piel', 'costura']) r[k] = +r[k].toFixed(4); return r;
}
