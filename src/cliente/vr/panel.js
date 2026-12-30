// La pantalla flotante: enseña los menús de verdad y convierte el rayo del mando en ratón. Quien escucha los clics es la página de siempre.
import * as THREE from 'three';
import { calca, tramos, pesoCalco } from './calco.js'; import { abreTeclado } from './teclado.js'; import { son } from '../nucleo/audio.js'; import { abre, boton, cierra, h } from '../pantallas/ui.js';
const V = new THREE.Vector3(), O = new THREE.Vector3(), D = new THREE.Vector3(), M = new THREE.Matrix4();
export class Panel {
  constructor() {
    const c = this.c = document.createElement('canvas'); c.width = c.height = 4; this.g = c.getContext('2d'); this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.generateMipmaps = false; this.t.minFilter = THREE.LinearFilter;
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.t, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.m.renderOrder = 9000; this.m.frustumCulled = false; this.m.visible = false;
    this.luz = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe9b8', transparent: true, opacity: .16, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.luz.renderOrder = 9001; this.luz.visible = false; this.m.add(this.luz);
    this.punta = new THREE.Mesh(new THREE.CircleGeometry(.5, 20), new THREE.MeshBasicMaterial({ color: '#fff6dc', transparent: true, opacity: .95, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.punta.renderOrder = 9002; this.punta.visible = false; this.m.add(this.punta);
    this.sucio = true; this.obra = false; this.cada = 0; this.bajo = null; this.x = this.y = 0; this.aprieta = null; this.quita = '.hud,.hud-vuelo,.avisos,.fundido,.vr-entrada'; this.veces = 0;
    this.vigia = new MutationObserver(l => { if (l.some(m => !(m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest('.hud,.hud-vuelo'))) this.sucio = true; }); this.vigia.observe(document.getElementById('ui'), { subtree: true, childList: true, attributes: true, characterData: true }); this.vigia.observe(document.documentElement, { attributes: true });
    for (const t of ['input', 'change', 'scroll', 'load']) addEventListener(t, () => { this.sucio = true; }, true);
  }
  /** Ancho y alto en metros del rectángulo que ocupa la pantalla. */
  talla(ancho) { /* una ventana alta y estrecha no puede dar un menú más alto que la vista */ this.ancho = Math.min(ancho, 1.62 * innerWidth / innerHeight); this.alto = ancho * innerHeight / innerWidth; this.m.scale.set(this.ancho, this.alto, 1); }
  async pinta(ahora) {
    if (this.obra || !this.m.visible || ahora < this.cada) return; const hayLienzo = !!document.querySelector('#ui .mapa-lienzo'); if (!this.sucio && !(hayLienzo && ahora > this.cada + 260)) return; this.obra = true; this.sucio = false;
    const w = innerWidth, h = innerHeight, e = Math.min(2, 1720 / w), W = Math.round(w * e), H = Math.round(h * e), t0 = performance.now();
    if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; this.t.dispose(); }
    try { if (await calca(this.g, w, h, e, this.quita)) { this.t.needsUpdate = true; this.veces++; } this.listo = true; } catch (x) { console.error(x); } finally { this.obra = false; const dt = performance.now() - t0; this.tarda = dt; this.tramos = { ...tramos, peso: pesoCalco() }; this.cada = performance.now() + Math.max(110, dt * 2); }
  }
  /** Dónde corta el rayo la pantalla: píxeles de la página y distancia, o nada. */
  corta(o, d) { M.copy(this.m.matrixWorld).invert(); O.copy(o).applyMatrix4(M); D.copy(d).transformDirection(M); V.copy(d).add(o).applyMatrix4(M).sub(O); if (Math.abs(V.z) < 1e-6) return null; const k = -O.z / V.z; if (k <= 0) return null; const x = O.x + V.x * k, y = O.y + V.y * k; return Math.abs(x) > .5 || Math.abs(y) > .5 ? null : { x: (x + .5) * innerWidth, y: (.5 - y) * innerHeight, u: x, v: y, d: k }; }
  manda(n, e, x = {}) { const T = n.startsWith('pointer') ? PointerEvent : MouseEvent; return e.dispatchEvent(new T(n, { bubbles: !/enter|leave/.test(n), cancelable: true, composed: true, clientX: this.x, clientY: this.y, screenX: this.x, screenY: this.y, pointerType: 'mouse', pointerId: 1, isPrimary: true, view: window, ...x })); }
  linaje(e) { const l = []; for (; e; e = e.parentElement) l.push(e); return l; }
  apunta(p) {
    this.punta.visible = !!p; if (!p) { if (this.bajo && !this.aprieta) { for (const n of this.linaje(this.bajo)) { this.manda('pointerleave', n); this.manda('mouseleave', n); } this.bajo = null; } this.luz.visible = false; return; }
    this.punta.position.set(p.u, p.v, .001); this.punta.scale.set(.014 / this.ancho, .014 / this.alto, 1); const quieto = Math.abs(p.x - this.x) < .4 && Math.abs(p.y - this.y) < .4; this.x = p.x; this.y = p.y; if (this.regla) return this.desliza(); const e = document.elementFromPoint(p.x, p.y) ?? document.body;
    if (e !== this.bajo) { const a = this.linaje(this.bajo), b = this.linaje(e); for (const n of a) if (!b.includes(n)) { this.manda('pointerleave', n); this.manda('mouseleave', n); } for (const n of b.reverse()) if (!a.includes(n)) { this.manda('pointerenter', n); this.manda('mouseenter', n); } this.manda('mouseover', e); this.bajo = e; }
    if (!quieto) { this.manda('pointermove', e, { buttons: this.aprieta ? 1 : 0 }); this.manda('mousemove', e); } this.alumbra(e);
  }
  sirve(e) { return e?.closest?.('button,input,select,textarea,summary,label,a[href],[tabindex="0"],.nodo'); }
  alumbra(e) { const b = this.sirve(e), r = b && b.getAttribute('aria-disabled') !== 'true' && !b.disabled ? b.getBoundingClientRect() : null; if (this.luz.visible = !!r) { this.luz.position.set((r.left + r.width / 2) / innerWidth - .5, .5 - (r.top + r.height / 2) / innerHeight, .0005); this.luz.scale.set(r.width / innerWidth, r.height / innerHeight, 1); } }
  desliza() { const e = this.regla, r = e.getBoundingClientRect(), a = +e.min || 0, b = e.max === '' ? 100 : +e.max, p = +e.step || 1, v = Math.min(b, Math.max(a, a + Math.round((this.x - r.left) / r.width * (b - a) / p) * p)); if (+e.value !== v) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } }
  baja() { const e = this.bajo; if (!e || this.aprieta) return; this.aprieta = e; this.manda('pointerdown', e, { button: 0, buttons: 1 }); this.manda('mousedown', e, { button: 0, buttons: 1 }); const s = this.sirve(e); if (s?.tagName === 'INPUT' && s.type === 'range') { this.regla = s; this.desliza(); } else s?.focus?.({ preventScroll: true }); }
  sube() {
    const a = this.aprieta; if (!a) return; this.aprieta = null; const e = this.bajo ?? document.body; this.manda('pointerup', e, { button: 0 }); this.manda('mouseup', e, { button: 0 }); if (this.regla) { this.regla.dispatchEvent(new Event('change', { bubbles: true })); this.regla = null; return; } const s = this.sirve(a), t = this.sirve(e); if (s !== t) return; if (!s) { if (a === e) this.manda('click', e); return; }
    if (s.tagName === 'SELECT') { this.escoge(s); return; }
    if (s.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit'].includes(s.type)) { abreTeclado(s); return; } s.click();
  }
  /** Una lista desplegable no se puede dibujar aquí: sus opciones salen como botones grandes. */
  escoge(s) { son.pulsa(); let p; const t = s.labels?.[0]?.firstChild?.textContent ?? ''; p = abre(h('div.velo.centro', { role: 'dialog', 'aria-modal': 'true', 'aria-label': t }, h('div.panel.vr-lista', {}, h('h2', {}, t), ...[...s.options].filter(o => !o.disabled).map(o => boton(o.textContent, () => { cierra(p); s.value = o.value; for (const n of ['input', 'change']) s.dispatchEvent(new Event(n, { bubbles: true })); }, { clase: o.selected ? 'boton.fuerte' : 'boton', 'aria-pressed': String(o.selected), 'data-foco': o.selected || null }))))); }
  /** La palanca hace de rueda: acerca el mapa o corre la lista que haya debajo. */
  rueda(k) { const e = this.bajo ?? document.elementFromPoint(innerWidth / 2, innerHeight / 2); if (!e) return; if (!e.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: this.x, clientY: this.y, deltaY: k }))) return; for (let n = e; n && n !== document.body; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(n).overflowY)) { n.scrollTop += k; this.sucio = true; return; } }
}
