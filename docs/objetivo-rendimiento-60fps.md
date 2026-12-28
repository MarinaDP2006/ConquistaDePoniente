# Objetivo de rendimiento web: 60 FPS

**Objetivo obligatorio de experiencia en PC:** 60 FPS estables durante el juego normal en navegador, con una escena 3D representativa y sin degradación progresiva durante sesiones largas.

## Presupuesto temporal

- 60 FPS equivalen a **16,67 ms por fotograma**.
- Objetivo de aceptación: mediana de frame time ≤ 16,67 ms y p95 ≤ 16,67 ms en una sesión de 5 minutos.
- p99 ≤ 25 ms; los tirones aislados deben registrarse y explicarse, no ocultarse con promedios.
- El test debe medir frame time real con `requestAnimationFrame` y no inferirlo solo de un contador FPS redondeado.
- Repetir la prueba en una escena de ciudad, una zona exterior, combate/dragón y desplazamiento con NPCs; también probar cambio de zona y una sesión de 15 minutos para detectar fugas.

## Condiciones de medición

- Medir en Chromium/Chrome estable con aceleración GPU activada, sin SwiftShader.
- Registrar modelo de CPU/GPU, RAM, resolución, navegador, versión de drivers, calidad gráfica y resolución interna.
- Definir y documentar un PC de referencia antes de aprobar el objetivo. No declarar 60 FPS universales en cualquier dispositivo.
- SwiftShader sirve para comprobar que la escena carga en CI, no para certificar rendimiento. Un resultado de 2 FPS en SwiftShader no prueba que una GPU física vaya a dar 2 FPS; tampoco demuestra que el juego alcance 60.
- Mantener una prueba separada de compatibilidad por software y una prueba de rendimiento en runner físico o máquina de referencia con GPU.

## Presupuesto técnico inicial

Son límites de trabajo para perfilar, no afirmaciones sobre el estado actual:
- Mantener draw calls por debajo de 100 en una escena normal como primer objetivo; agrupar geometría/materiales cuando sea posible.
- Evitar crear materiales, vectores, geometrías, arrays o closures nuevos cada fotograma.
- Instanciar elementos repetidos y usar LOD/culling por distancia para vegetación, edificios, NPCs y decoración.
- Usar sombras selectivas, atlas de textura, compresión y tamaños acordes a la distancia de cámara.
- No renderizar cuando la pestaña está oculta; limitar partículas y efectos transparentes; reducir overdraw.
- Aplicar carga asíncrona y liberación explícita de geometrías/texturas al cambiar de zona.
- Separar simulación y render cuando convenga; interpolar movimiento sin ejecutar lógica pesada en cada frame.
- Ofrecer ajustes de calidad, pero la calidad baja no sustituye la meta de 60 FPS en el PC de referencia.

## Puerta de aprobación

No aprobar el rendimiento hasta que:
1. El test con GPU física documente el equipo de referencia y cumpla los umbrales.
2. Las escenas representativas cumplan durante 5 minutos, sin caída progresiva.
3. Una sesión de 15 minutos no aumente memoria/tiempo de frame de forma sostenida.
4. Los cambios de zona no dejen recursos 3D residentes innecesarios.
5. Se adjunten resultados crudos de frame-time y configuración de la prueba.

**Estado actual:** NO CUMPLE / NO VERIFICADO. La última medición disponible de CI usa SwiftShader y ronda 2 FPS; no se ha medido aún en GPU física. No afirmar que el juego ya alcanza 60 FPS.
