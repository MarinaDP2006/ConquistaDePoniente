# 🐉 REPARTO_DE_TRABAJO

> Conquista de Poniente — documentación viva del proyecto.

# Reparto de trabajo: Claude y Codex

Documento de coordinación del proyecto **Conquista de Poniente**. Este reparto evita duplicar tareas, reduce conflictos al integrar cambios y deja claro quién mantiene cada parte.

**Regla principal:** trabajar en ramas separadas y coordinar las interfaces entre módulos. Ningún cambio se considera integrado en producción hasta que pase las pruebas correspondientes. No fusionar Pull Requests en `main` sin aprobación expresa de la directora.

## Responsabilidades

| Área | Claude | Codex | Propiedad / coordinación |
|---|---|---|---|
| Interfaz visual, HUD y menús | Diseña e implementa | Revisa impacto técnico y rendimiento | Claude |
| Identidad visual por casa, estilos, paneles y presentación | Diseña e implementa | Comprueba consistencia y coste de renderizado | Claude |
| Controles táctiles y adaptación de la interfaz a móvil | Implementa controles, HUD táctil y disposición responsive | Define y mantiene contratos técnicos de entrada; prueba compatibilidad | Claude en UI; Codex en contrato e integración |
| Controles de PC (teclado y ratón) | Integra su representación en la interfaz | Mantiene la lógica de entrada y comprueba funcionamiento | Coordinación |
| Animaciones de interfaz y presentación | Implementa | Mide su impacto en FPS y propone optimizaciones | Claude |
| Modelos, materiales, escenarios y recursos visuales | Crea y mejora activos visuales | Revisa carga, memoria, geometría y coste en GPU | Claude en arte; Codex en rendimiento |
| Rendimiento y objetivo de 60 FPS | Evita efectos visuales innecesariamente costosos | Perfila, optimiza y mide en móvil y PC | Codex |
| Calidad gráfica automática | Expone los ajustes en la interfaz | Implementa niveles y adaptación según dispositivo/rendimiento | Codex en lógica; Claude en presentación |
| Mundo continuo, streaming de terreno y vegetación | Aporta escenarios y recursos visuales coordinados | Mantiene streaming, carga/descarga de zonas y estabilidad del mundo | Codex en sistema; Claude en activos |
| Mapa global de Poniente y vuelo libre | Integra su presentación cuando sea necesario | Mantiene coordenadas, navegación, vuelo global, terreno y pruebas de recorrido | Codex |
| Dragones: aspecto y animación | Mejora apariencia, modelos y animaciones | Mantiene integración con vuelo, movimiento, colisiones y rendimiento | Repartido: Claude visual; Codex técnico |
| NPC y diálogos | Colabora en presentación y experiencia de interacción | Mantiene estabilidad técnica, eventos, integración y pruebas de errores | Codex en robustez; Claude en UI |
| Audio y sonido | Coordina su reproducción con menús y estados visuales | Integra audio, mezcla, eventos, rendimiento y pruebas | Codex |
| Multijugador en cliente | Presenta lobby, estados y HUD online | Mantiene conexión, sincronización, reconexión, salas e integración cliente-servidor | Claude en interfaz; Codex en red |
| Servidor europeo único | No crea servicios regionales ni servidores paralelos | Mantiene el backend multijugador europeo integrado en el servicio único de Render | Codex |
| Guardado remoto y persistencia | Presenta estados de guardado y errores | Implementa API, almacenamiento, validación y pruebas de persistencia | Codex |
| Pruebas automáticas, integración y E2E | Corrige los problemas visuales o de interacción detectados | Diseña y ejecuta pruebas técnicas, de rendimiento, móvil/PC y multijugador | Codex; Claude corrige UI |
| Revisión de canon, narrativa y diseño | Consulta y aplica decisiones aprobadas | Respeta los contratos y datos aprobados | Muse apoya la revisión; directora decide |

## Arquitectura acordada

- Un único juego: **Conquista de Poniente**.
- Un único servicio de Render para el juego, alojado en Frankfurt y en el plan Free mientras siga siendo viable.
- El mismo servicio sirve la aplicación web y el backend multijugador. No crear un segundo servidor regional ni un proyecto separado para el multijugador.
- El menú ofrece dos modalidades: **Un jugador** y **Multijugador**.
- El multijugador utiliza el servidor europeo único. Las salas son instancias lógicas dentro de ese servidor, no servicios de Render independientes.
- La experiencia localizada para Europa debe ofrecer español o inglés según el país detectado, con posibilidad de cambiar el idioma manualmente y conservar la preferencia. La detección automática no debe impedir el cambio manual.
- La interfaz debe funcionar en ordenador y móvil. La adaptación visual y los controles táctiles corresponden a Claude; las pruebas técnicas y de rendimiento corresponden a Codex.

## Límites para evitar conflictos

1. Claude no debe sustituir por su cuenta el núcleo de entrada, el sistema de vuelo, el streaming del mundo ni la infraestructura de red mantenida por Codex.
2. Codex no debe rehacer el HUD, los menús, los estilos por casa ni los controles táctiles que mantiene Claude.
3. Antes de cambiar una API compartida, ambos deben acordar el contrato, los nombres de eventos, los datos y la compatibilidad.
4. No mantener dos joysticks, dos sistemas de entrada ni dos implementaciones de la misma función.
5. Cada agente trabaja en su rama y comunica archivos modificados, contratos, pruebas y limitaciones antes de integrar.
6. Si un cambio exige editar archivos propiedad del otro, coordinarlo primero y evitar commits simultáneos sobre los mismos archivos.
7. No afirmar que una función está terminada por compilar: distinguir entre compilación, pruebas automatizadas, prueba en navegador y validación real en móvil/PC.
8. No desplegar servicios adicionales ni cambiar de plan de Render sin autorización de la directora.
9. No fusionar a `main` sin aprobación expresa de la directora.

## Estado y validación

| Elemento | Responsable principal | Estado que debe comunicarse |
|---|---|---|
| Servicio único de Render en Frankfurt | Codex | Confirmar despliegue, rutas web y WebSocket; no basta con que Render muestre `Live` |
| Modalidad individual | Claude (experiencia) + Codex (integración/pruebas) | Comprobar inicio, recorrido y diálogos en navegador |
| Lobby y salas multijugador | Codex (backend) + Claude (interfaz) | Probar con dos clientes reales y verificar entrada, salida y sincronización |
| Vuelo global y mundo explorable | Codex | Probar recorridos largos en navegador, sin confundir pruebas unitarias con exploración completa |
| Adaptación móvil/PC y 60 FPS | Claude (controles/UI) + Codex (medición/optimización) | Informar dispositivo, navegador, resolución, duración y FPS medidos; no prometer 60 FPS sin medición |
| Calidad automática | Codex | Verificar cambios de nivel y estabilidad durante la partida |
| Guardado remoto | Codex | Confirmar persistencia después de reiniciar el servicio; el almacenamiento efímero no cuenta como guardado duradero |
| Audio | Codex | Verificar carga, reproducción, volumen, silencio y cambios de zona |
| Localización europea | Claude (textos/UI) + Codex (detección y persistencia técnica) | Probar español e inglés, fallback y cambio manual |

**Estado de referencia:** este documento define el reparto y la arquitectura acordada; no certifica por sí mismo que las funciones de la tabla estén terminadas o probadas. Los resultados deben actualizarse con evidencias en las Pull Requests y en la documentación de estado del repositorio.
