// Jolt Physics (https://github.com/jrouwe/JoltPhysics, licencia MIT): el motor que mueve lo que pesa. Aquí se le habla sin intermediarios: cada función de `J` es una del motor y
// vite.config.js pone en su lugar el nombre corto que lleva en el binario (y se queja si no existe). Así viajan las pocas que se usan y no el envoltorio entero.
import url from 'jolt-physics/jolt-physics.wasm.wasm?url';
let J, f, S, I, P, F, V1, V2, V3, V4, V5, Q1; const FORMAS = new Map(), num = (o, a, b, c, d = 0) => { o >>= 2; f[o] = a; f[o + 1] = b; f[o + 2] = c; f[o + 3] = d; return o << 2; };
const v3 = (o, v) => num(o, v.x, v.y, v.z), lee = (v, o) => v.set(f[o >>= 2], f[o + 1], f[o + 2], f[o + 3]);
/** Arranca el motor una sola vez. Devuelve falso si no se puede: entonces nada de lo suelto sale a escena, pero se juega igual. */
export async function enciende() {
  if (J) return true; try {
    const no = m => () => { throw Error('Jolt: ' + m); }, imp = Object.fromEntries([...'abcdefghijklmn'].map(k => [k, () => 0])); imp.b = () => performance.now(); imp.h = no('sin memoria'); imp.i = no('se ha parado');
    J = (await WebAssembly.instantiate(await (await fetch(url)).arrayBuffer(), { a: imp })).instance.exports; J.arranca(); f = new Float32Array(J.memoria.buffer); [V1, V2, V3, V4, V5] = [0, 0, 0, 0, 0].map(() => J.Vec3_Vec3_3(0, 0, 0)); Q1 = J.Quat_Quat_4(0, 0, 0, 1);
    // dos capas: 0 lo que no se mueve, 1 lo que sí
    const par = J.ObjectLayerPairFilterTable_ObjectLayerPairFilterTable_1(2), an = J.BroadPhaseLayerInterfaceTable_BroadPhaseLayerInterfaceTable_2(2, 2), s = J.JoltSettings_JoltSettings_0(); J.ObjectLayerPairFilterTable_EnableCollision_2(par, 0, 1); J.ObjectLayerPairFilterTable_EnableCollision_2(par, 1, 1); for (const i of [0, 1]) J.BroadPhaseLayerInterfaceTable_MapObjectToBroadPhaseLayer_2(an, i, J.BroadPhaseLayer_BroadPhaseLayer_1(i));
    J.JoltSettings_set_mObjectLayerPairFilter_1(s, par); J.JoltSettings_set_mBroadPhaseLayerInterface_1(s, an); J.JoltSettings_set_mObjectVsBroadPhaseLayerFilter_1(s, J.ObjectVsBroadPhaseLayerFilterTable_ObjectVsBroadPhaseLayerFilterTable_4(an, 2, par, 2)); J.JoltSettings_set_mMaxBodies_1(s, 2048); J.JoltSettings_set_mMaxBodyPairs_1(s, 4096); J.JoltSettings_set_mMaxContactConstraints_1(s, 2048);
    S = J.JoltInterface_JoltInterface_1(s); P = J.JoltInterface_GetPhysicsSystem_0(S); I = J.PhysicsSystem_GetBodyInterface_0(P); J.PhysicsSystem_SetGravity_1(P, num(V1, 0, -9.81, 0)); F = J.GroupFilterTable_GroupFilterTable_1(13); J.GroupFilterTable_AddRef_0(F); /* de un mismo cuerpo solo chocan entre sí las manos con el tronco y una pierna con la otra */ for (let i = 0; i < 13; i++) for (let j = 0; j < i; j++) if (!((i === 4 || i === 6) && j < 2 || i > 8 && i < 11 && (j === 7 || j === 8))) J.GroupFilterTable_DisableCollision_2(F, j, i); return true;
  } catch (e) { J = null; console.warn(e); return false; }
}
/** Formas: ['caja', x, y, z], ['cilindro', media altura, radio] y ['huso', media altura, radio] (redondo por las puntas). Las que se repiten se hacen una vez. */
const forma = (k, a, b, c, kg) => { const id = [k, a, b, c, kg].join(), F = FORMAS.get(id); if (F) return F; const o = k === 'caja' ? J.BoxShape_BoxShape_2(num(V1, a, b, c), Math.min(.03, a * .4, b * .4, c * .4)) : k === 'huso' ? J.CapsuleShape_CapsuleShape_2(a, b) : J.CylinderShape_CylinderShape_3(a, b, Math.min(.03, a * .4, b * .4)); if (kg) { J.ConvexShape_SetDensity_1(o, kg / J.Shape_GetVolume_0(o)); J.Shape_AddRef_0(o); FORMAS.set(id, o); } return o; };
const VIVOS = new Set(); export const vacia = () => { for (const o of [...VIVOS].reverse()) o.quita(); SITIO.clear(); }, SITIO = new Map(), c64 = 31.5;
/** Un cuerpo del motor. Sin `kg` no se mueve nunca. Hasta que se le despierta, duerme. */
export class Solido {
  constructor(g, p, q, kg = 0, { roce = .7, bote = .12, giro = .3, parte, de } = {}) {
    const s = J.BodyCreationSettings_BodyCreationSettings_5(typeof g === 'number' ? g : forma(g[0], g[1], g[2], g[3], kg), v3(V1, p), num(Q1, q.x, q.y, q.z, q.w), kg ? 2 : 0, kg ? 1 : 0); if (kg) { J.BodyCreationSettings_set_mAngularDamping_1(s, giro); J.BodyCreationSettings_set_mMotionQuality_1(s, 1); }
    if (parte != null) { const g = J.BodyCreationSettings_get_mCollisionGroup_0(s); J.CollisionGroup_SetGroupFilter_1(g, F); J.CollisionGroup_SetGroupID_1(g, de); J.CollisionGroup_SetSubGroupID_1(g, parte); }
    this.b = J.BodyInterface_CreateBody_1(I, s); J.BodyCreationSettings___destroy___0(s); this.i = J.Body_GetID_0(this.b); J.Body_SetFriction_1(this.b, roce); J.Body_SetRestitution_1(this.b, bote); J.BodyInterface_AddBody_2(I, this.i, 1); VIVOS.add(this);
  }
  pon(p, q, v, w) { J.BodyInterface_SetPositionRotationAndVelocity_5(I, this.i, v3(V1, p), num(Q1, q.x, q.y, q.z, q.w), v3(V2, v), v3(V3, w)); J.BodyInterface_ActivateBody_1(I, this.i); }
  lee(p, q, v, w) { lee(p, J.Body_GetPosition_0(this.b)); lee(q, J.Body_GetRotation_0(this.b)); lee(v, J.Body_GetLinearVelocity_0(this.b)); lee(w, J.Body_GetAngularVelocity_0(this.b)); }
  get vivo() { return J.Body_IsActive_0(this.b) & 1; }
  /** El agua lo sostiene según lo que tenga dentro: por eso cabecea. */
  flota(y, k, dt) { v3(V1, { x: 0, y, z: 0 }); J.BodyInterface_ApplyBuoyancyImpulse_9(I, this.i, V1, num(V2, 0, 1, 0), k, .6, .2, num(V3, 0, 0, 0), num(Q1, 0, -9.81, 0), dt); }
  quita() { if (!VIVOS.delete(this)) return; if (this.c) J.PhysicsSystem_RemoveConstraint_1(P, this.c); J.BodyInterface_RemoveBody_1(I, this.i); J.BodyInterface_DestroyBody_1(I, this.i); this.b = 0; }
}
/** Terreno: 64 × 64 alturas desde (x, z), una cada `c` metros. */
export function suelo(x, z, c, alto) {
  const s = J.HeightFieldShapeSettings_HeightFieldShapeSettings_0(), a = J.HeightFieldShapeSettings_get_mHeightSamples_0(s); J.HeightFieldShapeSettings_set_mScale_1(s, num(V1, c, 1, c)); J.HeightFieldShapeSettings_set_mSampleCount_1(s, 64); J.ArrayFloat_resize_1(a, 4096);
  const d = J.ArrayFloat_data_0(a) >> 2; for (let i = 0; i < 4096; i++) f[d + i] = alto(x + (i & 63) * c, z + (i >> 6) * c); const r = new Solido(J.ShapeResult_Get_0(J.HeightFieldShapeSettings_Create_0(s)), { x, y: 0, z }, { x: 0, y: 0, z: 0, w: 1 }, 0, { roce: .9 }); J.HeightFieldShapeSettings___destroy___0(s); return r;
}
/** Que alrededor de `p` esté el terreno y los muros de la zona: se le dan al motor cuando hacen falta. */
export function asienta(z, p) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const i = Math.floor((p.x + a) / c64), j = Math.floor((p.z + b) / c64), k = i + ',' + j; if (!SITIO.has(k)) SITIO.set(k, suelo(i * c64, j * c64, .5, (x, w) => z.terr.y(x, w))); }
  for (const c of z.obra.cerca(p.x, p.z)) if (!SITIO.has(c)) { const y0 = Math.max(c.y0, -500), h = (Math.min(c.y1, 1500) - y0) / 2, a = Math.atan2(c.s, c.c) / 2; SITIO.set(c, h < .01 || (c.rad ?? Math.min(c.hx, c.hz)) < .01 ? null : new Solido(c.rad ? ['cilindro', h, c.rad] : ['caja', c.hx, h, c.hz], { x: c.x, y: y0 + h, z: c.z }, { x: 0, y: c.rad ? 0 : Math.sin(a), z: 0, w: c.rad ? 1 : Math.cos(a) })); }
}
const une = (s, a, b) => { b.c = J.TwoBodyConstraintSettings_Create_2(s, a.b, b.b); J.PhysicsSystem_AddConstraint_1(P, b.c); }; let SB, SR;
/** Articulación que dobla por un eje `e`, desde como está ahora: `lo`..`hi` radianes. `n`: perpendicular al eje. `f`: lo que se resiste (N·m). */
export function bisagra(a, b, p, e, n, lo, hi, f) { const s = SB ??= J.HingeConstraintSettings_HingeConstraintSettings_0(); v3(V1, p); v3(V2, e); v3(V3, n); J.HingeConstraintSettings_set_mPoint1_1(s, V1); J.HingeConstraintSettings_set_mPoint2_1(s, V1); J.HingeConstraintSettings_set_mHingeAxis1_1(s, V2); J.HingeConstraintSettings_set_mHingeAxis2_1(s, V2); J.HingeConstraintSettings_set_mNormalAxis1_1(s, V3); J.HingeConstraintSettings_set_mNormalAxis2_1(s, V3); J.HingeConstraintSettings_set_mLimitsMin_1(s, lo); J.HingeConstraintSettings_set_mLimitsMax_1(s, hi); J.HingeConstraintSettings_set_mMaxFrictionTorque_1(s, f); une(s, a, b); }
/** Articulación de bola: `t1` es hacia donde apunta en reposo y `t2` hacia donde apunta ahora (`n1`, `n2`, sus perpendiculares). Se mueve dentro de un cono y gira `giro` a cada lado. */
export function rotula(a, b, p, t1, n1, t2, n2, cono, giro, f) { const s = SR ??= J.SwingTwistConstraintSettings_SwingTwistConstraintSettings_0(); v3(V1, p); J.SwingTwistConstraintSettings_set_mPosition1_1(s, V1); J.SwingTwistConstraintSettings_set_mPosition2_1(s, V1); J.SwingTwistConstraintSettings_set_mTwistAxis1_1(s, v3(V2, t1)); J.SwingTwistConstraintSettings_set_mPlaneAxis1_1(s, v3(V3, n1)); J.SwingTwistConstraintSettings_set_mTwistAxis2_1(s, v3(V4, t2)); J.SwingTwistConstraintSettings_set_mPlaneAxis2_1(s, v3(V5, n2)); J.SwingTwistConstraintSettings_set_mNormalHalfConeAngle_1(s, cono); J.SwingTwistConstraintSettings_set_mPlaneHalfConeAngle_1(s, cono); J.SwingTwistConstraintSettings_set_mTwistMinAngle_1(s, -giro); J.SwingTwistConstraintSettings_set_mTwistMaxAngle_1(s, giro); J.SwingTwistConstraintSettings_set_mMaxFrictionTorque_1(s, f); une(s, a, b); }
/** `t`: lo que lleva andado el mundo. Lo mueven los objetos sueltos de la región y, si se paran, quien esté cayendo. `cae`: cuántos hay cayendo. */
export const mundo = { t: 0, cae: 0, listo: () => !!J };
export const avanza = dt => { mundo.t += dt; J.JoltInterface_Step_2(S, dt, 1); };
