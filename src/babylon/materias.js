// Las materias del juego (piedra, tela, piel, hierro) dichas en materiales físicos de Babylon.
import * as THREE from 'three';
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial.js';
import { Material } from '@babylonjs/core/Materials/material.js';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture.js';
import { RawTexture3D } from '@babylonjs/core/Materials/Textures/rawTexture3D.js';
import { Constants } from '@babylonjs/core/Engines/constants.js';
import { Matrix } from '@babylonjs/core/Maths/math.vector.js';
import { Color3 } from '@babylonjs/core/Maths/math.color.js';
import { ShadowDepthWrapper } from '@babylonjs/core/Materials/shadowDepthWrapper.js';
import { Retoque } from './traductor.js';
import { sombreador } from './sombreador.js';
const FOR = { [THREE.RGBAFormat]: Constants.TEXTUREFORMAT_RGBA, [THREE.RedFormat]: Constants.TEXTUREFORMAT_R, [THREE.RGFormat]: Constants.TEXTUREFORMAT_RG }, VUE = { [THREE.RepeatWrapping]: 1, [THREE.ClampToEdgeWrapping]: 0, [THREE.MirroredRepeatWrapping]: 2 };
/** Aparte, para que no sujete lo mismo que espera ver morir. */
const suelto = (T, id, b) => () => { if (T.get(id) === b) { T.delete(id); b.dispose(); } };
const SOBRAN = new FinalizationRegistry(f => f());
export class Materias {
  constructor(s, esc, P) { this.s = s; this.esc = esc; this.P = P; this.a = P.almacen; this.m = new Map(); this.t = P.texturas; this.falta = new Map(); this.blanca = P.blanca ??= RawTexture.CreateRGBATexture(new Uint8Array([255, 255, 255, 255]), 1, 1, P.almacen); }
  textura(t) {
    if (!t) return null; if (t.isRenderTargetTexture) return t.renderTarget ? this.P.lienzo(t.renderTarget) : null; let b = this.t.get(t.uuid); if (b) { if (b.ver !== t.version && t.image) { b.ver = t.version; this.sube(b, t); } return b; } const I = t.image; if (!I) { this.apunta('sin_imagen'); return null; } if (t.isData3DTexture) { b = new RawTexture3D(I.data, I.width, I.height, I.depth, FOR[t.format] ?? 5, this.a, false, false, t.magFilter === THREE.NearestFilter ? 1 : 2, t.type === THREE.HalfFloatType ? 2 : 0); b.de = I.data; b.ver = t.version; b.wrapU = VUE[t.wrapS]; b.wrapV = VUE[t.wrapT]; b.wrapR = VUE[t.wrapR]; b.gammaSpace = false; return this.guarda(t, b); }
    const w = I.width ?? I.videoWidth, h = I.height ?? I.videoHeight; if (I.data) b = new RawTexture(t.type === THREE.HalfFloatType || t.type === THREE.FloatType || I.data instanceof Uint8Array ? I.data : new Uint8Array(I.data.buffer), w, h, FOR[t.format] ?? Constants.TEXTUREFORMAT_RGBA, this.a, t.generateMipmaps, t.flipY, t.magFilter === THREE.NearestFilter ? 1 : 3, t.type === THREE.HalfFloatType ? 2 : t.type === THREE.FloatType ? 1 : 0, 0, t.colorSpace === THREE.SRGBColorSpace); else { b = new RawTexture(null, 1, 1, 5, this.a, false, false, t.magFilter === THREE.NearestFilter ? 1 : t.generateMipmaps ? 3 : 2); this.sube(b, t); }
    b.ver = t.version; b.gammaSpace = t.colorSpace === THREE.SRGBColorSpace; b.wrapU = VUE[t.wrapS]; b.wrapV = VUE[t.wrapT]; b.anisotropicFilteringLevel = Math.min(8, t.anisotropy); b.coordinatesIndex = t.channel ? 1 : 0; const M = b.M = new Matrix(); const flojo = new WeakRef(t); b.getTextureMatrix = () => { const t = flojo.deref(); if (!t) return M; if (t.matrixAutoUpdate) t.updateMatrix(); const e = t.matrix.elements; return Matrix.FromValuesToRef(e[0], e[1], 0, 0, e[3], e[4], 0, 0, e[6], e[7], 1, 0, 0, 0, 0, 1, M) ?? M; }; b.checkTransformsAreIdentical = () => false; return this.guarda(t, b);
  }
  hueca() { return this.P.hueca ??= new RawTexture3D(new Uint8Array(4), 1, 1, 1, 5, this.a, false, false, 1); }
  sube(b, t) {
    if (t.image.data) return b.update(t.image.data); /* en sRGB de verdad: la tarjeta la pasa a lineal al leerla, también en los retoques */ const e = this.s.getEngine(), gl = e._gl, q = b.getInternalTexture(), I = t.image, lin = t.colorSpace !== THREE.SRGBColorSpace; e._bindTextureDirectly(gl.TEXTURE_2D, q, true, true); e._unpackFlipY(t.flipY); gl.texImage2D(gl.TEXTURE_2D, 0, lin ? gl.RGBA8 : gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, I); if (t.generateMipmaps) { if (q.useMipMaps) gl.generateMipmap(gl.TEXTURE_2D); else { q.useMipMaps = q.generateMipMaps = true; e.updateTextureSamplingMode(q.samplingMode, q, true); } } e._bindTextureDirectly(gl.TEXTURE_2D, null); q.width = q.baseWidth = I.width; q.height = q.baseHeight = I.height; q._useSRGBBuffer = !lin; q.isReady = true;
  }
  apunta(k) { this.falta.set(k, (this.falta.get(k) ?? 0) + 1); }
  de(m, o) { let r = this.m.get(m.uuid); if (r) return r.b; const b = this.crea(m, o); const f = () => { m.removeEventListener('dispose', f); this.m.delete(m.uuid); b.shadowDepthWrapper?.dispose(); b.dispose(true, false); }; this.m.set(m.uuid, { b, m, f, ver: m.version }); m.addEventListener('dispose', f); return b; }
  /** Al irse de un lugar: nada compartido puede seguir sujetándolo. */
  suelta() { for (const r of [...this.m.values()]) r.f(); }
  /** Una textura vive lo que viva la del juego: si se tira, o si ya nadie la tiene, se borra de la tarjeta. */
  guarda(t, b) { const T = this.t, id = t.uuid; T.set(id, b); SOBRAN.register(t, suelto(T, id, b)); const f = () => { t.removeEventListener('dispose', f); if (T.get(id) === b) { T.delete(id); b.dispose(); } }; t.addEventListener('dispose', f); return b; }
  crea(m, o) {
    if (m.isShaderMaterial) return sombreador(m, o, this.s, this); const b = Object.assign(new PBRMaterial(m.name || m.type + m.id, this.s), { maxSimultaneousLights: 10 }); b.brdf.baseDiffuseModel = 2 /* Lambert, como estaba pintado el juego, y el más barato */; const q = new Retoque(b, m, this); if (q.mueve) { b.shadowDepthWrapper = new ShadowDepthWrapper(b, this.s); b.onEffectCreatedObservable.add(e => { e.effect.conSombra = true; }); /* de su código sale el de la sombra: no se tira */ } /* lo que se mueve en la tarjeta (copas al viento, la multitud) hace sombra donde está, no donde se modeló */ if (o.isLine) b.fillMode = o.isLineSegments ? 4 : 6;
    b.sideOrientation = Material.CounterClockWiseSideOrientation; this.ajusta(b, m); return b;
  }
  ajusta(b, m) {
    b.unlit = !!m.isMeshBasicMaterial; b.albedoColor = new Color3(m.color?.r ?? 1, m.color?.g ?? 1, m.color?.b ?? 1); b.albedoTexture = this.textura(m.map); b.bumpTexture = this.textura(m.normalMap); if (b.bumpTexture) b.bumpTexture.level = m.normalScale?.x ?? 1; b.roughness = m.roughness ?? 1; b.metallic = m.metalness ?? 0; b.invertNormalMapX = false; b.invertNormalMapY = false;
    const r = m.roughnessMap ?? m.metalnessMap ?? m.aoMap; b.metallicTexture = this.textura(r); b.useRoughnessFromMetallicTextureGreen = !!m.roughnessMap; b.useRoughnessFromMetallicTextureAlpha = false; b.useMetallnessFromMetallicTextureBlue = !!m.metalnessMap; if (m.aoMap) { b.ambientTexture = this.textura(m.aoMap); b.ambientTextureStrength = m.aoMapIntensity; }
    b.emissiveColor = m.emissive ? new Color3(m.emissive.r, m.emissive.g, m.emissive.b).scale(m.emissiveIntensity) : Color3.Black(); b.emissiveTexture = this.textura(m.emissiveMap); b.backFaceCulling = m.side !== THREE.DoubleSide; b.cullBackFaces = m.side !== THREE.BackSide; b.twoSidedLighting = m.side === THREE.DoubleSide; b.alpha = m.transparent ? m.opacity : 1; b.disableDepthWrite = !m.depthWrite; if (m.depthTest === false) b.depthFunction = Constants.ALWAYS; b.fogEnabled = false; /* el aire lo pone el retoque */
    b.transparencyMode = m.transparent ? 2 : m.alphaTest > 0 ? 1 : 0; b.alphaCutOff = m.alphaTest || .4; b.useAlphaFromAlbedoTexture = !!m.map && (m.transparent || m.alphaTest > 0); if (b.useAlphaFromAlbedoTexture && b.albedoTexture) b.albedoTexture.hasAlpha = true; /* si no se le dice, pinta el cuadro entero */ if (m.blending === THREE.AdditiveBlending) b.alphaMode = Constants.ALPHA_ADD;
    b.environmentIntensity = 1; b.maxSimultaneousLights = 10;
  }
  sigue(cam) { this.cam = cam; for (const r of this.m.values()) { if (r.b.nada) continue; const m = r.m, b = r.b; if (r.ver !== m.version) { r.ver = m.version; this.ajusta(b, m); continue; } if (m.color) b.albedoColor.set(m.color.r, m.color.g, m.color.b); if (m.emissive) { const k = m.emissiveIntensity; b.emissiveColor.set(m.emissive.r * k, m.emissive.g * k, m.emissive.b * k); } if (m.transparent) b.alpha = m.opacity; for (const t of [m.map, m.normalMap]) if (t) { const q = this.t.get(t.uuid); if (q && q.ver !== t.version) this.textura(t); } } }
}
