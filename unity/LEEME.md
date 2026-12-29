# Conquista de Poniente para Meta Quest 3 (Unity)

Aquí irá la versión nativa para las gafas. **Todavía no hay juego en Unity**: de momento está lo primero que necesita, sacar los modelos del juego web.

```
npm ci
node herramientas/unity/exporta.mjs
```

Tarda alrededor de un minuto y deja unos 600 MB en `unity/Assets/Poniente/Modelos/`. Con nombres (`exporta.mjs drogon daemon`) hace solo esos.

**`Dragones/`**, por cada uno:

- `drogon.glb`: cuerpo con huesos, silla, colores y 28 movimientos (andar, dormir, volar, planear, fuego, cada orden, montar y desmontar).
- `drogon.json`: velocidades, tamaño, aliento, habilidad, zonas de choque y dónde nace el fuego.
- `drogon_escamas.png` y `drogon_escamas_normal.png`: el dibujo de la escama. El sombreado hay que rehacerlo en Unity; sus datos van en el segundo y tercer juego de coordenadas (cuerno y placa; humedad de la boca).

**`Personajes/`**, los 27 con su ropa:

- `daemon.glb`: 47 movimientos (andar, correr, guardia, nueve golpes, montar, hablar, caer...), gestos de la cara y las armas sueltas para poder quitarlas. Robin es un crío: no pelea.
- `daemon.json`: altura, casa, nombres de las piezas y duración de cada movimiento.
- El vuelo de capas y faldas, las arrugas y el brillo del terciopelo los hace el sombreado de la web y hay que rehacerlos. Cuánto ondea cada punto va en el segundo juego de coordenadas.
- Barbas, pieles y mechones necesitan «Alpha Clipping» con suavizado MSAA; si no, se ven bastos.

Los cuerpos, la piel, el pelo y la ropa base de las personas salen de MakeHuman y HumanForge (ver `documentacion/CREDITOS.md`). Los dragones, la ropa de cada casa, las armas y los movimientos son del juego.

Los archivos no se guardan en GitHub porque se generan solos. La herramienta abre cada uno al terminar y comprueba que los huesos y la piel caen donde caían en el juego.
