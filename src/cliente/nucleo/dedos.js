// Jugar con los dedos. Hace lo mismo que el teclado, el mando y los Touch de Quest, por la misma puerta: la palanca va a touchAxes, la cámara al ratón y los botones a las acciones de siempre.
// Cada dedo es suyo: el puntero se captura al tocar y se suelta al levantar, si el sistema lo cancela o si se gira el teléfono.
import { activa, ejecutaVirtual, pulsaVirtual, raton, setTouchAxes } from './entrada.js';
import { ajustes, alCambiar } from './ajustes.js';
import { MOVIL } from '../../mundo/recorte.js';
import '../estilos/dedos.css';

const T = {
  espada: 'M20 4 9 15M6 12l6 6M9 15l-5 5', escudo: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z', salta: 'M12 17V5M7 10l5-5 5 5M5 21h14', baja: 'M12 4v11M7 10l5 5 5-5M5 20h14', esquiva: 'M4 18c2-8 8-11 15-9M14 4l5 5-5 5',
  estrella: 'M12 3l2.600 6 6.400.600-4.900 4.200 1.500 6.200L12 16.700 6.400 20l1.500-6.200L3 9.600 9.400 9z', llama: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.500-6.500 1.500 1 2 2.500 2 4C12.500 9 12.800 6 12 3z', ojo: 'M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7S5 17 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  arco: 'M7 3c9 3 9 15 0 18M7 3v18M3 12h17M16.500 8.500 20 12l-3.500 3.500', jabalina: 'M4 20 17 7M15 4l5 0 0 5-4-.5z',
  bandera: 'M6 21V3M6 4h12l-3 4 3 4H6', mapa: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15', diario: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 9h6M9 13h6', ordenes: 'M4 5h16v10H11l-5 5v-5H4z', dragon: 'M2 6c4 0 7 2 9 5 .5-3 3-6 7-7l-1 3 4 0-3 2c3 0 5 2 4 5-2-2-4-2-6 0 1 3-1 6-5 8 1-3 1-5 0-7-3 1-5 0-6-3 2 1 3 1 4 0C7 9 5 7 2 6z',
  caballo: 'M8 21c0-4 1-6 3-8-2 0-4 1-6 1l-1-3 6-6 1-3 2 2c5 1 7 5 7 10v7M11 8h.01',
  corona: 'M4 18h16M4 18 3 8l5 4 4-7 4 7 5-4-1 10',
  escalon: 'M4 20h5v-5h5v-5h6M12 3v5M9.500 5.500 12 8l2.500-2.500',
  mano: 'M7 13V7a1.500 1.500 0 0 1 3 0v4V4.500a1.500 1.500 0 0 1 3 0V11 5.500a1.500 1.500 0 0 1 3 0V12 8.500a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6c-3 0-4.500-1.500-6-4l-3-4.500c1-1.500 2.500-1 3 .500z', pausa: 'M8 5v14M16 5v14',
};
/** [sitio, texto, acción, trazo, se mantiene]. `golpe` y `guardia` son los dos botones del ratón. El sitio no cambia de un modo a otro: el pulgar se lo aprende una vez. */
const A = {
  pie: [[1, 'Atacar', 'golpe', 'espada', true], [2, 'Bloquear', 'guardia', 'escudo', true], [3, 'Esquivar', 'esquivar', 'esquiva'], [4, 'Saltar', 'saltar', 'salta', true], [5, 'Habilidad', 'habilidad', 'estrella'], [6, 'Agachar', 'agachar', 'baja']],
  tiro: [[1, 'Disparar', 'golpe', 'arco', true], [2, 'Apuntar', 'guardia', 'ojo', true], [3, 'Esquivar', 'esquivar', 'esquiva'], [4, 'Saltar', 'saltar', 'salta', true], [5, 'Habilidad', 'habilidad', 'estrella'], [6, 'Agachar', 'agachar', 'baja']],
  mando: [[1, 'Señalar', 'golpe', 'espada', true], [2, 'Bloquear', 'guardia', 'escudo', true], [3, 'Esquivar', 'esquivar', 'esquiva'], [4, 'Saltar', 'saltar', 'salta', true], [5, 'Habilidad', 'habilidad', 'estrella'], [6, 'Agachar', 'agachar', 'baja']],
  aire: [[1, 'Dracarys', 'golpe', 'llama', true], [2, 'Bajar', 'agachar', 'baja', true], [3, 'Quiebro', 'esquivar', 'esquiva'], [4, 'Subir', 'saltar', 'salta', true], [5, 'Habilidad', 'habilidad', 'estrella'], [6, 'Mirar', 'guardia', 'ojo', true]],
  silla: [[1, 'Dracarys', 'golpe', 'llama', true], [4, 'Despegar', 'saltar', 'salta', true]],
  agua: [[2, 'Bucear', 'agachar', 'baja', true], [4, 'Subir', 'saltar', 'salta', true]],
  claro: [], barco: [[1, 'Andanada', 'golpe', 'arco', true]], caballo: [[4, 'Saltar', 'saltar', 'salta', true]],
};
const LADO = {
  pie: [['Volar', 'montar', 'dragon', x => !x.dentro && x.jinete], ['Caballo', 'caballo', 'caballo', x => !x.dentro && !x.mima], ['Acariciar', 'acariciar', 'mano', x => x.mima], ['Volar', 'dragon', 'dragon', x => !x.dentro && !x.jinete], ['Órdenes', 'dragon', 'ordenes', x => x.jinete && !x.dentro], ['Escolta', 'tropa', 'bandera', x => x.tropa], ['Arma', 'arma', 'jabalina', x => x.arma], ['Mapa', 'mapa', 'mapa'], ['Diario', 'diario', 'diario'], ['Acciones', 'acciones', 'corona']],
  aire: [['Aterrizar', 'montar', 'dragon'], ['Órdenes', 'dragon', 'ordenes'], ['Mapa', 'mapa', 'mapa'], ['Acciones', 'acciones', 'corona']],
  silla: [['Bajarse', 'montar', 'dragon'], ['Órdenes', 'dragon', 'ordenes'], ['Mapa', 'mapa', 'mapa'], ['Acciones', 'acciones', 'corona']],
  claro: [['Montar', 'montar', 'dragon', x => x.cerca], ['Acariciar', 'acariciar', 'mano', x => x.cerca], ['Caballo', 'caballo', 'caballo', x => !x.cerca], ['Órdenes', 'dragon', 'ordenes', x => x.jinete], ['Mapa', 'mapa', 'mapa']],
  barco: [['Bajarse', 'caballo', 'escalon'], ['Mapa', 'mapa', 'mapa'], ['Diario', 'diario', 'diario', x => !x.lejos], ['Acciones', 'acciones', 'corona']],
  caballo: [['Bajarse', 'caballo', 'caballo'], ['Mapa', 'mapa', 'mapa'], ['Diario', 'diario', 'diario', x => !x.lejos]],
};
LADO.mando = LADO.tiro = LADO.pie; LADO.agua = [['Mapa', 'mapa', 'mapa'], ['Acciones', 'acciones', 'corona']]; A.tirojinete = [[1, 'Disparar', 'golpe', 'arco', true], [2, 'Apuntar', 'guardia', 'ojo', true], [4, 'Saltar', 'saltar', 'salta', true]]; LADO.caballo.push(['Arma', 'arma', 'jabalina', x => x.arma]); LADO.tirojinete = LADO.caballo;
const RADIO = 48, FONDO = 1.3, GIRO = 2.3;
const oye = (n, t, f, o) => n.addEventListener(t, f, o), crea = (t, c, x) => { const n = document.createElement(t); n.className = c; if (x) n.textContent = x; return n; };
const dibujo = k => { const n = crea('span', 'trazo'); n.setAttribute('aria-hidden', 'true'); n.innerHTML = `<svg viewBox="0 0 24 24"><path d="${T[k]}"/></svg>`; return n; };
const pon = si => { if (activa.dedos === si) return; activa.dedos = si; document.documentElement.classList.toggle('dedos', si); };
/** Pantalla completa y apaisada con el primer toque del menú. El iPhone no lo permite: allí, desde la pantalla de inicio. */
let pedida = false; function agranda() { const d = document.documentElement; if (pedida || !activa.dedos || document.fullscreenElement || !d.requestFullscreen || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) return; pedida = true; d.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { /* no quiere: se juega igual */ }); }
/** `contexto()` dice qué se tiene entre manos: { modo, usa, jinete, tropa, cerca, dentro }. */
export function instalaDedos(raiz, contexto) {
  if (!(navigator.maxTouchPoints > 0)) return; pon(MOVIL);
  oye(window, 'pointerdown', e => { if (!e.isTrusted) return; if (e.pointerType === 'touch') { activa.mando = false; pon(true); } else if (e.pointerType === 'mouse') pon(false); }, true);
  if (!new URLSearchParams(location.search).has('prueba')) oye(window, 'click', agranda, true);
  const root = crea('div', 'dedos-mandos oculto'), zona = crea('div', 'palanca-zona'), stick = crea('div', 'palanca'), pomo = crea('i', 'pomo'), arco = crea('div', 'arco'), lado = crea('div', 'dedos-lado'), usa = crea('button', 'dedos-usa'), menu = crea('button', 'dedos-pausa'), usaT = crea('span', 'dedos-usa-texto');
  root.setAttribute('role', 'group'); root.setAttribute('aria-label', 'Controles táctiles'); zona.setAttribute('aria-label', 'Moverse'); menu.type = usa.type = 'button'; menu.setAttribute('aria-label', 'Pausa'); menu.append(dibujo('pausa')); usa.append(dibujo('mano'), usaT); usa.dataset.accion = 'interactuar'; usa.hidden = true; stick.append(pomo); zona.append(stick); root.append(zona, arco, lado, usa, menu); raiz.append(root);
  const viste = () => { root.style.setProperty('--tam', ajustes.dedosTam / 100); root.style.setProperty('--ver', ajustes.dedosVer / 100); document.documentElement.classList.toggle('zurdo', ajustes.dedosZurdo); }; viste(); alCambiar(viste);
  const sueltan = new Set(), manda = (a, si) => { if (a === 'golpe') raton.izq = si; else if (a === 'guardia') raton.der = si; else pulsaVirtual(a, si); }, tiembla = ms => { if (ajustes.vibracion > 0) navigator.vibrate?.(ms); };
  const gira = (x, y) => { if (!activa.juego) return; raton.x += x * GIRO; raton.y += y * GIRO; };
  /** Un gesto, un dedo. Si se arrastra, `mueve` recibe cuánto; devuelve cómo soltarlo a la fuerza. */
  const gesto = (n, { baja, mueve, sube }) => {
    let id = null, x = 0, y = 0; const fin = e => { if (id === null || e && e.pointerId !== id) return; const q = id; id = null; try { n.releasePointerCapture(q); } catch { /* ya suelto */ } sube?.(e); };
    oye(n, 'pointerdown', e => { if (id !== null) return; e.preventDefault(); e.stopPropagation(); id = e.pointerId; x = e.clientX; y = e.clientY; try { n.setPointerCapture(id); } catch { /* puntero ya ido */ } baja?.(e); });
    oye(n, 'pointermove', e => { if (e.pointerId !== id) return; mueve?.(e, e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) oye(n, t, fin); sueltan.add(fin); return fin;
  };
  // --- la palanca nace donde se apoya el pulgar; pasado el aro, se corre
  let c = null, corre = false; const fondo = si => { if (corre === si) return; corre = si; stick.classList.toggle('corre', si); manda('correr', si); if (si || ajustes.correrFijo) ejecutaVirtual('correr'); if (si) tiembla(12); };
  const lleva = e => { const X = e.clientX - c.x, Y = e.clientY - c.y, l = Math.hypot(X, Y), k = l > RADIO ? RADIO / l : 1, m = Math.min(1, l / RADIO), q = m < .14 ? 0 : (m - .14) / .86 / (m || 1); setTouchAxes(X * k / RADIO * q, Y * k / RADIO * q); fondo(l > RADIO * FONDO); pomo.style.transform = `translate(${X * k * (corre ? 1.25 : 1)}px,${Y * k * (corre ? 1.25 : 1)}px)`; };
  gesto(zona, { baja: e => { const z = zona.getBoundingClientRect(), r = stick.offsetWidth / 2, x = Math.min(z.right - r, Math.max(z.left + r, e.clientX)), y = Math.min(z.bottom - r, Math.max(z.top + r, e.clientY)); c = { x, y }; stick.style.left = x - z.left - r + 'px'; stick.style.top = y - z.top - r + 'px'; stick.classList.add('viva'); lleva(e); }, mueve: lleva, sube: () => { fondo(false); setTouchAxes(0, 0); pomo.style.transform = stick.style.left = stick.style.top = ''; stick.classList.remove('viva'); } });
  // --- la cámara: un dedo en cualquier hueco la gira, dos la acercan o alejan, dos toques la ponen a la espalda
  { const l = document.getElementById('lienzo'), D = new Map(); let sep = 0, toque = 0, quieto = false; const mide = () => { const [a, b] = [...D.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    oye(l, 'pointerdown', e => { if (e.pointerType !== 'touch') return; e.preventDefault(); try { l.setPointerCapture(e.pointerId); } catch { /* ya ido */ } D.set(e.pointerId, { x: e.clientX, y: e.clientY }); quieto = D.size === 1; if (D.size === 2) sep = mide(); });
    oye(l, 'pointermove', e => { const d = D.get(e.pointerId); if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; if (Math.abs(x) + Math.abs(y) > 3) quieto = false; if (D.size === 1) gira(x, y); else if (D.size === 2) { const s = mide(); if (activa.juego && s > 20 && sep > 20) raton.rueda += Math.log(sep / s) / Math.log(1.12); sep = s; } });
    const fin = e => { if (!D.delete(e.pointerId)) return; if (e.type === 'pointerup' && quieto) { const t = performance.now(); if (t - toque < 320) { toque = 0; if (activa.juego) ejecutaVirtual('recentrar'); } else toque = t; } if (D.size === 2) sep = mide(); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) oye(l, t, fin); sueltan.add(() => D.clear()); oye(l, 'touchstart', e => e.cancelable && e.preventDefault(), { passive: false }); }
  // --- botones: también giran la cámara si se arrastra el dedo desde ellos, para apuntar mientras se pega o se quema
  const boton = (clase, t, a, trazo, mantiene) => { const b = crea('button', clase); b.type = 'button'; b.dataset.accion = a; b.append(dibujo(trazo), crea('span', 'dedos-texto', t)); const f = gesto(b, { baja: () => { b.classList.add('pulsado'); tiembla(8); if (mantiene) manda(a, true); if (a !== 'golpe' && a !== 'guardia') ejecutaVirtual(a); }, mueve: (_, x, y) => gira(x, y), sube: () => { b.classList.remove('pulsado'); if (mantiene) manda(a, false); } }); b.olvida = () => { f(); sueltan.delete(f); }; return b; };
  gesto(usa, { baja: () => { usa.classList.add('pulsado'); tiembla(8); }, mueve: (_, x, y) => gira(x, y), sube: e => { usa.classList.remove('pulsado'); if (e?.type === 'pointerup') ejecutaVirtual('interactuar'); } }); oye(menu, 'click', () => ejecutaVirtual('escape'));
  const todo = () => { for (const f of sueltan) f(); }; let visto = '', dicho = null;
  /** El momento cambia pocas veces por minuto: se mira ocho veces por segundo y solo se redibuja si es otro. */
  const mira = () => {
    const ve = activa.juego && activa.dedos && !activa.mando; if (ve === root.classList.contains('oculto')) { root.classList.toggle('oculto', !ve); todo(); } if (!ve) return;
    const x = contexto(), m = A[x.modo] ? x.modo : 'pie', l = LADO[m].filter(q => !q[3] || q[3](x)), k = m + l.map(q => q[1]); if (k !== visto) { visto = k; for (const b of root.querySelectorAll('.arco button,.dedos-lado button')) b.olvida(); root.dataset.modo = m; arco.replaceChildren(...A[m].map(([s, ...q]) => boton('sitio' + s, ...q))); lado.replaceChildren(...l.map(([t, a, d]) => boton('', t, a, d))); }
    if (dicho !== x.usa) { dicho = x.usa; usa.hidden = !x.usa; usaT.textContent = x.usa ?? ''; }
  }; setInterval(mira, 125);
  let apaisado = innerWidth > innerHeight; oye(window, 'resize', () => { const o = innerWidth > innerHeight; if (o !== apaisado) { apaisado = o; todo(); } }); oye(window, 'blur', todo); oye(document, 'visibilitychange', () => document.hidden && todo()); oye(root, 'contextmenu', e => e.preventDefault());
}
