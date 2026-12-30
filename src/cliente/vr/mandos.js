// Los Touch de Quest mandan lo mismo que el teclado: palanca a touchAxes, gatillos al ratón y botones a las acciones de siempre. Aquí no hay reglas de juego.
import { activa, ejecutaVirtual, nombreTecla, ponAlza, pulsaVirtual, raton, setTouchAxes } from '../nucleo/entrada.js';
import { rotula } from '../nucleo/mando.js'; import { ajustes } from '../nucleo/ajustes.js'; import { prefs } from './preferencias.js';
/** [mano, botón] → [acción, se mantiene]. d: la mano del arma; i: la otra. 7 es ≡; 8 y 9, la palanca empujada arriba o abajo. Ninguno se queda sin oficio en ningún estado. */
const PIE = { d0: ['golpe', true], d1: ['habilidad'], d3: ['dragon'], d4: ['saltar', true], d5: ['esquivar'], d8: ['tropa'], d9: ['agachar'], i0: ['guardia', true], i1: ['menu'], i3: ['correr', 'fijo'], i4: ['interactuar'], i5: ['montar'], i7: ['menu'] };
const AIRE = { ...PIE, d5: ['agachar', true], d8: ['alza'], d9: ['alza'], i0: ['correr', true], i3: ['esquivar'], i4: ['mapa'] }, SILLA = { ...AIRE, d5: ['montar'], i3: ['correr', 'fijo'], i4: ['interactuar'] };
const NOMBRE = { d0: 'Gatillo der.', d1: 'Agarre der.', d3: 'Pulsar palanca der.', d4: 'A', d5: 'B', d8: 'Palanca der. arriba', d9: 'Palanca der. abajo', i0: 'Gatillo izq.', i1: 'Agarre izq.', i3: 'Pulsar palanca izq.', i4: 'X', i5: 'Y' }, ZURDO = { d0: 'Gatillo izq.', d1: 'Agarre izq.', d3: 'Pulsar palanca izq.', d4: 'X', d5: 'Y', d8: 'Palanca izq. arriba', d9: 'Palanca izq. abajo', i0: 'Gatillo der.', i1: 'Agarre der.', i3: 'Pulsar palanca der.', i4: 'A', i5: 'B' };
const MENU = 'Menú de mano';
rotula.vr = (a, aire) => { const N = prefs.zurdo ? ZURDO : NOMBRE; if (a === 'andar') return prefs.zurdo ? 'Palanca der.' : 'Palanca izq.'; if (a === 'mirar') return prefs.zurdo ? 'Palanca izq.' : 'Palanca der.'; if (a === 'mantener') return 'Mantener ' + N.d0.toLowerCase(); if (['diario', 'consejo', 'recentrar', 'ajustes'].includes(a) || a === 'mapa' && aire !== true) return MENU; if (a === 'adelante') return NOMBRE.i0; const M = aire === 'silla' ? SILLA : aire ? AIRE : PIE; const de = T => N[Object.keys(T).find(k => T[k][0] === a)]; return de(M) ?? de(PIE) ?? nombreTecla(ajustes.teclas[a] ?? ''); };
const muerta = v => Math.abs(v) < .17 ? 0 : (v - Math.sign(v) * .17) / .83;
export class Mandos {
  /** alGirar(ángulo a la derecha), alMenu(); `agarre`: lo que las manos cogen de verdad */
  constructor(o) { Object.assign(this, o); this.antes = {}; this.usa = new Map(); this.fijo = false; this.giro = true; this.fuentes = {}; this.palanca = { x: 0, y: 0 }; }
  manda(a, si) { if (a === 'golpe') raton.izq = si; else if (a === 'guardia') raton.der = si; else pulsaVirtual(a, si); }
  lleva(a, si) { this.manda(a, si); if (si) ejecutaVirtual(a); }
  /** La guardia vale si la pide el gatillo o el brazo. */
  guarda(si) { this.para = si; this.manda('guardia', si || [...this.usa.values()].includes('guardia')); }
  suelta() { this.agarre?.sueltaTodo(); for (const a of this.usa.values()) this.manda(a, false); this.usa.clear(); if (this.fijo) this.manda('correr', false); this.fijo = false; setTouchAxes(0, 0); ponAlza(0); }
  vibra(mano, k, ms) { try { this.fuentes[mano]?.gamepad?.hapticActuators?.[0]?.pulse?.(k * Math.min(1, ajustes.vibracion / 100), ms); } catch { /* sin motor de vibración */ } }
  /** El botón de agarre, pulsado y soltado sin haber cogido nada. */
  toca(x) { if (x[0] === 'menu') this.alMenu(); else if (x[0] !== 'nada') ejecutaVirtual(x[0]); }
  /** estado: 'menu' | 'pie' | 'aire' | 'silla' | 'espera'. Devuelve lo que toca hacer con el menú. */
  lee(sesion, estado, dt) {
    const F = {}; for (const s of sesion.inputSources) if (s.gamepad && s.handedness !== 'none') F[(s.handedness === 'right') !== prefs.zurdo ? 'd' : 'i'] = s; this.fuentes = F; activa.mando = true; const M = estado === 'aire' ? AIRE : estado === 'silla' ? SILLA : PIE, juego = ['pie', 'aire', 'silla'].includes(estado), r = { clic: null, suelta: null, atras: false, centra: false, rueda: 0 };
    if (!juego && (this.usa.size || this.fijo)) this.suelta();
    for (const m of ['d', 'i']) { const g = F[m]?.gamepad; for (const b of [0, 1, 3, 4, 5, 7]) { const k = m + b, q = g?.buttons[b], si = !!q && (q.pressed || q.value > .55), era = !!this.antes[k]; if (si === era) continue; this.antes[k] = si;
      if (!juego) { if (b === 0 || b === 4) si ? r.clic = m : r.suelta = m; else if (si) { if (b === 3) r.centra = true; else r.atras = true; } continue; }
      if (b === 1) { if (si ? this.agarre?.coge(m, estado) : !this.agarre?.suelta(m)) continue; if (!si) { this.toca(M[k]); if (M[k][0] === 'menu') return r; continue; } }
      if (!si) { const a = this.usa.get(k); if (a) { this.manda(a, a === 'guardia' && this.para === true); this.usa.delete(k); } continue; }
      const x = M[k]; if (!x || x[0] === 'nada') continue; if (x[0] === 'menu') { this.alMenu(); return r; } if (x[1] === 'fijo') { this.fijo = !this.fijo; this.sosiego = 1.5; this.manda('correr', this.fijo); if (this.fijo) ejecutaVirtual('correr'); continue; } if (x[1]) { this.usa.set(k, x[0]); this.manda(x[0], true); } if (!['golpe', 'guardia'].includes(x[0])) ejecutaVirtual(x[0]); if (x[0] === 'golpe') this.vibra('d', .35, 40); } }
    const eje = (m, i) => { const a = F[m]?.gamepad?.axes; return a ? muerta(a[a.length > 2 ? i + 2 : i] ?? 0) : 0; }, x = eje('i', 0), y = eje('i', 1), cx = eje('d', 0), cy = eje('d', 1); this.palanca = { x, y };
    if (!juego) { this.giro = this.empuja = false; r.rueda = Math.abs(cy) > Math.abs(y) ? cy : y; return r; }
    // la palanca de la vista: a los lados gira; arriba y abajo, en el dragón, sube y baja con toda su medida, y a pie son dos botones más. Manda el eje que más se empuja, para no girar sin querer al subir.
    const alto = Math.abs(cy) > Math.abs(cx), alza = estado !== 'pie' && alto ? -cy * Math.abs(cy) ** .5 * (ajustes.invertirY ? -1 : 1) : 0; ponAlza(alza || (this.agarre?.guia.z ?? 0)); if (estado === 'pie' && alto && Math.abs(cy) > .75) { if (this.empuja) { this.empuja = false; ejecutaVirtual(PIE[cy < 0 ? 'd8' : 'd9'][0]); this.vibra('d', .3, 30); } } else if (Math.abs(cy) < .3) this.empuja = true; const gx = alto ? 0 : cx;
    if (this.fijo) this.sosiego = Math.hypot(x, y) < .1 ? this.sosiego - dt : .2; /* se puede pulsar antes de empujar */ if (this.fijo && this.sosiego <= 0) { this.fijo = false; this.manda('correr', [...this.usa.values()].includes('correr')); } { const g = this.agarre?.guia; setTouchAxes(x || (g?.x ?? 0), y || (g?.y ?? 0)); }
    if (prefs.giro === 'suave') { if (gx) this.alGirar(gx * Math.abs(gx) * 1.9 * dt); } else if (Math.abs(gx) > .6) { if (this.giro) { this.giro = false; this.alGirar(Math.sign(gx) * Math.PI / 6); } } else if (Math.abs(cx) < .25) this.giro = true; return r;
  }
}
