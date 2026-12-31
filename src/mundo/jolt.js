// Jolt Physics (https://github.com/jrouwe/JoltPhysics, licencia MIT): el motor que mueve lo que pesa. Aquí se le habla sin intermediarios: cada función de `J` es una del motor y
// vite.config.js pone en su lugar el nombre corto que lleva en el binario (y se queja si no existe). Así viajan las pocas que se usan y no el envoltorio entero.
import url from 'jolt-physics/jolt-physics.wasm.wasm?url';
let J, f, u, S, I, V1, V2, V3, Q1; const FORMAS = new Map(), num = (o, a, b, c, d = 0) => { o >>= 2; f[o] = a; f[o + 1] = b; f[o + 2] = c; f[o + 3] = d; return o << 2; };
const v3 = (o, v) => num(o, v.x, v.y, v.z), lee = (v, o) => v.set(f[o >>= 2], f[o + 1], f[o + 2], f[o + 3]);
/** Arranca el motor una sola vez. Devuelve falso si no se puede: entonces nada de lo suelto sale a escena, pero se juega igual. */
export async function enciende() {
  if (J) return true; try {
    const no = m => () => { throw Error('Jolt: ' + m); }, imp = Object.fromEntries([...'abcdefghijklmn'].map(k => [k, () => 0])); imp.b = () => performance.now(); imp.h = no('sin memoria'); imp.i = no('se ha parado');
    J = (await WebAssembly.instantiate(await (await fetch(url)).arrayBuffer(), { a: imp })).instance.exports; J.arranca(); f = new Float32Array(J.memoria.buffer); u = new Uint32Array(J.memoria.buffer); [V1, V2, V3] = [0, 0, 0].map(() => J.Vec3_Vec3_3(0, 0, 0)); Q1 = J.Quat_Quat_4(0, 0, 0, 1);
    // dos capas: 0 lo que no se mueve, 1 lo que sí
    const par = J.ObjectLayerPairFilterTable_ObjectLayerPairFilterTable_1(2), an = J.BroadPhaseLayerInterfaceTable_BroadPhaseLayerInterfaceTable_2(2, 2), s = J.JoltSettings_JoltSettings_0(); J.ObjectLayerPairFilterTable_EnableCollision_2(par, 0, 1); J.ObjectLayerPairFilterTable_EnableCollision_2(par, 1, 1); for (const i of [0, 1]) J.BroadPhaseLayerInterfaceTable_MapObjectToBroadPhaseLayer_2(an, i, J.BroadPhaseLayer_BroadPhaseLayer_1(i));
    J.JoltSettings_set_mObjectLayerPairFilter_1(s, par); J.JoltSettings_set_mBroadPhaseLayerInterface_1(s, an); J.JoltSettings_set_mObjectVsBroadPhaseLayerFilter_1(s, J.ObjectVsBroadPhaseLayerFilterTable_ObjectVsBroadPhaseLayerFilterTable_4(an, 2, par, 2)); J.JoltSettings_set_mMaxBodies_1(s, 2048); J.JoltSettings_set_mMaxBodyPairs_1(s, 4096); J.JoltSettings_set_mMaxContactConstraints_1(s, 2048);
    S = J.JoltInterface_JoltInterface_1(s); const p = J.JoltInterface_GetPhysicsSystem_0(S); I = J.PhysicsSystem_GetBodyInterface_0(p); J.PhysicsSystem_SetGravity_1(p, num(V1, 0, -9.81, 0)); return true;
  } catch (e) { J = null; console.warn(e); return false; }
}
/** Formas: ['caja', x, y, z] y ['cilindro', media altura, radio]. Las que se repiten se hacen una vez. */
const forma = (k, a, b, c, kg) => { const id = [k, a, b, c, kg].join(), F = FORMAS.get(id); if (F) return F; const o = k === 'caja' ? J.BoxShape_BoxShape_2(num(V1, a, b, c), Math.min(.03, a * .4, b * .4, c * .4)) : J.CylinderShape_CylinderShape_3(a, b, Math.min(.03, a * .4, b * .4)); if (kg) { J.ConvexShape_SetDensity_1(o, kg / J.Shape_GetVolume_0(o)); J.Shape_AddRef_0(o); FORMAS.set(id, o); } return o; };
const VIVOS = new Set(); export const vacia = () => { for (const o of VIVOS) o.quita(); };
/** Un cuerpo del motor. Sin `kg` no se mueve nunca. Hasta que se le despierta, duerme. */
export class Solido {
  constructor(g, p, q, kg = 0, { roce = .7, bote = .12, giro = .3 } = {}) {
    const s = J.BodyCreationSettings_BodyCreationSettings_5(typeof g === 'number' ? g : forma(g[0], g[1], g[2], g[3], kg), v3(V1, p), num(Q1, q.x, q.y, q.z, q.w), kg ? 2 : 0, kg ? 1 : 0); if (kg) { J.BodyCreationSettings_set_mAngularDamping_1(s, giro); J.BodyCreationSettings_set_mMotionQuality_1(s, 1); }
    this.b = J.BodyInterface_CreateBody_1(I, s); J.BodyCreationSettings___destroy___0(s); this.i = J.Body_GetID_0(this.b); J.Body_SetFriction_1(this.b, roce); J.Body_SetRestitution_1(this.b, bote); J.BodyInterface_AddBody_2(I, this.i, 1); VIVOS.add(this);
  }
  pon(p, q, v, w) { J.BodyInterface_SetPositionRotationAndVelocity_5(I, this.i, v3(V1, p), num(Q1, q.x, q.y, q.z, q.w), v3(V2, v), v3(V3, w)); J.BodyInterface_ActivateBody_1(I, this.i); }
  lee(p, q, v, w) { lee(p, J.Body_GetPosition_0(this.b)); lee(q, J.Body_GetRotation_0(this.b)); lee(v, J.Body_GetLinearVelocity_0(this.b)); lee(w, J.Body_GetAngularVelocity_0(this.b)); }
  get vivo() { return J.Body_IsActive_0(this.b) & 1; }
  /** El agua lo sostiene según lo que tenga dentro: por eso cabecea. */
  flota(y, k, dt) { v3(V1, { x: 0, y, z: 0 }); J.BodyInterface_ApplyBuoyancyImpulse_9(I, this.i, V1, num(V2, 0, 1, 0), k, .6, .2, num(V3, 0, 0, 0), num(Q1, 0, -9.81, 0), dt); }
  quita() { if (!VIVOS.delete(this)) return; J.BodyInterface_RemoveBody_1(I, this.i); J.BodyInterface_DestroyBody_1(I, this.i); this.b = 0; }
}
/** Terreno: 64 × 64 alturas desde (x, z), una cada `c` metros. */
export function suelo(x, z, c, alto) {
  const s = J.HeightFieldShapeSettings_HeightFieldShapeSettings_0(), a = J.HeightFieldShapeSettings_get_mHeightSamples_0(s); J.HeightFieldShapeSettings_set_mScale_1(s, num(V1, c, 1, c)); J.HeightFieldShapeSettings_set_mSampleCount_1(s, 64); J.ArrayFloat_resize_1(a, 4096);
  const d = J.ArrayFloat_data_0(a) >> 2; for (let i = 0; i < 4096; i++) f[d + i] = alto(x + (i & 63) * c, z + (i >> 6) * c); const r = new Solido(J.ShapeResult_Get_0(J.HeightFieldShapeSettings_Create_0(s)), { x, y: 0, z }, { x: 0, y: 0, z: 0, w: 1 }, 0, { roce: .9 }); J.HeightFieldShapeSettings___destroy___0(s); return r;
}
export const avanza = (dt, n = 1) => J.JoltInterface_Step_2(S, dt, n);
