// Mesa de pruebas: ¿se puede andar por cada zona, llegar a los tuyos y salir por la puerta? /taller/pasos.html?ids=a,b
import * as THREE from 'three'; import { Zona } from '../../mundo/zona.js'; import { LUGARES } from '../../mundo/lugares.js';
const q = new URLSearchParams(location.search), l = Object.keys(LUGARES), [k, n] = (q.get('t') ?? '0/1').split('/').map(Number), r = new THREE.WebGLRenderer();
for (const id of q.get('ids')?.split(',') ?? l.filter((_, i) => i % n === k)) {
  const z = new Zona(id); await z.carga(r, { calidad: 'baja', vegetacion: 'alta', sombras: 'baja' }); const [x0, z0] = z.d.inicio, e = .7, vis = new Map(), y0 = z.suelo(x0, z0, z.terr.y(x0, z0) + 1, 1), cola = [[0, 0, y0]], p = new THREE.Vector3(); vis.set('0,0', cola[0]); let lejos = 0; const agua = z.d.agua ?? -1e9;
  p.set(x0, y0, z0); z.empuja(p); const atasco = Math.hypot(p.x - x0, p.z - z0);
  for (let i = 0; i < cola.length && i < 60000; i++) { const [a, b, y] = cola[i]; lejos = Math.max(lejos, Math.hypot(a * e + x0, b * e + z0)); if (lejos > 170) break; for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = (a + u) + ',' + (b + w); if (vis.has(c)) continue; const x = x0 + (a + u) * e, zz = z0 + (b + w) * e; p.set(x, y, zz); z.empuja(p); if (Math.hypot(p.x - x, p.z - zz) > .3) continue; const h0 = z.terr.y(x0 + a * e, z0 + b * e), h = z.terr.y(x, zz), g = z.suelo(x, zz, y); if (g < agua - 1.1 || g - y < -3 || (g - y > .62 && (h - h0) / e > 1.25)) continue; const m = [a + u, b + w, g]; vis.set(c, m); cola.push(m); } }
  const llega = z.d.gente.map(([x, w]) => cola.some(([a, b]) => Math.hypot(x0 + a * e - x, z0 + b * e - w) < 2)); console.log('zona', id, 'casillas', cola.length, 'lejos', lejos.toFixed(0), 'gente', llega.join(','), 'atasco', atasco.toFixed(2), lejos > 90 && llega.every(Boolean) && atasco < .05 ? 'BIEN' : 'MAL'); z.suelta(); r.info.reset();
}
document.title = 'listo';
