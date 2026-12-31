// Envuelve los PNG del juego en un .ico: Windows admite PNG dentro.
import { readFileSync } from 'node:fs';
export function ico(pngs) {
  const c = Buffer.alloc(6 + 16 * pngs.length); c.writeUInt16LE(1, 2); c.writeUInt16LE(pngs.length, 4); let o = c.length; const b = pngs.map(f => readFileSync(f));
  b.forEach((x, i) => { const p = 6 + 16 * i, l = x.readUInt32BE(16); c[p] = l < 256 ? l : 0; c[p + 1] = l < 256 ? l : 0; c.writeUInt16LE(1, p + 4); c.writeUInt16LE(32, p + 6); c.writeUInt32LE(x.length, p + 8); c.writeUInt32LE(o, p + 12); o += x.length; });
  return Buffer.concat([c, ...b]);
}
