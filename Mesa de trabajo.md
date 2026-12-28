> ALCANCE VIGENTE: 10 horas, singleplayer y multijugador, sin caballos, dragón solo dentro de la zona, viaje rápido, mapa Poniente libros, UI realista, elección casa/personaje individuos, 20 principales y 5 secundarias, sin trajes, símbolos canon y todo fiel al canon. Manda sobre cualquier texto anterior que choque.

# Mesa de trabajo

Sin Antigravity hasta enero. No cuenta ahora.

## Herramientas
- **VS Code:** donde se programa. Clonar `ConquistaDePoniente` y ahí trabajan Claude y Codex.
- **GitHub:** la casa del proyecto. Todo cambio se sube ahí, en ramas, y `main` es la versión buena.
- **Render:** donde se publica la web. Conectar el repo y cada vez que `main` cambie, Render actualiza el juego.
- **Muse por WhatsApp:** diseño, imágenes, interfaces, HUD, menús, mapa 2D, misiones y revisión.

## Quién hace qué
- **Directora:** ideas, decisiones, retoques y aprobación.
- **Muse:** diseño, imágenes, interfaces, mapa 2D, aspecto visual, misiones y revisiones.
- **Claude, modelo de programación más fuerte:** código principal del juego en VS Code.
- **Codex:** servidor multijugador, guardado, pruebas, rendimiento web y revisión del código.

## Cómo pedir
1. Abrir la instrucción que toca en la raíz del repo.
2. Pegarla a la IA indicada: Muse aquí, Claude/Codex en VS Code.
3. La IA trabaja en su rama, prueba y resume qué hizo.
4. La directora revisa y aprueba antes de pasar a `main`.
5. Render publica desde `main`.

## Carpetas
`diseno/`, `mapa-2d/`, `personajes/`, `dragones/`, `casas/`, `misiones/`, `interfaces/`, `imagenes/`, `modelos-3d/`, `animaciones/`, `audio/`, `src/`, `pruebas/`, `ia/`.
