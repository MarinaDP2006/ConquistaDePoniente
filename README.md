# 🐉 Conquista Westerros

> Nueve casas. Una tierra en disputa. Un destino por decidir.

Juego de estrategia narrativa y aventura 3D para **PC (Windows, macOS y Linux)**, con una versión WebXR independiente para Meta Quest 3.

## Inicio

El menú principal contiene exactamente cinco opciones: **Jugar**, **Cargar Partida**, **Ajustes**, **Créditos** y **Salir**. La selección de casa y personaje aparece al pulsar Jugar.

La música elegida para la portada es **The Crown Realm, tema 2**. Para activarla, añade el archivo autorizado `the-crown-realm-track-2.mp3` a `src/cliente/public/music/`. El archivo no está incluido todavía en el repositorio.

## El mundo

- Campaña exclusivamente individual, con guardado local y sincronización personal opcional.
- Nueve casas nobles, personajes, vestimenta, fortalezas, pueblos y territorios explorables.
- Los dragones pertenecen únicamente a los Targaryen.
- Las demás casas se desplazan por tierra o mar: monturas en rutas terrestres y barcos en las zonas navegables.
- Los ejércitos de las sedes se representan con cien soldados NPC; las embarcaciones llevan una tripulación de diez soldados.
- Combate, misiones, alianzas, asedios, vida cotidiana, fauna y mundo 3D.

## Jugar

- **PC:** https://conquista-de-poniente.onrender.com/
- **Meta Quest 3 (navegador):** https://conquistaponiente.onrender.com/
- **Windows:** doble clic en `Jugar.cmd`. El lanzador inicia el servidor local de guardado y Vite.
- **macOS/Linux:** instala Node.js 20.19 o posterior, ejecuta `npm ci`, inicia el servidor con `HOST=127.0.0.1 npm start` en una terminal y Vite con `npm run dev -- --host 127.0.0.1` en otra. Abre `http://127.0.0.1:5173/`.

La guía paso a paso de Windows está en [Jugar en local](Jugar%20en%20local.md).

## Tecnología

Vite · Three.js · Node.js · Render · Supabase · WebXR (sitio estático independiente para Quest 3)

## Pruebas

```bash
npm ci
npm run build
npm run prueba
npm run prueba:fases
npm run prueba:zonas
npm run prueba:mundo
npm run prueba:vuelo
npm run prueba:guardado-remoto
npm run prueba:supabase
npm run prueba:individual
npm run prueba:choques
npm run prueba:montura
npm run prueba:gestos
npm run prueba:vr
```

Las pruebas de navegador pueden requerir Playwright y Chromium. El rendimiento debe medirse también en equipos reales; una compilación correcta no demuestra por sí sola una tasa estable de 60 FPS.

## Documentación y créditos

Consulta `documentacion/` para el alcance, calidad, canon, estado técnico y referencias. Revisa `CREDITOS.md` para atribuciones y licencias de recursos y dependencias.

## Renderizado 3D

El proyecto combina geometría procedural, materiales PBR, atmósfera, oleaje, nubes, partículas y efectos de iluminación. La calidad final depende del equipo y de los ajustes activos.
