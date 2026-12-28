// Primera capa de datos del mundo abierto. Derivada de la cartografía estratégica existente.
// Las fronteras regionales organizan streaming y ambientación; nunca bloquean el vuelo.
import { REGIONES, NODOS } from './geografia.js';

export const ESCALA_CARTOGRAFICA = Object.freeze({
  minX: 0, maxX: 1050, minY: -60, maxY: 1900,
  // Unidades abstractas del mapa, NO kilómetros.
  sector: 250,
  solape: 80,
});

export const REGIONES_AEREAS = Object.freeze({
  norte: ['valle', 'rios'],
  hierro: ['occidente', 'rios'],
  rios: ['norte', 'valle', 'occidente', 'corona', 'dominio'],
  valle: ['norte', 'rios', 'corona'],
  occidente: ['hierro', 'rios', 'dominio', 'corona'],
  corona: ['rios', 'valle', 'occidente', 'dominio', 'tormentas', 'rocadragon'],
  rocadragon: ['corona', 'tormentas'],
  tormentas: ['corona', 'rocadragon', 'dominio', 'dorne'],
  dominio: ['occidente', 'rios', 'corona', 'tormentas', 'dorne'],
  dorne: ['dominio', 'tormentas'],
});

export const ALTITUD_VUELO = Object.freeze({
  suelo: 0,
  baja: 18,
  media: 65,
  alta: 150,
  techoTecnico: 320,
});

export function aCoordenadaMundo(x, y, altura = 0) {
  return Object.freeze({ x, y: altura, z: -y });
}

export function aCoordenadaMapa(posicion) {
  return Object.freeze({ x: posicion.x, y: -posicion.z });
}

export function sectorDe(x, y, tam = ESCALA_CARTOGRAFICA.sector) {
  return Object.freeze({
    x: Math.floor((x - ESCALA_CARTOGRAFICA.minX) / tam),
    y: Math.floor((y - ESCALA_CARTOGRAFICA.minY) / tam),
  });
}

export function idSector(x, y) {
  const s = sectorDe(x, y);
  return `poniente:${s.x}:${s.y}`;
}

export function regionContiene(regionId, x, y) {
  const poligono = REGIONES[regionId]?.p;
  if (!poligono?.length) return false;
  let dentro = false;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const [xi, yi] = poligono[i], [xj, yj] = poligono[j];
    const cruza = ((yi > y) !== (yj > y)) &&
      (x < (xj - xi) * (y - yi) / ((yj - yi) || Number.EPSILON) + xi);
    if (cruza) dentro = !dentro;
  }
  return dentro;
}

export function regionesEn(x, y) {
  return Object.keys(REGIONES).filter(id => regionContiene(id, x, y));
}

export function puntosDeInteresAereos() {
  return NODOS.map(n => Object.freeze({
    id: n.id, nombre: n.nombre, x: n.x, y: n.y,
    region: n.region, aterrizaje: Boolean(n.zona), tipo: n.base ? 'sede' : 'asentamiento',
  }));
}

export function validaMundoAereo() {
  const errores = [];
  for (const [id, vecinos] of Object.entries(REGIONES_AEREAS)) {
    if (!REGIONES[id] && id !== 'rocadragon') errores.push(`Región aérea sin región cartográfica: ${id}`);
    for (const vecino of vecinos) {
      if (!REGIONES_AEREAS[vecino]) errores.push(`Vecindad ${id} → ${vecino} no declarada`);
      else if (!REGIONES_AEREAS[vecino].includes(id)) errores.push(`Vecindad no simétrica: ${id} ↔ ${vecino}`);
    }
  }
  for (const n of NODOS) {
    if (!REGIONES_AEREAS[n.region]) errores.push(`Nodo ${n.id} sin región aérea: ${n.region}`);
    if (n.x < ESCALA_CARTOGRAFICA.minX || n.x > ESCALA_CARTOGRAFICA.maxX ||
        n.y < ESCALA_CARTOGRAFICA.minY || n.y > ESCALA_CARTOGRAFICA.maxY) {
      errores.push(`Nodo fuera de los límites cartográficos: ${n.id}`);
    }
  }
  return errores;
}
