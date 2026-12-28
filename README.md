> ALCANCE VIGENTE: campaña de Poniente, casas y personajes, 20 misiones principales y secundarias, mapa explorable y vuelo de dragón continuo. El alcance vigente prevalece sobre documentos antiguos cuando haya contradicciones.

# Conquista de Poniente

Juego web 3D para PC y móvil, desarrollado con Vite y Three.js.

## Equipo y reparto
- **Directora**: prioridades, decisiones de diseño y aceptación final.
- **Claude**: animaciones, interfaz, HUD, menús y diseño/implementación visual de los controles táctiles. Coordinar cambios de integración antes de editar el núcleo de entrada.
- **Codex**: audio, rendimiento, calidad gráfica adaptativa, pruebas automatizadas en móvil y PC, streaming del mundo/terreno y revisión de integración técnica.
- **Muse**: apoyo de diseño, coherencia narrativa/canon y revisión de contenido, coordinado con la directora.

Trabajar mediante ramas y pull requests. No escribir directamente en `main`, no duplicar módulos ni reemplazar el trabajo de otro agente sin coordinación.

## Ejecutar en local
En Windows, sin terminal: doble clic en `Jugar.cmd`. Para guardarlo en el móvil y jugar sin conexión, y para la guía paso a paso: [Jugar en local](Jugar%20en%20local.md).

Requisitos: Node.js 20.19 o posterior y npm.

```bash
npm ci
npm run dev
```

Vite mostrará la dirección local, normalmente `http://localhost:5173`. Para generar la versión de producción:

```bash
npm run build
npm run preview
```

Las texturas, blasones, fuentes y recursos visuales utilizados por el juego están versionados dentro de `src/cliente/public` y los módulos del proyecto. No hay que descargarlos por separado.

## Pruebas

```bash
npm run prueba
npm run prueba:fases
npm run prueba:zonas
node pruebas/gente.mjs
npm run prueba:mundo
npm run prueba:vuelo
npm run prueba:movil
```

Las pruebas de navegador pueden requerir Playwright y Chromium. El objetivo de rendimiento es 60 FPS, pero debe medirse en equipos reales; una compilación correcta no demuestra por sí sola que se mantengan 60 FPS.

## Recursos y licencias
Consultar `CREDITOS.md` para atribuciones y licencias de texturas, blasones, tipografías y dependencias.
