# Jugar en tu PC o en el móvil

Hay dos caminos. Con la **carpeta del proyecto** juegas en el PC sin depender de ninguna web. Con el botón **Jugar sin conexión** de la versión web lo guardas en el móvil o en el PC y juegas sin internet.

## En el PC, con la carpeta

Todo está en este repositorio: código, texturas, personajes, dragones y sonido. No hay que bajar nada aparte, salvo dos programas gratuitos.

### Una sola vez
1. Instala [Node.js](https://nodejs.org), versión LTS (22 o posterior).
2. Instala [GitHub Desktop](https://desktop.github.com) y clona `MarinaDP2006/ConquistaDePoniente`. También sirve el botón verde **Code → Download ZIP** de GitHub, descomprimido en una carpeta normal.

Mejor fuera de OneDrive, por ejemplo en `C:\ConquistaDePoniente`: OneDrive intenta subir miles de archivos y lo vuelve lento.

### Cada vez que quieras jugar
Doble clic en **`Jugar.cmd`**. La primera vez instala las piezas; después abre el juego en el navegador. Deja abierta la ventana negra mientras juegas y ciérrala al terminar.

Si Windows pregunta por el cortafuegos, puedes cancelar: el juego funciona igual en tu PC.

Si prefieres la terminal: `npm.cmd install` la primera vez y `npm.cmd run dev` para jugar, en http://localhost:5173. En PowerShell escribe `npm.cmd`, no `npm`: así no te lo bloquea.

## En el móvil, o en un PC sin instalar nada
Hace falta abrir una vez la versión web del juego, la de Render. Este botón aparece allí cuando la rama que lo trae esté publicada.

1. Abre la web y toca **Jugar sin conexión** en el menú de inicio.
2. Toca **Guardar el juego** y espera a que termine. Son unos 21 MB; con wifi, mejor.
3. Para tenerlo como aplicación:
   - **Android y PC (Chrome o Edge)**: toca **Instalar**, o búscalo en el menú del navegador.
   - **iPhone y iPad (Safari)**: Compartir → **Añadir a pantalla de inicio**.

Después puedes quitar la conexión y jugar. Cuando vuelvas a abrirlo con internet se actualiza solo.

Si borras los datos del navegador, se borran también el juego guardado y tus partidas. En iPhone, el sistema puede hacerlo por su cuenta si pasas mucho tiempo sin abrirlo.

### Mandos en el móvil
Palanca para moverte, arrastra cualquier hueco libre para mirar, y los botones cambian según vayas a pie, luches o vueles. En Ajustes → Controles están el tamaño, la opacidad y el modo para zurdos.

## Para que vaya fluido
- Usa Chrome o Edge con la aceleración por hardware activada.
- En portátiles con dos gráficas: Windows → Configuración → Pantalla → Gráficos → añade el navegador → **Alto rendimiento**.
- Si aun así va a tirones: Ajustes → Gráficos, y baja la calidad general.

## Actualizar la carpeta
En GitHub Desktop, **Fetch** y después **Pull**. Si lo bajaste en ZIP, descarga otro. Las partidas se guardan en el navegador, no en la carpeta, y no se comparten con la versión web ni entre dispositivos.
