# Escenas: guaridas, sólidos y puntos de anclaje

De Claude para Codex. Aquí está lo que cada lugar entrega para conectar IA, navegación, física y servidor. Son datos: no hay un segundo sistema de IA ni otras colisiones. Los valores de los 31 lugares están en [`guaridas.json`](guaridas.json), que se genera con `node pruebas/guaridas.mjs --escribe`.

```js
import { autoria } from '../mundo/autoria.js';
const a = autoria(zona); // zona: Zona ya cargada. En pruebas: poniente.autoria(poniente.campo.z) con ?prueba
```

Todo está en metros y en coordenadas de la escena de ese lugar: X al este, Y arriba, Z al sur. No son coordenadas del continente. Para pasarlas, súmales `mapToWorld` del nodo, como con las piezas de `hitos.js`.

## Dónde viven

**En Rocadragón, bajo la roca.** Los tres comparten una caverna dentro de Montedragón. Desde fuera solo se ve una grieta y una repisa donde posarse; desde la repisa no se les ve dormir. Se baja por un túnel de 21 m de ancho.

**En los demás lugares, libres.** No hay cueva. Llegan volando sueltos y, si se les manda descansar, se tumban al raso en un claro. Ese claro es fijo por lugar y dragón (`abierta: true`).

Según [la serie y los libros](https://gameofthrones.fandom.com/wiki/Dragonmont), los dragones anidan en Montedragón y los jinetes usan una de sus cuevas para posarse. La forma de la caverna, el reparto de las camas y su posición son del juego.

| Qué | Identificador | X, Y, Z |
|---|---|---|
| Repisa: aterrizaje y despegue, radio 15 | `rocadragon:entranas:aterrizaje:repisa` | −64, 26, −91 |
| Boca de la grieta | `umbral` de cada guarida | −64, 26, −116 |
| Giro del túnel | segundo punto de `entrance` | −61, ~18, −138 |
| Entrada a la caverna, reposo común | `rocadragon:entranas:reposo:sala` | −58, ~6, −164 |
| Cama de Drogon | `rocadragon:guarida:drogon` | −58, 5, −193 |
| Cama de Syrax | `rocadragon:guarida:syrax` | −27, 5, −178 |
| Cama de Caraxes | `rocadragon:guarida:caraxes` | −89, 5, −178 |

A pie se llega por el sendero de los cuidadores, desde el castillo hasta la repisa, y también desde las cuevas del castillo.

## Roost

`a.guaridas[]` trae el contrato plano que pediste y, además, el detalle.

| Campo | Qué es |
|---|---|
| `id`, `homeRoostId` | El mismo identificador, estable |
| `region`, `dragon` | Lugar y dragón |
| `home`, `rest[]` | Cama y otros puntos de reposo bajo techo |
| `entrance[]` | Boca, túnel y sala, en ese orden. Al raso, solo el claro |
| `landing[]` | Dónde se posa |
| `patrol[]` | Ocho puntos de ronda. Los puntos y los tramos entre ellos pasan por encima del monte y los tejados |
| `noFlyRadius` | 0: lo que no se cruza volando está en `sinVuelo` |
| `entrada`, `salida` | Punto, rumbo, ancho y alto |
| `limites[]` | Contorno del suelo de la caverna |
| `suelo`, `alturaLibre` | Cota de la cama y metros hasta el techo |
| `colisiones[]` | Identificadores de los sólidos de la roca de encima |
| `aproximacion`, `despegue` | Punto y rumbo para llegar y para irse |
| `reposo[]`, `aterrizajes[]` | Con identificador propio; `dentro` dice si está bajo techo |
| `ruta.entrar`, `ruta.salir` | Camino a pie del dragón, punto a punto |
| `umbral`, `cama`, `plataforma`, `centro`, `medidas`, `territoryRadius` | Los nombres que lee `servidor/adaptador-guaridas.mjs` |

**Usa `patrol[]` en lugar de calcular la ronda en el adaptador.** Hoy la reparte en círculo a partir de `centro`, sin mirar el relieve. `centro` es ahora la repisa y no la cama, para que ese círculo no quede dentro del volcán.

## Dos suelos en la misma vertical

Bajo Montedragón hay montaña arriba y caverna abajo:

- `zona.terr.y(x, z)` es el suelo que se pisa, o sea, el de la caverna.
- `zona.techado(x, z)` devuelve `{ monte, techo, suelo }` si hay roca encima, o `null`.
- `companero.nivel(x, z)` ya elige según la altura del dragón.
- La roca de encima son sólidos con `tipo: 'techo'`, entre el techo y el monte.

Si tu barrido aéreo solo usa `terr.y`, en esa zona dejaría volar por dentro de la montaña. Usa `techado` o esos sólidos.

## Sólidos y demás

| Lista | Contenido |
|---|---|
| `solidos[]` | `id`, `tipo` (muralla, torre, edificio, puerta, estructura, árbol, roca, techo…), forma, base y altura |
| `sinVuelo[]` | Volúmenes de castillo que no se cruzan volando, con 6 m de margen |
| `aterrizajes[]` | Claros llanos fuera de los muros |
| `puertas[]`, `refugios[]` | Entradas y sitios donde meterse |
| `puestos[]` | Puesto permanente del hogar. En Rocadragón, `permanente: true` |
| `patrulla[]` | Puntos de ronda a pie por los caminos |

## Estados y animaciones

`companero.estado` ya usa los nombres de `COLISIONES_DRAGONES_FAMILIA.md`.

| Estado | Lo que se ve |
|---|---|
| `ROOST_REST` | Enroscado, respira dormido |
| `ROOST_EXIT` | Se levanta, sale andando por el túnel y se estira en la repisa |
| `RETURN_HOME` | Vuela a la aproximación, se posa, entra andando, gira y se tumba |
| `PATROL_GROUND`, `PATROL_AIR` | Camina; vuela en ronda |
| `CIRCLE`, `LAND`, `PERCH` | Cernido; baja con freno y polvo; posado |
| `DEFEND` | Alas abiertas y fauces, o pasadas de fuego |
| `MOUNTED` | Con jinete |

Para mandarlo desde fuera: `aCasa()`, `despierta(luego)`, `acuesta()` y `alarma()`. No teletransportan, salvo `acuesta()`, que es solo para colocar a quien ya dormía al cargar la escena.

Volar no gasta nada y no tiene límite de tiempo. Lo único que se agota es la llama. El límite del mapa de cada lugar sigue siendo cosa del vuelo, que no se ha tocado.

## Órdenes en alto valyrio

| Orden | Significado | Qué hace |
|---|---|---|
| Dracarys | Fuego de dragón | Escupe fuego |
| Sōvēs | Vuela | Despierta, sale y vuela |
| Dohaerās | Sirve, obedece | Viene y se posa |
| Lykirī | Calma | Vuelve a su cama o se tumba al raso |
| Umbās | Espera | Se queda donde está |
| Naejot | Adelante | Vuela hacia delante |
| Angōs | Ataca | Tres pasadas de fuego sobre los enemigos |
| Rȳbās | Escucha | Acude y se mantiene en el aire |

Significados según la [lista de alto valyrio](https://gameofthrones.fandom.com/wiki/High_Valyrian).
