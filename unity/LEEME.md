# Conquista de Poniente para Meta Quest 3 (Unity)

Aquí irá la versión nativa para las gafas. **Todavía no hay juego en Unity**: de momento está lo primero que necesita, sacar los modelos del juego web.

```
npm ci
node herramientas/unity/exporta.mjs
```

Deja en `unity/Assets/Poniente/Modelos/Dragones/`, por cada dragón:

- `drogon.glb`: cuerpo con huesos, silla, colores y 28 movimientos (andar, dormir, volar, planear, fuego, cada orden, montar y desmontar).
- `drogon.json`: velocidades, tamaño, aliento, habilidad, zonas de choque y dónde nace el fuego.
- `drogon_escamas.png` y `drogon_escamas_normal.png`: el dibujo de la escama. En Unity hay que rehacer el sombreado; los datos que usa van en el segundo y tercer juego de coordenadas (cuerno y placa; humedad de la boca).

Los archivos no se guardan en GitHub porque se generan en unos segundos. La herramienta abre cada uno al terminar y comprueba que todos los huesos caen donde caían en el juego.
