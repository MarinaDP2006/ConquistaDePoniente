// El esqueleto lo mueve el juego (andar, pelear, el trapo de la capa); a Babylon le llega ya la postura, hueso a hueso.
import { Skeleton } from '@babylonjs/core/Bones/skeleton.js';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture.js';
import * as THREE from 'three';
const M = new THREE.Matrix4();
export class Hueso extends Skeleton {
  constructor(o, s) { super('h' + o.id, 'h' + o.id, s); this.o = o; const n = o.skeleton.bones.length; this.bones = { length: n }; this.m = new Float32Array(16 * (n + 1)); this.useTextureToStoreBoneMatrices = true; this._transformMatrices = this.m; this.tex = RawTexture.CreateRGBATexture(this.m, (n + 1) * 4, 1, s, false, false, 1, 1); this._transformMatrixTexture = this.tex; this._textureWidth = (n + 1) * 4; this._textureHeight = 1; }
  get isUsingTextureForMatrices() { return true; }
  prepare() {}
  getTransformMatrices() { return this.m; }
  getTransformMatrixTexture() { return this.tex; }
  sigue(v) { const o = this.o, k = o.skeleton, n = k.bones.length; if (k.vez !== v) { k.vez = v; k.update(); } for (let i = 0; i < n; i++) { M.fromArray(k.boneMatrices, i * 16).multiply(o.bindMatrix).premultiply(o.bindMatrixInverse); M.toArray(this.m, i * 16); } this.tex.update(this.m); }
  dispose() { this.tex.dispose(); const s = this.getScene(); s.removeSkeleton(this); }
}
