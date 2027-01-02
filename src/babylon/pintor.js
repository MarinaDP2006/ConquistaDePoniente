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
import { Hueso } from './huesos.js';
import { Materias } from './materias.js';
import { Ambiente } from './cielos.js';
import { Acabado } from './acabado.js';
Scene.prototype.attachControl = () => {}; /* el ratón, las teclas y el mando los lleva el juego: Babylon se los quedaba, y con algunos mandos reventaba al entrar */
const PI = Math.PI, ATR = { position: VertexBuffer.PositionKind, normal: VertexBuffer.NormalKind, tangent: VertexBuffer.TangentKind, uv: VertexBuffer.UVKind, uv1: VertexBuffer.UV2Kind, uv2: VertexBuffer.UV2Kind, color: VertexBuffer.ColorKind, skinIndex: VertexBuffer.MatricesIndicesKind, skinWeight: VertexBuffer.MatricesWeightsKind };
const PLANO = new THREE.PlaneGeometry(1, 1), V3 = new THREE.Vector3(), F = new THREE.Frustum(), QT = new THREE.Quaternion(), MT = new THREE.Matrix4();
/** Los números de un atributo, tal como los lee el sombreador. */
const llano = a => a.isInterleavedBufferAttribute ? Float32Array.from({ length: a.count * a.itemSize }, (_, i) => a.getComponent(i / a.itemSize | 0, i % a.itemSize)) : a.array;
export class Pintor {
  constructor(lienzo) {
    this.motor = new Engine(lienzo, false, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance', audioEngine: false, useHighPrecisionMatrix: true, doNotHandleContextLost: true /* si la gráfica se pierde, el juego avisa y vuelve a empezar: no hace falta copia de todo */ }, false); this.casas = new WeakMap(); this.formas = new WeakMap(); this.vez = 0; this.gusto = { bloom: false, samples: 1, final: null, sombra: 1024 }; this.almacen = new Scene(this.motor); /* las texturas y los lienzos son de todos los lugares: aquí se guardan */ this.almacen.autoClear = false; this.texturas = new Map(); this.acabado = new Acabado(this);
  }
  /** Una escena de Babylon por cada escena del juego: pasar de la calle a una casa no rehace nada. */
  casa(esc) {
    let c = this.casas.get(esc); if (c) return c; const s = new Scene(this.motor, { useGeometryUniqueIdsMap: true, useMaterialMeshMap: true, useClonedMeshMap: true }); s.useRightHandedSystem = true; s.autoClear = true; s.skipPointerMovePicking = true; s.detachControl?.(); s.skipFrustumClipping = false; s.clearColor = new Color4(0, 0, 0, 1);
    const cam = new FreeCamera('ojo', Vector3.Zero(), s); cam.inputs.clear(); cam.minZ = .1; s.activeCamera = cam; c = { s, cam, l: new Map(), luces: new Map(), mat: new Materias(s, esc, this), amb: new Ambiente(s), activas: { data: [], length: 0 }, cast: [], tramos: [] }; s.getActiveMeshCandidates = () => c.activas; s.getActiveSubMeshCandidates = m => ({ data: m.subMeshes, length: m.subMeshes.length }); s.getIntersectingSubMeshCandidates = s.getCollidingSubMeshCandidates = s.getActiveSubMeshCandidates;
    const im = s.imageProcessingConfiguration; im.applyByPostProcess = true; /* los materiales dejan la luz entera; el tono se da al final, y solo en la pantalla */
    const f = () => { esc.removeEventListener('dispose', f); this.olvida(esc, c); }; esc.addEventListener('dispose', f); this.casas.set(esc, c); return c;
  }
  formasDe(s) { return s.formas ??= new Set(); }
  /** El texto de un programa ya hecho no sirve para nada, y entre todos pesaban setenta megas. */
  aligera() { for (const e of Object.values(this.motor._compiledEffects)) if (e._fragmentSourceCodeBeforeMigration && !e.conSombra && e.isReady()) { e.onCompiled = e.onError = e._fallbacks = e._processFinalCode = null; e._processCodeAfterIncludes = undefined; /* de ahí colgaba entero el lugar que lo pidió */ e._vertexSourceCodeBeforeMigration = e._fragmentSourceCodeBeforeMigration = e._rawVertexSourceCode = e._rawFragmentSourceCode = ''; } }
  /** Al irse de un lugar se libera entero: mallas, huesos, luces, sombras y materiales. */
  olvida(esc, c) { this.casas.delete(esc); c.muerta = true; for (const r of c.l.values()) r.m.skeleton?.dispose(); c.mat.suelta(); for (const f of [...this.formasDe(c.s)]) f(); c.s.dispose(); /* Babylon aún guarda la última escena en algún cajón: que dentro no quede nada */ for (const r of c.l.values()) r.m.metadata = r.o = r.f = null; for (const k of ['rootNodes', 'meshes', 'geometries', 'materials', 'skeletons', 'lights']) c.s[k].length = 0; c.mat.sondas = null; c.l.clear(); c.luces.clear(); c.activas.data = []; c.cast = []; c.sombra = null; this.aligera(); }
  forma(g, s, grupo) {
    let m = this.formas.get(g); if (!m) this.formas.set(g, m = new Map()); let f = m.get(s); if (!f) { f = new Geometry('g' + g.id, s); f.v = {}; m.set(s, f); const fuera = () => { g.removeEventListener('dispose', fuera); this.formasDe(s)?.delete(fuera); m.delete(s); f.dispose(); }; g.addEventListener('dispose', fuera); this.formasDe(s)?.add(fuera); }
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
    const o = r.o, m = r.m, k = o.count; if (r.ia && m.thinInstanceCount !== k) m.thinInstanceCount = k; /* antes de subir nada: Babylon solo manda a la tarjeta las copias que cree que hay, y si crecían faltaban las nuevas */ const crece = k > (r.subidas ?? 0) /* copias que en la última subida no iban */; let sube = crece; if (crece || r.im !== o.instanceMatrix.version || r.ia !== o.instanceMatrix.array) { sube = true; r.im = o.instanceMatrix.version; r.ia === o.instanceMatrix.array ? m.thinInstanceBufferUpdated('matrix') : m.thinInstanceSetBuffer('matrix', o.instanceMatrix.array, 16, false); r.ia = o.instanceMatrix.array; }
    const ic = o.instanceColor; if (ic && (crece || r.ic !== ic.version || r.ica !== ic.array)) { const n = ic.count, s = ic.itemSize, d = r.icd?.length === n * 4 ? r.icd : new Float32Array(n * 4); for (let i = 0; i < n; i++) { d[i * 4] = ic.array[i * s]; d[i * 4 + 1] = ic.array[i * s + 1]; d[i * 4 + 2] = ic.array[i * s + 2]; d[i * 4 + 3] = 1; } r.icd === d ? m.thinInstanceBufferUpdated('color') : m.thinInstanceSetBuffer('color', d, 4, false); r.icd = d; r.ic = ic.version; r.ica = ic.array; }
    for (const [n, a] of Object.entries(o.geometry.attributes)) if (a.isInstancedBufferAttribute) { const q = (r.iv ??= {})[n]; if (crece || q?.v !== a.version || q.a !== a.array) { q?.a === a.array ? m.thinInstanceBufferUpdated(n) : m.thinInstanceSetBuffer(n, a.array, a.itemSize, false); r.iv[n] = { v: a.version, a: a.array }; } } if (sube) r.subidas = k; m.thinInstanceCount = k;
  }
  luz(c, o) {
    let L = c.luces.get(o); if (!L) { L = o.isDirectionalLight ? new DirectionalLight('sol', new Vector3(0, -1, 0), c.s) : o.isHemisphereLight ? new HemisphericLight('cielo', new Vector3(0, 1, 0), c.s) : o.isAmbientLight ? new HemisphericLight('aire', new Vector3(0, 1, 0), c.s) : o.isSpotLight ? new SpotLight('foco', Vector3.Zero(), new Vector3(0, -1, 0), 1, 1, c.s) : new PointLight('p', Vector3.Zero(), c.s); L.renderPriority = o.isPointLight || o.isSpotLight ? 0 : 10; c.luces.set(o, L); L.vez = 0; } L.vez = this.vez; const e = o.matrixWorld.elements; if (!L.isEnabled()) L.setEnabled(true); L.intensity = o.isHemisphereLight || o.isAmbientLight ? o.intensity / PI : o.intensity; L.diffuse.set(o.color.r, o.color.g, o.color.b); L.specular.copyFrom(L.diffuse);
    if (o.isDirectionalLight) { const t = o.target.matrixWorld.elements; L.direction.set(t[12] - e[12], t[13] - e[13], t[14] - e[14]).normalize(); { const i = o.intensity, D = L.direction; c.mat.sol = [o.color.r * i, o.color.g * i, o.color.b * i, -D.x, -D.y, -D.z]; } if (o.castShadow && !L.sombra) { const k = L.sombra = new CascadedShadowGenerator(c.fino = this.gusto.sombra || 1024, L, true); const n = this.gusto.cascadas ?? 2; k.numCascades = n; k.lambda = .8; k.shadowMaxZ = [0, 0, 90, 150, 220][n]; const nadie = new Mesh('nadie', c.s); nadie.setEnabled(false); k.alRehacer = () => { const mapa = k.getShadowMap(); mapa.refreshRate = 0; /* cuándo se repinta lo dice el juego */ mapa.renderList = [nadie]; /* quién proyecta lo dice la línea de abajo, pero con la lista vacía Babylon no da sombra a nadie */ mapa.getCustomRenderList = i => this.proyectan(c, k, i); }; k.alRehacer(); k.stabilizeCascades = true; k.cascadeBlendPercentage = .08; k.filteringQuality = CascadedShadowGenerator.QUALITY_MEDIUM; k.usePercentageCloserFiltering = true; k.bias = .004; k.normalBias = .02; k.autoCalcDepthBounds = false; k.transparencyShadow = false; c.sombra = k; } }
    else if (o.isHemisphereLight) { const i = o.intensity / PI, a = o.color, b = o.groundColor; c.mat.hemi = [a.r * i, a.g * i, a.b * i, b.r * i, b.g * i, b.b * i]; L.groundColor.set(o.groundColor.r, o.groundColor.g, o.groundColor.b); L.specular.set(0, 0, 0); } else if (o.isAmbientLight) { L.groundColor.copyFrom(L.diffuse); L.specular.set(0, 0, 0); } else { L.position.set(e[12], e[13], e[14]); if (o.isSpotLight) { const t = o.target.matrixWorld.elements; L.direction.set(t[12] - e[12], t[13] - e[13], t[14] - e[14]).normalize(); L.angle = o.angle * 2; L.innerAngle = o.angle * 2 * (1 - o.penumbra); } L.range = o.distance || 1e4; }
  }
  /** La pareja de Babylon de un objeto, con su forma y su materia al día. */
  pareja(c, o) {
    const r = c.l.get(o) ?? this.alta(c, o); if (r.g !== o.geometry) { r.g = o.geometry; r.f = this.forma(o.geometry, c.s); r.f.applyToMesh(r.m); r.dr = ''; } else this.forma(o.geometry, c.s); this.viste(c, r); if (o.isInstancedMesh) this.instancias(r); r.m.receiveShadows = o.receiveShadow; r.cs = o.castShadow; return r;
  }
  /** Pone la escena de Babylon como está ahora la del juego. */
  copia(c, esc, cam, sombra = true) {
    const s = c.s, v = ++this.vez; if (esc.matrixWorldAutoUpdate) esc.updateMatrixWorld(); c.mat.sondas = null; const l = c.activas; l.length = 0; c.cast.length = 0; c.ult = { n: 0 }; F.setFromProjectionMatrix(MT.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const baja = o => {
      if (!o.visible) return; if (o.isLOD && o.autoUpdate) o.update(cam);
      if (o.isLight) { if (o.isLightProbeGrid) c.mat.sondas = o; else if (o.color && !o.isLightProbe) this.luz(c, o); else c.mat.apunta('luz ' + o.type); }
      else if ((o.isMesh || o.isPoints || o.isLine) && o.layers.test(cam.layers) && o.geometry?.attributes.position) {
        const cuadro = !o.frustumCulled || F.intersectsObject(o), cae = o.castShadow && c.sombra && sombra; let r = c.l.get(o); if (!cuadro && !cae) { if (r) r.vez = v; } else { o.onBeforeRender?.(this.dib, esc, cam, o.geometry, o.material, null); r = this.pareja(c, o); r.vez = v;
        if (!o.isInstancedMesh || o.count > 0) { if (cuadro) { l.data[l.length++] = r.m; c.ult.n++; } if (cae) { this.bola(o, r); c.cast.push(r); } } this.sitio(r, o.matrixWorld.elements); r.m.skeleton?.sigue(v); r.m.alphaIndex = o.renderOrder * 1000; }
      }
      else if (o.isSprite) { const p = o.userData.plano ??= Object.assign(new THREE.Mesh(PLANO, new THREE.MeshBasicMaterial({ transparent: true, fog: false })), { matrixAutoUpdate: false, matrixWorldAutoUpdate: false }), m = o.material, k = p.material, e = o.matrixWorld.elements; k.map = m.map; k.color = m.color; k.opacity = m.opacity; k.depthTest = m.depthTest; k.depthWrite = m.depthWrite; const d = m.sizeAttenuation ? 1 : V3.set(e[12], e[13], e[14]).applyMatrix4(cam.matrixWorldInverse).z * -1; p.renderOrder = o.renderOrder; p.layers.mask = o.layers.mask; p.matrixWorld.copy(cam.matrixWorld).scale(V3.set(o.scale.x * d, o.scale.y * d, 1)).setPosition(e[12], e[13], e[14]); baja(p); }
      for (const h of o.children) baja(h);
    };
    baja(esc); for (const [o, r] of c.l) if (r.vez !== v) { if (v - r.vez > 900 && !this.cuelga(o, esc)) { r.m.skeleton?.dispose(); r.m.geometry?.releaseForMesh(r.m, false); r.m.dispose(true, false); c.l.delete(o); } }
    for (const [o, L] of c.luces) if (L.vez !== v) { if (this.cuelga(o, esc)) L.setEnabled(false); else { L.dispose(); c.luces.delete(o); if (L.sombra === c.sombra) c.sombra = null; } }
    c.mat.sigue(cam); if (v % 60 === 1 || !c.amb.q) c.amb.sigue(esc); return c;
  }
  /** La matriz del juego, tal cual; si no se ha movido, no se toca nada. */
  sitio(r, e) {
    const w = r.w ??= new Matrix(), m = w.m; let i = 0; if (r.pu) while (i < 16 && m[i] === Math.fround(e[i])) i++; if (i === 16) return; r.pu = true; Matrix.FromArrayToRef(e, 0, w); r.m.freezeWorldMatrix(w); const d = w.determinant(); r.m._worldMatrixDeterminant = d; r.m._worldMatrixDeterminantIsDirty = false;
  }
  /** Lo que ocupa en el mundo, para saber en qué tramo de sombra entra. */
  bola(o, r) { const b = r.b ??= new THREE.Sphere(); if (!o.frustumCulled) { b.radius = 1e6; return; } if (o.boundingSphere !== undefined) { if (!o.boundingSphere) o.computeBoundingSphere(); b.copy(o.boundingSphere); } else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); b.copy(o.geometry.boundingSphere); } b.applyMatrix4(o.matrixWorld); }
  /** Las mallas que hacen sombra en un tramo. Lo que en él no llegaría a dos puntos del mapa, se deja. */
  proyectan(c, k, i) {
    const t = k.getCascadeTransformMatrix(i).m, sx = Math.hypot(t[0], t[4], t[8]), sy = Math.hypot(t[1], t[5], t[9]), l = c.tramos[i] ??= [], pelo = 2 / c.fino; let n = 0;
    for (const r of c.cast) { const b = r.b, p = b.center, q = b.radius; if (q * sx < pelo || Math.abs(p.x * t[0] + p.y * t[4] + p.z * t[8] + t[12]) > 1 + q * sx || Math.abs(p.x * t[1] + p.y * t[5] + p.z * t[9] + t[13]) > 1 + q * sy) continue; l[n++] = r.m; } l.length = n; return l;
  }
  /** Lo escondido vuelve; lo que ya no cuelga de la escena se suelta. */
  cuelga(o, esc) { for (let p = o; p; p = p.parent) if (p === esc) return true; return false; }
  ojo(k, cam) {
    const e = cam.matrixWorld.elements; k.position.set(e[12], e[13], e[14]); k.rotationQuaternion ??= new Quaternion(); QT.setFromRotationMatrix(MT.extractRotation(cam.matrixWorld)); k.rotationQuaternion.set(QT.x, QT.y, QT.z, QT.w); k.minZ = cam.near ?? .1; k.maxZ = cam.far ?? 1e4; k.freezeProjectionMatrix(Matrix.FromArrayToRef(cam.projectionMatrix.elements, 0, k.P ??= new Matrix()) ?? k.P);
  }
  bruma(s, esc) {
    const f = esc.fog; if (f) { s.fogMode = f.isFogExp2 ? Scene.FOGMODE_EXP2 : Scene.FOGMODE_LINEAR; s.fogDensity = f.density ?? 0; s.fogStart = f.near ?? 0; s.fogEnd = f.far ?? 1e4; s.fogColor.set(f.color.r, f.color.g, f.color.b); } else s.fogMode = Scene.FOGMODE_NONE;
  }
  /** Un fotograma. Sin `lienzo` va a la pantalla, con su acabado; con él, a ese lienzo y con la luz tal cual. */
  pinta(esc, cam, exposicion, lienzo = null, { limpia = true, sombra = true } = {}) {
    if (cam.matrixWorldAutoUpdate) cam.updateMatrixWorld(); const c = this.casa(esc), s = c.s; this.copia(c, esc, cam, sombra); const k = c.cam, pantalla = !lienzo, A = this.acabado; if (pantalla) lienzo = A.lienzo(this.motor.getRenderWidth(true), this.motor.getRenderHeight(true)); k.outputRenderTarget = lienzo; lienzo.skipInitialClear = !limpia; this.ojo(k, cam); s.activeCamera = k; s.cameraToUseForPointers = null;
    this.bruma(s, esc); if (esc.background?.isColor) s.clearColor.set(esc.background.r, esc.background.g, esc.background.b, 1);
    s.autoClear = limpia; if (c.sombra) { if (sombra) c.sombra.getShadowMap().resetRefreshCounter(); if (c.fino !== this.gusto.sombra) { c.fino = this.gusto.sombra; c.sombra.mapSize = c.fino; c.sombra.alRehacer(); /* al cambiar de tamaño el mapa es otro: sin esto se queda sin nadie que proyecte y desaparecen todas las sombras */ } } s.shadowsEnabled = this.gusto.sombra > 0;
    s.environmentIntensity = esc.environmentIntensity ?? 1; s.render(false); if (pantalla) A.pinta(cam, exposicion); return c;
  }
  mide(w, h) { this.motor.setSize(w, h); }
}
