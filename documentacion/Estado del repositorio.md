# Estado del repositorio

**Actualizado: 29 de diciembre de 2026.**

## Integración principal

- `main` contiene las PR #39 y #40 fusionadas.
- La PR #45, `codex/conquista-westerros`, reúne el cambio a juego individual, nueva portada, menú de cinco entradas, API de guardados personales, transporte no Targaryen, ejércitos y eliminación de las conexiones multijugador.
- La PR #45 incorpora la rama de colisiones #43: la comparación de Git muestra que está 95 commits por delante de #43 y no le falta ningún commit de aquella rama. No fusionar #43 por separado.
- Las últimas modificaciones de la PR #45 incluyen la retirada de avisos y etiquetas de NPC por proximidad. La validación de persistencia y el presupuesto de paquete han terminado correctamente; la matriz completa de PC/VR y la prueba específica de juego individual siguen pendientes/en cola para el último SHA. No declarar la PR terminada hasta ver esos resultados.

## Otras PR abiertas

- **#46, `claude/bajar-y-gafas`:** contiene la continuación de animaciones y órdenes de dragón; la comprobación Quest terminó correctamente, pero la matriz completa aún no había terminado en la última consulta.
- **#44, `claude/vida-en-movimiento`:** está contenida en #46; #46 tiene cinco commits adicionales y no le faltan commits de #44. No fusionarlas por separado.
- **#41, música por casas:** tiene conflictos y su prueba de sonido falló por niveles de salida demasiado bajos; no fusionar sin corregir y volver a validar.
- **#43, colisiones 3D:** está incorporada en #45; no fusionar de forma independiente.

La propiedad `mergeable` de GitHub solo informa sobre conflictos de texto. No sustituye a la validación de CI ni a la revisión de cambios que se solapan.

## Servicios Render

- La web PC usa el servicio principal `conquista-de-poniente`.
- El sitio WebXR independiente `conquistaponiente` ya existe y está en estado Live. Su última publicación comprobada se construyó desde el `main` anterior a la PR #45.
- Al integrar la nueva versión, se debe reconstruir también el sitio WebXR y verificar que su proxy de `/api/*` llega al guardado personal del servicio principal.
- No crear un segundo servicio VR ni eliminar el servicio principal: el juego y la API de guardado siguen necesitándolo.

## Reglas actuales

No reintroducir salas, lobby, WebSocket ni sincronización entre jugadores. El guardado remoto individual sí se conserva. PC es la plataforma principal; WebXR Quest es una experiencia separada; móvil queda fuera del alcance.
