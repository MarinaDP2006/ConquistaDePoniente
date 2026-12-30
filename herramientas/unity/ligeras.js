// Versiones ligeras de personas y dragones, para cuando están lejos: mismo esqueleto y mismos movimientos, muchos menos triángulos.
// Solo se quitan puntos, nunca se mueven: cada uno conserva el hueso que lo lleva. La excepción son barbas y pieles, que se ralean.
import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { lienzo } from './comun.js';

const COPIA = ['position', 'normal', 'uv', 'uv1', 'uv2', 'color', 'skinIndex', 'skinWeight'];
/** Deja solo los puntos que usa `ix` y dice dónde ha ido cada uno. */
function recorta(g, ix) {
  const nuevo = new Int32Array(g.attributes.position.count).fill(-1), de = [], I = Uint32Array.from(ix, i => { if (nuevo[i] < 0) { nuevo[i] = de.length; de.push(i); } return nuevo[i]; }), s = new THREE.BufferGeometry();
  for (const k of COPIA) { const a = g.attributes[k]; if (!a) continue; const n = a.itemSize, b = new a.array.constructor(de.length * n); de.forEach((v, i) => { for (let j = 0; j < n; j++) b[i * n + j] = a.array[v * n + j]; }); s.setAttribute(k, new THREE.BufferAttribute(b, n, a.normalized)); }
  s.setIndex(new THREE.BufferAttribute(I, 1)); return { g: s, nuevo };
}
/** Quita triángulos hasta llegar a `tope` o hasta que el bulto se separe `error` metros, lo que pase antes. */
function adelgaza(g, tope, error, lejos, solo) {
  const n = g.attributes.position.count, A = new Float32Array(n * 6), N = g.attributes.normal, C = g.attributes.color, U = g.attributes.uv; for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) A[i * 6 + j] = N.getComponent(i, j); if (lejos) for (let j = 0; j < 3; j++) A[i * 6 + 3 + j] = C.getComponent(i, j); else if (U) { A[i * 6 + 3] = U.getX(i); A[i * 6 + 4] = U.getY(i); } }
  const [ix, e] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(solo ?? g.index.array), new Float32Array(g.attributes.position.array), 3, A, 6, lejos ? [.1, .1, .1, .25, .25, .25] : [.2, .2, .2, .2, .2, 0], null, Math.min(Math.max(1, Math.round(tope)) * 3, (solo ?? g.index.array).length), error, lejos ? ['ErrorAbsolute', 'Permissive', 'Prune'] : ['ErrorAbsolute', 'Permissive']);
  return solo ? { ix, e } : { ...recorta(g, ix), e };
}
/** Todo en una pieza, con el presupuesto repartido: si no, el pelo (cientos de tiras sueltas) se lo come y la cara se queda en nada. */
function reparte(g, desde, tope, error, pelusas) {
  const de = i => { let n = desde[0][0]; for (const [k, off] of desde) if (off <= i) n = k; return n; }, X = g.index.array, m = { pelusa: [], pelo: [], cara: [], resto: [] }; for (let i = 0; i < X.length; i += 3) { const n = de(X[i]); (pelusas.has(n) ? m.pelusa : /^pelo/.test(n) ? m.pelo : /^(cara|ojos|eyebrows)/.test(n) ? m.cara : m.resto).push(X[i], X[i + 1], X[i + 2]); }
  const sale = [...m.pelusa]; let e = 0, queda = tope; const P = new Float32Array(g.attributes.position.array);
  if (m.pelo.length) { const [ix] = MeshoptSimplifier.simplifySloppy(new Uint32Array(m.pelo), P, 3, null, Math.min(Math.round(tope * .14) * 3, m.pelo.length), 1), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), ve = (v, i) => v.fromArray(P, i * 3); for (let i = 0; i < ix.length; i += 3) { ve(A, ix[i]); ve(B, ix[i + 1]); ve(C, ix[i + 2]); const L = Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)), alto = B.sub(A).cross(C.sub(A)).length() / L; if (alto * 8 > L) sale.push(ix[i], ix[i + 1], ix[i + 2]); /* ni una hebra tiesa */ } queda -= ix.length / 3; } // el pelo, como bulto
  if (m.cara.length) { const q = adelgaza(g, tope * .14, error * .5, true, m.cara); sale.push(...q.ix); e = q.e; queda -= q.ix.length / 3; }
  if (m.resto.length) { const q = adelgaza(g, queda, error, true, m.resto); sale.push(...q.ix); e = Math.max(e, q.e); }
  return { ...recorta(g, sale), e };
}
/** Los trozos sueltos de una malla, cada uno con sus triángulos. */
function trozos(g) {
  const n = g.attributes.position.count, P = g.attributes.position, X = g.index?.array ?? Uint32Array.from({ length: n }, (_, i) => i), f = Int32Array.from({ length: n }, (_, i) => i), r = i => { while (f[i] !== i) i = f[i] = f[f[i]]; return i; }, visto = new Map();
  for (let i = 0; i < n; i++) { const k = `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`; if (visto.has(k)) f[r(i)] = r(visto.get(k)); else visto.set(k, i); } for (let i = 0; i < X.length; i += 3) { f[r(X[i])] = r(X[i + 1]); f[r(X[i + 1])] = r(X[i + 2]); }
  const T = new Map(); for (let i = 0; i < X.length; i += 3) { const k = r(X[i]); if (!T.has(k)) T.set(k, []); T.get(k).push(X[i], X[i + 1], X[i + 2]); } return [...T.values()];
}
/** Recortada y en cientos de trozos diminutos: barba, cuello de piel, flecos. El pelo no, que son láminas largas. */
const esPelusa = (o, l) => o.material.alphaTest > 0 && !o.name.startsWith('pelo') && l.length > 150 && l.reduce((s, t) => s + t.length / 3, 0) / l.length <= 12;
/** Barbas y pieles son miles de mechones sueltos: no se pueden simplificar. Quedan unos pocos, repartidos y más anchos, para que tapen lo mismo. */
function ralea(g, l, tope, tapa) {
  const P = g.attributes.position, total = l.reduce((s, t) => s + t.length / 3, 0), paso = Math.max(1, total / tope), ix = []; for (let k = 0; k < l.length; k += paso) ix.push(...l[Math.floor(k)]);
  const a = Math.min(3, Math.sqrt(paso)) * tapa, q = g.clone(), Q = q.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3(); for (const t of l) { const u = [...new Set(t)]; c.set(0, 0, 0); for (const i of u) c.add(v.fromBufferAttribute(P, i)); c.divideScalar(u.length); for (const i of u) { v.fromBufferAttribute(P, i).sub(c).multiplyScalar(a).add(c); Q.setXYZ(i, v.x, v.y, v.z); } }
  return recorta(q, ix).g;
}
const pintas = new Map();
/** La foto de una tela, reducida a manchas: a lo lejos solo se ve su color medio. */
const pinta = t => { if (!t?.image) return null; if (!pintas.has(t.source.uuid)) { const c = document.createElement('canvas'), L = 64; c.width = c.height = L; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(lienzo(t), 0, 0, L, L); pintas.set(t.source.uuid, x.getImageData(0, 0, L, L).data); } return pintas.get(t.source.uuid); };
/** El color de un mechón, sin contar lo transparente. */
const medio = F => { const q = [0, 0, 0]; let t = 0; for (let i = 0; i < F.length; i += 4) { const a = F[i + 3] / 255; t += a; for (let j = 0; j < 3; j++) q[j] += lineal(F[i + j]) * a; } return q.map(x => x / (t || 1)); };
const lineal = v => { v /= 255; return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
/** Junta varias piezas en una, con el color de su foto ya puesto en cada punto. */
function funde(l) { // `pelusa`: ya raleada
  const n = l.reduce((s, o) => s + o.geometry.attributes.position.count, 0), s = new THREE.BufferGeometry(), I = [], A = { position: [3, Float32Array], normal: [3, Float32Array], color: [3, Float32Array], uv1: [2, Float32Array], skinIndex: [4, Uint16Array], skinWeight: [4, Float32Array] }, piel = !!l[0].geometry.attributes.skinIndex; let off = 0; const desde = [];
  for (const k in A) if (piel || !k.startsWith('skin')) s.setAttribute(k, new THREE.BufferAttribute(new A[k][1](n * A[k][0]), A[k][0]));
  for (const o of l) {
    const g = o.geometry, m = o.material, c = g.attributes.position.count, F = pinta(m.map), pelusa = !!o.pelusa, uno = pelusa && F && medio(F), U = g.attributes.uv, op = new Float32Array(c).fill(1), t = m.map, ix = g.index?.array ?? Uint32Array.from({ length: c }, (_, i) => i); desde.push([o.name, off]);
    for (const k in s.attributes) { const d = s.attributes[k], a = g.attributes[k]; for (let i = 0; i < c; i++) for (let j = 0; j < d.itemSize; j++) d.setComponent(off + i, j, a && j < a.itemSize ? a.getComponent(i, j) : k === 'color' ? 1 : 0); }
    const co = m.color ?? new THREE.Color(1, 1, 1); for (let i = 0; i < c; i++) { let q = [1, 1, 1]; if (uno) q = uno; else if (F && U) { const w = x => ((Math.floor(x * 64) % 64) + 64) % 64, p = (w(t.flipY ? 1 - U.getY(i) : U.getY(i)) * 64 + w(U.getX(i))) * 4; q = [lineal(F[p]), lineal(F[p + 1]), lineal(F[p + 2])]; op[i] = F[p + 3] / 255; } ['r', 'g', 'b'].forEach((k, j) => s.attributes.color.setComponent(off + i, j, s.attributes.color.getComponent(off + i, j) * q[j] * co[k] * (1 - .65 * (m.metalness ?? 0)))); /* el metal refleja poco cielo gris: pintado, tiene que ser más oscuro */ }
    const hueco = !pelusa && (m.alphaTest > 0 || m.transparent); for (let i = 0; i < ix.length; i += 3) if (!hueco || op[ix[i]] + op[ix[i + 1]] + op[ix[i + 2]] > 1.2) I.push(off + ix[i], off + ix[i + 1], off + ix[i + 2]); /* los mechones casi transparentes no están */ off += c;
  }
  s.setIndex(new THREE.BufferAttribute(Uint32Array.from(I), 1)); return { g: s, desde };
}
/**
 * `mallas`: [malla, padre]; `niveles`: { n, desde (m), tope (triángulos), error (m), una, sin }. Con `una`, todo lo que cuelga del mismo sitio va en una pieza pintada.
 * Devuelve las mallas nuevas, con nombre `media_ropa_0`, `lejos`..., y `sigue(malla, i)`: dónde está ahora el punto `i` en cada nivel.
 */
export async function ligeras(id, mallas, niveles, escala = 1) { // escala: metros por unidad de la malla
  await MeshoptSimplifier.ready; const sueltas = new Map(); for (const [o] of mallas) if (o.material.alphaTest > 0) { const t = trozos(o.geometry); if (esPelusa(o, t)) sueltas.set(o.name, t); }
  const salen = [], pasos = [], ficha = [], suma = g => (g.index?.count ?? g.attributes.position.count) / 3;
  for (const v of niveles) {
    const l = mallas.filter(([o]) => !v.sin?.test(o.name)).map(([o, padre]) => !sueltas.has(o.name) ? [o, padre] : [{ name: o.name, isSkinnedMesh: o.isSkinnedMesh, material: o.material, pelusa: true, geometry: ralea(o.geometry, sueltas.get(o.name), v.pelusa, v.una ? .65 : 1) }, padre]), total = l.filter(([o]) => !o.pelusa).reduce((s, [o]) => s + suma(o.geometry), 0); let e = 0, tris = 0; const hechas = [];
    const mete = (nombre, r, mat, padre, piel, desde) => { if (!r.g.index.count) return; const o = piel ? new THREE.SkinnedMesh(r.g, mat) : new THREE.Mesh(r.g, mat); o.name = nombre; salen.push([o, padre]); hechas.push(nombre); e = Math.max(e, r.e); tris += r.g.index.count / 3; if (piel) for (const [de, off] of desde) pasos.push({ de, off, malla: nombre, nuevo: r.nuevo }); };
    if (!v.una) for (const [o, padre] of l) { const g = o.geometry; if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); mete(`${v.n}_${o.name}`, o.pelusa ? { g, e: 0, nuevo: new Int32Array(0) } : adelgaza(g, v.tope * suma(g) / total, v.error / escala), o.material, padre, o.isSkinnedMesh, [[o.name, 0]]); }
    else { const sitios = new Map(); for (const [o, padre] of l) { const k = padre ?? null; if (!sitios.has(k)) sitios.set(k, []); sitios.get(k).push(o); }
      for (const [padre, q] of sitios) { const { g, desde } = funde(q); if (!g.index.count) continue; const mat = Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, side: THREE.DoubleSide }), { name: `${id}_${v.n}` }); mete(padre ? `${v.n}_${padre.name}` : v.n, reparte(g, desde, Math.max(60, v.tope * q.filter(o => !o.pelusa).reduce((s, o) => s + suma(o.geometry), 0) / total), v.error / escala, sueltas), mat, padre, q[0].isSkinnedMesh, desde); } }
    ficha.push({ nombre: v.n, desde: v.desde, triangulos: tris, piezas: hechas.length, separa: +(e * escala).toFixed(4), mallas: hechas });
  }
  return { salen, ficha, sigue: (malla, i) => pasos.filter(p => p.de === malla && !sueltas.has(malla) && p.nuevo[p.off + i] >= 0).map(p => ({ malla: p.malla, i: p.nuevo[p.off + i] })) };
}
