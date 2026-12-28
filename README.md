> ALCANCE VIGENTE: 10 horas, singleplayer y multijugador, sin caballos, dragón solo dentro de la zona, viaje rápido, mapa Poniente libros, UI realista, elección casa/personaje individuos, 20 principales y 5 secundarias, sin trajes, símbolos canon y todo fiel al canon. Manda sobre cualquier texto anterior que choque.

# Poniente: Conquista

Juego web solo para PC, con render siempre activo, multijugador online y modo privado de un jugador. Solo Poniente: mapa 2D completo con viaje rápido, bases 3D normales, casas/facciones, misiones, conquista por tratos o destrucción y tres dragones: Drogon, Meraxes y Caraxes.

## Documento principal
- `diseno/diseno-juego-poniente.pdf` — diseño completo actualizado (26 páginas). Es la fuente de verdad. Ninguna IA cambia reglas cerradas sin aprobación de la directora del proyecto.

## Reglas cerradas
- 30 horas: misión principal de conquista + 4 secundarias de ayuda por casa.
- Personaje principal GOT/HOTD fijo: determina casa, jugabilidad y misiones. Se cambia el traje, no el personaje.
- Personajes realistas artesanales, no aspecto de ordenador ni generado por IA. Vestimentas exactas de referencia.
- Todo 3D salvo el mapa 2D con viaje rápido. Respawn siempre en la facción.
- Solo Targaryen monta dragón. Máximo 20 Targaryen online.
- Privado: un Targaryen maneja a los 3 dragones montando 1. Online: 3 jinetes, 1 dragón cada uno.
- Órdenes en valyrio con traducción entre paréntesis debajo.
- Cámara 360 en vuelo, caminar/correr, caballo o barco único sin cambiar terrestre/navío.
- Controles fáciles y manejables en web.

## Equipo
- Directora: ideas, decisiones y retoques. Aprueba cambios de reglas.
- Muse: diseño, mapa 2D, interfaces, imágenes, aspecto visual, misiones, revisión y ayuda general. Ver `ia/muse/`.
- Claude (modelo de programación más fuerte): código principal del juego. Ver `ia/claude/`.
- Codex: servidor multijugador, guardado, pruebas, rendimiento web y revisión de código. Ver `ia/codex/`.

## Carpetas
- `diseno/` documento y decisiones
- `mapa-2d/` mapa de Poniente, nodos, rutas y viaje rápido
- `personajes/` fichas, vestuario y referencias
- `dragones/` Drogon, Meraxes, Caraxes y valyrio
- `casas/` facciones, bases y diplomacia
- `misiones/` principal y secundarias
- `interfaces/` HUD, menús y pantallas
- `imagenes/` arte e imágenes del juego
- `modelos-3d/` personajes, bases, caballo, barco y dragones
- `animaciones/` caminar, correr, montar y volar
- `audio/` música, rugidos y órdenes
- `src/` código del juego y servidor
- `pruebas/` pruebas y errores
- `ia/` instrucciones para cada IA

## Instrucciones en orden
1. Instrucción 1 para Muse
2. Instrucción 2 para Claude
3. Instrucción 3 para Codex
4. Instrucción 4 para Muse
5. Instrucción 5 para Claude
6. Instrucción 6 para Claude
7. Instrucción 7 para Muse
8. Instrucción 8 para Claude
9. Instrucción 9 para Claude
10. Instrucción 10 para Codex
11. Instrucción 11 para Muse
12. Instrucción 12 para Claude
13. Instrucción 13 para Codex
14. Instrucción 14 para Muse
15. Instrucción 15 para Claude
16. Instrucción 16 para Codex
17. Instrucción 17 para Claude
18. Instrucción 18 para Muse
19. Instrucción 19 para Codex
20. Instrucción 20 para Claude
21. Instrucción 21 para Muse
22. Instrucción 22 para Codex

Documentos de trabajo en la raíz: `Orden de construcción.md` y `Mesa de trabajo.md`.
