# Entrega de la instrucción de noche: un jugador completo

Rama `nueva-br/peaceful-meitner-6oxk0x`. No toca `main`. Sigue `Alcance vigente.md`; el multijugador y Render son de Codex y no están aquí.

## Cómo probarlo
```
npm install
npm run dev            # abre http://localhost:5173
npm run build
npm run prueba         # reglas de la campaña y recorrido por la interfaz
npm run prueba:fases   # juega misiones enteras en 3D (unos 12 min; admite filtro: -- "Tully")
npm run prueba:zonas   # anda por los 31 lugares
```
Las pruebas de navegador necesitan Playwright con Chromium.

| Tecla | Hace |
|---|---|
| Clic / mantener clic | Golpe / golpe fuerte |
| Clic derecho, X | Bloquear, esquivar |
| E | Hablar, recoger, montar y desmontar |
| G | Dar órdenes a tus soldados |
| Q (la rueda cambia de dragón) | Órdenes en valyrio, con la traducción debajo |
| M, J, B, Escape | Mapa, diario, consejo de la casa, pausa |

Todas se cambian en Ajustes.

## Qué hay
- **20 misiones principales** con los títulos de `misiones/misiones-20-5.md`. La tercera es la región de tu propia casa; las otras ocho llegan en el orden que elijas en el mapa.
- **5 secundarias por casa** (45 en total) y tareas libres.
- **Conquista de tres maneras**: trato (favor y mesa de negociación), miedo (ultimátum) o asalto. Tras el asalto puedes perdonar o arrasar. Cada tierra ganada se gobierna, da rentas y puede rebelarse. Tres finales, con epílogo.
- **Combate** a espada con soldados aliados, jefes, escoltas, sigilo, asedios y defensa. Quien no lucha en los libros (Olenna, Doran, Robin y otros) va con escolta y no recibe golpes.
- **Dragón montable** solo para jinetes Targaryen y solo dentro de la zona: el borde lo devuelve. Escupe fuego y las balistas le responden.
- **Sin caballos ni barcos.** Entre lugares, viaje rápido por el mapa.
- **5 lugares nuevos**: Desembarco del Rey, la Fortaleza Roja, Pozo Dragón, Los Gemelos y Fuerte Terror. Son 31.
- **Consejo de la casa**: mejoras, estado del reino y talentos.
- **Estilo comparado con las dos webs de referencia**: al llegar se anuncia el lugar, al empezar se ven los mandos y el HUD marca la distancia al objetivo.
- Guardado automático y manual con toda la campaña. Las partidas de la versión anterior se cargan.

## Archivos
- Reglas y textos: `src/cliente/nucleo/campana.js`, `src/cliente/datos/misiones.js`, `src/cliente/datos/rivales.js`
- Juego en 3D: `src/cliente/escenas/encargo.js`, `src/cliente/escenas/campo.js`, `src/mundo/combate.js`, `src/mundo/rejilla.js`, `src/dragones/companero.js`, `src/mundo/lugares.js`
- Pantallas: `src/cliente/pantallas/` (tratado, consejo, epílogo, diario, HUD), `src/mapa/mapa.js`
- Pruebas: `pruebas/campana.mjs`, `humo.mjs`, `fases.mjs`, `zonas.mjs`, `capturas.mjs`

## Qué falta o conviene saber
- **Las 10 horas son una estimación de diseño**, no una medida: 8,4 h de principales y 1,5 h de secundarias, sumando los minutos previstos de cada misión. Nadie la ha jugado entera a mano.
- **La dificultad solo la ha probado un jugador automático.** Hace falta que alguien la juegue.
- **Los FPS no se han medido en una tarjeta gráfica real**; las pruebas usan dibujo por software.
- La economía es generosa: en la simulación casi nunca falta de nada.
- El PR 2 de Codex toca algunos de los mismos archivos (`campo.js`, `humo.mjs`, `mapa.js`, `guardado.js`, `fichas.js`, blasones). Al unir los dos habrá conflictos; en los blasones deben quedar los del canon.
