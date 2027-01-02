# Programa para Windows, Mac y Linux

El juego en su propia ventana, sin navegador, sin Node y sin internet.

```
npm install          # en la carpeta del juego, la primera vez
npm run escritorio   # lo abre en su ventana, sin empaquetar
npm run dist         # deja el instalador en escritorio/salida
```

Cada sistema hace el suyo: `.exe` en Windows, `.dmg` en Mac y `.AppImage` en Linux. Para probar lo empaquetado: `cd escritorio && npm run prueba` (necesita playwright).

GitHub los hace, los instala y los prueba con cada cambio que llega a `main`, y los deja en la publicación `instaladores`. `prueba-mapa.mjs` comprueba que va todo dentro: cada archivo y cada lugar del mapa, con la red cortada. El menú del juego no los enlaza: se comparten con el enlace de la publicación.

- **Todo es local.** No pregunta nada a internet. Para estrenar una versión nueva se instala encima.
- F11 o Alt+Intro: pantalla completa o ventana.
- Las partidas se guardan en `%APPDATA%\Conquista de Poniente` (Windows), `~/Library/Application Support/Conquista de Poniente` (Mac) o `~/.config/Conquista de Poniente` (Linux). Ni actualizar ni desinstalar las toca.
- No está firmado por un autor reconocido: Windows y Mac avisan la primera vez. Quitar ese aviso exige pagar un certificado a cada uno.
