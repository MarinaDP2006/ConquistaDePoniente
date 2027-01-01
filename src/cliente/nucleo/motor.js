// Motor de dibujo: un solo renderizador, calidad ajustable en vivo y pausa sensata.
import { reparte } from '../../efectos/lumbre.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Contacto } from './contacto.js';
import { ajustes, equipo, alCambiar } from './ajustes.js';
import { viento } from '../../personajes/taller.js';
import { respira } from '../../efectos/aire.js';
import { fx } from '../../efectos/nivel.js';
import { MOVIL } from '../../mundo/recorte.js';
import { Ritmo } from './ritmo.js';
import { ahorra } from '../../mundo/paisaje.js';
const PRUEBA = new URLSearchParams(location.search).has('prueba');
const detectaPerfil = (renderer, di) => {
  const nav = navigator, memoria = nav.deviceMemory ?? 4, nucleos = nav.hardwareConcurrency ?? 4;
  let gpu = '';
  try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch { /* el navegador puede ocultar el modelo de GPU */ } di(gpu);
  const debil = /swiftshader|llvmpipe|mali-4|mali-t|adreno 3|adreno 4|powervr|intel\(r\) hd/i.test(gpu);
  const potente = /geforce rtx|radeon rx|arc a[357]|apple m[234]/i.test(gpu);
  // un teléfono: los de estos años van con efectos; el resto, sobrio y con más nitidez
  if (MOVIL) return !debil && memoria >= 6 && /adreno.*\b[78]\d\d|mali-g(6[1-9]\d|7[1-9]\d)|immortalis|xclipse/i.test(gpu) || /apple gpu/i.test(gpu) && nucleos >= 6 ? 'media' : 'baja';
  const junta = /intel(?!.*\barc\b)|radeon(\(tm\))? (r\d |vega \d+ )?graphics|vega \d+ graphics|\d\d\dm graphics|basic render/i.test(gpu); /* la gráfica que va dentro del procesador y comparte su memoria */
  if (debil || junta || memoria <= 3 || nucleos <= 4) return 'baja';
  if (potente && memoria >= 8 && nucleos >= 8) return 'alta';
  return 'media';
};
const DALT = { protanopia: [0, 0, 0, .7, 0, 0, .7, 0, 0], deuteranopia: [0, .7, 0, 0, 0, 0, 0, .7, 0], tritanopia: [0, 0, .7, 0, 0, .7, 0, 0, 0] }, SIM = { protanopia: [.567, .433, 0, .558, .442, 0, 0, .242, .758], deuteranopia: [.625, .375, 0, .7, .3, 0, 0, .3, .7], tritanopia: [.95, .05, 0, 0, .433, .567, 0, .475, .525] };
const FINAL = { uniforms: { tDiffuse: { value: null }, sim: { value: new THREE.Matrix3() }, cor: { value: new THREE.Matrix3() }, on: { value: 0 }, vin: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;uniform mat3 sim,cor;uniform float on,vin;varying vec2 u;void main(){vec4 c=texture2D(tDiffuse,u);vec3 e=c.rgb-sim*c.rgb;c.rgb+=on*(cor*e);float lu=dot(c.rgb,vec3(.3,.59,.11));vec3 g=clamp(mix(vec3(lu),c.rgb,1.1)*mix(vec3(.9,1.,1.1),vec3(1.05,1.,.93),smoothstep(.08,.6,lu)),0.,1.);c.rgb=mix(c.rgb,mix(g,g*g*(3.-2.*g),.22)+vec3(.006,.01,.016),vin);vec2 q=u-.5;c.rgb*=1.-vin*.34*smoothstep(.12,.62,dot(q,q)*1.4);gl_FragColor=c;}' };
// El metal al sol brilla, pero no quema la imagen: los reflejos fuertes se comprimen.
THREE.ShaderChunk.lights_fragment_end += '\n{ float br = max(reflectedLight.directSpecular.r, max(reflectedLight.directSpecular.g, reflectedLight.directSpecular.b)); reflectedLight.directSpecular /= 1. + 1.5 * br; }';
/** Deja el lienzo opaco sin tocar el color. Los bordes del pelo se dibujan medio transparentes y, sin suavizado, la página los mezclaba con el fondo: motas blancas o negras. */
const FC = new THREE.Color(), opaco = r => { const gl = r.getContext(), k = r.state.buffers.color; r.setRenderTarget(null); k.setMask(true); k.setClear(0, 0, 0, 1); gl.colorMask(false, false, false, true); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true); r.setClearColor(r.getClearColor(FC), r.getClearAlpha()); };
export class Motor {
  constructor(lienzo) {
    this.r = new THREE.WebGLRenderer({ canvas: lienzo, powerPreference: 'high-performance', antialias: false, preserveDrawingBuffer: false }); this.perfilAuto = detectaPerfil(this.r, g => { this.tarjeta = g; }); ajustes.perfilAuto = this.perfilAuto; this.ritmo = new Ritmo(this.tarjeta); if (!this.ritmo.sabe && this.perfilAuto === 'baja' && innerWidth * innerHeight * Math.min(1, devicePixelRatio) ** 2 > 1.2e6) this.ritmo.a = .85; /* la primera vez, una gráfica integrada no empieza a resolución entera: si le sobra, ya sube */ { const q = this.ritmo.n > 2 || (ajustes.calidad === 'auto' ? this.perfilAuto : ajustes.calidad) === 'baja' ? 2 : this.ritmo.n || this.perfilAuto !== 'alta' ? 4 : 8, tope = Math.min(q, this.r.capabilities.getMaxAnisotropy()); this.r.capabilities.getMaxAnisotropy = () => tope; } /* el filtrado del suelo era medio fotograma */ this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.info.autoReset = false; this.r.debug.checkShaderErrors = PRUEBA; /* preguntar por cada programa obliga al móvil a compilarlos de uno en uno */
    this.cam = new THREE.PerspectiveCamera(60, 1, .1, 4000); this.vista = null; this.media = 16; this.fps = 0; this.congela = false; this.ult = 0; this.vibra = 0;
    lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); this.congela = true; this.alPerder?.(); }); addEventListener('resize', () => this.mide()); alCambiar(k => this.aplica(k)); equipo.linea = () => this.cuenta(); this.aplica('todo'); this.bucle = this.bucle.bind(this); requestAnimationFrame(this.bucle);
  }
  /** Con qué dibuja este equipo y a cuánto va: se enseña en los ajustes, para poder contarlo. */
  cuenta() { const g = (/ANGLE \([^,]+, (.+?)(?: \(0x\w+\))?(?: Direct3D| OpenGL|,|\))/.exec(this.tarjeta)?.[1] ?? this.tarjeta) || '?', c = this.r.domElement; return this.sinTarjeta ? 'El juego está dibujando sin tarjeta gráfica, y así no puede ir fluido. Activa la aceleración por hardware del navegador o actualiza el controlador de tu tarjeta.' : `Tarjeta gráfica: ${g}. Dibuja a ${c.width} × ${c.height} y va a ${Math.round(1000 / Math.max(1, this.ritmo.ms))} imágenes por segundo.`; }
  /** Nadie dibuja por hardware: el navegador lo está haciendo con el procesador. */
  get sinTarjeta() { return /swiftshader|llvmpipe|basic render/i.test(this.tarjeta); }
  /** A partir de cuántos metros la gente va en su versión ligera; 0, nunca. */
  get cercania() { const p = ['auto', 'personal'].includes(ajustes.calidad) ? this.perfilAuto : ajustes.calidad, n = this.ritmo.n; return p === 'baja' || n > 1 ? 11 : p === 'media' || n ? 18 : 0; }
  /** Hasta dónde se ve, en tanto por ciento. */
  get alcance() { return ajustes.distancia * (fx.corto > 2 ? .6 : fx.corto > 1 ? .8 : 1); }
  /** ¿Manda el freno? En las pruebas, con la calidad puesta a mano, no: tienen que ver lo que piden. */
  get frena() { return ajustes.fluido && (ajustes.calidad === 'auto' || !PRUEBA || new URLSearchParams(location.search).has('freno')); }
  compon() { this.comp?.dispose(); this.bloom?.dispose(); this.contacto?.dispose(); const auto = ajustes.calidad === 'auto', perfil = auto ? this.perfilAuto : ajustes.calidad, n = this.frena ? this.ritmo.n : 0, tono = auto ? perfil !== 'baja' : ajustes.pos, pos = tono && n < 2, m = n ? 0 : auto ? (perfil === 'alta' ? 2 : 0) : ({ no: 0, msaa2: 2, msaa4: 4, msaa8: 8 }[ajustes.aa] ?? 0), t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Math.min(m, this.r.capabilities.maxSamples), depthTexture: pos ? new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) : null }); fx.nivel = !pos || perfil === 'baja' ? 'baja' : !n && (perfil === 'alta' || perfil === 'ultra') ? 'alta' : 'media'; fx.corto = n; this.comp = new EffectComposer(this.r, t); { const C = this.comp, R = C.render; C.render = dt => { R.call(C, dt); if (C.renderToScreen) opaco(this.r); }; } this.paso = new RenderPass(new THREE.Scene(), this.cam); this.comp.addPass(this.paso); if (pos) { this.contacto = new Contacto(this.cam); this.comp.addPass(this.contacto); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .24, .5, 1.25); this.comp.addPass(this.bloom); } else this.bloom = this.contacto = null; this.comp.addPass(new OutputPass()); const f = this.final = new ShaderPass(FINAL); this.comp.addPass(f); const d = ajustes.daltonismo; f.uniforms.on.value = d === 'no' ? 0 : 1; if (d !== 'no') { f.uniforms.sim.value.set(...SIM[d]); f.uniforms.cor.value.set(...DALT[d]); } f.uniforms.vin.value = tono ? 1 : 0; f.enabled = tono || d !== 'no'; this.mide(); }
  aplica(k) { if (k === 'todo' || k === 'calidad') { const p = ['auto', 'personal'].includes(ajustes.calidad) ? this.perfilAuto : ajustes.calidad; fx.fino = p === 'baja' ? .62 : p === 'media' ? .8 : 1; } if (['todo', 'aa', 'pos', 'daltonismo', 'calidad'].includes(k)) this.compon(); if (['todo', 'escala', 'calidad'].includes(k)) this.mide(); this.r.toneMappingExposure = .9 * ajustes.brillo / 100; this.cam.fov = ajustes.fov; this.cam.far = 3400 * this.alcance / 100; this.cam.updateProjectionMatrix(); this.sombras(); }
  sombras(v = this.vista) { const s = v?.sol; if (!s) return; const n = ajustes.calidad === 'auto' ? ({ baja: 0, media: 1024, alta: 2048 }[this.perfilAuto] ?? 1024) : ({ no: 0, media: 1536, alta: 2048, ultra: 4096 }[ajustes.sombras] ?? 1536); s.castShadow = n > 0; s.shadow.intensity = fx.corto > 2 ? 0 : 1; /* sin quitarla: quitarla obliga a compilar otra vez todos los materiales, y eso es un parón */ if (n && s.shadow.mapSize.x !== n) { s.shadow.mapSize.setScalar(n); s.shadow.map?.dispose(); s.shadow.map = null; } const f = v.escena.fog; if (f?.isFogExp2) { f.userData0 ??= f.density; f.density = f.userData0 * (100 / this.alcance) ** .7; } }
  mide() { const w = innerWidth, h = innerHeight, limite = ajustes.calidad === 'auto' ? ({ baja: MOVIL ? 1.25 : 1, media: MOVIL ? 1.5 : 1.35, alta: 1.75 }[this.perfilAuto] ?? 1.2) : 1.5, p = Math.min(devicePixelRatio, limite) * ajustes.escala / 100 * (this.frena ? this.ritmo.a : 1); this.r.setPixelRatio(p); this.r.setSize(w, h, false); this.comp?.setPixelRatio(p); this.comp?.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  pon(v) { this.vista = v; this.sombras(); }
  /** Encarga los programas de lo que ya está puesto y no espera: la tarjeta los compila mientras la página sigue con otra cosa. */
  adelanta(v) { try { this.sombras(v); respira(v.escena); this.r.setRenderTarget(this.comp.renderTarget1); this.r.compile(v.escena, this.cam); } catch { /* ya se hará en `prepara` */ } finally { this.r.setRenderTarget(null); } }
  /** Lo mismo a sorbos, y sin volver hasta que la tarjeta ha digerido lo que tenía en cola: si no, el atasco lo paga el primer rato de vuelo. */
  async adelantaPoco(v, cede) {
    const r = this.r, l = []; this.sombras(v); respira(v.escena); v.escena.traverse(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) l.push(o); });
    for (const o of l) { r.setRenderTarget(this.comp.renderTarget1); try { r.compile(o, this.cam, v.escena); } catch { /* ya se hará al dibujar */ } finally { r.setRenderTarget(null); } await cede(); }
    const g = r.getContext(), f = g.fenceSync?.(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!f) return; g.flush(); for (let i = 0; i < 200 && g.getSyncParameter(f, g.SYNC_STATUS) !== g.SIGNALED; i++) await new Promise(q => setTimeout(q, 15)); g.deleteSync(f);
  }
  /** Compila sin tirones antes de enseñar la escena: con el lienzo del compositor puesto, que es donde se dibuja. Para la pantalla, o con otras sombras, saldrían otros programas y habría que compilar todo otra vez. El primer dibujo, el que sube las texturas, también se hace aquí, sin enseñarlo. */
  async prepara(v, poco) { try { if (poco) return await this.preparaPoco(v, poco.cede, poco.prisa); this.sombras(v); respira(v.escena); v.escena.userData.cielo?.nubla(this.r, this.cam.position, true); this.r.setRenderTarget(this.comp.renderTarget1); const lista = this.r.compileAsync(v.escena, this.cam); this.r.setRenderTarget(null); await Promise.race([lista, new Promise(r => setTimeout(r, 6000))]); this.r.setRenderTarget(this.comp.renderTarget1); this.r.render(v.escena, this.cam); }  catch (e) { if (e?.sobra) throw e; /* se compilará al dibujar */ } finally { this.r.setRenderTarget(null); } }
  /** Con el telón bajado: dibuja una vez todo lo que hay, también lo que queda fuera de cuadro o escondido. Si no, sus texturas y sus formas se suben a la tarjeta al aparecer, y eso es un parón en mitad de la partida. */
  estrena(v) {
    if (this.sinTarjeta) return; /* sin tarjeta no hay a dónde subir nada */ const rt = this.comp.renderTarget1, vp = rt.viewport.clone(), r = this.r, l = [], luz = o => { let hay = false; o.traverse(q => { hay ||= q.isLight; }); return hay; }; const lod = []; v.escena.traverse(o => { if (o.isLOD && o.autoUpdate) { lod.push(o); o.autoUpdate = false; } if (o.isLight || o.isCamera || o === v.escena) return; const ve = o.visible, pinta = o.isMesh || o.isPoints || o.isLine || o.isSprite; if (ve && !pinta || !ve && luz(o)) return; l.push([o, ve, o.frustumCulled, o.layers.mask]); });
    for (const [o] of l) { o.visible = true; o.frustumCulled = false; if (!o.layers.mask) o.layers.mask = 1; } const ya = r.autoClear; try { rt.viewport.set(0, 0, 16, 16); /* en un sello de correos: lo que cuenta es que pase todo, no cómo queda */ r.setRenderTarget(rt); r.autoClear = true; r.render(v.escena, this.cam); } catch (e) { console.warn('estreno', e); } finally { rt.viewport.copy(vp); r.autoClear = ya; r.setRenderTarget(null); for (const o of lod) o.autoUpdate = true; for (const [o, a, b, c] of l) { o.visible = a; o.frustumCulled = b; o.layers.mask = c; } }
  }
  /** Lo mismo, pero a sorbos: se hace mientras se juega, y una escena entera de golpe deja la imagen quieta un par de segundos. `cede` devuelve el turno al juego; con `prisa()` se termina de una vez. */
  async preparaPoco(v, cede, prisa) {
    const r = this.r, l = [], dentro = f => { r.setRenderTarget(this.comp.renderTarget1); try { f(); } finally { r.setRenderTarget(null); } }, sorbe = async f => { for (let i = 0; i < l.length;) { const t = performance.now(); dentro(() => { do f(l[i++]); while (i < l.length && (prisa() || performance.now() - t < 6)); }); await cede(); } };
    this.sombras(v); respira(v.escena); dentro(() => v.escena.userData.cielo?.nubla(r, this.cam.position, true)); v.escena.traverse(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) l.push(o); }); /* también lo que aún no se ve: el suelo de cerca y sus árboles salen ya volando */ const listos = [];
    await sorbe(o => listos.push(r.compileAsync(o, this.cam, v.escena))); await Promise.race([Promise.all(listos), new Promise(q => setTimeout(q, 6000))]);
    const capas = l.map(o => o.layers.mask); for (const o of l) o.layers.mask = 0; try { let i = 0; await sorbe(o => { o.layers.mask = capas[i++]; r.render(v.escena, this.cam); o.layers.mask = 0; }); } finally { l.forEach((o, i) => { o.layers.mask = capas[i]; }); }
  }
  bucle(t) {
    requestAnimationFrame(this.bucle); const lim = +ajustes.fps; if (lim && t - this.ult < 1000 / lim - 1.5) return; const ms = t - this.ult; this.ult = t; if (!this.vista || document.hidden || ms > 1e6) return;
    const dt = Math.min(.05, ms / 1000); if (ms < 250) this.media += (ms - this.media) * .04; /* una carga no es lentitud */ this.fps = Math.round(1000 / this.media);
    if (!this.congela) { viento.value += dt; this.vista.avanza(dt, this.cam); }
    if (document.querySelector('.pantalla-mapa')) return; // el mapa lo tapa todo: debajo no se dibuja nada
    const e = this.paso.scene = this.vista.escena; this.r.info.reset(); respira(e); reparte(e, this.cam.position, viento.value); if (fx.nivel !== 'baja' || this.cta % 4 === 0) e.userData.cielo?.nubla(this.r, this.cam.position); if (this.contacto) this.contacto.sigue(ajustes.estela && !ajustes.reducir && !this.congela ? this.vista.estela : null, dt); e.userData.ventanal?.pinta(this.r, this.cam); e.userData.espejo?.pinta(this.r, this.cam); { const c = this.cta = (this.cta ?? 0) + 1, S = this.r.shadowMap, k = fx.nivel === 'alta' ? 1 : 2 + fx.corto; S.autoUpdate = k < 2; if (k > 1 && fx.corto < 3 && c % k === 0) S.needsUpdate = true; } this.comp.render(dt);
    if (this.frena && !this.congela) { const n = this.ritmo.n; if (this.ritmo.cuadro(ms, lim ? 1000 / lim : 16.7)) this.ritmo.n === n ? this.mide() : this.aplica('pos'), fx.corto && ahorra(e); }
  }
  foto(w = 256, h = 144) { if (!this.vista) return null; this.vista.escena.userData.ventanal?.pinta(this.r, this.cam); this.comp.render(0); const c = document.createElement('canvas'); c.width = w; c.height = h; const s = this.r.domElement, k = Math.max(w / s.width, h / s.height), a = w / k, b = h / k; c.getContext('2d').drawImage(s, (s.width - a) / 2, (s.height - b) / 2, a, b, 0, 0, w, h); return c.toDataURL('image/jpeg', .72); }
}
