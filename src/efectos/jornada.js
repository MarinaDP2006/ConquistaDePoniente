// El paso del día y del tiempo que hace: el sol sale, cruza y se pone, la luna lo releva, y la lluvia y la nieve vienen y se van.
// Solo cambia números que ya comparten cielo, nubes, bruma, sombras y luz trazada: no compila nada ni gasta de más.
import * as THREE from 'three';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { sopla, rayo, ventisca } from './temporal.js';
import { luzDia } from './aire.js';
const S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp, C = n => new THREE.Color(n), PASO = ['alto', 'medio', 'bajo', 'nube', 'sol'];
/** Segundos de juego que dura una hora: el día entero, cuarenta minutos. */
export const HORA = 100;
/** A las once cada lugar se ve con su luz de siempre: ahí empieza toda partida. */
export const INICIO = 11;
const OCASO = { alto: [C('#33426a'), .55], medio: [C('#c17a55'), .62], bajo: [C('#f0a566'), .78], nube: [C('#a86a62'), .6], sol: [C('#ff9a55'), .75] }, BRUMA = C('#a47463');
const NOCHE = { alto: C('#070c1a'), medio: C('#0f1930'), bajo: C('#1b2840'), nube: C('#161d2c'), sol: C('#9db8e6').multiplyScalar(.06) }, BRUMAN = C('#121a2a'), LUNA = C('#9db8e6'), FULGOR = C('#cfdcf5'), PLOMO = C('#78848c'), NUBARRON = C('#3f4852');
/** Horas pasadas desde que empezó la partida; con el reloj del jugador, las de verdad. */
export const horas = estado => ajustes.dia === 'reloj' ? (Date.now() / 60000 - new Date().getTimezoneOffset()) / 60 : ajustes.dia === 'fijo' ? INICIO : INICIO + (estado?.tiempo ?? 0) / HORA;
/** Qué cae del cielo en cada sitio. En el desierto, nada: por algo están así. */
export const cae = d => d.particulas ?? { desierto: null, volcan: null, norte: 'nieve', nieve: 'nieve' }[d.bioma] ?? (d.bioma === 'desierto' || d.bioma === 'volcan' ? null : 'lluvia');
/** Cuánto llueve o nieva (0..1) tras `t` horas de partida. Sale del sitio y de la hora, no del azar: al volver, sigue igual. */
export function tiempo(t, d, sem = 0) {
  const siempre = d.particulas === 'lluvia' || d.particulas === 'nieve'; if (d.particulas === 'ceniza') return 1; if (!cae(d)) return 0; if (ajustes.dia === 'fijo') return siempre ? 1 : 0;
  const n = .5 + .5 * Math.sin(t * .9 + sem) * Math.sin(t * .37 + sem * 1.7), k = S(t - INICIO, 2, 4); return siempre ? L(1, .15 + .85 * S(n, .25, .7), k) : S(n, .72, .9) * k;
}
export class Jornada {
  constructor(cielo, escena, d = {}, { sem = 0, vidrios = null, part = null } = {}) {
    this.c = cielo; this.e = escena; this.d = d; this.sem = sem; this.vidrios = vidrios; this.part = part; this.h = INICIO; this.fija = null; this.luz = this.claro = 1; this.nocturna = 0; this.cae = 1; this.moja = 0;
    const u = cielo.mat.uniforms, f = escena.fog; this.b = { ...Object.fromEntries(PASO.map(k => [k, u[k].value.clone()])), cub: u.cub.value, hemi: cielo.hemi.intensity, hc: cielo.hemi.color.clone(), luz: cielo.sol.intensity, env: escena.environmentIntensity, bruma: f.color.clone(), den: f.userData0 ?? f.density, vela: vidrios?.emissiveIntensity };
    this.k = { alt: cielo.c.alt, az: cielo.c.az, sol: C(cielo.c.sol) };
  }
  /** Lleva el cielo de aquí hacia el de otro sitio (`c`, de CIELOS) según `p` (0..1): al llegar a una fortaleza el aire ya es el suyo y cruzar la muralla no cambia la luz. */
  tira(c, p, siempre = false) {
    this.ya = siempre ? p : 0; /* donde siempre nieva o llueve, el cielo de la plaza ya trae el temporal puesto: no se oscurece dos veces */
    const o = this.b0 ??= { ...this.b, k: { ...this.k, sol: this.k.sol.clone() } }, b = this.b = { ...this.b }; for (const n of PASO) b[n] = o[n].clone().lerp(C(c[n]), p); const hc = C(c.medio).lerp(C('#c9c4ba'), .55);
    b.cub = L(o.cub, c.cub, p); b.hemi = L(o.hemi, c.amb * .8, p); b.hc = o.hc.clone().lerp(hc, p); b.luz = L(o.luz, c.luz * 1.3, p); b.env = L(o.env, c.amb * 1.5, p); b.bruma = o.bruma.clone().lerp(C(c.niebla), p); this.k = { alt: L(o.k.alt, c.alt, p), az: L(o.k.az, c.az, p), sol: o.k.sol.clone().lerp(C(c.sol), p) };
  }
  /** Clava una hora (las misiones de noche) o la suelta. El cielo va hasta ella deprisa, pero va. */
  fuerza(h) { this.fija = h; }
  /** `t`: horas de partida. `ya`: sin transición, al abrir la escena. */
  avanza(dt, t, ya) {
    const meta = this.fija ?? t % 24; let a = meta - this.h % 24; if (a < -12) a += 24; if (a > 12) a -= 24; this.h = (this.h + (ya ? a : Math.sign(a) * Math.min(Math.abs(a), 4 * dt)) + 24) % 24;
    const K = this.clima; if (K && this.cae < .03) this.part = K.part; /* se cambia de agua a nieve con el cielo ya seco */ const ll = K ? K.part === this.part ? K.k : 0 : tiempo(t, this.d, this.sem), x = this.d.particulas === 'lluvia' || this.d.particulas === 'nieve' ? 1 : 0; this.cae = this.d.particulas === 'ceniza' ? 1 : ya ? ll : L(this.cae, ll, 1 - Math.exp(-.25 * dt)); { const m = this.part?.userData.tipo === 'lluvia' ? Math.min(1, this.cae * 1.4) : 0; this.moja = ya ? m : L(this.moja, m, 1 - Math.exp(-(m > this.moja ? .12 : .02) * dt)); /* se moja en segundos y tarda en secar */ (this.e.userData.aire ??= {}).moja = this.moja; const nv = this.part?.userData.tipo === 'nieve' ? Math.min(.95, this.cae * 1.05) : 0; this.nevado = ya ? nv : L(this.nevado ?? 0, nv, 1 - Math.exp(-(nv > (this.nevado ?? 0) ? .05 : .01) * dt)); /* cuajar lleva un rato, y derretirse más */ this.e.userData.aire.nevado = this.nevado; }
    { const ag = this.part?.userData.tipo === 'lluvia'; sopla(dt, { bioma: K?.bioma ?? this.d.bioma, cae: this.part ? this.cae : 0, lluvia: ag, negro: this.d.cielo === 'tormenta', t, ya }); this.ciega = this.part?.userData.tipo === 'nieve' ? ventisca(t, this.cae) : 0; }
    this.pinta(this.d.particulas === 'ceniza' ? 0 : this.cae - Math.max(x, Math.min(this.ya ?? 0, this.cae)));
  }
  pinta(mas) {
    const { b, c, e, k } = this, u = c.mat.uniforms, h = this.h, y = Math.sin(Math.PI * (h - 6) / 12), oc = (1 - S(y, .08, .5)) * S(y, -.24, 0) * (1 - .55 * Math.max(0, b.cub - .5)), no = this.nocturna = S(-y, -.02, .24), sol = S(y, 0, .24), luna = S(-y, .1, .36), cubre = 1 - .72 * Math.max(0, mas) + .12 * Math.max(0, -mas), gris = .9 * Math.max(0, mas);
    { const dia = y > -.05, el = dia ? Math.max(.035, y * k.alt / .9659) : Math.max(.12, -y * .62), az = k.az + (h - INICIO) / 12 * Math.PI * .85 + (dia ? 0 : 1.1), r = Math.sqrt(1 - el * el); c.dir.set(Math.sin(az) * r, el, Math.cos(az) * r).normalize(); }
    for (const q of PASO) u[q].value.copy(b[q]).lerp(PLOMO, q === 'sol' ? gris * .8 : q === 'nube' ? 0 : gris).lerp(NUBARRON, q === 'nube' || q === 'alto' ? gris : 0).lerp(OCASO[q][0], OCASO[q][1] * oc).lerp(NOCHE[q], no);
    u.cub.value = THREE.MathUtils.clamp(mas > 0 ? L(b.cub, Math.max(b.cub, 1.35), mas) : b.cub + .42 * mas, .06, 1.35); u.est.value = no * (1 - .7 * gris);
    c.sol.intensity = b.luz * (sol * cubre + .42 * luna * (1 - gris)); c.sol.color.copy(k.sol).lerp(OCASO.sol[0], .75 * oc).lerp(PLOMO, gris * .8); if (y <= -.05) c.sol.color.copy(LUNA);
    const amb = this.luz = L(1, .44, no) * L(1, .8, oc) * L(1, .85, Math.max(0, mas)); c.hemi.intensity = b.hemi * amb; c.hemi.color.copy(b.hc).lerp(LUNA, .6 * no); e.environmentIntensity = b.env * L(1, .3, no) * L(1, .85, oc);
    e.fog.color.copy(b.bruma).lerp(PLOMO, gris).lerp(BRUMA, .5 * oc).lerp(BRUMAN, no); if (b.den) { /* bruma del alba, que se levanta con el sol, y la que trae el agua */ const al = S(h, 4.5, 6.5) * (1 - S(h, 7.5, 10)); e.fog.userData0 = b.den * (1 + (this.d.bioma === 'desierto' ? .2 : 1.1) * al + .8 * Math.max(0, mas) - .25 * Math.max(0, -mas) + 2.4 * (this.ciega ?? 0)); e.fog.density = e.fog.userData0 * (100 / ajustes.distancia) ** .7; }
    if (this.clima && e.userData.aire.lejos) { const A = e.userData.aire; this.lejos ??= A.lejos; A.lejos = this.lejos * (1 - .62 * Math.max(0, mas) - .25 * (this.ciega ?? 0)); } if (rayo.value) { /* el relámpago: todo blanco un instante */ const z = rayo.value; c.hemi.intensity *= 1 + 3.2 * z; c.sol.intensity += 1.6 * z; u.nube.value.lerp(FULGOR, .75 * z); u.medio.value.lerp(FULGOR, .35 * z); e.fog.color.lerp(FULGOR, .25 * z); }
    this.claro = Math.max(.1, sol) * cubre; const l = L(1, .36, no) * L(1, .82, oc); (e.userData.aire ??= {}).dia = luzDia(l * L(1, 1.12, oc), l * L(1, .9, oc), l * L(L(1, .74, oc), 1.35, no));
    if (this.vidrios) this.vidrios.emissiveIntensity = L(b.vela, 2.4, Math.max(no, oc * .6)); if (this.part) { const p = this.part.material.uniforms; p.f.value = this.cae; p.b.value = L(1, .3, no); this.part.userData.hay = this.cae > .02; }
  }
}
