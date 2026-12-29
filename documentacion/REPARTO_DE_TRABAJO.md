# Reparto de trabajo y coordinación

Este documento define responsabilidades para **Conquista Westerros**. El juego es individual; las notas antiguas sobre lobby, multijugador, salas y sincronización entre clientes quedan anuladas.

**Regla de integración:** trabajar en ramas separadas, acordar interfaces compartidas y ejecutar pruebas antes de proponer una fusión. No fusionar a `main` ni desplegar cambios con pruebas incompletas sin aprobación expresa de la directora.

## Responsabilidades

| Área | Claude | Codex | Coordinación |
|---|---|---|---|
| Interfaz, HUD, menús y presentación | Implementa diseño visual e interacción | Revisa rendimiento, accesibilidad y estados | Claude lidera la UI |
| Animaciones humanas, dragones y monturas | Modelos, rig, poses y movimiento | Colisiones, integración y pruebas | Compartir contratos de animación |
| Mundo, escenarios y vestuario | Apariencia, materiales y lectura visual | Rendimiento, geometría, colisiones y carga | No duplicar activos |
| Transporte | Animaciones y presentación | Mecánica controlable, terreno, rutas y pruebas | Solo Targaryen monta dragón; otras casas caballo/barco |
| Persistencia individual | Estados y mensajes visuales | API, validación, almacenamiento local/Supabase y pruebas | No confundir guardado con multijugador |
| Audio | Integración visual con estados de juego | Música, mezcla, ambientes, efectos y pruebas | Sin voces habladas de personajes |
| Rendimiento | Evita efectos costosos y mantiene claridad visual | Perfila CPU/GPU, memoria, cargas y presupuesto de paquete | PC primero; Quest por separado |
| WebXR Meta Quest 3 | Presentación y controles VR | Integración WebXR, build, servicio estático y pruebas | No asumir que emulación equivale a visor físico |
| Canon, narrativa y diseño | Aplica datos aprobados | Comprueba consistencia técnica | Muse apoya revisión; la directora decide |

## Arquitectura

- Un juego individual, no salas ni lobby.
- Servidor HTTP para la web y la API de guardados personales.
- No añadir WebSocket, presencia remota, sincronización de posiciones ni viajes compartidos.
- Guardado individual en navegador y respaldo remoto cuando Supabase esté configurado.
- PC en navegador como plataforma principal.
- Sitio estático WebXR separado para Meta Quest 3.
- No desarrollar ni mantener compatibilidad móvil.

## Reglas del mundo

- Solo Targaryen pueden montar dragones.
- Las demás casas usan caballo en tierra o barco desde una zona costera.
- El barco lleva diez soldados de cubierta.
- Cada base mantiene un ejército de cien NPCs en todos los perfiles gráficos.
- El diálogo de personajes es texto y solo aparece tras una interacción explícita.
- No se reproducen voces de personajes ni subtítulos de proximidad.

## Evitar conflictos

1. No duplicar el núcleo de entrada, la cámara, el movimiento o la física.
2. Antes de cambiar una API compartida, acordar nombres, datos y compatibilidad.
3. Cada PR debe describir archivos, pruebas realizadas y limitaciones.
4. Distinguir compilación, pruebas automatizadas, navegador y prueba física.
5. No declarar 60 FPS sin medición en equipos reales.
6. No fusionar ramas que sustituyen o contienen otras sin comprobar su historial y sus archivos compartidos.
7. No fusionar a `main` sin aprobación expresa.
