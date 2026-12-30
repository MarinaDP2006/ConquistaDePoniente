// Reglas de escolta del personaje elegido. Pura geometría para que el seguimiento sea comprobable.
/** Quien tiene dragón no necesita que le guarden las espaldas. */
export function debeLlevarEscolta(id, ficha) {
  return !(ficha?.transporte === 'dragon' || ficha?.soldado || /^(?:guardia|capitan|soldado)-/.test(String(id ?? '')));
}

/** Dos guardias a ambos lados, un paso por detrás y orientados con su señor. */
export function formacionEscolta(x, z, rumbo, separacion = 1.25, retraso = 2.8) {
  const fx = Math.sin(rumbo), fz = Math.cos(rumbo);
  const rx = Math.cos(rumbo), rz = -Math.sin(rumbo);
  return [-1, 1].map(lado => ({
    x: x - fx * retraso + rx * lado * separacion,
    z: z - fz * retraso + rz * lado * separacion,
    lado,
  }));
}

/** Un paso a un lado si el hueco cae entre la cámara y quien manda, o justo delante: la escolta acompaña, no tapa. `yaw`: hacia dónde mira la cámara. */
export function apartaDeLaVista(o, p, yaw, lado, paso = 1.6) {
  const sx = Math.sin(yaw), cz = Math.cos(yaw), dx = o.x - p.x, dz = o.z - p.z;
  const delante = dx * sx + dz * cz, alLado = dx * cz - dz * sx;
  if (delante > 3 || delante < -5 || Math.abs(alLado) >= paso) return o;
  const mueve = (Math.abs(alLado) > .3 ? Math.sign(alLado) : lado) * paso - alLado;
  o.x += cz * mueve; o.z -= sx * mueve; return o;
}
