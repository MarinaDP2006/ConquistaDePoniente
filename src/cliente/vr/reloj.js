// Con las gafas puestas el navegador deja de llamar a requestAnimationFrame de la página. Aquí hay una sola cola: la vacía el navegador en plano y la sesión VR cuando está abierta.
const nativo = window.requestAnimationFrame.bind(window); let cola = new Map(), n = 0, pedido = false, enVR = false;
const tira = t => { const q = cola; cola = new Map(); for (const f of q.values()) try { f(t); } catch (e) { console.error(e); } };
const pide = () => { if (pedido || enVR) return; pedido = true; nativo(t => { pedido = false; if (enVR) return; tira(t); if (cola.size) pide(); }); };
window.requestAnimationFrame = f => { cola.set(++n, f); pide(); return n; };
window.cancelAnimationFrame = i => { cola.delete(i); };
/** Lo llama cada fotograma de la sesión. */
export const late = t => { if (enVR) tira(t); };
export const gobierna = si => { enVR = si; if (!si && cola.size) { pedido = false; pide(); } };
