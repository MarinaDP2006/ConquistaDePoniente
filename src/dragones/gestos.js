// Lo que el cuerpo contesta a cada orden: una frase entera de cuello, cabeza, alas, cadera y cola, distinta para cada palabra.
// Se suma a lo que ya esté haciendo (volar, andar, dormir), así que vale igual en el aire que en tierra.
// cb/cp: cuello, tramo bajo y alto (- yergue, + humilla) · cl: cuello de lado · cx/cy/cz: cabeza (cabecea, gira, ladea) · mb: quijada
// zu/zf: la zarpa del ala arriba y al frente (el zarpazo) · ga: las garras de atrás por delante, como un ave que cae
// pe: pecho · la: ladea el hombro · ca: sienta la cadera · ag: dobla las patas · al: abre las alas · co: latigazo de cola · en: enrosca la cola · ojo: entorna · to: pisotea
const NADA = { cb: 0, cp: 0, cl: 0, cx: 0, cy: 0, cz: 0, mb: 0, pe: 0, la: 0, ca: 0, ag: 0, al: 0, co: 0, en: 0, ojo: 0, to: 0, zu: 0, zf: 0, ga: 0 }, K = Object.keys(NADA);
export const GESTOS_DRAGON = {
  // «Vuela»: se encoge, mira al cielo y abre las alas de golpe
  'Sōvēs': [1.7, [.22, { ag: .85, cb: .07, cx: .1, al: .1 }], [.42, { ag: 1, cb: -.09, cp: -.07, cx: -.35, al: .75 }], [.62, { cb: -.1, cp: -.09, cx: -.4, al: 1, co: .5, pe: -.14 }]],
  // «Sirve»: humilla la cabeza hasta el suelo y ofrece el hombro
  'Dohaerās': [3, [.28, { cb: .16, cp: .05, cx: .12, ag: .7, pe: .13, al: .16, co: .15 }], [.72, { cb: .17, cp: .05, cx: .16, ag: .8, pe: .15, al: .16, ojo: .5, la: .09, en: .3 }]],
  // «Calma»: suelta el aire, baja el cuello y entorna los ojos
  'Lykirī': [3.6, [.2, { cb: -.04, pe: -.08, mb: .16 }], [.5, { cb: .08, cp: .05, cx: .14, mb: .22, ojo: .8, ag: .25, en: .6 }], [.85, { cb: .08, cp: .06, cx: .18, ojo: 1, ag: .3, en: 1 }]],
  // «Ataca»: alza la zarpa del ala, la descarga cruzada por delante y ruge encima de lo que haya debajo. En el aire caen las garras de atrás
  'Angōs': [1.9, [.16, { cb: -.08, cp: .05, cx: .05, mb: .3, zu: .6, ag: .3, ga: .6, co: .5, cl: -.05 }], [.3, { cb: -.12, cp: .07, cx: .06, mb: .55, zu: 1, la: -.1, pe: -.1, ga: 1, co: .9, cl: -.09 }], [.42, { cb: .1, cp: -.08, cx: -.12, mb: 1, zf: 1, la: .12, pe: .14, ga: 1, co: 1, cl: .06 }], [.54, { cb: .1, cp: -.06, cx: -.06, mb: .6, zf: .8, la: .1, pe: .12, ag: .3, ga: .7, co: 1, cl: .1 }], [.74, { cb: .03, mb: .12, zf: .1, zu: .15, co: .6, ga: .2 }]],
  // «Escucha»: se queda quieto, levanta la cabeza y la ladea a un lado y a otro
  'Rȳbās': [2.8, [.18, { cb: -.08, cp: .02, cx: .1, pe: -.08, al: .1, ag: .12 }], [.34, { cb: -.08, cp: .03, cx: .12, cz: .42, cy: .3, cl: .05, pe: -.1, la: .05, al: .08, en: .25, ag: .15 }], [.52, { cb: -.08, cp: .03, cx: .12, cz: .4, cy: .28, cl: .05, pe: -.1, la: .05, en: .3, ag: .15 }], [.66, { cb: -.08, cp: .03, cx: .12, cz: -.36, cy: -.22, cl: -.05, pe: -.1, la: -.05, al: .08, en: -.2, ag: .15 }], [.84, { cb: -.07, cp: .03, cx: .1, cz: -.34, cy: -.2, cl: -.04 }]],
  // «Espera»: pisotea el sitio, se sienta y recoge la cola
  'Umbās': [3.2, [.16, { to: 1, cb: -.03, cx: .14, co: .3 }], [.34, { to: 1, ca: .1, cb: -.04, en: .3 }], [.52, { cx: .12, ca: .3, pe: -.14, cb: -.05, cp: .02, en: 1, ag: .35 }], [.86, { ca: .3, pe: -.14, cb: -.04, en: 1, ag: .35, ojo: .3 }]],
  // «Adelante»: se recoge sobre las patas y se estira entero hacia donde le mandan
  'Naejot': [1.9, [.26, { ag: .7, cb: -.1, cp: .07, pe: -.05, al: .2 }], [.5, { cb: .15, cp: -.14, cx: -.16, pe: .1, al: .5, co: .3, mb: .25 }], [.72, { cb: .13, cp: -.12, cx: -.12, pe: .08, al: .3 }]],
  // baja el hombro, tiende el ala y vuelve la cabeza para ver quién sube (o quién se va)
  monta: [2.3, [.2, { ag: 1, la: .16, cl: .2, cx: .12, cy: .45, pe: .06 }], [.7, { ag: 1.05, la: .17, cl: .22, cx: .16, cy: .5, cz: .12, pe: .06, ojo: .2, en: .3 }], [.86, { ag: .3, cb: -.05, cx: -.1, al: .14 }]],
  desmonta: [2.4, [.38 /* con peso: agacharse de golpe lanzaba hacia abajo a quien va encima */, { ag: 1.05, la: .17, pe: .08, cb: .04 }], [.62, { ag: 1.05, la: .17, cl: .18, cy: .45, cx: .1, pe: .07 }], [.84, { cl: .2, cy: .5, cx: .14, cz: -.14, en: .3 }]],
  // asienta el cuerpo después de tocar tierra: sacude cuello y alas
  asienta: [2.2, [.24, { al: .5, cb: -.06, co: .4, pe: .09, ag: .4 }], [.4, { al: .15, cz: .3, cl: .05, co: .6, la: .05, ag: .15 }], [.54, { al: .3, cz: -.3, cl: -.05, co: .6, la: -.05, pe: -.04 }], [.7, { cz: .18, co: .3, mb: .2 }]],
};
const S = k => k * k * (3 - 2 * k);
/** Avanza el gesto de `D` y devuelve cuánto se mueve cada parte ahora mismo. Al cambiar de orden a medias no hay tirón: cada parte llega con inercia. */
export function gestea(D, dt) {
  const v = D.gestoV ??= { ...NADA }, q = D.gestoQ; let m = NADA;
  if (q) { const [T, ...l] = GESTOS_DRAGON[q.n]; if (!(q.espera && q.t > T * .55)) q.t += dt; /* con alguien trepando aguanta agachado: levantar el ala ahora lo tiraría */ const u = q.t / T; if (u >= 1) D.gestoQ = null; else { const p = [[0, NADA], ...l, [1, NADA]]; let i = 0; while (i < p.length - 2 && u > p[i + 1][0]) i++; const k = S((u - p[i][0]) / (p[i + 1][0] - p[i][0])); m = {}; for (const c of K) { const a = p[i][1][c] ?? 0; m[c] = a + ((p[i + 1][1][c] ?? 0) - a) * k; } } }
  const w = 1 - Math.exp(-14 * dt); for (const c of K) v[c] += (m[c] - v[c]) * w; return v;
}
