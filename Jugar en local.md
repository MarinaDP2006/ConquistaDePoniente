# Ejecutar Conquista de Poniente en local (Windows)

## Inicio rápido

1. Descarga o clona la rama `main` completa del repositorio. No copies únicamente la carpeta `src`: el lanzador necesita también `package.json`, `package-lock.json` y `servidor/`.
2. Instala Node.js 20.19 o posterior.
3. Haz doble clic en `Jugar.cmd`.
4. La primera vez, el lanzador instala las dependencias con `npm ci`.
5. Se abren dos ventanas:
   - **Poniente - servidor local**: API, guardado local y WebSocket del multijugador.
   - **Poniente - juego local**: Vite, que sirve la versión de desarrollo en el navegador.
6. Abre `http://localhost:5173/` si el navegador no se abre automáticamente.

No cierres las dos ventanas mientras juegas. Para apagar el entorno, cierra ambas ventanas.

## Qué arranca

| Parte | Dirección | Función |
|---|---|---|
| Web de desarrollo | `http://localhost:5173/` | Escenas 3D, interfaz y recursos del juego |
| API local | `http://localhost:5173/api/` | Vite reenvía las peticiones al servidor Node |
| Estado del servidor | `http://localhost:5173/healthz` | Comprueba que el servidor local responde |
| WebSocket | `ws://localhost:5173/ws` | Vite reenvía la conexión al servidor Node local en el puerto 10000 |

El servidor Node escucha internamente en el puerto 10000. No hace falta abrirlo manualmente en el navegador.

## Multijugador en la red local

El multijugador local usa el servidor Node que inicia `Jugar.cmd`, no el servidor de Render. Otro ordenador de la misma red puede abrir la dirección LAN del ordenador anfitrión, por ejemplo `http://192.168.x.x:5173/`, si el firewall permite la conexión.

La versión local sirve para probar el flujo en una red privada. No sustituye al servidor público ni garantiza que las salas locales y públicas compartan estado.

## Guardados

- Las partidas del navegador se guardan en el almacenamiento local de ese navegador.
- El servidor local conserva los guardados de sesión bajo `data/saves/`.
- Esa carpeta está excluida de Git para no subir partidas personales.
- Los guardados locales no se sincronizan automáticamente con Render ni con otros dispositivos.

## Pruebas automáticas de navegador

Las pruebas de fases y zonas usan Chromium mediante Playwright. No forman parte de las dependencias necesarias para jugar, así que se preparan una vez en el equipo:

```powershell
npm install --no-save --package-lock=false playwright@1.66.1
npx playwright install chromium
```

Después puedes ejecutar:

```powershell
npm run prueba:fases
npm run prueba:zonas
```

El flujo de integración continua prepara Playwright y Chromium automáticamente antes de ejecutar estas pruebas.

## Si no arranca

- **Falta Node.js o es antiguo:** instala Node.js 20.19 o posterior y vuelve a ejecutar `Jugar.cmd`.
- **Falla `npm ci`:** comprueba la conexión a internet y que el repositorio incluye `package-lock.json`.
- **El puerto 5173 está ocupado:** cierra la otra instancia de Vite antes de abrir el lanzador.
- **El puerto 10000 está ocupado:** cierra la instancia anterior del servidor local.
- **La web abre pero el multijugador no conecta:** comprueba que la ventana «Poniente - servidor local» sigue abierta y que `/healthz` responde.
- **Pantalla negra o rendimiento bajo:** activa la aceleración gráfica del navegador y prueba el ajuste de calidad automática. El objetivo de 60 FPS debe medirse en el equipo real, no se garantiza por el simple hecho de ejecutar en local.

## Diferencia entre desarrollo local y producción

El lanzador sirve el código de la rama descargada. Si ejecutas `main`, verás los cambios que ya están en `main`, aunque todavía no estén en el servicio de Render.

La web pública se construye con la rama configurada en Render. Para que ambas versiones coincidan, hay que integrar y desplegar los cambios en esa rama después de revisar las PR. No copies archivos sueltos desde una rama a otra.

La ejecución local usa Vite en modo desarrollo. La web pública usa una compilación optimizada de producción. Pueden diferir en caché, carga y rendimiento; para comparar rendimiento de forma justa, genera también una compilación local con `npm run build` y sírvela con el servidor de producción.
