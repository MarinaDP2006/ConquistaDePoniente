# 🐉 Conquista de Poniente

> Cuando juegas al juego de tronos, o ganas o mueres.

Juego 3D para **PC (Windows, macOS y Linux)**, de conquista, dragones y casas nobles.

## ⚔️ Qué es

- Campaña de un jugador, en tu ordenador y sin internet.
- Poniente explorable, mapa 2D y mundo 3D.
- Casas nobles, personajes, vestimenta y símbolos propios.
- Dragones, conquista por alianzas o combate, NPC, guardias, pueblos y enemigos.
- Ajustes y partidas guardadas en tu ordenador.

## 🎮 Jugar
- [Windows](https://github.com/MarinaDP2006/ConquistaDePoniente/releases/download/instaladores/Conquista-de-Poniente-Windows.exe) · [Mac](https://github.com/MarinaDP2006/ConquistaDePoniente/releases/download/instaladores/Conquista-de-Poniente-Mac.dmg) · [Linux](https://github.com/MarinaDP2006/ConquistaDePoniente/releases/download/instaladores/Conquista-de-Poniente-Linux.AppImage)

Hacerlo tú, con Node 22:

```bash
npm install
npm run escritorio   # lo abre en su ventana
npm run dist         # hace el instalador de tu sistema en escritorio/salida
```

## 🛠️ Tecnología
Electron · electron-builder · Vite · Three.js

## 🧪 Pruebas

```bash
npm run build
npm run prueba
npm run prueba:fases
npm run prueba:zonas
npm run prueba:mundo
npm run prueba:vuelo
npm run prueba:partidas
```

Las pruebas de navegador pueden requerir Playwright y Chromium. El rendimiento debe medirse en equipos reales; una compilación correcta no demuestra por sí sola una tasa estable de 60 FPS.

## 📚 Documentación y créditos

Consulta `documentacion/` para el alcance, calidad, canon, estado técnico y referencias. Revisa `CREDITOS.md` para atribuciones y licencias de recursos y dependencias.

## 🎨 Renderizado 3D

El proyecto combina geometría procedural, materiales PBR, atmósfera, oleaje, nubes, partículas y efectos de iluminación. La calidad final depende del equipo y de los ajustes activos.
