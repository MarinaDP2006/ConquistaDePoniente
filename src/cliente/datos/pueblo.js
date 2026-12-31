// Quién vive en cada reino, quién merodea por él y qué cuentan todos ellos.
/** Bandas que rondan cada tierra. El Nido no aparece: ningún enemigo ha llegado arriba a pie, y así consta en los libros. */
const POR_CASA = { targaryen: ['pirata', 'Piratas de los Peldaños'], stark: ['salvaje', 'Salvajes'], lannister: ['bandido', 'Bandidos'], baratheon: ['bandido', 'Bandidos del Bosque Real'], tyrell: ['bandido', 'Bandidos'], martell: ['bandido', 'Buitres del desierto'], greyjoy: ['pirata', 'Piratas'], arryn: ['clan', 'Clanes de las Montañas de la Luna'], tully: ['bandido', 'Hombres quebrados'], trono: ['bandido', 'Bandidos'] };
const POR_LUGAR = { nido: null, tarth: ['pirata', 'Piratas'], antigua: ['pirata', 'Piratas'], puertomander: ['pirata', 'Piratas'], puertogaviota: ['pirata', 'Piratas'], fuerteterror: ['bandido', 'Desertores'], fortalezaroja: null };
export const banda = (zona, casa) => zona in POR_LUGAR ? POR_LUGAR[zona] : POR_CASA[casa];

export const OFICIOS = {
  m: { targaryen: ['Pescador', 'Herrero', 'Cantero', 'Barquero'], stark: ['Leñador', 'Herrero', 'Curtidor', 'Mozo de perreras'], lannister: ['Minero', 'Orfebre', 'Mercader', 'Carretero'], baratheon: ['Pescador', 'Carpintero', 'Leñador', 'Cordelero'], tyrell: ['Viñador', 'Jardinero', 'Molinero', 'Trovador'], martell: ['Aguador', 'Vendedor de especias', 'Alfarero', 'Tejedor'], greyjoy: ['Carpintero de ribera', 'Pescador', 'Remendador de redes', 'Fundidor'], arryn: ['Pastor', 'Cantero', 'Halconero', 'Quesero'], tully: ['Molinero', 'Barquero', 'Campesino', 'Pescador de truchas'], trono: ['Panadero', 'Armero', 'Tabernero', 'Buhonero'] },
  f: { targaryen: ['Salinera', 'Tejedora', 'Pescadera', 'Cocinera'], stark: ['Hilandera', 'Cervecera', 'Cocinera', 'Granjera'], lannister: ['Mercadera', 'Costurera', 'Panadera', 'Tintorera'], baratheon: ['Pescadera', 'Hilandera', 'Posadera', 'Salinera'], tyrell: ['Florista', 'Vendimiadora', 'Panadera', 'Tejedora'], martell: ['Aguadora', 'Vendedora de naranjas', 'Alfarera', 'Tejedora de seda'], greyjoy: ['Salinera', 'Remendadora de redes', 'Pescadera', 'Ahumadora'], arryn: ['Pastora', 'Hilandera', 'Quesera', 'Cocinera'], tully: ['Campesina', 'Lavandera', 'Posadera', 'Molinera'], trono: ['Vendedora de pasteles', 'Lavandera', 'Posadera', 'Costurera'] },
};
/** Una frase por reino, para cuando nadie tiene prisa. */
export const TIERRA = {
  targaryen: ['El Montedragón ha gruñido esta noche. Aquí eso es un buenos días.', 'Tiendo la ropa y la recojo gris. Ceniza. Dicen que da suerte; lo dicen los que no lavan.', 'De pequeño contaba dragones para dormir. Ahora los cuento para saber si salgo de casa.'],
  stark: ['Hace buen día. He perdido solo un guante y ningún dedo.', 'La nieve de verano no cuenta como nieve. Pregúntale a cualquiera que siga vivo.', 'Los señores hablan del invierno como de un primo pesado. Siempre viene y nunca avisa.'],
  lannister: ['Los Lannister pagan sus deudas. Las mías, de momento, no las quiere nadie.', 'Dicen que la Roca caga oro. Yo he limpiado las letrinas y no.', 'En la mina se está bien. Fresco, oscuro y sin parientes.'],
  baratheon: ['Aquí los niños aprenden a nadar antes que a hablar. Por si la ola.', 'Ayer el viento se llevó la vaca. Hoy ha traído otra. Yo no pregunto.', 'Este castillo ha aguantado al mar, al viento y a los suegros.'],
  tyrell: ['Huele a rosas todo el año. Debajo huele a estiércol, que es de donde salen.', 'Crecemos fuertes. Sobre todo a lo ancho.', 'La Reina de las Espinas me dio los buenos días una vez. Aún los estoy interpretando.'],
  martell: ['A la sombra hace calor. Al sol, ya no hace nada: te mueres.', 'Nunca nos doblegaron. Nos rompieron un par de veces, pero eso es otro verbo.', 'Las naranjas de sangre son dulces. El nombre es por discreción.'],
  greyjoy: ['Lo que está muerto no puede morir. Mi cuñado lo comprobó y ahora no opina.', 'Nosotros no sembramos. Se nota en la cena.', 'Hoy el mar solo se ha llevado a uno. Buen día de pesca.'],
  arryn: ['Aquí arriba el aire es tan puro que marea. O es el queso.', 'Las cabras no miran abajo. Yo he aprendido de las cabras.', 'Cuando un preso duerme mal en las celdas del cielo, duerme poco.'],
  tully: ['Siempre que hay guerra, pasa por mi huerto. Debería cobrar peaje.', 'Familia, deber, honor. Y barro. El barro no cabía en el blasón.', 'Este año he plantado tres veces. La tercera, por orgullo.'],
  trono: ['Un rey nuevo, un impuesto nuevo. El olor es el de siempre.', 'En esta ciudad todo el mundo escucha. Oír, ya es otra cosa.', 'Mi estofado lleva de todo. No preguntes por el de todo.'],
};
/** Ánimo del pueblo según cómo te hayas portado con su casa. */
export const ANIMO = {
  propia: ['sonrisa', ['Mi casa es tu casa. Literalmente: el techo es vuestro.', 'Os he visto crecer. Bueno, llegar. Pero con cariño.', 'Con vos en el patio se duerme mejor. Mis gallinas opinan igual.']],
  aliada: ['sonrisa', ['Firmasteis en vez de quemar. Mi tejado os lo agradece.', 'Desde el trato hay pan y hay paz. Desconfío un poco, por costumbre.']],
  vasalla: ['miedo', ['Todo va muy bien. Muy bien. ¿Lo he dicho con bastante entusiasmo?', 'Pago, agacho la cabeza y sigo teniendo cabeza. Hay épocas peores.']],
  conquistada: ['serio', ['Otra bandera en la puerta. El barro es el mismo.', 'No hicisteis daño a los molinos. Por aquí eso se recuerda.']],
  ruina: ['tristeza', ['Aquí había una panadería. Ahora hay una sombra con forma de panadería.', 'No queda nada que quemar. Podéis pasar.']],
  guerra: ['miedo', ['No he visto nada. No sé nada. Ni siquiera estoy aquí.', 'Si venís a quemar, avisad. Tengo ropa tendida.']],
  tratos: ['serio', ['Dicen que venís a hablar. Es más de lo que suelen hacer los que vienen.', '¿Un pacto? Por favor, sí. Tengo cosecha.']],
  neutral: ['serio', ['No os conozco. Eso, hoy en día, es casi un cumplido.', 'Forastero, ¿eh? Cierra la puerta al salir de la comarca.']],
};
export const GUARDIA = {
  propia: ['serio', ['Sin novedad en las murallas. Me aburro, que es como debe ser.', 'A vuestras órdenes. Y a las del cocinero, según la hora.', 'He contado las almenas cuatro veces. Siguen todas.']],
  aliada: ['serio', ['Pasad. Tengo orden de sonreír.', 'Un aliado con espada. Los dos detalles me gustan por separado.']],
  vasalla: ['altivez', ['Paso libre. Órdenes de arriba, no mías.', 'Obedezco. No aplaudo.']],
  conquistada: ['serio', ['Plaza tranquila. Los vecinos miran mal, pero en silencio.', 'Todo en orden. He confiscado dos horcas y una canción.']],
  ruina: ['tristeza', ['Guardo ruinas. No se escapan.', 'Nada que declarar. Nada, en general.']],
  guerra: ['ira', ['Un paso más y te enseño el foso desde dentro.', 'Baja la voz y aleja las manos del acero.']],
  tratos: ['altivez', ['Vienes a hablar, así que habla. Con mi señor, no conmigo.', 'Las armas, donde yo las vea.']],
  neutral: ['serio', ['Los caminos son libres. Las ideas raras, no.', 'Circula. Y si no circulas, compra algo.']],
};
export const DICE = {
  alto: ['¡Alto! Estas tierras no son tuyas. Da media vuelta.', '¡Quieto ahí! Un paso atrás y nadie tendrá que limpiar.'], ultimo: 'Te lo han dicho en voz alta. ¡A las armas!', alarma: '¡A mí la guardia! ¡Nos atacan!', mios: '¡Eh, que somos de los tuyos!', grito: ['¡Socorro!', '¡A las casas, a las casas!', '¡Los niños, dentro!'],
  dragon: {
    gusto: ['¡Miradlo! ¡Ahí va!', 'Mi abuela decía que daban suerte. Mi abuela tenía una casa de piedra.', 'Uno no se acostumbra nunca. Ni las gallinas.'], pasmo: ['Dioses... es de verdad.', 'Era más bonito en los tapices.', 'No lo miréis a los ojos. ¿O era a los osos?'], miedo: ['¡Dragón! ¡A cubierto!', '¡Dentro, todos dentro!', '¡Que viene, que viene!'],
    aparta: ['¡Paso, paso! ¡Que pisa!', '¡Cuidado con la cola!', 'Yo ya me iba.'], rodilla: ['Sangre del dragón.', 'Que su fuego os guarde.'], alerta: '¡Dragón a la vista! ¡Los escorpiones, a los escorpiones!',
  },
  asalto: b => `${b} caen sobre los vecinos.`, banda: b => `${b}. Te han visto.`, limpio: b => `Los caminos respiran: no quedan ${b[0].toLowerCase()}${b.slice(1)} por aquí.`, caido: 'Un vecino ha caído. Se levantará; la confianza, ya veremos.', gracias: ['Seguimos vivos. Es más de lo que esperaba de la mañana.', 'Os debo la vida. No pidáis nada más caro.'], defiende: '¡Proteged a la gente!', sigue: 'Detrás de vos. Alguien tiene que ver el peligro después que vos.', vuelve: 'Vuelvo a la muralla. La echaba de menos.',
  pan: ['Pan de verdad. Sin serrín. Me vais a malacostumbrar.', 'Los míos cenan hoy. Mañana preguntad por mí y diré cosas buenas.'], empellon: ['¡Eh! ¡Que esto es una calle, no un torneo!', '¡Mirad por dónde vais!', 'Tranquilo, el suelo estaba ahí para algo.'], caballo: ['¡Que me lleváis por delante!', '¡Paso, paso! ¡Que no frena!', 'Un día de estos ese caballo aprenderá a leer.'], arrollado: ['Estoy bien. Creo. ¿Cuántas piernas me contáis?', '¡Cuatro patas y ninguna educación!'],
  golpe: ['¿Y eso por qué? ¡Si yo voto por vos! Es decir, votaría.', '¡Ay! ¡Guardias!'],
};
