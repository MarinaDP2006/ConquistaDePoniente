# 🐉 recursos-visuales-y-hitos

> Conquista de Poniente — documentación viva del proyecto.

# Recursos visuales para el mundo continuo

De Claude para Codex. `src/mundo/hitos.js` entrega las 31 sedes como piezas sueltas. No crea mapa, coordenadas ni vuelo.

## Uso
```js
import { hito, ficha, biomaDe, DISTANCIAS } from '../mundo/hitos.js';
const h = await hito('invernalia');
const { x, z } = mapToWorld(nodo.x, nodo.y); // de src/mapa/mundo-vuelo.js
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

Metros. Pivote en el centro, a ras de suelo. X al este, Y arriba, Z al sur (norte en Z negativo). Los dragones miran a +Z. Cada dragón son unos 130000 triángulos de cerca; `detalle: .3` los deja en unos 30000. Se esculpen al crearlos (menos de medio segundo en esta máquina) y las copias salen de caché: `dragon.js` y `escultura.js` van siempre juntos. `biomaDe(región, { nieve, cumbre })` da el bioma de cada región. Licencias en `CREDITOS.md`.

La única autoridad de coordenadas es `mapToWorld`/`worldToMap` de `src/mapa/mundo-vuelo.js` (rama de Codex): `x = (mapX - 500) * 100`, `z = (mapY - 980) * 100`. Las piezas no llevan mapa ni escala propios.

`hitos.js` es idéntico en las dos ramas. No espera a las fotografías: las texturas aparecen al cargar. Quien quiera esperarlas en esta rama puede usar `fotosListas()` de `texturas.js`.

## Evidencia visual
`pruebas/capturas/hitos/` tiene 17 capturas de navegador a 2560×1440: Invernalia, el Muro, Pyke, Nido de Águilas, Aguasdulces, Harrenhal, Roca Casterly, Desembarco del Rey, Rocadragón, Bastión de Tormentas, Tarth, Altojardín, Antigua y Lanza del Sol, más Gran Wyk, Diez Torres y Lannisport para islas y mares. Son la obra de cerca (nivel 0) sobre su propio terreno, no el mapa continuo. Se rehacen con `node pruebas/hitos-capturas.mjs [filtro]`.

Desembarco del Rey cambió al revisarlas: la Fortaleza Roja estaba sobre el agua. Ahora corona la Colina de Aegon, con el Gran Septo en la de Visenya, Pozo Dragón en la de Rhaenys y la ciudad amurallada entre las tres. Las formas y tamaños son una interpretación a escala de juego.

## Estado de la rama `codex/noche-auditoria-multijugador`
Comprobado ejecutando sus módulos en el commit `5e73287`, el 28 de diciembre de 2026.

- **Resuelto:** la orientación. El Muro queda en Z −68000 y Lanza del Sol en Z 73400.
- **Bien:** 25 de sus 26 lugares pasan `pruebas/hitos.mjs`.
- **Pendiente:** Rocadragón apenas se aligera de lejos (83108 → 76952 triángulos). En `lugares.js`, la función `dr` debe usar `detalle: o.nivel ? .3 : .7`, como en esta rama.
- **Pendiente:** `regionAtMapPoint` da `corona` para Rocadragón y nada para Pyke, Diez Torres y Gran Wyk.
- **Pendiente:** `mundo-aereo.js` sigue en la rama, solo lo usa su prueba, y `validaMundoAereo()` devuelve «Vecindad no simétrica: hierro ↔ rios».
- **Pendiente:** `src/cliente/datos/voces.js` aún nombra a Meraxes en boca de Rhaenyra.

Las sedes más juntas, Lannisport y Roca Casterly, distan 3,05 km: las piezas (290 m de radio con su borde) no se pisan.

### Revisión de `e24d94b` (28-12-2026)
Probado en una copia local de la rama, sin tocarla.

- **Bien:** con la corrección de abajo, el vuelo abre en Rocadragón con el Drogon y el castillo de esta rama. Pasan `mundo-vuelo`, `mundo-terreno`, `mapa` e `inventario`.
- **Roto en PC: no se puede volar.** `principal.js:80` llama a `quitaTactil?.setMode('dragon')`, pero sin pantalla táctil `instalaTactil` devuelve una función sin `setMode`. Sale «No se ha podido iniciar el vuelo» y por eso falla «Prueba de vuelo en navegador». Con `quitaTactil?.setMode?.('dragon')` abre.
- **Roto: el mapa falla al elegir un destino abierto.** Las fichas ya no tienen transporte, `calculaRuta(…, undefined)` devuelve `[]` y `curva([])` lanza `[0] is not iterable` en cada fotograma. En `mapa.js`, `rt` debe quedarse en `null` si la ruta sale vacía.
- **CI, humo:** además del error del mapa, cada `404 /api/session` cuenta como fallo. La prueba sirve el juego sin el servidor de Node.
- **Para unir las dos ramas:** chocan 38 archivos; 16 no son instrucciones, y los peores son `fichas.js` (24 choques) y `principal.js` (6). En `fichas.js`, `dragon.js`, `casas.css` y los blasones conviene partir de esta rama; en `entrada.js`, `jugador.js`, `ajustes.js`, `src/mapa` y el servidor, de la de Codex.
- **Visto en el vuelo:** el suelo es de un solo color y muy oscuro. `biomaDe(region)`, de `hitos.js`, da el paisaje de cada región.
- Siguen igual la región de Rocadragón, Pyke, Diez Torres y Gran Wyk, la vecindad `hierro ↔ rios`, el detalle de Rocadragón de lejos y Meraxes en `voces.js`.
