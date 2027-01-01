// El freno: mide lo que tarda cada cuadro y cede lo justo para que el juego vaya fluido. Reacciona por tiempo, no por cuadros: a cinco por segundo, contar noventa era esperar casi veinte segundos.
// Primero cede resolución. Si eso no alivia, el tapón no son los píxeles y quita trabajo. Lo aprendido se guarda para ese equipo: la próxima vez empieza ya en su sitio.
const CLAVE = 'poniente.ritmo', MAX = 3;
export class Ritmo {
  constructor(quien = '') { Object.assign(this, { quien, a: 1, n: 0, ms: 16.7, l: [], t: 0, mal: 0, bien: 0, tope: 1, min: 0, calma: 0, ya: null }); try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g?.q === quien && g.a >= .5 && g.a <= 1 && g.n >= 0 && g.n <= MAX) { this.a = g.a; this.n = g.n; this.sabe = true; } } catch { /* sin nada guardado */ } }
  /** Un cuadro más. Devuelve si ha cambiado algo. */
  cuadro(ms, meta = 16.7) {
    const suelto = ms > 1200 && !this.largo; this.largo = ms > 1200; if (suelto) return false; /* uno solo es una carga; dos seguidos, que no puede con su alma */ this.l.push(ms); if ((this.t += ms) < 700 || this.l.length < (ms > 300 ? 2 : 4)) return false; const l = this.l.sort((x, y) => x - y); this.ms = l[l.length >> 1]; this.l = []; this.t = 0; if (this.calma > 0) { this.calma--; return false; }
    const { a, n } = this; this.decide(this.ms, meta); if (a === this.a && n === this.n) return false; this.calma = 1; try { localStorage.setItem(CLAVE, JSON.stringify({ q: this.quien, a: this.a, n: this.n })); } catch { /* almacenamiento lleno */ } return true;
  }
  decide(m, meta) {
    if (m > meta * 1.26) {
      this.bien = 0; if (++this.mal < 2) return; this.mal = 0; const corto = m > 25, mucho = m > meta * 2.4, ya = this.ya; this.ya = null;
      if (this.subio) { this.subio === 'a' ? this.tope = Math.max(.5, this.a - .05) : this.min = Math.min(MAX, this.n + 1); this.subio = null; }
      const inutil = ya && m > ya.m * .93; if (inutil) { this.a = ya.a; this.cpu = true; } /* con menos píxeles tarda lo mismo */
      if (!this.cpu && this.a > .7) { this.ya = { a: this.a, m }; this.a = Math.max(.7, this.a * Math.min(.93, Math.max(.7, Math.sqrt(meta / m)))); if (mucho && this.n < MAX) { this.n++; this.ya = null; } }
      else if (this.n < MAX && (corto || this.n < 2)) { this.n++; this.cpu = false; } else if (this.a > (corto ? .5 : .6)) this.a = Math.max(corto ? .5 : .6, this.a * .88);
    } else {
      this.mal = 0; this.ya = null; if (m > meta * 1.08) { this.bien = 0; return; } this.bien++;
      if (this.a < this.tope && this.bien >= 5) { this.a = Math.min(this.tope, this.a + .1); this.subio = 'a'; this.bien = 0; } else if (this.a >= this.tope && this.n > this.min && this.bien >= 30) { this.n--; this.subio = 'n'; this.bien = 0; } else if (this.bien >= 4) this.subio = null;
    }
  }
}
