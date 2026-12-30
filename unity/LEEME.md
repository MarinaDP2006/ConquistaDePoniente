# Conquista de Poniente para Meta Quest 3 (Unity)

Aquí irá la versión nativa para las gafas. **Todavía no hay juego en Unity**: de momento está lo primero que necesita, sacar los modelos del juego web.

```
npm ci
node herramientas/unity/exporta.mjs
```

Tarda alrededor de un minuto y medio y deja unos 750 MB en `unity/Assets/Poniente/Modelos/`. Con nombres (`exporta.mjs drogon daemon`) hace solo esos.

**`Dragones/`**, por cada uno:

- `drogon.glb`: cuerpo con huesos, silla, colores y 28 movimientos (andar, dormir, volar, planear, fuego, cada orden, montar y desmontar).
- `drogon.json`: velocidades, tamaño, aliento, habilidad, zonas de choque y dónde nace el fuego.
- `drogon_escamas.png` y `drogon_escamas_normal.png`: el dibujo de la escama. El sombreado hay que rehacerlo en Unity; sus datos van en el segundo y tercer juego de coordenadas (cuerno y placa; humedad de la boca).

**`Personajes/`**, los 27 con su ropa:

- `daemon.glb`: 47 movimientos (andar, correr, guardia, nueve golpes, montar, hablar, caer...), gestos de la cara y las armas sueltas para poder quitarlas. Robin es un crío: no pelea.
- `daemon.json`: altura, casa, nombres de las piezas y duración de cada movimiento.
- El vuelo de capas y faldas, las arrugas y el brillo del terciopelo los hace el sombreado de la web y hay que rehacerlos. Cuánto ondea cada punto va en el segundo juego de coordenadas.
- Barbas, pieles y mechones necesitan «Alpha Clipping» con suavizado MSAA; si no, se ven bastos.

**De lejos, más ligeros.** Dentro del mismo archivo, cada dragón y cada persona lleva otras tres versiones, con el mismo esqueleto y los mismos movimientos:

| | Persona | Dragón |
|---|---|---|
| entera | unos 98.000 triángulos | 61.000 a 76.000 |
| `media_...` | desde 4 m, unos 31.000 | desde 25 m, 26.000 |
| `lejos` | desde 12 m, unos 9.300 | desde 70 m, 8.000 |
| `minima` | desde 35 m, unos 1.800 | desde 300 m, 1.500 |

- Al abrir el archivo se ven **las cuatro a la vez**: en Unity hay que repartirlas en un «LOD Group». Las distancias y los nombres de las piezas están en `niveles`, dentro del `.json`.
- `lejos` y `minima` van en una sola pieza ya pintada, sin fotos; las armas y fundas, aparte, para poder quitarlas.
- Los gestos de la cara solo están en la entera. En los dragones, la silla y los ojos valen para la entera y la `media`.
- Las distancias salen de lo que las Quest 3 llegan a distinguir (unos 0,7 mm por metro). En unas gafas de verdad no se han probado.

**`Lugares/`**, de momento Rocadragón:

- `rocadragon.glb`: isla, volcán, castillo, casas, barcos y la cueva de los dragones. Las estatuas van aligeradas y el color del terreno, ya pintado en una imagen.
- `rocadragon.json`: 287 choques (cajas y cilindros), dónde empiezas, camas y rutas de los dragones, fuegos, sol, niebla y textos de lo que se mira.
- `rocadragon_cielo.png`: el cielo desplegado, para un «Skybox/Panoramic».
- `rocadragon_detalle_*.png`: el grano del suelo, el camino y la roca, para las «Detail Inputs» del material de Unity. Sin ellas el suelo se ve borroso a los pies.
- No van el oleaje, el fuego, el humo, la ceniza, el ondear de los estandartes ni las manchas de lluvia en la piedra: son sombreados de la web y hay que rehacerlos. Tampoco hierba, árboles ni interiores.

Las fotos de piedra, madera, teja y suelo son de Poly Haven y ambientCG (CC0).

Los cuerpos, la piel, el pelo y la ropa base de las personas salen de MakeHuman y HumanForge (ver `documentacion/CREDITOS.md`). Los dragones, la ropa de cada casa, las armas y los movimientos son del juego.

Los archivos no se guardan en GitHub porque se generan solos. La herramienta abre cada uno al terminar y comprueba que los huesos y la piel caen donde caían en el juego.
