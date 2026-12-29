# Estado del repositorio

**Actualizado: 29 de diciembre de 2026.**

## Integración

- `main` ya contiene las mejoras de interfaz, animación y VR de las PR #39, #40, #44 y #46.
- La rama `codex/westerros-individual-main` parte del `main` posterior a la #46 y prepara la nueva entrega individual **Conquista Westerros**. Se abrirá como PR nueva cuando la primera batería de validación esté configurada.
- La PR #48 de Claude mejora el acecho y el zarpazo de los tres dragones. Su comportamiento de cabeza y cuello se ha integrado en la candidata individual y se añade una prueba de gestos.
- Las antiguas PR #45 y #47 no son la candidata actual; quedaron por detrás de `main` y no deben fusionarse por separado.
- La PR #43 de colisiones se cerró sin fusionar. Su barrido volumétrico 3D del cuerpo del dragón se ha trasladado a la candidata individual.
- La PR #41 de música por casas sigue independiente y no se debe fusionar sin corregir su validación de niveles.

## Alcance actual de la candidata

- Campaña exclusivamente individual; sin lobby, salas, jugadores remotos ni WebSocket.
- Se conservan los guardados personales locales y remotos.
- Menú inicial con cinco opciones: Jugar, Cargar Partida, Ajustes, Créditos y Salir.
- Portada 3D en la Sala de los Reyes, marca Conquista Westerros y tipografía Cinzel.
- Solo Targaryen puede montar dragones. Las demás casas reciben caballo en tierra o barco en las zonas navegables.
- Diez soldados embarcados por barco y cien soldados por ejército de base. La prueba de colisiones mide formaciones reales en nueve sedes.
- Ninguna voz de personaje, dragón o combatiente; conversaciones escritas solo al interactuar. Sin saludos ni etiquetas flotantes por proximidad.
- The Crown Realm, tema 2, está configurado como pista de inicio, pero el archivo MP3 autorizado aún no está dentro del repositorio.
- PC es la plataforma principal. Meta Quest 3 tiene un sitio estático WebXR separado que ya existe en Render.

## Servicios

- PC: https://conquista-de-poniente.onrender.com/
- Quest 3: https://conquistaponiente.onrender.com/
- No crear un segundo servicio VR. Tras integrar la candidata en `main`, comprobar el despliegue existente de WebXR y su proxy de guardados personales.

## Validación pendiente

La compilación, tests de modo individual, nueve bases, transporte, gestos, vuelo, rendimiento y WebXR deben ejecutarse sobre el SHA final de la PR candidata. La emulación IWER no sustituye una prueba física del Quest 3. No declarar que el archivo musical está reproduciéndose hasta incorporarlo y escucharlo en una build.
