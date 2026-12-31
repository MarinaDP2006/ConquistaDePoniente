# Programa para Windows y Mac

El juego en su propia ventana, sin navegador, sin Node y sin internet. Lleva dentro la misma compilación que la web.

```
npm ci && npm run build      # en la carpeta del juego
cd escritorio
npm ci
npm run empaqueta            # deja la carpeta en escritorio/salida
npm run instalador           # y con ella, el .exe o el .dmg que se instala
npm run prueba               # la abre sin red y juega (necesita playwright)
```

GitHub los hace, los instala y los prueba con cada cambio que llega a `main`, y los deja en la publicación `instaladores` junto con el de Android. El menú del juego enlaza esos archivos; mientras no existan, no los ofrece.

- **Se pone al día solo.** Al abrirse, si hay internet, mira la lista de archivos del sitio, baja los que han cambiado, comprueba su huella y estrena la versión nueva la próxima vez que se abre (`actualiza.cjs`). Si la nueva no llega al menú, vuelve la anterior.
- F11 o Alt+Intro: pantalla completa o ventana.
- Las partidas se guardan en `%APPDATA%\Conquista de Poniente` (Windows) o `~/Library/Application Support/Conquista de Poniente` (Mac). Ni actualizar ni desinstalar las toca.
- No está firmado por un autor reconocido: Windows y Mac avisan la primera vez. Quitar ese aviso exige pagar un certificado a cada uno.
- Para las gafas hay que usar el navegador: este programa es solo para pantalla.
