// Lo que el juego le pide a quien dibuja (pinta esta escena, en este lienzo, desde esta cámara), respondido con Babylon.js.
import * as THREE from 'three';
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture.js';
import { Pintor } from './pintor.js';
const pausa = ms => new Promise(r => setTimeout(r, ms));
export class Dibujante {
  constructor({ canvas }) {
    const P = this.P = new Pintor(canvas), m = P.motor; P.dib = this; this.domElement = canvas; this.autoClear = true; this.toneMapping = 0; this.toneMappingExposure = 1; this.shadowMap = { enabled: true, type: 0, autoUpdate: true, needsUpdate: false }; this.debug = {}; this.rt = null; this.pr = 1; this.w = canvas.width; this.h = canvas.height;
    this.capabilities = { getMaxAnisotropy: () => m.getCaps().maxAnisotropy, maxSamples: m.getCaps().maxMSAASamples, isWebGL2: true, maxTextureSize: m.getCaps().maxTextureSize }; this.info = { autoReset: true, render: { calls: 0, triangles: 0, frame: 0 }, memory: { geometries: 0, textures: 0 }, get programs() { return Object.keys(m._compiledEffects); }, reset: () => { this.info.render.calls = 0; } };
  }
  getContext() { return this.P.motor._gl; }
  setPixelRatio(p) { this.pr = p; }
  getPixelRatio() { return this.pr; }
  setSize(w, h) { this.w = w; this.h = h; this.P.mide(Math.max(1, Math.floor(w * this.pr)), Math.max(1, Math.floor(h * this.pr))); }
  getDrawingBufferSize(v) { return v.set(this.domElement.width, this.domElement.height); }
  getSize(v) { return v.set(this.w, this.h); }
  setRenderTarget(rt) { this.rt = rt; }
  getRenderTarget() { return this.rt; }
  clear() { this.borra = true; }
  /** Dibuja una escena del juego. Los lienzos guardan la luz tal cual; el tono solo se da en la pantalla. */
  render(esc, cam) {
    const rt = this.rt, P = this.P, m = P.motor, l = rt ? P.lienzo(rt) : null, sc = rt?.scissorTest ? rt.scissor : null, sm = this.shadowMap, n0 = m._drawCalls?.current ?? 0; if (sc) m.enableScissor(sc.x, sc.y, sc.z, sc.w);
    try { P.pinta(esc, cam, this.toneMappingExposure, l, { limpia: this.autoClear && !sc || !!this.borra && !sc, sombra: sm.enabled && (sm.autoUpdate || sm.needsUpdate) }); } finally { if (sc) m.disableScissor(); this.borra = false; sm.needsUpdate = false; }
    this.info.render.calls += Math.max(0, (m._drawCalls?.current ?? 0) - n0); this.info.render.frame++;
  }
  /** Deja lista una escena antes de enseñarla: formas, texturas y programas, también de lo que aún no se ve. Va a sorbos y devuelve el turno con `cede`; `prisa()` dice si hay que acabar de una vez. */
  async alista(esc, cam, cede = () => pausa(0), prisa = () => false, tope = 15000 /* solo se agota en un equipo muy lento: mejor eso que abrir con cosas sin pintar */) {
    const P = this.P, c = P.casa(esc), l = []; esc.updateMatrixWorld(); esc.traverse(o => { if (o.isLight) { if (o.color && !o.isLightProbe) P.luz(c, o); } else if ((o.isMesh || o.isPoints || o.isLine) && o.geometry?.attributes.position) l.push(o); }); P.bruma(c.s, esc); c.amb.sigue(esc); c.s.activeCamera = c.cam; for (let i = 0; i < 120 && !c.amb.t?.isReady(); i++) await pausa(12); /* sin la luz del cielo saldrían otros programas, y habría que hacerlos dos veces */ let t = performance.now(); const listas = [];
    for (const o of l) { if (c.muerta) return; const r = P.pareja(c, o); r.vez ??= P.vez; listas.push(r); this.encarga(c, r); if (!prisa() && performance.now() - t > 6) { await cede(); t = performance.now(); } }
    const fin = performance.now() + tope; let q = listas; while (!c.muerta && (q = q.filter(r => !r.m.isDisposed() && !this.encarga(c, r))).length && performance.now() < fin) await pausa(16); P.aligera(); await cede();
  }
  /** Pide el programa de un objeto y el de su sombra. ¿Están ya? */
  encarga(c, r) { const k = r.m.thinInstanceCount, vacia = r.o.isInstancedMesh && !k; if (vacia) r.m.thinInstanceCount = 1; /* que se compile como lo que será */ try { const a = r.m.isReady(true), g = r.cs && c.sombra; let b = true; if (g) { /* se pregunta en el pase de cada tramo: en el de la cámara se harían programas que nadie usa, y los de verdad llegarían tarde */ const M = this.P.motor, pase = M.currentRenderPassId; try { for (const id of g.getShadowMap().renderPassIds) { M.currentRenderPassId = id; for (const sm of r.m.subMeshes) b = g.isReady(sm, r.m.hasThinInstances, false) && b; } } finally { M.currentRenderPassId = pase; } } return a && b; } catch { return true; } finally { if (vacia) r.m.thinInstanceCount = 0; } }
  dispose() { this.P.motor.dispose(); }
}
/** El lienzo de Babylon que hace las veces de uno del juego. */
Pintor.prototype.lienzo = function (rt) {
  const L = this.lienzos ??= new WeakMap(); let l = L.get(rt); if (!l) { const t = rt.texture; l = new RenderTargetTexture('lienzo', { width: rt.width, height: rt.height }, this.almacen, { generateMipMaps: false, type: t.type === THREE.HalfFloatType ? 2 : t.type === THREE.FloatType ? 1 : 0, samplingMode: t.magFilter === THREE.NearestFilter ? 1 : 2, generateDepthBuffer: rt.depthBuffer !== false, samples: 1 }); l.gammaSpace = false; l.wrapU = t.wrapS === THREE.RepeatWrapping ? 1 : 0; l.wrapV = t.wrapT === THREE.RepeatWrapping ? 1 : 0; L.set(rt, l); const f = () => { rt.removeEventListener('dispose', f); if (L.get(rt) === l) L.delete(rt); l.dispose(); }; rt.addEventListener('dispose', f); }
  const z = l.getSize(); if (z.width !== rt.width || z.height !== rt.height) l.resize({ width: rt.width, height: rt.height }); return l;
};
