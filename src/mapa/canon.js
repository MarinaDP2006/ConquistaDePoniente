// El desfiladero de la Puerta de la Sangre: al norte del castillo el paso se encajona entre paredes de roca, con un arroyo en el fondo,
// saltos de agua y, en la boca, las dos atalayas con su puente cubierto.
// En los libros apenas caben cuatro jinetes a la par; aquí se ensancha lo justo para que pase un dragón.
import * as THREE from 'three';
import { mapToWorld } from './mundo-vuelo.js';
const S = THREE.MathUtils.smoothstep; export const PASO = mapToWorld(636, 1078), FIN = 1720;
/** El eje del paso, `v` metros al norte del castillo. */
export const eje = v => PASO.x + (Math.sin((v - 300) / 210) * 95 + Math.sin(v / 97) * 16) * S(v, 300, 620) * (1 - S(v, 1420, 1640));
export const fondo = v => 14 + 92 * S(v, 280, FIN);
/** ¿Se está fuera del arroyo y sus orillas? */
export const orilla = (x, z) => { const v = PASO.z - z; return v < 290 || v > FIN + 70 || Math.abs(x - eje(v)) > 10; };
/** El relieve `h` del país, encajonado. Lo de fuera se queda como estaba. */
export function encajona(x, z, h) {
  const v = PASO.z - z; if (v < 250 || v > 2050 || Math.abs(x - PASO.x) > 900) return h;
  const c = eje(v), m = (eje(v + 4) - eje(v - 4)) / 8, d = Math.abs(x - c) / Math.hypot(1, m), r = Math.sin(x * .031 + Math.sin(z * .017) * 2) * 6 + Math.sin(z * .071 + x * .023) * 3.5, e = d + r * S(d, 20, 60);
  const alto = 128 + 34 * Math.sin(z * .0067 + (x > c ? 2 : 0)) + 9 * Math.sin(z * .029 + x * .02), pared = S(e, 41, 92) * .8 + S(e, 80, 150) * .2;
  return h + (fondo(v) - 1.4 * (1 - S(d, 3, 9)) + alto * pared - h) * S(v, 270, 470) * (1 - S(v, FIN, 2030)) * (1 - S(e, 150, 640));
}
