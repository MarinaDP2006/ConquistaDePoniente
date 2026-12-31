// El juego instalado se pone al día solo. El sitio publica `descarga.json`: la lista de archivos con su tamaño y su huella. Se bajan los que cambian,
// se comprueba cada uno y la versión nueva se estrena al volver a abrir. Si no llega al menú, se vuelve a la que traía el programa. Las partidas no se tocan.
const { readFile, writeFile, rename, mkdir, readdir, rm, stat } = require('node:fs/promises'); const { createHash } = require('node:crypto'); const { join } = require('node:path');
/** Lo que este programa sabe hacer. Si el juego llega a pedir más, su lista trae un número mayor y hay que instalar el programa otra vez. */
const PROGRAMA = 1, INTENTOS = 2;
const huella = b => createHash('sha256').update(b).digest('hex'), json = async f => { try { return JSON.parse(await readFile(f, 'utf8')); } catch { return null; } };
/** Una lista de fuera solo vale si es exactamente lo que se espera. */
const vale = d => !!d && /^[\da-f]{12}$/.test(d.version) && Array.isArray(d.ficheros) && d.ficheros.length > 0 && d.ficheros.length < 5000 && d.ficheros.some(f => f[0] === 'index.html') && d.ficheros.every(f => Array.isArray(f) && /^[\w][\w.@-]*(\/[\w][\w.@-]*)*$/.test(f[0]) && Number.isInteger(f[1]) && f[1] >= 0 && f[1] < 2e8 && /^[\da-f]{64}$/.test(f[2])) && d.ficheros.reduce((n, f) => n + f[1], 0) < 2e9;

class Actualiza {
  /** `juego`, la copia que trae el programa; `datos`, donde se guarda lo nuevo; `sitio`, de donde se baja, acabado en barra. */
  constructor({ juego, datos, sitio, pide = fetch }) { Object.assign(this, { juego, datos, sitio, pide }); this.piezas = join(datos, 'piezas'); this.estado = {}; this.necesita = false; }
  async prepara() {
    const l = await json(join(this.juego, 'descarga.json')); this.base = vale(l) ? l : null; this.trae = new Map(this.base?.ficheros.map(f => [f[0], f[2]])); let e = await json(join(this.datos, 'estado.json')) ?? {};
    if (e.base !== this.base?.version) e = { base: this.base?.version }; // se ha instalado otro programa encima: manda lo que trae
    if (vale(e.lista) && e.intentos >= INTENTOS) { e.mala = e.lista.version; e.lista = null; } // dos veces sin llegar al menú
    if (vale(e.espera)) { e.lista = e.espera; e.intentos = 0; } e.espera = null;
    if (vale(e.lista) && !await this.completa(e.lista)) e.lista = null;
    if (e.lista && e.intentos != null) e.intentos++; this.estado = e; this.mapa = e.lista ? new Map(e.lista.ficheros.map(f => [f[0], f[2]])) : null; await this.anota().catch(() => {});
  }
  async completa(l) { for (const [f, n, h] of l.ficheros) if (this.trae.get(f) !== h && (await stat(join(this.piezas, h)).catch(() => null))?.size !== n) return false; return true; }
  async anota() { await mkdir(this.datos, { recursive: true }); const f = join(this.datos, 'estado.json'); await writeFile(f + '.t', JSON.stringify(this.estado)); await rename(f + '.t', f); }
  /** El menú ha salido: la versión nueva se queda. */
  async sirve() { if (this.estado.intentos == null) return; this.estado.intentos = null; await this.anota(); }
  /** Dónde está un archivo del juego, o null si esta versión no lo tiene. */
  donde(f) { if (!this.mapa) return join(this.juego, f); const h = this.mapa.get(f); return !h ? null : this.trae.get(f) === h ? join(this.juego, f) : join(this.piezas, h); }
  /** Lo que el menú cuenta de la versión. */
  dice(fecha) { const l = this.estado.lista ?? this.base; return { fecha: this.estado.lista?.fecha ?? fecha, version: l?.version ?? null, solo: !!this.base, espera: this.estado.espera?.fecha ?? null, instala: this.necesita }; }
  /** Mira si hay versión nueva y la baja. Devuelve 'al dia', 'instalar' o 'lista'. Sin red, lanza el error y se deja para la próxima vez. */
  async busca() {
    if (!this.base) return 'al dia'; const ya = this.estado.lista ?? this.base, r = await this.pide(this.sitio + 'descarga.json', { cache: 'no-store', signal: AbortSignal.timeout(120000) }); if (!r.ok) throw new Error('lista ' + r.status); const d = await r.json(); if (!vale(d)) throw new Error('lista rara');
    if (d.version === ya.version || d.version === this.estado.mala || !(Date.parse(d.fecha) > Date.parse(ya.fecha))) return 'al dia'; if (d.programa > PROGRAMA) { this.necesita = true; return 'instalar'; }
    await mkdir(this.piezas, { recursive: true }); const falta = []; for (const f of d.ficheros) if (this.trae.get(f[0]) !== f[2] && !falta.some(x => x[2] === f[2]) && (await stat(join(this.piezas, f[2])).catch(() => null))?.size !== f[1]) falta.push(f);
    const baja = async () => { for (let f; (f = falta.shift());) { const q = await this.pide(this.sitio + f[0].split('/').map(encodeURIComponent).join('/'), { cache: 'no-store', signal: AbortSignal.timeout(300000) }); if (!q.ok) throw new Error(f[0] + ' ' + q.status); const b = Buffer.from(await q.arrayBuffer()); if (b.length !== f[1] || huella(b) !== f[2]) throw new Error(f[0] + ' no cuadra'); const t = join(this.piezas, f[2]); await writeFile(t + '.t', b); await rename(t + '.t', t); } };
    await Promise.all([1, 2, 3].map(baja)); if (!await this.completa(d)) throw new Error('faltan piezas'); this.estado.espera = { version: d.version, fecha: d.fecha, ficheros: d.ficheros }; await this.anota(); await this.limpia(); return 'lista';
  }
  async limpia() { const usa = new Set([this.estado.lista, this.estado.espera].flatMap(l => l?.ficheros.map(f => f[2]) ?? [])); for (const f of await readdir(this.piezas).catch(() => [])) if (!usa.has(f)) await rm(join(this.piezas, f), { force: true }).catch(() => {}); }
}
module.exports = { Actualiza, vale, PROGRAMA };
