# Mundo vivo de Westerros: mapa, eventos y dragones

Documento de diseño para integrar escenarios, simulación y comportamiento de dragones en **Conquista Westerros**. Sustituye las referencias antiguas a mapas compartidos de multijugador.

## Visión general

El juego debe sentirse como un único mundo abierto persistente, no como una colección de mapas independientes por casa o misión. El jugador explora a pie, a caballo o en barco según su casa y ubicación; solo los Targaryen vuelan montados en dragón. Los acontecimientos del mundo continúan dentro de la partida individual aunque el jugador no participe directamente.

## 1. Mapa maestro

- Mantener la misma geografía, escala, orientación, costas, ríos, montañas, caminos y localización de asentamientos en todas las campañas individuales.
- Mantener posiciones estables y reconocibles para las localizaciones canónicas.
- Lo que cambia por campaña es el control político, presencia de personajes, guarniciones, actividad y estado de cada lugar, no la geografía.
- Incluir las grandes regiones de norte a sur y las islas relevantes, con transiciones continuas entre zonas.
- El mapa 2D sirve para orientación y viaje; el terreno 3D es el espacio explorable.
- Construir el mundo por regiones/celdas con streaming, niveles de detalle y límites de memoria.
- Si una zona no está construida, mostrarla como pendiente o inaccesible, nunca sustituirla silenciosamente por terreno inventado.

## 2. Bases y asentamientos

- Cada base debe tener ubicación fija e identidad visual propia.
- Diferenciar castillos, ciudades, aldeas, puertos, campamentos y fortalezas por arquitectura, escala, materiales, clima, relieve y heráldica.
- La geometría y ubicación son estables; propietario, actividad, ocupación y estado de alerta pueden cambiar según la campaña.
- Las bases deben tener accesos legibles, puntos de interés, NPCs, guardias y rutas de entrada/salida.
- Cada base mantiene un ejército de cien NPCs, independientemente del perfil gráfico.

## 3. Eventos terrestres

Incluir encuentros semialeatorios que respeten el contexto de la campaña:
- Patrullas por caminos y fronteras.
- Escoltas y caravanas.
- Conflictos entre grupos de NPCs.
- Asedios y disputas por bases cuando el contexto lo permita.
- Defensa de aldeas, caminos, puentes y accesos.
- Refuerzos y retirada según el resultado.

Los eventos consideran región, facciones, estado político, hora, clima, densidad, distancia al jugador y tiempo de espera. No deben aparecer sin sentido ni repetirse continuamente.

## 4. Eventos navales

- Los eventos navales solo aparecen en mares, costas y rutas navegables.
- Crear encuentros entre flotas, escoltas, patrullas y bloqueos cuando tengan sentido para las facciones.
- Los barcos siguen rutas marítimas válidas y evitan tierra, rocas y zonas no navegables.
- Los puertos son puntos fijos del mapa y conectan la navegación con regiones terrestres.
- Cada embarcación que transporta a una casa lleva diez soldados de cubierta, además de su función marinera.
- El jugador puede acercarse, ayudar, defender una ruta o ignorar el evento.

## 5. Dragones autónomos

Los dragones deben tener actividad ambiental y rutas creíbles:
- Vuelos de patrulla y desplazamiento entre puntos conocidos.
- Círculos sobre costas, montañas y territorios asociados.
- Descanso en lugares apropiados, aterrizajes y despegues completos.
- Cambios de altura, velocidad y dirección suaves, con reacción al relieve, clima y obstáculos.
- Conductas distintas según el dragón, vínculo, región y contexto narrativo.
- No hacer aparecer/desaparecer dragones delante del jugador.
- Si pertenece al jugador, respetar el control del jinete. La autonomía se aplica cuando está libre o descansando.
- Solo personajes Targaryen pueden montar dragones.

## 6. Aleatoriedad coherente en un solo jugador

- Usar eventos semialeatorios con reglas y semillas reproducibles, no aleatoriedad sin límites.
- La campaña local es la autoridad para decidir qué evento existe, dónde, cuándo y cuál es su estado.
- Los estados críticos de campaña se guardan en la partida individual.
- Los encuentros ambientales menores pueden expirar.
- No transmitir estados de jugadores, no crear salas y no sincronizar posiciones entre clientes.

## 7. Ritmo y control del jugador

- Los eventos enriquecen la exploración, no convierten cada minuto en una batalla.
- Ajustes de frecuencia: baja, normal y alta; normal como valor inicial.
- Permitir reducir o desactivar encuentros aleatorios para partidas centradas en exploración.
- Dar señales previas: humo, barcos en el horizonte, movimiento de patrullas y avisos discretos del mapa.
- No iniciar un evento hostil en zonas seguras o escenas narrativas protegidas.
- Permitir abandonar el área sin penalizaciones arbitrarias.

## 8. Rendimiento y accesibilidad

- PC es la plataforma principal. Meta Quest 3 tiene una versión WebXR independiente.
- Medir FPS, memoria y coste de carga en equipos reales antes de declarar objetivos.
- Activar LOD, culling, límites de NPC y barcos, pooling y actualización por distancia.
- Reducir densidad y frecuencia de simulación para eventos lejanos.
- No diseñar controles táctiles ni optimizaciones específicas de móvil.
- Ofrecer opciones de cámara y movimiento reducido.

## 9. Reparto

### Claude
- Identidad visual de mapa, regiones, bases, puertos y estados.
- Barcos, siluetas y presentación de eventos.
- Animaciones de dragones, reposo, vuelo, giro, aterrizaje y despegue.
- Avisos discretos, marcadores de mapa y encuentros.
- Componentes visuales conectados a contratos de datos acordados.

### Codex
- Mapa maestro, coordenadas y streaming.
- Reglas, semillas, frecuencia, límites y persistencia de eventos.
- Rutas marítimas, navegación y comportamiento autónomo.
- Física, colisiones y rendimiento.
- Pruebas deterministas y de integración de campaña individual.

### Contrato compartido

Acordar esquemas para `WorldRegion`, `WorldLocation`, `WorldEvent`, `NavalEvent`, `DragonActivity` y `WorldOwnershipState`. No crear sistemas paralelos de mapa ni de aleatoriedad.

## 10. Criterios de aceptación

- La misma localización tiene las mismas coordenadas y conexiones.
- Los eventos terrestres solo aparecen en terreno válido; los navales en agua navegable.
- Los dragones realizan movimientos autónomos suaves, sin teletransporte.
- Las bases mantienen ubicación y geometría; su estado puede cambiar por la campaña.
- El jugador puede ignorar eventos y seguir explorando.
- La densidad de eventos se puede ajustar.
- Las pruebas cubren determinismo, límites, transiciones entre regiones y rendimiento.
- No declarar mapa completo ni FPS objetivo hasta verificar cobertura y mediciones.

Este documento define diseño y criterios; no certifica que todo el mapa, batallas o IA de dragones estén implementados. Las integraciones deben pasar por PR revisable y no fusionarse a `main` sin aprobación.
