/**
 * Terreno global de Poniente. Geometría procedural determinista derivada del
 * polígono cartográfico compartido. Los chunks se regeneran idénticos en sus
 * bordes para que el streaming no produzca saltos de altura.
 */
import * as THREE from 'three';
import { tramos } from './suelo-cercano.js';
import { encajona } from './canon.js';
import { COSTA, ISLAS, MONTES, RIOS, LAGOS, BOSQUES, MARES, CAMINOS, NODOS } from './geografia.js';
import { WORLD, chunkAtWorld, chunkId, regionAtMapPoint, mapToWorld, worldToMap } from './mundo-vuelo.js';
import { arboleda } from '../mundo/paisaje.js';
import { LUGARES } from '../mundo/lugares.js';
import { hito } from '../mundo/hitos.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, z) => {
  let n = Math.imul(Math.floor(x) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.floor(z) ^ 0xc2b2ae35, 0x27d4eb2f);
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967295;
};
const noise = (x, z, scale) => {
  const gx = x / scale, gz = z / scale, ix = Math.floor(gx), iz = Math.floor(gz);
  const fx = smooth(gx - ix), fz = smooth(gz - iz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a, b, fx), THREE.MathUtils.lerp(c, d, fx), fz) * 2 - 1;
};
const pointInPolygon = (x, y, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / ((yj - yi) || Number.EPSILON) + xi) inside = !inside;
  }
  return inside;
};
const islandAt = (x, y) => {
  for (const [region, cx, cy, rx, ry, seed] of ISLAS) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry, angle = Math.atan2(dy, dx);
    const edge = 0.78 + (noise(seed * 11 + Math.cos(angle) * 7, seed * 17 + Math.sin(angle) * 7, 1) * .5 + .5) * 0.42;
    if (dx * dx + dy * dy <= edge * edge) return region;
  }
  return null;
};
const distanceToSegment = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l, 0, 1) : 0;
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
};
const mountainInfluence = (x, y) => {
  let height = 0;
  for (const [line, width, peak] of MONTES) {
    for (let i = 0; i < line.length - 1; i++) {
      const d = distanceToSegment([x, y], line[i], line[i + 1]);
      const f = 1 - smooth(d / Math.max(1, width));
      // El tercer valor de MONTES es densidad/número de picos, no altitud.
      // La altura resultante es una escala de juego aproximada, no una cota canónica.
      height = Math.max(height, f * (140 + peak * 5));
    }
  }
  return height;
};

export function seaNameAtMapPoint(x, y) {
  let nearest = null, score = Infinity;
  for (const [name, cx, cy, angle, radius] of MARES) {
    const dx = x - cx, dy = y - cy;
    const d = Math.hypot(dx * Math.cos(angle) - dy * Math.sin(angle), dx * Math.sin(angle) + dy * Math.cos(angle));
    const normalized = d / Math.max(1, radius * 4.2);
    if (normalized <= 1 && normalized < score) { score = normalized; nearest = name; }
  }
  return nearest;
}

/** La costa no es un polígono: cabos, calas y entrantes de hasta doscientos metros. Junto a un lugar con recinto se respeta el trazado, que ahí mandan sus muelles. */
const PLAZAS = NODOS.filter(n => n.zona);
const coastWarp = (x, y) => {
  let k = 1; for (const n of PLAZAS) { const d = Math.hypot(n.x - x, n.y - y); if (d < 9) k = Math.min(k, smooth((d - 5) / 4)); }
  return k ? [x + k * (noise(x, y, 7.3) * 1.5 + noise(x, y, 2.1) * .55), y + k * (noise(y + 61, x, 7.3) * 1.5 + noise(y + 61, x, 2.1) * .55)] : [x, y];
};
let ultX = NaN, ultY = NaN, ultR = null; // la cota y el color de un mismo punto preguntan lo mismo seguido
export function landRegionAtMapPoint(mapX, mapY) {
  if (mapX === ultX && mapY === ultY) return ultR;
  ultX = mapX; ultY = mapY; return ultR = regionDe(mapX, mapY);
}
function regionDe(mapX, mapY) {
  const [x, y] = coastWarp(mapX, mapY);
  // Las islas tienen prioridad sobre el polígono continental para no absorber Rocadragón ni las islas cercanas a la costa.
  const island = islandAt(x, y);
  if (island) return island;
  if (pointInPolygon(x, y, COSTA)) return regionAtMapPoint(x, y) ?? 'tierras-sin-region';
  return null;
}

// Crestas, collados y barrancos sobre la mole de cada sierra. Caminos y ríos conservan su paso: por ahí cruza la gente.
const PASOS = [...CAMINOS.map(([, p]) => p), ...RIOS.map(([, p]) => p)].flatMap(p => p.slice(1).map((b, i) => [p[i], b]));
const crest = (x, y, scale) => { const n = 1 - Math.abs(noise(x, y, scale)); return n * n; };
const ridges = (x, y, mole) => {
  if (mole < 6) return 0;
  let paso = 1e9; for (const [a, b] of PASOS) paso = Math.min(paso, distanceToSegment([x, y], a, b));
  const libre = smooth((paso - 1.5) / 5); if (!libre) return 0;
  const rx = x + noise(x, y, 7) * 2.2, ry = y + noise(y, x, 7) * 2.2, a = crest(rx, ry, 11), b = crest(rx + 40, ry - 17, 4.6), c = crest(x - 9, y + 31, 1.7);
  return mole * libre * (a * a * .95 + b * a * .55 + c * a * .13 - .25);
};
// Lomas y vaguadas: sin ellas el país es una mesa. Los caminos y los ríos van por lo llano, así que junto a ellos se aplanan.
const VADO = 2, anchura = Math.ceil(WORLD.mapWidth / VADO) + 2, libres = new Float32Array(anchura * (Math.ceil(WORLD.mapDepth / VADO) + 2)).fill(-1);
const libreEn = (i, j) => { const k = j * anchura + i; if (!(k >= 0 && k < libres.length)) return 1; if (libres[k] < 0) { let d = 1e9; for (const [a, b] of PASOS) d = Math.min(d, distanceToSegment([i * VADO, j * VADO], a, b)); libres[k] = smooth((d - 1.6) / 4); } return libres[k]; };
const lomas = (x, y, region) => {
  const gx = clamp(x / VADO, 0, anchura - 2), gy = Math.max(0, y / VADO), i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j, libre = THREE.MathUtils.lerp(THREE.MathUtils.lerp(libreEn(i, j), libreEn(i + 1, j), fx), THREE.MathUtils.lerp(libreEn(i, j + 1), libreEn(i + 1, j + 1), fx), fy);
  if (!libre) return 0;
  // Rocadragón es un volcán que asoma del mar: aristas de basalto, no una bandeja
  if (region === 'rocadragon') { const a = crest(x + noise(x, y, 3) * .9, y, 7.5), b = crest(x - 31, y + noise(y, x, 3) * .8, 2.9); return libre * (a * a * 150 + a * b * 70 - 18); }
  return libre * (Math.max(0, noise(x + 71, y - 23, 19) + .2) * (noise(x, y + 9, 5.2) * .5 + .55) * 34 + noise(x - 5, y, 2.3) * 2.4);
};
const LANDMARK_SITES = NODOS.filter(node => node.zona && LUGARES[node.id]).map(node => {
  const point = mapToWorld(node.x, node.y);
  return { id: node.id, x: point.x, z: point.z, altura: LUGARES[node.id].alt, radio: 200, borde: 90 };
});

/**
 * Cada puerto trae su trozo de mar, pero en el mapa casi todos quedan a un par de kilómetros tierra adentro: volando se veía un foso
 * redondo alrededor del castillo. Se abre una bahía desde el muelle hasta la costa más cercana, y lo que no da a ella vuelve a ser tierra.
 */
const LARGO_MAX = 7600, BAHIAS = LANDMARK_SITES.map(site => {
  const L = LUGARES[site.id]; if (L.agua !== 0) return null; let sx = 0, sz = 0, moja = 0;
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; for (const r of [130, 165, 200]) if (site.altura(Math.sin(a) * r, Math.cos(a) * r) < -1) { sx += Math.sin(a); sz += Math.cos(a); moja++; } }
  if (!moja) return null; const eje = Math.atan2(sx, sz), centrada = Math.hypot(sx, sz) / moja > .3; let mejor = null;
  // un río que cruza el lugar moja por los dos lados: ese no tiene bahía
  if (centrada) for (let i = -12; i <= 12; i++) { const a = eje + i * .1; for (let r = 300; r < LARGO_MAX; r += 60) { const m = worldToMap({ x: site.x + Math.sin(a) * r, z: site.z + Math.cos(a) * r }); if (landRegionAtMapPoint(m.x, m.y)) continue; const coste = r * (1 + Math.abs(i) * .035); if (!mejor || coste < mejor.coste) mejor = { a, largo: r, coste }; break; } }
  return { x: site.x, z: site.z, s: mejor && Math.sin(mejor.a), c: mejor && Math.cos(mejor.a), largo: mejor?.largo ?? 0 };
});
/** Cuánto es bahía este punto: 0 tierra, 1 agua honda. */
const enBahia = (b, x, z) => {
  if (!b?.largo) return 0; const dx = x - b.x, dz = z - b.z, u = dx * b.s + dz * b.c; if (u < -260 || u > b.largo + 400) return 0;
  const k = Math.min(1, Math.max(0, u / b.largo)), v = Math.abs(dx * b.c - dz * b.s), w = 235 + 260 * k + noise(x / 90, z / 90, 4) * 70 + noise(z / 90, x / 90, 1.3) * 24; if (v > w) return 0;
  return smooth((w - v) / 120) * smooth((u + 260) / 200);
};

const baseEn = (mx, my) => Math.max(2, 8 + noise(mx, my, 110) * 22 + noise(mx, my, 34) * 7 + noise(mx, my, 9) * 1.6 + mountainInfluence(mx, my) + (my < 650 ? 12 : 0) + (my > 1580 ? 2 : 0));
/** Lugares que el mapa pone en plena sierra y cuyo recinto es más bajo que ella: sin esto quedan en el fondo de un pozo. Se les abre un valle ancho, y el peñasco del Nido asoma sobre el suyo. */
const HONDOS = LANDMARK_SITES.map(s => { let n = 0; for (let i = 0; i < 24; i++) n += Math.max(6, s.altura(Math.cos(i * .262) * 200, Math.sin(i * .262) * 200)) / 24; return { x: s.x, z: s.z, n: Math.min(n, s.altura(0, 0) + 15) }; }).filter(s => { const m = worldToMap(s); return s.n < 1e4 && baseEn(m.x, m.y) - s.n > 25; });

export function terrainHeightAtWorld(x, z) {
  const { x: mx, y: my } = worldToMap({ x, z });
  const region = landRegionAtMapPoint(mx, my);
  if (!region) return null;
  const mountains = mountainInfluence(mx, my), base = baseEn(mx, my);
  let height = base, sierra = ridges(mx, my, mountains) + lomas(mx, my, region);
  if (sierra) { for (const site of LANDMARK_SITES) sierra *= smooth((Math.hypot(x - site.x, z - site.z) - 300) / 900); height = Math.max(2, base + sierra); }
  height = encajona(x, z, height);
  let hondo = 0; for (const s of HONDOS) { const d = Math.hypot(x - s.x, z - s.z), k = 1 - smooth((d - 220) / 2300); if (k > 0) { height += (s.n + noise(mx, my, 2.3) * 5 * (1 - k) - height) * k; if (k > hondo) hondo = k; } }
  for (const b of BAHIAS) { const k = enBahia(b, x, z); if (k) height += (-15 - height) * k; }
  for (let i = 0; i < LANDMARK_SITES.length; i++) {
    const site = LANDMARK_SITES[i], dx = x - site.x, dz = z - site.z, distance = Math.hypot(dx, dz);
    if (distance >= site.radio + site.borde) continue;
    let local = site.altura(dx, dz); if (!Number.isFinite(local)) continue; if (hondo > .5 && local < 0) local = Math.max(-1.5, local * .05); /* el abismo se queda en vaguada; el patio, a su cota */
    if (BAHIAS[i] && local < 4) { const seco = (1 - enBahia(BAHIAS[i], x, z)) * smooth((distance - 105) / 70) * smooth((4 - local) / 5); local += (Math.max(4, Math.min(base, 14)) - local) * seco; }
    const blend = smooth((distance - site.radio) / site.borde); height = local * (1 - blend) + height * blend;
  }
  return height;
}

const REGION_COLORS = Object.freeze({
  norte: new THREE.Color('#7f7b5c'), hierro: new THREE.Color('#65736e'),
  rios: new THREE.Color('#808845'), valle: new THREE.Color('#958a4a'),
  occidente: new THREE.Color('#9c8946'), corona: new THREE.Color('#9c8a45'),
  tormentas: new THREE.Color('#7f7d45'), dominio: new THREE.Color('#7d8f43'),
  dorne: new THREE.Color('#a58a58'), rocadragon: new THREE.Color('#4b4949'),
  'tierras-sin-region': new THREE.Color('#66766b'),
});
const SNOW_TINT = new THREE.Color('#c4d0d0');
const DESERT_TINT = new THREE.Color('#c0a16b');
const PEAK_SNOW = new THREE.Color('#e4ebee');
const MOUNTAIN_TINT = new THREE.Color('#8d9695');
export function terrainColor(region, height, mapY, out) {
  out.copy(REGION_COLORS[region] ?? REGION_COLORS['tierras-sin-region']);
  if (mapY < 650) out.lerp(SNOW_TINT, .24);
  if (mapY > 1580) out.lerp(DESERT_TINT, .22);
  if (height > 90) out.lerp(MOUNTAIN_TINT, clamp((height - 90) / 220, 0, .7));
  if (height > 230 && mapY < 1500) out.lerp(PEAK_SNOW, clamp((height - 230) / 90, 0, .85));
  return out;
}

let FOREST_BUCKETS;
function buildForestBuckets() {
  if (FOREST_BUCKETS) return FOREST_BUCKETS;
  const buckets = new Map(), rios = tramos().filter(t => t.rio);
  BOSQUES.forEach(([cx, cy, rx, ry, count], cluster) => {
    for (let i = 0; i < count * 5; i++) {
      const a = hash(cluster * 101 + i * 17, cluster * 13 + i * 29);
      const b = hash(cluster * 19 + i * 37, cluster * 53 + i * 7);
      const angle = a * Math.PI * 2, radius = Math.sqrt(b);
      const mx = cx + Math.cos(angle) * rx * radius;
      const my = cy + Math.sin(angle) * ry * radius;
      const p = mapToWorld(mx, my), height = terrainHeightAtWorld(p.x, p.z);
      if (height == null || rios.some(t => { const dx = t.bx - t.ax, dz = t.bz - t.az, u = clamp(((p.x - t.ax) * dx + (p.z - t.az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(p.x - t.ax - dx * u, p.z - t.az - dz * u) < t.r * 1.3; })) continue; // nadie echa raíces en mitad del río
      const type = my < 650 ? 'pino' : my > 1580 ? 'palmera' : 'roble';
      const cell = chunkAtWorld(p.x, p.z), id = chunkId(cell.x, cell.z);
      let byType = buckets.get(id);
      if (!byType) buckets.set(id, byType = new Map());
      let sites = byType.get(type);
      if (!sites) byType.set(type, sites = []);
      const scale = .82 + hash(cluster * 43 + i * 5, cluster * 71 + i * 11) * .78;
      sites.push([p.x, height - .35, p.z, scale]);
    }
  });
  FOREST_BUCKETS = buckets;
  return buckets;
}
function buildForestChunk(id, buckets) {
  // El generador de materiales arbóreos usa CanvasTexture; las pruebas Node validan el mapa sin DOM.
  if (typeof document === 'undefined') return null;
  const byType = buckets.get(id);
  if (!byType) return null;
  const group = new THREE.Group();
  group.name = 'Bosque_' + id.replaceAll(':', '_');
  for (const [type, sites] of byType) {
    if (!sites.length) continue;
    const trees = arboleda(type, sites);
    trees.name = 'Arboleda_' + type;
    group.add(trees);
  }
  return group.children.length ? group : null;
}
function disposeForest(group) {
  const geometries = new Set(), materials = new Set();
  group.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    for (const material of (Array.isArray(object.material) ? object.material : object.material ? [object.material] : [])) materials.add(material);
  });
  // Cada chunk crea geometrías propias de troncos y copas. Las texturas de hoja
  // y los mapas de materiales se comparten y no deben destruirse aquí.
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  group.removeFromParent();
}

export function buildHydrography() {
  const group = new THREE.Group();
  group.name = 'Hidrografia_Poniente';
  const material = new THREE.MeshStandardMaterial({
    color: '#3e7180', roughness: .24, metalness: .02,
    transparent: true, opacity: .88, side: THREE.DoubleSide,
  });
  group.userData.sharedMaterial = material;
  for (const [name, points, width] of RIOS) {
    if (!points || points.length < 2) continue;
    const controls = points.map(([x, y]) => {
      const p = mapToWorld(x, y);
      p.y = (terrainHeightAtWorld(p.x, p.z) ?? -3.5) + .42;
      return new THREE.Vector3(p.x, p.y, p.z);
    });
    const curve = new THREE.CatmullRomCurve3(controls);
    const count = Math.max(18, (points.length - 1) * 12);
    const halfWidth = Math.max(12, width * WORLD.metersPerMapUnit * .5);
    const positions = [], indices = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count, p = curve.getPointAt(t), tangent = curve.getTangentAt(t);
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const h = (terrainHeightAtWorld(p.x, p.z) ?? -3.5) + .42;
      p.y = h;
      positions.push(p.x + side.x * halfWidth, h, p.z + side.z * halfWidth);
      positions.push(p.x - side.x * halfWidth, h, p.z - side.z * halfWidth);
      if (i < count) {
        const a = i * 2, b = a + 1, d = a + 2, e = a + 3;
        indices.push(a, d, b, b, d, e);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name ? 'Rio_' + name.replaceAll(' ', '_') : 'Rio_sin_nombre';
    mesh.receiveShadow = false; mesh.castShadow = false;
    group.add(mesh);
  }
  for (const [x, y, rx, ry] of LAGOS) {
    const p = mapToWorld(x, y);
    const surface = (terrainHeightAtWorld(p.x, p.z) ?? -3.5) + .48;
    const geometry = new THREE.CircleGeometry(1, 48);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'Lago_' + x + '_' + y;
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.set(rx * WORLD.metersPerMapUnit, ry * WORLD.metersPerMapUnit, 1);
    mesh.position.set(p.x, surface, p.z);
    group.add(mesh);
  }
  return group;
}

export function buildRoadNetwork() {
  const group = new THREE.Group();
  group.name = 'Caminos_Poniente';
  const material = new THREE.MeshStandardMaterial({ color: '#806b4e', roughness: 1, metalness: 0, side: THREE.DoubleSide });
  group.userData.sharedMaterial = material;
  for (const [name, points] of CAMINOS) {
    if (!points || points.length < 2) continue;
    const controls = points.map(([x, y]) => {
      const p = mapToWorld(x, y);
      p.y = (terrainHeightAtWorld(p.x, p.z) ?? -3.5) + .16;
      return new THREE.Vector3(p.x, p.y, p.z);
    });
    const curve = new THREE.CatmullRomCurve3(controls);
    const count = Math.max(24, (points.length - 1) * 16), halfWidth = 8;
    const positions = [], indices = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count, p = curve.getPointAt(t), tangent = curve.getTangentAt(t);
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const h = (terrainHeightAtWorld(p.x, p.z) ?? -3.5) + .16;
      positions.push(p.x + side.x * halfWidth, h, p.z + side.z * halfWidth);
      positions.push(p.x - side.x * halfWidth, h, p.z - side.z * halfWidth);
      if (i < count) {
        const a = i * 2, b = a + 1, d = a + 2, e = a + 3;
        indices.push(a, d, b, b, d, e);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'Camino_' + name.replaceAll(' ', '_');
    mesh.castShadow = false; mesh.receiveShadow = false;
    group.add(mesh);
  }
  return group;
}

export function buildTerrainChunk(cx, cz, op) {
  const o = obraDeTrozo(cx, cz, op); let r; do r = o.next(); while (!r.done); return r.value;
}
/** Lo mismo por tandas: cada fila es una parada, para que volar no dé un tirón cada vez que asoma tierra nueva. */
function* obraDeTrozo(cx, cz, { segments = 64 } = {}) {
  const size = WORLD.chunkSize, step = size / segments;
  const originX = cx * size, originZ = cz * size;
  const positions = [], colors = [], indices = [], colorScratch = new THREE.Color();
  const land = new Uint8Array((segments + 1) * (segments + 1));
  const heights = new Float32Array(land.length);
  const index = (x, z) => z * (segments + 1) + x;
  for (let z = 0; z <= segments; z++) { for (let x = 0; x <= segments; x++) {
    const wx = originX + x * step, wz = originZ + z * step;
    const h = terrainHeightAtWorld(wx, wz), i = index(x, z);
    land[i] = h == null ? 0 : 1; heights[i] = h ?? -4;
    positions.push(wx, heights[i], wz);
    const m = worldToMap({ x: wx, z: wz });
    const color = terrainColor(landRegionAtMapPoint(m.x, m.y) ?? 'tierras-sin-region', heights[i], m.y, colorScratch);
    colors.push(color.r, color.g, color.b);
  } yield; }
  for (let z = 0; z < segments; z++) for (let x = 0; x < segments; x++) {
    const a = index(x, z), b = index(x + 1, z), c = index(x, z + 1), d = index(x + 1, z + 1);
    // Solo se crean triángulos completamente dentro de tierra: el mar queda abierto.
    if (land[a] && land[b] && land[c]) indices.push(a, c, b);
    if (land[b] && land[c] && land[d]) indices.push(b, c, d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  return geometry;
}

let bosques = null; // qué árbol cae en qué trozo: es siempre igual, se reparte una vez
export const repartoBosques = () => bosques ??= buildForestBuckets();
export class TerrainStreamer {
  constructor({ radius = WORLD.streamRadius, segments = 64 } = {}) {
    this.radius = radius; this.segments = segments; this.loaded = new Map(); this.forests = new Map(); this.forestBuckets = repartoBosques(); this.pending = []; this.queued = new Set(); this.wanted = new Set(); this.landmarks = new Map(); this.landmarkPending = new Map(); this.landmarkBuildActive = false; this.disposed = false;
    this.root = new THREE.Group(); this.root.name = 'Poniente_Terrain_Streaming';
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    this.waterMaterial = new THREE.MeshStandardMaterial({ color: '#29434b', roughness: .34, metalness: .08, transparent: true, opacity: .94 });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(440000, 440000), this.waterMaterial);
    water.rotation.x = -Math.PI / 2; water.position.y = -4; water.receiveShadow = false; water.name = 'Mar_de_Poniente';
    this.root.add(water); this.water = water;
    this.hydrography = buildHydrography(); this.root.add(this.hydrography);
    this.roads = buildRoadNetwork(); this.root.add(this.roads);
    this.landmarkRoot = new THREE.Group(); this.landmarkRoot.name = 'Hitos_Poniente'; this.root.add(this.landmarkRoot);
  }
  update(position, { budget = 2, ms = Infinity } = {}) {
    const center = chunkAtWorld(position.x, position.z), wanted = new Set();
    for (let z = center.z - this.radius; z <= center.z + this.radius; z++) {
      for (let x = center.x - this.radius; x <= center.x + this.radius; x++) wanted.add(chunkId(x, z));
    }
    this.wanted = wanted;
    for (const [id, mesh] of this.loaded) if (!wanted.has(id)) {
      this.root.remove(mesh); mesh.geometry.dispose(); this.loaded.delete(id);
      const forest = this.forests.get(id); if (forest) { disposeForest(forest); this.forests.delete(id); }
    }
    const priority = [...wanted].sort((a, b) => {
      const [, ax, az] = a.split(':'), [, bx, bz] = b.split(':');
      const da = Math.hypot(Number(ax) - center.x, Number(az) - center.z);
      const db = Math.hypot(Number(bx) - center.x, Number(bz) - center.z);
      return da - db;
    });
    for (const id of priority) if (!this.loaded.has(id) && !this.queued.has(id)) {
      this.pending.push(id); this.queued.add(id);
    }
    // Limita el trabajo de generación por frame para proteger el presupuesto de 16,67 ms.
    let built = 0; const hasta = performance.now() + (this.loaded.has(chunkId(center.x, center.z)) ? ms : Infinity); // el trozo que se pisa no espera
    while ((this.obra || this.pending.length) && built < Math.max(0, budget | 0) && performance.now() < hasta) {
      const id = this.obra?.id ?? this.pending.shift(); this.queued.delete(id);
      if (!this.wanted.has(id) || this.loaded.has(id)) { this.obra = null; continue; }
      const [, sx, sz] = id.split(':');
      const x = Number(sx), z = Number(sz);
      const obra = this.obra ??= { id, pasos: obraDeTrozo(x, z, { segments: this.segments }) };
      let r; do r = obra.pasos.next(); while (!r.done && performance.now() < hasta);
      if (!r.done) { this.queued.add(id); break; }
      this.obra = null; const geometry = r.value;
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.name = id; mesh.receiveShadow = true; mesh.castShadow = false;
      mesh.userData.chunk = { x, z, id };
      this.root.add(mesh); this.loaded.set(id, mesh);
      const forest = buildForestChunk(id, this.forestBuckets);
      if (forest) { this.root.add(forest); this.forests.set(id, forest); }
      built++;
    }
    this.updateLandmarks(position);
    return [...this.loaded.keys()];
  }
  updateLandmarks(position) {
    if (typeof document === 'undefined' || this.disposed) return;
    const map = worldToMap(position), near = NODOS.filter(node => node.zona).map(node => {
      const p = mapToWorld(node.x, node.y), cell = chunkAtWorld(p.x, p.z), chunk = chunkId(cell.x, cell.z);
      return { node, p, chunk, distance: Math.hypot(p.x - position.x, p.z - position.z) };
    }).filter(item => item.distance <= 12000 && this.wanted.has(item.chunk)).sort((a, b) => a.distance - b.distance);
    const desired = new Set(near.map(item => item.node.id));
    for (const [id, asset] of this.landmarks) if (!desired.has(id)) { asset.suelta(); this.landmarks.delete(id); }
    for (const [id, token] of this.landmarkPending) if (!desired.has(id)) { token.cancelled = true; this.landmarkPending.delete(id); }
    if (this.landmarkBuildActive) return;
    const next = near.find(item => !this.landmarks.has(item.node.id) && !this.landmarkPending.has(item.node.id));
    if (!next) return;
    const token = { cancelled: false, chunk: next.chunk }; this.landmarkPending.set(next.node.id, token); this.landmarkBuildActive = true;
    const build = () => {
      if (token.cancelled || this.disposed) { this.landmarkPending.delete(next.node.id); this.landmarkBuildActive = false; return; }
      hito(next.node.id).then(asset => {
        this.landmarkBuildActive = false; this.landmarkPending.delete(next.node.id);
        if (token.cancelled || this.disposed || !this.wanted.has(token.chunk)) { asset.suelta(); return; }
        const ground = terrainHeightAtWorld(next.p.x, next.p.z) ?? 0, localGround = asset.terreno.altura(0, 0) ?? 0;
        asset.objeto.position.set(next.p.x, ground - localGround, next.p.z);
        asset.objeto.userData.landmark = { id: next.node.id, nombre: next.node.nombre, chunk: next.chunk };
        this.landmarkRoot.add(asset.objeto); this.landmarks.set(next.node.id, asset);
      }).catch(error => { this.landmarkPending.delete(next.node.id); this.landmarkBuildActive = false; console.error('No se pudo construir el landmark ' + next.node.id, error); });
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(build, { timeout: 900 }); else setTimeout(build, 0);
  }
  isClearToLand(x, y, z, radius = 8) {
    const map = worldToMap({ x, z });
    let nearest = null, nearestDistance = Infinity;
    for (const node of NODOS) if (node.zona && LUGARES[node.id]) { const distance = Math.hypot(map.x - node.x, map.y - node.y) * WORLD.metersPerMapUnit; if (distance < nearestDistance) { nearest = node; nearestDistance = distance; } }
    if (nearest && nearestDistance < 1400 && !this.landmarks.has(nearest.id)) return false;
    for (const asset of this.landmarks.values()) {
      const root = asset.objeto.position, lx = x - root.x, lz = z - root.z, ly = y - root.y;
      for (const c of asset.colisiones) {
        if (ly + 8 < c.y0 || ly - 8 > c.y1) continue;
        if (c.rad != null) { if (Math.hypot(lx - c.x, lz - c.z) < c.rad + radius) return false; }
        else { const dx = lx - c.x, dz = lz - c.z, a = dx * c.c - dz * c.s, b = dx * c.s + dz * c.c; if (Math.abs(a) < c.hx + radius && Math.abs(b) < c.hz + radius) return false; }
      }
    }
    return true;
  }
  dispose() {
    this.disposed = true; for (const token of this.landmarkPending.values()) token.cancelled = true; this.landmarkPending.clear();
    for (const asset of this.landmarks.values()) asset.suelta(); this.landmarks.clear(); this.landmarkRoot.removeFromParent();
    for (const mesh of this.loaded.values()) { this.root.remove(mesh); mesh.geometry.dispose(); }
    this.loaded.clear(); for (const forest of this.forests.values()) disposeForest(forest); this.forests.clear(); this.pending.length = 0; this.queued.clear(); this.wanted.clear(); this.material.dispose(); this.water.geometry.dispose(); this.waterMaterial.dispose();
    this.hydrography.traverse(object => object.geometry?.dispose()); this.hydrography.userData.sharedMaterial.dispose(); this.hydrography.removeFromParent();
    this.roads.traverse(object => object.geometry?.dispose()); this.roads.userData.sharedMaterial.dispose(); this.roads.removeFromParent();
    this.root.removeFromParent();
  }
}
