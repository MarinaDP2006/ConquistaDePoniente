# Pipeline de animaciones con Mixamo

## Objetivo

Evaluar Mixamo como fuente de animaciones humanoides para personajes de Conquista Westerros. Mixamo complementa los modelos originales y no sustituye los personajes, la simulación del mundo ni las animaciones de criaturas.

Referencia: https://www.mixamo.com/

## Qué podemos aprovechar

- Vida cotidiana: idle, mirar, caminar, correr, girar, sentarse y conversar.
- NPCs: comerciar, trabajar, transportar objetos, cocinar, vigilar y reaccionar.
- Guardia: patrullar, cambiar de posición y responder a órdenes.
- Ejércitos: marchar, formar, reagruparse, avanzar, retroceder y rendirse.
- Marineros: caminar por cubierta, trabajar con cuerdas y reaccionar al movimiento del barco.
- Personajes principales: gestos y poses diferenciadas por personalidad.

No usar el mismo clip para todos los personajes. Crear conjuntos y variaciones por rol, casa y contexto.

## Flujo técnico

1. Claude prepara modelos humanoides originales con topología y ropa compatibles con deformación.
2. Seleccionar un lote de prueba representativo.
3. Probar auto-rigging y clips, guardando los archivos de trabajo.
4. Revisar cada clip en Blender: pies, manos, hombros, codos, rodillas, clipping de ropa, orientación y duración.
5. Normalizar nombres, escala, orientación, unidades y esqueleto.
6. Convertir y optimizar recursos para Three.js, preferentemente GLB/glTF cuando se compruebe la conservación de rig y clips.
7. Cargar bajo demanda y descargar al dejar de usarse.
8. Conectar a una máquina de estados con transiciones suaves y control de velocidad.
9. Probar en navegador PC y Meta Quest 3, midiendo memoria, tamaño y FPS.

No incorporar bibliotecas completas de animaciones al bundle inicial.

## Reglas de integración con Three.js

- Usar AnimationMixer/AnimationAction o el adaptador existente.
- Mantener catálogo de clips con identificadores, rol, acción, duración, loop, desplazamiento y rig compatible.
- Separar locomoción in-place de clips con root motion.
- La posición de NPC la decide la simulación local de la campaña; no permitir que el clip desplace al personaje por sí solo.
- Introducir variación controlada de inicio, velocidad y selección de clips.
- Aplicar LOD de animación: completa cerca, reducida a media distancia y suspendida fuera de interés.
- Reutilizar geometrías, materiales, esqueletos y clips cuando sea correcto.
- Respetar controles del jugador: una animación visual nunca debe bloquear movimiento o interacción.

## Dragones, caballos y otros animales

Mixamo está diseñado para personajes humanoides bípedos. No es una solución para dragones, caballos, lobos, aves o barcos.

Los dragones necesitan esqueleto y clips propios: reposo, respiración, caminar, despegue, vuelo, planeo, giro, ascenso, descenso, aterrizaje y reacciones. Claude prepara modelo y presentación; Codex integra rig, locomoción, física, navegación y rendimiento. Los caballos necesitan un ciclo cuadrúpedo propio. Los barcos responden a la navegación y animación de marineros.

## Licencia y publicación web

La FAQ de Adobe indica que Mixamo puede utilizarse en videojuegos para los usos enumerados, pero restringe redistribuir archivos brutos de personajes y animaciones como paquetes o recursos independientes.

Fuentes:
- https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html
- https://helpx.adobe.com/creative-cloud/help/mixamo-rigging-animation.html

Al ser un juego web, los recursos descargados por el navegador pueden ser extraíbles. Antes de publicar contenido Mixamo en el juego web, solicitar confirmación escrita a Adobe sobre ese uso. Hasta obtener aclaración, evaluar Mixamo en prototipo interno y mantener alternativas de animación propia o con licencia compatible.

## Reparto

- **Claude:** modelos humanoides, vestuario, selección visual de clips, naturalidad, rigs propios para dragones y animales.
- **Codex:** importación, conversión, validación, catálogo, mixers/transiciones, carga, optimización, memoria y pruebas.

## Criterios de aceptación

- Los modelos propios mantienen su identidad visual y ropa sin deformaciones graves.
- Los pies no patinan de forma evidente y las transiciones no producen saltos.
- Los NPCs muestran variación de clips y tiempos.
- El movimiento autoritativo pertenece a la simulación individual, no al root motion visual sin control.
- Los clips se cargan bajo demanda y no bloquean la entrada.
- No se degrada el presupuesto de rendimiento de PC ni WebXR.
- Los recursos y sus licencias quedan documentados.
- Los dragones y caballos conservan sus propios sistemas de animación.
