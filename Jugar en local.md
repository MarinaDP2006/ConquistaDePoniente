# Ejecutar Conquista Westerros en local (Windows)

## Inicio

1. Clona o descarga el repositorio completo. Para probar los cambios nuevos, usa la rama que contiene la PR correspondiente; para jugar la versión integrada, usa `main`.
2. Instala Node.js 20.19 o posterior.
3. Haz doble clic en `Jugar.cmd`.
4. La primera vez, el lanzador instala las dependencias con `npm ci`.
5. Se abren dos ventanas: el servidor local de partidas y la web de desarrollo Vite.
6. Abre `http://127.0.0.1:5173/` si el navegador no se inicia automáticamente.

No cierres las dos ventanas mientras juegas. Para apagar el entorno, cierra ambas.

## Qué arranca

| Parte | Dirección | Función |
|---|---|---|
| Juego de desarrollo | `http://127.0.0.1:5173/` | Escenas 3D, interfaz y recursos |
| API local | `http://127.0.0.1:5173/api/` | Vite reenvía las peticiones al servidor Node |
| Salud del servidor | `http://127.0.0.1:5173/healthz` | Comprueba que el servicio local responde |
| Guardados | `/api/session` y `/api/save` | Crea una identidad de guardado y lee/escribe partidas |

El servidor Node local escucha en `127.0.0.1:10000`. El lanzador no expone el juego a otros ordenadores de la red.

## Modo de juego

Conquista Westerros es una experiencia individual. No hay lobby, salas, jugadores remotos, sincronización entre clientes ni servidor WebSocket. La partida local es privada para el navegador que la ejecuta.

- Los personajes Targaryen pueden montar dragones.
- Las demás casas usan un caballo en tierra o un barco en las zonas costeras.
- Los barcos llevan diez soldados de cubierta.
- Cada base mantiene su ejército de cien NPCs.
- El juego principal está orientado a PC con teclado y ratón o mando. Meta Quest 3 tiene un sitio WebXR separado.

## Guardados

- Las partidas se guardan primero en el almacenamiento local del navegador.
- El servidor local conserva copias en `data/saves/`.
- La carpeta de datos está excluida de Git.
- Si el servicio de producción tiene Supabase configurado, la web también puede sincronizar las partidas personales mediante `/api/session` y `/api/save`.
- Esta sincronización es individual: no comparte una partida con otros jugadores.

## Pruebas

Las pruebas de navegador pueden requerir Playwright y Chromium:

```powershell
npm install --no-save --package-lock=false playwright@1.66.1
npx playwright install chromium
```

Comprobaciones útiles:

```powershell
npm run build
npm run prueba:individual
npm run prueba:guardado-remoto
npm run prueba:supabase
npm run prueba:zonas
npm run prueba:vuelo
npm run prueba:vr
```

## Si no arranca

- **Falta Node.js o es antiguo:** instala Node.js 20.19 o posterior.
- **Falla `npm ci`:** comprueba la conexión a internet y que el repositorio incluye `package-lock.json`.
- **El puerto 5173 está ocupado:** cierra la instancia anterior de Vite.
- **El puerto 10000 está ocupado:** cierra la instancia anterior del servidor.
- **No carga un guardado:** comprueba que las ventanas del servidor y Vite siguen abiertas y que `/healthz` responde.
- **Pantalla negra o rendimiento bajo:** activa la aceleración gráfica del navegador y prueba el ajuste de calidad automática.

## Producción y WebXR

La web de PC se publica en Render desde `main`. El sitio de Meta Quest 3 es estático e independiente, se abre desde el navegador del visor y reenvía únicamente la API de guardados al servicio principal.

- PC: https://conquista-de-poniente.onrender.com/
- Meta Quest 3: https://conquistaponiente.onrender.com/

Una compilación correcta no demuestra por sí sola el rendimiento real ni sustituye una prueba física del visor.
