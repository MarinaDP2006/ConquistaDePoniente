# Música de Conquista Westerros

## Música de la portada

La pista elegida para el menú principal es **The Crown Realm, tema 2**. El juego espera el archivo autorizado en:

`src/cliente/public/music/the-crown-realm-track-2.mp3`

El archivo original no forma parte del repositorio en este momento. No se incluye una copia no autorizada ni se sustituye por otra melodía.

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
| Arryn | Pendiente | Sin grabación generada |
| Tully | Pendiente | Sin grabación generada |

Las elecciones de las siete primeras casas están registradas en `src/cliente/datos/casas.js` mediante `alternativaMusica`. Arryn y Tully conservan `null` hasta disponer de sus grabaciones reales.

El motor de audio actual genera motivos instrumentales distintos mediante sus modos y pulsos propios. Los títulos y números de alternativa no significan que existan nueve archivos MP3 independientes. Para reproducir las grabaciones completas elegidas, hay que incorporar los archivos de audio autorizados correspondientes.
