# 🐉 Conquista de Poniente

> Cuando juegas al juego de tronos, o ganas o mueres.

Juego 3D para **PC (Windows, macOS y Linux)**, de conquista, dragones y casas nobles.

## ⚔️ Qué es

- Campaña de un jugador y multijugador.
- Poniente explorable, mapa 2D y mundo 3D.
- Casas nobles, personajes, vestimenta y símbolos propios.
- Dragones, conquista por alianzas o combate, NPC, guardias, pueblos y enemigos.
- Ajustes, guardado local y sincronización remota cuando está configurada.

## 🎮 Jugar

- **Web:** https://conquista-de-poniente.onrender.com/
- **Windows:** doble clic en `Jugar.cmd`. El lanzador inicia el servidor local (API, guardados y WebSocket) y Vite.
- **macOS/Linux:** instala Node.js 20.19 o posterior, ejecuta `npm ci`, inicia el servidor con `npm start` en una terminal y Vite con `npm run dev -- --host 0.0.0.0` en otra. Abre `http://localhost:5173/`.

La guía paso a paso de Windows está en [Jugar en local](Jugar%20en%20local.md).

## 🛠️ Tecnología

Vite · Three.js · Node.js · WebSocket · Render · Supabase

## 🧪 Pruebas

```bash
npm run build
npm run prueba
npm run prueba:fases
npm run prueba:zonas
npm run prueba:mundo
npm run prueba:vuelo
npm run prueba:multijugador
npm run prueba:guardado-remoto
npm run prueba:supabase
```

Las pruebas de navegador pueden requerir Playwright y Chromium. El rendimiento debe medirse en equipos reales; una compilación correcta no demuestra por sí sola una tasa estable de 60 FPS.

## 📚 Documentación y créditos

Consulta `documentacion/` para el alcance, calidad, canon, estado técnico y referencias. Revisa `CREDITOS.md` para atribuciones y licencias de recursos y dependencias.

## 🎨 Renderizado 3D

El proyecto combina geometría procedural, materiales PBR, atmósfera, oleaje, nubes, partículas y efectos de iluminación. La calidad final depende del equipo y de los ajustes activos.
