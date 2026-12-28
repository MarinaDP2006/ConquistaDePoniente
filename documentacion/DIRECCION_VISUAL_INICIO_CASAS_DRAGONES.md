# 🐉 DIRECCION_VISUAL_INICIO_CASAS_DRAGONES

> Conquista de Poniente — documentación viva del proyecto.

# Dirección visual y funcional: casas, vestuario, dragones e inicio

Este documento concreta la nueva petición de dirección para **Conquista de Poniente**. Es una guía de implementación y revisión, no una afirmación de que estos cambios visuales ya estén terminados.

## Reparto

| Área | Claude | Codex |
|---|---|---|
| Diseño visual de casas, arquitectura, estandartes y espacios | Responsable de diseño e implementación | Revisión de coherencia técnica, carga y rendimiento |
| Vestuario y apariencia de personajes | Responsable visual: siluetas, materiales, capas, armaduras y detalles | Revisión de compatibilidad, LOD/carga y rendimiento |
| Apariencia y animaciones de Drogon, Syrax y Caraxes | Responsable visual | Integración con vuelo, colisiones, habilidades y rendimiento |
| Pantalla de inicio y dirección artística | Responsable visual y de interfaz | Integración, tiempos de carga, accesibilidad y pruebas |
| Funcionalidad de selección de casa/personaje | Diseña la experiencia de selección | Mantiene datos, estados, validaciones y persistencia |
| Pruebas visuales y funcionales | Corrige defectos de interfaz y arte | Prepara pruebas, capturas comparativas y verifica PC/móvil |

Claude debe implementar la capa visual en su rama. Codex no debe rehacer el HUD ni los controles que pertenecen a Claude; sí debe integrar los componentes con los sistemas del juego, comprobar su funcionamiento y medir su coste.

## 1. Pantalla de inicio: una entrada propia a Poniente

**Objetivo:** que la primera pantalla tenga identidad, personalidad y fuerza visual. No debe parecer una pantalla genérica de fantasía ni reutilizar Rocadragón como escenario principal.

### Concepto: «El mapa despierta»

- La pantalla abre con una vista panorámica cinematográfica de Poniente, no con un castillo Targaryen ni una fortaleza concreta.
- La cámara recorre lentamente un mapa tridimensional físico del continente: costas, montañas, bosques, caminos y regiones reconocibles. El relieve debe tener profundidad y escala, no parecer una imagen plana.
- Pequeños detalles ambientales dan vida al mundo: nubes que proyectan sombras, bruma en los valles, luces lejanas en asentamientos, aves a distancia y movimiento sutil del agua.
- Al seleccionar una región, la cámara se acerca a ella y revela su identidad arquitectónica y ambiental. La transición conduce a la selección de casa/personaje.
- El título **CONQUISTA DE PONIENTE** debe tener una composición tipográfica original, legible y sobria, integrada con el paisaje.
- Acciones claras: **Nueva partida**, **Continuar** cuando exista una partida válida, **Multijugador**, **Ajustes** y **Créditos**. No mostrar botones que no funcionen.
- El inicio debe cargar rápido, permitir omitir la secuencia y respetar movimiento reducido y ajustes gráficos.
- El diseño debe funcionar tanto en pantalla panorámica de PC como en móvil vertical y horizontal.

### Paleta y lenguaje visual

No usar el rojo como color dominante ni convertir el inicio en una presentación Targaryen. Evitar también el negro-rojo como combinación por defecto.

Usar una paleta equilibrada inspirada en los paisajes de Poniente: piedra clara, azul grisáceo, verde profundo, tonos de tierra, marfil y detalles de bronce envejecido. El color de cada casa aparece cuando se selecciona esa casa, no invade toda la pantalla inicial.

## 2. Casas: identidad reconocible y espacios funcionales

Cada casa debe distinguirse mediante arquitectura, materiales, clima, iluminación, heráldica y distribución del espacio, no solo cambiando el color de una bandera.

- Respetar los símbolos, colores y rasgos heráldicos establecidos en el canon.
- Diferenciar fortalezas, patios, salones, murallas, puertas, estancias y paisajes según la región y la casa.
- Incorporar elementos funcionales: accesos, puntos de interacción, NPC pertinentes, guardias, zonas de conversación y rutas legibles.
- La selección de casa debe explicar de forma breve su identidad y mostrar el lugar correspondiente sin bloquear la entrada al juego.
- No inventar ubicaciones canónicas ni presentar una localización original como si existiera en los libros o la serie.
- Evitar que todas las casas compartan el mismo castillo con estandartes intercambiados.

## 3. Vestuario y personajes

Mejorar el vestuario canónico y la lectura visual de cada personaje:

- Diferenciar prendas por región, posición social, función y contexto.
- Capas, túnicas, jubones, vestidos, armaduras, cinturones, botas y accesorios deben tener materiales y caída coherentes.
- Evitar ropa genérica repetida, superficies plásticas, telas rígidas o accesorios flotantes.
- Mantener siluetas y detalles identificativos de los personajes; no añadir diseños que contradigan el canon.
- Mostrar el personaje de cuerpo entero en la selección y durante las interacciones relevantes.
- Mantener coherencia entre el modelo, su ficha, su casa y el vestuario que aparece en el mundo.

## 4. Dragones

Los tres dragones acordados son **Drogon, Syrax y Caraxes**. Deben ser visualmente distintos y reconocibles, no variantes de un mismo modelo.

- Respetar sus rasgos establecidos en la serie/libros y la etapa temporal que utiliza el juego.
- Diferenciar silueta, proporciones, cuello, cabeza, alas, cola, coloración y animación.
- Mejorar las transiciones entre reposo, caminar, despegar, vuelo, giro, aterrizaje y uso de habilidades.
- Las alas deben tener articulación y movimiento creíbles; evitar deslizamiento, vibración o deformaciones.
- El dragón debe integrarse con el terreno, iluminación, sombras, colisiones y cámara.
- No permitir montura ni habilidades incompatibles con las reglas de juego acordadas.
- La identidad de cada dragón debe mantenerse a distancia y en móvil, con modelos/efectos escalables para rendimiento.

## 5. Funcionalidad y criterios de aceptación

| Elemento | Debe funcionar así |
|---|---|
| Inicio | Todos los botones responden; continuar solo aparece si hay partida recuperable |
| Cámara inicial | Movimiento suave, omisible y adaptable a PC/móvil |
| Selección de región/casa | Seleccionar cambia escena, datos y presentación correctamente |
| Casas | Accesos, NPC e interacciones conectados al sistema real del juego |
| Vestuario | El modelo y su ficha muestran el mismo personaje, casa y atuendo |
| Dragones | Selección, montura permitida, vuelo, aterrizaje y habilidades se prueban en navegador |
| Ajustes | Calidad, volumen, idioma y movimiento reducido se respetan desde el inicio |
| Responsive | Menús y selección utilizables en móvil vertical/horizontal y PC |
| Rendimiento | Medir tiempos de carga, memoria y FPS; no declarar 60 FPS sin datos de dispositivos reales |

## 6. Entrega solicitada a Claude

- Implementar la dirección visual en su rama, sin tocar el trabajo de Codex en backend, vuelo, streaming o rendimiento.
- Adjuntar capturas de la pantalla inicial, selección de casas, vestuario y los tres dragones.
- Probar los botones y flujos de inicio, selección y entrada al mundo.
- Indicar archivos modificados, pruebas ejecutadas y limitaciones conocidas.
- Coordinar con Codex cualquier API o evento compartido antes de modificarlo.

## 7. Entrega solicitada a Codex

- Integrar la experiencia visual con los estados reales de partida, selección, guardado, idioma y multijugador.
- Comprobar que la secuencia inicial no bloquea la carga ni degrada el rendimiento.
- Probar navegación y controles en PC y móvil.
- Verificar vuelo, colisiones, cámara y habilidades de los dragones en navegador.
- Medir y publicar resultados reproducibles, sin afirmar que el objetivo de 60 FPS está alcanzado hasta medirlo.
- Mantener el servicio único europeo de Render y no crear despliegues regionales adicionales.

**Aprobación e integración:** trabajar en ramas y Pull Requests. No fusionar a `main` ni realizar cambios destructivos en Render sin autorización expresa de la directora.
