# Auditoría nocturna: resultados verificados

Fecha: 2026-12-28 (UTC)
Rama de trabajo: `codex/noche-auditoria-multijugador`
Base del PR: `main`
Estado: auditoría parcial; no aprobar ni fusionar.

## Alcance vigente leído
- Juego web para PC, campaña aproximada de 10 horas.
- Modo individual y multijugador.
- 20 misiones principales y 5 secundarias.
- Poniente de los libros; mapa 2D y viaje rápido.
- Sin caballos. Dragón solo dentro de la zona actual.
- Sin selector de trajes; vestimenta fija por personaje.
- Emblemas fieles al canon.
- Hasta 20 Targaryen conectados y hasta 3 jinetes.

## Evidencia visual real de CI
Ejecución: [Actions #113](https://github.com/MarinaDP2006/ConquistaDePoniente/actions/runs/52193189510)
Artefacto: [galeria-visual-poniente.zip](https://github.com/MarinaDP2006/ConquistaDePoniente/actions/runs/52193189510/artifacts/18008373709)

El ZIP contiene exactamente 10 PNG: nueve láminas de casas y una captura del mapa.

### Resultado de las nueve casas
| Casa | Resultado |
|---|---|
| Targaryen | 3/3 rostros renderizados |
| Stark | 3/3 |
| Lannister | 3/3 |
| Baratheon | 3/3 |
| Tyrell | 3/3 |
| Martell | 3/3 |
| Greyjoy | 3/3 |
| Arryn | 0/3, lámina gris vacía |
| Tully | 3/3 |

Total: 24/27 rostros visibles. Arryn no supera la auditoría. El log de CI identifica Jon Arryn, Lysa y Robin como fallidos durante la carga de modelo/texturas; el error todavía aparece como `[object Event]`. No se da por resuelto.

### Mapa
La captura muestra el mapa vertical de Poniente desde el Norte hasta Dorne, con rótulos, nodos y filtros visibles. La zona más allá del Muro queda parcialmente cortada por el encuadre. Es una mejora frente a la captura anterior, que solo mostraba el Norte, pero debe revisarse el encuadre superior antes de aprobarla como captura definitiva.

### Canon visual
Las capturas permiten revisar caras y ropa de ocho casas, pero no certifican fidelidad de todos los rasgos/atuendos a cada referencia canónica. Arryn sigue sin imagen. La revisión de los nueve blasones no se considera cerrada solo por las comprobaciones estructurales.

## Pruebas ejecutadas en Actions #113
- Instalación `npm ci`: correcta.
- Pruebas de guardado: correctas.
- Pruebas de rutas: correctas.
- Inventario: correcto (9 casas, 27 personajes, 31 nodos y 26 zonas).
- Build de producción: correcto.
- Medición Three.js en Chromium SwiftShader: ejecutada.
- Prueba de humo: fallida.
- Galería: fallida por Arryn.
- Subida del artefacto: correcta.

### Fallos de humo
Nido, Puerta de la Sangre y Puerto Gaviota rechazaron la carga 3D con el aviso de aceleración gráfica. La consola registró tres eventos de error. Las pruebas de partida completa (15), dragón/controles (11), NPC local (3) y viaje/encargo (6) sí pasaron. No se marca el CI global en verde.

## Rendimiento medido
Chromium SwiftShader (renderizado por software, no GPU real):
- FPS observado: 1; mediana a 12 s: 2.
- 159 draw calls.
- 143 geometrías.
- 98 texturas.
- Pixel ratio: 0,7.
- Canvas: 896 × 503.
- Navegación: 957,5 ms.

Esta cifra no permite afirmar rendimiento aceptable en un PC real. Falta medición con GPU física.

## Multijugador, salas, límites y guardado
Estado comprobado del repositorio en esta entrega:
- `render.yaml` configura un sitio estático, no un servidor persistente de WebSocket.
- No hay backend de salas operativas ni pruebas cliente-servidor.
- No hay enforcement autoritativo de 20 Targaryen conectados / 3 jinetes.
- No hay guardado remoto compartido; el guardado disponible es local.
- El modo individual tiene pruebas automatizadas; el multijugador no está demostrado.
- La lógica de transporte aún conserva referencias a caballo en la base de código y requiere eliminarse para cumplir el alcance sin caballos.

Por tanto, el servidor multijugador, las salas, los límites simultáneos y el guardado remoto siguen pendientes de implementación y pruebas.

## Render / preview
No se ha desplegado. El Blueprint actual solo define hosting estático y no puede alojar por sí solo el servidor multijugador requerido. La cuenta/conexión de Render no está disponible en esta sesión; no se inventa una URL de preview ni se declara un despliegue.

## Conclusión
La auditoría demuestra build y pruebas base correctas, 24/27 rostros visibles y una captura del mapa mejorada. No demuestra el cumplimiento completo del encargo: Arryn, tres zonas 3D, fidelidad canónica visual completa, rendimiento en GPU real, multijugador/salas/límites, guardado remoto y preview Render siguen abiertos.
