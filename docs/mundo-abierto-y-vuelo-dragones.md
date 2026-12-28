# Mundo abierto de Poniente y vuelo de dragones

**Estado de esta entrega:** definición técnica y primera capa de datos compartida. No significa que el mundo 3D continuo ni el vuelo completo estén ya implementados.

## Objetivo jugable

Un jugador montado en un dragón debe poder despegar desde cualquier zona habilitada, cruzar fronteras regionales, orientarse sobre el territorio, llegar a destinos lejanos y aterrizar sin que el juego le obligue a usar el mapa de viaje rápido. El mapa estratégico seguirá existiendo como herramienta de planificación, no como sustituto del mundo explorable.

La prueba de aceptación principal será un vuelo continuo desde el extremo norte cartografiado hasta Dorne, con pasos intermedios por regiones y sin teletransporte, pantallas de carga visibles ni límites invisibles arbitrarios.

## Fuente geográfica y escala

- La base inicial es `src/mapa/geografia.js`: polígono de costa, islas, regiones, ríos, lagos, caminos, cordilleras, bosques, mares y nodos de asentamiento.
- Su sistema actual usa unidades cartográficas propias (aprox. X 0–1000, Y -60–1900). No son kilómetros ni una escala física demostrada.
- La capa de vuelo de esta entrega normaliza esa cartografía y la divide en sectores de streaming. No debe estirar ni redibujar el mapa con coordenadas inventadas.
- Antes de declarar fidelidad geográfica, contrastar posiciones, distancias, costas y relaciones entre lugares con mapas publicados de Poniente. Cuando la cartografía publicada no dé precisión suficiente, registrar la decisión como interpretación de producción.
- No confundir el mapa dibujado actual con un mapa topográfico o una malla 3D ya construida.

## Regiones que debe cubrir el mundo

1. Más Allá del Muro y el Muro.
2. El Norte.
3. Islas del Hierro.
4. Tierras de los Ríos.
5. Valle de Arryn.
6. Tierras del Oeste.
7. Tierras de la Corona y Bahía del Aguasnegras.
8. Rocadragón y las islas próximas.
9. Tierras de la Tormenta y Tarth.
10. El Dominio e Islas Escudo.
11. Dorne, incluidas las Marcas y la costa del Mar de Dorne.

Las nueve regiones políticas existentes no bastan por sí solas para describir todas las subregiones geográficas. El Muro, Más Allá del Muro, Rocadragón, las islas y los mares deben conservar identidad propia como áreas de mundo.

## Arquitectura técnica

### 1. Cartografía maestra

Mantener una única fuente de verdad geográfica. Los nodos de `NODOS` son lugares con identidad y metadatos; no deben convertirse automáticamente en límites de movimiento. Las fronteras regionales sirven para propiedad, ambientación, streaming y navegación, nunca para bloquear el vuelo.

### 2. Mundo 3D continuo por sectores

- Usar coordenadas mundiales derivadas de la cartografía maestra con una transformación explícita y reversible.
- Dividir el mundo en sectores espaciales. Cada sector debe tener identificador estable, región, bioma, nivel de detalle y dependencias.
- Mantener cargados el sector actual y los sectores vecinos necesarios para la velocidad y altitud actuales.
- Precargar sectores en la dirección de vuelo. Descargar sectores lejanos y liberar geometrías, materiales, texturas, audio y sombras que ya no se usan.
- Las fronteras entre sectores deben compartir alturas de terreno, agua, niebla, iluminación y continuidad visual. No debe haber grietas ni saltos de elevación.
- El terreno, mar, ríos, montañas, bosques, asentamientos y puntos de aterrizaje deben derivar de la misma cartografía y de datos de producción revisados.
- Los lugares canónicos principales requieren una escena/landmark identificable, no solo una etiqueta sobre una llanura genérica.

### 3. Vuelo libre

El vuelo es continuo en coordenadas 3D. El jugador puede orientarse en cualquier dirección y cruzar regiones sin seguir caminos predefinidos. El grafo de regiones del archivo `mundo-aereo.js` describe vecindad para streaming y pruebas, no rutas obligatorias.

Estados mínimos: en tierra, despegando, vuelo batido, planeo, giro, ascenso, descenso, picado, frenada y aterrizaje. Debe existir control de cámara y controles reasignables. La colisión con terreno, edificios y límites físicos se resuelve en 3D; una frontera política no es una pared.

### 4. Identidad de cada dragón

- **Drogon:** silueta y animación de la serie *Game of Thrones*. Perfil de vuelo potente, con mayor inercia en giros.
- **Caraxes:** silueta serpentina y cuello alargado de *House of the Dragon*. Perfil ágil y giros más cerrados, sin convertirlo en un simple recolor de Drogon.
- **Meraxes:** referencia literaria. No existe un diseño televisivo equivalente que pueda presentarse como oficial. Mantenerla no montable hasta resolver el vínculo con su jinete canónica Rhaenys, ausente del plantel actual.
- Velocidades, aceleración, radio de giro, resistencia y respuesta deben balancearse como parámetros de juego y etiquetarse como interpretación jugable, no como cifras canónicas.

### 5. Navegación y aterrizaje

- Brújula, orientación, altura sobre el terreno, región actual y destinos descubiertos.
- Marcadores discretos para asentamientos, fortalezas, puntos de interés y lugares de aterrizaje.
- Aterrizaje permitido solo donde la geometría y el estado del dragón lo permitan; no aterrizar dentro de edificios, acantilados o agua profunda.
- El mapa estratégico permite seleccionar un destino, pero el vuelo normal no teletransporta al jugador.
- Guardar posición mundial, orientación, estado de vuelo, dragón y sector; validar y recuperar una posición segura al cargar.

## Rendimiento web: objetivo obligatorio de 60 FPS

60 FPS equivalen a 16,67 ms por fotograma. La escena de vuelo es una de las pruebas más exigentes y debe incluir terreno visible, agua, vegetación, asentamientos, sombras y distancia de visión representativa.

- LOD por distancia y altitud; culling por cámara y horizonte.
- Instancing para vegetación, rocas, edificios repetidos y elementos de costa.
- Sombras selectivas; no mantener sombras dinámicas de todo Poniente.
- Streaming asíncrono y liberación explícita de recursos.
- Limitar densidad de NPC, partículas y efectos transparentes a lo que se ve.
- Medir con GPU física, no certificar con SwiftShader.
- Registrar frame-time p50/p95/p99, memoria, draw calls, geometrías, texturas, resolución, GPU, navegador y calidad.

Criterio: p95 ≤ 16,67 ms en el PC de referencia durante 5 minutos de vuelo representativo, p99 ≤ 25 ms y sesión de 15 minutos sin degradación progresiva. El documento `docs/objetivo-rendimiento-60fps.md` conserva los criterios completos.

## Fases de implementación

1. **Datos y coordenadas:** normalización de la cartografía, regiones, sectores, puntos de interés y pruebas de integridad.
2. **Terreno global:** altura, costa, mar, ríos, cordilleras, biomas y siluetas regionales conectadas.
3. **Streaming:** carga/descarga de sectores con solapamiento y continuidad.
4. **Control de vuelo:** cinemática, cámara, colisiones, despegue, aterrizaje y guardado.
5. **Dragones:** parámetros y animaciones individuales; validación visual contra referencias.
6. **Landmarks:** castillos, ciudades, fortalezas, islas y puntos de aterrizaje canónicos.
7. **Optimización y QA:** pruebas de vuelo norte-sur, este-oeste, costa-islas, sesión larga y 60 FPS en GPU física.

## Pruebas de aceptación obligatorias

- Volar desde Castillo Negro/Invernalia hasta Dorne sin usar viaje rápido.
- Volar desde Rocadragón a Desembarco del Rey y volver.
- Cruzar el Valle, las Tierras de los Ríos y las Tierras del Oeste sin cortes visibles.
- Rodear Poniente por costa y alcanzar las islas cartografiadas que estén dentro del alcance jugable.
- Ascender, descender, girar, picar, frenar, despegar y aterrizar con cada dragón disponible.
- Guardar durante el vuelo, recargar y reaparecer en una posición segura y coherente.
- Verificar que la descarga de sectores no deja recursos residentes ni referencias colgantes.
- Ejecutar la prueba de 60 FPS en GPU física.

## Reparto con Claude

- Esta rama contiene la definición y la capa de datos inicial para que ambos trabajemos sobre la misma geografía.
- Claude puede encargarse de los assets, modelos de terreno, landmarks, materiales y escenas regionales siguiendo esta especificación.
- La integración del streaming, coordenadas, controles, persistencia, rendimiento y pruebas debe hacerse sobre esta misma fuente de datos.
- No crear una segunda cartografía ni una segunda implementación incompatible.
- Antes de reemplazar datos geográficos existentes, abrir un cambio pequeño y compararlo visualmente con el mapa estratégico.

## Estado real al publicar esta especificación

- **Existe:** cartografía estratégica 2D con regiones, costas, islas, ríos, caminos, montañas, bosques y asentamientos.
- **Se añade en esta entrega:** contrato técnico del mundo abierto, datos de vecindad regional, sectores espaciales derivados y pruebas de integridad de esos datos.
- **Pendiente:** terreno 3D continuo, streaming real de sectores, control de vuelo libre integrado, colisiones aéreas, landmarks 3D completos y certificación de 60 FPS.
- No anunciar el vuelo completo ni el mapa 3D completo como terminado hasta superar las pruebas de aceptación.
