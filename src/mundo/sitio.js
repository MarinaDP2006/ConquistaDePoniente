// Cada cual en su sitio: nadie se queda metido dentro de otro, ni en la pared, ni tapando una puerta. Vale para quien anda y para quien está parado.
const { sin, cos, hypot: H, min, abs } = Math, HOLGURA = .95 /* hombro con hombro no basta: quien gesticula mete el brazo en el de al lado */, CERCA = 60;
/** ¿Es un paso estrecho? Pared a los dos lados a menos de tres metros: una puerta, un arco, un callejón. */
export function angosto(z, x, y, k) {
  const pega = (a, s) => { for (const d of [.9, 1.6, 2.3, 3]) if (z.obra.dentro(x + sin(a) * d * s, k + cos(a) * d * s, y + .9)) return true; return false; };
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; if (pega(a, 1) && pega(a, -1)) return true; } return false;
}
/** Quita los puntos que caen en un paso, si quedan bastantes. */
export const despejados = (z, l, min_ = 4) => { const q = l.filter(p => !angosto(z, p.x, p.y, p.z)); return q.length >= min_ ? q : l; };
/** Dónde esconderse de `de`: lejos, fuera de los pasos y sin nadie que lo haya elegido ya. */
export function escondite(g, q, de, mio) {
  const z = g.c.z, cogidos = g.l.filter(k => k !== mio && k.huye && k.raiz).map(k => k.rincon ?? k.raiz.position); let m = null, d = -1e9;
  for (const p of [...g.P, ...g.c.rejilla.alrededor(q, 3, 22, 10)]) { if (cogidos.some(o => H(o.x - p.x, o.z - p.z) < 2) || angosto(z, p.x, p.y, p.z)) continue; const v = H(p.x - de.x, p.z - de.z) - H(p.x - q.x, p.z - q.z) * .45; if (v > d) { d = v; m = p; } } return m;
}
export class Sitio {
  constructor(campo) { this.c = campo; this.t = 0; this.i = 0; this.l = []; }
  /** Quién ocupa sitio ahora. `w`: cuánto cede; 0, no se mueve. */
  cuerpos() {
    const c = this.c, l = this.l, j = c.j.p; l.length = 0; const mete = (q, w, k) => { if (abs(q.x - j.x) < CERCA && abs(q.z - j.z) < CERCA) l.push({ q, w, k }); };
    for (const k of c.gente.l) { if (!k.h || k.tendido || c.gente.oculto(k)) continue; mete(k.raiz.position, k.sol || c.habla === k ? 0 : k.silla && !k.cam && !k.huye ? .05 : 1, k); }
    for (const k of c.npcs) if (k.raiz && !k.tendido) mete(k.raiz.position, c.habla === k ? 0 : .12, k);
    for (const m of c.paseo?.g ?? []) for (const f of m.l) if (!f.fuera && !f.dentro) mete(f.p, c.paseo.habla === f ? 0 : 1, f);
    for (const s of [...c.combate.aliados, ...c.combate.enemigos]) if (s.pie && !c.gente.l.includes(s.p)) mete(s.q, 0, s);
    const h = c.corcel; if (h && c.j.monta !== h) for (const [x, k] of h.bultos()) mete({ x, y: h.p.y, z: k }, 0, h); return l;
  }
  avanza(dt) {
    const z = this.c.z, l = this.cuerpos(), tope = 1.9 * dt;
    for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) {
      const a = l[i], b = l[j], w = a.w + b.w; if (!w || a.k === b.k) continue; let x = a.q.x - b.q.x, k = a.q.z - b.q.z; if (abs(x) > HOLGURA || abs(k) > HOLGURA || abs(a.q.y - b.q.y) > 1.3) continue; let d = H(x, k); if (d >= HOLGURA) continue;
      if (d < .02) { x = sin(i * 2.4); k = cos(i * 2.4); d = 1; } const m = min(tope, (HOLGURA - (d === 1 ? 0 : d)) * .5) / d; a.q.x += x * m * a.w / w * 2; a.q.z += k * m * a.w / w * 2; b.q.x -= x * m * b.w / w * 2; b.q.z -= k * m * b.w / w * 2; if (a.w) a.va = true; if (b.w) b.va = true;
    }
    for (const a of l) if (a.va) { z.empuja(a.q, .3); a.q.y += (z.suelo(a.q.x, a.q.z, a.q.y + .3) - a.q.y) * min(1, 12 * dt); }
    // de uno en uno: quien se ha parado en mitad de un paso, sigue hasta un sitio abierto
    if ((this.t -= dt) > 0) return; this.t = .4; const g = this.c.gente, k = g.l[this.i++ % (g.l.length || 1)]; if (!k?.h || !g.P?.length || k.sol || k.cam || k.malo || k.tendido || k.alArma || k.huye || g.oculto(k) || this.c.habla === k) return; const q = k.raiz.position;
    if (angosto(z, q.x, q.y, q.z)) { let m = null, d = 1e9; for (const p of g.P) { const e = H(p.x - q.x, p.z - q.z); if (e > 1.5 && e < d && !l.some(o => o.k !== k && H(o.q.x - p.x, o.q.z - p.z) < 1.2)) { d = e; m = p; } } if (m) { k.haz(null); g.ruta(k, m); } }
  }
}
