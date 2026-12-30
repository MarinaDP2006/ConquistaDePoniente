// Descargar el juego: guardarlo en el aparato, instalarlo, bajar el instalador y llevarse las partidas.
import '../estilos/descarga.css';
import { region } from '../idiomas/idioma.js'; import { h, boton, abre, cierra, confirma, avisa } from './ui.js';
import { instala, alInstalable } from '../nucleo/instala.js'; import { PROGRAMA, posible, guardada, lista, descarga, quita } from '../nucleo/descarga.js'; import { saca, mete } from '../nucleo/guardado.js';
const PUBLICADO = 'https://api.github.com/repos/MarinaDP2006/ConquistaDePoniente/releases/tags/instaladores';
const UA = navigator.userAgent, GAFAS = /OculusBrowser/.test(UA), IOS = /iPhone|iPad|iPod/.test(UA) || /Macintosh/.test(UA) && navigator.maxTouchPoints > 1, ANDROID = /Android/.test(UA) && !GAFAS, WINDOWS = /Windows/.test(UA), MAC = /Macintosh/.test(UA) && !IOS;
const INSTALA = {
  windows: { nombre: 'Windows', archivo: 'Conquista-de-Poniente-Windows.exe', como: 'Ábrelo y se instala solo, con su icono en el escritorio.', ojo: 'Windows puede avisar de que no conoce al autor. Pulsa «Más información» y «Ejecutar de todas formas».' },
  mac: { nombre: 'Mac', archivo: 'Conquista-de-Poniente-Mac.dmg', como: 'Ábrelo y arrastra el juego a Aplicaciones.', ojo: 'La primera vez, el Mac no lo abrirá porque no conoce al autor. Ve a Ajustes del Sistema, «Privacidad y seguridad», y pulsa «Abrir igualmente».' },
  android: { nombre: 'Android', archivo: 'Conquista-de-Poniente-Android.apk', como: 'Ábrelo y acepta instalarlo.', ojo: 'Android pedirá permiso para instalar aplicaciones desde el navegador, porque no viene de su tienda.' },
}, MIO = WINDOWS ? 'windows' : MAC ? 'mac' : ANDROID ? 'android' : null;
const megas = b => `${Math.round(b / 1e6)} MB`, p = (t, c = 'p') => h(c, {}, t);
const COMO = IOS ? 'Pulsa Compartir y elige «Añadir a pantalla de inicio».' : GAFAS ? 'Abre el menú del navegador y elige «Instalar» si aparece. Si no, guarda esta página en favoritos: se abre también sin internet.' : ANDROID ? 'Abre el menú del navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio».' : 'En Chrome y Edge, pulsa el icono de instalar que sale en la barra de direcciones. En otros navegadores, guarda esta página en favoritos: se abre también sin internet.';
let enCurso = null; // si se cierra la pantalla, la descarga sigue
/** alTraer: se llama cuando entran partidas de un archivo. */
export async function abreDescarga(alTraer = () => {}) {
  const aqui = h('section', {}), pc = h('section', { hidden: true }), barra = h('i'), cuanto = h('p.nota-ajuste', { role: 'status' }, ''); let v, tengo = await guardada(), fallo = '', traidas = false;
  const avance = (a, t) => { barra.style.transform = `scaleX(${a / t})`; cuanto.textContent = `${Math.round(a / 1e6)} de ${megas(t)}`; };
  const baja = () => { fallo = ''; if (!enCurso) { enCurso = { oyen: new Set([avance]) }; enCurso.fin = descarga((a, t) => { for (const f of enCurso.oyen) f(a, t); }).finally(() => { enCurso = null; }); } else enCurso.oyen.add(avance); const fin = enCurso.fin; pinta(); fin.then(e => { tengo = e; avisa('Juego descargado. Ya se abre sin internet.', 'logro'); }, e => { console.warn('Descarga cortada:', e.message); fallo = /Quota/.test(e.name) ? 'No cabe: libera espacio en el aparato y vuelve a intentarlo.' : 'La descarga se ha cortado. Vuelve a pulsar y seguirá por donde iba.'; }).then(() => { if (aqui.isConnected) pinta(); }); };
  function pinta() {
    const l = [h('h3', {}, MIO ? 'En el navegador' : 'En este aparato')];
    if (IOS && !instala.hecho()) l.push(p('Primero ponlo en tu pantalla de inicio: pulsa Compartir y elige «Añadir a pantalla de inicio».'), p('Después ábrelo desde su icono y vuelve aquí para descargarlo. El iPhone guarda cada cosa por separado, así que desde el navegador no serviría.'));
    else if (!posible()) l.push(p('Este navegador no deja guardar el juego. Prueba con Chrome, Edge o Safari, y fuera del modo privado.'));
    else if (enCurso) l.push(h('div.canal', { role: 'progressbar', 'aria-label': 'Descargando' }, barra), cuanto);
    else if (tengo) {
      l.push(p(`Guardado: ${megas(tengo.bytes)}. Ya se abre sin internet, y cuando haya una versión nueva se pondrá al día solo.`));
      if (!instala.hecho()) l.push(p(instala.aviso ? 'Instálalo para tenerlo con su icono y a pantalla completa.' : COMO));
      l.push(h('div.fila', {}, boton('Quitar la descarga', () => confirma('Quitar la descarga', 'Se borra la copia del juego. Tus partidas se quedan.', 'Quitar', async () => { await quita(); tengo = null; pinta(); })), !instala.hecho() && instala.aviso && boton('Instalar', async () => { const a = instala.aviso; instala.aviso = null; await a.prompt(); pinta(); }, { clase: 'boton.fuerte' })));
    } else {
      const t = p('Se guarda entero y se abre sin internet. También carga antes, porque ya no tiene que bajar nada.'), b = boton('Descargar', baja, { clase: MIO ? 'boton' : 'boton.fuerte', 'data-descargar': true }); lista().then(d => { b.textContent = `Descargar (${megas(d.bytes)})`; }, () => {});
      l.push(t, fallo && h('p.fallo-descarga', { role: 'alert' }, fallo), h('div.fila', {}, b));
    }
    aqui.replaceChildren(...l.filter(Boolean));
  }
  const programa = async () => {
    // el programa y la aplicación se ponen al día solos; solo si el juego pide un programa más nuevo hay que instalarlo a mano
    const v = PROGRAMA ? await (await fetch('./_programa.json')).json() : null; if (v?.solo && !v.instala) {
      pc.replaceChildren(h('h3', {}, 'Tu versión'), v.espera ? p('Hay una versión nueva lista. Cierra el juego y vuelve a abrirlo para estrenarla.') : p('El juego se pone al día solo: si hay internet, baja lo nuevo mientras juegas y lo estrena la próxima vez que lo abres.'), h('p.nota-ajuste', {}, `Versión del ${new Date(v.fecha).toLocaleDateString(region(), { day: 'numeric', month: 'long', year: 'numeric' })}.`)); pc.hidden = false; return;
    }
    const r = await fetch(PUBLICADO).catch(() => null); if (!r?.ok) return; const d = await r.json(), de = k => d.assets?.find(x => x.name === INSTALA[k].archivo), mio = MIO && de(MIO), I = INSTALA[MIO];
    const otros = PROGRAMA ? [] : Object.keys(INSTALA).filter(k => k !== MIO && de(k)), enlace = (k, clase, t) => h('a.' + clase, { href: de(k).browser_download_url, target: '_blank', rel: 'noopener', 'data-programa': k }, t); if (!mio && !otros.length) return;
    const l = [h('h3', {}, mio ? `Juego para ${I.nombre}` : 'Juego para ordenador y móvil')];
    if (mio && v && !v.instala && new Date(mio.updated_at) - new Date(v.fecha) < 36e5) l.push(p('Tienes la última versión.'));
    else if (mio) l.push(p(PROGRAMA ? 'Hay una versión nueva. Instálala encima: tus partidas se conservan.' : `Se juega sin navegador y sin internet. ${I.como}`), h('p.nota-ajuste', {}, I.ojo), h('div.fila', {}, enlace(MIO, 'boton.fuerte', `Descargar para ${I.nombre} (${megas(mio.size)})`)));
    if (otros.length) l.push(mio && h('p.nota-ajuste', {}, 'También para tus otros aparatos:'), h('div.fila', {}, otros.map(k => enlace(k, 'boton', `${INSTALA[k].nombre} (${megas(de(k).size)})`))));
    pc.replaceChildren(...l.filter(Boolean)); pc.hidden = false;
  };
  const elige = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = elige.files[0]; elige.value = ''; if (!f) return; const n = f.size < 6e7 ? mete(await f.text()) : null; avisa(n == null ? 'Ese archivo no es de partidas de Poniente.' : n ? 'Partidas traídas. Las tienes en «Cargar partida».' : 'No había partidas nuevas o no quedan huecos libres.'); if (n) traidas = true; } });
  const lleva = () => { const t = saca(); if (!t) return avisa('Todavía no hay partidas que guardar.'); if (window.Aparato?.guarda) return window.Aparato.guarda('partidas-poniente.json', t); const u = URL.createObjectURL(new Blob([t], { type: 'application/json' })), a = h('a', { href: u, download: 'partidas-poniente.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); };
  const calla = alInstalable(() => { if (!PROGRAMA) pinta(); }); if (!PROGRAMA) { if (enCurso) baja(); else pinta(); }
  v = abre(h('div.velo.centro', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Descargar el juego' }, h('div.panel.medio.descarga', {}, h('header', {}, h('h2', {}, 'Descargar el juego')), h('div.descarga-cuerpo', {}, pc, !PROGRAMA && aqui, h('section', {}, h('h3', {}, 'Tus partidas'), p('El programa, la aplicación y cada navegador guardan las suyas. Con un archivo las llevas de un sitio a otro.'), h('div.fila', {}, boton('Traer de un archivo', () => elige.click()), boton('Guardar en un archivo', lleva)), elige)), h('footer', {}, boton('Volver', () => cierra(v))))), { alCerrar: () => { calla(); if (traidas) alTraer(); } });
  programa().catch(() => {});
}
