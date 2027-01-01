// La rutina visible de la gente: quién trabaja en qué, quién charla con quién, dónde se sienta y dónde se esconde.
// Solo elige animaciones y sitios para la Gente que ya existe; no decide combates ni rutas (eso es de gente.js, rejilla.js y combate.js).
import * as THREE from 'three';
import { oficio, CLIPS } from '../personajes/clips.js';
const azar = (a, b) => a + Math.random() * (b - a), de = l => l[Math.random() * l.length | 0], plano = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), dif = a => Math.atan2(Math.sin(a), Math.cos(a));
let G, M; const asiento = () => { if (!G) { G = new THREE.CylinderGeometry(.21, .24, .4, 14); M = new THREE.MeshStandardMaterial({ color: '#5a4029', roughness: .95 }); } const m = new THREE.Mesh(G, M); m.castShadow = m.receiveShadow = true; return m; };
/** Reparte faena, pareja de charla y taburete. Se llama una vez, con todos ya en su sitio. */
export function reparte(g) {
  const v = g.l.filter(k => k.pueblo), z = g.c.z; for (const [i, k] of v.entries()) { k.rasgo = (i * .381966 + .13) % 1; k.faena = oficio(k.nombre); k.ryF = Math.random() * 6.28; if (k.f.sexo === 'f' && k.faena === 'hachea') k.faena = 'barre'; }
  for (let i = 0; i + 1 < v.length; i += 4) { const a = v[i], b = v[i + 1]; for (let n = 0; n < 9; n++) { const r = n * .7, x = a.casa_.x + Math.sin(r) * 1.25, y = a.casa_.z + Math.cos(r) * 1.25, p = { x, y: a.casa_.y, z: y }; z.empuja(p); if (Math.hypot(p.x - x, p.z - y) > .05 || Math.abs(z.suelo(x, y, a.casa_.y + .3) - a.casa_.y) > .35) continue; b.casa_.set(x, z.suelo(x, y, a.casa_.y + .3), y); if (plano(b.raiz.position, a.casa_) < 60) b.raiz.position.copy(b.casa_); a.amigo = b; b.amigo = a; break; } }
  for (const k of v) if (!k.amigo && (CLIPS[k.faena].sienta || k.nivel % 3 === 2)) { const m = asiento(); m.position.copy(k.casa_); m.position.y += .19; g.c.escena.add(m); k.silla = m; }
  for (const k of g.l) if (k.guardia) k.rasgo = Math.random();
}
const encara = (k, r, dt) => { k.raiz.rotation.y += dif(r - k.raiz.rotation.y) * Math.min(1, 4 * dt); k.ry = k.raiz.rotation.y; };
/** Quieto y sin nadie delante: hace lo suyo. Devuelve cierto si ha tomado el mando de esta persona. */
export function tic(g, k, dt) {
  if (k.guardia) return false; const q = k.raiz.position, casa = plano(q, k.casa_) < 1.1, a = k.amigo;
  if (a && casa && !a.huye && !a.sol && !a.fuera && !a.tendido && !a.cam && g.c.habla !== a && plano(a.raiz.position, a.casa_) < 1.1) { // charla: uno habla, el otro escucha, y se turnan
    encara(k, Math.atan2(a.raiz.position.x - q.x, a.raiz.position.z - q.z), dt); if (k.nivel < a.nivel) { k.turno = (k.turno ?? 0) - dt; if (k.turno <= 0) { k.turno = azar(3, 7); k.voz = !k.voz; k.clipV = Math.random() < .16 ? 'rie' : de(['habla1', 'habla2']); } }
    const jefe = k.nivel < a.nivel ? k : a, yo = jefe.voz === (jefe === k); k.haz(yo ? jefe.clipV ?? 'habla1' : jefe.clipV === 'rie' ? 'rie' : 'escucha'); k.esp = Math.max(k.esp, 1); k.rato = (k.rato ?? azar(40, 90)) - dt; if (k.rato < 0) { k.rato = azar(40, 90); k.haz(null); k.esp = 0; return false; } return true;
  }
  if ((k.obra_ = (k.obra_ ?? 0) - dt) <= 0) { k.obra_ = azar(16, 34); k.que = casa ? k.silla && (CLIPS[k.faena].sienta || Math.random() < .55) ? CLIPS[k.faena].sienta ? k.faena : de(['sentado', 'bebe']) : CLIPS[k.faena].anda || CLIPS[k.faena].sienta ? 'espera' : k.faena : de(['espera', 'cruzado', 'espera']); }
  if (CLIPS[k.que]?.sienta && casa) { q.x += (k.casa_.x - q.x) * Math.min(1, 4 * dt); q.z += (k.casa_.z - q.z) * Math.min(1, 4 * dt); } if (casa) encara(k, k.ryF, dt); k.haz(k.que); return k.obra_ > 0 && k.esp > 0;
}
/** De camino: hay oficios que se hacen andando. */
export const andando = k => k.guardia ? 'marcha' : CLIPS[k.faena]?.anda ? k.faena : null;
/** ¿Se llega andando hasta esa puerta? Las hay que dan al otro lado de la muralla. */
const llega = (g, p) => p.llega ??= (() => { const R = g.c.rejilla, c = R?.celda(p.p.x, p.p.z) ?? -1; if (c < 0) return !R; const q = R.pos(c); return plano(q, p.p) < 2.4 && Math.abs(q.y - p.p.y) < 1.5; })();
/** La puerta más a mano que no obligue a pasar junto al peligro. */
export function refugio(g, k, de_) { let m = null, d = 1e9; for (const p of g.c.z.puertas ?? []) { if (!['casa', 'sala', 'salon', 'torre'].includes(p.tipo)) continue; const a = plano(p.p, k.raiz.position); if (plano(p.p, de_) < a * .7 || a > 55 || a >= d || !llega(g, p)) continue; if (a < d) { d = a; m = p; } } return m; }
/** Qué hace cada familiar mientras espera: su carácter, no un surtido al azar. Robin es un crío: mira, escucha y se sienta en el suelo. */
export const OCIO = {
  daenerys: ['espera', 'otea', 'habla1'], rhaenyra: ['cruzado', 'habla1', 'espera'], daemon: ['cruzado', 'otea', 'rie'], ned: ['espera', 'escucha', 'cruzado'], jon: ['otea', 'espera', 'cruzado'], arya: ['espera', 'suelo', 'otea'],
  tyrion: ['habla2', 'rie', 'cruzado'], jaime: ['cruzado', 'rie', 'otea'], cersei: ['espera', 'escucha', 'cruzado'], robert: ['rie', 'habla2', 'espera'], stannis: ['cruzado', 'otea'], renly: ['habla2', 'rie', 'espera'],
  margaery: ['habla1', 'escucha', 'espera'], olenna: ['espera', 'habla1', 'escucha'], loras: ['cruzado', 'espera', 'otea'], oberyn: ['rie', 'habla2', 'cruzado'], doran: ['espera'], arianne: ['espera', 'habla2', 'rie'],
  euron: ['otea', 'rie', 'cruzado'], yara: ['cruzado', 'otea', 'habla1'], theon: ['cruzado', 'espera', 'otea'], jonarryn: ['escucha', 'habla1', 'espera'], lysa: ['cruzado', 'espera'], robin: ['espera', 'suelo'],
  catelyn: ['escucha', 'espera', 'habla1'], edmure: ['rie', 'habla2', 'espera'], brynden: ['otea', 'cruzado', 'espera'], x: ['espera', 'cruzado', 'habla1'],
};
