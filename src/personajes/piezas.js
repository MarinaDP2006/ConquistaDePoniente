// Piezas sueltas que cambian la silueta de cada cual: hombreras articuladas, gorjales, escarcelas, mangas de corte, capuchas, cordones…
// Todas se cosen al esqueleto con el mismo taller, así que caben en cualquier talla.
import * as THREE from 'three';
import * as A from './armas.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, paso = THREE.MathUtils.smoothstep;
const LADOS = [['Left', 1], ['Right', -1]];

/** Junta tiras (rejillas de puntos) en una sola malla con pesos. */
class Tiras {
  constructor(t) { this.t = t; this.pos = []; this.uv = []; this.pi = []; this.pw = []; this.ix = []; this.cd = []; }
  rejilla(n, m, f) { // f(u, v) → { p, w: [[hueso, peso]…], uv, c }
    const b = this.pos.length / 3;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const { p, w, uv, c = 0 } = f(i / n, j / m), k = w.slice(0, 4), s = k.reduce((a, x) => a + x[1], 0) || 1; while (k.length < 4) k.push([k[0][0], 0]); this.pos.push(p.x, p.y, p.z); this.uv.push(...(uv ?? [i / n, j / m])); this.cd.push(c); for (const [h, q] of k) { this.pi.push(this.t.h[h].i); this.pw.push(q / s); } }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i, d = a + n + 1; this.ix.push(a, d, a + 1, a + 1, d, d + 1); }
  }
  async cose(tela, onda = 0) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setIndex(this.ix); g.computeVertexNormals();
    const mat = await this.t.material(tela), e = mat.userData.escala; if (onda) this.t.ondea(mat, onda);
    return this.t.malla(this.pos, g.attributes.normal.array, this.uv.map(x => x / e), this.pi, this.pw, this.ix, mat, onda ? { caida: this.cd } : {});
  }
}
const eje = (t, a, b) => { const p = t.h[a].pos.clone(), q = t.h[b].pos.clone(), d = q.clone().sub(p), L = d.length(); return { p, d: d.normalize(), L }; };

/** Hombrera de launas: chapas que se solapan y bajan por el brazo. `perfil`: liso, punta (aleta de dragón) o concha (festoneado). */
export async function lamas(t, { n = 4, r = .071, ancho = .046, abre = .0065, arco = 2.35, perfil = 'liso', sube = .012, filo, ...tela } = {}) {
  const T = new Tiras(t), F = filo && new Tiras(t), seg = t.tosca ? 10 : 22;
  for (const [L, l] of LADOS) {
    const { p, d, L: largo } = eje(t, L + 'Arm', L + 'ForeArm'), fuera = V(l, .55, 0).addScaledVector(d, -V(l, .55, 0).dot(d)).normalize(), lat = d.clone().cross(fuera).normalize(), dentro = L + 'Shoulder';
    for (let k = 0; k < n; k++) {
      const y0 = -.052 + k * ancho * .72, R = r + abre * (n - k) * .55, punto = (u, v, ex = 0) => {
        const a = (u - .5) * arco, c = Math.cos(a), b = perfil === 'punta' ? Math.pow(Math.max(0, 1 - Math.abs(u - .5) * 5), 1.4) * .032 : perfil === 'concha' ? Math.abs(Math.sin(u * PI * 4)) * .012 : 0;
        const cap = k ? 1 : Math.sqrt(Math.min(1, .3 + v * .9)), rr = (R + v * abre + ex + (perfil === 'punta' ? b * v * .8 : 0)) * cap, y = y0 + v * ancho * (1 + (k === n - 1 ? .25 : 0)) + b * v;
        return p.clone().addScaledVector(d, y).addScaledVector(fuera, Math.cos(a) * rr + sube).addScaledVector(lat, Math.sin(a) * rr * 1.04);
      }, s = Math.min(1, k / 3), w = [[L + 'Arm', .55 + .45 * s], [dentro, .45 * (1 - s)]];
      T.rejilla(seg, 3, (u, v) => ({ p: punto(u, v), w, uv: [u * .3, k * .1 + v * ancho] }));
      if (F) F.rejilla(seg, 2, (u, v) => ({ p: punto(u, 1 - v * .12, .0025 * Math.sin(v * PI) + .0012), w, uv: [u * .3, v * .02] }));
    }
    void largo;
  }
  const m = await T.cose({ tela: 'acero', escala: .3, ...tela }); if (F) await F.cose({ tela: 'martillado', escala: .1, color: filo }); return m;
}

/** Vuelta de sección elíptica alrededor del cuello: gorjal, cuello alto o capucha caída. */
async function vuelta(t, perfil, { de = 0, a = 2 * PI, seg = 40, pesos, ...tela }) {
  const c = t.h.Neck.pos, T = new Tiras(t), n = t.tosca ? 16 : seg;
  T.rejilla(n, perfil.length - 1, (u, v) => { const an = de + (a - de) * u, k = Math.round(v * (perfil.length - 1)), [r, y, z = 0] = perfil[k](an); return { p: V(c.x + Math.sin(an) * r, c.y + y, c.z + z + Math.cos(an) * r * 1.02), w: pesos?.(v) ?? [['Spine2', 1]], uv: [u * .5, v * .14] }; });
  return T.cose(tela);
}
/** Gorjal: la chapa que tapa la garganta y se apoya en el pecho. */
export const gorjal = async (t, { alto = .05, filo, ...tela } = {}) => {
  const P = [() => [.073, alto + .012, .008], () => [.0765, alto, .008], () => [.076, .012, .006], a => [.094 + .012 * Math.abs(Math.sin(a)), -.018, .004], a => [.118 + .03 * Math.abs(Math.sin(a)), -.036 - .012 * Math.max(0, Math.cos(a)), .004], a => [.134 + .034 * Math.abs(Math.sin(a)), -.056 - .03 * Math.max(0, Math.cos(a)), .004]], w = v => v < .5 ? [['Neck', .5], ['Spine2', .5]] : [['Spine2', 1]];
  await vuelta(t, P, { tela: 'acero', escala: .3, pesos: w, ...tela }); if (filo) await vuelta(t, [() => [.0745, alto + .017, .008], () => [.0795, alto + .01, .008], () => [.0775, alto + .002, .008]], { tela: 'martillado', escala: .1, color: filo, pesos: () => [['Neck', .5], ['Spine2', .5]] });
};
/** Cuello alto abierto por delante. */
export const cuelloAlto = (t, { alto = .085, abre = .03, hueco = .55, ...tela }) => vuelta(t, [0, .3, .65, 1].map(v => a => { const e = paso(Math.min(a, 2 * PI - a), hueco, hueco + .9); return [.082 + abre * v * v + .004 * Math.sin(a * 6) * v, -.022 + alto * v * (.5 + .5 * e), .004 - .012 * v * e]; }), { de: hueco, a: 2 * PI - hueco, pesos: () => [['Spine2', .75], ['Neck', .25]], ...tela });
/** Capucha echada sobre los hombros. */
export const capucha = (t, { grande = 1, ...tela }) => vuelta(t, Array.from({ length: 13 }, (_, i) => a => { const f = i / 12 * 2 * PI * .86 - .7, at = paso(-Math.cos(a), -.5, .9), g = (.016 + .042 * at) * grande, o = .004 * Math.sin(a * 7 + i * 1.3) + .006 * Math.sin(a * 3 + i * .7); return [.1 + .012 * at + (g + o) * Math.cos(f) + g * .55, -.018 + .022 * at + (g * 1.05 + o) * Math.sin(f) - (f > 3.4 ? .05 * at * (f - 3.4) : 0), -.008 * at]; }), { tela: 'lana', escala: .24, ...tela });

/** Escarcelas: launas que cuelgan del cinto y protegen el muslo. */
export async function escarcelas(t, { n = 4, alto = .05, ancho = .72, perfil = 'liso', h = .1, filo, ...tela } = {}) {
  const T = new Tiras(t), F = filo && new Tiras(t);
  for (const [L, l] of LADOS) for (let k = 0; k < n; k++) {
    const an = l * .62, y0 = t.y(h) - k * alto * .8, pt = (u, v, ex = 0) => { const a = an + (u - .5) * ancho * (1 - k * .05), b = perfil === 'punta' ? Math.max(0, 1 - Math.abs(u - .5) * 3) * .022 : perfil === 'concha' ? Math.sin(u * PI) * .016 : 0, y = y0 - v * alto - b * v * (k === n - 1 ? 1.6 : 1), r = t.apoyo(t.y(.2), a) + .034 + (t.y(.2) - y) * .3 + v * .006 + ex; return V(Math.sin(a) * r, y, t.h.Hips.pos.z + Math.cos(a) * r); }, s = k / n, w = [['Hips', 1 - s * .75], [L + 'UpLeg', s * .75]];
    T.rejilla(t.tosca ? 5 : 10, 3, (u, v) => ({ p: pt(l > 0 ? u : 1 - u, v), w, uv: [u * .16, k * .1 + v * alto] })); if (F) F.rejilla(10, 2, (u, v) => ({ p: pt(l > 0 ? u : 1 - u, 1 - v * .13, .0026 * Math.sin(v * PI) + .0012), w, uv: [u * .16, v * .02] }));
  }
  const m = await T.cose({ tela: 'acero', escala: .3, ...tela }); if (F) await F.cose({ tela: 'martillado', escala: .1, color: filo }); return m;
}
/** Tiras de cuero colgando del cinto, con contera de metal. */
export async function tirillas(t, { n = 16, largo = .3, h = .1, filo = '#9a8a5a', hueco = .1, ...tela } = {}) {
  const T = new Tiras(t), F = new Tiras(t), y0 = t.y(h);
  for (let k = 0; k < n; k++) {
    const a0 = k / n * 2 * PI, da = 2 * PI / n * (1 - hueco) / 2, l = Math.sin(a0), pt = (u, v, ex = 0) => { const a = a0 + (u - .5) * 2 * da * (1 - .12 * v), y = y0 - v * largo - (v > .99 ? .012 * (1 - Math.abs(u - .5) * 2) : 0), r = t.apoyo(t.y(.2), a) + .036 + (t.y(.2) - y) * .27 + (k % 2) * .004 + ex; return V(Math.sin(a) * r, y, t.h.Hips.pos.z + Math.cos(a) * r); }, w = v => { const q = Math.min(.8, v * .9), x = THREE.MathUtils.clamp(.5 + .75 * l, 0, 1); return [['Hips', 1 - q], ['LeftUpLeg', q * x], ['RightUpLeg', q * (1 - x)]]; };
    T.rejilla(2, 5, (u, v) => ({ p: pt(u, v), w: w(v), uv: [u * .05 + k * .1, v * largo] })); F.rejilla(2, 1, (u, v) => ({ p: pt(u, .88 + v * .12, .003), w: w(1), uv: [u * .05, v * .04] }));
  }
  await T.cose({ tela: 'cuero', escala: .16, ...tela }); await F.cose({ tela: 'martillado', escala: .1, color: filo });
}

/** Manga ancha de corte: ceñida al codo y abierta hasta caer por detrás de la muñeca. */
export async function mangas(t, { vuelo = .07, caida = .2, de = .82, forro, filo, ...tela }) {
  t.manga = { vuelo, caida };
  const hace = (T, ex, v0 = 0) => { for (const [L, l] of LADOS) { const A1 = eje(t, L + 'Arm', L + 'ForeArm'), B = eje(t, L + 'ForeArm', L + 'Hand'), n = t.tosca ? 12 : 26;
    T.rejilla(n, v0 ? 2 : 12, (u, q) => { const v = v0 + (1 - v0) * q, s = de + (1.94 - de) * v, enB = s >= 1, E = enB ? B : A1, c = E.p.clone().addScaledVector(E.d, E.L * (enB ? s - 1 : s)), a = u * 2 * PI, z = V(0, 0, 1).addScaledVector(E.d, -E.d.z).normalize(), x = E.d.clone().cross(z).normalize(), at = paso(-Math.cos(a), -.35, 1), k = Math.pow(v, 1.7), r = .05 + vuelo * k * .55 + ex + .005 * k * Math.sin(a * 5 + l); c.addScaledVector(x, Math.sin(a) * r).addScaledVector(z, Math.cos(a) * r * (Math.cos(a) > 0 ? .85 : 1) - caida * k * at * .75).addScaledVector(B.d, caida * .22 * k * at); const wb = paso(s, .9, 1.12); return { p: c, w: [[L + 'ForeArm', wb], [L + 'Arm', 1 - wb]], uv: [u * .42, v * .32], c: k * at * .5 }; }); } };
  const T = new Tiras(t); hace(T, 0); await T.cose(tela); if (forro) { const F = new Tiras(t); hace(F, -.004); await F.cose({ tela: 'seda', color: forro }); } if (filo) { const F = new Tiras(t); hace(F, .003, .93); await F.cose({ tela: 'martillado', escala: .1, color: filo }); }
}

/** Banda de tela o cuero cruzada al pecho, con grueso y pliegues. */
export async function banda(t, { w = .035, lado = 1, pliegues = 0, sep = .036, fin = .16, ...tela }) {
  const T = new Tiras(t), X = (s, k) => { const a = lado * (-.95 + 2.1 * s); return t.punto(1.02 - s * (1.02 - fin), a, sep + k); };
  T.rejilla(8, 30, (u, v) => { const p = X(v, .004 * Math.sin(u * PI) + pliegues * Math.sin(u * PI * 5)), d = X(Math.min(1, v + .02), 0).sub(X(Math.max(0, v - .02), 0)).normalize(), a = lado * (-.95 + 2.1 * v), nn = V(Math.sin(a), 0, Math.cos(a)), l = d.cross(nn).normalize(); p.addScaledVector(l, (u - .5) * 2 * w); const s = paso(v, .35, .9); return { p, w: [['Spine2', 1 - s], ['Spine', s]], uv: [u * w * 2, v * .7] }; });
  return T.cose({ tela: 'cuero', escala: .12, ...tela });
}
/** Cabos de faja que cuelgan del nudo. */
export async function cabos(t, { lado = .35, largo = .42, w = .035, filo, ...tela }) {
  const T = new Tiras(t), y0 = t.y(.14); for (const k of [0, 1]) T.rejilla(5, 12, (u, v) => { const a = lado + (k ? .13 : -.05) + v * (k ? .1 : -.04), L = largo * (k ? .8 : 1), y = y0 - v * L, r = t.apoyo(y0 - v * L * .7, a) + .042 + v * .055 + .006 * Math.sin(u * PI * 3 + v * 4); return { p: V(Math.sin(a) * r + (u - .5) * 2 * w * (.45 + .55 * v), y, t.h.Hips.pos.z + Math.cos(a) * r), w: [['Hips', 1 - v * .5], [lado > 0 ? 'LeftUpLeg' : 'RightUpLeg', v * .5]], uv: [u * w * 2, v * L], c: v }; });
  const m = await T.cose({ tela: 'seda', ...tela }, .5); const n = new THREE.Mesh(new THREE.SphereGeometry(.026, 12, 8), await t.material({ tela: 'seda', ...tela })); n.scale.set(1.2, .9, .7); t.cuelga(n, 'Hips', t.punto(.15, lado + .02, .04)); return m;
}

/** Cordones cruzados o botonadura en el delantero. */
export async function cordones(t, { de = .9, a = .3, n = 7, w = .1, sep = .026, color = '#1a1310' }) {
  const g = new THREE.Group(), m = await t.material({ tela: 'cuero', color, escala: .05 }), P = []; for (let i = 0; i <= n; i++) P.push([de + (a - de) * i / n, i % 2 ? w : -w]);
  for (const s of [1, -1]) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(([h, q]) => t.punto(h, q * s, sep)), false, 'catmullrom', .1), n * 8, .0026, 5), m));
  const o = await t.material({ tela: 'martillado', color: '#8d877a', escala: .05 }), G = new THREE.TorusGeometry(.0052, .0016, 5, 10), I = new THREE.InstancedMesh(G, o, P.length * 2), M = new THREE.Matrix4(); P.forEach(([h, q], i) => [1, -1].forEach((s, j) => I.setMatrixAt(i * 2 + j, M.makeTranslation(...t.punto(h, q * s, sep - .001).toArray())))); g.add(I); return t.cuelga(g, 'Spine1', V(0, 0, 0));
}
export async function botones(t, { de = .95, a = .22, n = 9, ang = 0, sep = .024, r = .0065, color = '#c9a24a' } = {}) { const I = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 9, 6), await t.material({ tela: 'martillado', color, escala: .05 }), n), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) I.setMatrixAt(i, M.makeTranslation(...t.punto(de + (a - de) * i / (n - 1), ang, sep).toArray())); const g = new THREE.Group(); g.add(I); return t.cuelga(g, 'Spine1', V(0, 0, 0)); }

/** Lo que se lleva encima: bolsa, cuerno o rollo de cabo. */
export async function enCinto(t, que, ang = -1.1, { color = '#4a3222', metal = '#b8a06a', h = .1 } = {}) {
  const g = new THREE.Group(), c = await t.material({ tela: 'cuero', color, escala: .1 }), o = await t.material({ tela: 'martillado', color: metal, escala: .1 }), pon = (G, m, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { const q = new THREE.Mesh(G, m); q.position.set(...p); q.rotation.set(...r); q.scale.set(...s); g.add(q); };
  if (que === 'bolsa') { pon(new THREE.SphereGeometry(.046, 16, 12), c, [0, -.05, 0], [0, 0, 0], [1, 1.1, .55]); pon(new THREE.CylinderGeometry(.03, .043, .035, 14), c, [0, -.012, 0], [0, 0, 0], [1.1, 1, .5]); pon(new THREE.TorusGeometry(.03, .004, 6, 16), o, [0, -.018, 0], [PI / 2, 0, 0], [1.1, .52, 1]); pon(new THREE.SphereGeometry(.007, 8, 6), o, [0, -.05, .027]); }
  if (que === 'cuerno') { const k = [], N = 16, P = new THREE.CatmullRomCurve3([V(0, .02, 0), V(.01, -.07, .01), V(.05, -.14, .015), V(.11, -.17, .01)]); for (let i = 0; i <= N; i++) k.push(P.getPoint(i / N)); const G = new THREE.TubeGeometry(P, N, 1, 12), q = G.attributes.position; for (let i = 0; i <= N; i++) for (let j = 0; j <= 12; j++) { const z = i * 13 + j, r = .034 * (1 - .82 * i / N); q.setXYZ(z, k[i].x + (q.getX(z) - k[i].x) * r, k[i].y + (q.getY(z) - k[i].y) * r, k[i].z + (q.getZ(z) - k[i].z) * r); } G.computeVertexNormals(); pon(G, await t.material({ tela: 'cuero', color: '#b8a582', escala: .3, rug: .45 })); pon(new THREE.TorusGeometry(.035, .005, 6, 18), o, [0, .02, 0], [PI / 2, 0, 0]); pon(new THREE.ConeGeometry(.008, .03, 8), o, [.118, -.172, .009], [0, 0, -1.8]); }
  if (que === 'cabo') { const m = await t.material({ tela: 'lino', color: '#a08b62', escala: .05 }); for (let i = 0; i < 5; i++) pon(new THREE.TorusGeometry(.062 - i % 2 * .006, .0065, 6, 26), m, [.003 * i, -.06 - i * .003, i * .009 - .018], [0, .1 * i - .2, 0], [.85, 1.2, 1]); }
  return t.cuelga(g, 'Hips', t.punto(h, ang, .05), new THREE.Euler(0, ang, 0));
}
/** Collar pesado de eslabones sobre los hombros. */
export const collar = (t, { color = '#d9a63e', r = .009, h = .8, sep = .03, w = .85 } = {}) => t.cuelga(A.cadena([t.punto(1, -w, sep), t.punto(h + .09, -w * .55, sep), t.punto(h, 0, sep), t.punto(h + .09, w * .55, sep), t.punto(1, w, sep)], { color, r }), 'Spine2', V(0, 0, 0));

let mechon;
function lamina() { if (mechon) return mechon; const c = Object.assign(document.createElement('canvas'), { width: 64, height: 256 }), g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const x = 6 + (i * 37 % 52), L = 256 * (.62 + (i * 29 % 37) / 100), k = 190 + i * 53 % 65, q = g.createLinearGradient(0, 256, 0, 256 - L); q.addColorStop(0, `rgba(${k},${k},${k},0)`); q.addColorStop(.12, `rgba(${k},${k},${k},.95)`); q.addColorStop(.7, `rgba(${k},${k},${k},.9)`); q.addColorStop(1, `rgba(${k},${k},${k},0)`); g.strokeStyle = q; g.lineWidth = 1.2 + i % 3 * .7; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + (i % 5 - 2) * 2, 120, 32 + (x - 32) * .45, 256 - L); g.stroke(); } /* el lienzo guarda negro donde no hay hebra, y al filtrarse manchaba el pelo claro: se rellena del mismo gris */ const D = g.getImageData(0, 0, 64, 256).data, E = new Uint8Array(D.length); for (let i = 0; i < D.length; i += 4) { const j = (255 - (i / 256 | 0)) * 256 + i % 256, v = D[i + 3] < 40; for (let k = 0; k < 3; k++) E[j + k] = v ? 215 : D[i + k]; E[j + 3] = D[i + 3]; } mechon = new THREE.DataTexture(E, 64, 256); mechon.minFilter = THREE.LinearMipmapLinearFilter; mechon.magFilter = THREE.LinearFilter; mechon.generateMipmaps = mechon.needsUpdate = true; mechon.colorSpace = THREE.SRGBColorSpace; mechon.anisotropy = 4; return mechon; }
/** Mechones sobre la melena: rompen el casco liso y dejan puntas sueltas. */
export function mechones(t, { n, largo } = {}) {
  const pr = t.av.proxies.get('hair'); if (!pr || t.tosca || /^(corto|rizos2?)$/.test(pr.meta.id) /* estos ya vienen mechón a mechón */) return null; const G = pr.mesh.geometry, P = G.attributes.position, N = G.attributes.normal, J = G.attributes.skinIndex, W = G.attributes.skinWeight, ix = G.index.array, larga = t.av.getConfig().hair === 'long01'; n ??= larga ? 1500 : 800;
  const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), T = []; let S = 0; const H = t.h.Head.pos, yc = H.y + .1;
  for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(P, ix[i]); b.fromBufferAttribute(P, ix[i + 1]).sub(a); c.fromBufferAttribute(P, ix[i + 2]).sub(a); const s = b.cross(c).length(); if (s > 1e-9) T.push([S += s, i]); }
  const R = t.rnd, pos = [], nor = [], uv = [], col = [], pi = [], pw = [], id = [], o = V(0, 0, 0), nn = V(0, 0, 0), d = V(0, 0, 0), l = V(0, 0, 0), centro = V(H.x, H.y + .06, H.z);
  for (let k = 0; k < n; k++) {
    const x = R() * S; let lo = 0, hi = T.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (T[m][0] < x) lo = m + 1; else hi = m; } const i = T[lo][1]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    o.set(0, 0, 0); nn.set(0, 0, 0); for (const [q, w] of [[ix[i], 1 - u - v], [ix[i + 1], u], [ix[i + 2], v]]) { o.addScaledVector(a.fromBufferAttribute(P, q), w); nn.addScaledVector(b.fromBufferAttribute(N, q), w); } nn.normalize(); a.copy(o).sub(centro); if (a.dot(nn) < .1 * a.length()) { if (a.dot(nn) < 0) nn.negate(); if (o.y > yc - .1 && a.dot(nn) < .3 * a.length()) continue; }
    const alto = paso(o.y, yc - .02, yc + .07), cara = paso(o.z, H.z + .035, H.z + .08) * paso(o.y, H.y - .02, H.y + .03); if (cara > (larga ? .5 : .05)) continue; d.set(Math.sign(o.x - H.x) * (larga ? .9 : .35) * alto + (o.x - H.x) * 4 * cara, -1 + alto * .8, -(larga ? .45 : 1) * Math.max(alto, cara * .9)).addScaledVector(nn, -d.dot(nn)); d.addScaledVector(nn, -d.dot(nn)).normalize(); l.crossVectors(d, nn).normalize(); d.addScaledVector(l, (R() - .5) * .16).normalize(); l.crossVectors(d, nn).normalize();
    const L = (largo ?? (larga ? .17 : .03)) * (.6 + R() * .8) * (1 - .65 * cara), A2 = (larga ? .0075 : .008) * (.7 + R() * .7), z = pos.length / 3, br = .8 + R() * .35, q0 = ix[i], alza = (larga ? .003 : .004) * (.3 + R()) * (1 - .6 * cara); if (larga && o.y + d.y * L < t.h.Hips.pos.y + .15 + .09 * R()) continue; if (alto > .15 && a.copy(o).addScaledVector(d, L).distanceTo(centro) > o.distanceTo(centro) + .003) continue; for (let s = 0; s < 4; s++) { const f = s / 3; for (const e of [-1, 1]) { pos.push(o.x + d.x * f * L + nn.x * (.0012 + alza * f * f) + l.x * e * A2 * .5, o.y + d.y * f * L + nn.y * (.0012 + alza * f * f) + l.y * e * A2 * .5 - f * f * L * .1, o.z + d.z * f * L + nn.z * (.0012 + alza * f * f) + l.z * e * A2 * .5); nor.push(nn.x, nn.y, nn.z); uv.push(e < 0 ? 0 : 1, f); { const w = br * (larga ? .5 + .16 * f : .8); col.push(w, w, w); } for (let j = 0; j < 4; j++) { pi.push(J.getComponent(q0, j)); pw.push(W.getComponent(q0, j)); } } if (s) id.push(z + s * 2 - 2, z + s * 2 - 1, z + s * 2, z + s * 2 - 1, z + s * 2 + 1, z + s * 2); }
  }
  const mat = new THREE.MeshStandardMaterial({ map: lamina(), color: new THREE.Color(t.av.getConfig().hairColor), vertexColors: true, alphaTest: .28, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .62 }), m = t.malla(pos, nor, uv, pi, pw, id, mat, { sombra: false }); m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); m.name = 'mechones'; /* la luz los satura igual que al resto de la melena: si no, parecían rayas de tiza */ mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float lu=dot(reflectedLight.directDiffuse,vec3(.333)); reflectedLight.directDiffuse/=1.+1.1*lu; }'); }; mat.customProgramCacheKey = () => 'mechon-poniente'; return m;
}
