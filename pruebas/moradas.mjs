// Las camas y el camino de cada dragón son los del contrato de guaridas. Uso: node pruebas/moradas.mjs
import { readFileSync } from 'fs'; import { MORADAS, RUMBO, ACERCA } from '../src/dragones/moradas.js';
let mal = 0; const ok = (x, t) => { console.log(x ? '  bien ' : '  MAL  ', t); if (!x) mal++; }, g = JSON.parse(readFileSync(new URL('../documentacion/guaridas.json', import.meta.url))).rocadragon.guaridas, v = p => [p.x, p.y, p.z].join();
for (const q of g) ok(MORADAS[q.dragon]?.map(String).join('|') === q.ruta.entrar.map(v).join('|') && RUMBO[q.dragon] === q.rumbo && String(ACERCA) === v(q.aproximacion.p), `${q.dragon}: cama, túnel y rumbo como en ${q.homeRoostId}`);
ok(g.length === 3 && new Set(Object.values(MORADAS).map(m => String(m.at(-1)))).size === 3, 'tres camas distintas'); process.exit(mal ? 1 : 0);
