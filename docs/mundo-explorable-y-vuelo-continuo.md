# Mundo explorable de Poniente y vuelo continuo de dragones

**Estado:** base procedural, streaming, vuelo y primera integración de landmarks con LOD integrados. La E2E de navegador pasó en CI #83: monta Drogon, carga al menos un landmark cercano, muestra HUD, mueve al jugador, actualiza chunks y rechaza el aterrizaje prematuro. La simulación prueba travesías Norte-Dorne y Pyke-Tarth. Siguen pendientes la E2E de recorrido completo en navegador, capturas de todas las regiones, revisión artística, validación de colisiones/aterrizajes en cada landmark y benchmark en GPU física. No declarar el mundo 3D completo hasta superar todos los criterios.

## Objetivo

El jugador debe poder despegar, volar, orientarse, aterrizar y recorrer el mapa completo de Poniente sin teletransporte entre escenas ni límites invisibles entre regiones. El mapa de `src/mapa/geografia.js` es la fuente de coordenadas y nombres; no se crea un segundo mapa incompatible.

## Fuente geográfica y escala

- Fuente de juego: `COSTA`, `ISLAS`, `REGIONES` y `NODOS` en `src/mapa/geografia.js`.
- El sistema usa el mismo plano X/Y del mapa. En el mundo 3D, X se centra en 500 y Y cartográfica se centra en 980 antes de convertirse en Z; la altura real se representa en Y. Así, norte queda en Z negativo y sur en Z positivo.
- Escala de mundo inicial: 1 unidad cartográfica = 100 metros de juego. Es una escala de diseño para distancias y streaming, no una afirmación de distancias canónicas exactas.
- Extensión de referencia cartográfica: X 0..1000 y Y -60..1900. En mundo 3D el rango aproximado es X -50..+50 km y Z -104..+90 km. Las islas y puntos costeros fuera del contorno principal también deben quedar dentro del mundo.
- Regiones actuales: Norte, Islas del Hierro, Tierras de los Ríos, Valle de Arryn, Tierras del Oeste, Tierras de la Corona, Tierras de la Tormenta, Dominio y Dorne. Rocadragón e islas son territorios insulares, no deben confundirse con regiones continentales.
- No se inventan ubicaciones canónicas para rellenar huecos. Si falta una localización, se registra como pendiente de fuente.

## Arquitectura por capas

1. **Geografía compartida:** `geografia.js` sigue siendo la autoridad para coordenadas, regiones y nodos.
2. **Coordenadas 3D:** `mundo-vuelo.js` transforma coordenadas del mapa a mundo, identifica región y calcula celdas de streaming.
3. **Streaming del terreno:** el renderer carga una ventana alrededor de la cámara/jugador y descarga celdas lejanas. Las celdas comparten bordes, alturas y semillas para evitar costuras.
4. **Capas de terreno:** costa/agua, elevación, montañas, bosques, nieve, caminos, asentamientos y puntos de interés. La altura y la silueta deben respetar la geografía fuente; el detalle artístico se construye por región.
5. **Vuelo:** simulación continua independiente del mapa 2D. No usar la curva visual de `calculaRuta(..., 'dragon')` como movimiento físico.
6. **Interacción:** aterrizaje solo en superficies válidas y suficientemente amplias; despegue con espacio libre; colisión con terreno, edificios y límites físicos del mundo.
7. **Orientación:** brújula, posición actual, nombre de región, destinos descubiertos y mapa superpuesto.
8. **Rendimiento:** LOD, frustum/distance culling, instancing, sombras limitadas, texturas comprimidas y carga asíncrona.

## Vuelo: contrato de control

- Entrada normalizada: avance/retroceso, giro, ascenso/descenso y freno.
- Simulación con delta time limitado y subpasos cuando el delta sea grande. No depender de FPS para la velocidad.
- Inercia y aceleración; el dragón no cambia de dirección instantáneamente.
- La altura de vuelo se mide sobre el terreno, no solo sobre el nivel del mar.
- El dragón puede volar sobre tierra y mar a lo largo de toda la extensión del mapa.
- Cada dragón tendrá perfil de manejo separado. Los valores iniciales de código son parámetros de jugabilidad ajustables, no afirmaciones zoológicas o canónicas.
- Syrax pertenece a Rhaenyra; el contrato de vuelo debe exigir `rhaenyra` como jinete. Drogon y Caraxes mantienen sus jinetes canónicos.

## Responsabilidades para evitar duplicación

### ChatGPT / rama técnica
- Geografía de runtime y sistema de coordenadas.
- Controlador de vuelo, física básica y validación de aterrizaje.
- Streaming y contrato de chunks para integrar con Three.js.
- Navegación, rendimiento, pruebas y documentación de integración.
- Integración final de recursos cuando Claude los entregue.

### Claude / contenido visual y assets
- Modelos de terreno/biomas por región, materiales, vegetación, arquitectura y landmarks.
- Modelos y animaciones de dragones/personajes/escenarios según la dirección artística y canon.
- Entregar assets con escala, pivote, orientación, LODs, materiales y licencia/fuente documentados.
- No crear un segundo sistema de coordenadas, mapa alternativo, controlador de vuelo ni otro cargador de regiones. Consumir el contrato de `mundo-vuelo.js`.

### Contrato de integración de assets
- Ejes del mundo: X este-oeste, Y altura, Z norte-sur.
- Norte cartográfico: Z negativo.
- Unidades: metros de juego.
- Origen: centro del plano cartográfico (X=500, Y=980), que corresponde a mundo (X=0, Z=0).
- Cada chunk debe declarar ID, bounds, LODs, colisionadores, puntos de aterrizaje y referencias de assets.
- El origen/pivote del dragón debe estar en el centro de masa aproximado; forward local +Z (el adaptador de modelo puede corregirlo una vez, no en cada frame).

## Entregas por fases

### Fase A: contrato y lógica base (esta entrega)
- Reutilización de la geografía existente.
- Conversión mapa/mundo, localización de regiones y coordenadas de chunks.
- Estado de vuelo independiente de FPS.
- Contrato de streaming y límites de aceptación.

### Fase B: mundo 3D conectado
- [x] Primera malla procedural de terreno por chunks a partir de costa, islas, regiones y cordilleras de la geografía existente.
- [x] Streaming con ventana móvil, descarga de chunks lejanos y presupuesto de generación por actualización.
- [ ] Agua y batimetría con acabado final; la primera capa usa una superficie oceánica base.
- [ ] Continuidad topológica y validación visual de bordes/costas a distintas resoluciones.
- [ ] Colisiones físicas con terreno, edificios y obstáculos.
- [ ] Landmarks canónicos y puntos de aterrizaje con assets de calidad.
- [x] Primera integración de la vista global en el flujo del juego con cámara de seguimiento y controles reasignables (V para montar/aterrizar; WASD, Espacio/C, Mayús, E y R durante el vuelo, con HUD de región, velocidad y altura).
- [x] Validación E2E inicial en navegador: montar Drogon, HUD, avance, streaming y rechazo de aterrizaje prematuro. Pendiente ampliar a todas las casas/estados y controles reasignados.
- [ ] Carga/descarga en vuelo sin pantallas de transición.

### Fase C: dragones
- Tres siluetas y rigs distintos.
- Control y animación por perfil.
- Aterrizaje/despegue, colisiones y cámara.
- Revisión canónica separada: Drogon y Caraxes según serie; Syrax según serie y libros.

### Fase D: pruebas y rendimiento
- Recorrido completo desde Más Allá del Muro hasta Dorne.
- Vuelos de costa a costa, sobre mar e islas.
- Sin teletransporte, cortes de escena ni agujeros de colisión.
- Prueba en GPU física, no SwiftShader.
- Objetivo web: 60 FPS sostenidos en equipo de referencia; presupuesto de 16,67 ms por frame. No certificarlo solo por compilar.

## Criterios de aceptación obligatorios

- [ ] Se puede despegar y aterrizar en ubicaciones permitidas.
- [ ] Se puede volar desde el extremo norte hasta Dorne y volver.
- [ ] Se puede volar a Islas del Hierro, Rocadragón, Tarth y otros territorios insulares representados.
- [ ] El streaming mantiene continuidad y no deja agujeros visibles.
- [ ] No hay límites invisibles dentro del área jugable.
- [ ] Colisiones con terreno/edificios funcionan a distintas alturas.
- [ ] El movimiento es estable con distintos FPS y delta time.
- [ ] Los tres dragones tienen manejo diferenciado y modelos no intercambiables por simple recolor.
- [ ] La escena de referencia mantiene 60 FPS en GPU física durante una prueba de 15 minutos.
- [ ] Todos los landmarks y formas geográficas se revisan contra fuentes; lo incierto queda señalado.

## Estado real de esta entrega

Implementado en esta rama:
- Contrato de coordenadas mapa/mundo y localización de regiones.
- División espacial en chunks y controlador matemático de vuelo independiente de FPS.
- Generador procedural determinista de terreno 3D a partir de la geografía existente, con costa, islas, ríos, lagos, caminos, bosques instanciados por región, elevación base, cordilleras de referencia y tintes regionales.
- Streaming de terreno con ventana móvil, descarga de chunks fuera de rango, prioridad al jugador, presupuesto de dos chunks nuevos por actualización y resolución ajustada a calidad gráfica.
- Clase `MundoVolable` que compone el terreno, el modelo de dragón y el controlador de vuelo en una escena Three.js.
- Pruebas iniciales para coordenadas, vuelo a distintos FPS, impulso, validación de jinete, generación de geometría y streaming.

Pendiente antes de considerar terminado el mundo jugable: validar en navegador la integración de `VistaVuelo` y `MundoVolable`; construir assets de alta calidad para biomas, ciudades y landmarks; colisiones con edificios y obstáculos; aterrizajes seguros y transiciones probadas con las escenas locales; efectos/animaciones finales por dragón; revisión geográfica detallada y benchmark de 60 FPS en GPU física. La malla procedural es una base de terreno explorable, no sustituye los assets artísticos ni demuestra por sí sola fidelidad visual final.
