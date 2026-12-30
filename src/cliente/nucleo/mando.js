// Mando de consola en PC. Palanca a touchAxes, cámara al ratón y botones a las acciones de siempre. No hay un segundo sistema de entrada.
import { activa, ejecutaVirtual, nombreTecla, pulsaVirtual, raton, setTouchAxes } from './entrada.js';
import { ajustes } from './ajustes.js';
import { visor } from '../vr/visor.js'; import { arriba } from '../pantallas/ui.js';
/** Botón del mando estándar → [acción, se mantiene]. `golpe` y `guardia` son los botones del ratón. */
const PIE = { 0: ['saltar', true], 1: ['esquivar'], 2: ['interactuar'], 3: ['montar'], 4: ['tropa'], 5: ['habilidad'], 6: ['guardia', true], 7: ['golpe', true], 8: ['mapa'], 9: ['escape'], 10: ['correr', true], 11: ['recentrar', true], 12: ['dragon'], 13: ['diario'], 14: ['consejo'], 15: ['agachar'] };
const AIRE = { ...PIE, 1: ['agachar', true], 4: ['correr', true], 10: ['esquivar'], 15: ['ajustes'] }, SILLA = { ...AIRE, 1: ['montar'], 10: ['correr', true] };
const BOTON = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Vista', 'Menú', 'L3', 'R3', 'Cruz arriba', 'Cruz abajo', 'Cruz izq.', 'Cruz der.'];
/** Cómo se llama en pantalla lo que hay que pulsar: tecla, o botón si se está jugando con mando. `aire`: a lomos de un dragón. En VR lo dice `rotula.vr`. */
export const rotula = { vr: null };
export function rotulo(a, aire) { if (rotula.vr && visor.dentro) return rotula.vr(a, aire); if (!activa.mando) return { andar: ['adelante', 'izquierda', 'atras', 'derecha'].map(x => nombreTecla(ajustes.teclas[x])).join(' '), golpe: 'Clic', guardia: 'Clic derecho', mirar: 'Ratón', mantener: 'Mantener' }[a] ?? nombreTecla(ajustes.teclas[a]); if (a === 'andar') return 'Palanca izq.'; if (a === 'mirar') return 'Palanca der.'; if (a === 'mantener') return 'Mantener RT'; const M = aire === 'silla' ? SILLA : aire ? AIRE : PIE; return BOTON[Object.keys(M).find(i => M[i][0] === a)] ?? nombreTecla(ajustes.teclas[a]); }
export function instalaMando(volando) {
  const antes = new Map(), usa = new Set(); let movia = false, t0 = 0, vivo = false; const manda = (a, si) => { if (a === 'golpe') raton.izq = si; else if (a === 'guardia') raton.der = si; else pulsaVirtual(a, si); si ? usa.add(a) : usa.delete(a); }, muerta = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
  const foco = d => { const l = [...(arriba()?.nodo ?? document.getElementById('ui')).querySelectorAll('button:not([disabled]),input,select,[tabindex="0"]')].filter(x => x.offsetParent && !x.closest('[inert]')); if (!l.length) return; const i = l.indexOf(document.activeElement); l[(i + d + l.length) % l.length].focus(); };
  const menu = b => { if (b === 0) document.activeElement?.click?.(); else if (b === 1 || b === 9) ejecutaVirtual('escape'); else if (b === 12 || b === 14) foco(-1); else if (b === 13 || b === 15) foco(1); };
  const bucle = t => {
    const g = [...navigator.getGamepads()].find(x => x?.connected && x.mapping === 'standard') ?? [...navigator.getGamepads()].find(x => x?.connected); if (!g) { vivo = false; for (const a of [...usa]) manda(a, false); if (movia) setTouchAxes(0, 0); movia = false; return; } requestAnimationFrame(bucle); const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    const juego = activa.juego, v = volando(), M = v === 'silla' ? SILLA : v ? AIRE : PIE; if (!juego && usa.size) for (const a of [...usa]) manda(a, false);
    g.buttons.forEach((b, i) => { const si = b.pressed || b.value > .4, era = antes.get(i); if (si === !!era?.si) return; antes.set(i, { si, a: si ? M[i] : null }); if (si) activa.mando = true; if (!juego) { if (si) menu(i); return; } if (si) { const x = M[i]; if (!x) return; if (x[1]) manda(x[0], true); if (!['golpe', 'guardia'].includes(x[0])) ejecutaVirtual(x[0]); } else if (era?.a?.[1]) manda(era.a[0], false); });
    const x = muerta(g.axes[0] ?? 0), y = muerta(g.axes[1] ?? 0), cx = muerta(g.axes[2] ?? 0), cy = muerta(g.axes[3] ?? 0); if (x || y || cx || cy) activa.mando = true; if (juego) { if (x || y || movia) setTouchAxes(x, y); movia = !!(x || y); raton.x += cx * Math.abs(cx) * 1300 * dt; raton.y += cy * Math.abs(cy) * 900 * dt; } else movia = false;
  };
  const arranca = () => { if (!vivo) { vivo = true; t0 = performance.now(); requestAnimationFrame(bucle); } }; addEventListener('gamepadconnected', arranca); if ([...(navigator.getGamepads?.() ?? [])].some(Boolean)) arranca();
}
