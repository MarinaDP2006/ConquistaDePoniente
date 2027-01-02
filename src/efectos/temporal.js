// El tiempo que hace, para todo lo que lo nota: cuánto sopla, cuánto empuja la lluvia y la nieve, cuándo cae un rayo y qué se ve con la cabeza bajo el agua.
import * as THREE from 'three';
import { son } from '../cliente/nucleo/audio.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
const S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp;
/** Fuerza del viento: 1 es la brisa de siempre; con temporal pasa de 2. La comparten copas, hierba, estandartes y mar. */
export const racha = { value: 1 };
/** Cuánto ha arrastrado ya el viento lo que va por el aire, en metros. Se acumula: así, al arreciar, la nieve no da un salto. */
export const deriva = { value: 0 };
/** Altura de la mar respecto a la de ese sitio en calma. */
export const marejadilla = { value: 1 };
/** Claridad del relámpago, de 0 a 1. */
export const rayo = { value: 0 };
let prox = 9, eco = 0;
const BRISA = { costa: 1.15, norte: 1.1, nieve: 1.25, desierto: .8 };
/** `cae`: cuánto llueve o nieva; `lluvia`: si es agua; `negro`: si el cielo del sitio ya es de temporal; `t`: horas de partida. */
export function sopla(dt, { bioma, cae = 0, lluvia = false, negro = false, t = 0, ya = false } = {}) {
  const vaiven = .5 + .5 * Math.sin(t * 61) * Math.sin(t * 23.7 + 1), meta = (BRISA[bioma] ?? 1) * (.72 + .5 * vaiven) + cae * (lluvia ? .75 : .55) + (negro ? .45 : 0);
  racha.value = ya ? meta : L(racha.value, meta, 1 - Math.exp(-.5 * dt)); deriva.value += dt * racha.value * racha.value * 1.7; marejadilla.value = .62 + .38 * racha.value;
  if (rayo.value) rayo.value = rayo.value < .02 ? 0 : rayo.value * Math.exp(-(rayo.value > .55 ? 9 : 4) * dt); if (eco > 0 && (eco -= dt) <= 0) son.trueno();
  if (lluvia && cae > .6 && (negro || cae > .85)) { if ((prox -= dt) <= 0) { const lejos = Math.random(); prox = 7 + Math.random() * 17; rayo.value = (ajustes.reducir ? .18 : 1) * (1 - .55 * lejos); eco = .4 + lejos * 2.6; } } else prox = Math.max(prox, 4);
}
/** La ventisca: a ratos, donde nieva, deja de verse la muralla de enfrente. */
export const ventisca = (t, cae) => cae * S(.5 + .5 * Math.sin(t * 2.3 + .4) * Math.sin(t * .83), .6, .9) * S(t, 11.6, 12.4);
const HONDO = [new THREE.Color('#1f7b80'), new THREE.Color('#031a22')], C = new THREE.Color();
/**
 * Con los ojos bajo el agua: el mundo se acaba a unos metros, se vuelve verde y se apaga al bajar. Se llama cada cuadro tras poner el cielo; `h`: metros de agua encima, o 0 si se está fuera.
 */
export function sumerge(escena, h) {
  const f = escena.fog, a = escena.userData.aire, c = escena.userData.cielo; if (!f || !a) return; const g = escena.userData.hondo ??= { en: false };
  if (!(h > 0)) { if (!g.en) return; g.en = false; a.fuerza = g.fuerza; if (f.isFogExp2) f.density = g.den; else { f.near = g.near; f.far = g.far; } c.m.visible = true; escena.background = null; f.color.copy(g.color); return; }
  if (!g.en) Object.assign(g, { en: true, fuerza: a.fuerza, den: f.density, near: f.near, far: f.far, color: f.color.clone() });
  a.fuerza = 0; C.copy(HONDO[0]).lerp(HONDO[1], 1 - Math.exp(-h * .16)).multiplyScalar(.25 + .75 * Math.min(1, c.sol.intensity / 3)); f.color.copy(C); if (f.isFogExp2) f.density = .068 + .004 * Math.min(h, 8); else { f.near = -4; f.far = 24; }
  c.m.visible = false; (escena.background ??= new THREE.Color()).copy(C); const k = Math.exp(-h * .11); c.sol.intensity *= k; c.hemi.intensity *= k;
}
