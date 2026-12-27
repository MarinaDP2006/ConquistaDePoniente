# Instrucción 3 para Codex
## Auditoría, corrección, pruebas, guardado, rendimiento y Render

**Punto de partida:** Pull Request #1 de Claude, «Instrucción 2: base web jugable con Vite y Three.js».
**Rama de trabajo de Codex:** `codex/instruccion-3-auditoria`.
**No trabajar en `main`. No usar Antigravity. No fusionar ni desplegar producción sin aprobación de la directora.**

---

## 1. Objetivo

Revisar la entrega real de Claude, no limitarse a aceptar su resumen. Contrastar la aplicación con la interfaz aprobada por Muse y con las reglas vigentes del proyecto. Corregir defectos reproducibles, asegurar el guardado local, probar la compilación y el recorrido principal, medir el rendimiento web y dejar Render preparado y verificado hasta donde permitan los permisos disponibles.

La prioridad es conservar la identidad de **Conquista de Poniente**. No convertirlo en una demo genérica ni simplificar las pantallas aprobadas.

## 2. Lecturas obligatorias

Leer antes de modificar:

- `README.md`
- `Orden de construcción.md`
- `Mesa de trabajo.md`
- `Entrega Instrucción 1 Muse.md`
- `interfaces/interfaz.md`
- `mapa-2d/mapa-poniente.md`
- `casas/casas.md`
- `dragones/dragones-valyrio.md`
- `misiones/misiones.md`
- `diseno/Diseño completo del juego de Poniente.pdf`
- `Entrega Instrucción 2 Claude.md`
- `CREDITOS.md`
- `pruebas/humo.mjs`

**Documento de diseño maestro:** `diseno/Diseño completo del juego de Poniente.pdf` es la única fuente de verdad. No crear ni mantener duplicados Markdown del diseño. La corrección aprobada por la directora («sin trajes») prevalece sobre cualquier referencia histórica a trajes intercambiables o personalización del vestuario.

## 3. Reglas que no se negocian

1. **Sin trajes intercambiables.** Cada personaje tiene identidad, apariencia y vestimenta canónicas fijas. No añadir selector de atuendos, skins, armaduras alternativas ni personalización de vestuario.
2. **Símbolos de las casas fieles al canon.** Comprobar figura, orientación, colores, proporciones, composición y correspondencia con cada casa. No sustituirlos por iconos genéricos ni inventar variantes. Mantener atribuciones y licencias. Si un recurso no permite el uso previsto, preparar una alternativa vectorial original que conserve el blasón canónico y documentar el cambio.
3. **Mapa basado en la geografía de los libros.** La forma de Poniente, regiones, costas, islas, ríos, caminos, distancias relativas, sedes y posiciones deben respetar `mapa-2d/mapa-poniente.md`. No recolocar lugares para que el mapa quede más simétrico.
4. **Personajes como individuos interactivos.** Cada NPC debe tener identidad propia, presencia visible, diálogo contextual, respuestas y reacciones coherentes. No basta con mostrar una ficha, un nombre o una descripción estática.
5. **Interfaz aprobada por Muse.** Mantener portada, elección de casa/personaje, mapa, HUD, diario, pausa y ajustes funcionales. No eliminar información ni convertir pantallas completas en menús provisionales.
6. Respetar los límites de juego definidos en los documentos. No modificar reglas cerradas ni presentar funciones pendientes como terminadas.
7. El modo privado debe seguir funcionando aunque el servidor online todavía no esté disponible.

## 4. Auditoría de la entrega de Claude

Revisar el PR #1 y todos sus archivos modificados. El PR declara 9 casas, 27 personajes, 31 lugares, 26 zonas 3D, HUD, diario, guardado, ajustes y configuración Render. Esas cifras son afirmaciones que deben verificarse en ejecución.

### 4.1 Interfaz y experiencia

- Abrir cada pantalla y contrastarla con la referencia de Muse.
- Comprobar jerarquía, tipografía de cada casa, fondos, blasones, contraste, estados activos, transiciones y legibilidad.
- Comprobar navegación completa con ratón y teclado.
- Verificar foco visible, orden de tabulación, Escape, etiquetas accesibles y mensajes de error.
- Revisar que los 27 personajes se puedan localizar, seleccionar, escuchar y responder individualmente.
- Verificar que cambiar de casa no deje modelos, diálogos, etiquetas o eventos de la casa anterior.
- Confirmar que no aparece ninguna opción de cambiar trajes.
- Revisar todos los ajustes y comprobar que el valor seleccionado se aplica realmente, no solo cambia el control visual.

### 4.2 Blasones y canon

- Revisar uno por uno los nueve blasones y los símbolos mostrados en mapa, selección, HUD y banderas.
- Comprobar que el mismo blasón no cambie de diseño entre pantallas.
- Revisar `CREDITOS.md`: el PR declara cargas con licencias CC BY-NC-SA 3.0 y CC BY-SA 3.0. No borrar atribuciones ni presentar esos recursos como libres de restricciones.
- Documentar qué recursos se conservan, cuáles necesitan sustitución y por qué.

### 4.3 Mapa

- Contrastar los 31 nodos con las localizaciones descritas en el documento de mapa.
- Verificar especialmente el Norte, el Muro, el Cuello, las Islas del Hierro, el Valle, las Tierras de los Ríos, Occidente, la Corona, el Dominio, las Tierras de la Tormenta y Dorne.
- Revisar costas, islas, ríos, caminos, regiones, sedes y etiquetas.
- Probar filtros, zoom, arrastre, ficha, selección, viaje rápido, lugares cerrados y vuelta a la posición actual.
- **Incidencia a verificar:** en `src/mapa/mapa.js`, la función de ruta conecta origen y destino con una arista directa de coste elevado. Comprobar si Dijkstra termina eligiendo esa línea directa en lugar de seguir los caminos. La ruta debe ser coherente con el medio de transporte y con la red disponible; no dibujar una ruta engañosa atravesando tierra o accidentes geográficos.
- Comprobar que una ubicación no se vuelve visitable por el mero hecho de seleccionarla.
- Comprobar que el color de control territorial cambia solo cuando la lógica del juego lo determina.

### 4.4 Personajes y zonas 3D

- Comprobar que los personajes tienen modelos completos, animación, orientación de mirada y reacciones.
- Comprobar que cada NPC puede iniciar y mantener una conversación y que la interacción se cierra sin bloquear al jugador.
- Verificar las 26 zonas declaradas, sus accesos, puntos de aparición, límites, colisiones y limpieza al abandonarlas.
- La entrega indica que varias zonas secundarias comparten módulos. Comprobar que la reutilización no produce escenarios duplicados de forma evidente ni rompe la identidad del lugar.
- Revisar memoria GPU y objetos Three.js al cambiar repetidamente de escena.

## 5. Guardado y recuperación

El guardado actual es local en el navegador; no llamarlo guardado en la nube ni sincronización online.

- Mantener diez ranuras manuales y una automática.
- Validar versión, casa, personaje, zona, recursos, progreso, posición, fecha y miniatura antes de cargar.
- Una partida corrupta no debe bloquear el menú ni impedir cargar otra ranura.
- Gestionar almacenamiento lleno, bloqueado o no disponible con un mensaje claro.
- Evitar que una miniatura enorme consuma todas las cuotas de almacenamiento.
- Probar guardar, sobrescribir, cargar, borrar, continuar, autoguardar y recargar la pestaña.
- Verificar que se restaura la zona, posición, casa, personaje, recursos, progreso, relaciones y misiones.
- No perder una partida válida si falla el guardado automático.
- Si se cambia el formato, incrementar la versión y documentar migración o rechazo seguro de partidas antiguas.

**Trabajo ya iniciado en esta rama:** `src/cliente/nucleo/guardado.js` incorpora validación de estructura y valores; `pruebas/guardado.mjs` añade pruebas unitarias; `npm run prueba:guardado` las ejecuta. Ejecutarlas en un entorno Node real antes de dar la corrección por verificada.

## 6. Pruebas obligatorias

Usar Node 22.12 o superior, como declara la entrega.

1. `npm ci`
2. `npm run prueba:guardado`
3. `npm run prueba:mapa`
4. `npm run prueba:inventario`
5. `npm run build`
6. `npm run prueba:rendimiento`
7. `npm run prueba:personajes` con Playwright y Chromium instalados; renderiza los 27 rostros en nueve grupos y guarda capturas.
8. `npm run prueba` con Playwright y Chromium instalados; guarda también una captura del mapa.
9. `npm run preview` y recorrido manual sobre la compilación de producción.

En CI, las capturas de `pruebas/capturas-personajes/` y `pruebas/capturas-mapa/` se publican juntas como artefacto para revisión visual.

Si Playwright no está instalado localmente, añadir una versión compatible como dependencia de desarrollo y actualizar `package-lock.json`. Evitar depender de una instalación global no reproducible.

### Casos mínimos

- Inicio, nueva partida, selección de las nueve casas y entrada en una zona.
- Conversaciones con varios NPC y cierre correcto.
- Mapa: 31 lugares, filtros, selección, ruta y viaje rápido permitido/no permitido; comprobar también las etiquetas Foso Cailin y el Cuello.
- Galería individual: comprobar que los 27 rostros se cargan en grupos de casa, sin errores, y revisar las capturas.
- Movimiento, cámara, pausa y ajustes.
- Guardado manual, sobrescritura, autoguardado, recarga y recuperación.
- Datos corruptos y cuota de almacenamiento agotada.
- Dragones: disponibilidad según personaje y órdenes con traducción.
- Cambio repetido entre portada, selección, mapa y zonas, buscando fugas y errores.
- Consola limpia: sin excepciones, recursos 404 ni promesas rechazadas.
- Prueba en un navegador con WebGL y en un contexto sin aceleración gráfica para comprobar el mensaje alternativo.

Registrar número de pruebas, aprobadas, fallidas, entorno, navegador, versión de Node y resultado. No copiar como resultado propio las 32 comprobaciones que Claude declara hasta repetirlas.

## 7. Rendimiento web

Medir sobre la compilación de producción, no solo en modo desarrollo.

- Medir FPS, tiempo de frame, memoria, uso de CPU/GPU, tamaño de `dist`, peso de recursos y tiempo de carga.
- Probar calidad baja, media y alta, y cambios de resolución/escala.
- Comprobar que la calidad automática no oscila continuamente.
- Revisar sombras, postprocesado, vegetación, partículas, texturas y número de llamadas de dibujo.
- Revisar el mapa: su geometría dibujada es extensa y la ruta animada puede provocar repintados completos. Separar, si procede, el fondo estático de las capas dinámicas y cachear la red de rutas por medio de transporte.
- Revisar carga diferida de zonas y recursos que no sean necesarios en portada.
- Liberar geometrías, materiales, texturas, render targets, listeners y temporizadores al salir de una escena.
- No bajar la calidad visual aprobada sin medir y documentar el motivo.
- Registrar resultados reales en `pruebas/RENDIMIENTO.md`; no afirmar 60 FPS sin medirlo en un PC real.

## 8. Render y despliegue

El `render.yaml` actual define un **sitio estático** con `npm ci && npm run build` y publicación de `dist`. Eso puede publicar el cliente web, pero no crea por sí solo un servidor multijugador.

- Verificar que Vite genera rutas y recursos compatibles con el alojamiento estático.
- Revisar rutas relativas, carga de fuentes, modelos, texturas, audio y blasones en la URL publicada.
- Comprobar cabeceras de caché y que los archivos versionados no queden obsoletos.
- Crear/verificar un despliegue de preview de esta rama si Render y los permisos lo permiten.
- No cambiar el servicio de producción ni desplegar desde `main`.
- No anunciar multijugador, guardado remoto o servidor online como funcional hasta que exista backend, persistencia, configuración segura y pruebas de conexión.
- Documentar variables de entorno y secretos sin escribir valores privados en Git.
- Si Render no está conectado o no hay permisos, dejar instrucciones exactas y declarar el despliegue como pendiente, sin inventar una URL.

## 9. Arquitectura online, sin romper el modo privado

Preparar una propuesta técnica separada para el servidor online. No introducir dependencias obligatorias del servidor en el arranque del modo privado.

- Separar estado local, estado de sala y estado autoritativo del servidor.
- Definir qué datos se sincronizan y cuáles pertenecen al cliente.
- Validar entradas y límites del lado servidor.
- Tratar desconexiones, reconexión, cierre de sala y caída del servidor.
- Mantener el modo privado disponible sin conexión.
- No implementar ni activar el multijugador hasta que la directora apruebe arquitectura, proveedor y costes.

## 10. Criterios de aceptación

La tarea se considera terminada cuando:

- La interfaz conserva la referencia aprobada.
- No existe selector ni sistema de trajes intercambiables.
- Los nueve símbolos son consistentes y se ha documentado su fidelidad/licencia.
- El mapa corresponde a Poniente según los libros y sus rutas funcionan correctamente.
- Los personajes se comportan como individuos interactivos.
- Las partidas válidas se guardan y recuperan; las corruptas fallan de forma segura.
- Build y pruebas automáticas pasan en entorno reproducible.
- El rendimiento está medido y documentado.
- Render tiene un preview verificable o queda documentado exactamente qué permiso/conexión falta.
- Los cambios están en una rama propia y en un PR para revisión. No se toca `main`.

## 11. Entrega final de Codex

Al terminar, responder con:

1. Resumen de lo revisado y corregido.
2. Lista de archivos modificados.
3. Pruebas ejecutadas, entorno y resultado exacto.
4. Métricas de rendimiento reales.
5. Estado de guardado local y qué falta para guardado remoto.
6. Estado de Render: preview publicado o motivo concreto por el que no se pudo.
7. Incidencias de canon, licencias o diseño pendientes de decisión.
8. Enlace al PR de la rama de Codex.
9. Lista breve de tareas que siguen pendientes.

No marcar una tarea como completada si solo está documentada, configurada o pendiente de probar.


## 12. Hallazgos confirmados en la auditoría de Codex

- El PDF oficial de diseño está disponible en `diseno/Diseño completo del juego de Poniente.pdf`; no existe copia Markdown.
- `src/mapa/geografia.js` declara 31 nodos; 26 tienen `zona=true`.
- `src/mundo/lugares.js` contiene 26 geometrías de zona, nueve declaradas directamente y 17 mediante el generador `lugar(...)`. Los 26 IDs corresponden a nodos jugables del mapa. Los cinco nodos sin zona son Fuerte Terror, Los Gemelos, Desembarco del Rey, Fortaleza Roja y Pozo Dragón.
- `src/personajes/fichas.js` define 27 fichas y `src/cliente/datos/voces.js` define 27 perfiles de diálogo.
- `herramientas/blasones.mjs` compone los nueve blasones. Se han añadido comprobaciones estructurales de los SVG y de las cargas del generador. La fidelidad visual final aún requiere inspección humana de los nueve escudos renderizados junto a las referencias aprobadas.
- `CREDITOS.md` confirma que varias cargas heráldicas tienen CC BY-NC-SA 3.0. El uso comercial futuro exigiría sustituirlas o conseguir permisos adecuados.
- Se corrigió el algoritmo de rutas para que caballo y barco sigan su red y no añadan una arista directa origen-destino. El vuelo directo queda reservado al dragón.
- Se corrigió la población de NPC en `campo.js`: cada zona carga al jugador y hasta dos personajes de la casa local. Se añadió un caso Playwright para comprobar una conversación con Tyrion al visitar Roca Casterly.
- El motor Three.js tiene calidad adaptable, límite de resolución, sombras y pausa al ocultar la pestaña. La medición automatizada con SwiftShader solo sirve como referencia de CI, nunca como prueba de 60 FPS en un PC real.
- `render.yaml` configura un sitio estático. No configura servidor de partidas, WebSocket ni persistencia remota. El modo privado conserva el guardado local.

### Pruebas automatizadas añadidas
- `npm run prueba:guardado`
- `npm run prueba:mapa`
- `npm run prueba:inventario`
- `npm run build`
- `npm run prueba:rendimiento` (Chromium SwiftShader)
- `npm run prueba` (Playwright, Chromium)

La ejecución real y los resultados de GitHub Actions deben registrarse en `pruebas/AUDITORIA-INSTRUCCION-3.md`. No declarar aceptada una prueba solo porque el script exista.
