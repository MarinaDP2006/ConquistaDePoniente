# 🐉 MUNDO_VIVO_MAPA_EVENTOS_DRAGONES

> Conquista de Poniente — documentación viva del proyecto.

# MUNDO VIVO DE PONIENTE: MAPA, EVENTOS Y DRAGONES

Documento de diseño para coordinar la implementación visual de Claude con el núcleo técnico de Codex. Complementa `REPARTO_DE_TRABAJO.md` y `DIRECCION_VISUAL_INICIO_CASAS_DRAGONES.md`.

## Visión general

El juego debe sentirse como un único mundo abierto persistente de Westeros, no como una colección de mapas independientes por casa, misión o modo. El jugador puede recorrer el continente a pie o volando con un dragón; los acontecimientos del mundo continúan aunque el jugador no participe directamente.

## 1. Un único mapa compartido de Westeros

- Usar un mapa maestro común para Un jugador y Multijugador, con la misma geografía, escala, orientación, costas, ríos, montañas, caminos y localización de asentamientos.
- Mantener posiciones estables y reconocibles para las localizaciones canónicas. No mover castillos, puertos o ciudades aleatoriamente entre partidas.
- Las casas comparten el mismo mundo. Lo que cambia por campaña es el control político, presencia de personajes, guarniciones, actividad y estado de cada lugar, no la geografía.
- Incluir las grandes regiones de norte a sur y las islas relevantes, con transiciones continuas entre zonas.
- No presentar un mapa de menú 2D como si fuera el mundo 3D completo: el mapa sirve para orientación y viaje rápido; el terreno 3D es el espacio explorable.
- Construir el mundo por regiones/celdas con streaming, niveles de detalle y límites de memoria. Mantener continuidad visual y navegación sin teletransportes involuntarios al cruzar fronteras.
- Si alguna zona todavía no está construida, mostrarla como área pendiente o inaccesible, nunca sustituirla silenciosamente por terreno inventado que contradiga el mapa.

## 2. Bases y asentamientos

- Cada base canónica debe tener una ubicación fija en el mapa compartido y una identidad visual propia.
- Diferenciar castillos, ciudades, aldeas, puertos, campamentos y fortalezas por arquitectura, escala, materiales, clima, relieve y heráldica.
- La geometría y ubicación de una base son estables; su propietario, actividad, ocupación, estado de alerta y personajes pueden cambiar según la campaña y los acontecimientos.
- Las bases deben tener accesos legibles, puntos de interés, NPC, guardias, zonas de interacción y rutas de entrada/salida.
- Mostrar en el mapa el estado de cada lugar mediante iconos o marcas discretas: aliado, neutral, disputado, bajo asedio, puerto activo, etc. No depender solo del color.
- Evitar que todas las casas tengan castillos clonados o bases colocadas en lugares distintos para cada jugador.

## 3. Acontecimientos terrestres dinámicos

Incluir encuentros y conflictos que puedan surgir de forma semialeatoria mientras el jugador explora:

- Patrullas que recorren caminos y fronteras.
- Escoltas o caravanas que cruzan regiones.
- Conflictos entre grupos de NPC en lugares coherentes con la situación de la campaña.
- Asedios o disputas por bases cuando el contexto narrativo lo permita.
- Defensa de aldeas, caminos, puentes y accesos.
- Refuerzos y retirada de NPC según el resultado del evento.

Los acontecimientos no deben aparecer sin sentido ni repetirse continuamente. Su selección debe considerar región, facciones presentes, estado político de la campaña, hora, clima, densidad de eventos, distancia al jugador y un tiempo de espera entre repeticiones.

## 4. Acontecimientos navales dinámicos

- Los eventos navales solo aparecen en mares, costas y rutas marítimas navegables.
- Crear encuentros entre flotas, escoltas, patrullas, bloqueos de puerto y disputas marítimas cuando tengan sentido para las facciones y la campaña.
- Los barcos deben seguir rutas marítimas válidas y evitar tierra, rocas y zonas no navegables.
- Los puertos son puntos fijos del mapa y conectan la navegación con las regiones terrestres.
- El jugador puede observar, acercarse, ayudar, defender una ruta o ignorar el evento. No obligar a interrumpir la exploración.
- Mantener una densidad limitada de eventos para no llenar el horizonte de barcos ni saturar el rendimiento.
- Los sucesos importantes pueden actualizar el control o el estado de un puerto, pero no alterar arbitrariamente la geografía.

## 5. Dragones con comportamiento autónomo

Los dragones no deben permanecer quietos esperando al jugador. Deben tener actividad ambiental y rutas de vuelo creíbles:

- Vuelos de patrulla y desplazamiento entre puntos conocidos.
- Círculos amplios sobre costas, montañas o territorios asociados.
- Descanso en lugares apropiados, aterrizajes y despegues con animaciones completas.
- Cambios de altura, velocidad y dirección suaves, con reacción al relieve, clima y obstáculos.
- Conductas distintas según el dragón, su vínculo, región y contexto narrativo.
- Encuentros ocasionales entre dragones solo si la historia y el estado del mundo lo permiten.
- No hacer aparecer/desaparecer dragones delante del jugador ni cambiarles de posición instantáneamente.
- Si un dragón pertenece a un jugador, respetar el control del jinete. El comportamiento autónomo se aplica cuando está libre, descansando o en actividades no controladas.

## 6. Aleatoriedad coherente y multijugador

- Usar eventos semialeatorios con reglas y semillas reproducibles, no aleatoriedad sin límites.
- El servidor europeo es la autoridad para decidir qué evento existe, dónde, cuándo y cuál es su estado.
- Los clientes de una misma sala reciben el mismo evento y ven los mismos resultados.
- Compartir identificador, semilla, región, participantes, estado y marcas de tiempo de cada evento.
- Sincronizar solo los eventos y entidades relevantes para la zona de interés, evitando transmitir todo Westeros a todos los jugadores.
- Un jugador que entra tarde en una zona debe recibir el estado actual del evento, no una versión diferente.
- Los eventos críticos de campaña deben persistirse en el guardado; los encuentros ambientales menores pueden expirar.
- En Un jugador, usar el mismo sistema de reglas con autoridad local, sin duplicar la lógica.

## 7. Ritmo y control del jugador

- Los eventos deben enriquecer la exploración, no convertir cada minuto en una batalla.
- Añadir ajustes de frecuencia: baja, normal y alta; normal como valor inicial.
- Permitir reducir o desactivar encuentros aleatorios en partidas centradas en exploración.
- Dar señales previas: humo a lo lejos, barcos en el horizonte, movimiento de patrullas, sonidos ambientales o avisos del mapa.
- No iniciar un evento hostil dentro de zonas seguras o durante escenas narrativas protegidas.
- Permitir abandonar el área sin penalizaciones arbitrarias.

## 8. Rendimiento y accesibilidad

- Mantener el objetivo de 60 FPS en PC y móvil, pero medirlo en dispositivos reales antes de declararlo conseguido.
- Activar LOD, culling, límites de NPC y de barcos, pooling y actualización por distancia.
- Reducir densidad y frecuencia de simulación de eventos lejanos.
- En móvil, usar calidad adaptativa y simplificar elementos lejanos sin cambiar la geografía ni las reglas.
- Respetar controles táctiles, mando y teclado; no depender de precisión de ratón para volar o navegar.
- Evitar flashes, cámara excesivamente brusca y movimiento obligatorio; ofrecer ajustes de cámara.

## 9. Reparto de implementación

### Claude: capa visual y presentación

- Diseñar la lectura visual del mapa, regiones, bases, puertos y estados.
- Crear la identidad visual de cada base y región, evitando clones.
- Diseñar barcos, siluetas y presentación visual de flotas y eventos.
- Crear animaciones y presentación de dragones autónomos: reposo, vuelo, giro, aterrizaje y despegue.
- Crear avisos discretos, marcadores de mapa y presentación de encuentros.
- Entregar componentes visuales conectados a contratos de datos acordados; no inventar estados de servidor ni duplicar la lógica de eventos.

### Codex: simulación e integración técnica

- Mantener el mapa maestro, coordenadas y streaming del mundo.
- Implementar reglas, semillas, frecuencia, límites y persistencia de eventos.
- Implementar rutas y estados de navegación, movimiento y comportamiento autónomo.
- Autoridad y sincronización de eventos entre clientes en el servidor europeo único.
- Optimización, pruebas deterministas y E2E multijugador.

### Contrato compartido antes de integrar

Acordar nombres y esquemas para: `WorldRegion`, `WorldLocation`, `WorldEvent`, `NavalEvent`, `DragonActivity` y `WorldOwnershipState`. Claude no debe crear una segunda versión del mapa ni un sistema paralelo de aleatoriedad.

## 10. Criterios de aceptación

- La misma localización tiene las mismas coordenadas y conexiones en todas las casas y modos.
- Los jugadores de una sala ven los mismos eventos y resultados.
- Los eventos terrestres solo aparecen en terreno válido y los navales en agua navegable.
- Los dragones realizan movimientos autónomos suaves, sin teletransporte.
- Las bases mantienen ubicación y geometría; su estado puede cambiar por la campaña.
- El jugador puede ignorar eventos y seguir explorando.
- La densidad de eventos se puede ajustar.
- Las pruebas cubren determinismo, límites de eventos, sincronización entre dos clientes, transiciones entre regiones y rendimiento.
- No declarar el mapa completo ni 60 FPS hasta verificar cobertura geográfica y mediciones.

## Fuera de alcance de este documento

Este documento define el comportamiento deseado y el reparto, no afirma que el mapa completo, las batallas navales/terrestres, la IA de dragones ni sus animaciones estén ya implementados. Toda nueva funcionalidad debe integrarse en la rama de trabajo correspondiente y llegar mediante PR revisable. No fusionar a `main` sin aprobación expresa.
