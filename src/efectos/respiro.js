// Trabajo largo sin parones: con el telón bajado corre todo lo que puede; con la partida en marcha, un bocado por fotograma y nunca dos en el mismo.
const tapado = () => !!document.querySelector('.carga') || document.hidden;
const cuadro = () => new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); });
/** Devuelve una función que se llama a menudo y solo espera cuando el bocado (`ms`) se ha agotado. */
export function respiro(ms = 5) { let t = performance.now(); return async () => { const k = tapado(); if (performance.now() - t < (k ? 14 : ms)) return; await (k ? new Promise(r => setTimeout(r)) : cuadro()); t = performance.now(); }; }
