# 🐉 PIPELINE_ANIMACIONES_MIXAMO

> Conquista de Poniente — documentación viva del proyecto.

# Pipeline de animaciones con Mixamo

## Objetivo

Aprovechar Mixamo como fuente de animaciones humanoides para dar más vida a Poniente sin convertir el juego en una colección de movimientos repetidos. Mixamo complementa los modelos y la dirección artística del proyecto; no sustituye los personajes originales, la simulación del mundo ni las animaciones específicas de criaturas.

Referencia: https://www.mixamo.com/

## Qué podemos aprovechar

Mixamo ofrece auto-rigging para personajes humanoides propios y una biblioteca de animaciones capturadas por movimiento. Adobe documenta la carga de modelos FBX, OBJ o ZIP y la aplicación de animaciones al personaje riggeado.

Prioridades para probar con personajes propios:

- Vida cotidiana: idle, mirar alrededor, caminar, correr, girar, detenerse, sentarse, levantarse, esperar y conversar.
- NPC de ciudades: hablar, saludar, señalar, comerciar, trabajar, transportar objetos, barrer, cocinar, vigilar y reaccionar al entorno.
- Guardia y patrullas: estar de guardia, caminar en formación, cambiar de posición, alertar y responder a órdenes.
- Ejércitos: marchar, formar filas, reagruparse, avanzar, retroceder, celebrar y rendirse. Las acciones de combate se integrarán como animaciones de juego no gráficas y sincronizadas con el estado simulado.
- Marineros: caminar por cubierta, trabajar con cuerdas, mirar el horizonte, subir o bajar por escaleras y reaccionar al movimiento del barco.
- Personajes principales: gestos, conversaciones, emociones legibles, poses y movimientos diferenciados por personalidad.

No usar automáticamente el mismo clip para todos los personajes. Crear conjuntos y variaciones por rol, edad aparente del personaje, vestuario, región y contexto, siempre que el rig lo permita.

## Flujo técnico propuesto

1. Claude prepara modelos humanoides originales, con topología, proporciones y ropa compatibles con deformación esquelética.
2. Se selecciona un pequeño lote representativo: un guardia, un aldeano, un noble y un marinero.
3. Se suben copias de esos modelos a Mixamo para auto-rigging y pruebas de animación. Se guardan localmente los FBX riggeados y los clips descargados.
4. Se comprueba cada clip en Blender: pies, manos, hombros, codos, rodillas, penetración de ropa, armas/props, orientación y duración.
5. Se normalizan nombres, escala, orientación, unidades, frecuencia de muestreo y esqueleto.
6. Se convierten y optimizan los recursos para el runtime Three.js del juego, preferentemente GLB/glTF cuando las pruebas confirmen que conservan correctamente esqueleto, skinning y clips.
7. Se cargan bajo demanda, se reutilizan rigs compatibles y se descargan clips/recursos cuando dejan de ser necesarios.
8. Se conectan a una máquina de estados de animación con transiciones suaves, mezcla de locomoción y control de velocidad.
9. Se prueban en navegador, móvil y PC, con medición de memoria, tamaño descargado y FPS.

No incorporar bibliotecas completas de animaciones al bundle inicial. Cargar por grupos de actividad y zona.

## Reglas de integración con Three.js

- Usar el sistema de animación de Three.js (AnimationMixer/AnimationAction) o el adaptador ya existente en el proyecto; no introducir un segundo sistema sin necesidad.
- Mantener un catálogo de clips con identificadores estables y metadatos: rol, acción, duración, loop, desplazamiento, rig compatible y coste aproximado.
- Separar locomoción in-place de clips con root motion. La posición autoritativa del NPC la decide la simulación del servidor; no permitir que el clip desplace al personaje por su cuenta y desincronice el mundo.
- Para movimiento en red, sincronizar estado, posición, orientación y momento/semilla de la acción; cada cliente reproduce la animación visual equivalente. No transmitir cada hueso en cada frame.
- Evitar que varios NPC cercanos reproduzcan todos el mismo clip y fase. Introducir variación controlada de inicio, velocidad y selección de clips.
- Aplicar LOD de animación: animación completa cerca, actualización reducida a media distancia y poses simplificadas o animación suspendida fuera de interés.
- Reutilizar geometrías, materiales, esqueletos y clips cuando sea correcto; usar pooling y límites por zona.
- En móvil, reducir frecuencia de actualización, número de esqueletos activos y calidad de sombras según presupuesto adaptativo.
- Respetar los controles del jugador: una animación visual nunca debe bloquear movimiento, interacción o vuelo.

## Dragones, caballos y otros animales

Mixamo está diseñado para personajes humanoides bípedos. No es el rig ni la solución de animación para dragones, caballos, lobos, aves o barcos.

Los dragones necesitan esqueleto y clips propios: reposo, respiración, caminar, despegue, vuelo, planeo, giro, ascenso, descenso, aterrizaje y reacciones. Claude prepara el modelo y la presentación; Codex integra el rig, locomoción, física, navegación, sincronización y rendimiento. Los movimientos autónomos se deciden en la simulación del mundo, no dentro del clip.

## Licencia y publicación web: comprobación obligatoria

La FAQ de Adobe indica que Mixamo puede utilizarse en videojuegos y que sus personajes y animaciones se ofrecen sin royalties para los usos enumerados. También restringe la redistribución de archivos de personajes o animaciones en bruto como paquetes o recursos independientes.

Fuentes oficiales:
- https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html
- https://helpx.adobe.com/creative-cloud/help/mixamo-rigging-animation.html

Hay una precaución específica para Conquista de Poniente: al ser un juego web, los recursos que el navegador necesita descargar pueden ser inspeccionables o extraíbles por el usuario. La FAQ no resuelve de forma explícita todos los detalles de esa distribución técnica. Antes de publicar contenido Mixamo en el juego web, solicitar confirmación escrita a Adobe sobre el uso de animaciones integradas en una aplicación web jugable. No vender ni ofrecer los FBX/GLB/clips como descargas, paquetes o recursos independientes. No asumir que ocultar o empaquetar un archivo elimina la cuestión de licencia.

Hasta obtener esa aclaración, Mixamo se puede evaluar en un prototipo interno y el pipeline debe permitir sustituir cualquier clip por animaciones propias o con licencia compatible. Registrar fuente, fecha, nombre del clip y condiciones aplicables a cada recurso.

## Reparto de trabajo

### Claude
- Modelos humanoides originales, vestuario y accesorios preparados para deformación.
- Selección visual de clips y pruebas de naturalidad.
- Revisión de poses, expresividad, siluetas y diferencias entre casas/regiones.
- Animaciones y rigs propios para dragones y otros animales, que Mixamo no cubre.
- Integración visual en escenas sin duplicar la lógica de simulación.

### Codex
- Pipeline de importación, conversión, validación y catálogo de clips.
- AnimationMixer/estados/transiciones y control de carga.
- Sincronización de animaciones de NPC en multijugador mediante estados autoritativos.
- Optimización de esqueletos, LOD, memoria, descargas y FPS en móvil/PC.
- Pruebas automáticas de carga, reproducción, transiciones, errores de recursos y sincronización.
- Comprobación técnica de licencia y registro de recursos; no publicar contenido web de Mixamo sin aclaración suficiente.

## Criterios de aceptación

- Los modelos propios mantienen su identidad visual y ropa sin deformaciones graves.
- Los pies no patinan de forma evidente y las transiciones no producen saltos.
- NPC de una misma zona muestran variaciones de clips y tiempos.
- El movimiento autoritativo sigue procediendo de la simulación y no de root motion visual no sincronizado.
- Los jugadores ven estados de animación coherentes en multijugador.
- Los clips se cargan bajo demanda y no bloquean la entrada al juego.
- No se degrada el presupuesto de rendimiento establecido para PC y móvil.
- Los recursos y sus licencias quedan documentados.
- Los dragones conservan un sistema de animación propio y no dependen de Mixamo.
