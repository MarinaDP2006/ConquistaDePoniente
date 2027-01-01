// Dibuja con Babylon.js las escenas del juego. Las misiones, las físicas y el mundo siguen describiendo qué hay y dónde; aquí se decide cómo se ve.
import * as THREE from 'three';
import { Engine } from '@babylonjs/core/Engines/engine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import '@babylonjs/core/Meshes/thinInstanceMesh.js';
import { SubMesh } from '@babylonjs/core/Meshes/subMesh.js';
import { BoundingInfo } from '@babylonjs/core/Culling/boundingInfo.js';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js';
import { Geometry } from '@babylonjs/core/Meshes/geometry.js';
import { MultiMaterial } from '@babylonjs/core/Materials/multiMaterial.js';
import { Matrix, Vector3, Quaternion } from '@babylonjs/core/Maths/math.vector.js';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color.js';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js';
import { SpotLight } from '@babylonjs/core/Lights/spotLight.js';
import { PointLight } from '@babylonjs/core/Lights/pointLight.js';
import { CascadedShadowGenerator } from '@babylonjs/core/Lights/Shadows/cascadedShadowGenerator.js';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent.js';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline.js';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration.js';
import { Hueso } from './huesos.js';
import { Materias } from './materias.js';
import { Ambiente } from './cielos.js';
import { Acabado } from './acabado.js';
const PI = Math.PI, ATR = { position: VertexBuffer.PositionKind, normal: VertexBuffer.NormalKind, tangent: VertexBuffer.TangentKind, uv: VertexBuffer.UVKind, uv1: VertexBuffer.UV2Kind, uv2: VertexBuffer.UV2Kind, color: VertexBuffer.ColorKind, skinIndex: VertexBuffer.MatricesIndicesKind, skinWeight: VertexBuffer.MatricesWeightsKind };
const PLANO = new THREE.PlaneGeometry(1, 1), V3 = new THREE.Vector3(), QT = new THREE.Quaternion(), MT = new THREE.Matrix4();
/** Los números de un atributo, tal como los lee el sombreador. */
const llano = a => a.isInterleavedBufferAttribute ? Float32Array.from({ length: a.count * a.itemSize }, (_, i) => a.getComponent(i / a.itemSize | 0, i % a.itemSize)) : a.array;
export class Pintor {
  constructor(lienzo) {
    this.motor = new Engine(lienzo, false, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance', audioEngine: false, useHighPrecisionMatrix: true }, false); this.casas = new WeakMap(); this.formas = new WeakMap(); this.vez = 0; this.gusto = { bloom: false, samples: 1, final: null, sombra: 1024 }; this.almacen = new Scene(this.motor); /* las texturas y los lienzos son de todos los lugares: aquí se guardan */ this.almacen.autoClear = false; this.texturas = new Map();
  }
  /** Una escena de Babylon por cada escena del juego: pasar de la calle a una casa no rehace nada. */
  casa(esc) {
    let c = this.casas.get(esc); if (c) return c; const s = new Scene(this.motor, { useGeometryUniqueIdsMap: true, useMaterialMeshMap: true, useClonedMeshMap: true }); s.useRightHandedSystem = true; s.autoClear = true; s.skipPointerMovePicking = true; s.detachControl?.(); s.skipFrustumClipping = false; s.clearColor = new Color4(0, 0, 0, 1);
    const cam = new FreeCamera('ojo', Vector3.Zero(), s); cam.inputs.clear(); cam.minZ = .1; s.activeCamera = cam; c = { s, cam, l: new Map(), luces: new Map(), mat: new Materias(s, esc, this), amb: new Ambiente(s) };
    const im = s.imageProcessingConfiguration; im.toneMappingEnabled = true; im.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES; im.applyByPostProcess = true; /* los materiales dejan la luz entera; el tono se da al final, y solo en la pantalla */
    this.casas.set(esc, c); return c;
  }
  /** El acabado de la pantalla, con el gusto de ahora. Se rehace solo si cambia. */
  tubo(c) {
    const q = this.gusto, k = [q.bloom, q.samples].join(); if (c.tubo?.k === k) return c.tubo.p; c.tubo?.p.dispose(); c.final?.suelta(c.cam); const p = new DefaultRenderingPipeline('tubo' + ++this.nt, true, c.s, [c.cam]); p.samples = q.samples; p.fxaaEnabled = false; p.bloomEnabled = q.bloom; if (q.bloom) { p.bloomThreshold = 1; p.bloomWeight = .3; p.bloomKernel = 64; p.bloomScale = .5; } p.imageProcessingEnabled = true; c.tubo = { k, p }; c.final = new Acabado(this, c.cam); return p;
  }
  nt = 0;
  forma(g, s, grupo) {
    let m = this.formas.get(g); if (!m) this.formas.set(g, m = new Map()); let f = m.get(s); if (!f) { f = new Geometry('g' + g.id, s); f.v = {}; m.set(s, f); g.addEventListener('dispose', () => { m.delete(s); f.dispose(); }); }
    for (const [k, a] of Object.entries(g.attributes)) { if (a.isInstancedBufferAttribute) continue; const ver = (a.isInterleavedBufferAttribute ? a.data : a).version; if (f.v[k] === ver && f.q?.[k] === a) continue; const nombre = ATR[k] ?? k, d = llano(a), vivo = (a.usage ?? 0) === THREE.DynamicDrawUsage || f.v[k] !== undefined; (f.q ??= {})[k] = a; if (f.v[k] !== undefined && f.w?.[k] && f.n?.[k] === d.length) f.getVertexBuffer(nombre).update(d); else { f.setVerticesBuffer(new VertexBuffer(this.motor, d, nombre, { updatable: vivo, stride: a.itemSize, size: a.itemSize, type: VertexBuffer.GetDataType(d), normalized: a.normalized, useBytes: false }), a.count); (f.w ??= {})[k] = vivo; (f.n ??= {})[k] = d.length; } f.v[k] = ver; }
    const ix = g.index; if (ix ? f.vi !== ix.version || f.qi !== ix : f.vi === undefined) { const n = g.attributes.position.count; f.setIndices(ix ? ix.array : n < 65536 ? Uint16Array.from({ length: n }, (_, i) => i) : Uint32Array.from({ length: n }, (_, i) => i), n, true); f.vi = ix ? ix.version : 0; f.qi = ix; } return f;
  }
  /** Da de alta una malla del juego. */
  alta(c, o) {
    const g = o.geometry, f = this.forma(g, c.s), m = new Mesh(o.name || 'm' + o.id, c.s); m.metadata = o; f.applyToMesh(m); m.isPickable = false; m.doNotSyncBoundingInfo = true; m.useVertexColors = !!g.attributes.color; m.hasVertexAlpha = false; m.alwaysSelectAsActiveMesh = true; /* lo que se ve ya lo recorta el juego */ m.rotationQuaternion = Quaternion.Identity();
    const r = { m, o, f, mats: null, im: -1, ic: -1, dr: '' }; if (o.isSkinnedMesh) { m.skeleton = new Hueso(o, c.s); m.numBoneInfluencers = 4; m.computeBonesUsingShaders = true; } c.l.set(o, r); return r;
  }
  viste(c, r) {
    const o = r.o, M = o.material, l = Array.isArray(M) ? M : [M], clave = l.map(x => x.uuid).join(); if (r.clave !== clave) { r.clave = clave; r.mats = l; if (l.length > 1) { const mm = new MultiMaterial('mm', c.s); mm.subMaterials = l.map(x => c.mat.de(x, o)); r.m.material = mm; } else r.m.material = c.mat.de(l[0], o); }
    const g = o.geometry, n = (g.index ?? g.attributes.position).count, d0 = g.drawRange.start, dn = Math.min(n - d0, g.drawRange.count), dr = l.length > 1 && g.groups.length ? g.groups.map(x => [x.start, x.count, x.materialIndex]).join() : d0 + ',' + dn; if (r.dr !== dr) { r.dr = dr; r.m.releaseSubMeshes(); const nv = g.attributes.position.count; if (l.length > 1 && g.groups.length) for (const q of g.groups) new SubMesh(q.materialIndex ?? 0, 0, nv, q.start, Math.min(q.count, n - q.start), r.m, undefined, false); else new SubMesh(0, 0, nv, d0, dn, r.m, undefined, false); }
  }
  instancias(r) {
    const o = r.o, m = r.m, k = o.count; if (r.im !== o.instanceMatrix.version || r.ia !== o.instanceMatrix.array) { r.im = o.instanceMatrix.version; r.ia === o.instanceMatrix.array ? m.thinInstanceBufferUpdated('matrix') : m.thinInstanceSetBuffer('matrix', o.instanceMatrix.array, 16, false); r.ia = o.instanceMatrix.array; }
    const ic = o.instanceColor; if (ic && (r.ic !== ic.version || r.ica !== ic.array)) { const n = ic.count, s = ic.itemSize, d = r.icd?.length === n * 4 ? r.icd : new Float32Array(n * 4); for (let i = 0; i < n; i++) { d[i * 4] = ic.array[i * s]; d[i * 4 + 1] = ic.array[i * s + 1]; d[i * 4 + 2] = ic.array[i * s + 2]; d[i * 4 + 3] = 1; } r.icd === d ? m.thinInstanceBufferUpdated('color') : m.thinInstanceSetBuffer('color', d, 4, false); r.icd = d; r.ic = ic.version; r.ica = ic.array; }
    for (const [n, a] of Object.entries(o.geometry.attributes)) if (a.isInstancedBufferAttribute) { const q = (r.iv ??= {})[n]; if (q?.v !== a.version || q.a !== a.array) { q?.a === a.array ? m.thinInstanceBufferUpdated(n) : m.thinInstanceSetBuffer(n, a.array, a.itemSize, false); r.iv[n] = { v: a.version, a: a.array }; } } m.thinInstanceCount = k;
  }
  luz(c, o) {
    let L = c.luces.get(o); if (!L) { L = o.isDirectionalLight ? new DirectionalLight('sol', new Vector3(0, -1, 0), c.s) : o.isHemisphereLight ? new HemisphericLight('cielo', new Vector3(0, 1, 0), c.s) : o.isAmbientLight ? new HemisphericLight('aire', new Vector3(0, 1, 0), c.s) : o.isSpotLight ? new SpotLight('foco', Vector3.Zero(), new Vector3(0, -1, 0), 1, 1, c.s) : new PointLight('p', Vector3.Zero(), c.s); L.renderPriority = o.isPointLight || o.isSpotLight ? 0 : 10; c.luces.set(o, L); L.vez = 0; } L.vez = this.vez; const e = o.matrixWorld.elements; L.setEnabled(true); L.intensity = o.isHemisphereLight || o.isAmbientLight ? o.intensity / PI : o.intensity; L.diffuse.set(o.color.r, o.color.g, o.color.b); L.specular.copyFrom(L.diffuse);
    if (o.isDirectionalLight) { const t = o.target.matrixWorld.elements; L.direction.set(t[12] - e[12], t[13] - e[13], t[14] - e[14]).normalize(); { const i = o.intensity, D = L.direction; c.mat.sol = [o.color.r * i, o.color.g * i, o.color.b * i, -D.x, -D.y, -D.z]; } if (o.castShadow && !L.sombra) { const k = L.sombra = new CascadedShadowGenerator(c.fino = this.gusto.sombra || 1024, L, true); k.numCascades = 3; k.lambda = .8; k.shadowMaxZ = 160; k.stabilizeCascades = true; k.cascadeBlendPercentage = .08; k.filteringQuality = CascadedShadowGenerator.QUALITY_MEDIUM; k.usePercentageCloserFiltering = true; k.bias = .004; k.normalBias = .02; k.autoCalcDepthBounds = false; k.transparencyShadow = false; c.sombra = k; } }
    else if (o.isHemisphereLight) { L.groundColor.set(o.groundColor.r, o.groundColor.g, o.groundColor.b); L.specular.set(0, 0, 0); } else if (o.isAmbientLight) { L.groundColor.copyFrom(L.diffuse); L.specular.set(0, 0, 0); } else { L.position.set(e[12], e[13], e[14]); if (o.isSpotLight) { const t = o.target.matrixWorld.elements; L.direction.set(t[12] - e[12], t[13] - e[13], t[14] - e[14]).normalize(); L.angle = o.angle * 2; L.innerAngle = o.angle * 2 * (1 - o.penumbra); } L.range = o.distance || 1e4; }
  }
  /** La pareja de Babylon de un objeto, con su forma y su materia al día. */
  pareja(c, o) {
    const r = c.l.get(o) ?? this.alta(c, o); if (r.g !== o.geometry) { r.g = o.geometry; r.f = this.forma(o.geometry, c.s); r.f.applyToMesh(r.m); r.dr = ''; } else this.forma(o.geometry, c.s); this.viste(c, r); if (o.isInstancedMesh) this.instancias(r); r.m.receiveShadows = o.receiveShadow; if (o.castShadow !== r.cs) { r.cs = o.castShadow; c.pendiente = true; } return r;
  }
  /** Pone la escena de Babylon como está ahora la del juego. */
  copia(c, esc, cam) {
    const s = c.s, v = ++this.vez; if (esc.matrixWorldAutoUpdate) esc.updateMatrixWorld(); c.ult = { n: 0 };
    const baja = o => {
      if (!o.visible) return; if (o.isLOD && o.autoUpdate) o.update(cam);
      if (o.isLight) { if (o.color && !o.isLightProbe) this.luz(c, o); else c.mat.apunta('luz ' + o.type); }
      else if ((o.isMesh || o.isPoints || o.isLine) && o.layers.test(cam.layers) && o.geometry?.attributes.position) {
        o.onBeforeRender?.(this.dib, esc, cam, o.geometry, o.material, null); const r = this.pareja(c, o); r.vez = v;
        r.m.freezeWorldMatrix(Matrix.FromArrayToRef(o.matrixWorld.elements, 0, r.w ??= new Matrix()) ?? r.w); r.m.setEnabled(!o.isInstancedMesh || o.count > 0); r.m.skeleton?.sigue(v); r.m.alphaIndex = o.renderOrder * 1000; c.ult.n++;
      }
      else if (o.isSprite) { const p = o.userData.plano ??= Object.assign(new THREE.Mesh(PLANO, new THREE.MeshBasicMaterial({ transparent: true, fog: false })), { matrixAutoUpdate: false, matrixWorldAutoUpdate: false }), m = o.material, k = p.material, e = o.matrixWorld.elements; k.map = m.map; k.color = m.color; k.opacity = m.opacity; k.depthTest = m.depthTest; k.depthWrite = m.depthWrite; const d = m.sizeAttenuation ? 1 : V3.set(e[12], e[13], e[14]).applyMatrix4(cam.matrixWorldInverse).z * -1; p.renderOrder = o.renderOrder; p.layers.mask = o.layers.mask; p.matrixWorld.copy(cam.matrixWorld).scale(V3.set(o.scale.x * d, o.scale.y * d, 1)).setPosition(e[12], e[13], e[14]); baja(p); }
      for (const h of o.children) baja(h);
    };
    baja(esc); for (const [o, r] of c.l) if (r.vez !== v) { if (r.m.isEnabled(false)) r.m.setEnabled(false); if (v - r.vez > 900 && !this.cuelga(o, esc)) { r.m.skeleton?.dispose(); r.m.geometry?.releaseForMesh(r.m, false); r.m.dispose(true, false); c.l.delete(o); c.pendiente = true; } }
    for (const [o, L] of c.luces) if (L.vez !== v) { if (this.cuelga(o, esc)) L.setEnabled(false); else { L.dispose(); c.luces.delete(o); if (L.sombra === c.sombra) c.sombra = null; } }
    if (c.sombra && c.pendiente) { c.pendiente = false; c.sombra.getShadowMap().renderList = [...c.l.values()].filter(r => r.cs).map(r => r.m); } c.mat.sigue(cam); if (v % 60 === 1 || !c.amb.q) c.amb.sigue(esc); return c;
  }
  /** Lo escondido vuelve; lo que ya no cuelga de la escena se suelta. */
  cuelga(o, esc) { for (let p = o; p; p = p.parent) if (p === esc) return true; return false; }
  ojo(k, cam) {
    const e = cam.matrixWorld.elements; k.position.set(e[12], e[13], e[14]); k.rotationQuaternion ??= new Quaternion(); QT.setFromRotationMatrix(MT.extractRotation(cam.matrixWorld)); k.rotationQuaternion.set(QT.x, QT.y, QT.z, QT.w); k.minZ = cam.near ?? .1; k.maxZ = cam.far ?? 1e4; k.freezeProjectionMatrix(Matrix.FromArrayToRef(cam.projectionMatrix.elements, 0, k.P ??= new Matrix()) ?? k.P);
  }
  /** Un fotograma. Sin `lienzo` va a la pantalla, con su acabado; con él, a ese lienzo y con la luz tal cual. */
  pinta(esc, cam, exposicion, lienzo = null, { limpia = true, sombra = true } = {}) {
    if (cam.matrixWorldAutoUpdate) cam.updateMatrixWorld(); const c = this.casa(esc), s = c.s; this.copia(c, esc, cam); const k = lienzo ? c.otro ??= Object.assign(new FreeCamera('otro', Vector3.Zero(), s), { minZ: .1 }) : c.cam; if (lienzo) { c.cam.onDisposeObservable; k.outputRenderTarget = lienzo; lienzo.skipInitialClear = !limpia; } else this.tubo(c); this.ojo(k, cam); s.activeCamera = k; s.cameraToUseForPointers = null;
    const f = esc.fog; if (f) { s.fogMode = f.isFogExp2 ? Scene.FOGMODE_EXP2 : Scene.FOGMODE_LINEAR; s.fogDensity = f.density ?? 0; s.fogStart = f.near ?? 0; s.fogEnd = f.far ?? 1e4; s.fogColor.set(f.color.r, f.color.g, f.color.b); } else s.fogMode = Scene.FOGMODE_NONE; if (esc.background?.isColor) s.clearColor.set(esc.background.r, esc.background.g, esc.background.b, 1);
    s.autoClear = !lienzo || limpia; if (c.sombra) { const m = c.sombra.getShadowMap(); m.refreshRate = sombra ? 1 : 0; if (m.renderTargetOptions && c.fino !== this.gusto.sombra) { c.fino = this.gusto.sombra; c.sombra.mapSize = c.fino; } } s.shadowsEnabled = this.gusto.sombra > 0;
    s.imageProcessingConfiguration.exposure = exposicion / .6; s.environmentIntensity = esc.environmentIntensity ?? 1; s.render(false); return c;
  }
  mide(w, h) { this.motor.setSize(w, h); }
}
