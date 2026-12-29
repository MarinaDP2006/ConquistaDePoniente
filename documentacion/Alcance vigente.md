# Alcance vigente: Conquista Westerros

Este documento sustituye las notas antiguas que describían multijugador, transporte solo con dragones o adaptación móvil.

## Experiencia

- **Nombre:** Conquista Westerros.
- **Modo:** un jugador. No existen salas, lobby, presencia remota, WebSocket ni juego simultáneo.
- **Plataforma principal:** PC en Windows, macOS y Linux, desde navegador o ejecución local.
- **Realidad virtual:** versión WebXR independiente para Meta Quest 3, desde el navegador del visor. Es complementaria a PC.
- **Móvil:** fuera del alcance.

## Inicio

El menú principal contiene exactamente estas cinco opciones:

1. Jugar
2. Cargar Partida
3. Ajustes
4. Créditos
5. Salir

La pantalla inicial presenta la Sala de los Reyes, con el título **CONQUISTA WESTERROS**, tipografía de fantasía sobria y una pieza musical épica instrumental. La elección de casa/personaje ocurre después de pulsar Jugar.

## Casas, transportes y ejércitos

- Solo la casa Targaryen puede montar dragones.
- Las demás casas disponen de caballo en tierra o barco en las zonas costeras.
- El caballo y el barco son monturas controlables por el jugador, no transportes automáticos.
- Cada barco lleva diez soldados de cubierta.
- Cada base mantiene un ejército de cien NPCs. El número no depende del perfil gráfico.

## Diálogo y sonido

- No hay voces habladas de personajes.
- Las conversaciones son texto y aparecen al iniciar una interacción explícita.
- No hay saludos, bocadillos o subtítulos de NPC disparados por acercarse.
- No se muestran etiquetas flotantes de personajes al aproximarse.
- La música, ambientes y efectos del mundo pueden sonar, pero no se sintetiza voz de personajes.

## Guardado

Las partidas individuales se conservan en el almacenamiento local y, cuando el servicio está configurado, se sincronizan mediante la API personal de guardados. Esta API no permite compartir una sesión de juego con otro jugador.

## Criterios de aceptación

- El menú ofrece solo las cinco opciones acordadas.
- Cargar Partida recupera los guardados existentes.
- El cliente, el servidor y CI no contienen funcionalidad multijugador activa.
- Solo Targaryen puede iniciar el vuelo con dragón.
- Las demás casas pueden montar y controlar caballo/barco.
- Hay cien NPCs en el ejército de cada base y diez soldados en cada barco.
- Ningún NPC habla por audio ni presenta líneas de proximidad.
- PC y Quest se validan por separado; no declarar validado el visor físico a partir de un emulador.
