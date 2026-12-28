# Revisión de dirección artística y canon

Estado: guía de producción para la rama `codex/noche-auditoria-multijugador`. No equivale a una certificación de fidelidad visual completa. Los modelos y escenarios deben pasar revisión en capturas antes de considerarse aprobados.

## Jerarquía de fuentes

1. Texto de las novelas y material publicado por George R. R. Martin para los hechos literarios.
2. Diseño audiovisual de HBO para las versiones de personajes, criaturas, vestuario y localizaciones que aparecen en pantalla.
3. Fuentes de referencia y wikis como índices para localizar pasajes y comparar datos; no sustituyen al texto original ni convierten una interpretación fan en canon.

Referencias de trabajo:
- [A Wiki of Ice and Fire: dragones](https://awoiaf.westeros.org/index.php/Dragon)
- [A Wiki of Ice and Fire: Caraxes](https://awoiaf.westeros.org/index.php/Caraxes)
- [A Wiki of Ice and Fire: Drogon](https://awoiaf.westeros.org/index.php/Drogon)
- [A Wiki of Ice and Fire: Meraxes](https://awoiaf.westeros.org/index.php/Meraxes)
- [A Wiki of Ice and Fire: fuego de dragón](https://awoiaf.westeros.org/index.php/Drakarys)
- [A Wiki of Ice and Fire: heráldica](https://awoiaf.westeros.org/index.php/Sigil)
- [A Wiki of Ice and Fire: grandes casas](https://awoiaf.westeros.org/index.php/House)
- [House of the Dragon Wiki: referencias visuales de producción](https://gameofthrones.fandom.com/wiki/House_of_the_Dragon)

Las imágenes de la serie se usan como referencia visual para reproducir el lenguaje de diseño, no como texturas extraídas ni como sustituto de modelos 3D originales.

## Anatomía común de dragones

- Anatomía de cuatro extremidades: dos alas que también funcionan como miembros delanteros y dos patas traseras. No añadir un segundo par de patas delanteras.
- Cuerpo escamado, mandíbula fuerte, dientes, garras, alas membranosas, cuello y cola largos, cuernos.
- El fuego sale de la garganta y la boca. La potencia del fuego aumenta con la edad y el tamaño; las escamas se endurecen con la edad, pero no hacen al animal invulnerable.
- No asignar poderes elementales, teletransporte, aliento de hielo, fuego de color o inmunidad absoluta sin fuente.

## Perfiles de los tres dragones solicitados

### Drogon

Hechos literarios: escamas negras con vetas escarlata; cuernos, placas dorsales y ojos rojos; fuego negro atravesado de rojo; es el mayor y más salvaje/agresivo de los tres dragones de Daenerys. La serie es la referencia de forma, animación y proporciones audiovisuales.

Traducción al juego: cuerpo más robusto que Caraxes, paleta negra y escarlata, ojos rojos, fuego oscuro con vetas rojas y temperamento difícil de controlar. La habilidad se expresa como comportamiento/vínculo, no como un superpoder inventado.

### Caraxes

Hechos literarios: rojo, grande y esbelto; conocido como el Blood Wyrm; dragón veterano, feroz y astuto. Durante la Danza tenía aproximadamente la mitad del tamaño de Vhagar. La serie es la referencia audiovisual para su silueta larga y sinuosa, especialmente cuello y cuerpo.

Traducción al juego: perfil muy alargado y estrecho, cuello notablemente largo, color rojo oscuro y membranas rojizas. Su rasgo jugable debe reflejar experiencia y astucia, no velocidad superior inventada: las fuentes dicen que Meleys era más rápida que Caraxes y Vhagar.

### Meraxes

Hechos literarios confirmados: dragona de Rhaenys Targaryen, con escamas plateadas y ojos dorados. Las estimaciones históricas de su tamaño son contradictorias y la fuente las trata con cautela. No hay un diseño audiovisual de HBO equivalente a los de Caraxes y Drogon ni un color de fuego exclusivo confirmado.

Decisión de producción: conservar solo los rasgos confirmados, no copiar el cuerpo de Drogon o Caraxes y no presentar una proporción neutra de producción como tamaño canónico. No asignarle una habilidad exclusiva ni un color de fuego inventado. En esta versión queda como representación de referencia/escenario y no como montura jugable: la jinete canónica es Rhaenys, personaje que no forma parte del trío Targaryen actual (Daenerys, Rhaenyra y Daemon). Rhaenyra no debe aparecer montando Meraxes; su dragón canónico es Syrax, fuera de este conjunto de tres.

## Casas, heráldica y UI

- Mantener los nueve blasones oficiales: Targaryen, Stark, Lannister, Baratheon, Tyrell, Martell, Greyjoy, Arryn y Tully. No sustituir motivos por híbridos, animales aproximados ni iconografía genérica.
- El blasón se valida por forma, postura, número de elementos, esmaltes y composición, no solo por el color principal.
- La interfaz ahora incorpora un sistema de acabados diferenciados por casa: tipografía de títulos, material de panel, recorte, borde, textura y sombra. Es una interpretación de dirección artística, no una afirmación de que esos patrones exactos existan en los libros.
- La casa Greyjoy mantiene su identidad naval en el trasfondo, pero eso no habilita barcos como transporte jugable. La regla de desplazamiento vigente sigue siendo a pie y viaje rápido desde el mapa.

## Escenarios y localizaciones

Los nueve escenarios se construyen en 3D procedural en `src/mundo/lugares.js`. Los nombres, sedes y rasgos geográficos deben contrastarse con el mapa de libros y las descripciones textuales. La geometría procedural actual no debe etiquetarse como réplica exacta de planos de la serie. Para cada lugar:
- usar relieve, clima, vegetación, materiales y arquitectura que correspondan a su región;
- mantener la silueta reconocible de la sede y sus elementos identificativos;
- no introducir castillos, torres, puentes, emblemas o decoraciones de otra casa por rellenar espacio;
- marcar como interpretación cualquier detalle que no esté descrito en las fuentes.

## Vestuario y personajes

- El vestuario de cada ficha es fijo, no intercambiable.
- La adaptación televisiva y los libros no siempre describen el mismo aspecto. Cada personaje debe etiquetarse con la continuidad visual elegida (serie o descripción literaria) y no mezclar diseños al azar.
- No declarar una cara como réplica exacta: el sistema actual genera rostros 3D procedurales. Deben revisarse las 27 capturas una por una; si el parecido no es verificable, indicarlo como aproximación.

## Pendientes que impiden declarar el canon visual aprobado

- Comparar las 27 caras, vestimentas y peinados con referencias de continuidad concretas.
- Revisar uno por uno los nueve SVG de blasones a tamaño de juego.
- Revisar las nueve sedes y sus alrededores con capturas panorámicas y de detalle.
- Validar la anatomía, silueta, materiales y animación de cada dragón en vuelo y en tierra.
- Acordar si se incorpora Rhaenys para que Meraxes pueda tener su jinete canónica o si Meraxes seguirá siendo una criatura no montable en esta selección.
