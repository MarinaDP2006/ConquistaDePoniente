# Música y audio del juego

## Estado real

El motor anterior generaba música modal procedural y efectos con Web Audio. Se conserva como fallback ligero, pero no equivale a una banda sonora orquestal grabada. La carpeta `src/cliente/public/audio/` es el destino de las pistas originales; no se deben incluir pistas de terceros ni archivos de Mixamo.

## Reproductor de pistas

`src/cliente/nucleo/audio.js` expone:

- `reproducePista(url, { loop, fade, volumen })`: carga y decodifica una pista, la almacena en caché y hace crossfade con la anterior.
- `detienePista(fade)`: desvanece la pista activa.
- `musica(casa)`: conserva la música procedural por casa como fallback y para transiciones cuando no haya una pista externa disponible.

Las pistas se conectan al bus de música, por lo que respetan volumen general y volumen de música. No se debe iniciar la reproducción automática antes de una interacción del usuario: llamar a `despierta()` desde el gesto que inicia el juego y después cargar la pista.

## Convención de assets propuesta

| Ruta pública | Uso | Comportamiento |
|---|---|---|
| `/audio/menu.ogg` | Menú principal | Bucle calmado, motivo reconocible |
| `/audio/exploracion.ogg` | Exploración de Poniente | Bucle ambiental, capas discretas |
| `/audio/batalla.ogg` | Combate terrestre | Mayor pulso y percusión, sin saturar efectos |
| `/audio/naval.ogg` | Navegación y batalla naval | Cuerdas graves, viento y percusión marítima |
| `/audio/dragon.ogg` | Vuelo y presencia de dragones | Capa amplia y grave, sin tapar rugidos |

Guardar los archivos bajo `src/cliente/public/audio/` para que Vite los publique como `/audio/...`. Preferir OGG/Opus o MP3 de respaldo, estéreo, frecuencia de 44,1 o 48 kHz y mezcla normalizada. Mantener los bucles limpios y evitar silencios accidentales al principio o final.

## Reglas de mezcla

- La música debe quedar por debajo de diálogos, órdenes, pasos, combate y rugidos.
- Los cambios de región/casa deben usar fundidos, no cortes bruscos.
- El audio ambiente y los efectos deben seguir teniendo controles independientes.
- Al silenciar música no se silencian efectos ni ambiente.
- No reproducir dos pistas completas simultáneamente salvo capas diseñadas expresamente para ello.
- Respetar pausa, pestaña en segundo plano, ahorro de batería y ajustes de accesibilidad.
- En móvil, cargar la pista solo después del primer gesto y liberar buffers que no se reutilicen.

## Pendiente antes de darlo por terminado

1. Incorporar composiciones originales con licencia adecuada.
2. Añadir los archivos reales a `src/cliente/public/audio/`.
3. Conectar cada estado del juego con su pista y comprobar que el crossfade funciona al cambiar de menú, región, combate, mar y vuelo.
4. Probar en Chrome/Firefox móvil y escritorio, con volumen cero, reconexión y pausa.
5. Medir peso descargado y evitar cargar todas las pistas al arrancar.

La existencia del reproductor no significa que las pistas finales estén ya incluidas ni conectadas a todas las escenas.
