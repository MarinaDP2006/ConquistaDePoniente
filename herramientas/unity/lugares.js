// Pasa un lugar entero a GLB: terreno con su color ya pintado, edificios, ventanas, estandartes y rocas. Los choques, las luces, los fuegos y los sitios de interés van en la ficha; el cielo, en una imagen.
// Todo en metros y con los ejes del juego web (Y arriba, mano derecha), que son los de glTF.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { Zona } from '../../src/mundo/zona.js';
import { levanta, posaderos } from '../../src/dragones/guarida.js';
import { DRAGONES } from '../../src/dragones/dragon.js';
import { materia } from '../../src/cliente/nucleo/texturas.js';
import { imagen, aPNG, base64, desgrana } from './comun.js';

export const IDS = ['rocadragon', 'invernalia', 'rocacasterly', 'bastion', 'altojardin', 'lanzadelsol', 'pyke', 'nido', 'aguasdulces'];
const PISTA = 16000; // triángulos a los que se queda cada estatua: en la web pasan de setenta mil

const jpg = t => { if (t) t.userData.mimeType = 'image/jpeg'; return t; };
/** Dibuja `mat` sobre un lienzo de w×h. `retoca` cambia el sombreado para que cada punto del lienzo sea el que toca. */
function pinta(r, objs, w, h) {
  const d = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.NoColorSpace }), e = new THREE.Scene(), tm = r.toneMapping, b = new Uint8Array(w * h * 4), c = document.createElement('canvas'); r.toneMapping = THREE.NoToneMapping; e.add(...objs); r.setRenderTarget(d); r.render(e, new THREE.Camera()); r.readRenderTargetPixels(d, 0, 0, w, h, b); r.setRenderTarget(null); r.toneMapping = tm; d.dispose();
  for (let i = 3; i < b.length; i += 4) b[i] = 255; c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b.buffer), w, h), 0, 0); return c;
}
/** El terreno mezcla hierba, roca, camino y arena en la tarjeta. Aquí se pinta esa mezcla, sin luces, sobre un cuadrado de `medio` metros a cada lado. */
function pintaTerreno(r, mat, losas, medio, lado, cx = 0, cz = 0) {
  const m = new THREE.MeshStandardMaterial({ map: mat.map, normalMap: mat.normalMap, side: THREE.DoubleSide }); m.customProgramCacheKey = () => ['pintado', medio, cx, cz].join();
  m.onBeforeCompile = s => { mat.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>\ngl_Position=vec4((vP.xz-vec2(${cx.toFixed(3)},${cz.toFixed(3)}))/${medio.toFixed(3)},0.,1.);`); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor=sRGBTransferOETF(vec4(clamp(diffuseColor.rgb,0.,1.),1.));'); };
  const t = new THREE.CanvasTexture(pinta(r, losas.map(o => { const q = new THREE.Mesh(o.geometry, m); q.frustumCulled = false; q.applyMatrix4(o.matrixWorld); return q; }), lado, lado)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; return jpg(t);
}
/** Cielo desplegado: el ancho da la vuelta entera y el centro mira hacia -Z. */
function pintaCielo(r, cielo, w, h) {
  const m = cielo.mat.clone(); m.side = THREE.DoubleSide; delete m.defines?.VOL; m.vertexShader = 'varying vec3 v;void main(){v=vec3(uv,0.);gl_Position=vec4(position.xy,0.,1.);}';
  m.fragmentShader = m.fragmentShader.replace('vec3 q=normalize(v);', 'float gi=(v.x-.5)*6.2831853,al=(.5-v.y)*3.14159265;vec3 q=vec3(sin(gi)*cos(al),sin(al),-cos(gi)*cos(al));').replace('gl_FragColor=vec4(c,1.);', 'gl_FragColor=sRGBTransferOETF(vec4(clamp(c,0.,1.),1.));').replace(/#include <(tonemapping|colorspace)_fragment>/g, '');
  if (!m.fragmentShader.includes('float gi=')) throw new Error('Ha cambiado el sombreado del cielo'); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; return pinta(r, [q], w, h);
}
/** Una losa trae los vértices de todo el terreno: se queda con los suyos. `cam` (cuánto hay de camino) va en el segundo juego de coordenadas. */
function losaSuelta(o, medio, quiere = () => true, cx = 0, cz = 0) {
  const g = o.geometry, T = g.index.array, caras = []; for (let i = 0; i < T.length; i += 3) if (quiere(g, T[i], T[i + 1], T[i + 2])) caras.push(T[i], T[i + 1], T[i + 2]); if (!caras.length) return null; const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.cam, mp = new Map(), P = [], N = [], U = [], C = [], ix = []; for (const i of caras) { let j = mp.get(i); if (j === undefined) { j = mp.size; mp.set(i, j); const x = p.getX(i), z = p.getZ(i); P.push(x, p.getY(i), z); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push((x - cx + medio) / medio / 2, (z - cz + medio) / medio / 2); C.push(c?.getX(i) ?? 0, 0); } ix.push(j); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setAttribute('uv1', new THREE.Float32BufferAttribute(C, 2)); q.setIndex(ix); return q;
}
const A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), C3 = new THREE.Vector3(), cara = (g, a, b, c) => { const p = g.attributes.position; A3.fromBufferAttribute(p, a); return B3.fromBufferAttribute(p, b).sub(A3).cross(C3.fromBufferAttribute(p, c).sub(A3)).normalize(); }, empinada = (g, a, b, c) => Math.abs(cara(g, a, b, c).y) < .42;
/** En una pared casi vertical el dibujo pintado desde arriba se estira: lleva la roca repetida, por la cara que mira más de frente. */
function pared(g0, b) {
  const g = g0.toNonIndexed(), p = g.attributes.position, u = g.attributes.uv, e = 1 / b.roca[2], R = materia(b.roca[0]); g.deleteAttribute('uv1'); for (let i = 0; i < p.count; i += 3) { const n = cara(g, i, i + 1, i + 2), x = Math.abs(n.x) > Math.abs(n.z); for (let k = i; k < i + 3; k++) u.setXY(k, (x ? p.getZ(k) : p.getX(k)) * e, p.getY(k) * e); }
  return new THREE.Mesh(mergeVertices(g, 1e-5), new THREE.MeshStandardMaterial({ map: jpg(imagen(R.map)), normalMap: imagen(R.normalMap), color: b.roca[1], roughness: .95 }));
}
/** Las ventanas recortan el arco y pintan los barrotes en la tarjeta: aquí el arco es malla y los barrotes, dibujo. */
function ventanas(o) {
  const f = new THREE.Shape(), N = 10; f.moveTo(-.5, -.5); f.lineTo(.5, -.5); for (let i = 0; i <= N; i++) { const a = i / N * Math.PI; f.lineTo(Math.cos(a) * .5, .2 + Math.sin(a) * .3); } const G = new THREE.ShapeGeometry(f), u = G.attributes.uv, p = G.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) + .5, p.getY(i) + .5);
  const c = document.createElement('canvas'), W = 64, H = 128, g = (c.width = W, c.height = H, c.getContext('2d')), I = g.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + .5) / W - .5, y = .5 - (j + .5) / H, v = y + .5, t = v * 3 % 1, k = (Math.abs(x) >= .06 && Math.abs(t - .5) * .33 >= .03 ? 1 : 0) * (.55 + .45 * (1 - Math.abs(y) * 2)); I.data.set([k * 255, k * 255, k * 255, 255], (j * W + i) * 4); } g.putImageData(I, 0, 0); const t = jpg(new THREE.CanvasTexture(c)); t.colorSpace = THREE.NoColorSpace; t.colorSpace = THREE.SRGBColorSpace;
  const M = new THREE.Matrix4(), luz = o.geometry.attributes.luz, por = new Map(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const k = luz.getX(i) > .5 ? 'encendidas' : 'apagadas'; if (!por.has(k)) por.set(k, { l: [], luz: 0 }); const q = por.get(k); q.l.push(G.clone().applyMatrix4(M)); q.luz += luz.getX(i); }
  return [...por].map(([k, q]) => { const m = new THREE.Mesh(mergeGeometries(q.l), new THREE.MeshStandardMaterial({ color: o.material.color, roughness: o.material.roughness, emissive: o.material.emissive.clone().multiplyScalar(q.luz / q.l.length), emissiveMap: t, emissiveIntensity: Math.min(1, o.material.emissiveIntensity) })); m.name = 'ventanas_' + k; return m; });
}
/** Los farallones proyectan la roca por tres caras: aquí cada triángulo se queda con la que mira más de frente. */
function rocas(o, mar) {
  const R = materia('roca'), M = new THREE.Matrix4(), m3 = new THREE.Matrix3(), a = new THREE.Vector3(), c = new THREE.Color(), l = []; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); o.getColorAt(i, c); m3.setFromMatrix4(M); const g = o.geometry.clone(), p0 = g.attributes.position.clone(); g.applyMatrix4(M); const p = g.attributes.position, uv = [], col = [];
    for (let k = 0; k < p.count; k += 3) { const v = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(p0, k + j).applyMatrix3(m3).multiplyScalar(.16)), n = v[1].clone().sub(v[0]).cross(a.copy(v[2]).sub(v[0])), e = Math.abs(n.x) > Math.abs(n.y) && Math.abs(n.x) > Math.abs(n.z) ? ['z', 'y'] : Math.abs(n.y) > Math.abs(n.z) ? ['x', 'z'] : ['x', 'y']; v.forEach((q, j) => { uv.push(q[e[0]], q[e[1]]); const w = 1.75 * (1 - .55 * (1 - THREE.MathUtils.smoothstep(p.getY(k + j) - mar + .6, .8, 4.6))); col.push(Math.min(1, c.r * w), Math.min(1, c.g * w), Math.min(1, c.b * w)); }); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); l.push(g); }
  const m = new THREE.Mesh(mergeGeometries(l), new THREE.MeshStandardMaterial({ map: R.map, normalMap: R.normalMap, roughness: .92, vertexColors: true })); m.name = 'farallones'; return m;
}
/** Menos triángulos con el mismo bulto. Devuelve también cuánto se aparta, en metros de la propia malla. */
function aligera(g, tope) {
  g = mergeVertices(g, 1e-4); if (g.index.count / 3 <= tope) return { g, e: 0 }; const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, A = new Float32Array(p.count * 5); for (let i = 0; i < p.count; i++) A.set([n.getX(i), n.getY(i), n.getZ(i), u.getX(i), u.getY(i)], i * 5);
  const [ix, e] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(g.index.array), new Float32Array(p.array), 3, A, 5, [.4, .4, .4, .3, .3], null, tope * 3, 1), q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(ix, 1)); return { g: mergeVertices(q.toNonIndexed(), 1e-6), e: e * MeshoptSimplifier.getScale(new Float32Array(p.array), 3) };
}
const xyz = v => [v.x, v.y, v.z].map(n => +n.toFixed(3)), red = n => +n.toFixed(4), hex = c => '#' + new THREE.Color(c).getHexString();

export async function exporta(id) {
  await MeshoptSimplifier.ready; const r = new THREE.WebGLRenderer(), z = new Zona(id); z.abre = (i, d, o) => { z.guaridas = (i === 'rocadragon' ? levanta : posaderos)(z, o, Object.keys(DRAGONES)); z.claros = z.guaridas.flatMap(g => [{ centro: [g.centro.x, g.centro.z, g.medidas.ancho * 1.4] }, { centro: [g.plataforma.p.x, g.plataforma.p.z, g.plataforma.r] }]); return []; };
  await z.carga(r, { calidad: 'baja', vegetacion: 'baja', sombras: 'baja' }); z.escena.updateMatrixWorld(true);
  const T = z.terr, o = z.obra, d = z.d, S = new THREE.Group(), fuera = [], lista = []; S.name = id; let quien = '', peorAligera = 0, enWeb = 0, trisWeb = 0;
  const pon = (m, de) => { if (de) { m.matrix.copy(de.matrixWorld); m.matrix.decompose(m.position, m.quaternion, m.scale); } const k = lista.filter(n => n === m.name).length; lista.push(m.name); if (k) m.name += '_' + k; m.material.name ||= m.name; S.add(m); return m; };
  // terreno
  const suelos = new Set(T.grupo.children), radio = q => { q.geometry.computeBoundingBox(); const b = q.geometry.boundingBox; return Math.max(Math.abs(b.min.x), Math.abs(b.max.x), Math.abs(b.min.z), Math.abs(b.max.z)); }; for (const [nombre, medio, lado] of [['terreno', T.medio, 4096], ['lejania', 1700, 2048]]) { const L = T.grupo.children.filter(q => { q.geometry.computeBoundingBox(); const a = q.geometry.attributes.position; return Math.abs(Math.abs(a.getX(0)) - medio) < 1; }); if (!L.length) throw new Error('No encuentro ' + nombre); const mat = new THREE.MeshStandardMaterial({ map: pintaTerreno(r, T.mat, L, medio, lado), roughness: .95 }); mat.name = nombre; for (const q of L) { const cerca = nombre === 'terreno', m = new THREE.Mesh(losaSuelta(q, medio, cerca ? (...a) => !empinada(...a) : undefined), mat); m.name = nombre; pon(m); const w = cerca && losaSuelta(q, medio, empinada); if (w) { const v = pared(w, T.b); v.name = 'terreno_pared'; pon(v); } } }
  // lo demás
  const todo = []; z.escena.traverse(q => { if (q.isMesh || q.isPoints || q.isLine) todo.push(q); });
  for (const q of todo) {
    enWeb++; if (q.isMesh) trisWeb += (q.geometry.index?.count ?? q.geometry.attributes.position.count) / 3 * (q.isInstancedMesh ? q.count : 1); if (suelos.has(q)) continue;
    if (q.material === T.mat) { // otra piel de tierra encima de la primera, como el techo de la cueva: se pinta aparte
      const c = new THREE.Box3().setFromObject(q, true), t = c.getSize(new THREE.Vector3()), k = c.getCenter(new THREE.Vector3()), medio = Math.max(t.x, t.z) / 2, g = q.geometry.clone().applyMatrix4(q.matrixWorld); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const m = new THREE.Mesh(losaSuelta({ geometry: g }, medio, undefined, k.x, k.z), new THREE.MeshStandardMaterial({ map: pintaTerreno(r, T.mat, [q], medio, 1024, k.x, k.z), roughness: .95, side: q.material.side })); m.name = 'tierra'; pon(m); continue;
    }
    if (q === z.mar) { const m = new THREE.Mesh(new THREE.PlaneGeometry(6800, 6800).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: d.colorAgua, roughness: .12 })); m.position.y = d.agua; m.name = 'mar'; pon(m); continue; }
    if (q === z.cielo.m || q.isPoints) { fuera.push(q.name || (q === z.part ? 'particulas' : q === z.cielo.m ? 'cielo' : 'fuego o humo')); continue; } if (q.isInstancedMesh && q.geometry.attributes.luz) { for (const m of ventanas(q)) pon(m, q); continue; } if (q.name === 'farallones') { pon(rocas(q, d.agua), q); continue; }
    if (!q.material.isMeshStandardMaterial || [].concat(q.material).length > 1) throw new Error(`Pieza que no sé pasar: ${q.name || q.type}`);
    let m = q.isInstancedMesh ? desgrana(q) : new THREE.Mesh(q.geometry, q.material); const tris = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3, eraEstatua = !q.name && !q.isInstancedMesh && tris > 3000; m.name = q.name || (q.isInstancedMesh ? 'marcos' : eraEstatua ? 'estatua' : q.material.alphaTest ? 'estandarte' : 'pieza');
    if (eraEstatua) { const { g, e } = aligera(m.geometry, tris > 30000 ? PISTA : 2500); const d = e * q.getWorldScale(new THREE.Vector3()).x; if (d > peorAligera) { peorAligera = d; quien = `de ${tris | 0} a ${g.index.count / 3} triángulos, ${new THREE.Box3().setFromObject(q).getSize(new THREE.Vector3()).toArray().map(n => n.toFixed(0)).join('×')} m`; } m.geometry = g; } else m.geometry = mergeVertices(m.geometry, 1e-5); // sin esquinas repetidas
    const M = m.material = m.material.clone(); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (M[k]) M[k] = imagen(M[k]); if (M.map && !M.alphaTest && !M.transparent) jpg(M.map); m.name.startsWith('marcos') ? pon(m) : pon(m, q);
  }
  // una foto por material y no una por pieza: las que son iguales comparten
  const iguales = new Map(); S.traverse(q => { if (!q.isMesh) return; const m = q.material, k = [m.map?.uuid, m.normalMap?.uuid, m.roughnessMap?.uuid, m.color.getHex(), m.roughness, m.metalness, m.side, m.alphaTest, m.opacity, m.vertexColors, m.emissive.getHex(), m.emissiveIntensity].join(); iguales.has(k) ? q.material = iguales.get(k) : iguales.set(k, m); });
  S.updateMatrixWorld(true); const glb = await new GLTFExporter().parseAsync(S, { binary: true, onlyVisible: false, maxTextureSize: 4096 });
  // ficha
  const choques = o.col.map(c => ({ tipo: c.tipo, x: red(c.x), z: red(c.z), y0: red(c.y0), y1: red(c.y1), ...(c.rad ? { radio: red(c.rad) } : { medioX: red(c.hx), medioZ: red(c.hz), giro: red(Math.atan2(c.s, c.c)) }) })), C = z.cielo.c, tri = q => (q.geometry.index?.count ?? q.geometry.attributes.position.count) / 3, mallas = []; let vertices = 0, triangulos = 0; S.traverse(q => { if (q.isMesh) { mallas.push({ nombre: q.name, triangulos: tri(q) }); vertices += q.geometry.attributes.position.count; triangulos += tri(q); } });
  const ficha = {
    id, nombre: d.nombre, casa: d.casa ?? null, ejes: 'Y arriba, mano derecha, metros. Unity usa mano izquierda: al leer esta ficha hay que cambiar el signo del eje que cambie el importador.', terreno: { medio: T.medio, casilla: red(T.c) }, inicio: { p: xyz({ x: d.inicio[0], z: d.inicio[1], y: z.suelo(d.inicio[0], d.inicio[1], T.y(d.inicio[0], d.inicio[1])) }), giro: red(d.inicio[2]) }, gente: (d.gente ?? []).map(([x, k, ry]) => ({ p: xyz({ x, y: T.y(x, k), z: k }), giro: ry })),
    agua: d.agua ?? null, cielo: { imagen: `${id}_cielo.png`, centroMiraA: '-Z', sol: { hacia: xyz(z.cielo.dir), color: hex(C.sol), fuerza: C.luz }, ambiente: { arriba: '#' + z.cielo.hemi.color.getHexString(), abajo: '#' + z.cielo.hemi.groundColor.getHexString(), fuerza: red(z.cielo.hemi.intensity) }, luzDelCielo: red(z.escena.environment ? z.escena.environmentIntensity : 0), niebla: { color: hex(C.niebla), densidad: red(z.escena.fog.density) } }, particulas: d.particulas ?? null, ...(id === 'rocadragon' && { humo: [-60, 150, -330] }),
    fuegos: o.luces.map(l => ({ p: xyz(l), tam: l.s ?? 1, alumbra: !!l.luz })), miradas: z.miradas.map(m => ({ pieza: m.pieza, titulo: m.titulo, dice: m.dice, p: xyz(m.p), radio: m.r })), guaridas: z.guaridas.map(g => ({ dragon: g.dragon, cama: xyz(g.cama), rumbo: red(g.rumbo), repisa: { p: xyz(g.plataforma.p), radio: g.plataforma.r }, umbral: xyz(g.umbral), entrar: g.ruta.entrar.map(xyz), salir: g.ruta.salir.map(xyz), reposo: g.reposo.map(q => ({ p: xyz(q.p), rumbo: red(q.rumbo), dentro: q.dentro })) })), choques, sinPasar: [...new Set(fuera)], mallas, piezasEnLaWeb: enWeb, triangulosEnLaWeb: Math.round(trisWeb), vertices, triangulos, movimientos: []
  };
  const detalle = {}, B = T.b; for (const [k, m] of [['suelo', B.suelo], ['camino', B.camino], ['roca', B.roca]]) { const M = materia(m[0]); detalle[`detalle_${k}`] = aPNG(M.map); detalle[`detalle_${k}_normal`] = aPNG(M.normalMap); } ficha.terreno.detalle = Object.fromEntries([['suelo', B.suelo], ['camino', B.camino], ['roca', B.roca]].map(([k, m]) => [k, { color: `${id}_detalle_${k}.png`, normal: `${id}_detalle_${k}_normal.png`, metros: m[2] }]));
  const cielo = pintaCielo(r, z.cielo, 2048, 1024).toDataURL('image/png').split(',')[1], revisa = { ...await repasaLugar(glb, z, ficha, S), estatuas: +peorAligera.toFixed(3), dondeE: quien }; r.dispose(); return { glb: await base64(glb), ficha, texturas: { cielo, ...detalle }, revisa };
}
/** Vuelve a abrir el archivo: el suelo ha de estar a la altura del juego, cada pieza en su sitio y con los triángulos que tenía, y los choques de la ficha han de dejar pasar y sostener igual que los del juego. */
async function repasaLugar(glb, z, ficha, S) {
  const g = (await new GLTFLoader().parseAsync(glb.slice(0), '')).scene, r = { suelo: 0, dondeS: '', sitio: 0, dondeSi: '', choque: 0, dondeCh: '' }, rayo = new THREE.Raycaster(), suelos = [], abajo = new THREE.Vector3(0, -1, 0), p = new THREE.Vector3(); g.updateMatrixWorld(true); g.traverse(o => { if (o.isMesh && o.name.startsWith('terreno')) suelos.push(o); });
  let s = 7; const az = () => (s = s * 16807 % 2147483647) / 2147483647, T = z.terr; for (let i = 0; i < 120; i++) { const x = (az() - .5) * T.medio * 1.96, k = (az() - .5) * T.medio * 1.96, y = T.y(x, k); rayo.set(p.set(x, 900, k), abajo); const h = rayo.intersectObjects(suelos)[0]; const e = h ? Math.abs(h.point.y - y) : 99; if (e > r.suelo) { r.suelo = e; r.dondeS = `${x.toFixed(0)}, ${k.toFixed(0)}`; } }
  const nuevo = new Map(); g.traverse(o => { if (o.isMesh) nuevo.set(o.name, o); }); S.traverse(o => { if (!o.isMesh) return; const q = nuevo.get(o.name); if (!q) throw new Error('Falta ' + o.name); const n = m => m.geometry.index?.count ?? m.geometry.attributes.position.count; if (n(q) !== n(o)) throw new Error(`${o.name}: ${n(q) / 3} triángulos y eran ${n(o) / 3}`); const a = new THREE.Box3().setFromObject(o, true), b = new THREE.Box3().setFromObject(q, true), e = Math.max(a.min.distanceTo(b.min), a.max.distanceTo(b.max)); if (e > r.sitio) { r.sitio = e; r.dondeSi = o.name; } });
  const alto = (x, k, y) => { let h = T.y(x, k); for (const c of ficha.choques) { if (c.y1 > y + .62 || c.y1 <= h) continue; const a = x - c.x, b = k - c.z, co = Math.cos(c.giro ?? 0), si = Math.sin(c.giro ?? 0); if (c.radio ? Math.hypot(a, b) < c.radio : Math.abs(a * co - b * si) < c.medioX && Math.abs(a * si + b * co) < c.medioZ) h = c.y1; } return h; };
  let malas = 0; const N = 4000; for (let i = 0; i < N; i++) { const c = z.obra.col[Math.floor(az() * z.obra.col.length)], x = c.x + (az() - .5) * c.r * 2.4, k = c.z + (az() - .5) * c.r * 2.4, y = c.y1 + (az() - .4) * 2, e = Math.abs(alto(x, k, y) - z.suelo(x, k, y)); if (e > .02) { malas++; r.dondeCh = `${x.toFixed(1)}, ${k.toFixed(1)}`; } } r.choque = malas / N; for (const k of ['suelo', 'sitio', 'choque']) r[k] = +r[k].toFixed(4); return r;
}
