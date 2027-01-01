// Dieta para gafas y teléfonos: dos ojos y un procesador de móvil no pueden pedir quince dibujos por vecino. De cerca, cada cual lleva su ropa entera; de lejos, la misma persona en una sola malla con los colores horneados.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const LEJOS = 6.5, V = new THREE.Vector3(), C = new THREE.Color(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), fotos = new WeakMap();
/** Copia pequeña y legible de una textura; los colores salen en lineal. */
function lee(t) {
  if (!t?.image) return null; if (fotos.has(t)) return fotos.get(t); let r = null;
  try { const c = document.createElement('canvas'), n = c.width = c.height = 128, g = c.getContext('2d', { willReadFrequently: true }); if (t.image.data) { const w = t.image.width, h = t.image.height, k = new OffscreenCanvas(w, h); k.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(t.image.data), w, h), 0, 0); g.drawImage(k, 0, 0, n, n); } else g.drawImage(t.image, 0, 0, n, n); r = { n, d: g.getImageData(0, 0, n, n).data }; } catch { /* textura que no se deja leer: se queda en su color */ } fotos.set(t, r); return r;
}
const vuelta = x => x - Math.floor(x);
/** Una pieza de la persona, suelta: posición, normal, color y huesos en el espacio del esqueleto. */
function pieza(m, E, inv) {
  const g = m.geometry, P = g.attributes.position, n = P.count, q = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), mat = Array.isArray(m.material) ? m.material[0] : m.material, f = lee(mat.map), uv = g.attributes.uv, vc = mat.vertexColors && g.attributes.color, base = mat.color ?? C.set('#888'), metal = mat.metalness ?? 0;
  let b = -1; if (m.isSkinnedMesh) M.copy(m.bindMatrix); else { let o = m.parent; while (o && !o.isBone) o = o.parent; b = E.bones.indexOf(o); if (b < 0) return null; M.copy(E.boneInverses[b]).invert(); V.set(0, 0, 0); const loc = new THREE.Matrix4().copy(o.matrixWorld).invert().multiply(m.matrixWorld); M.multiply(loc); }
  N.getNormalMatrix(M); const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    V.fromBufferAttribute(P, i).applyMatrix4(M).toArray(pos, i * 3); if (g.attributes.normal) V.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(N).normalize().toArray(nor, i * 3);
    c.setRGB(1, 1, 1); if (f && uv) { let u = V.set(uv.getX(i), uv.getY(i), 1); if (mat.map.matrixAutoUpdate) mat.map.updateMatrix(); u = u.applyMatrix3(mat.map.matrix); const y = vuelta(u.y), k = (Math.min(f.n - 1, (mat.map.flipY ? 1 - y : y) * f.n | 0) * f.n + Math.min(f.n - 1, vuelta(u.x) * f.n | 0)) * 4; c.setRGB(f.d[k] / 255, f.d[k + 1] / 255, f.d[k + 2] / 255, THREE.SRGBColorSpace); }
    c.multiply(base); if (vc) { c.r *= vc.getX(i); c.g *= vc.getY(i); c.b *= vc.getZ(i); } c.multiplyScalar(1 - metal * .35); c.toArray(col, i * 3);
    if (b >= 0) { si[i * 4] = b; sw[i * 4] = 1; } else for (let k = 0; k < 4; k++) { si[i * 4 + k] = g.attributes.skinIndex.getComponent(i, k); sw[i * 4 + k] = g.attributes.skinWeight.getComponent(i, k); }
  }
  q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const ix = g.index ? g.index.array : null, r = g.drawRange, a = r.start, z = Math.min(ix ? ix.length : n, r.count === Infinity ? 1e9 : a + r.count); q.setIndex(new THREE.BufferAttribute(ix ? Uint32Array.from(ix.subarray(a, z)) : Uint32Array.from({ length: z - a }, (_, i) => a + i), 1)); return q;
}
/** Junta los vértices que caen en la misma casilla de tres centímetros y tira los triángulos que se quedan en nada: a siete metros no se distingue y cuesta la quinta parte. */
function resume(g, lado = .028) {
  const P = g.attributes.position, I = g.index.array, n = P.count, de = new Uint32Array(n), ya = new Map(), l = []; const usa = new Uint8Array(n); for (const i of I) usa[i] = 1; for (let i = 0; i < n; i++) { if (!usa[i]) continue; const k = (Math.round(P.getX(i) / lado) + 2048) * 16777216 + (Math.round(P.getY(i) / lado) + 2048) * 4096 + Math.round(P.getZ(i) / lado) + 2048; let j = ya.get(k); if (j === undefined) { j = l.length; l.push(i); ya.set(k, j); } de[i] = j; }
  const ix = [], visto = new Set(); for (let i = 0; i < I.length; i += 3) { const a = de[I[i]], b = de[I[i + 1]], c = de[I[i + 2]]; if (a === b || b === c || a === c) continue; const [x, y, z] = [a, b, c].sort((p, q) => p - q), k = x + ',' + y + ',' + z; if (visto.has(k)) continue; visto.add(k); ix.push(a, b, c); }
  const q = new THREE.BufferGeometry(); for (const [k, A] of Object.entries(g.attributes)) { const t = A.itemSize, v = new A.array.constructor(l.length * t); l.forEach((i, j) => { for (let e = 0; e < t; e++) v[j * t + e] = A.array[i * t + e]; }); q.setAttribute(k, new THREE.BufferAttribute(v, t, A.normalized)); } q.setIndex(ix); g.dispose(); return q;
}
/** La piel que va tapada sobra: al juntar vértices de tres en tres centímetros asomaría a manchas por la manga. Se quita la que tiene tela a menos de cuatro. */
const CARA = /^(body|eyes|eyebrows|eyelashes|teeth|tongue|hair|mechones|barba)/, PASO = .04, casa = (x, y, z) => (x + 2048) * 16777216 + (y + 2048) * 4096 + z + 2048;
function destapa(piel, ropa) {
  const hay = new Set(), q = v => Math.round(v / PASO); for (const g of ropa) { const P = g.attributes.position, I = g.index.array; /* las telas de caras grandes no tienen vértice cada cuatro centímetros: se siembran también sus lados y su centro */ for (let i = 0; i < I.length; i += 3) { const v = [0, 1, 2].map(k => [P.getX(I[i + k]), P.getY(I[i + k]), P.getZ(I[i + k])]), L = Math.max(...[0, 1, 2].map(k => Math.hypot(...v[k].map((x, e) => x - v[(k + 1) % 3][e])))), n = Math.min(12, Math.max(1, Math.ceil(L / PASO))); for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) { const c = n - a - b, p = [0, 1, 2].map(e => (v[0][e] * a + v[1][e] * b + v[2][e] * c) / n); hay.add(casa(...p.map(q))); } } }
  const P = piel.attributes.position, n = P.count, bajo = new Uint8Array(n); for (let i = 0; i < n; i++) { const x = q(P.getX(i)), y = q(P.getY(i)), z = q(P.getZ(i)); bus: for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) if (hay.has(casa(x + a, y + b, z + c))) { bajo[i] = 1; break bus; } }
  const I = piel.index.array, ix = []; for (let i = 0; i < I.length; i += 3) if (!(bajo[I[i]] && bajo[I[i + 1]] && bajo[I[i + 2]])) ix.push(I[i], I[i + 1], I[i + 2]); piel.setIndex(new THREE.BufferAttribute(Uint32Array.from(ix), 1));
}
const colgado = (o, raiz, l) => { for (; o && o !== raiz; o = o.parent) if (l.has(o)) return true; return false; }, seVe = (o, raiz) => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === raiz) return true; } return false; };
/** Los vecinos que salen de un mismo molde comparten también la versión de lejos: amasarla una vez por barba daba un tirón por vecino. */
const hechas = new Map();
function deja(f) { f.m.removeFromParent(); const x = hechas.get(f.clave); if (x) x.n--; if (hechas.size > 14) for (const [k, y] of hechas) if (!y.n) { y.g.dispose(); hechas.delete(k); if (hechas.size <= 14) break; } }
function hornea(raiz, armas) {
  raiz.updateWorldMatrix(true, true); const todas = []; raiz.traverse(o => { if (o.isMesh && !o.isInstancedMesh) todas.push(o); }); const E = todas.find(o => o.isSkinnedMesh)?.skeleton; if (!E) return null; const l = [], cara = [], suyas = [], ropa = [], usa = []; let piel = null;
  raiz.traverse(o => { if (!o.isMesh || colgado(o, raiz, armas) || !seVe(o, raiz)) return; if (o.isInstancedMesh) { suyas.push(o); return; } if (o.isSkinnedMesh && o.skeleton !== E && o.skeleton.bones[0] !== E.bones[0]) return; const mat = [].concat(o.material)[0]; if (mat.transparent && mat.opacity < .3) { suyas.push(o); return; } if (/^(teeth|tongue)/.test(o.name)) { suyas.push(o); return; } /* de lejos no se le ven los dientes */ usa.push(o); });
  const clave = usa.map(o => o.geometry.uuid + [].concat(o.material)[0].uuid).join(); let ya = hechas.get(clave); if (ya) suyas.push(...ya.van.map(i => usa[i])); else { const van = []; usa.forEach((o, i) => { const q = pieza(o, E); if (q) { (/^(eye|barba)/.test(o.name) ? cara : l).push(q); suyas.push(o); van.push(i); if (o.name === 'body') piel = q; else if (o.isSkinnedMesh && !CARA.test(o.name)) ropa.push(q); } }); if (piel && ropa.length) { destapa(piel, ropa); /* la piel, la última: en la casilla compartida manda el color de la tela o del pelo */ l.splice(l.indexOf(piel), 1); l.push(piel); } l.push(...cara);
  if (!l.length) return null; const g0 = mergeGeometries(l); l.forEach(q => q.dispose()); if (!g0) return null; hechas.set(clave, ya = { g: resume(g0), van, n: 0 }); }
  ya.n++; const m = new THREE.SkinnedMesh(ya.g, LEJANO), s = todas.find(o => o.isSkinnedMesh); m.name = 'de-lejos'; m.bind(E, new THREE.Matrix4()); m.boundingSphere = s.boundingSphere?.clone() ?? null; m.frustumCulled = !!m.boundingSphere; m.layers.mask = 0; s.parent.add(m); return { m, clave, suyas, masc: suyas.map(o => o.layers.mask), lejos: false };
}
const LEJANO = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, side: 2 });
/** Deja amasada de antemano la versión de lejos de alguien. */
export function amasa(k) { aligera(k.raiz); const f = hornea(k.raiz, new Set()); if (f) deja(f); }
/** Aligera los materiales: brillos de más y dibujos dobles que en unas gafas solo dan calor. */
export function aligera(esc) { esc.traverse(o => { for (const m of [].concat(o.material ?? [])) { if (m.userData.ligero) continue; m.userData.ligero = true; if (m.isMeshPhysicalMaterial) { m.sheen = 0; if (m.clearcoat && !/ojo|eye/i.test(o.name)) m.clearcoat = 0; m.needsUpdate = true; } if (m.transparent && m.side === 2) m.forceSinglePass = true; } }); }
export class Dieta {
  /** `corte`: a partir de cuántos metros vale la versión ligera. `sombra`: si esa versión también la echa. */
  constructor(corte = LEJOS, sombra = false, brillos = false) { this.brillos = brillos; /* deja los brillos del paño de cerca: un PC puede */ this.corte = corte; this.sombra = sombra; this.t = 0; this.l = new Map(); this.esc = null; this.ms = 0; }
  avanza(dt, esc, gente, ojo) {
    if (esc !== this.esc) { this.esc = esc; for (const f of this.l.values()) if (f) deja(f); this.l.clear(); }
    this.t -= dt; if (this.t < 0) { this.t = .35; for (const k of gente) if (this.falta(k) && k.raiz.getWorldPosition(V).distanceTo(ojo) > this.corte - 2) { this.pon(k); break; /* de uno en uno, que no dé tirones; y a quien está al lado no le hace falta todavía */ } }
    for (const [k, f] of this.l) { if (!k.raiz.parent) { if (f) deja(f); this.l.delete(k); continue; } if (!f) continue; const d = k.raiz.getWorldPosition(V).distanceTo(ojo), lejos = d > (f.lejos ? this.corte - 1 : this.corte); if (lejos === f.lejos) continue; f.lejos = lejos; f.m.layers.mask = lejos ? 1 : 0; f.suyas.forEach((o, i) => { o.layers.mask = lejos ? 0 : f.masc[i]; }); }
  }
  aligera(esc) { if (!this.brillos) aligera(esc); }
  falta(k) { return k?.raiz?.parent && k.h && !this.l.has(k); }
  pon(k) { const t0 = performance.now(); this.aligera(k.raiz); let f = null; try { f = hornea(k.raiz, new Set((k.taller?.manos ?? []).map(q => q.obj).filter(Boolean))); } catch (e) { console.warn('dieta', e); } if (f) f.m.castShadow = this.sombra; this.l.set(k, f); this.ms = performance.now() - t0; }
  /** Antes de abrir el telón: materiales ligeros para que se compilen ya así, y amasado quien vaya a verse de lejos. */
  dispon(esc, gente, ojo) { this.aligera(esc); if (esc !== this.esc) this.avanza(-1, esc, [], ojo); for (const k of gente) if (this.falta(k) && k.raiz.getWorldPosition(V).distanceTo(ojo) > this.corte - 2) this.pon(k); this.avanza(0, esc, [], ojo); }
  suelta() { for (const f of this.l.values()) if (f) { f.m.layers.mask = 0; f.suyas.forEach((o, i) => { o.layers.mask = f.masc[i]; }); f.lejos = false; } }
}
