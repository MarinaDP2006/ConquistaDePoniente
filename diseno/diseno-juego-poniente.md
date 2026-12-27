> CORRECCIÓN VIGENTE: sin trajes. No hay selección ni cambio de traje; cada personaje lleva su vestimenta canónica única. Todo fiel al canon, símbolos iguales al canon, personajes como individuos interactivos y mapa como Poniente de los libros. Esta corrección manda sobre cualquier mención anterior a trajes en este documento.

DOCUMENTO DE DISEÑO DE VIDEOJUEGO · PC WEB




Conquista
de Poniente
Casas, dragones, diplomacia y guerra por todo el mapa. Un juego de
conquista de 30 horas, en privado o multijugador online.




  Solo PC web           Render 3D continuo   Mapa 2D   30 horas   Privado + online



  Estado: esto es el diseño completo propuesto. El juego todavía no está construido; el documento
  define qué se construiría, en qué orden y con qué reglas.




Conquista de Poniente                                                                     Diseño completo
ÍNDICE CLICABLE

Contenido
1. Visión y reglas cerradas                                                                       3

2. Bucle de juego y las 30 horas                                                                  4

3. Poniente: mapa 2D y bases 3D                                                                   5

3. El mapa 2D en detalle: nodos, iconos y ficha                                                   6

3. Mapa 2D: viaje rápido, rutas y tiempo real                                                     7

4. Ubicaciones y respawn                                                                          8

5. Las nueve casas                                                                                9

6. Personajes jugables                                                                            10

6. Personajes realistas y vestimentas exactas                                                     11

7. Misión principal: conquistar Poniente                                                          12

8. Cuatro secundarias por casa                                                                    13

9. Diplomacia, tratos y destrucción                                                               15

10. Dragones fieles y valyrio                                                                     16

10. Drogon, Meraxes y Caraxes: reglas de jinete                                                   17

11. Transporte y controles                                                                        18

12. Combate y equilibrio                                                                          19

13. Progresión, economía y recursos                                                               20

14. Multijugador y servidores                                                                     21

15. Interfaz y HUD                                                                                22

16. Tecnología web y rendimiento                                                                  23

17. Producción: del MVP al juego completo                                                         24

18. Tres IA: reparto de trabajo y supuestos                                                       25

19. Decisiones cerradas y siguiente paso                                                          26



  Cómo leerlo: las reglas que fijaste aparecen como normas del juego. Las cifras de equilibrio,
  servidores y producción son propuestas ajustables tras probar un prototipo.




Índice                                                                                             2
1 · VISIÓN

Un reino entero, ganado casa a casa
Conquista de Poniente es un juego de acción y estrategia ligera para PC en navegador. Eliges un
personaje principal de Juego de Tronos o La Casa del Dragón; ese personaje determina tu casa, tu forma
de jugar, tu transporte y tus misiones. El modelo de referencia es Dune Awakening: mapa completo con
facciones, ubicaciones y misiones, trasladado solo a Poniente. Desde la base de tu facción conquistas
Poniente haciendo tratos con las demás casas o destruyéndolas.


   Privado: un jugador                                  Online: guerra de facciones
   Campaña completa sin conexión con otros              Servidores por temporadas. Cada jugador
   jugadores. Las casas rivales las controla la IA.     defiende a su casa, negocia o ataca. Máximo
   Si eres Targaryen, mandas a los tres dragones        20 Targaryen por servidor y solo tres jinetes,
   montando uno.                                        uno por dragón.



Reglas cerradas
    Solo Poniente. Nada de Essos ni otros continentes en la versión completa definida aquí.
    Todo en 3D excepto el mapa. El mapa estratégico es 2D, con viaje rápido a destinos permitidos.
    Render siempre activo: el mundo 3D se dibuja en tiempo real en el navegador; no son vídeos ni
    fondos fijos.
    Bases normales, no ciudades gigantes: zonas compactas, legibles y rápidas de cargar.
    Respawn siempre en tu facción: al morir vuelves a la base principal de tu casa.
    Personaje fijo, traje variable: cambias armadura y aspecto del traje, nunca de personaje dentro de
    esa partida.
    Solo Targaryen monta dragones: Drogon, Meraxes y Caraxes son únicos, nunca duplicados.
    Transporte único: cada personaje tiene caballo, barco o dragón. No puede cambiar entre vehículo
    terrestre y navío.


  Fantasía central: no eres un soldado anónimo. Eres Daemon, Arya, Tyrion o Yara, y Poniente
  reacciona a quién eres.




Visión                                                                                                   3
2 · BUCLE DE JUEGO

Qué haces minuto a minuto
 1. Despiertas en tu base y recibes el estado de tu casa: recursos, amenazas y misiones.
 2. Abres el mapa 2D y eliges destino: misión, negociación, defensa o ataque.
 3. Viajas rápido a territorio aliado o te desplazas en caballo, barco o dragón dentro de la zona 3D y sus
    rutas.
 4. Resuelves el objetivo hablando, negociando, escoltando, infiltrándote o luchando.
 5. La casa cambia: gana o pierde territorio, lealtad, tropas y recursos.
 6. Vuelves o reapareces en tu facción y preparas el siguiente movimiento.

Cómo se llega a 30 horas sin relleno
                                                                                                    Tiempo
 Bloque                  Contenido
                                                                                                    objetivo

 Misión principal        Prólogo, conquista o pacto con 8 casas rivales y desenlace en la capital   14 h

 4 secundarias de casa   Cuatro cadenas largas de ayuda a tu facción, con varias fases cada una     8h

 Conquista libre         Defensas, rebeliones, eventos, contratos, exploración de ubicaciones y     8h
                         represalias

 Total primera           Sin contar repetir con otra casa ni temporadas online                      30 h
 conquista


La principal no es una línea de pasillos: el orden de las casas lo eliges tú. Una partida pactando dura
distinto que una quemando bases, y las secundarias alteran qué tratos puedes ofrecer.


   Diplomacia                            Guerra                                   Dragones
   Más lenta, conserva                   Más rápida, deja ruinas y                Deciden batallas, pero crean
   recursos y tropas.                    enemigos.                                miedo y coaliciones.




Bucle de juego                                                                                                   4
3 · MUNDO

Poniente completo en 2D, jugable en 3D




Arte conceptual del tono del mapa. El mapa final debe dibujar Poniente con sus regiones, casas, rutas y ubicaciones; esta imagen
no sustituye esa cartografía.



   Mapa 2D estratégico                                               Zonas 3D
   Muestra todo Poniente, dueño de cada región,                      Cada ubicación importante se carga como
   estado de guerra o pacto, misiones, recursos y                    zona 3D compacta: base, alrededores, puerto
   peligro. Desde aquí se usa el viaje rápido.                       o establo y campo de batalla cercano.



Viaje rápido con reglas
    Solo a tu base, bases aliadas y ubicaciones conquistadas o pactadas.
    No durante combate, persecución o asedio.
    Cuesta tiempo de campaña y, en online, tiene enfriamiento para evitar teletransportes de guerra.
    Los destinos enemigos se alcanzan por rutas de misión, caballo, barco o dragón, no por clic directo a
    su patio.




Mapa                                                                                                                               5
3 · M A PA 2 D E N D E TA L L E ( 1 D E 2 )

Un mapa de guerra vivo, no una foto bonita
El mapa 2D es la pantalla estratégica del juego, al estilo de Dune Awakening: todo Poniente de un vistazo,
quién controla cada región y dónde hay guerra, misiones o dragones. Todo lo demás es 3D; el mapa es la
única pantalla 2D.

La base visual
   Vector nítido: Poniente entero dibujado en vector, para que se vea perfecto al hacer zoom en PC y
   pese muy poco en web.
   Pergamino oscuro y legible: costas, ríos, montañas, bosques y caminos, pero limpio. Nada de mapa
   recargado donde no se encuentra nada.
   Regiones por color de casa: cada región se tiñe con el color de la casa que la controla. De un vistazo
   ves quién va ganando la conquista; si una región cambia de dueño, cambia de color.
   Estados visibles: rayado o borde de guerra en regiones en conflicto, humo sobre bases que arden y
   marca de ruina en las destruidas.

Nodos clicables con escudo
Cada base o ciudad es un nodo clicable con el escudo de su casa: Invernalia, Rocadragón, Desembarco
del Rey, Roca Casterly, Altojardín, Lanza del Sol, Pyke, Nido de Águilas, Aguasdulces, Bastión de
Tormentas y el resto de ubicaciones jugables. El tamaño del nodo indica si es base principal de facción o
ubicación secundaria.

 Icono                 Significa                              Icono       Significa

 Castillo              Base de facción (respawn de su casa)   Llama       Zona en guerra o asedio activo

 Puerto / ancla        Atraque para personajes de barco       Pergamino   Misión principal o secundaria disponible

 Establo / herradura   Salida para personajes de caballo      Dragón      Dónde están Drogon, Meraxes o Caraxes


Ficha al pasar el ratón
Al pasar el ratón sobre un nodo sale su ficha sin salir del mapa: casa dueña, estado (aliada, neutral, en
guerra o destruida), misiones disponibles, jugadores dentro en online y si puedes viajar allí o por qué no. Al
hacer clic, la ficha se fija y ofrece las acciones: viajar, ver misiones, negociar o preparar asalto.


  Regla de lectura: en tres segundos debes saber quién manda, dónde se pelea y a dónde puedes ir.
  Si hay que estudiar el mapa, el mapa está mal hecho.




Mapa 2D                                                                                                              6
3 · M A PA 2 D E N D E TA L L E ( 2 D E 2 )

Viaje rápido, rutas y un mapa que cambia solo
Viaje rápido con reglas
   Solo a tu base, bases aliadas y ubicaciones desbloqueadas (conquistadas o pactadas). Nunca a
   territorio enemigo: si pudieras aparecer en su patio, la conquista no tendría sentido.
   Clic en el nodo, botón «Viajar», pantalla de carga breve y apareces en esa zona 3D.
   Prohibido en combate, persecución o asedio; en online tiene enfriamiento para evitar teletransportes de
   guerra.
   Si mueres, el respawn es siempre en tu facción, no en el último nodo visitado.

Rutas según tu montura única
 Ruta en el mapa                   Quién la usa          Para qué

 Terrestre (línea sobre caminos)   Personajes de         Llegar a ubicaciones cercanas y a territorio enemigo por
                                   caballo               tierra

 Marítima (línea sobre el mar y    Personajes de barco   Puertos, islas, abordajes y asaltos costeros
 ríos)

 Aérea (línea sobre el cielo)      Solo jinetes          Vuelo directo entre regiones, expuesto a balistas
                                   Targaryen


Las rutas se dibujan en el mapa para que se entienda por qué tu montura única importa: un Greyjoy no
entra tierra adentro igual que un Stark, y ninguno de los dos vuela.

Cambios en tiempo real
   Una casa conquista una región y cambia de color al momento, también para los demás jugadores
   online.
   Una base asediada muestra llama y humo; si cae destruida, queda marcada como ruina hasta
   repararse.
   Los iconos de Drogon, Meraxes y Caraxes se desplazan por el mapa cuando vuelan: ver un dragón
   acercarse a tu base es la alarma.

Controles del mapa
   M abre y cierra el mapa sin salir del juego; rueda para zoom, arrastrar para mover, doble clic para
   acercar a una región.
   Filtros arriba: todo, misiones, guerra, aliados, dragones y transporte. Cada filtro limpia el mapa a una
   sola pregunta.


  Técnica: el mapa es una capa 2D ligera sobre el juego 3D. No carga el mundo entero: solo lee quién
  controla cada sitio, dónde hay guerra y dónde están los dragones. Por eso va rápido en web aunque
  el render 3D siga activo detrás, oscurecido.




Mapa 2D                                                                                                             7
4 · UBICACIONES

Bases normales, reconocibles y defendibles




Escala objetivo de una base: fortaleza, patio, establos o puerto, defensas y servicios en una sola zona legible.


 Región                         Base principal                  Ubicaciones jugables

 Norte                          Invernalia                     Castillo Negro y el Muro, Puerto Blanco, Fuerte Terror

 Islas del Hierro               Pyke                           Diez Torres, Gran Wyk, puerto de asalto

 Valle                          Nido de Águilas                Puerta de la Sangre, Puerto Gaviota

 Ríos                           Aguasdulces                    Harrenhal, Los Gemelos, Vado Rubí

 Occidente                      Roca Casterly                  Lannisport, Colmillo Dorado

 Corona                         Desembarco del Rey             Fortaleza Roja, Pozo Dragón, Rocadragón

 Tierras de Tormentas           Bastión de Tormentas           Cabo de la Ira, Tarth

 Dominio                        Altojardín                     Antigua, Colina Cuerno, puerto del Mander

 Dorne                          Lanza del Sol                  Lanza del Sol, Campoestrella, Paso del Príncipe


Respawn: siempre en la base principal de tu facción, aunque mueras lejos. Perder una ubicación
secundaria no cambia tu punto de reaparición. Si tu base está asediada, reapareces en su patio interior
protegido, nunca dentro del ejército enemigo.


   Tamaño: cada base debe cruzarse a pie en 1-2 minutos. Lo importante no es caminar diez minutos,
   sino reconocer el lugar y luchar por él.




Ubicaciones                                                                                                             8
5 · FA C C I O N E S

Nueve casas, nueve formas de conquistar
 Casa         Base                Fortaleza jugable                      Debilidad

 Targaryen    Rocadragón          Dragones, miedo, ataque aéreo          Solo 3 jinetes; todos se unen contra
                                                                         ellos

 Stark        Invernalia          Defensa, lealtad, infantería dura      Lejos del sur; pocos recursos de lujo

 Lannister    Roca Casterly       Oro, sobornos, tropas equipadas        Odio acumulado; tratos caros

 Baratheon    Bastión de          Fuerza bruta, asedio, moral            Diplomacia tosca, rivalidades internas
              Tormentas

 Tyrell       Altojardín          Comida, caballería, alianzas           Base rica y codiciada

 Martell      Lanza del Sol       Guerrilla, veneno, defensa del         Ejército pequeño fuera de Dorne
                                  desierto

 Greyjoy      Pyke                Barcos, saqueo, ataques costeros       Malos en tierra adentro

 Arryn        Nido de Águilas     Defensa de montaña, arqueros           Aislados; ofensiva lenta

 Tully        Aguasdulces         Ríos, puentes, diplomacia familiar     Territorio expuesto por todos lados


Cada casa tiene medidores propios de lealtad, tropas, recursos y reputación. No son solo colores en el
mapa: una casa hambrienta acepta comida, una humillada exige reparación y una aterrorizada puede
rendirse hoy y rebelarse mañana.


  Identidad visual                                          IA de facción
  Colores, estandartes, arquitectura, música y              En privado, cada casa persigue su objetivo,
  trajes propios. Se reconoce una base sin leer             recuerda tus actos y forma coaliciones si
  el nombre.                                                abusas de la fuerza.




Casas                                                                                                             9
6 · PERSONAJES

El personaje manda: casa, estilo y misiones
Hay 27 personajes jugables, tres por casa. No hay creador de personaje libre: eliges a la persona y
aceptas su casa, arma, habilidad, transporte y conflictos. Solo cambias su traje y armadura.

 Casa         Personajes                     Jugabilidad                                 Transporte único

 Targaryen    Daenerys, Rhaenyra,            Dragón, mando, fuego                        Dragón reclamado
              Daemon

 Stark        Ned, Jon Nieve, Arya           Honor, espada, sigilo                       Caballo

 Lannister    Tyrion, Jaime, Cersei          Ingenio, duelo, intriga                     Caballo

 Baratheon    Robert, Stannis, Renly         Maza, flota, carisma                        Caballo / barco de Stannis

 Tyrell       Margaery, Olenna, Loras        Alianza, veneno político, lanza             Caballo

 Martell      Oberyn, Doran, Arianne         Lanza y veneno, paciencia, seducción        Caballo
                                             política

 Greyjoy      Euron, Yara, Theon             Saqueo, abordaje, arco                      Barco

 Arryn        Jon Arryn, Lysa, Robin         Ley, control del Valle, defensa             Caballo

 Tully        Catelyn, Edmure, Brynden       Familia, ríos, explorador                   Barco fluvial / caballo de
                                                                                         Brynden


En online un personaje puede repetirse en el mismo servidor porque hay cupo de facción, por ejemplo hasta 20
Targaryen. Se distinguen por nombre del jugador, traje, estandarte personal y título ganado. En privado, tu personaje es
único en la campaña.



  Trajes: conjuntos de guerra, corte, viaje y casa. Cambian defensa, sigilo o diplomacia, pero nunca
  convierten a Arya en Daemon ni a Tyrion en jinete de dragón.




Personajes                                                                                                             10
6 · P E R S O N A J E S R E A L I S TA S

Personas reales, no muñecos de ordenador
Los personajes deben parecer personas reales filmadas, no modelos genéricos ni caras generadas por
IA. Nada de piel de plástico, ojos vacíos, pelo como casco o ropa pintada sobre el cuerpo.


  Modelado artesanal                                             Animación humana
       Escultura manual de rostro y cuerpo por                        Captura de movimiento con actores para
       personaje.                                                     caminar, correr, luchar y montar.
       Piel con poros, arrugas, cicatrices, barba y                   Expresiones faciales: miedo, ira, duelo,
       suciedad según la escena.                                      burla y cansancio.
       Ojos húmedos, mirada dirigida y parpadeo                       Respiración, peso al aterrizar y ropa que
       natural.                                                       reacciona al viento.
       Pelo y barba por mechones, con                                 Cada personaje se mueve distinto: Arya
       movimiento al correr y volar.                                  ligera, Robert pesado, Daemon seguro.
       Manos, uñas, dientes y orejas cuidados en
       primeros planos.




Vestimentas exactas
Cada traje se construye desde referencias concretas de las series y descripciones de las novelas: corte,
capas, cuero, metal, bordados, hebillas, colores de casa y desgaste. La armadura de Daemon no es una
armadura genérica negra; el vestido de Cersei no es un vestido genérico rojo; la ropa de Arya no es un
disfraz de asesina.

 Elemento                      Exigencia

 Tejidos                       Lana, lino, cuero, seda y piel con textura y grosor visibles

 Armaduras                     Piezas separadas, correas, remaches, arañazos y peso al moverse

 Colores y emblemas            Los de su casa y su etapa concreta, sin mezclar épocas

 Estado                        Barro, sangre, ceniza, lluvia y roturas persisten hasta repararse


Referencia visual: cada personaje se modela a mano con realismo artesanal, con su rostro, su vestimenta exacta, sus
colores y su emblema de casa, para que se le reconozca al instante en primeros planos, en el mapa y en combate.




Realismo                                                                                                          11
7 · M I S I Ó N P R I N C I PA L

Conquistar todo Poniente
La campaña principal tiene un prólogo, ocho casas rivales que someter y un desenlace en Desembarco del
Rey. Tú decides el orden y el método.

 Fase                              Objetivo                                                                      Duración

 Prólogo                           Aprender personaje, base, mapa, transporte y primera amenaza                  1h

 Primera sangre                    Asegurar tu región y una ubicación vecina                                     2h

 Ocho casas                        Por cada rival: investigar, negociar o preparar asalto, resolver y gobernar   9h

 Capital                           Desembarco del Rey: asedio, pacto final o destrucción                         1,5 h

 Coronación / nuevo orden          Decidir el gobierno y ver consecuencias por casa                              0,5 h


Cada casa rival se resuelve así
 1. Investigar: qué quiere, qué teme y quién manda de verdad.
 2. Preparar: reunir recursos, tropas, pruebas, rehenes políticos o dragones.
 3. Elegir: trato, rendición por miedo, asalto o destrucción.
 4. Gobernar: dejar guarnición, bajar impuestos, reparar o saquear.
 5. Consecuencia: la siguiente casa reacciona a lo que hiciste.


   Victoria: las nueve regiones bajo tu autoridad, por juramento o por ruinas. El final cambia según
   cuántas casas te aman, te temen o esperan vengarse.




Misión principal                                                                                                         12
8 · SECUNDARIAS

Cuatro cadenas para ayudar a tu casa
Cada secundaria es una cadena de varias fases, no un recado de cinco minutos. Completarlas da tropas,
recursos, lealtad y ventajas para negociar o asaltar.

 Casa         1                           2                     3                       4

 Targaryen    Alimentar y calmar          Reparar               Buscar jinetes y        Proteger huevos y
              dragones                    Rocadragón            juramentos              tesoro

 Stark        Graneros para el invierno   Patrulla del Muro     Justicia en aldeas      Reunir banderizos

 Lannister    Reabrir minas               Cobrar deudas         Proteger caravanas de   Comprar espías
                                                                oro

 Baratheon    Torneo y reclutas           Reparar Bastión       Cazar bandidos          Unir a los hermanos

 Tyrell       Cosecha del Mander          Banquete de           Defender graneros       Caballería de Altojardín
                                          alianzas




  Recompensa real                                             Si las ignoras
  Si ayudas a tu casa, tu casa te ayuda: mejores              La campaña sigue, pero negocias peor,
  tropas, precios, defensas y opciones de                     asedias con menos tropas y tu base se
  diálogo.                                                    defiende sola peor.




Secundarias                                                                                                    13
8 · SECUNDARIAS

Las demás casas también tienen problemas
 Casa         1                       2                               3                         4

 Martell      Agua para el desierto   Espías en Lanza del Sol         Caravanas del Paso        Venganza o perdón

 Greyjoy      Madera para barcos      Saqueo con honor                Tormenta en Pyke          Capitanes rebeldes

 Arryn        Clanes de montaña       Grano del Valle                 Justicia y ley            Defensa de la Puerta

 Tully        Puentes y vados         Cosechas del río                Familias enfrentadas      Refugiados de guerra


Tipos de fase

  Acción                                  Personaje                                    Gestión
  Defensa, escolta, rescate,              Diálogo, juicio, intriga,                    Elegir gastar oro, comida o
  duelo, abordaje.                        negociación, sigilo.                         tropas y asumir el coste.


Las secundarias se desbloquean por progreso de conquista. Algunas cambian si destruiste una casa
vecina: ayudar a refugiados de una base que quemaste no se siente igual que recibir a aliados.


  Objetivo: 4 cadenas × unas 2 horas = 8 horas de secundarias por casa, integradas en la conquista.




Secundarias                                                                                                            14
9 · C O N Q U I S TA

Trato, miedo o cenizas
 Vía                   Qué ofreces / haces                       Ganas                  Coste

 Alianza               Matrimonio político, cargos, comercio,    Territorio intacto y   Exigen cumplir lo pactado
                       defensa mutua                             tropas aliadas

 Vasallaje             Tributo, juramento, guarnición limitada   Control rápido sin     Rebelión si abusas
                                                                 destruir

 Rendición por         Dragón sobre la base, ejército a la       Victoria sin batalla   Odio y conspiraciones
 miedo                 puerta, ultimátum                         larga

 Asalto                Tomar patio, puerta y fortaleza           Control total          Bajas y daños

 Destrucción           Quemar o arrasar la base, con dragones    Ejemplo para todos     Ruina pobre y coalición
                       si eres Targaryen                                                contra ti


Medidores que deciden
    Confianza: cumples pactos y ayudas a tu gente.
    Miedo: dragones, ejecuciones y bases quemadas.
    Legitimidad: linaje, ley, religión, matrimonio y apoyo de casas.
    Necesidad: hambre, deuda, guerra vecina o sucesión débil.

Una casa no acepta porque sí. Lannister puede comprar lo que Stark rechaza por honor; Greyjoy respeta
fuerza y saqueo; Martell recuerda agravios durante años.




Diplomacia                                                                                                        15
10 · DRAGONES FIELES

Cada dragón es inconfundible
Nada de tres copias con distinto color. Cada dragón se modela, anima y suena según su descripción en
novelas y series: tamaño, cuello, cuernos, escamas, alas, fuego y carácter.

 Dragón      Aspecto                                              Vuelo y fuego               Carácter

 Drogon      Negro con reflejos rojos, cuernos y ojos rojos,     Potencia y fuego             Dominante, protector,
             alas negras con membranas rojizas; el más           devastador en línea recta;   difícil de calmar
             imponente de los tres en pantalla                   giro pesado

 Meraxes     Escamas plateadas, ojos dorados, silueta            Vuelo alto, planeo largo y   Serena, antigua,
             elegante y enorme, alas claras que brillan al sol   fuego preciso desde altura   majestuosa

 Caraxes     Rojo, cuerpo largo y delgado, cuello muy largo y    Ágil, giros cerrados,        Agresivo, imprevisible,
             sinuoso, aspecto de gusano de sangre                ataques rápidos y sonido     hecho para la guerra
                                                                 agudo al rugir


Órdenes en valyrio, con traducción debajo
El jinete habla en valyrio. En pantalla, la orden aparece grande y justo debajo, entre paréntesis, su
traducción. Así se aprende jugando.


   Dracarys                                                      Dohaerās
   (Fuego de dragón)                                             (Sirve / obedece)

   Sōvēs                                                         Umbās
   (Vuela)                                                       (Espera)

   Lykirī                                                        Naejot
   (Calma)                                                       (Adelante)




  Ejemplo en juego: apuntas a una puerta, pulsas fuego y se escucha «¡Dracarys!» con el subtítulo
  (Fuego de dragón) debajo. La rueda de órdenes usa el mismo formato siempre.




Dragones fieles                                                                                                       16
10 · DRAGONES

Solo Targaryen, y solo tres

  Privado: mandas a los tres                             Online: tres jinetes
  Montas uno. Los otros dos vuelan con IA y              Máximo 20 jugadores Targaryen por servidor,
  obedecen órdenes: seguir, atacar objetivo,             pero solo tres montan: uno Drogon, uno
  defender base, quemar zona o volver a                  Meraxes y uno Caraxes. Los demás juegan a
  Rocadragón.                                            pie y pueden reclamar un dragón libre.



Reclamar y perder un dragón
   El vínculo se reclama en Rocadragón tras completar la prueba de jinete.
   Si el jinete muere, se desconecta o abandona el vínculo, el dragón vuelve a Rocadragón.
   Un dragón herido se retira a curarse; no muere para siempre en online, pero queda fuera un tiempo.
   Nadie más puede montarlo mientras tenga jinete. Robar un dragón no es una mecánica.

Animación de vuelo
   Despegue con impulso, aleteo potente, planeo, giro inclinando alas y cola, picado, frenada con alas y
   aterrizaje con peso.
   Cuello y cabeza buscan objetivos; la cola corrige el giro; las membranas vibran con el viento.
   En tierra camina apoyando las alas, ruge, muerde y puede quemar sin volar.
   Cámara 360: el ratón gira alrededor del dragón sin cambiar su rumbo; botón para recentrar detrás.


  Equilibrio: el fuego arrasa tropas y madera, pero piedra, balistas, escorpiones, lluvia, noche y
  dispersión reducen su dominio. Un dragón gana batallas, no gana solo una guerra contra todos.




Dragones                                                                                                   17
11 · T R A N S P O R T E

Una montura, sin cambiar de mundo
 Transporte     Quién                     Movimiento                                     Límite

 Caballo        Personajes terrestres     Caminar, trotar, galopar, saltar               No cruza mar; usa viaje rápido o
                                          obstáculos bajos                               rutas aliadas

 Barco          Greyjoy, Stannis, Tully   Avanzar, girar lento, frenar, atracar,         En tierra vas a pie; no hay
                fluviales                 embestir en abordaje                           caballo propio

 Dragón         Solo Targaryen con        Volar, planear, picar, aterrizar, quemar       Solo tres en todo el servidor
                vínculo


La montura es única y personal: no compras un barco si tu personaje es de caballo, ni un caballo si tu
personaje es de barco. Elegir personaje es elegir cómo te mueves por Poniente.

Controles fáciles para web
 Acción                                                        Tecla

 Caminar / dirigir montura                                     WASD

 Correr / galopar / acelerar                                   Shift

 Saltar / subir en dragón                                      Espacio

 Bajar en dragón / frenar barco                                Ctrl o S

 Interactuar, montar, desmontar                                E

 Atacar / fuego de dragón                                      Clic izquierdo

 Bloquear / apuntar                                            Clic derecho

 Mapa 2D y viaje rápido                                        M

 Órdenes a dragones en privado                                 Q, rueda de órdenes en valyrio

 Cámara 360                                                    Ratón; R para recentrar


Sin simulador de vuelo: el dragón se nivela solo, no entra en pérdida por soltar una tecla y aterriza con
ayuda cerca de zonas válidas.




Transporte                                                                                                               18
1 2 · C O M B AT E

Luchar como tu personaje, no como todos

  A pie                                                    Con tropas
  Ataque ligero, ataque fuerte, bloqueo, esquiva,          Órdenes simples: seguir, mantener posición,
  habilidad de personaje y objeto rápido.                  cargar, disparar y retirarse. No es un juego de
  Caminar y correr tienen animaciones distintas            estrategia de ratón; tú estás dentro de la
  con arma envainada o desenvainada.                       batalla.



 Estilo        Ejemplo                               Ventaja

 Duelo         Jaime, Oberyn, Loras                  Contraataques y precisión

 Fuerza        Robert, Brynden                       Romper escudos y puertas

 Sigilo        Arya, Theon                           Infiltración y asesinato de oficiales

 Intriga       Tyrion, Cersei, Olenna                Sobornos, veneno, cambiar lealtades

 Mando         Ned, Stannis, Daenerys                Tropas más firmes y órdenes extra


Asedios
Puerta, patio y fortaleza son tres objetivos. Puedes abrir la puerta por traición, quemarla con dragón,
escalar en sigilo o rendir la base por hambre y miedo. Defender tu base usa las mismas reglas.


  Muerte: reapareces en tu facción con penalización de tiempo y recursos. No pierdes al personaje ni
  su traje.




Combate                                                                                                      19
13 · SISTEMAS

Progresión sin convertirlo en otro juego

  Nivel 1-30                                                   Reputación
  Subes por misiones, conquista y defensa.                     Cada casa recuerda si pactaste, saqueaste o
  Desbloqueas habilidades del personaje, trajes,               quemaste. Tu título cambia: aliado,
  órdenes y mejoras de base.                                   conquistador, tirano, rompejuramentos.



Recursos
 Recurso        Sirve para                                           Se consigue

 Oro            Sobornos, tropas, reparaciones, trajes               Impuestos, comercio, saqueo, minas

 Comida         Ejércitos, asedios, alimentar dragones               Dominio, graneros, secundarias

 Materiales     Defensas, barcos, balistas, reparaciones             Bosques, minas, puertos

 Influencia     Tratos, matrimonios, cargos, perdones                Secundarias, pactos cumplidos

 Tropas         Guarniciones y asaltos                               Lealtad, oro y comida


La economía es de casa, no de mochila infinita. Conquistar una región rica pero destruida puede dar
menos que pactar con una pobre pero intacta.

Trajes y mejora
   Traje de guerra: defensa y aguante.
   Traje de corte: diplomacia e influencia.
   Traje de viaje: velocidad, sigilo y resistencia al clima.
   Mejoras visibles: mejor cuero, metal, bordado y emblemas, manteniendo la vestimenta exacta de
   referencia como base.




Sistemas                                                                                                     20
1 4 · M U LT I J U G A D O R

Servidores de conquista por temporadas
 Regla                         Propuesta

 Jugadores por servidor        90-135 según rendimiento, repartidos por casas con cupos

 Targaryen                     Máximo 20 por servidor; solo 3 jinetes, uno por dragón

 Zonas 3D                      Instancias de 24-32 jugadores por base o batalla

 Temporada                     4-6 semanas; gana la casa que controle Poniente o más regiones al cerrar

 Privado                       Campaña un jugador separada, sin depender del servidor


Reglas para que no se rompa
    Servidor autoritativo: el cliente no decide daño, recursos ni conquista.
    Protección de base fuera de horarios de asedio anunciados, para que no te quemen todo durmiendo.
    Viaje rápido con enfriamiento y prohibido en combate.
    Alianzas entre casas con límite y ruptura pública: traicionar tiene coste de reputación.
    Cola por facción si una casa está llena; Targaryen se llena antes por los dragones.


  Victoria online: una casa conquista Poniente o domina al final de temporada. Después el mapa se
  reinicia, pero conservas trajes, títulos y registro de conquistas.




Online                                                                                                    21
1 5 · I N T E R FA Z

HUD claro, sin tapar Poniente

   En 3D                                                            Mapa 2D
           Vida, aguante y habilidad abajo a la                          Color por casa dueña y rayado si está en
           izquierda.                                                    guerra.
           Objetivo actual arriba a la izquierda, una                    Iconos de misión principal, secundaria,
           línea.                                                        peligro y viaje rápido.
           Brújula fina arriba; sin minimapa que                         Panel de región: dueño, lealtad, tropas,
           sustituya al mapa 2D.                                         recursos y opciones.
           Nombre y casa sobre jugadores cercanos.                       Filtros: misiones, casas, recursos,
           Orden en valyrio grande, traducción entre                     dragones vistos.
           paréntesis debajo.




Pantallas
 Pantalla                             Función

 Elección de personaje               Casa, estilo, transporte, dificultad y traje inicial

 Base de facción                     Misiones, recursos, tropas, reparaciones y respawn

 Diplomacia                          Oferta, exigencias, probabilidad y consecuencias previstas

 Dragón                              Vínculo, salud, órdenes en valyrio con traducción

 Conquista                           Regiones ganadas por pacto, miedo o destrucción


Texto grande, contraste alto y controles remapeables. Todo lo importante se puede leer sin pausar una
batalla.




Interfaz                                                                                                            22
16 · TECNOLOGÍA

Web PC con render siempre activo
 Parte       Propuesta                                                  Por qué

 Motor       Three.js o Babylon.js con WebGL2 y WebGPU cuando esté      3D real en navegador, sin instalar
 3D          disponible

 Mundo       Zonas 3D por ubicación, carga por streaming                No se carga todo Poniente en 3D a la
                                                                        vez

 Mapa        2D vectorial sobre pergamino dibujado                      Rápido, legible y con viaje rápido

 Red         WebSocket o WebTransport, servidor autoritativo            Online sin trampas fáciles

 Datos       Cuenta, personaje, casa, trajes, conquista y temporada     Guardado privado y online separados


Rendimiento objetivo
    60 fps en PC medio a 1080p en calidad alta; 30 fps estables en PC modesto con calidad automática.
    LOD: personajes y bases pierden detalle a distancia; dragones mantienen silueta siempre.
    Texturas comprimidas, modelos instanciados para tropas y vegetación, sombras ajustables.
    Descarga por zonas: entras rápido a tu base y el resto llega mientras juegas.
    Render continuo con pausa inteligente si la pestaña queda oculta, para no quemar el PC.


  Realismo con límite web: rostros y trajes principales con detalle alto; tropas y aldeanos con
  versiones simplificadas. El primer plano importa más que mil NPC perfectos.




Tecnología                                                                                                     23
17 · PRODUCCIÓN

Del prototipo al Poniente completo
 Fase            Entregable jugable                                                    Se valida

 0. Prototipo    Un personaje, caminar/correr, caballo o barco, un dragón con cámara   Controles y diversión
                 360                                                                   básica

 1. MVP          Mapa 2D, 3 casas, 3 bases, principal corta y 1 secundaria por casa    Conquista, tratos y
 privado                                                                               respawn

 2. Dragones     Drogon, Meraxes y Caraxes distintos, órdenes en valyrio, privado      Vuelo, fuego y equilibrio
                 mandando 3

 3. Campaña      9 casas, 27 personajes, principal completa y 4 secundarias por casa   30 horas y finales

 4. Online       Servidores, cupos, 20 Targaryen, 3 jinetes, temporadas                Red, trampas y equilibrio

 5. Pulido       Realismo facial, vestuario exacto, audio, optimización web            Rendimiento y
                                                                                       presentación


No se empieza por las 27 caras realistas. Primero se prueba si volar, negociar y conquistar divierte con
modelos provisionales. Si el prototipo no divierte, el realismo no lo salva.

Equipo mínimo realista
Programación cliente, programación servidor, diseño, arte 3D de personajes, arte de entornos, animación,
audio y producción. Una sola persona puede hacer el prototipo; el juego completo de 30 horas online es
trabajo de equipo.


  Primera meta: prototipo web con mapa 2D, una base 3D, un personaje que camina y corre, y un
  dragón volable con cámara 360.




Producción                                                                                                         24
18 · EQUIPO DE CONSTRUCCIÓN

Tres IA, un mismo juego: reparto de trabajo
El juego se construye con tres IA trabajando sobre este mismo diseño y el mismo proyecto. Si cada una
trabaja por su lado, saldrán tres juegos distintos mezclados. Este documento es la única fuente de verdad:
lo que no esté aquí, se pregunta antes de inventarlo.

 IA                         Se encarga de                                           Entrega

 Muse                       Diseño, mapa 2D, casas, personajes, misiones,           Este diseño, prototipos jugables de
                            reglas, prototipos web y revisión de que todo encaja    controles y mapa, informes de
                            con lo pedido                                           revisión

 Claude (modelo de          Código principal del juego: estructura del proyecto,    El juego en sí, por fases: prototipo,
 programación más           mundo 3D, controles, dragones, animaciones y            MVP y campaña
 fuerte)                    sistemas de conquista

 Codex                      Servidor multijugador, guardado, pruebas, errores,      Online estable, tests y
                            rendimiento en web y revisión del código de Claude      correcciones; una IA revisa a la
                                                                                    otra


Cómo se coordinan
      Orden de fases fijo: prototipo de controles y dragón, MVP privado, dragones completos, campaña de 9
      casas, online y pulido.
      Ninguna IA cambia una regla cerrada (personaje fijo, montura única, 20 Targaryen, 3 jinetes, respawn
      en facción) sin aprobación.
      Cada entrega se prueba jugando, no solo leyendo código: si volar o conquistar no divierte en el
      prototipo, se corrige antes de añadir contenido.

Supuestos marcados (ajustables)
 Supuesto                  Valor propuesto                                                  Cuándo se confirma

 Casas y personajes        9 casas, 27 personajes (3 por casa)                             Al aprobar este diseño

 Servidores online         90-135 jugadores, temporadas de 4-6 semanas                     Pruebas de rendimiento

 Progresión                Nivel 1-30, recursos y medidores de diplomacia                  Prototipo y MVP

 Tiempos de las 30 h       14 h principal + 8 h secundarias + 8 h conquista libre          Jugando la campaña


Todo lo demás en este documento son reglas cerradas por ti o diseño propuesto para cumplirlas. El mapa ilustrado es
arte conceptual del tono, no cartografía exacta de Poniente.




Equipo IA                                                                                                               25
19 · DECISIONES

Decisiones cerradas y siguiente paso
Este diseño queda cerrado como juego web para PC, tal como se ha hablado: se entra desde el
navegador, con render 3D siempre activo, modo privado de un jugador y multijugador online. Todo lo
definido en las páginas anteriores es la base sobre la que trabajan las tres IA, sin que cada una invente su
versión.

Decisiones ya cerradas
    Solo Poniente, mapa 2D completo y bases 3D normales.
    Personaje principal fijo por casa; traje variable.
    Principal de conquista por tratos o destrucción; 4 secundarias por casa.
    Drogon, Meraxes y Caraxes únicos y distintos; solo Targaryen.
    Privado: un Targaryen manda 3 montando 1. Online: 20 Targaryen máximo, 3 jinetes.
    Caballo o barco único, sin cambiar terrestre/navío.
    Personajes realistas artesanales, vestimentas exactas de referencia y valyrio traducido entre
    paréntesis.
    Respawn siempre en la facción, viaje rápido solo a destinos permitidos y controles fáciles con cámara
    360.

Orden de construcción en web
 Fase             Qué se construye                                             Qué se comprueba jugando

 1. Prototipo     Mapa 2D clicable, una base 3D, caminar y correr, caballo o   Que moverse y volar sea fácil y
                  barco y un dragón con cámara 360                             divertido en el navegador

 2. MVP           Una casa completa, su principal y sus 4 secundarias,         Que conquistar casa a casa
 privado          conquista de una casa rival por trato o destrucción          enganche

 3. Juego         Las 9 casas, los 27 personajes, los 3 dragones distintos y   Las 30 horas entre principal,
 completo         las órdenes en valyrio                                       secundarias y conquista libre

 4. Online        Servidores por temporadas, guerra de facciones y 3 jinetes   Que la conquista entre jugadores se
                  Targaryen                                                    mantenga equilibrada




  Siguiente paso: aprobar este diseño y construir el prototipo de controles. Ahí se decide si el vuelo y
  la conquista merecen el juego completo.




Decisiones                                                                                                       26
