// Los Touch de Quest mandan lo mismo que el teclado: palanca a touchAxes, gatillos al ratón y botones a las acciones de siempre. Aquí no hay reglas de juego.
import { activa, ejecutaVirtual, nombreTecla, ponAlza, pulsaVirtual, raton, setTouchAxes } from '../nucleo/entrada.js';
import { rotula } from '../nucleo/mando.js'; import { ajustes } from '../nucleo/ajustes.js'; import { prefs } from './preferencias.js';
/** [mano, botón] → [acción, se mantiene, lo que hace mantenido]. d: la mano del arma; i: la otra. 7 es ≡, que el navegador de Quest suele quedarse para sí: por eso el menú va en Y. 8 y 9, la palanca empujada arriba o abajo.
 * Los agarres solo agarran: quien sostiene un mando ya va apretándolos, y si además abrieran algo saltaría sin querer a cada rato. */
const PIE = { d0: ['golpe', true], d3: ['dragon', 'largo', 'habilidad'], d7: ['menu'], d4: ['saltar', true], d5: ['esquivar'], d8: ['tropa'], d9: ['agachar'], i0: ['guardia', true], i3: ['correr', 'fijo'], i4: ['interactuar', 'largo', 'arma'], i5: ['menu', 'largo', 'montar'], i7: ['menu'] };
const AIRE = { ...PIE, d5: ['agachar', true], d8: ['alza'], d9: ['alza'], i0: ['correr', true], i3: ['esquivar'], i4: ['mapa'] }, SILLA = { ...AIRE, d5: ['montar'], i3: ['correr', 'fijo'], i4: ['interactuar'] };
const NOMBRE = { d0: 'Gatillo der.', d1: 'Agarre der.', d3: 'Pulsar palanca der.', d4: 'A', d5: 'B', d8: 'Palanca der. arriba', d9: 'Palanca der. abajo', i0: 'Gatillo izq.', i1: 'Agarre izq.', i3: 'Pulsar palanca izq.', i4: 'X', i5: 'Y' }, ZURDO = { d0: 'Gatillo izq.', d1: 'Agarre izq.', d3: 'Pulsar palanca izq.', d4: 'X', d5: 'Y', d8: 'Palanca izq. arriba', d9: 'Palanca izq. abajo', i0: 'Gatillo der.', i1: 'Agarre der.', i3: 'Pulsar palanca der.', i4: 'A', i5: 'B' };
const MENU = 'Menú de mano', LARGO = .42;
rotula.vr = (a, aire) => { const N = prefs.zurdo ? ZURDO : NOMBRE; if (a === 'andar') return prefs.zurdo ? 'Palanca der.' : 'Palanca izq.'; if (a === 'mirar') return prefs.zurdo ? 'Palanca izq.' : 'Palanca der.'; if (a === 'mantener') return 'Mantener ' + N.d0.toLowerCase(); if (['diario', 'consejo', 'acciones', 'recentrar', 'ajustes'].includes(a) || a === 'mapa' && aire !== true) return MENU; if (a === 'adelante') return NOMBRE.i0; const M = aire === 'silla' ? SILLA : aire ? AIRE : PIE; const de = T => { const K = Object.keys(T).filter(k => N[k]), k = K.find(k => T[k][0] === a), l = k ?? K.find(k => T[k][2] === a); return k ? N[k] : l && 'Mantener ' + (/^[ABXY]$/.test(N[l]) ? N[l] : N[l].replace('Pulsar p', 'p')); }; return de(M) ?? de(PIE) ?? nombreTecla(ajustes.teclas[a] ?? ''); };
/** Zona muerta redonda: la palanca suelta no arrastra a nadie y las diagonales no se pegan a los ejes. */
const redonda = (x, y) => { const l = Math.hypot(x, y); if (l < .15) return [0, 0]; const k = Math.min(1, (l - .15) / .8) / l; return [x * k, y * k]; };
/** Gatillo y agarre van de 0 a 1: hay que pasar de la mitad para que cuenten y aflojar de verdad para que suelten. Quest da `pressed` con solo rozarlos. */
const hundido = (q, b, era) => !q ? false : b > 1 ? q.pressed || q.value > .5 : q.value > (era ? .3 : .6);
export class Mandos {
  /** alGirar(ángulo a la derecha), alMenu(); `agarre`: lo que las manos cogen de verdad */
  constructor(o) { Object.assign(this, o); this.antes = {}; this.usa = new Map(); this.lar = new Map(); this.sin = 0; this.fijo = false; this.giro = true; this.fuentes = {}; this.palanca = { x: 0, y: 0 }; }
  manda(a, si) { if (a === 'golpe') raton.izq = si; else if (a === 'guardia') raton.der = si; else pulsaVirtual(a, si); }
  lleva(a, si) { this.manda(a, si); if (si) ejecutaVirtual(a); }
  /** La guardia vale si la pide el gatillo o el brazo. */
  guarda(si) { this.para = si; this.manda('guardia', si || [...this.usa.values()].includes('guardia')); }
  suelta() { this.agarre?.sueltaTodo(); this.lar.clear(); for (const a of this.usa.values()) this.manda(a, false); this.usa.clear(); if (this.fijo) this.manda('correr', false); this.fijo = false; setTouchAxes(0, 0); ponAlza(0); }
  vibra(mano, k, ms) { try { this.fuentes[mano]?.gamepad?.hapticActuators?.[0]?.pulse?.(k * Math.min(1, ajustes.vibracion / 100), ms); } catch { /* sin motor de vibración */ } }
  /** Un mando por mano. Si a la vez llega la mano desnuda, manda quien tenga palanca. */
  reparte(sesion) { const F = {}; for (const s of sesion.inputSources) { if (!s.gamepad || !['left', 'right'].includes(s.handedness)) continue; const m = (s.handedness === 'right') !== prefs.zurdo ? 'd' : 'i'; if (!F[m] || F[m].hand && !s.hand) F[m] = s; } return F; }
  /** estado: 'menu' | 'pie' | 'aire' | 'silla' | 'espera'. Devuelve lo que toca hacer con el menú. */
  lee(sesion, estado, dt) {
    const F = this.reparte(sesion); this.fuentes = F; this.sin = F.d && !F.d.hand || F.i && !F.i.hand ? 0 : this.sin + dt; activa.mando = true; const M = estado === 'aire' ? AIRE : estado === 'silla' ? SILLA : PIE, juego = ['pie', 'aire', 'silla'].includes(estado), r = { clic: null, suelta: null, atras: false, centra: false, rueda: 0 };
    if (!juego && (this.usa.size || this.lar.size || this.fijo)) this.suelta();
    // con el menú del visor delante, los mandos son suyos: se suelta todo y, al volver, lo que siga apretado no cuenta como pulsado
    if (sesion.visibilityState && sesion.visibilityState !== 'visible') { this.suelta(); for (const m of ['d', 'i']) for (const b of [0, 1, 3, 4, 5, 7]) this.antes[m + b] = hundido(F[m]?.gamepad?.buttons[b], b, false); return r; }
    for (const m of ['d', 'i']) { const g = F[m]?.gamepad; for (const b of [0, 1, 3, 4, 5, 7]) { const k = m + b, q = g?.buttons[b], era = !!this.antes[k], si = hundido(q, b, era); if (si && this.lar.has(k)) { const t = this.lar.get(k) + dt; if (t >= LARGO) { this.lar.delete(k); this.vibra(m, .45, 35); ejecutaVirtual(M[k][2]); } else this.lar.set(k, t); } if (si === era) continue; this.antes[k] = si;
      if (!juego) { if (b === 0 || b === 4) si ? r.clic = m : r.suelta = m; else if (si) { if (b === 3) r.centra = true; else r.atras = true; } continue; }
      if (b === 1) { if (si) this.agarre?.coge(m, estado); else this.agarre?.suelta(m); continue; }
      if (!si) { if (this.lar.delete(k) && g) { const a = M[k][0]; if (a === 'menu') { this.alMenu(); return r; } ejecutaVirtual(a); continue; } const a = this.usa.get(k); if (a) { this.manda(a, a === 'guardia' && this.para === true); this.usa.delete(k); } continue; }
      const x = M[k]; if (!x) continue; if (x[1] === 'largo') { this.lar.set(k, 0); continue; } if (x[0] === 'menu') { this.alMenu(); return r; } if (x[1] === 'fijo') { this.fijo = !this.fijo; this.sosiego = 1.5; this.manda('correr', this.fijo); if (this.fijo) ejecutaVirtual('correr'); continue; } if (x[1]) { this.usa.set(k, x[0]); this.manda(x[0], true); } if (!['golpe', 'guardia'].includes(x[0])) ejecutaVirtual(x[0]); if (x[0] === 'golpe') this.vibra('d', .35, 40); } }
    const eje = m => { const a = F[m]?.gamepad?.axes ?? []; return a.length > 3 ? redonda(a[2] || 0, a[3] || 0) : redonda(a[0] || 0, a[1] || 0); }, [x, y] = eje('i'), [cx, cy] = eje('d'); this.palanca = { x, y };
    if (!juego) { this.giro = this.empuja = false; r.rueda = Math.abs(cy) > Math.abs(y) ? cy : y; return r; }
    // la palanca de la vista: a los lados gira; arriba y abajo, en el dragón, sube y baja con toda su medida, y a pie son dos botones más. Manda el eje que más se empuja, para no girar sin querer al subir.
    const alto = Math.abs(cy) > Math.abs(cx), alza = estado !== 'pie' && alto ? -cy * Math.abs(cy) ** .5 * (ajustes.invertirY ? -1 : 1) : 0; ponAlza(alza || (this.agarre?.guia.z ?? 0)); if (estado === 'pie' && alto && Math.abs(cy) > .75) { if (this.empuja) { this.empuja = false; ejecutaVirtual(PIE[cy < 0 ? 'd8' : 'd9'][0]); this.vibra('d', .3, 30); } } else if (Math.abs(cy) < .3) this.empuja = true; const gx = alto ? 0 : cx;
    if (this.fijo) this.sosiego = Math.hypot(x, y) < .1 ? this.sosiego - dt : .2; /* se puede pulsar antes de empujar */ if (this.fijo && this.sosiego <= 0) { this.fijo = false; this.manda('correr', [...this.usa.values()].includes('correr')); } { const g = this.agarre?.guia; setTouchAxes(x || (g?.x ?? 0), y || (g?.y ?? 0)); }
    if (prefs.giro === 'suave') { if (gx) this.alGirar(gx * Math.abs(gx) * 1.9 * dt); } else if (Math.abs(gx) > .6) { if (this.giro) { this.giro = false; this.alGirar(Math.sign(gx) * Math.PI / 6); } } else if (Math.abs(cx) < .25) this.giro = true; return r;
  }
}
