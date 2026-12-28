// Mandos táctiles: joystick a la izquierda, cámara arrastrando cualquier hueco libre y botones según lo que tengas entre manos.
// Cada dedo es suyo: el puntero se captura al tocar y se suelta al levantar, al cancelar el sistema o al girar el teléfono.
import { pulsaVirtual, ejecutaVirtual, raton, activa, setTouchAxes } from './entrada.js';
import { ajustes, alCambiar } from './ajustes.js';
import '../estilos/tactil.css';

const coarse = () => matchMedia('(pointer: coarse)').matches;
/** [texto, acción, clase, se mantiene]. `golpe` y `guardia` son los dos botones del ratón. */
const ESQUEMAS = {
  foot: [['Usar', 'interactuar', 'principal'], ['Correr', 'correr', '', true], ['Saltar', 'saltar', ''], ['Atacar', 'golpe', '', true]],
  fight: [['Atacar', 'golpe', 'principal', true], ['Bloquear', 'guardia', '', true], ['Esquivar', 'esquivar', ''], ['Habilidad', 'habilidad', '']],
  command: [['Señalar', 'golpe', 'principal', true], ['Escolta', 'tropa', ''], ['Esquivar', 'esquivar', ''], ['Correr', 'correr', '', true]],
  ride: [['Dracarys', 'golpe', 'principal', true], ['Subir', 'saltar', '', true], ['Bajar', 'agachar', '', true], ['Habilidad', 'habilidad', ''], ['Aterrizar', 'interactuar', '']],
  dragon: [['Dracarys', 'golpe', 'principal', true], ['Subir', 'saltar', '', true], ['Bajar', 'agachar', '', true], ['Impulso', 'correr', '', true], ['Frenar', 'interactuar', '', true]],
  // En el mapa entero: el dragón posado y quien se ha bajado de la silla.
  posado: [['Despegar', 'saltar', 'principal', true], ['Dracarys', 'golpe', '', true], ['Entrar', 'interactuar', '']],
  campo: [['Entrar', 'interactuar', 'principal'], ['Correr', 'correr', '', true]],
  // El barco aún no existe en el juego: el esquema queda listo y nadie lo activa todavía.
  boat: [['Abordar', 'interactuar', 'principal'], ['Remar', 'correr', '', true], ['Virar', 'esquivar', ''], ['Ancla', 'agachar', '']],
};
const LADO = { foot: [['Órdenes', 'dragon', 'jinete'], ['Volar', 'montar', ''], ['Mapa', 'mapa', '']], fight: [], command: [], ride: [], dragon: [['Aterrizar', 'montar', '']], posado: [['Bajar', 'montar', '']], campo: [['Montar', 'montar', '']], boat: [['Mapa', 'mapa', '']] };
const RADIO = 46;
export function instalaTactil(raiz, contexto) {
  if (!coarse()) return () => {};
  const crea = (tag, clase, texto) => { const n = document.createElement(tag); n.className = clase; if (texto) n.textContent = texto; return n; };
  const root = crea('div', 'controles-tactiles'), stick = crea('div', 'palanca'), knob = crea('i', 'pomo'), actions = crea('div', 'acciones'), lado = crea('div', 'acciones-lado'), menu = crea('button', 'menu-tactil');
  root.setAttribute('role', 'group'); root.setAttribute('aria-label', 'Controles táctiles'); stick.setAttribute('aria-label', 'Moverse'); menu.type = 'button'; menu.setAttribute('aria-label', 'Pausa'); menu.append(crea('i', ''), crea('i', '')); stick.append(knob); root.append(stick, actions, lado, menu); raiz.append(root);
  const viste = () => { root.style.setProperty('--tam', ajustes.dedosTam / 100); root.style.setProperty('--ver', ajustes.dedosVer / 100); document.documentElement.classList.toggle('zurdo', ajustes.dedosZurdo); }; viste();
  const suelta = new Set(), oye = (n, t, f, o) => { n.addEventListener(t, f, o); return () => n.removeEventListener(t, f, o); }, fuera = [];
  const manda = (a, on) => { if (a === 'golpe') raton.izq = on; else if (a === 'guardia') raton.der = on; else pulsaVirtual(a, on); };
  /** Un gesto = un dedo. Devuelve cómo soltarlo a la fuerza. */
  const gesto = (n, { baja, mueve, sube }) => {
    let id = null; const fin = e => { if (id === null || (e && e.pointerId !== id)) return; const q = id; id = null; try { n.releasePointerCapture(q); } catch { /* ya suelto */ } sube?.(); };
    fuera.push(oye(n, 'pointerdown', e => { if (id !== null || (e.pointerType === 'mouse' && !n.matches('button,.palanca'))) return; e.preventDefault(); e.stopPropagation(); id = e.pointerId; try { n.setPointerCapture(id); } catch { /* puntero ya ido */ } baja?.(e); }), oye(n, 'pointermove', e => { if (e.pointerId === id) mueve?.(e); }));
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) fuera.push(oye(n, t, fin)); suelta.add(fin); return fin;
  };
  // --- palanca
  let c = null; const lleva = e => { const x = e.clientX - c.x, y = e.clientY - c.y, l = Math.hypot(x, y), k = l > RADIO ? RADIO / l : 1, m = Math.min(1, l / RADIO), q = m < .14 ? 0 : (m - .14) / .86 / (m || 1); setTouchAxes(x * k / RADIO * q, y * k / RADIO * q); knob.style.transform = `translate(${x * k}px,${y * k}px)`; };
  gesto(stick, { baja: e => { const r = stick.getBoundingClientRect(); c = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; stick.classList.add('viva'); lleva(e); }, mueve: lleva, sube: () => { setTouchAxes(0, 0); knob.style.transform = ''; stick.classList.remove('viva'); } });
  // --- cámara: todo el lienzo que no tape un mando
  const lienzo = document.getElementById('lienzo'); if (lienzo) { let u = null; lienzo.style.touchAction = 'none'; gesto(lienzo, { baja: e => { u = { x: e.clientX, y: e.clientY }; }, mueve: e => { if (activa.juego) { raton.x += (e.clientX - u.x) * 1.5; raton.y += (e.clientY - u.y) * 1.5; } u = { x: e.clientX, y: e.clientY }; }, sube: () => { u = null; } }); fuera.push(oye(lienzo, 'touchstart', e => e.preventDefault(), { passive: false })); }
  fuera.push(alCambiar(viste), oye(menu, 'click', () => ejecutaVirtual('escape')));
  // --- botones
  const boton = ([t, a, clase, mantiene]) => { const b = crea('button', clase, t); b.type = 'button'; b.dataset.action = a; const f = gesto(b, { baja: () => { b.classList.add('pulsado'); if (a === 'correr') ejecutaVirtual(a); if (mantiene) manda(a, true); else ejecutaVirtual(a); }, sube: () => { b.classList.remove('pulsado'); if (mantiene) manda(a, false); } }); b.libera = () => f(); return b; };
  let mode = 'foot', fijo = false, visto = '';
  const pinta = () => { const jin = !!contexto?.()?.jinete, k = mode + jin; if (k === visto) return; visto = k; for (const b of root.querySelectorAll('.acciones button,.acciones-lado button')) { b.libera(); suelta.delete(b.libera); } root.dataset.modo = mode; actions.replaceChildren(...ESQUEMAS[mode].map(boton)); lado.replaceChildren(...LADO[mode].filter(x => x[2] !== 'jinete' || jin).map(boton)); };
  const setMode = m => { fijo = m === 'dragon' || m === 'boat' || m === 'posado' || m === 'campo'; mode = ESQUEMAS[m] ? m : 'foot'; pinta(); };
  // El contexto cambia pocas veces por minuto: se mira cuatro veces por segundo y solo se redibuja si cambia.
  const todo = () => { for (const f of suelta) f(); };
  const mira = () => { const x = contexto?.(); if (activa.juego === root.classList.contains('oculto')) { root.classList.toggle('oculto', !activa.juego); todo(); } if (!fijo && x?.modo) mode = x.modo; pinta(); }, reloj = setInterval(mira, 250); mira();
  let orienta = innerWidth > innerHeight;
  fuera.push(oye(window, 'resize', () => { const o = innerWidth > innerHeight; if (o !== orienta) { orienta = o; todo(); } }), oye(window, 'blur', todo), oye(document, 'visibilitychange', () => document.hidden && todo()), oye(root, 'contextmenu', e => e.preventDefault()));
  const cleanup = () => { clearInterval(reloj); todo(); for (const f of fuera) f(); if (lienzo) lienzo.style.touchAction = ''; root.remove(); };
  cleanup.setMode = setMode; cleanup.getMode = () => mode; return cleanup;
}
