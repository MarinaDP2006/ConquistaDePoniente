# Orden de trabajo para Claude: continuar aquí

Rama `nueva-br/peaceful-meitner-6oxk0x`, PR 4. Quien retome esto lee primero este archivo.

## Reparto vigente
- **Codex**: mapa completo y continuo, coordenadas, carga por sectores, vuelo por todo Poniente, multijugador y Render.
- **Claude**: escenarios, modelos, recursos visuales, revisión de canon y pruebas de integración. No tocar el mapa ni el vuelo de Codex.

## Hecho
- **Tres dragones con esqueletos distintos** (`src/dragones/dragon.js`): Drogon y Caraxes según la serie, Meraxes según el libro. Cada uno con su habilidad.
- **Escenarios**: piedra, techos y suelos con fotografías CC0, muros en talud, contrafuertes, ventanas y saeteras (`obra.js`, `texturas.js`, `paisaje.js`, `lugares.js`).
- **Interfaz por casa**: marcos, formas y letra propios (`estilos/casas.css`, `estilos/marcos.js`).
- **Gente en cada lugar**: guardias, pueblo y bandas con los que se habla o se pelea (`src/mundo/gente.js`, `datos/pueblo.js`).
- **Piezas para el mapa de Codex**: `src/mundo/hitos.js`, con contrato en `docs/recursos-visuales-y-hitos.md`.

## Pruebas
| Prueba | Último resultado |
|---|---|
| `npm run build` | Bien |
| `node pruebas/campana.mjs` | 105219 comprobaciones, 0 fallos |
| `node pruebas/gente.mjs` | 18 bien, 0 mal |
| `node pruebas/hitos.mjs` (con `URL0=http://localhost:5173/` y Vite abierto) | 31 bien, 0 mal |
| `node pruebas/fases.mjs` | **2 de 19 fallan** |
| `node pruebas/humo.mjs`, `node pruebas/zonas.mjs` | Sin repetir desde estos cambios |

**Fallo abierto**, causado por `gente.js` (sin él, los dos recorridos pasan): el jugador automático muere demasiado en «El asedio de Los Gemelos (Edmure)», fase `resistir`, y en «Conquista por miedo con dragón: Lannister (Daemon)», fase `quemar`. No se arregla bajando la exigencia de la prueba.

## Falta, por orden
1. Arreglar ese fallo y repasar las 19 fases, humo y zonas.
2. Revisar la interfaz de las nueve casas en consejo, mapa, pausa, diálogo y elección, también en alto contraste y movimiento reducido.
3. Revisar el fuego de los tres dragones en imagen.
4. Revisar personajes, vestimenta y símbolos contra el canon.
5. Capturas nuevas en `pruebas/capturas`, y poner al día la entrega y el PR.
6. Medir FPS en una tarjeta gráfica real. Aquí no hay.

## Decisión pendiente de la directora
Meraxes era de Rhaenys, no de Rhaenyra (su dragona es Syrax). Los documentos de Codex dicen que no se monta; esta rama deja que Rhaenyra la monte porque el alcance pide esos tres dragones.
