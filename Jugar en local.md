# Jugar en tu PC

Todo está en este repositorio: código, texturas, personajes, dragones y sonido. No hay que bajar nada aparte, salvo dos programas gratuitos.

## Una sola vez
1. Instala [Node.js](https://nodejs.org), versión LTS (22 o posterior).
2. Instala [GitHub Desktop](https://desktop.github.com) y clona `MarinaDP2006/ConquistaDePoniente`. También sirve el botón verde **Code → Download ZIP** de GitHub, descomprimido en una carpeta normal.

Mejor fuera de OneDrive, por ejemplo en `C:\ConquistaDePoniente`: OneDrive intenta subir miles de archivos y lo vuelve lento.

## Cada vez que quieras jugar
Doble clic en **`Jugar.cmd`**. La primera vez instala las piezas; después abre el juego en el navegador. Deja abierta la ventana negra mientras juegas y ciérrala al terminar.

Si Windows pregunta por el cortafuegos, puedes cancelar: el juego funciona igual en tu PC.

Si prefieres la terminal: `npm.cmd install` la primera vez y `npm.cmd run dev` para jugar, en http://localhost:5173. En PowerShell escribe `npm.cmd`, no `npm`: así no te lo bloquea.

## Para que vaya fluido
- Usa Chrome o Edge con la aceleración por hardware activada.
- En portátiles con dos gráficas: Windows → Configuración → Pantalla → Gráficos → añade el navegador → **Alto rendimiento**.
- Si aun así va a tirones: Ajustes → Gráficos, y baja la calidad general.

## Actualizar
En GitHub Desktop, **Fetch** y después **Pull**. Si lo bajaste en ZIP, descarga otro. Las partidas se guardan en el navegador, no en la carpeta, y no se comparten con la versión web.
