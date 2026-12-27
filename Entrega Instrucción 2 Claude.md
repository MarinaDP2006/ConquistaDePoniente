# Entrega Instrucción 2 Claude

Base web jugable con Vite y Three.js. La interfaz toma como referencia la aprobada de Muse. No se ha cambiado ninguna regla ni ningún documento anterior.

## Qué hay
- **Principal:** Rocadragón en 3D de fondo, nueva partida, continuar, cargar, ajustes y salir. Multijugador aparece cerrado hasta que Codex haga el servidor.
- **Selección:** 9 casas con su blasón, lema, tipografía y salón. Las 27 personas están allí, en cuerpo entero, te miran, hablan y contestan. Sin trajes intercambiables.
- **Mapa de Poniente:** geografía de los libros, 31 lugares, regiones, ríos, caminos, filtros, zoom, ficha, viaje rápido y motivo cuando no puedes viajar.
- **Zonas 3D:** 26 lugares transitables. Las 9 sedes tienen plano propio; los 17 secundarios comparten piezas.
- **Movimiento:** caminar, correr, saltar, agacharse, aguante, caída y cámara 360. Al morir se vuelve a la sede de la casa.
- **Dragones:** Drogon, Meraxes y Caraxes acompañan a los Targaryen y obedecen seis órdenes en valyrio con traducción debajo.
- **HUD, diario y pausa:** Continuar, Mapa, Diario, Guardar, Cargar, Ajustes y Salir.
- **Ajustes:** Gráficos, Audio, Controles con teclas reasignables, Juego y Accesibilidad. Se aplican y se guardan.
- **Render:** `render.yaml` listo para un sitio estático. No se ha desplegado.

## Cómo probarlo
Node 22.12 o superior.

```
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/
npm run preview    # http://localhost:4173
npm run prueba     # tras compilar; necesita Playwright con Chromium
```

Controles: WASD y ratón, Mayús correr, Espacio saltar, C agacharse, E hablar, F habilidad, M mapa, J diario, Q órdenes al dragón, Escape pausa.

En Render: New, Blueprint, elegir el repositorio y la rama.

## Qué falta
- Combate, asaltos y conquista completa. Los tratos y encargos son una primera versión.
- Montar dragón, caballo y barco.
- Multijugador, servidor y guardado en la nube. Ahora se guarda en el navegador.
- Voces grabadas y música compuesta. El sonido actual se genera con código.
- Interiores, y visitar Desembarco del Rey, la Fortaleza Roja, Pozo Dragón, Los Gemelos y Fuerte Terror.
- Acabado artesanal de caras, pelo y ropa.
- Medir en un PC real si llega a 60 fps. Aquí solo había dibujo por procesador.

## Para que decida la directora
- La corrección aprobada «sin trajes» prevalece sobre cualquier referencia histórica del PDF. Cada persona conserva su vestimenta canónica fija.
- El único documento maestro de diseño es `diseno/Diseño completo del juego de Poniente.pdf`. No mantener copias Markdown ni reconstrucciones del diseño.
- Agacharse es C y no Ctrl, porque Ctrl+W cierra la pestaña.
- Parte de los blasones usa cargas de licencia no comercial. Ver `CREDITOS.md`.

## Qué lee Codex
Esta entrega, `CREDITOS.md`, `pruebas/humo.mjs` y la Instrucción 3. `src/cliente/taller/` son mesas de prueba de desarrollo y no entran en la compilación.
