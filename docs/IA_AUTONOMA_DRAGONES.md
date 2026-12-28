# IA autónoma de dragones: contrato técnico

Este módulo aporta una máquina de estados determinista, separada del renderizado y de los controles de Claude.

## Estados

- `ROOST_IDLE`: espera en la guarida.
- `ROOST_REST`: descanso en un punto interior/exterior autorizado.
- `ROOST_EXIT`: navegación hacia la entrada.
- `PATROL_GROUND` / `PATROL_AIR`: patrulla por puntos registrados.
- `CIRCLE`: órbita/observación alrededor de un punto de patrulla.
- `INVESTIGATE`: se dirige a un evento detectado.
- `DEFEND`: responde a una amenaza.
- `RETURN_HOME`: vuelve a la guarida asignada.
- `LAND`: sigue los puntos de aterrizaje registrados.
- `MOUNTED`: cede el control al jugador.

## Contrato de guarida

Claude debe proporcionar un objeto `Roost` con `id`, `region`, `home`, `entrance[]`, `landing[]`, `patrol[]`, `rest[]` y `noFlyRadius`. Cada punto usa coordenadas mundiales XYZ y un ID estable de guarida. No se incluyen coordenadas ficticias en el módulo: sin anclajes reales la guarida no se registra.

La cueva visual de Rocadragón que aparece en la rama de Claude todavía necesita exponer sus puntos de navegación, zonas de reposo, límites de volumen y colisionadores específicos para un dragón de gran tamaño. La existencia de una entrada decorativa no basta para registrar una guarida navegable.

## Autoridad y movimiento

`stepDragonBrain` solo emite un objetivo y cambia el estado. No modifica la posición física. El regreso se dirige primero a `entrance[0]`, después a un punto de `landing[]` y finalmente a `rest[]`; nunca intenta atravesar directamente la pared de la cueva hacia `home`. El servidor debe ejecutar el movimiento con el sistema de colisiones, validar el volumen de no-vuelo, comprobar la ruta y emitir snapshots con `revision`. Los clientes solo interpolan el estado recibido. Nunca se debe mover al dragón asignando directamente su posición al objetivo.

La selección de puntos es reproducible por semilla. Los eventos de amenaza e investigación deben proceder de la simulación autoritativa del servidor, no de mensajes arbitrarios del cliente.

## Integración pendiente

Este módulo está aislado intencionadamente: Claude está trabajando en `servidor/index.mjs`, `src/dragones/companero.js`, `src/mundo/zona.js` y los interiores. La integración en esos archivos se hará después de acordar el contrato y revisar sus cambios, para evitar sobrescribir su trabajo.


## Adaptación de las guaridas visuales

La rama de Claude ya produce anclajes visuales mediante `src/dragones/guarida.js`: `homeRoostId`, `dragon`, `centro`, `umbral`, `cama`, `plataforma.p`, `territoryRadius` y `medidas.alto`.

`servidor/adaptador-guaridas.mjs` traduce esos anclajes a puntos XYZ planos sin importar Three.js ni modificar el archivo de Claude. El umbral es la entrada, la plataforma el aterrizaje y la cama el descanso. Los cuatro puntos de patrulla se calculan alrededor del centro de la guarida real y dentro del radio territorial registrado. No se asignan coordenadas canónicas inventadas.

La integración final requiere que el servidor genere/reciba estos anclajes desde la misma definición autoritativa del mapa y no confíe en posiciones enviadas por clientes. El adaptador y su prueba están listos; todavía no está conectado al ciclo de salas de `servidor/index.mjs`.
