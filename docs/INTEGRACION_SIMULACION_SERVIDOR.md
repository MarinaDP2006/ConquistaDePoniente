# Integración autoritativa de la simulación del mundo

## Estado comprobado

La fachada `WorldSimulation` y sus módulos están implementados y sus pruebas de GitHub Actions pasan en el commit revisado. Eso valida la lógica aislada, no que la simulación esté activa en el juego.

El servidor de salas de `servidor/index.mjs` todavía no importa `WorldSimulation`, no mantiene un reloj de simulación y no emite snapshots de dragones, familia o eventos. No se debe anunciar la IA autónoma ni los eventos aleatorios como funcionales en el servidor hasta completar esa conexión.

## Dragones: origen de los anclajes

`src/dragones/guarida.js` construye los puntos de cada guarida en tiempo de carga de una zona. `levanta(z, o, ids)` usa `busca(z, o, id, ya)`, que consulta el relieve, el agua, los caminos y los colisionadores de la escena. El objeto visual resultante expone `homeRoostId`, `centro`, `umbral`, `cama`, `plataforma.p`, `territoryRadius` y `medidas`.

`servidor/adaptador-guaridas.mjs` transforma correctamente esos puntos XYZ en el contrato plano de la IA. Sin embargo, el adaptador no convierte por sí solo la escena del navegador en una fuente autoritativa para el servidor. No se deben aceptar coordenadas enviadas libremente por un cliente: un cliente modificado podría registrar guaridas, rutas o zonas seguras falsas.

### Requisito previo

Crear un manifiesto de mapa versionado y autoritativo, generado a partir de la misma definición de mundo que usa el cliente, con IDs estables y coordenadas XYZ para:
- guaridas, entrada, aterrizaje, descanso y límites;
- zonas de exclusión/no-vuelo y zonas seguras;
- localizaciones terrestres y permisos de asedio;
- puertos, rutas marítimas y waypoints.

El servidor debe cargar ese manifiesto desde sus propios archivos, comprobar su versión/hash y registrar los puntos antes de iniciar los ticks. No debe tomar el manifiesto de un mensaje WebSocket del jugador. Si el manifiesto falta o no coincide con la versión del mundo, la simulación debe permanecer desactivada y registrar un error claro, nunca inventar coordenadas.

## Familia y guardia permanente

`FamilyAutonomyRegistry` requiere `homeId`, posición de residencia, ID de guardia, puesto de guardia y rutas de evacuación/escolta. En la escena actual no hay un contrato equivalente completo y verificado para todos esos puntos. No se deben rellenar con coordenadas aproximadas ni reutilizar el centro de una zona como si fuera el puesto de guardia.

La escena debe exponer anclajes semánticos estables para residencia, puesto permanente y rutas seguras. Después se incorporarán al mismo manifiesto autoritativo.

## Secuencia de integración

1. Acordar con el responsable de escenas el esquema y los IDs estables del manifiesto.
2. Generarlo desde datos canónicos del mapa, no desde posiciones arbitrarias del cliente.
3. Añadir validación de versión, coordenadas, zonas seguras, rutas y límites al arranque del servidor.
4. Crear una instancia de `WorldSimulation` por proceso europeo, no una por jugador ni un servicio Render adicional.
5. Ejecutar ticks con delta de tiempo monotónico y reloj absoluto separado.
6. Aplicar los objetivos de IA mediante el motor de movimiento y colisiones autoritativo. La máquina de estados no mueve entidades por sí misma.
7. Emitir snapshots versionados a las salas y hacer que los clientes interpolen, sin aceptar del cliente posiciones de IA como autoridad.
8. Persistir el estado solo después de validar la migración y el adaptador Supabase en un entorno de prueba.

## Pruebas de aceptación antes de activar

- El mismo manifiesto y semilla producen los mismos eventos y rutas.
- No aparecen eventos en zonas seguras ni fuera de localizaciones/rutas registradas.
- Un dragón puede salir, patrullar, regresar, aterrizar y descansar sin atravesar roca ni zonas no volables.
- La guardia permanente permanece en su puesto y vuelve tras un combate.
- Dos salas reciben el mismo estado autoritativo sin duplicar la simulación.
- Reiniciar y restaurar el estado no duplica eventos ni altera la secuencia determinista.
- Las pruebas E2E verifican mensajes de snapshots reales, no solo las clases aisladas.

## Alcance de despliegue

Esta documentación y la lógica de la PR no modifican Render ni aplican migraciones Supabase. La activación en el único servidor europeo requiere revisión y aprobación explícitas.
