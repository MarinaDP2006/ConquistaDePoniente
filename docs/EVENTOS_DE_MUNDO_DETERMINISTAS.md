# Eventos deterministas del mundo abierto

El planificador genera sucesos terrestres, navales y dracónicos de forma reproducible a partir de una semilla de servidor. No crea ni desplaza localizaciones canónicas.

## Eventos

- Tierra: patrullas, escaramuzas, caravanas, defensa de aldeas y asedios.
- Mar: patrullas, enfrentamientos, bloqueos de puerto y escoltas.
- Dragones: patrullas, círculos de observación e investigación.

## Datos obligatorios del mapa

El mapa maestro registra localizaciones con ID estable, tipo, región, coordenadas, marca de zona segura y permiso de asedio. Las rutas marítimas se registran con ID, origen, destino, waypoints y puertos vinculados. Si faltan rutas o localizaciones válidas, el planificador no inventa posiciones.

## Seguridad y persistencia

Las zonas marcadas como seguras quedan excluidas de eventos hostiles. Cada evento tiene ID determinista, semilla, dominio, localización o ruta, y estado. El planificador ofrece `exportState()` y `restoreState()` para guardar/restaurar semilla, estado del generador, reloj, enfriamientos y eventos activos. El servidor es el único que debe crear, terminar y replicar eventos. La persistencia de eventos críticos debe conectarse al almacenamiento remoto; los sucesos menores pueden regenerarse desde semilla.

## Integración pendiente

El módulo es independiente y no altera los archivos de Claude ni el mapa visual. El servidor de salas debe registrar los datos reales del mapa maestro y llamar a `tick` desde su ciclo de simulación. No se debe considerar funcional en producción hasta que esa integración, persistencia y sincronización estén probadas.


## Fachada de simulación

`servidor/simulacion-mundo.mjs` compone el planificador de eventos, los cerebros de dragones y los grupos familiares en una única fachada para el servidor europeo. Expone `tick`, `snapshot`, `exportState` y `restoreState`. La prueba integrada verifica que el estado restaurado continúa con los mismos resultados deterministas.

Esta fachada todavía debe conectarse al ciclo de salas del servidor. No crea un servidor regional nuevo ni modifica el servicio Render.


## Persistencia remota

`servidor/persistencia-mundo.mjs` guarda y recupera el estado serializado de `WorldSimulation` en la tabla `world_simulation_state`. La migración correspondiente crea una fila por mundo, con versión y fecha de actualización. El acceso se hace solo desde servidor con `SUPABASE_SECRET_KEY` (o la antigua clave `SUPABASE_SERVICE_ROLE_KEY`); nunca desde el cliente. El límite por escritura es 1 MiB.

La migración y el adaptador están preparados, pero no se aplican ni se conectan a Render desde esta PR. La integración con el ciclo de servidor y la configuración de credenciales requiere coordinar el backend actual de Claude y la rama de guardados Supabase.
