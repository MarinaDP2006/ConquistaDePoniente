# Orden de trabajo para Claude: continuar aquí

Rama `claude/animaciones-hud-tactil`, creada de nuevo desde `main` después de fusionar el PR 15. Quien retome esto lee primero este archivo.

## Reparto vigente (actualizado el 28-12-2026)
- **Claude**: animaciones, interfaz, HUD, menús, identidad visual por casa y diseño/implementación de los controles táctiles. Debe coordinar el contrato con Codex antes de reemplazar módulos del núcleo de entrada. Puede seguir mejorando escenarios, modelos, materiales y recursos visuales.
- **Codex**: audio, rendimiento, calidad gráfica adaptativa, pruebas automáticas y de integración en móvil/PC, streaming del mundo y terreno, vuelo global y robustez técnica de NPC/diálogos. También mantiene la arquitectura y los contratos de entrada que necesite la interfaz.
- **Muse**: apoyo de diseño, coherencia narrativa/canon y revisión de contenido, siguiendo las prioridades de la directora.
- **Regla de integración**: Claude es propietario visual de HUD y controles táctiles; Codex es propietario de rendimiento, calidad adaptativa y pruebas. No mantener dos implementaciones de joysticks ni editar en paralelo los mismos archivos. Acordar primero la API y luego integrar por PR.

## Hecho
- **Dragones bajo Montedragón** (`src/mundo/entranas.js`, `src/dragones/guarida.js`): una grieta y una repisa por fuera; por dentro, túnel y caverna con las tres camas. Decisión de la directora: nada de cuevas a la vista en campo abierto, y fuera de Rocadragón los dragones van libres y duermen al raso. Coordenadas, identificadores y contrato para Codex en `docs/autoria-escenas.md` y `docs/guaridas.json`.
- **Órdenes** Angōs (ataca) y Rȳbās (escucha), además de las seis de antes.
- **Vida diaria y escolta** (`src/mundo/rutina.js`, `src/personajes/clips.js`): oficios, charlas, gente que se esconde y sale al volver la calma, y escolta en cuña.
- **Interiores** (`src/mundo/interiores.js`): casas, torres, salones, cripta de Invernalia y cuevas de Rocadragón.
- **Tres dragones con esqueletos distintos** (`src/dragones/dragon.js`): Drogon, Syrax y Caraxes, según la serie y los libros. Cada uno con su habilidad.
- **Dragones realistas** (`src/dragones/escultura.js`): cuerpo, músculos y cráneo son una sola superficie, sin costuras. Escamas en relieve de dos tamaños, párpados, ollares, encías, dientes desiguales y alas de borde gastado que dejan pasar el sol. Las proporciones se cambian en `DRAGONES`, con `perfil`, `musculo`, `pata`, `placa` y `ollar`. Para verlos: `/taller/dragones.html?v=cara`, `perfil` o `fuego`.
- **Escenarios**: piedra, techos y suelos con fotografías CC0, muros en talud, contrafuertes, ventanas y saeteras (`obra.js`, `texturas.js`, `paisaje.js`, `lugares.js`).
- **Luz más realista** (`src/cliente/nucleo/contacto.js`): sombra de contacto a media resolución, sombras sin tinte azul, colores menos saturados, suelos gastados y ventanas que solo brillan con poca luz. Se apaga con los efectos de imagen, en Ajustes. **Para Codex**: añade trabajo a la tarjeta gráfica y su coste no está medido; la calidad automática puede quitarlo con el ajuste `pos`.
- **Caras y ropa** (`src/personajes/persona.js`, `fichas.js`, `taller.js`): piel con poros, rubor y labios, mechones en las melenas largas, barbas de borde suave, rasgos propios para veinte personajes y telas que ya no se retuercen en hombros y sisas. Para verlas: `/taller/personas.html?vista=cara&ids=ned,cersei`.
- **Lugares oscuros**: los cielos `tormenta` y `volcan` tienen ahora luz que marca el relieve (`paisaje.js`).
- **Interfaz por casa**: marcos, formas y letra propios (`estilos/casas.css`, `estilos/marcos.js`).
- **Gente en cada lugar**: guardias, pueblo y bandas con los que se habla o se pelea (`src/mundo/gente.js`, `datos/pueblo.js`).
- **Piezas para el mapa de Codex**: `src/mundo/hitos.js`, con contrato en `docs/recursos-visuales-y-hitos.md`.

## Ver la rama en Render
https://conquista-de-poniente-vista.onrender.com es un sitio estático con la rama de Claude. Se actualiza solo con cada subida. Es solo un jugador y no guarda nada en servidor. El nombre `conquista-de-poniente` queda libre para el servicio multijugador de Codex: que no cambie ni borre el de vista.

## Pruebas
| Prueba | Último resultado |
|---|---|
| `npm run build` | Bien |
| `node pruebas/campana.mjs` | 105219 comprobaciones, 0 fallos |
| `node pruebas/humo.mjs` | 56 comprobaciones, 0 fallos |
| `node pruebas/fases.mjs` | 19 de 19 recorridos |
| `node pruebas/zonas.mjs` | 31 de 31 lugares |
| `node pruebas/gente.mjs` | 18 bien, 0 mal |
| `node pruebas/hitos.mjs` (con `URL0=http://localhost:5173/` y Vite abierto) | 31 bien, 0 mal |

Arreglado en esta tanda: la llama de los dragones salía desviada, un combate no cortaba la charla con un vecino, Drogon solo se podía montar desde debajo y los mandos desaparecían en ventanas estrechas.

Pasa `humo.mjs` sin nada más corriendo: con la máquina cargada, el caso de los ajustes gráficos se queda sin tiempo.

## Falta, por orden
- Mixamo: exportar nuestros modelos (guardia, aldeano, noble, marinero) y probar deformaciones. Bloqueado para publicar hasta aclarar la licencia con Adobe.
- Ejércitos en marcha, barcos con remeros y batallas navales como parte visible del mundo.
- Repasar uno a uno los puntos de `Fallos web.md` con la web ya desplegada.
0. Caras: ya se distinguen, pero el pelo corto sigue algo compacto y las capas caen rectas por la espalda. Compararlas con las de Codex y quedarse con las mejores.
1. Unir con el mapa y el vuelo de Codex (el espejo norte-sur ya está corregido; pendientes en `docs/recursos-visuales-y-hitos.md`) y pasar las pruebas de integración.
2. Terreno y vegetación por región para el mundo continuo, más allá de los 200 m de cada sede.
3. Los 27 personajes están vistos de cuerpo entero, ropa y blasón incluidos. Falta contrastar los detalles pequeños (joyas, costuras, armas) con las fichas de las wikis.
4. Alto contraste y movimiento reducido: visto el consejo en todas las casas menos Baratheon, y pausa y mapa en seis. Falta mirar diálogo, ajustes y tratado.
5. Medir FPS en una tarjeta gráfica real. Aquí no hay; el PC de la directora tiene una RTX 3050.
6. Que alguien lo juegue a mano: la dificultad solo la ha probado un jugador automático.

## Decisión cerrada de la directora
Syrax, de Rhaenyra, sustituye a Meraxes. Dragones finales: Drogon, Syrax y Caraxes.
