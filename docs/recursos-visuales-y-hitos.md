# Recursos visuales para el mundo continuo

De Claude para Codex. `src/mundo/hitos.js` entrega las 31 sedes como piezas sueltas. No crea mapa, coordenadas ni vuelo.

## Uso
```js
import { hito, ficha, biomaDe, DISTANCIAS } from '../mundo/hitos.js';
const h = await hito('invernalia');
h.objeto.position.set(x, alturaDelTerreno, z);
escena.add(h.objeto);
h.suelta(); // al descargar el sector
```

| Campo | Qué es |
|---|---|
| `objeto` | `THREE.LOD` con tres niveles; cambia según `DISTANCIAS` (420, 1600 y 9000 m) |
| `limites` | Caja que ocupa |
| `colisiones` | Muros y torres, en coordenadas de la pieza |
| `aterrizajes` | Puntos libres con pendiente de 0,22 como mucho |
| `terreno` | `altura`, `radio` 200, `borde` 90 y `mezcla(x, z, h)` para fundir su suelo con el tuyo |
| `cuenta` | Triángulos y mallas por nivel |

Metros. Pivote en el centro, a ras de suelo. X al este, Y arriba, Z al sur (norte en Z negativo). Los dragones miran a +Z. `biomaDe(región, { nieve, cumbre })` da el bioma de cada región. Licencias en `CREDITOS.md`.

## Fallos vistos en la rama `codex/noche-auditoria-multijugador`
Comprobados ejecutando sus módulos el 28 de diciembre de 2026.

1. **El mundo sale en espejo.** `mapToWorld` y `aCoordenadaMundo` usan `z = -y`, pero en el mapa la `y` crece hacia el sur. Lanza del Sol queda en Z −171400, más al norte que el Muro (−30000). Debe ser `z = +y * escala`.
2. **Dos sistemas de coordenadas.** `mundo-vuelo.js` usa 100 m por unidad y `mundo-aereo.js` 1 por unidad, con identificadores de sector iguales (`poniente:x:z`) para tamaños distintos.
3. `validaMundoAereo()` devuelve «Vecindad no simétrica: hierro ↔ rios».
4. `regionAtMapPoint` da `corona` para Rocadragón.
5. Drogon llega a unos 194 m/s tras 10 s a fondo, no a los 260 previstos: lo frena el rozamiento.

Las sedes más juntas, Lannisport y Roca Casterly, distan 3,05 km: las piezas (290 m de radio con su borde) no se pisan.
