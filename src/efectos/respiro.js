// Trabajo largo sin parones: con el telón bajado corre todo lo que puede; con la partida en marcha, un bocado por fotograma y nunca dos en el mismo.
const tapado = () => !!document.querySelector('.carga') || document.hidden;
const cuadro = () => new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); });
/** Devuelve una función que se llama a menudo y solo espera cuando el bocado (`ms`) se ha agotado. */
export function respiro(ms = 5) { let t = performance.now(), w = 0; /* lo que dura aquí un fotograma: si es lento, se trabaja un cuarto de él; cinco milisegundos de cada trescientos no acababan nunca */ return async () => { const k = tapado(), a = performance.now(); if (a - t < (k ? 14 : Math.max(ms, Math.min(90, w * .25)))) return; await (k ? new Promise(r => setTimeout(r)) : cuadro()); t = performance.now(); if (!k) w = w * .5 + (t - a) * .5; }; }
