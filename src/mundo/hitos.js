// Castillos y ciudades listos para el mundo continuo. Contrato de documentacion/mundo-explorable-y-vuelo-continuo.md: aquí solo hay recursos; coordenadas, carga por sectores y vuelo son de src/mapa.
// Ejes locales: x este, y altura, z sur; metros; pivote en el centro del recinto, cota 0 = nivel del mar.
import { cede as cede_ } from '../efectos/lumbre.js';
import { flota } from './puerto.js';
import { barrio, plano } from './barrio.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Obra, PIEDRAS } from './obra.js';
import { LUGARES } from './lugares.js';
import { BIOMAS } from './paisaje.js';
import './zona.js';

/** Paisaje de cada región del mapa, para vestir el terreno entre castillos. */
export const BIOMA_REGION = { norte: 'norte', hierro: 'costa', rios: 'verde', valle: 'verde', occidente: 'verde', corona: 'verde', rocadragon: 'volcan', tormentas: 'costa', dominio: 'dominio', dorne: 'desierto' };
export const biomaDe = (region, { nieve = false, cumbre = false } = {}) => BIOMAS[nieve ? 'nieve' : cumbre ? 'montana' : BIOMA_REGION[region] ?? 'verde'];
/** Hasta qué distancia vale cada nivel de detalle, en metros. */
export const DISTANCIAS = [420, 1600, 9000];
const INCLINA = .22; // la misma pendiente máxima que exige el aterrizaje

/** La misma obra vista de lejos: sin lo que ya no se distingue. nivel 1 conserva la piedra; nivel 2 es una sola malla de color. */
class ObraLejana extends Obra {
  constructor(alt, nivel) { super(alt); this.nivel = nivel; this.umbral = nivel === 1 ? .95 : 3.2; }
  mete(mat, g, ...r) { g.computeBoundingSphere(); const s = Math.max(...r.slice(6).filter(Number.isFinite), 1); return g.boundingSphere.radius * s < this.umbral ? this : super.mete(mat, g, ...r); }
  cilindro(mat, a, b, h, x, y, z, o = {}) { return h < this.umbral * .4 ? this : super.cilindro(mat, a, b, h, x, y, z, { ...o, n: this.nivel === 1 ? 16 : 9 }); }
  cono(mat, r, h, x, y, z, n, tw) { return super.cono(mat, r, h, x, y, z, Math.min(n ?? 28, this.nivel === 1 ? 14 : 8), tw); }
  ventana() {} antorcha() { return this; } brasero() { return this; } barril() { return this; } caja_() { return this; } carro() { return this; } toldo() {} rosales() {} cara() {}
  pano(...a) { return this.nivel === 1 ? super.pano(...a) : this; }
  async termina() {
    if (this.nivel === 1) return super.termina();
    const l = [], c = new THREE.Color(); for (const [k, gs] of Object.entries(this.G)) { c.set(PIEDRAS[k][1]).multiplyScalar(.45); for (const g of gs) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); l.push(g); } }
    const g = new THREE.Group(); if (l.length) { const m = new THREE.Mesh(mergeGeometries(l), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0 })); m.name = 'silueta'; g.add(m); } this.grupo = g; return g;
  }
}
/** Claros donde cabe un dragón: llanos, secos y sin paredes encima. */
function claros(d, obra, radio = 15, max = 4) {
  obra.indexa(); const l = [], mar = d.agua ?? -1e9; for (let x = -190; x <= 190; x += 10) for (let z = -190; z <= 190; z += 10) {
    const y = d.alt(x, z); if (y < mar + 2.5) continue; let m = 0, techo = false; for (let i = 0; i < 12; i++) { const a = i * .5236, r = i % 2 ? radio : radio * .5, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r; m = Math.max(m, Math.abs(d.alt(u, v) - y) / r); } if (m > INCLINA) continue;
    for (const c of obra.col) if (Math.hypot(c.x - x, c.z - z) < c.r + radio && c.y1 > y + .6) { techo = true; break; } if (!techo) l.push({ x, y, z, radio, pendiente: +m.toFixed(3) });
  }
  l.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)); const s = []; for (const p of l) if (s.length < max && s.every(q => Math.hypot(p.x - q.x, p.z - q.z) > 60)) s.push(p); return s;
}
/** Datos ligeros, sin construir mallas: para decidir qué cargar. */
export const ficha = id => { const d = LUGARES[id]; return d && { id, nombre: d.nombre, casa: d.casa, bioma: d.bioma, radio: 200, borde: 90, distancias: DISTANCIAS }; };
/**
 * Levanta un lugar para colocarlo en el mundo.
 * @returns {{id, nombre, objeto: THREE.LOD, limites: THREE.Box3, colisiones: Array, aterrizajes: Array, terreno: {altura, radio, borde, mezcla}, suelta}}
 * `terreno.mezcla(x, z, alturaMundo)` funde el relieve del lugar con el del sector, sin escalón.
 */
/** `agua(x, z)`: cota del agua del mapa en ese punto, o null en seco. En su fortaleza el mar está a cero y en el mapa, cuatro metros más abajo: sin esto, los barcos flotaban en el aire. */
export async function hito(id, { niveles = [0, 1, 2], agua } = {}) {
  const d = LUGARES[id]; if (!d) throw new Error('No hay lugar «' + id + '»'); const alt = (x, z) => d.alt(x, z), lod = new THREE.LOD(); lod.name = 'hito:' + id; let base; const cuenta = {};
  const cede = () => new Promise(r => setTimeout(r)); plano(d, id); await cede(); for (const n of niveles) { await d.previo?.(n, cede); const o = n ? new ObraLejana(alt, n) : new Obra(alt); o.nieva = d.particulas === 'nieve'; if (agua && d.agua === 0) { const bota = o.barco.bind(o); o.barco = (x, z, ry, q = {}) => { const a = agua(x, z); if (a != null) bota(x, z, ry, { ...q, y: (q.y ?? 0) + a }); }; } d.construye(o); await cede(); flota(o, d); if (n < 2) { barrio(o, d, id); await cede(); } if (!base || n === 0) base = o; const g = cede_(await o.termina()); if (n) g.traverse(m => { m.castShadow = false; if (m.isLight) m.visible = false; }); lod.addLevel(g, n ? DISTANCIAS[n - 1] : 0, .08); cuenta[n] = medida(g); }
  lod.addLevel(new THREE.Object3D(), DISTANCIAS.at(-1)); const limites = new THREE.Box3(); for (const c of base.col) { limites.expandByPoint(new THREE.Vector3(c.x - c.r, c.y0, c.z - c.r)); limites.expandByPoint(new THREE.Vector3(c.x + c.r, c.y1, c.z + c.r)); }
  const { radio, borde } = ficha(id); await cede(); return { ...ficha(id), objeto: lod, limites, colisiones: base.col, aterrizajes: claros(d, base), cuenta, terreno: { altura: alt, radio, borde, mezcla(x, z, h) { const t = THREE.MathUtils.smoothstep(Math.hypot(x, z), radio, radio + borde); return t >= 1 ? h : alt(x, z) * (1 - t) + h * t; } }, suelta() { lod.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material ?? [])) m.dispose(); if (o.isInstancedMesh) o.dispose(); }); lod.removeFromParent(); } };
}
function medida(g) { let tri = 0, mallas = 0; g.traverse(o => { if (!o.isMesh) return; mallas++; const n = (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; tri += n * (o.isInstancedMesh ? o.count : 1); }); return { tri: Math.round(tri), mallas }; }
