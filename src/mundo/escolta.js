// Reglas de escolta del personaje elegido. Pura geometría para que el seguimiento sea comprobable.
export function debeLlevarEscolta(id, ficha) {
  return !(ficha?.soldado || /^(?:guardia|capitan|soldado)-/.test(String(id ?? '')));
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
