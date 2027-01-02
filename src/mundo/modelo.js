// Lee un modelo `.glb` con el cargador glTF de Babylon.js y lo deja listo para el juego: mallas con sus pesos, huesos, fotos y los grupos de animación.
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader.js';
import '@babylonjs/core/Animations/animatable.js';
import '@babylonjs/loaders/glTF/2.0/glTFLoader.js';
import * as THREE from 'three';
const ATR = [['position', 'position', 3], ['normal', 'normal', 3], ['uv', 'uv', 2], ['matricesIndices', 'skinIndex', 4], ['matricesWeights', 'skinWeight', 4]];
/** Los bytes de un archivo de `public`. Las pruebas que corren sin navegador lo leen del disco. */
async function lee(f) { if (!import.meta.env) return new Uint8Array(process.getBuiltinModule('node:fs').readFileSync(new URL(`../cliente/public/${f}`, import.meta.url))); const r = await fetch(import.meta.env.BASE_URL + f); if (!r.ok) throw new Error(`No se puede leer ${f} (${r.status})`); return new Uint8Array(await r.arrayBuffer()); }
/** Devuelve { mallas: { nombre: BufferGeometry }, huesos: [{ k, padre, p }], clips: { nombre: Clip }, foto(nombre, srgb) }. */
export async function traeModelo(f) {
  const datos = await lee(f);
  // un motor sin pantalla: aquí solo se lee; quien pinta es el mismo Babylon del resto del juego, con sus luces, su niebla y sus sombras
  const motor = new NullEngine({ renderWidth: 1, renderHeight: 1, textureSize: 1 }), esc = new Scene(motor); esc.useRightHandedSystem = true; let json, bin;
  const c = await LoadAssetContainerAsync(datos, esc, { pluginExtension: '.glb', pluginOptions: { gltf: { skipMaterials: true, animationStartMode: 0, onParsed: d => { json = d.json; bin = d.bin; } } } });
  const mallas = {}, sk = c.skeletons[0], nodos = sk ? sk.bones.map(b => b.getTransformNode()) : c.transformNodes.filter(n => n.name !== '__root__' && n.parent) /* un archivo solo de animaciones no trae piel: los huesos son los nodos */;
  for (const m of c.meshes) { const P = m.getVerticesData('position'); if (!P) continue; const g = mallas[m.name.replace(/^malla-/, '')] = new THREE.BufferGeometry(); for (const [de, a, n] of ATR) { const v = m.getVerticesData(de); if (v) g.setAttribute(a, new THREE.BufferAttribute(a === 'skinIndex' ? Uint16Array.from(v) : Float32Array.from(v), n)); } g.setIndex([...m.getIndices()]); }
  const huesos = nodos.map(n => ({ k: n.name, padre: nodos.includes(n.parent) ? n.parent.name : null, p: n.position.asArray() }));
  const clips = Object.fromEntries(c.animationGroups.map(g => [g.name, Object.assign(new Clip(g), { extra: json.animations.find(a => a.name === g.name)?.extras })]));
  const fotos = {}; for (const i of json.images ?? []) { const v = json.bufferViews[i.bufferView]; fotos[i.name] = new Blob([await bin.readAsync(v.byteOffset ?? 0, v.byteLength)], { type: i.mimeType }); }
  esc.dispose(); motor.dispose();
  return { mallas, huesos, clips, async foto(k, srgb = false) { const t = new THREE.Texture(typeof createImageBitmap === 'undefined' ? null : await createImageBitmap(fotos[k], { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (t.image) t.needsUpdate = true; return t; } };
}
/** Un grupo de animación de Babylon.js. Se le pregunta por un momento del ciclo y dice cómo está cada hueso: así todos los caballos comparten las mismas pistas y cada uno va a su paso. */
class Clip {
  constructor(g) { this.de = g.from; this.a = g.to; this.dura = (g.to - g.from) / g.targetedAnimations[0].animation.framePerSecond; this.giros = []; this.sitios = []; for (const { animation: n, target: t } of g.targetedAnimations) (n.targetProperty === 'position' ? this.sitios : this.giros).push([t.name, n]); }
  /** Suma a `M` (Mezcla) la postura en `f` (0..1) con peso `w`. */
  suma(M, f, w) { const q = this.de + (this.a - this.de) * f; for (const [k, n] of this.giros) M.gira(k, n.evaluate(q), w); for (const [k, n] of this.sitios) M.pone(k, n.evaluate(q), w); }
}
/** Varias animaciones a la vez, cada una con su peso: pasar de una a otra es mover los pesos, sin cortes. */
export class Mezcla {
  constructor(huesos) { this.h = huesos; this.q = {}; this.p = {}; for (const k in huesos) { this.q[k] = new THREE.Quaternion(0, 0, 0, 0); this.p[k] = new THREE.Vector4(); } }
  vacia() { for (const k in this.q) { this.q[k].set(0, 0, 0, 0); this.p[k].set(0, 0, 0, 0); } return this; }
  gira(k, v, w) { const q = this.q[k]; if (q.x * v.x + q.y * v.y + q.z * v.z + q.w * v.w < 0) w = -w; q.set(q.x + v.x * w, q.y + v.y * w, q.z + v.z * w, q.w + v.w * w); }
  pone(k, v, w) { const p = this.p[k]; p.x += v.x * w; p.y += v.y * w; p.z += v.z * w; p.w += w; }
  aplica() { for (const k in this.q) { const b = this.h[k], p = this.p[k]; b.quaternion.copy(this.q[k]).normalize(); if (p.w > 1e-4) b.position.set(p.x / p.w, p.y / p.w, p.z / p.w); } }
}
