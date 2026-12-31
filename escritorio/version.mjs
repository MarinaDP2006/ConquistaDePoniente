// Cada instalador lleva su fecha por número, para que Windows y Mac sepan cuál es más nuevo.
const f = new Date(); export const VERSION = [f.getUTCFullYear(), (f.getUTCMonth() + 1) * 100 + f.getUTCDate(), f.getUTCHours() * 60 + f.getUTCMinutes()].join('.');
