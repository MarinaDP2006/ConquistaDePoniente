# Dirección artística y canon: estándar de producción

Este documento complementa el diseño maestro. No sustituye sus reglas de juego ni convierte interpretaciones visuales en hechos canónicos.

## Jerarquía de referencias

1. **Libros**: *A Song of Ice and Fire*, *Fire & Blood*, *The World of Ice & Fire* y material publicado por George R. R. Martin. Para Meraxes, la referencia primaria es literaria.
2. **Serie**: *Game of Thrones* para Drogon y *House of the Dragon* para Caraxes. Cuando se pide reproducir el diseño de pantalla, las capturas de la serie son la referencia de forma, color, proporción, movimiento y textura.
3. **Fuentes de apoyo**: A Wiki of Ice and Fire y la wiki de House of the Dragon sirven para localizar datos, episodios, nombres e imágenes; verificar afirmaciones importantes contra las referencias primarias cuando sea posible.
4. **Arte de producción / fan art**: solo inspiración secundaria. Nunca se presenta como modelo oficial ni se copia como si fuera canon.

## Dragones: hechos, límites y estado del juego

### Drogon
- Jinete: Daenerys Targaryen.
- Referencia visual prioritaria: diseño de *Game of Thrones*.
- Rasgos literarios confirmados: escamas negras con vetas escarlata; cuernos, placas dorsales y ojos rojos; fuego descrito como negro atravesado de rojo; es el más grande y agresivo de los tres dragones de Daenerys.
- Perfil de juego admisible: potencia y aceleración altas, giro más pesado, temperamento difícil de controlar. Son traducciones de diseño a jugabilidad, no poderes mágicos adicionales.

### Caraxes
- Jinete: Daemon Targaryen.
- Referencia visual prioritaria: diseño de *House of the Dragon*.
- Rasgos literarios confirmados: rojo, grande y esbelto; temible y experimentado. Durante la Danza se le considera aproximadamente la mitad del tamaño de Vhagar.
- La silueta larga y serpentina, especialmente el cuello, debe seguir el diseño de pantalla. No convertirlo en un dragón rojo genérico.
- Perfil de juego admisible: giro más cerrado y respuesta ágil como traducción de su silueta y comportamiento de pantalla; veterano y astuto como carácter. No asignarle un color de fuego exclusivo no documentado.

### Meraxes
- Jinete canónica: Rhaenys Targaryen. Rhaenys no figura entre los 27 personajes actuales.
- Referencia: libros. No hay diseño de serie que se pueda afirmar como equivalente oficial.
- Rasgos literarios confirmados: escamas plateadas y ojos dorados.
- Su tamaño relativo se transmite mediante afirmaciones cuya fiabilidad es discutida; no fijar una escala exacta como hecho.
- El color del fuego, la personalidad y la anatomía detallada no están suficientemente establecidos. No inventarlos como canon.
- Hasta que el alcance de personajes se actualice para incluir a Rhaenys, Meraxes debe permanecer no montable y claramente marcada como pendiente de vínculo canónico. No asignarla a Rhaenyra.

### Requisitos de modelado para los tres
- No reutilizar el mismo esqueleto visual con un simple cambio de color. La silueta debe distinguirse incluso en sombra.
- Construir cabeza, cuello, tronco, cola, alas, membranas, crestas y proporciones específicas desde referencias de pantalla/libros.
- Las texturas deben parecer escamas y membranas orgánicas, no plástico brillante uniforme.
- Las animaciones deben conservar el peso y la anatomía de cada individuo: despegue, batida, planeo, giro, picado, frenada y aterrizaje.
- Los perfiles de habilidad son diferencias de control y balance, no superpoderes añadidos. Meraxes no recibe habilidades exclusivas sin evidencia.
- Las imágenes de referencia deben guardarse con fuente, episodio/página y nota de qué rasgo se está copiando. Si no se puede comprobar, registrar «no confirmado».

**Estado honesto del código**: hay parámetros diferenciados y metadatos de canon, pero el modelo procedural actual no demuestra por sí solo fidelidad 1:1 a los modelos de HBO. No aprobarlo como reproducción final sin comparación visual lado a lado y revisión de silueta, cabeza, cuello, alas, membranas, proporciones y animación.

## Identidad de las casas: no nueve recolores de una misma pantalla

Cada casa debe tener un lenguaje visual propio, aplicado a portada, selección, HUD, paneles, mapa, iconografía, botones, bordes, fondos, tipografía y transiciones. Los colores y fuentes son solo una parte.

- **Targaryen**: piedra volcánica, basalto, hierro oscuro, relieve valyrio y metal trabajado; composición solemne, simétrica y dracónica. Rojo profundo y negro como acentos, no como una capa roja sobre toda la interfaz.
- **Stark**: piedra fría, madera oscura, lana, piel y hierro mate; composición sobria, funcional, con aire y contraste frío. Motivos de invierno y lobo sin llenar cada panel de copos.
- **Lannister**: piedra dorada, paño carmesí, metal pulido y riqueza contenida; geometría formal, simetría y detalles heráldicos de león.
- **Baratheon**: piedra de tormenta, hierro, estandartes pesados y señales de lluvia/viento; interfaz robusta, directa, con bloques y separadores fuertes.
- **Tyrell**: jardines, piedra clara, madera noble, bordados y motivos vegetales; composición elegante, ornamental y luminosa, sin parecer una interfaz moderna verde.
- **Martell**: caliza cálida, yeso, celosías, patios y tejidos ligeros; composición aireada, patrones geométricos discretos y acentos solares.
- **Greyjoy**: piedra salina, madera mojada, hierro ennegrecido, cuerda y velas; composición áspera, vertical y marítima, con texturas erosionadas.
- **Arryn**: piedra pálida, altura, mármol, viento y azul celeste; composición elevada y limpia, con marcos finos y motivos de halcón/luna.
- **Tully**: piedra fluvial, madera, agua, puentes y tejido azul/rojo; composición fluida con líneas de río y paneles que recuerden mapas y cauces.

No usar un mismo panel genérico con solo variables CSS diferentes. Cada casa debe tener al menos: una composición de portada distinta, un tratamiento propio del encabezado y navegación, una variante de panel/HUD, iconografía y transiciones coherentes con su arquitectura y cultura. La legibilidad, accesibilidad y controles siguen siendo comunes.

## Lugares y arquitectura

- Cada lugar debe reconocerse por su geografía, escala, materiales, silueta, distribución y relación con el terreno, no solo por un cartel con el nombre.
- No convertir castillos pequeños en megaciudades ni inventar edificios icónicos que no están respaldados.
- Mantener la geografía de Poniente y las relaciones entre regiones. La cartografía debe distinguir costas, ríos, montañas, caminos y distancias; el arte conceptual no sustituye un mapa geográfico correcto.
- Si solo existe descripción escrita y no una planta/imagen verificable, hacer una interpretación sobria y marcarla como interpretación de producción.

## Vestuario, personajes y símbolos

- El vestuario de cada personaje es fijo para la etapa temporal elegida. No crear un armario de skins, cambios de traje ni mezclas de temporadas.
- No combinar vestuario de *Game of Thrones* y *House of the Dragon* como si ocurrieran en la misma época. La cronología de cada personaje debe estar definida.
- Los blasones deben respetar carga, colores, proporciones y forma del escudo. No usar emblemas generados por aproximación cuando existe una referencia canónica.
- Si un personaje o casa requiere una etapa concreta que no está fijada en el alcance, señalarlo antes de modelar.

## Criterios de aprobación visual

Una entrega no se considera terminada por compilar ni por mostrar una malla:
1. Capturas comparativas con referencias identificadas.
2. Revisión de silueta y proporciones a distancia y en primer plano.
3. Revisión de materiales con luz diurna, nocturna y condiciones atmosféricas.
4. Revisión de animación en movimiento, no solo pose estática.
5. Revisión de blasones en el modelo, la interfaz y el mapa.
6. Revisión de cada una de las nueve identidades de interfaz en PC.
7. Lista de desviaciones: «confirmado», «interpretación prudente» o «pendiente/no documentado».

## Fuentes de consulta iniciales

- A Wiki of Ice and Fire: Caraxes — https://awoiaf.westeros.org/index.php/Caraxes
- A Wiki of Ice and Fire: Drogon — https://awoiaf.westeros.org/index.php/Drogon
- A Wiki of Ice and Fire: Meraxes — https://awoiaf.westeros.org/index.php/Meraxes
- A Wiki of Ice and Fire: portal — https://awoiaf.westeros.org/index.php/Main_Page
- House of the Dragon Wiki — https://gameofthrones.fandom.com/wiki/House_of_the_Dragon

Las wikis son índices de trabajo y apoyo, no sustituyen los libros ni los fotogramas de las series.
