# Colisiones, comportamiento autónomo de dragones y movimiento de la familia

## Objetivo
Convertir las reglas de movimiento en sistemas verificables, no en animaciones que atraviesan el escenario. Este documento define el contrato de implementación para Codex y la parte visual que corresponde a Claude. No afirma que estas funciones ya estén implementadas.

## Reglas no negociables
- Ningún personaje, dragón, montura, barco o tropa debe atravesar geometría sólida.
- Las colisiones deben respetar el tamaño real aproximado del actor, no solo el punto central.
- El dragón no entra en interiores, salones, torres ni volúmenes cerrados del castillo. En Rocadragón y otros asentamientos debe usar zonas exteriores autorizadas.
- Cada dragón no montado tiene un lugar de reposo/cueva asignado y vuelve allí cuando termina su actividad.
- Los dragones pueden tener rutinas y variaciones aleatorias controladas mientras no estén montados, pero no teletransportarse ni cambiar de estado de forma imposible.
- Montar al dragón transfiere el control al jugador y suspende la IA autónoma. Desmontar devuelve el control al sistema de comportamiento.
- En una pelea, la familia y escoltas reaccionan con navegación válida, sin atravesar muros ni apilarse en una única coordenada.
- En Rocadragón debe quedar siempre al menos un miembro designado de la familia/guardia doméstica como presencia permanente. No debe desaparecer por seguir al jugador ni por una salida de combate.

## Parte técnica de Codex

### 1. Colisiones y navegación
Inspeccionar primero `src/mundo/zona.js`, `src/mundo/obra.js`, `src/mundo/jugador.js`, `src/dragones/companero.js`, `src/dragones/dragon.js`, `src/mapa/mundo-volable.js` y los sistemas de terreno/streaming.

Implementar un contrato común:
- `CollisionWorld`: consulta de sólidos, suelo, agua, puertas, volúmenes interiores y zonas prohibidas.
- `Collider`: cápsula para humanoides, cápsula/caja orientada o volumen compuesto para dragones, caja/cápsula para barcos.
- `NavigationQuery`: comprobar espacio libre, altura, pendiente, acceso y ruta transitable.
- `resolveMotion(previous, desired, collider)`: barrido del volumen entre posiciones para impedir tunneling; deslizamiento por superficies y resolución estable de esquinas.
- Separar colisión física, navegación y zonas de interacción. No usar una sola comprobación de punto para todo.

Criterios:
1. El jugador no cruza paredes, puertas cerradas, rocas ni edificios.
2. NPC y soldados no atraviesan estructuras ni se quedan vibrando en esquinas.
3. Los dragones respetan terreno, árboles/rocas grandes, murallas, torres y volúmenes de castillos.
4. Si no hay ruta válida, el actor espera, recalcula o elige un punto seguro; nunca atraviesa el obstáculo.
5. Colisiones cliente/servidor coherentes en multijugador. El servidor valida posiciones y movimientos relevantes.

### 2. Zonas de vuelo prohibidas y cuevas
- Registrar volúmenes de castillos/interiores como `noFlyVolumes`, con margen de seguridad mayor que el collider del dragón.
- Definir corredores exteriores y plataformas de aterrizaje autorizadas.
- Un dragón no puede entrar en el volumen de un edificio aunque el objetivo aleatorio quede dentro.
- Cada dragón tiene `homeRoostId`, `homePosition`, `territoryRadius` y puntos secundarios seguros.
- La cueva debe ser un destino físico alcanzable, con entrada y espacio de giro. No basta con esconder al modelo al llegar.
- Si la cueva está ocupada, elegir otro punto de reposo asignado o esperar fuera sin bloquear la entrada.
- En Rocadragón, diferenciar cuevas/guaridas, patios exteriores y castillo. No confundirlos.

### 3. Máquina de estados de dragón no montado
Estados sugeridos:
`ROOST_IDLE`, `ROOST_REST`, `ROOST_EXIT`, `PATROL_GROUND`, `PATROL_AIR`, `CIRCLE`, `PERCH`, `FEED`, `INVESTIGATE`, `DEFEND`, `RETURN_HOME`, `LAND`, `MOUNTED`.

- Elegir acciones por semilla reproducible y temporizadores con variación, no `Math.random()` sin control por frame.
- Rutinas: dormir/descansar, salir de la cueva, caminar por su zona, extender alas, despegar, volar en círculos, patrullar, posarse en un punto permitido, investigar un sonido/evento y regresar a su guarida.
- Frecuencia y duración varían por individuo, edad/temperamento/estado y peligro.
- En combate puede defender su zona o huir si está en desventaja; no debe abandonar indefinidamente su territorio.
- Prioridades: montado > peligro inmediato/defensa > regreso a guarida > rutina.
- Si pierde ruta o no puede aterrizar, abortar objetivo y escoger un destino válido.
- No volar dentro de castillos ni atravesar murallas para llegar a un punto.
- Sin jugador montado, el dragón debe seguir vivo y visible en su ecosistema; no ser una entidad decorativa estática.

### 4. Familia, escolta y Rocadragón
Crear una formación lógica para miembros familiares y guardia doméstica:
- Cada miembro tiene estado: `HOME`, `FOLLOW`, `TRAVEL`, `GUARD`, `EVACUATE`, `COMBAT`, `RETURN_HOME`.
- El jugador puede viajar con una comitiva razonable; los miembros no tienen que estar todos pegados ni formar una fila rígida.
- En peligro, los combatientes capaces defienden o cubren la retirada; no combatientes buscan refugio seguro mediante rutas navegables.
- Miembros con dragón y permiso narrativo pueden montar y volar solo si el modelo/rig, la montura y el sistema de control están disponibles. Si no, usan rutas terrestres o permanecen en una posición segura.
- La comitiva se divide por roles: escolta cercana, retaguardia y miembros protegidos. Evitar que todos ataquen al mismo objetivo.
- En Rocadragón mantener un puesto de presencia permanente: al menos un miembro familiar designado o, si la historia/partida no dispone de familiares elegibles, un guardia doméstico persistente. El puesto no se vacía al iniciar un viaje o pelea.
- El sistema debe guardar quién ocupa el puesto y reasignarlo si el ocupante sale, cae o cambia de rol.
- Al acabar el conflicto, reagrupar supervivientes y regresar a destinos seguros.

No inventar parentescos, monturas o habilidades canónicas: leer el estado de campaña y fichas existentes. Si una persona no puede montar un dragón por canon o configuración, no asignárselo automáticamente.

### 5. Multijugador y rendimiento
- La autoridad europea del servidor decide estados, objetivos y eventos importantes.
- Sincronizar estado, objetivo, posición, orientación, velocidad y semilla; no replicar cada hueso en cada frame.
- Evitar dos clientes que asignen órdenes distintas al mismo NPC/dragón.
- Usar navegación por interés/zona, LOD de IA y límites de actores activos.
- Simulación a paso fijo o subpasos para colisiones; interpolación visual en cliente.
- Calidad adaptativa y presupuesto de CPU para móvil/PC.

### 6. Pruebas obligatorias
Automatizar escenarios reproducibles:
1. Jugador contra pared, esquina, puerta cerrada, roca y edificio.
2. NPC patrulla alrededor de edificio sin atravesarlo.
3. Dragón vuela junto a castillo y no entra en ningún volumen prohibido.
4. Dragón sale de cueva, patrulla, aterriza y vuelve a su guarida.
5. Dos dragones no ocupan el mismo punto de aterrizaje ni bloquean la entrada.
6. Montar suspende la IA; desmontar la reanuda sin salto de posición.
7. Combate junto a Rocadragón: familia/escolta busca rutas válidas y el puesto permanente nunca queda vacío.
8. Caída, desconexión o muerte/incapacitación del ocupante provoca reasignación segura del puesto.
9. Dos clientes ven los mismos estados y no duplican actores.
10. Pruebas de rendimiento con población baja/media/alta en móvil y PC. Reportar métricas reales; no declarar 60 FPS sin medición.

## Trabajo de Claude: capa visual y contenido de escena
Claude debe encargarse de:
- Modelar/diseñar cuevas y guaridas reconocibles, entradas amplias, plataformas de reposo, patios y zonas exteriores de aterrizaje.
- Añadir colisionadores/volúmenes de autoría a edificios, murallas, torres, rocas, árboles grandes y entradas; entregar IDs estables y dimensiones/transformaciones.
- Crear puntos visuales de reposo, nidos, perchas, zonas de patrulla y señales de peligro.
- Animaciones de dragones: respiración en reposo, dormir, levantarse, caminar, estirar alas, despegar, vuelo circular, giro, aterrizaje, defender, huir y volver a la cueva.
- Animaciones y puesta en escena de familiares, guardias y escoltas: caminar en formación, montar/desmontar cuando corresponda, cubrir retirada, refugiarse, combatir, reagruparse y volver.
- Variantes de postura/animación por personalidad y tamaño, sin cambiar la lógica de navegación.
- No implementar por su cuenta una segunda IA o sistema de colisiones. Integrar mediante los contratos y IDs acordados con Codex.

## Contrato de integración
Antes de tocar módulos compartidos, acordar nombres y estructura de:
`CollisionWorld`, `Collider`, `NavigationQuery`, `NoFlyVolume`, `Roost`, `DragonBrainState`, `FamilyMemberState` y `PermanentHomePost`.

Claude entrega escenas/activos y metadatos de colisión; Codex integra física, navegación, IA, servidor y pruebas. Evitar cambios paralelos en los mismos archivos.

## Definición de terminado
No se considera terminado por tener animaciones o por compilar. Debe superar todas las pruebas anteriores en navegador, con dos clientes cuando corresponda, y mostrar resultados/capturas. No fusionar a `main` sin aprobación expresa.
