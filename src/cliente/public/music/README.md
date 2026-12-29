# Música de Conquista Westerros

## Música de la portada

La pista elegida para el menú principal es la grabación original compartida en SoundBreak: https://app.soundbreak.com/listen/9f66544a

El archivo de audio descargable todavía no forma parte del repositorio. La referencia queda registrada, pero no se declara integrada ni se sustituye por otra melodía.

## Temas de las casas

Cada casa tiene un título propio en español, registrado también en `src/cliente/datos/casas.js`:

| Casa | Título |
|---|---|
| Targaryen | El legado del dragón |
| Stark | El invierno no olvida |
| Lannister | El precio del oro |
| Baratheon | La furia de la tormenta |
| Tyrell | Bajo la rosa dorada |
| Martell | El sol nunca se arrodilla |
| Greyjoy | Nacidos del hierro y el mar |
| Arryn | Donde reinan las alturas |
| Tully | El juramento de las aguas |

### Versiones elegidas

| Casa | Alternativa seleccionada | Estado |
|---|---:|---|
| Targaryen | 1 | Elegida |
| Stark | 3 | Elegida |
| Lannister | 1 | Elegida |
| Baratheon | 2 | Elegida |
| Tyrell | 2 | Elegida |
| Martell | 2 | Elegida |
| Greyjoy | 2 | Elegida |
| Arryn | Composición original creada | Archivo generado fuera del repositorio; pendiente de incorporar |
| Tully | Composición original creada | Archivo generado fuera del repositorio; pendiente de incorporar |

Las elecciones de las siete primeras casas están registradas en `src/cliente/datos/casas.js` mediante `alternativaMusica`. Las composiciones instrumentales originales de Arryn y Tully (72 segundos cada una) ya están versionadas y conectadas al reproductor:

- Arryn: `Arryn_Donde_reinan_las_alturas.mp3`
- Tully: `Tully_El_juramento_de_las_aguas.mp3`

El reproductor las carga desde `/music/` en bucle y aplica los controles de volumen general y de música. Las demás casas conservan por ahora sus motivos generados por el motor de audio.

El motor de audio actual genera motivos instrumentales distintos mediante sus modos y pulsos propios. Los títulos y números de alternativa no significan que existan nueve archivos MP3 independientes. Para reproducir las grabaciones completas elegidas de las otras casas, todavía hay que incorporar sus archivos de audio autorizados correspondientes.
