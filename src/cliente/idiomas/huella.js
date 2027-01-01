// La huella de una frase: cinco letras en vez de la frase entera. El diccionario de inglés viaja con huellas y pesa la mitad; quien escribe `en.json` sigue viendo el español.
/** Lo que ocupa cada una. */
export const LARGO = 5;
/** Cinco cifras en base 36 (26 bits). Con pocos miles de frases no chocan; al compilar se comprueba. */
export function huella(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
  return ((b >>> 0 & 0x1fffff) * 2 ** 32 + (a >>> 0)).toString(36).padStart(11, '0').slice(-LARGO);
}
export const esMolde = k => /\{\d+\}/.test(k);
/** De { español: inglés } a lo que viaja: las huellas seguidas, sus frases en el mismo orden y, aparte, las que llevan huecos, que se necesitan enteras. */
export function resume(d) {
  const l = Object.entries(d).filter(([k]) => !esMolde(k)).map(([k, v]) => [huella(k), v, k]), vistas = new Map();
  for (const [h, , k] of l) { if (vistas.has(h)) throw new Error(`Dos frases con la misma huella: «${vistas.get(h)}» y «${k}»`); vistas.set(h, k); }
  return { h: l.map(x => x[0]).join(''), v: l.map(x => x[1]), m: Object.fromEntries(Object.entries(d).filter(([k]) => esMolde(k))) };
}
