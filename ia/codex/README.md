# Codex — integración, física, rendimiento y pruebas

## Alcance

Conquista Westerros es un juego individual para PC, con un sitio WebXR separado para Meta Quest 3. No existe backend multijugador ni cliente de salas.

Responsabilidades principales:
- Física, colisiones, rutas y coherencia de movimiento.
- Integración de los sistemas de personaje, dragón, caballo y barco.
- Servidor HTTP de producción y API de guardado personal.
- Rendimiento, presupuesto de paquete, calidad automática y estabilidad.
- Pruebas unitarias, de integración, navegador, PC y WebXR.

Reglas:
- No crear ni mantener WebSocket, lobby, salas, presencia remota o sincronización entre jugadores.
- Mantener el guardado individual y su aislamiento por token.
- Solo Targaryen monta dragones; el resto usa caballo/barco.
- Cien NPCs por ejército de base y diez soldados embarcados.
- Sin voces habladas ni subtítulos automáticos por proximidad.
- No declarar una PR lista mientras sus pruebas requeridas estén pendientes.
