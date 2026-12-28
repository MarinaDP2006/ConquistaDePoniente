# Poniente: Conquista

Juego web para PC ambientado en Poniente, con modo individual y multijugador online. La campaña está diseñada para unas 10 horas, con 20 misiones principales y 5 secundarias, nueve casas y 27 personajes individuales.

## Documento principal
- **Diseño maestro:** [Diseño completo del juego de Poniente.pdf](diseno/Dise%C3%B1o%20completo%20del%20juego%20de%20Poniente.pdf). Es la única fuente de diseño. No mantener una copia paralela en Markdown.

## Reglas vigentes
- Poniente de los libros: mapa 2D completo y viaje rápido entre localizaciones.
- Desplazamiento a pie. No hay caballos ni barcos como medios de transporte.
- Los dragones son exclusivos de Targaryen y solo se pueden montar dentro de la zona actual. No permiten viajar entre regiones.
- Máximo global de 20 Targaryen conectados y 3 jinetes simultáneos.
- Vestimenta fija y canónica por personaje: no hay selector ni intercambio de trajes.
- Blasones y símbolos heráldicos conforme al canon.
- Campaña individual y salas multijugador; el servidor valida los límites, la presencia y el estado compartido.
- Guardado local y sincronización remota del autoguardado cuando el servidor está disponible.

## Desarrollo y pruebas
Requiere Node 22.12 o superior.

```bash
npm ci
npm run prueba:guardado
npm run prueba:mapa
npm run prueba:inventario
npm run prueba:multijugador
npm run build
npm run prueba:rendimiento
npm run prueba:personajes
npm run prueba
npm start
```

El servidor sirve la compilación, expone `/healthz`, crea salas WebSocket y guarda el autoguardado en el directorio indicado por `SAVE_DIR`. En Render se monta en disco persistente bajo `/var/data/saves`.

## Evidencias
- Las capturas de la galería (nueve láminas, una por casa) y del mapa se publican como artefacto de GitHub Actions.
- El informe de auditoría de la rama indica qué pruebas pasaron y qué puntos visuales o de rendimiento siguen pendientes. Una captura no se considera aprobada hasta comprobar que muestra el contenido completo.

## Estructura
- `diseno/`: documento maestro.
- `mapa-2d/`, `src/mapa/`: mapa, nodos y rutas.
- `personajes/`, `src/personajes/`: fichas, rasgos y modelos.
- `dragones/`: dragones y valyrio.
- `casas/`: casas, sedes y diplomacia.
- `misiones/`: campaña y encargos.
- `interfaces/`, `src/cliente/`: interfaz y cliente.
- `servidor/`: salas, WebSocket y guardado remoto.
- `pruebas/`: pruebas y evidencias.
- `ia/`: instrucciones de trabajo.
