// Teclado y ratón, siempre a través de acciones reasignables.
import { ajustes } from './ajustes.js';
const puls = new Set(), virtual = new Set(); let captura = null;
/** Palancas: `x` e `y` mueven; `alza` sube y baja en vuelo, con toda su medida. */
export const touchAxes = { x: 0, y: 0, alza: 0 };
export const ponAlza = v => { touchAxes.alza = Math.max(-1, Math.min(1, Number(v) || 0)); };
export const setTouchAxes = (x, y) => { touchAxes.x = Math.max(-1, Math.min(1, Number(x) || 0)); touchAxes.y = Math.max(-1, Math.min(1, Number(y) || 0)); };
export const pulsaVirtual = (a, on) => { if (on) virtual.add(a); else virtual.delete(a); };
export const ejecutaVirtual = a => { for (const f of oyen) f(a, { preventDefault() {}, virtual: true }); };
export const raton = { x: 0, y: 0, rueda: 0, fijado: false, arrastra: false, der: false, _i: false, toque: false,
  /** `toque` recuerda un clic que empezó y acabó entre dos cuadros: en un equipo lento también cuenta. */
  get izq() { return this._i; }, set izq(v) { if (v && !this._i) this.toque = true; this._i = !!v; } };
/** `mando` y `dedos`: con qué se está jugando ahora mismo, para nombrar bien los botones. */
export const activa = { juego: false, mando: false, dedos: false };
/** Las pruebas de servidor cargan este archivo sin navegador: allí no hay a quién escuchar. */
const oye = (t, f, o) => globalThis.addEventListener?.(t, f, o);
for (const t of ['keydown', 'mousedown']) oye(t, e => { if (e.isTrusted || t === 'keydown') activa.mando = false; }, true);
const accion = c => Object.keys(ajustes.teclas).find(a => ajustes.teclas[a] === c);
const oyen = new Set(); export const alPulsar = f => { oyen.add(f); return () => oyen.delete(f); };
const escribe = e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
oye('keydown', e => {
  if (captura) { e.preventDefault(); e.stopPropagation(); const f = captura; captura = null; f(e.code); return; }
  if (escribe(e) && e.code !== 'Escape') return; const a = accion(e.code);
  if (activa.juego && a) { e.preventDefault(); puls.add(a); } if (e.repeat) return;
  for (const f of oyen) f(e.code === 'Escape' ? 'escape' : a, e);
}, true);
oye('keyup', e => { const a = accion(e.code); if (a) puls.delete(a); });
export const suelta = () => { puls.clear(); virtual.clear(); setTouchAxes(0, 0); ponAlza(0); raton.x = raton.y = raton.rueda = 0; raton.arrastra = raton.izq = raton.der = raton.toque = false; };
oye('blur', suelta);
export const pulsada = a => puls.has(a) || virtual.has(a);
/** Espera la próxima tecla (para reasignar). */
export const capta = f => { captura = f; }; export const cancelaCapta = () => { captura = null; };
export function enlazaRaton(lienzo, alSoltar) {
  let adrede = false;
  addEventListener('mousemove', e => { if (activa.juego && (raton.fijado || raton.arrastra)) { raton.x += e.movementX; raton.y += e.movementY; } });
  lienzo.addEventListener('mousedown', e => { if (!activa.juego) return; raton.arrastra = true; if (!raton.fijado) { fija(); if (!raton.sinFijar) return; } if (e.button === 0) raton.izq = true; if (e.button === 2) raton.der = true; }); addEventListener('mouseup', e => { raton.arrastra = false; if (e.button === 0) raton.izq = false; if (e.button === 2) raton.der = false; });
  lienzo.addEventListener('wheel', e => { if (activa.juego) { raton.rueda += Math.sign(e.deltaY); e.preventDefault(); } }, { passive: false }); lienzo.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('pointerlockchange', () => { const f = document.pointerLockElement === lienzo; if (raton.fijado && !f && !adrede && activa.juego) alSoltar(); raton.fijado = f; adrede = false; if (f && !activa.juego) { adrede = true; document.exitPointerLock(); } /* la captura llegó tarde, con un menú ya abierto: sin esto no habría cursor */ });
  const falla = () => { raton.sinFijar = true; }, fija = () => { if (activa.dedos) return; /* con el dedo no hay puntero que capturar */ try { lienzo.requestPointerLock()?.catch?.(falla); } catch { falla(); /* sin ratón capturable: se gira arrastrando */ } };
  return { fija, libera() { if (raton.fijado) { adrede = true; document.exitPointerLock(); } } };
}
const N = { Space: 'Espacio', ShiftLeft: 'Mayús izq.', ShiftRight: 'Mayús der.', ControlLeft: 'Ctrl izq.', ControlRight: 'Ctrl der.', AltLeft: 'Alt', AltRight: 'Alt Gr', Tab: 'Tabulador', Enter: 'Intro', ArrowUp: 'Flecha arriba', ArrowDown: 'Flecha abajo', ArrowLeft: 'Flecha izq.', ArrowRight: 'Flecha der.', Backspace: 'Retroceso', Semicolon: 'Ñ', CapsLock: 'Bloq Mayús', Comma: 'Coma', Period: 'Punto', Slash: 'Guion', Backquote: 'º' };
export const nombreTecla = c => N[c] ?? c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
