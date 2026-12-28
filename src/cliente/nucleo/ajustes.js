// Ajustes: valores, guardado inmediato y avisos a quien le interese.
const CLAVE = 'poniente.ajustes';
const MOVIL = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const MEMORIA = Number(navigator.deviceMemory || 4);
const NUCLEOS = Number(navigator.hardwareConcurrency || 4);
const PERFIL_MOVIL = MOVIL && (MEMORIA <= 4 || NUCLEOS <= 4);
export const TECLAS = { adelante: 'KeyW', atras: 'KeyS', izquierda: 'KeyA', derecha: 'KeyD', correr: 'ShiftLeft', saltar: 'Space', agachar: 'KeyC', interactuar: 'KeyE', habilidad: 'KeyF', mapa: 'KeyM', diario: 'KeyJ', dragon: 'KeyQ', montar: 'KeyV', recentrar: 'KeyR' };
export const DEFECTO = {
  calidad: 'auto', escala: PERFIL_MOVIL ? 75 : MOVIL ? 85 : 100, sombras: PERFIL_MOVIL ? 'no' : 'media', aa: PERFIL_MOVIL ? 'no' : 'msaa2', vegetacion: PERFIL_MOVIL ? 'baja' : 'media', distancia: PERFIL_MOVIL ? 70 : 100, pos: !PERFIL_MOVIL, fov: 60, brillo: 100, fps: '0',
  volGeneral: 80, volMusica: 60, volAmbiente: 75, volEfectos: 80, volInterfaz: 60,
  sensibilidad: 100, invertirY: false, correrFijo: false, teclas: { ...TECLAS },
  dificultad: 'normal', traduccion: true, consejos: true, autoguardado: '3', hud: true, pausaOculta: true,
  texto: 100, contraste: false, daltonismo: 'no', reducir: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, subtitulos: true, vibracion: 100,
};
export const CALIDADES = {
  baja: { escala: 70, sombras: 'no', aa: 'no', vegetacion: 'baja', pos: false, distancia: 70 }, media: { escala: 100, sombras: 'media', aa: 'msaa2', vegetacion: 'media', pos: true, distancia: 100 },
  alta: { escala: 100, sombras: 'alta', aa: 'msaa4', vegetacion: 'alta', pos: true, distancia: 120 }, ultra: { escala: 125, sombras: 'ultra', aa: 'msaa8', vegetacion: 'ultra', pos: true, distancia: 150 },
};
let d; const oyen = new Set();
try { const g = JSON.parse(localStorage.getItem(CLAVE)) ?? {}; d = { ...DEFECTO, ...Object.fromEntries(Object.entries(g).filter(([k, v]) => k in DEFECTO && typeof v === typeof DEFECTO[k])) }; d.teclas = { ...TECLAS, ...d.teclas }; } catch { d = structuredClone(DEFECTO); }
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch { /* almacenamiento lleno o bloqueado */ } };
export const ajustes = d;
export function pon(k, v) {
  d[k] = v; if (k === 'calidad') Object.assign(d, CALIDADES[v === 'auto' ? 'media' : v]); else if (k in CALIDADES.media && d.calidad !== 'personal') d.calidad = 'personal';
  guarda(); for (const f of oyen) f(k, v);
}
export function restaura(claves) { for (const k of claves) d[k] = structuredClone(DEFECTO[k]); guarda(); for (const f of oyen) f('todo'); }
export const alCambiar = f => { oyen.add(f); return () => oyen.delete(f); };
