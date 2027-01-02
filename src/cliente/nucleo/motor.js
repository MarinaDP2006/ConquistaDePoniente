// Motor de dibujo: un solo renderizador, calidad ajustable en vivo y pausa sensata.
import { reparte } from '../../efectos/lumbre.js';
import * as THREE from 'three';
import { Dibujante } from '../../babylon/dibujante.js';
import { ajustes, equipo, alCambiar } from './ajustes.js';
import { viento } from '../../personajes/taller.js';
import { racha } from '../../efectos/temporal.js';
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
const FINAL = { uniforms: { tDiffuse: { value: null }, sim: { value: new THREE.Matrix3() }, cor: { value: new THREE.Matrix3() }, on: { value: 0 }, vin: { value: 1 }, px: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;uniform mat3 sim,cor;uniform float on,vin;uniform vec2 px;varying vec2 u;const vec3 W=vec3(.3,.59,.11);/* alisa los escalones del pelo, las cuerdas y las almenas (FXAA): una sola lectura de más por esquina, al alcance de cualquier gráfica */vec3 alisa(){vec3 m=texture2D(tDiffuse,u).rgb;if(px.x==0.)return m;float M=dot(m,W),a=dot(texture2D(tDiffuse,u+vec2(-.5,-.5)*px).rgb,W),b=dot(texture2D(tDiffuse,u+vec2(.5,-.5)*px).rgb,W),c=dot(texture2D(tDiffuse,u+vec2(-.5,.5)*px).rgb,W),d=dot(texture2D(tDiffuse,u+vec2(.5,.5)*px).rgb,W),lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d)));if(hi-lo<max(.025,hi*.1))return m;vec2 D=vec2((c+d)-(a+b),(a+c)-(b+d));D=clamp(D/(min(abs(D.x),abs(D.y))+max((a+b+c+d)*.03,.008)),-8.,8.)*px;vec3 p=.5*(texture2D(tDiffuse,u+D*-.1667).rgb+texture2D(tDiffuse,u+D*.1667).rgb),q=p*.5+.25*(texture2D(tDiffuse,u-D*.5).rgb+texture2D(tDiffuse,u+D*.5).rgb);float l=dot(q,W);return l<lo||l>hi?p:q;}void main(){vec4 c=vec4(alisa(),1.);vec3 e=c.rgb-sim*c.rgb;c.rgb+=on*(cor*e);float lu=dot(c.rgb,vec3(.3,.59,.11));vec3 g=clamp(mix(vec3(lu),c.rgb,1.1)*mix(vec3(.9,1.,1.1),vec3(1.05,1.,.93),smoothstep(.08,.6,lu)),0.,1.);c.rgb=mix(c.rgb,mix(g,g*g*(3.-2.*g),.22)+vec3(.006,.01,.016),vin);vec2 q=u-.5;c.rgb*=1.-vin*.34*smoothstep(.12,.62,dot(q,q)*1.4);gl_FragColor=c;}' };
// El metal al sol brilla, pero no quema la imagen: los reflejos fuertes se comprimen.
/* La sombra se desvanece antes de acabarse: sin esto, el borde del mapa es una raya en el suelo. */
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/(float getShadow\([\s\S]*?)return mix\( 1\.0, shadow, shadowIntensity \);/g, '$1vec2 orilla = abs( shadowCoord.xy * 2. - 1. ); shadow = mix( shadow, 1., smoothstep( .8, .98, max( orilla.x, orilla.y ) ) ); return mix( 1.0, shadow, shadowIntensity );');
THREE.ShaderChunk.lights_fragment_end += '\n{ float br = max(reflectedLight.directSpecular.r, max(reflectedLight.directSpecular.g, reflectedLight.directSpecular.b)); reflectedLight.directSpecular /= 1. + 1.5 * br; }';
export class Motor {
  constructor(lienzo) {
    this.r = new Dibujante({ canvas: lienzo }); this.perfilAuto = detectaPerfil(this.r, g => { this.tarjeta = g; }); ajustes.perfilAuto = this.perfilAuto; this.ritmo = new Ritmo(this.tarjeta); if (!this.ritmo.sabe && this.perfilAuto === 'baja' && innerWidth * innerHeight * Math.min(1, devicePixelRatio) ** 2 > 1.2e6) this.ritmo.a = .85; /* la primera vez, una gráfica integrada no empieza a resolución entera: si le sobra, ya sube */ { const q = this.ritmo.n > 2 || (ajustes.calidad === 'auto' ? this.perfilAuto : ajustes.calidad) === 'baja' ? 2 : this.ritmo.n || this.perfilAuto !== 'alta' ? 4 : 8, tope = Math.min(q, this.r.capabilities.getMaxAnisotropy()); this.r.capabilities.getMaxAnisotropy = () => tope; } /* el filtrado del suelo era medio fotograma */ this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.info.autoReset = false; this.r.debug.checkShaderErrors = PRUEBA; /* preguntar por cada programa obliga al móvil a compilarlos de uno en uno */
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
  compon() { this.comp?.dispose(); const auto = ajustes.calidad === 'auto', perfil = auto ? this.perfilAuto : ajustes.calidad, n = this.frena ? this.ritmo.n : 0, tono = auto || ajustes.pos, pos = (auto ? perfil !== 'baja' : ajustes.pos) && n < 2, m = auto ? (perfil === 'baja' || n ? 0 : 2) /* en un equipo justo basta con alisar al final: las dos cosas juntas costaban un cuarto del fotograma */ : n ? 0 : ({ no: 0, msaa2: 2, msaa4: 4, msaa8: 8 }[ajustes.aa] ?? 0), t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Math.min(m, this.r.capabilities.maxSamples), depthTexture: pos ? new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) : null }); fx.nivel = !pos || perfil === 'baja' ? 'baja' : !n && (perfil === 'alta' || perfil === 'ultra') ? 'alta' : 'media'; fx.corto = n; this.acaba(t, pos, m, auto, tono); }
  /** El acabado con Babylon: resplandor del fuego, tono, alisado y color de las esquinas. */
  acaba(t, pos, m, auto, tono) {
    const r = this.r, d = ajustes.daltonismo, f = this.final ??= { uniforms: FINAL.uniforms }; f.uniforms.on.value = d === 'no' ? 0 : 1; if (d !== 'no') { f.uniforms.sim.value.set(...SIM[d]); f.uniforms.cor.value.set(...DALT[d]); } f.uniforms.vin.value = tono ? 1 : 0; this.alisa = auto || ajustes.aa !== 'no'; f.enabled = tono || this.alisa || d !== 'no';
    Object.assign(r.P.gusto, { bloom: pos, samples: Math.max(1, Math.min(m || 1, r.capabilities.maxSamples)), final: f.enabled ? { ...FINAL, uniforms: f.uniforms } : null }); const A = r.P.acabado; r.P.gusto.contacto = pos; this.bloom = pos ? { dispose() {} } : null; this.contacto = pos ? { a: A.a, b: A.b, sigue: (e, dt) => A.sigue(e, dt, this.cam), dispose() {} } : null; t.setSize(16, 16);
    this.comp = { renderTarget1: t, render: () => { r.setRenderTarget(null); r.render(this.paso.scene, this.cam); }, setSize() {}, setPixelRatio() {}, dispose: () => t.dispose() }; this.paso = { scene: this.paso?.scene ?? new THREE.Scene() }; this.mide();
  }
  aplica(k) { if (k === 'todo' || k === 'calidad') { const p = ['auto', 'personal'].includes(ajustes.calidad) ? this.perfilAuto : ajustes.calidad; fx.fino = p === 'baja' ? .62 : p === 'media' ? .8 : 1; } if (['todo', 'aa', 'pos', 'daltonismo', 'calidad'].includes(k)) this.compon(); if (['todo', 'escala', 'calidad'].includes(k)) this.mide(); this.r.toneMappingExposure = .9 * ajustes.brillo / 100; this.cam.fov = ajustes.fov; this.cam.far = 3400 * this.alcance / 100; this.cam.updateProjectionMatrix(); this.sombras(); }
  sombras(v = this.vista) { const s = v?.sol; if (!s) return; const n = ajustes.calidad === 'auto' ? ({ baja: 1024, media: 1536, alta: 2048 }[this.perfilAuto] ?? 1024) /* la sombra no se negocia: en un equipo justo se pinta menos veces y más cerca, pero está */ : ({ no: 0, media: 1536, alta: 2048, ultra: 4096 }[ajustes.sombras] ?? 1536); s.castShadow = n > 0; this.r.P.gusto.sombra = n; if (n && s.shadow.mapSize.x !== n) { s.shadow.mapSize.setScalar(n); s.shadow.map?.dispose(); s.shadow.map = null; } const f = v.escena.fog; if (f?.isFogExp2) { f.userData0 ??= f.density; f.density = f.userData0 * (100 / this.alcance) ** .7; } }
  mide() { const w = innerWidth, h = innerHeight, limite = ajustes.calidad === 'auto' ? ({ baja: MOVIL ? 1.25 : 1, media: MOVIL ? 1.5 : 1.35, alta: 1.75 }[this.perfilAuto] ?? 1.2) : 1.5, p = Math.min(devicePixelRatio, limite) * ajustes.escala / 100 * (this.frena ? this.ritmo.a : 1); this.r.setPixelRatio(p); this.r.setSize(w, h, false); this.comp?.setPixelRatio(p); this.comp?.setSize(w, h); this.final?.uniforms.px.value.set(this.alisa ? 1 / (w * p) : 0, 1 / (h * p)); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  pon(v) { this.vista = v; this.sombras(); }
  /** Encarga los programas de lo que ya está puesto y no espera: la tarjeta los compila mientras el juego sigue con otra cosa. */
  adelanta(v) { this.sombras(v); respira(v.escena); void this.r.alista(v.escena, this.cam); }
  /** Lo mismo a sorbos, mientras se juega. */
  adelantaPoco(v, cede) { this.sombras(v); respira(v.escena); return this.r.alista(v.escena, this.cam, cede); }
  /** Compila sin tirones antes de enseñar la escena y sube sus formas y texturas. `cede` devuelve el turno al juego; con `prisa()` se termina de una vez. */
  async prepara(v, poco) { try { this.sombras(v); respira(v.escena); v.escena.userData.cielo?.nubla(this.r, this.cam.position, true); return await this.r.alista(v.escena, this.cam, poco?.cede, poco?.prisa); } catch (e) { if (e?.sobra) throw e; console.warn('prepara', e); } finally { this.r.setRenderTarget(null); } }
  bucle(t) {
    requestAnimationFrame(this.bucle); const lim = +ajustes.fps; if (lim && t - this.ult < 1000 / lim - 1.5) return; const ms = t - this.ult; this.ult = t; if (!this.vista || document.hidden || ms > 1e6) return;
    const dt = Math.min(.05, ms / 1000); if (ms < 250) this.media += (ms - this.media) * .04; /* una carga no es lentitud */ this.fps = Math.round(1000 / this.media);
    if (!this.congela) { viento.value += dt * (.7 + .3 * racha.value); this.vista.avanza(dt, this.cam); }
    if (document.querySelector('.pantalla-mapa')) return; // el mapa lo tapa todo: debajo no se dibuja nada
    const e = this.paso.scene = this.vista.escena; this.r.info.reset(); respira(e); reparte(e, this.cam.position, viento.value); if (fx.nivel !== 'baja' || this.cta % 4 === 0) e.userData.cielo?.nubla(this.r, this.cam.position); if (this.contacto) this.contacto.sigue(ajustes.estela && !ajustes.reducir && !this.congela ? this.vista.estela : null, dt); e.userData.ventanal?.pinta(this.r, this.cam); e.userData.espejo?.pinta(this.r, this.cam); { const c = this.cta = (this.cta ?? 0) + 1, S = this.r.shadowMap, k = fx.nivel === 'alta' ? 1 : (fx.nivel === 'baja' ? 3 : 2) + fx.corto; /* si falta aire, la sombra se repinta menos veces, pero no se va */ S.autoUpdate = k < 2; if (k > 1 && c % k === 0) S.needsUpdate = true; } this.comp.render(dt);
    if (this.frena && !this.congela) { const n = this.ritmo.n; if (this.ritmo.cuadro(ms, lim ? 1000 / lim : 16.7)) this.ritmo.n === n ? this.mide() : this.aplica('pos'), fx.corto && ahorra(e); }
  }
  foto(w = 256, h = 144) { if (!this.vista) return null; this.vista.escena.userData.ventanal?.pinta(this.r, this.cam); this.comp.render(0); const c = document.createElement('canvas'); c.width = w; c.height = h; const s = this.r.domElement, k = Math.max(w / s.width, h / s.height), a = w / k, b = h / k; c.getContext('2d').drawImage(s, (s.width - a) / 2, (s.height - b) / 2, a, b, 0, 0, w, h); return c.toDataURL('image/jpeg', .72); }
}
