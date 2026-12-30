# Programa para Windows

El juego en su propia ventana, sin navegador, sin Node y sin internet. Lleva dentro la misma compilación que la web.

```
npm ci && npm run build      # en la carpeta del juego
cd escritorio
npm ci
npm run empaqueta            # deja la carpeta en escritorio/salida
npm run prueba               # la abre sin red y juega (necesita playwright)
```

GitHub lo hace solo con cada cambio que llega a `main` y deja `Conquista-de-Poniente-Windows.zip` en la publicación `programa-windows`. El menú del juego enlaza ese archivo; mientras no exista, no ofrece el programa.

- F11 o Alt+Intro: pantalla completa o ventana.
- Las partidas se guardan en `%APPDATA%\Conquista de Poniente`. Cambiar la carpeta del programa por una más nueva no las toca.
- No está firmado: Windows avisa la primera vez de que no conoce al autor.
- Para las gafas hay que usar el navegador: este programa es solo para pantalla.
