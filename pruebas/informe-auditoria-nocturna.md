# Auditoría nocturna: resultados verificados

Fecha: 2026-12-28 (UTC), actualización tras Actions #134
Rama de trabajo: `codex/noche-auditoria-multijugador`
Base del PR: `main`
Estado: auditoría parcial; no aprobar ni fusionar.

## Alcance vigente leído
- Juego web para PC, campaña aproximada de 10 horas.
- Modo individual y multijugador.
- 20 misiones principales y 5 secundarias.
- Poniente de los libros; mapa 2D y viaje rápido.
- Sin caballos. Dragón solo dentro de la zona actual.
- Sin selector de trajes; vestimenta fija por personaje.
- Emblemas fieles al canon.
- Hasta 20 Targaryen conectados y hasta 3 jinetes.

## Evidencia visual real de CI
Ejecución actual: [Actions #134](https://github.com/MarinaDP2006/ConquistaDePoniente/actions/runs/52205479825)
Galería: [galeria-visual-poniente.zip](https://github.com/MarinaDP2006/ConquistaDePoniente/actions/runs/52205479825/artifacts/18014168024)
PDF maestro adjunto al run: [documento-diseno-poniente.zip](https://github.com/MarinaDP2006/ConquistaDePoniente/actions/runs/52205479825/artifacts/18013704340)

La galería contiene 10 PNG: nueve láminas de casas y una captura del mapa. Se inspeccionaron visualmente el mapa y la lámina Arryn.

### Resultado de las nueve casas
| Casa | Resultado |
|---|---|
| Targaryen | 3/3 rostros renderizados |
| Stark | 3/3 |
| Lannister | 3/3 |
| Baratheon | 3/3 |
| Tyrell | 3/3 |
| Martell | 3/3 |
| Greyjoy | 3/3 |
| Arryn | 3/3, SVG corregido y mallas cargadas |
| Tully | 3/3 |

Total de carga: 27/27 modelos renderizados en Actions #134; Arryn ya no falla al cargar tras corregir el SVG. Esto solo certifica que las mallas se muestran, no que sus rostros/vestimentas sean una reproducción canónica aprobada. La lámina Arryn inspeccionada mantiene un acabado estilizado y los tres personajes comparten una armadura azul muy parecida, por lo que la fidelidad de vestuario y diferenciación no supera todavía la auditoría artística.

### Mapa
La captura muestra Poniente desde Más allá del Muro hasta Dorne, con rótulos, nodos y filtros visibles. El encuadre geográfico ya incluye los extremos, pero la composición deja márgenes negros excesivos y el mapa ocupa una parte relativamente pequeña del lienzo. Requiere ajuste de escala/encuadre para una presentación de calidad.

### Canon visual
Las capturas de las nueve casas permiten verificar que 27 modelos cargan. No certifican fidelidad de todos los rasgos/atuendos a referencias canónicas. En la lámina Arryn se observan prendas azules casi uniformes y un acabado de personaje estilizado, no el realismo artesanal de referencia. La revisión de los nueve blasones tampoco se considera cerrada solo por las comprobaciones estructurales.

## Pruebas ejecutadas en Actions #113
- Instalación `npm ci`: correcta.
- Pruebas de guardado: correctas.
- Pruebas de rutas: correctas.
- Inventario: correcto (9 casas, 27 personajes, 31 nodos y 26 zonas).
- Build de producción: correcto.
- Medición Three.js en Chromium SwiftShader: ejecutada.
- Prueba de humo: fallida.
- Galería: fallida por Arryn.
- Subida del artefacto: correcta.

### Fallos de humo en Actions #134
- Partida completa: errores de recursos HTTP 404 en consola.
- Dragón/teclas/muerte: errores HTTP 404.
- Las tres zonas previamente problemáticas (Nido, Puerta de la Sangre y Puerto Gaviota) pasan ahora la carga 3D aislada.
- Prueba global de las 26 zonas: vuelve a marcar error por respuestas HTTP 404.
- Viaje/encargo: además de 404, aparece `e[0] is not iterable`.

El script todavía no identifica en el resumen la URL exacta de cada 404; hace falta instrumentar la captura de fallos de red para localizar y corregir los recursos. No se marca el CI global en verde.

## Rendimiento medido
Chromium SwiftShader (renderizado por software, no GPU real):
- FPS observado: 1; mediana a 12 s: 2.
- 159 draw calls.
- 143 geometrías.
- 98 texturas.
- Pixel ratio: 0,7.
- Canvas: 896 × 503.
- Navegación: 957,5 ms.

Esta cifra no permite afirmar rendimiento aceptable en un PC real. Falta medición con GPU física.

## Multijugador, salas, límites y guardado remoto
Implementado en la rama y probado por `prueba:multijugador` en Actions #133/#134:
- `servidor/index.mjs` sirve el build y expone `/healthz`, `/api/rooms`, `/api/session`, `/api/save` y WebSocket `/ws`.
- Crear/unirse/salir de salas y difundir estado de sala/presencia.
- Límite de 20 Targaryen conectados y 3 plazas de jinete, aplicado en servidor.
- Guardado remoto JSON con token bearer, límite de tamaño y almacenamiento persistente configurable (`SAVE_DIR`).
- `render.yaml` define un servicio Node persistente con disco para guardados; no está desplegado.
- `src/cliente/nucleo/multijugador.js` aporta la interfaz cliente para crear y unirse a salas.

**Límite importante:** el sistema de salas y presencia está probado, pero todavía no constituye sincronización completa de la partida 3D: faltan avatares remotos, replicación de movimiento/acciones y validación autoritativa del estado del mundo. El guardado remoto está probado a nivel de API; falta verificar recuperación real entre dispositivos/usuarios en una instancia desplegada. La integración con Render sigue pendiente.

## Render / preview
No se ha desplegado. El Blueprint actual solo define hosting estático y no puede alojar por sí solo el servidor multijugador requerido. La cuenta/conexión de Render no está disponible en esta sesión; no se inventa una URL de preview ni se declara un despliegue.

## Conclusión
La auditoría demuestra build y pruebas base, carga de 27/27 modelos, creación/unión de salas, límites y guardado remoto API. No demuestra el cumplimiento completo del encargo: fidelidad canónica visual completa, corrección de recursos 404, rendimiento en GPU real, sincronización completa de partida, validación en Render y preview desplegada siguen abiertos.


## Revisión del PDF maestro y canon visual
El PDF maestro de 26 páginas se ha extraído y leído desde el artefacto de Actions #134. Define 30 horas, nueve casas, 27 personajes, cuatro cadenas secundarias por casa, modo privado y online, mapa 2D y zonas 3D. Su contenido original todavía propone caballo/barco, mientras que la instrucción posterior del usuario veta los caballos; prevalece la instrucción posterior. El PDF también exige vestimenta variable por conjuntos, pero la instrucción posterior solicita vestimenta canónica fija; prevalece la instrucción posterior.

Se añadió `docs/direccion-artistica-y-canon.md` como estándar de referencias, límites de canon, identidad visual por casa y criterios de aprobación. Se confirmó que el código actual ya deja Meraxes sin jinete asignado y documenta a Rhaenys como jinete canónica; no debe asignarse a Rhaenyra. La plantilla actual de 27 personajes no incluye a Rhaenys, por lo que Meraxes permanece no montable hasta resolver ese alcance.

La interfaz ya dispone de tipografías, bordes y acabados CSS distintos por casa, más allá del color. Aun así, la captura actual no demuestra nueve composiciones completas verdaderamente diferentes; falta auditoría de pantallas reales por casa y un trabajo visual más profundo.

## Acciones #134
- Guardado, rutas, inventario, multijugador, build y medición SwiftShader: pasos correctos.
- Galería: 27/27 modelos cargados.
- PDF maestro adjuntado como artefacto.
- Prueba de humo: fallida por 404 y un error de itinerabilidad en viaje/encargo.
- Rendimiento SwiftShader: 2 FPS, 159 draw calls, 143 geometrías, 98 texturas, pixel ratio 0,7, canvas 896×503, navegación 753,8 ms. Es una medición por software y no representa GPU física.


## Requisito adicional: 60 FPS en web
El objetivo de aceptación queda fijado en 60 FPS estables en PC de referencia (16,67 ms por fotograma), con p95 ≤ 16,67 ms y p99 ≤ 25 ms en escenas representativas. Se exige prueba con GPU física, sesión de 5 minutos por escena y una sesión de 15 minutos para detectar degradación/memory leaks. SwiftShader no sirve para certificar la meta: la medición disponible de ~2 FPS es una prueba de renderizado por software y el rendimiento en GPU física sigue sin medirse. Por tanto, el juego **no está certificado ni se declara a 60 FPS**.

Se añadió `docs/objetivo-rendimiento-60fps.md` con los umbrales, condiciones de medición, presupuesto técnico inicial y puerta de aprobación. La optimización real aún está pendiente: reducir draw calls/overdraw, instanciar repetidos, aplicar LOD/culling, optimizar sombras/texturas y liberar recursos entre zonas, midiendo cada cambio en hardware de referencia.


## Ampliación: mundo global y vuelo libre (trabajo posterior a Actions #134)

Commits posteriores en `codex/noche-auditoria-multijugador`:
- `src/mapa/mundo-vuelo.js`: coordenadas mapa/mundo, localización de regiones, chunks y física básica de vuelo independiente de FPS.
- `src/mapa/mundo-terreno.js`: terreno procedural 3D derivado de costa, islas, regiones y cordilleras; ventana de streaming y descarga de chunks.
- `src/mapa/mundo-volable.js`: composición de terreno, modelo de dragón y estado de vuelo en una escena Three.js.
- `pruebas/mundo-vuelo.mjs` y `pruebas/mundo-terreno.mjs`: pruebas de contrato y streaming.
- `.github/workflows/mundo-poniente.yml`: workflow para ejecutar ambas pruebas y compilar la web en cambios de mapa.

**Estado real:** esta es una implementación de base, todavía no conectada al bucle jugable, a la cámara ni a los controles del usuario. La malla procedural es terreno base, no el acabado realista final ni una validación de canon. No hay aún colisiones de edificios, navegación aterrizaje/escenas, assets de landmarks, prueba de vuelo de extremo a extremo ni certificación de 60 FPS. Las pruebas nuevas están definidas, pero no se dispone todavía de un resultado de Actions confirmado para estos commits; no se marcan como pasadas.


### Integración inicial de vuelo libre en el juego

Después de la primera capa procedural se añadieron:
- `src/cliente/escenas/vuelo.js`: vista Three.js global con cámara de seguimiento, niebla/horizonte y controles de vuelo.
- `src/cliente/principal.js`: acción de montar/aterrizar integrada en el flujo de juego.
- `src/cliente/nucleo/ajustes.js`: nueva tecla reasignable `V` (`montar`).
- Controles durante vuelo: WASD para avance/giro, Espacio/C para ascenso/descenso, E para frenar y V para intentar aterrizar cerca de una localización con zona jugable.
- La montura se valida contra el jinete definido en los datos canónicos; no se habilita Meraxes a un personaje no canónico.

**No probado aún en navegador:** montaje real desde partida, movimiento de extremo a extremo, pausa/reanudación durante vuelo, aterrizaje, regreso a las escenas locales, cámara en distintas resoluciones y errores de consola. La integración está en el código, pero no se presenta como flujo validado hasta completar la prueba automatizada/manual.


### CI específico del mundo

- [Workflow #5: Validación del mundo explorable](https://github.com/MarinaDP2006/ConquistaDePoniente/actions/runs/52209110746): completado correctamente. Pasaron las pruebas iniciales de coordenadas/vuelo, terreno/streaming y build. Esta ejecución es anterior a la integración jugable de vuelo, al HUD y a las últimas pruebas de impulso/jinete.
- [Workflow #23: Validación del mundo explorable](https://github.com/MarinaDP2006/ConquistaDePoniente/actions/runs/52209755548): en cola al actualizar este informe. Incluye la versión más reciente de vista de vuelo, controles, HUD, validación de jinetes y streaming prioritario. No se declara aprobada hasta que termine.


### Resultado de humo Actions #165 y siguiente diagnóstico

Actions #165 terminó con fallo en la prueba de humo (7 comprobaciones fallidas):
- La partida completa, las 26 zonas y NPC local registran errores HTTP 404 de recursos.
- La rueda de órdenes del dragón no completa la comprobación de seis órdenes; la espera de texto agota 30 segundos.
- Viaje/encargo produce además `e[0] is not iterable` en varias operaciones.
- La galería sí terminó: 27/27 personajes cargados y artefacto visual subido.

Se instrumentó `pruebas/humo.mjs` para recoger URL exacta y estado de cada respuesta HTTP fallida, además de conservar stack traces de excepciones. El siguiente run debe permitir localizar los 404 concretos; todavía no se han corregido y no se marca el smoke como aprobado.


### Ajuste de física tras la travesía de CI

La ejecución #28 detectó que la simulación no alcanzaba la distancia prevista Norte-Dorne porque la resistencia aerodinámica se aplicaba incluso con el avance sostenido. Se ajustó el modelo: la resistencia desacelera al soltar avance o frenar, mientras que con propulsión continua el dragón puede alcanzar su velocidad de crucero configurada. La prueba de 33.000 pasos simula una travesía continua sin teletransporte. La revisión de esta corrección y del E2E está en Actions #38, todavía en cola.


### E2E de vuelo Actions #38

- Las pruebas unitarias de coordenadas/vuelo y terreno/streaming pasaron.
- La compilación web pasó.
- La prueba Playwright logró montar el dragón, abrir la vista global y superar el chequeo de velocidad/HUD/chunks, pero falló por un umbral de desplazamiento horizontal demasiado estricto en una ventana de 1,4 s. No fue un error de compilación ni de carga de escena.
- Se añadió telemetría de controles/posición a la salida de diagnóstico y se redujo el umbral a un desplazamiento mínimo verificable. La nueva ejecución es [Actions #45](https://github.com/MarinaDP2006/ConquistaDePoniente/actions/runs/52211186055), pendiente.


### E2E Actions #44: carga y control de vuelo

Las pruebas de coordenadas, terreno/hidrografía/caminos y compilación pasaron. La E2E abrió la escena, pero la aceleración no superó el umbral en la ventana fija de 1,4 segundos bajo SwiftShader. Esto confirma que el tiempo fijo no es una medida fiable con renderizado por software.

Corrección aplicada:
- Resolución de chunks ajustada por calidad gráfica (baja 24, media/auto 40, alta 56, ultra 64 segmentos).
- La E2E ahora espera a que el control de avance esté activo y la velocidad cruce el umbral, en lugar de asumir un número fijo de frames.
- La captura se guarda antes de las aserciones para poder inspeccionar la escena incluso si falla otro criterio.

La nueva ejecución es [Actions #50](https://github.com/MarinaDP2006/ConquistaDePoniente/actions/runs/52211541422), pendiente. Esto no sustituye el benchmark de 60 FPS en GPU física.


### Cobertura geográfica ampliada

Se añadieron aserciones para todos los centros de `ISLAS` y todos los nodos `NODOS`: cada isla debe conservar su región y cada localización debe mantener sus coordenadas al convertir mapa/mundo/mapa. También se comprueba que Pyke, Rocadragón y el Mar del Ocaso se identifiquen correctamente. La ejecución que incluye estas comprobaciones es [Actions #51](https://github.com/MarinaDP2006/ConquistaDePoniente/actions/runs/52211623516), pendiente.


### E2E determinista para separar física y render

La telemetría de Actions #46 confirmó que la entrada W sí llegaba al controlador (`forward: 1`), pero el runner SwiftShader solo ejecutó una actualización de render durante la ventana de espera, por lo que la velocidad medida quedó en 8,36 m/s. La prueba se cambió para:
- comprobar que los controles de juego están activos;
- mantener W pulsada;
- avanzar el controlador 120 pasos deterministas de 1/60 s;
- renderizar una captura de la escena y validar posición, velocidad, chunks y HUD.

Esto valida la integración de input/física/streaming, pero no mide FPS reales. [Actions #54](https://github.com/MarinaDP2006/ConquistaDePoniente/actions/runs/52211894896) queda pendiente.
