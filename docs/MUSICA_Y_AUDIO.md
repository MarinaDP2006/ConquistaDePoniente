# Música y audio del juego

## Motor y API

El motor Web Audio mantiene los ambientes, efectos y música procedural por casa como fallback. Ahora `src/cliente/nucleo/audio.js` también expone:

- `reproducePista(url, { loop = true, fade = 1.2, volumen = 1 })`: descarga y decodifica una pista, la almacena en caché (máximo 8 pistas) y hace crossfade con la anterior.
- `detienePista(fade = 1, { fallback = true })`: desvanece la pista externa y recupera la música procedural si se solicita.
- La música externa usa el bus de música existente, por lo que respeta el volumen general y el control independiente de música.

La reproducción debe iniciarse tras una interacción del usuario. La carga se hace bajo demanda, no se descargan todas las pistas al arrancar. Las cargas antiguas se descartan si el usuario cambia de pista antes de que termine la descarga.

## Assets propuestos

| Ruta pública | Uso |
|---|---|
| `/audio/menu.ogg` | Menú principal |
| `/audio/exploracion.ogg` | Exploración de Poniente |
| `/audio/batalla.ogg` | Combate terrestre |
| `/audio/naval.ogg` | Navegación y batalla naval |
| `/audio/dragon.ogg` | Vuelo y presencia de dragones |

Los archivos deberán estar bajo `src/cliente/public/audio/`, ser composiciones originales con licencia adecuada y tener bucles limpios. No se incluyen pistas finales en esta PR.

## Mezcla y accesibilidad

- Mantener música por debajo de diálogos, órdenes, combate y rugidos.
- Cambiar de escena con fundidos, no cortes bruscos.
- Silenciar música no silencia efectos ni ambiente.
- Respetar pausa, suspensión de pestaña, ahorro de batería y controles de volumen.
- Comprobar carga, crossfade, silencio y recuperación procedural en Chrome/Firefox de escritorio y móvil.

## Estado

El reproductor, la caché y el crossfade están implementados. Faltan las composiciones originales finales y conectar cada escena/estado del juego con la pista correspondiente. No se afirma que la banda sonora esté terminada.
