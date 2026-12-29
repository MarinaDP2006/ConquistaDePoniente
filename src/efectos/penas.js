// Geometría de roca hecha por código: peñas facetadas y farallones, con piedra de tres caras y mojadas al pie.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { materia } from '../cliente/nucleo/texturas.js';
import { segun } from './nivel.js';
const azar = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Una peña: esfera facetada, partida por planos y roída por ruido. `alta` la estira en farallón. */
export function pena(sem, detalle, alta) {
  let g = new THREE.IcosahedronGeometry(1, detalle); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); const p = g.attributes.position, v = new THREE.Vector3(), cortes = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(azar(sem, i) - .5, (azar(sem, i + 20) - .5) * (alta ? .5 : 1), azar(sem, i + 40) - .5).normalize());
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [j, c] of cortes.entries()) { const d = v.dot(c) - (.58 + azar(sem + j, 7) * .3); if (d > 0) v.addScaledVector(c, -d * .92); } const q = Math.sin(v.x * 7 + sem) * Math.sin(v.y * 9 + sem * 2) * Math.sin(v.z * 8 - sem); v.multiplyScalar(1 + q * .09); if (alta) { const h = (v.y + 1) / 2; v.x *= 1.15 - h * .55; v.z *= 1.15 - h * .5; v.y += Math.sin(h * 14 + sem) * .03; } p.setXYZ(i, v.x, v.y, v.z); }
  g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
/** `mar`: cota del agua; de ahí para abajo la piedra va mojada. */
export function matPena(mar = -4) { const R = materia('roca');
  const m = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { tR: { value: R.map }, nR: { value: R.normalMap } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPe,vNe;varying float vHu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nmat3 mi=mat3(instanceMatrix);vPe=mi*position;vNe=normalize(mi*(normal/vec3(dot(mi[0],mi[0]),dot(mi[1],mi[1]),dot(mi[2],mi[2]))));vHu=(instanceMatrix*vec4(position,1.)).y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPe,vNe;varying float vHu;uniform sampler2D tR,nR;vec3 tri(sampler2D t,vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}')
        .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 al=tri(tR,vPe*.16,vNe);float moja=1.-smoothstep(.8,4.6,vHu-(${mar.toFixed(1)})+al.g*1.5);diffuseColor.rgb*=al*1.75*mix(1.,.45,moja);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(1.05-al.g*.4,.6,1.),.28,moja);')
        .replace('#include <normal_fragment_maps>', 'vec3 dn=tri(nR,vPe*.16,vNe)*2.-1.;normal=normalize((viewMatrix*vec4(normalize(vNe+vec3(dn.x,0.,dn.y)*.7),0.)).xyz);'); };
  m.customProgramCacheKey = () => 'pena' + mar; return m;
}
/** Farallones en el mar de una zona, siempre más allá de lo que se anda (y de lo que navegan los barcos), para que la costa no acabe en una raya. */
export function farallones(alt, mar, color) {
  const s = [], paso = 34, tope = segun({ baja: 26, media: 60, alta: 90 }); for (let a = -24; a <= 24; a++) for (let b = -24; b <= 24; b++) { const x = (a + azar(a, b) * .8) * paso, z = (b + azar(b, a + 3) * .8) * paso, d = Math.hypot(x, z), f = azar(a + 9, b + 4); if (d < 285 || f > .3 || alt(x, z) > mar - 1.5 || ![[60, 0], [-60, 0], [0, 60], [0, -60]].some(([i, j]) => alt(x + i, z + j) > mar)) continue; s.push([x, z, d, f / .3]); }
  if (!s.length) return null; s.sort((a, b) => a[2] - b[2]).splice(tope); const m = new THREE.InstancedMesh(pena(5, segun({ baja: 1, media: 2, alta: 3 }), true), matPena(mar), s.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), C = new THREE.Color();
  s.forEach(([x, z, , f], i) => { const r = 5 + f * 9; M.compose(new THREE.Vector3(x, mar - 3, z), q.setFromEuler(e.set((f - .5) * .12, f * 61, .04)), new THREE.Vector3(r, 9 + azar(i, 3) * 20, r * .85)); m.setMatrixAt(i, M); m.setColorAt(i, C.set(color).multiplyScalar(.85 + f * .3)); }); m.castShadow = false; m.receiveShadow = true; m.name = 'farallones'; return m;
}
