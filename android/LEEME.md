# Aplicación de Android

No se publica de momento: el móvil tendrá su propia versión del juego. Todo esto queda listo para ella.

El juego entero dentro de un `.apk`: se abre sin internet y a pantalla completa. Lleva la misma compilación que la web. Se construye solo con el SDK de Android (sin Gradle ni bibliotecas).

```
npm ci && npm run build                 # en la carpeta del juego
node android/empaqueta.mjs              # deja el .apk en android/salida (necesita ANDROID_HOME y Java)
node android/empaqueta.mjs --prueba     # la misma, con la puerta de depuración abierta
node android/prueba.mjs                 # las instala en un emulador, sin red, y juega
```

- Android 9 o posterior.
- **Se pone al día sola**, igual que el programa de ordenador (`Actualiza.java`).
- Atrás hace lo mismo que Escape. Dos veces seguidas, sale.
- **La firma es pública.** `clave-publica.keystore` está en el repositorio a propósito, con la contraseña `poniente`, igual que la clave de depuración de Android: sirve para que una versión nueva se instale encima de la anterior sin perder las partidas, no para demostrar quién la hizo. Para subirla a una tienda haría falta una clave propia y secreta.
- En Meta Quest se abre como pantalla plana. Para la realidad virtual hay que usar el navegador de las gafas.
