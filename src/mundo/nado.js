// Nadar: a flor de agua sin prisa, a brazadas si se corre, y por debajo con la tecla de agacharse. Lo mismo en el puerto de una fortaleza que en mitad del reino.
import { smoothstep, lerp } from 'three/src/math/MathUtils.js';
const am = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), cl = (v, a, b) => Math.max(a, Math.min(b, v));
/** De pie, a cuánto del agua quedan las suelas al flotar; y desde qué hondura ya no se hace pie. */
export const FLOTA = 1.2, HACE_PIE = 1.15;
/**
 * Un paso de nado. `n` guarda la hondura y el impulso; `agua` y `piso`, las cotas aquí.
 * Devuelve a qué altura van las suelas, a qué marcha se nada y cuánto aguante se gana o se pierde por segundo.
 */
export function brazada(n, dt, { hay, corre, baja, sube, agua, piso, aguante = 100 }) {
  n.d ??= 0; n.v ??= 0; const tope = Math.max(0, Math.min(9, agua - FLOTA - piso - .3)), sinAire = aguante <= 0;
  n.v = am(n.v, sinAire ? -2.4 : baja ? 1.5 : sube ? -2 : n.d > .05 ? -.45 /* el cuerpo flota solo */ : 0, 4, dt); n.d = cl(n.d + n.v * dt, 0, tope); if (n.d === 0 || n.d === tope) n.v = Math.abs(n.v) < .1 || n.d === 0 && n.v < 0 ? 0 : n.v;
  n.bajo = n.d > .55; const v = hay ? (corre && !n.bajo ? 2.9 : 1.55) : 0;
  return { y: agua - FLOTA - n.d, v, gasta: n.bajo ? -7 : corre && hay ? -5 : hay ? 3 : 9 };
}
/** Valor de una pista de fotogramas [cuándo, a, b, c…] en `u`, que da la vuelta. */
const pista = (l, u, i) => { let k = 0; while (k < l.length - 2 && u > l[k + 1][0]) k++; const a = l[k], b = l[k + 1]; return lerp(a[i], b[i], smoothstep(u, a[0], b[0])); };
// [instante, hombro adelante (negativo), abierto, codo]
const CROL = [[0, -2.95, .08, -.06], [.28, -2.3, .18, -.7], [.52, -.75, .1, -1], [.64, .3, .28, -.35], [.82, -1.3, 1.45, -1.5], [1, -2.95, .08, -.06]], BRAZA = [[0, -2.85, .06, -.08], [.28, -2.8, .1, -.08], [.55, -1.9, 1.2, -.55], [.74, -1, .3, -2], [1, -2.85, .06, -.08]];
// [instante, muslo, abierto, rodilla]
const RANA = [[0, .02, .06, .08], [.5, .02, .06, .1], [.72, -.75, .5, 1.75], [.86, -.2, .62, .5], [1, .02, .06, .08]];
/** La postura entera: panza abajo si avanza, de pie y pataleando si no. `w` es cuánto se nada ya, de 0 a 1. */
export function nada(P, w, dt) {
  const v = P.vel, ti = P.nadaT = am(P.nadaT ?? 0, smoothstep(v, .25, 1.1), 4, dt), cr = P.nadaC = am(P.nadaC ?? 0, smoothstep(v, 1.9, 2.5), 4, dt), t = P.nadaF = (P.nadaF ?? 0) + dt * lerp(.62, .5 + v * .16, ti), u = (t % 1 + 1) % 1, an = P.an, pi2 = Math.PI * 2, pica = P.nadaP ?? 0;
  const mete = (n, x, y, z) => { const q = an[n] ?? [0, 0, 0]; P.gira(n, lerp(q[0], x, w), lerp(q[1], y, w), lerp(q[2], z, w)); }, ba = (a, b) => lerp(a, b, cr), rol = Math.sin(t * pi2) * .42 * cr * ti, hinca = ti * (1 - cr) * Math.max(0, Math.sin((u - .45) * pi2));
  mete('Hips', lerp(.1, 1.42 - hinca * .22 + pica, ti), rol, 0); mete('Spine', lerp(.05, -.06 - hinca * .1, ti), -rol * .3, 0); mete('Spine1', -.05 * ti, -rol * .2, 0); mete('Spine2', -.08 * ti, -rol * .1, 0);
  for (const [n, l, des] of [['Left', 1, 0], ['Right', -1, .5]]) {
    const pat = Math.sin(t * pi2 * 3 + (l > 0 ? 0 : Math.PI)), up = ba(pista(RANA, u, 1), pat * .24), ab = ba(pista(RANA, u, 2), .04), kn = ba(pista(RANA, u, 3), .16 + .16 * Math.max(0, -pat)), h = t * pi2 * 1.3 + (l > 0 ? 0 : Math.PI);
    mete(n + 'UpLeg', lerp(-.55 + .3 * Math.sin(h), up, ti), 0, l * lerp(.2 + .1 * Math.cos(h), ab, ti)); mete(n + 'Leg', lerp(.85 + .4 * Math.cos(h), kn, ti), 0, 0); mete(n + 'Foot', lerp(.35, .75 - kn * .3, ti), 0, 0); mete(n + 'ToeBase', .2 * ti, 0, 0);
    const c = ((u + des) % 1 + 1) % 1, q = P.inercia[n[0]], rema = Math.sin(t * pi2 * 1.6 + l), B = [lerp(-.62 + .08 * rema, ba(pista(BRAZA, u, 1), pista(CROL, c, 1)), ti), 0, lerp(.75 + .3 * rema, ba(pista(BRAZA, u, 2), pista(CROL, c, 2)), ti), lerp(-.75 - .1 * rema, ba(pista(BRAZA, u, 3), pista(CROL, c, 3)), ti), lerp(-.3, 0, ti), 0];
    P.brazo(n, l, ...B.map((b, i) => lerp(q[i] ?? 0, b, w))); mete(n + 'Hand', 0, 0, 0); mete(n + 'Shoulder', 0, -l * .15 * ti, l * .18 * ti);
  }
  P.h.Hips.position.y += w * (.27 * ti + .03 * Math.sin(t * pi2) - (1 - ti) * .02); return w * ti * (1 - .2 * (1 - cr));
}
let velo;
/** Lo que se ve con los ojos bajo el agua: turbio y verdoso. */
export function bajoAgua(si) {
  if (!velo) { if (!si) return; velo = document.createElement('div'); velo.className = 'bajo-agua'; velo.setAttribute('aria-hidden', 'true'); velo.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:0;opacity:0;transition:opacity .22s;background:radial-gradient(ellipse at 50% 35%,rgba(22,92,98,.06),rgba(3,26,34,.6) 82%);backdrop-filter:blur(1px)'; document.getElementById('lienzo')?.after(velo); }
  clearTimeout(velo.t); if (si) velo.t = setTimeout(() => bajoAgua(false), 1200); /* si la escena se va con uno dentro, el velo no se queda */
  if (velo.si !== si) { velo.si = si; velo.style.opacity = si ? 1 : 0; velo.style.visibility = si ? '' : 'hidden'; }
}
