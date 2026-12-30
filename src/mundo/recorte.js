// Recorte: que la tarjeta no dibuje lo que nadie ve. Da volumen a lo que se deforma y parte en parcelas lo que ocupa media comarca.
import * as THREE from 'three';
// En gafas pesa más cada orden de dibujo que los triángulos que se dibujan de sobra: menos trozos y más grandes.
// Se sabe por el navegador: el de unas gafas autónomas lo dice. Unas gafas enchufadas a un PC usan la tarjeta del PC, y no hay que aligerar nada.
export const GAFAS = import.meta.env?.MODE === 'vr' || /OculusBrowser|PicoBrowser|Wolvic|\bQuest\b/i.test(globalThis.navigator?.userAgent ?? '');
/** Teléfono o tableta: se apunta con el dedo. Un Android con lápiz o un iPad con teclado también dicen tener puntero fino, y siguen siendo lo que son. */
export const MOVIL = !GAFAS && (globalThis.navigator?.maxTouchPoints ?? 0) > 0 && !!globalThis.matchMedia?.('(pointer: coarse)').matches && (!globalThis.matchMedia('(any-pointer: fine)').matches || /Android|iPhone|iPad|Macintosh/.test(globalThis.navigator.userAgent));
/** Lo que comparten unas gafas autónomas y un teléfono: poca memoria y una tarjeta que se calienta. */
export const LIGERO = GAFAS || MOVIL;

/** Volumen de quien tiene huesos: su malla se mueve en la tarjeta y three no puede medirla. `y` y `r` en metros del propio cuerpo. */
export function volumen(raiz, y = 1, r = 2.6) { raiz.traverse(o => { if (o.isSkinnedMesh) { o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, y, 0), r); o.frustumCulled = true; } }); return raiz; }

/** Lo mismo para un dragón: una esfera que cabe con las alas abiertas en cualquier postura. */
export function volumenAlas(o) { o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), (b.radius + b.center.length()) * 1.15); o.frustumCulled = true; return o; }

/** Parte una malla repetida en parcelas de `lado` metros; comparten geometría y material. */
export function parcela(m, lado = LIGERO ? 260 : 64) {
  if (m.count < 12) { m.computeBoundingSphere(); m.boundingSphere.radius += 1; m.frustumCulled = true; return [m]; }
  const M = new THREE.Matrix4(), c = new THREE.Color(), celdas = new Map();
  for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const k = Math.floor(M.elements[12] / lado) + ',' + Math.floor(M.elements[14] / lado); if (!celdas.has(k)) celdas.set(k, []); celdas.get(k).push(i); }
  const l = [...celdas.values()].map(ix => { const q = new THREE.InstancedMesh(m.geometry, m.material, ix.length); q.name = m.name; q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; ix.forEach((i, j) => { m.getMatrixAt(i, M); q.setMatrixAt(j, M); if (m.instanceColor) { m.getColorAt(i, c); q.setColorAt(j, c); } }); q.computeBoundingSphere(); q.boundingSphere.radius += 1; return q; });
  m.dispose(); return l;
}

/** Parte en `t`×`t` losas una malla de rejilla de N×N cuadros. Los vértices son los mismos, así que no hay costuras. */
export function losas(m, N, t = LIGERO ? 2 : 6) {
  const g = m.geometry, p = g.attributes.position, ix = g.index.array, l = [], v = new THREE.Vector3();
  for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) {
    const j0 = Math.floor(a * N / t), j1 = Math.floor((a + 1) * N / t), i0 = Math.floor(b * N / t), i1 = Math.floor((b + 1) * N / t), T = new Uint32Array((j1 - j0) * (i1 - i0) * 6), caja = new THREE.Box3(); let k = 0;
    for (let j = j0; j < j1; j++) { const o = (j * N + i0) * 6, n = (i1 - i0) * 6; T.set(ix.subarray(o, o + n), k); k += n; }
    for (const i of T) caja.expandByPoint(v.fromBufferAttribute(p, i));
    const q = new THREE.BufferGeometry(); for (const c in g.attributes) q.setAttribute(c, g.attributes[c]); q.setIndex(new THREE.BufferAttribute(T, 1)); q.boundingBox = caja; q.boundingSphere = caja.getBoundingSphere(new THREE.Sphere());
    const o = new THREE.Mesh(q, m.material); o.receiveShadow = m.receiveShadow; o.castShadow = m.castShadow; l.push(o);
  }
  return l;
}
