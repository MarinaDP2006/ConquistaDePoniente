// Lo que hiciste con cada casa vuelve: las que firmaron de verdad acuden a tus batallas; las que quemaste, o se cansaron de arrodillarse, también, pero por el otro lado.
import { CASAS } from './casas.js'; import { RIVALES } from './rivales.js';
/** Lo que dice cada campeón al llegar en tu ayuda, y al volver a por ti si dejaste su casa en cenizas. */
export const DEUDAS = {
  targaryen: ['Rhaenyra firmó la paz. Nadie me dijo que la firmara yo. ¿A quién matamos primero?', 'Has quemado una casa de dragones. Con fuego, encima. Acércate: quiero decirte la nota.'],
  stark: ['El Norte dio su palabra. Aquí está, con frío y con espada.', 'Invernalia todavía humea. El Norte recuerda. Yo también, y he venido andando.'],
  lannister: ['Mi hermana manda recuerdos. Yo he preferido traer acero.', 'Un Lannister siempre paga sus deudas. A ti te debo un castillo.'],
  baratheon: ['El tratado dice que vengamos. Venimos. No hace falta que des las gracias.', 'Bastión aguantó tormentas, asedios y a mi hermano. Tú lo quemaste. La ley tiene una pena para eso y la traigo en la mano.'],
  tyrell: ['Mi abuela ha apostado por ti. No pienso dejar que pierda dinero.', 'De las rosas quedó ceniza. De ti va a quedar menos.'],
  martell: ['Prometiste justicia. He venido a ver cómo la repartes.', 'Llevaba años con un solo nombre en la cabeza. Me has hecho aprender otro: el tuyo.'],
  greyjoy: ['He visto humo y he pensado: fiesta. Apartad.', 'Lo que está muerto no puede morir. Vuelve a alzarse, más duro. Mira quién ha vuelto.'],
  arryn: ['Lord Jon cumple lo que firma. Yo soy la firma.', 'Os rogué que os marcharais. Esta vez no vengo a rogar.'],
  tully: ['Un Tully llega tarde, pero llega. ¿Dónde me pongo?', 'Me dejaste sin río, sin casa y sin nada que perder. Lo último fue un error tuyo.'],
};
const REBELDE = 'Me arrodillé una vez. Las rodillas se curan.';
const suyas = (e, si) => (e.rivales ?? []).filter(c => c && e.reino?.[c] && si(e.reino[c]));
/** Las aliadas que acuden, la más leal primero. Quien firmó por miedo manda excusas. */
export const amigas = e => suyas(e, r => r.est === 'aliada' && r.lealtad >= 45).sort((a, b) => e.reino[b].lealtad - e.reino[a].lealtad).slice(0, 2);
/** Las que vienen a cobrar: primero las que arrasaste, luego las que tienes sometidas y ya no aguantan más. */
export const ofendidas = e => [...suyas(e, r => r.est === 'ruina'), ...suyas(e, r => ['vasalla', 'conquistada'].includes(r.est) && r.lealtad < 25)].slice(0, 3);
/** Los colores que se ven enfrente: espadas a sueldo y, entre ellas, gente que te conoce. */
export const huestes = (e, base) => { const l = ofendidas(e); return l.length ? [...l.map(c => 'guardia-' + c), base] : base; };
/** Quién encabeza la coalición: el campeón de la primera casa que te odia, o un capitán que cobra por ello. */
export function cabeza(e) { const [c] = ofendidas(e); if (!c) return ['capitan-mercenario', { nombre: 'Capitán de los Segundos Hijos', reto: 'Nada personal. Bueno, ahora un poco sí: me has costado cuarenta hombres.' }]; return [RIVALES[c].campeon, { nombre: RIVALES[c].nombre, reto: e.reino[c].est === 'ruina' ? DEUDAS[c][1] : REBELDE }]; }
/** Lo que cuenta el explorador antes de la coalición: quién viene contra ti y quién contigo. */
export function noticias(e) { const [m] = ofendidas(e), [a] = amigas(e), N = c => CASAS[c].nombre; return [['miedo', m ? e.reino[m].est === 'ruina' ? `Delante va el estandarte de la casa ${N(m)}. Quemado por los bordes. Lo han dejado así a propósito.` : `Entre los estandartes va el de la casa ${N(m)}. Se arrodillaron. Por lo visto, ya se han levantado.` : 'No traen estandarte. Quien paga prefiere que no sepamos leerlo.'], ['serio', a ? `La casa ${N(a)} ha respondido al cuervo. Viene de camino, y no a mirar.` : 'He mandado cuervos pidiendo ayuda. Han vuelto los cuervos.']]; }
export const alAguasnegras = e => { const [a] = amigas(e); return ['serio', a ? `La casa ${CASAS[a].nombre} acampa a vuestra espalda. Una alianza que se presenta a la batalla: qué antigüedad tan bonita.` : 'Venís sin aliados. Mis pajaritos buscaron otros estandartes. Buscaron mucho.']; };
export const enElSalon = e => { const l = suyas(e, r => r.est === 'ruina'); return ['serio', l.length ? `Falta gente en el salón. Nadie pregunta en voz alta por la casa ${CASAS[l[0]].nombre}.` : 'Están las nueve casas. Contadlas otra vez si queréis: yo tampoco me lo creía.']; };
