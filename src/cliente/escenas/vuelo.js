// Vista global de vuelo: cámara de seguimiento, entrada y aterrizaje en nodos con zona jugable.
import * as THREE from 'three';
import { pulsada, raton, touchAxes } from '../nucleo/entrada.js';
import { ajustes } from '../nucleo/ajustes.js';
import { Persona } from '../../personajes/persona.js';
import { Fuego } from '../../dragones/dragon.js';
import { ensilla, sienta, trepa, aferra, vistaTrepa } from '../../dragones/companero.js';
import { MundoVolable } from '../../mapa/mundo-volable.js';
import { altura } from '../../efectos/oleaje.js'; import { sumerge } from '../../efectos/temporal.js'; import { brazada, bajoAgua, HACE_PIE } from '../../mundo/nado.js'; import { Peces } from '../../mundo/peces.js'; import { Muro, enMuro } from '../../mapa/muro.js'; import { terrainHeightAtWorld, repartoBosques, enLago, aguaEnMundo } from '../../mapa/mundo-terreno.js';
import { NODOS } from '../../mapa/geografia.js';
import { LUGARES } from '../../mundo/lugares.js';
import { materia } from '../nucleo/texturas.js';
import { Polvo } from '../../dragones/polvo.js';
import { situa, son } from '../nucleo/audio.js';
import { Cielo, CIELOS, mar, fondo } from '../../mundo/paisaje.js'; import { Jornada, horas, tiempo, cae } from '../../efectos/jornada.js';
import { SueloCercano } from '../../mapa/suelo-cercano.js';
import { Arbolado } from '../../mapa/arbolado.js';
import { Rocas } from '../../mapa/rocas.js';
import { Cascadas } from '../../mapa/cascadas.js'; import { Desfiladero } from '../../mapa/desfiladero.js'; import { orilla } from '../../mapa/canon.js'; import { MarNubes } from '../../mapa/mar-nubes.js'; import { copos } from '../../mundo/paisaje.js'; import { Pradera } from '../../mapa/pradera.js'; import { viento } from '../../personajes/taller.js'; import { Campina, campos, GLSL_CAMPOS } from '../../mapa/campina.js';
import { VidaMundo, perfil } from '../../mapa/vida-mundo.js';
import { Frentes } from '../../mapa/frentes.js'; import { Caricia, ofrece } from '../../dragones/caricia.js';
import { DRAGONES, CANIBAL, Dragon, talla } from '../../dragones/dragon.js';
import { mapToWorld, worldToMap } from '../../mapa/mundo-vuelo.js';
import { Trajin } from '../../mapa/trajin.js'; import { hueco } from '../../dragones/claro.js'; import { Punta } from '../../dragones/punteria.js'; import { Canibal, nido } from '../../mapa/canibal.js'; import { mimado } from '../../mapa/nido.js';
import { Escolta } from '../../mundo/acompana.js';
import { debeLlevarEscolta } from '../../mundo/escolta.js';
import { FICHAS } from '../../personajes/fichas.js';
import { Corcel, criado } from '../../mundo/corcel.js';
import { Velero } from '../../mundo/velero.js'; import { Refriega } from '../../mapa/refriega.js'; import { semilla } from '../../personajes/multitud.js'; import { remos, estela } from '../../mundo/naves.js';
import { CASAS } from '../datos/casas.js';
import '../estilos/vuelo.css';

const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;
/** Tierra vista desde el aire: manchas de campo a varias escalas y roca en las laderas, sobre el color de cada región. */
function vistePais(m) {
  const S = materia('hierba'), R = materia('roca'), A = materia('arena'), G = materia('gravera');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tS: { value: S.map }, tR: { value: R.map }, nS: { value: S.normalMap }, nR: { value: R.normalMap }, tA: { value: A.map }, tG: { value: G.map }, ald: campos.ald, umbral: campos.umbral, uT: viento });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPa,vNa;varying vec2 mu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPa=position;mu=(modelMatrix*vec4(position,1.)).xz;vNa=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPa,vNa;uniform sampler2D tS,tR,nS,nR,tA,tG;uniform float uT;float pe,rio;' + GLSL_CAMPOS).replace('#include <color_fragment>', `#include <color_fragment>
      rio=smoothstep(1.4,2.4,diffuseColor.b/max(diffuseColor.r,.001));vec2 q=vPa.xz;float g0=texture2D(tS,q*.0002,4.).g*1.4-.4*.3,g1=mix(texture2D(tS,q.yx*.0013+.3,4.).g,texture2D(tG,q*.0021,3.).g,.4),g2=texture2D(tS,q*.011,2.).g,lejos=smoothstep(200.,2600.,length(vViewPosition));
      // cada tierra con su grano: arena en Dorne, gravera en Rocadragón, pasto en lo demás
      float are=smoothstep(.2,.27,diffuseColor.r-diffuseColor.b)*smoothstep(.17,.23,diffuseColor.b/diffuseColor.r),gra=(1.-are)*(1.-smoothstep(.075,.1,dot(diffuseColor.rgb,vec3(.33))));vec3 g3=mix(mix(texture2D(tS,q*.07).rgb,texture2D(tA,q*.045).rgb,are),texture2D(tG,q*.06).rgb,gra);g2=mix(g2,mix(texture2D(tG,q*.013).g,texture2D(tA,q*.009).g,are),max(are,gra));
      diffuseColor.rgb=labra(diffuseColor.rgb,smoothstep(.93,.975,normalize(vNa).y)*smoothstep(-2.,2.,vPa.y));
      float cerca=mix(dot(g3,vec3(.33)),g2,lejos),med=dot(texture2D(tS,q*.0007,8.).rgb,vec3(.33));
      diffuseColor.rgb*=clamp(1.+(g0-med)*1.5+(g1-med)*1.7+(cerca-med)*1.5,.45,1.7);
      vec3 ro=texture2D(tR,q*.0045).rgb*mix(.7,1.3,texture2D(tR,q*.0006).g)*1.7;pe=smoothstep(.02,.16,1.-normalize(vNa).y+(g1-med)*.16+(vn(mu*.03)-.5)*.05);diffuseColor.rgb=mix(diffuseColor.rgb,ro*mix(vec3(.5),diffuseColor.rgb,.35),pe);
      // el río corre de verdad: agua turquesa, con espuma en la orilla
      pe*=1.-rio;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.12,.125)*(.75+.6*vn(mu*.05)),rio);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.78,.76),(1.-lejos)*rio*(1.-rio)*3.*smoothstep(.42,.75,vn(mu*.5+uT*.35)*.6+vn(mu*1.3-uT*.5)*.4));`)
      // material físico: grano en la normal, roca más lisa que el pasto, arena mojada junto al agua y nieve con brillo
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float moja=1.-smoothstep(-3.6,-.6,vPa.y),niv=smoothstep(.55,.8,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));roughnessFactor=mix(mix(.97,.74,pe*(.5+.5*g2)),.6,niv);roughnessFactor=mix(roughnessFactor,.28,moja);roughnessFactor=mix(roughnessFactor,.1,rio);diffuseColor.rgb*=mix(1.,.62,moja);`)
      .replace('#include <normal_fragment_maps>', `{vec3 nw=normalize(vNa);vec2 a=(texture2D(nS,q*.07).xy-.5)*(1.-pe)*1.3*(1.-lejos)+(texture2D(nS,q*.011).xy-.5)*(1.-pe)*.7;vec3 w=pow(abs(nw),vec3(4.));w/=w.x+w.y+w.z;vec2 b=(texture2D(nR,vPa.zy*.02).xy-.5)*w.x+(texture2D(nR,q*.02).xy-.5)*w.y+(texture2D(nR,vPa.xy*.02).xy-.5)*w.z,b2=texture2D(nR,q*.0045).xy-.5;a+=pe*(b*2.+b2*1.6);a=mix(a,(texture2D(nS,q*.045+uT*.021).xy+texture2D(nS,q.yx*.031-uT*.016).xy-1.)*.5,rio);nw=normalize(mix(nw,vec3(0.,1.,0.),rio));normal=normalize((viewMatrix*vec4(normalize(nw+vec3(a.x,0.,-a.y)),0.)).xyz);}`);
    // de lado el agua devuelve el cielo; que siga teniendo su color
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=mix(vec3(1.),vec3(.4,.68,.8),rio);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'pais'; m.needsUpdate = true;
}
/** Inclinación de la vista con la que se vuela nivelado, y a qué parte de su velocidad se deja llevar el dragón cuando nadie manda. */
const NIVEL = .34, CRUCERO = .22;
/** Lo gordo del mundo, hecho antes y a ratos: el dragón, el reparto de los bosques y la guarida. Devuelve la montura ya en carne. */
export async function dispone(id, cede) { await talla(id, .8, cede); repartoBosques(); await cede(); nido(); await cede(); const d = new Dragon(id, { detalle: .8 }); await cede(); return d; }
export class VistaVuelo {
  /** `desde`: de dónde sale, en metros del mundo ({ x, y, z, rumbo, vel }). El personaje elegido lleva las riendas aunque no sea el jinete canónico del dragón. */
  constructor({ estado, dragonId, viajeroId = null, riderId = DRAGONES[dragonId].jinete, render, cielo = 'oro', desde = null, jinetea = null, dragon = null }) {
    this.estado = estado;
    this.escena = new THREE.Scene();
    this.escena.name = 'Poniente_Mundo_Global';
    // El mismo cielo que en tierra: sol, nubes y la luz del aire sobre las escamas.
    this.cielo = new Cielo(cielo); this.cielo.pon(this.escena, render); this.sol = this.cielo.sol;
    this.escena.fog = new THREE.Fog(new THREE.Color(this.cielo.c.bajo).lerp(new THREE.Color(this.cielo.c.medio), .35), 3500, 30000); this.cielo.respira(this.escena, { alto: 2600, base: -4, fuerza: .2, lejos: 17000 }); this.jornada = new Jornada(this.cielo, this.escena, { bioma: 'volcan' }); this.jornada.avanza(0, horas(estado), true);
    const terrainSegments = ajustes.calidad === 'auto' ? ({ baja: 24, media: 40, alta: 56 }[ajustes.perfilAuto] ?? 32) : ({ baja: 24, media: 40, alta: 56, ultra: 64, personal: 40 })[ajustes.calidad] ?? 40;
    this.mundo = new MundoVolable({ scene: this.escena, dragonId, riderId, startLocation: estado.zona, streamRadius: 2, terrainSegments, dragon });
    if (desde) this.coloca(desde);
    vistePais(this.mundo.streamer.material); const st = this.mundo.streamer; this.suelo = new SueloCercano(this.escena, st.material, { fino: { baja: 16, media: 10.6667 }[perfil()] ?? 8, vias: [st.roads.userData.sharedMaterial], aguas: st.hydrography.userData.sharedMaterial }); { const l = this.lago = st.hydrography.userData.lago; l.normalMap = materia('nieve').normalMap.clone(); l.normalMap.needsUpdate = true; l.normalScale.set(.5, .5); }
    { const v = perfil(), q = ajustes.calidad === 'auto' ? v : ajustes.vegetacion; this.arbolado = new Arbolado(this.escena, { baja: { n: 160, radio: 380 }, media: { n: 420, radio: 560 }, alta: { n: 800, radio: 700 } }[q === 'ultra' ? 'alta' : q] ?? {}); }
    this.jinetea = jinetea; this.fase = 'vuela'; this.viajeroId = viajeroId; this.frentes = new Frentes(estado); this.vida = new VidaMundo(this.escena, this.frentes, dragonId, this.mundo.streamer.landmarks); this.vida.alParte = (t, d) => this.alParte?.(t, d); this.refriega = new Refriega(this); this.apoyo = this.mundo.dragon.apoyo * this.mundo.dragon.d.tam;
    { const { water, waterMaterial } = this.mundo.streamer, olas = mar(-4, '#1f4350', .5, { radio: 210000 }); water.geometry.dispose(); water.geometry = olas.geometry; water.rotation.x = 0; water.frustumCulled = false; water.material = olas.material; waterMaterial.dispose(); this.olas = olas.material; this.agua = water; this.rocas = new Rocas(this.escena); { const q = perfil() === 'ultra' ? 'alta' : perfil(); this.cascadas = new Cascadas(this.escena, { baja: 4, media: 9, alta: 18 }[q], { baja: 900, media: 1800, alta: 2800 }[q]); this.paso = new Desfiladero(this.escena, this.cascadas.mat); this.marNubes = new MarNubes(this.escena, this.cielo); if (q !== 'baja') { this.hojas = copos('hoja', q === 'alta' ? 1100 : 600); this.escena.add(this.hojas); } }
    { const n = { baja: 0, media: 7500, alta: 22000 }[perfil() === 'ultra' ? 'alta' : perfil()]; this.pradera = new Pradera(this.escena, n || 2600, this.olas.userData.u, campos.ald); this.pradera.soloPie = !n; /* en un equipo justo, hierba solo al ir andando */ } this.campina = new Campina(this.escena); this.muro = new Muro(this.escena); this.peces = new Peces(this.escena, { agua: aguaEnMundo, fondo: terrainHeightAtWorld, nivel: ajustes.vegetacion }); this.arbolado.libre = (x, z) => orilla(x, z) && !(enLago(x, z)?.e < 1.08) && !enMuro(x, z, 14) && this.campina.libre(x, z); this.campina.alSembrar = () => { this.arbolado.obra = null; this.arbolado.c.set(1e9, 0); }; this.trajin = new Trajin(this.escena, this.campina, perfil(), estado.mundo?.caravanas); this.trajin.alSalvar = c => { ((estado.mundo ??= {}).caravanas ??= []).push([...this.trajin.salvadas].at(-1)); this.alSalvar?.(c); }; }
    // Aliento y polvo. El fuego de aquí arriba se ve y alumbra; lo que arde y cae sigue estando en las zonas.
    const D = this.mundo.dragon; this.fuego = new Fuego(this.escena, D.d.fuego); this.aliento = 100; this.ahogo = false; this.polvo = new Polvo(this.escena); this.riderId = riderId;
    this.canibal = new Canibal(this);
    this.yawCam = 0;
    this.pitchCam = this.nivel = NIVEL;
    this.distCam = 48;
    this.velCamYaw = 0; this.velCamPitch = 0; this.zoomObjetivo = 48;
    this.foco = new THREE.Vector3();
    this.telemetria = this.mundo.telemetry();
  }
  /** Quien lleva las riendas, en su silla. Se espera antes de abrir el telón para que no aparezca de golpe. */
  async sube(cede = () => new Promise(r => setTimeout(r))) {
    this.escena.add(semilla()); for (const o of [remos(), estela()]) { this.escena.add(o); o.visible = false; }
    if (this.jinetea) for (const o of [this.mundo.dragon.raiz]) o.visible = false;
    for (const d of this.vida.errantes) { await talla(d.id, .55, cede); d.carne(); await cede(); } if ((!this.canibal.off || this.canibal.modo === 'ala') && this.canibal.lejos < 7000) { await talla(CANIBAL, .7, cede); this.canibal.carne(); await cede(); }
    const hace = async id => { const y = new Persona(id); await y.montar({ calidad: perfil() === 'baja' ? 'baja' : 'media' }); y.monta = true; y.raiz.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.escena.add(y.raiz); return y; };
    this.jinete = await hace(this.riderId); this.asiento = ensilla(this.mundo.dragon, !!this.viajeroId); if (this.viajeroId) this.viajero = await hace(this.viajeroId); this.yo = this.jinete; /* quien juega lleva las riendas; detrás va quien haya aceptado subir */ this.sentados(0); if (this.jinetea?.tipo === 'barco') await this.empiezaEnBarco(); else if (this.jinetea?.tipo === 'pie') this.empiezaAPie(); else if (this.jinetea) this.empiezaACaballo();
  }
  /** Se entra donde se estaba, con el rumbo y la marcha que se llevaba. Vale también para una vista preparada de antemano. */
  coloca(desde) {
    const s = this.mundo.state; Object.assign(s.position, { x: desde.x, y: desde.y, z: desde.z }); s.heading = desde.rumbo ?? 0; const v = desde.vel ?? 12; s.velocity.x = Math.sin(s.heading) * v; s.velocity.z = Math.cos(s.heading) * v; s.velocity.y = desde.sube ?? 8; this.mundo.syncDragon(); this.telemetria = this.mundo.telemetry();
    if (desde.mira) { this.distCam = desde.mira.d; this.pitchCam = desde.mira.p; this.yawCam = Math.atan2(Math.sin(desde.mira.y - s.heading), Math.cos(desde.mira.y - s.heading)); }
    if (this.corcel) { const k = this.corcel; if (k === this.barco) this.zarpa(desde.x, desde.z, s.heading); else k.pon(desde.x, desde.z, s.heading, this.cota(desde.x, desde.z)); k.v = desde.vel ?? 0; k.coloca(this.jug); this.pie.foco.copy(k.p).setY(k.p.y + 2.25); this.pie.dist = desde.mira?.d ?? 6.4; this.zoomObjetivo = this.pie.dist * 14; this.yawCam = desde.mira?.y ?? s.heading; } else if (this.jinetea?.tipo === 'pie') this.ponAPie(desde.x, desde.z, s.heading, desde.mira);
  }
  /** Mientras se prepara a escondidas: el suelo, el bosque y las rocas de alrededor, un poco cada vez. */
  calienta() { const p = this.mundo.state.position; this.mundo.streamer.update(p, { budget: 1 }); this.suelo.avanza(p, 5); this.arbolado.avanza(p, 4); this.rocas.avanza(p, 4); this.campina.avanza(p, 4, this.arbolado.borde ?? 300); }
  /** La vista se preparó con el dragón y al final se sale a caballo o en barco: el dragón se queda en casa. */
  async cambia(tipo) { this.corcel?.quita(); this.corcel = this.barco = null; this.jinetea = { i: 0, tipo }; this.mundo.dragon.raiz.visible = false; if (tipo === 'barco') await this.empiezaEnBarco(); else if (tipo === 'pie') this.empiezaAPie(); else this.empiezaACaballo(); }
  // ---------- a caballo por el reino
  get aCaballo() { return this.corcel?.modo === 'montado'; }
  /** El campo abierto, como lo pide un caballo: ni mar, ni barranco, ni tronco, ni muro. */
  get sueloCaballo() {
    return { cota: (x, z) => terrainHeightAtWorld(x, z), terreno: p => p.y > 130 ? 'nieve' : 'tierra',
      vale: (x, z, y) => { const h = terrainHeightAtWorld(x, z); if (h == null || h < -4.7) return false; const q = this.corcel?.p, d = q ? Math.hypot(x - q.x, z - q.z) : 0; return !(d > .02 && d < 3 && (h - this.cota(q.x, q.z)) / d > 1.05) && !this.tropieza(x, h + 1, z, .7, .8) && !this.arbolado.toca(x, z, .75); },
      junto: q => { for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 2.8 + i * .12, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r, h = terrainHeightAtWorld(x, z); if (h != null && h > -3 && Math.abs(h - q.y) < 1.5 && !this.tropieza(x, h + 1, z, .9, .8) && !this.arbolado.toca(x, z, .9)) return { x, y: h, z }; } return null; },
      ocupado: (x, z, y) => !!this.tropieza(x, y + 1, z, .4, .7) };
  }
  nuevoCorcel(i = 0) { const casa = FICHAS[this.riderId]?.casa ?? this.estado.casa, k = this.corcel = new Corcel(criado(casa, CASAS[casa], i), this.sueloCaballo); k.tope = 17; this.escena.add(k.raiz); const y = this.yo; this.jug = { persona: y, p: y.raiz.position, dist: 6, foco: new THREE.Vector3() }; return k; }
  empiezaACaballo() { const p = this.mundo.state.position, r = this.mundo.state.heading, k = this.nuevoCorcel(this.jinetea.i ?? 0), y = this.yo; this.apie(r); k.pon(p.x, p.z, r, this.cota(p.x, p.z)); k.monta(this.jug, true); this.yawCam = r; this.pitchCam = .2; this.zoomObjetivo = 90; y.raiz.visible = true; }
  /** Por su propio pie: se cruza la puerta andando y el reino sigue. */
  empiezaAPie() { const p = this.mundo.state.position; this.ponAPie(p.x, p.z, this.mundo.state.heading); }
  ponAPie(x, z, r, mira) { const y = this.yo; y.raiz.visible = true; y.haz(null); y.raiz.position.set(x, this.cota(x, z), z); y.raiz.rotation.set(0, r, 0); this.apie(r); this.pie.dist = mira?.d ?? 3.9; this.zoomObjetivo = this.pie.dist * 14; this.pie.foco.y += y.yCabeza * .93; this.yawCam = mira?.y ?? r; this.pitchCam = mira?.p ?? .2; this.kt = 0; this.lejos = false; this.escolta?.quita(); this.escolta = null; }
  /** Quien tiene dragón también sale andando: el suyo le espera posado en el claro más cercano. Falso si no hay dónde. */
  saleAPie(desde) { const s = this.mundo.state, D = this.mundo.dragon, q = this.claro() ?? this.claro(420, 1400, 2.39996); if (!q || Math.hypot(q.x - desde.x, q.z - desde.z) < D.frente + 3) return false; Object.assign(s.position, { x: q.x, y: q.y + this.apoyo, z: q.z }); s.velocity.x = s.velocity.y = s.velocity.z = s.bank = s.pitch = 0; D.pose = 1; this.tB = 2; this.mundo.syncDragon(); this.ponAPie(desde.x, desde.z, desde.rumbo ?? 0, desde.mira); return true; }
  // ---------- en barco por todo el mar
  get sueloBarco() {
    return { agua: -4, hondo: (x, z) => { const h = terrainHeightAtWorld(x, z); return (h == null || h < -5.7) && !this.tropieza(x, -3, z, .6, .8); }, orilla: (p, r, n) => { let m = null, d = 1e9; for (let s = -1; s <= 1.01; s += .25) for (const l of [-1, 1]) for (let e = n.ma + 1; e < n.ma + 14; e += 1) { const x = p.x + Math.sin(r) * s * n.Lm + Math.cos(r) * e * l, z = p.z + Math.cos(r) * s * n.Lm - Math.sin(r) * e * l, h = terrainHeightAtWorld(x, z); if (h == null || h < -3.7 || h > 1 || e >= d || this.tropieza(x, h + 1, z, .5, .8)) continue; d = e; m = { x, y: h, z }; } return m; } };
  }
  /** El agua honda más cercana a un punto, con sitio para el barco entero. */
  aguaCerca(x, z, r) { const L = this.barco.n.Lm; for (let R = 0; R < 4200; R += R < 300 ? 12 : 60) for (let i = 0, n = R ? 24 : 1; i < n; i++) { const a = r + i * Math.PI * 2 / n, X = x + Math.sin(a) * R, Z = z + Math.cos(a) * R; let ok = this.barco.s.hondo(X, Z); for (let k = 0; ok && k < 8; k++) ok = this.barco.s.hondo(X + Math.sin(k * .785) * L * 1.5, Z + Math.cos(k * .785) * L * 1.5); if (ok) return { x: X, z: Z }; } return null; }
  zarpa(x, z, r) { const b = this.barco, q = this.aguaCerca(x, z, r) ?? { x, z }; b.pon(q.x, q.z, r); this.corcel = b; return b; }
  async empiezaEnBarco() { const casa = FICHAS[this.riderId]?.casa ?? this.estado.casa, p = this.mundo.state.position, r = this.mundo.state.heading, y = this.yo, b = this.barco = await Velero.crea(casa, this.escena, this.sueloBarco); b.tope = 26; b.sale = q => this.aguaCerca(q.x, q.z, b.rumbo); this.apie(r); this.jug = { persona: y, p: y.raiz.position, dist: 15, foco: new THREE.Vector3() }; this.zarpa(p.x, p.z, r); b.monta(this.jug, true); this.yawCam = r; this.pitchCam = .22; this.zoomObjetivo = 165; y.raiz.visible = true; }
  /** Deja a quien juega con los pies en el suelo y la cámara a su espalda. */
  apie(r) { const y = this.yo; y.monta = false; this.fase = 'pie'; this.esc = null; y.pisa = (a, b) => this.cota(a, b); y.cercano = true; this.pie = { r, v: 0, dist: 6.4, foco: y.raiz.position.clone() }; this.ven = false; }
  /** La tecla del caballo: llamarlo, montar o bajarse. Devuelve el motivo si no se puede. */
  caballo() {
    if (this.fase !== 'pie' || this.esc) return 'Primero baja del dragón.'; let k = this.corcel; const p = this.yo.raiz.position; if (k?.trepa) return ''; if (this.aCaballo) { const x = k.baja(this.jug); k.alSoltar = () => { this.pie.r = this.jug.rumbo; this.pie.v = 0; this.zoomObjetivo = 60; }; return x; }
    if (this.barco && !this.aCaballo) { if (this.barco.dista(p) < 14) { if (k !== this.barco) k?.quita(); this.corcel = this.barco; this.escolta?.quita(); this.escolta = null; this.barco.monta(this.jug); this.zoomObjetivo = 165; return ''; } if (k === this.barco) k = this.corcel = null; }
    if (k && k.bultos().some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 2.2)) { this.escolta?.quita(); this.escolta = null; k.monta(this.jug); this.zoomObjetivo = 90; return ''; }
    if (!k || k.p.distanceTo(p) > 90) { k ??= this.nuevoCorcel(); let q = null; for (let i = 0; i < 24 && !q; i++) { const a = this.yawCam + Math.PI + (i % 2 ? 1 : -1) * i * .13, r = 34 - i * .9, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, h = terrainHeightAtWorld(x, z); if (h != null && h > -3 && !this.tropieza(x, h + 1, z, 1, .8) && !this.arbolado.toca(x, z, 1)) q = { x, y: h, z }; } if (!q) return 'Tu caballo no encuentra paso hasta aquí.'; k.pon(q.x, q.z, Math.atan2(p.x - q.x, p.z - q.z), q.y); }
    k.llama(p); return '';
  }
  cabalga(dt) { const k = this.corcel, y = this.yo, g = this.pie; if (k.trepa) k.escala(dt, this.jug); else { k.guia(dt, this.yawCam); k.coloca(this.jug); } y.anima(dt); g.r = k.rumbo; g.v = k.v; y.cercano = false; if (!this.aCaballo) y.cercano = true; if (!k.trepa) this.acerca(k === this.barco); }
  /** Llegar a un sitio es entrar en él, a pie o montado: sin tecla. */
  acerca(mar) { const l = this.lugar(); if (!l) return; if (l.d > (mar ? 420 : 222)) this.lejos = true; else if (this.lejos && l.d < (mar ? 330 : 214) && !this.refriega.activa && !(mar && LUGARES[l.n.id]?.agua == null)) { this.lejos = false; this.alEntrar?.(l); } }

  sentados(dt) { const D = this.mundo.dragon; for (const y of [this.jinete, this.viajero]) { if (y && y === this.yo && this.fase === 'pie') this.asiento.riendas.tensa(null, null); if (!y || y === this.yo && this.fase === 'pie') continue; y.anima(dt); sienta(this.asiento, D.raiz, y, y === this.viajero); if (y === this.yo && this.esc) { if (trepa(this.esc, y, dt)) aferra(this.esc, y); else if (this.esc.sube) { this.esc = null; y.monta = true; y.haz(null); } else this.pisaTierra(); } } }
  /** A dónde va la llama en campo abierto: a donde mira la cámara o apunta la mano; el cuello llega a los lados, no a la espalda. */
  señala(D) {
    const f = new THREE.Vector3(0, -.22, 1).applyQuaternion(D.raiz.quaternion).normalize(), a = this.apunte ?? this.vista; this.mirilla = null; if (this.fase === 'pie' || this.fase === 'tierra') { /* de una orden desde el suelo también se entera el Caníbal, si está a tiro */ const K = this.canibal, b = D.boca(), q = K.enPelea && K.p.clone().sub(b); if (q && q.length() < 125 * D.d.aliento.alcance && q.normalize().dot(f) > -.1) return q; } if (!a || this.fase === 'pie') return f; const b = D.boca(), l0 = this.apunte ? 9 : a.o.distanceTo(D.raiz.position) + 8, al = l0 + 95 * D.d.aliento.alcance; let L = al; for (let l = l0; l < al; l += 4) if (a.o.y + a.d.y * l < Math.max(-4, this.cota(a.o.x + a.d.x * l, a.o.z + a.d.z * l)) + .5) { L = l; break; }
    let blanco = null; const K = this.canibal; if (K.d?.raiz.visible && K.modo !== 'rendido' && !K.off) { /* si la mira pasa junto al Caníbal, la llama va a él */ let m = .15; for (const [q, r] of K.cuerpo()) { const w = q.clone().sub(a.o), l = w.length(), g = w.divideScalar(l).angleTo(a.d) - r / l; if (l < al && g < m) { m = g; blanco = q; } } } const p = blanco ? blanco.clone() : a.o.clone().addScaledVector(a.d, L), d = p.clone().sub(b).normalize(), h = Math.hypot(d.x, d.z) || 1, g = Math.hypot(f.x, f.z) || 1; this.mirilla = { p, b: blanco, fuera: (d.x * f.x + d.z * f.z) / (h * g) < .1 }; return this.mirilla.fuera ? f : d;
  }
  arde(dt) {
    const D = this.mundo.dragon, a0 = D.d.aliento, a = { ...a0, dano: a0.dano * mimado(this.estado, this.mundo.dragonId) }, echa = raton.izq && this.fase !== 'pie' && this.aliento > 2 && !this.ahogo; if (this.aliento <= 2) this.ahogo = true; if (this.aliento > 30) this.ahogo = false; this.habilita(dt); this.aliento = clamp(this.aliento + dt * (echa ? -a.gasto : 15), 0, 100); if (echa && !this.echa) son.fuego(); this.echa = echa;
    this.sopT = echa ? .16 : Math.max(0, (this.sopT ?? 0) - dt); this.fuego.on = D.sopla(this.sopT > 0, dt); const v = this.mundo.state.velocity, dir = this.señala(D); if (this.apunte || this.punta) (this.punta ??= new Punta(this.escena)).pon(this.apunte ? this.mirilla : null); const p = D.raiz.position, tierra = terrainHeightAtWorld(p.x, p.z), y = Math.max(tierra ?? -4, -4); this.fuego.paso(dt, D.boca(), dir, Math.hypot(v.x, v.y, v.z), y); if (this.fuego.on) { const u = this.vida.quema(D.boca(), dir, dt, { ...a, dano: a.dano * this.fuego.fuerza ** 1.6 }); this.canibal.quema(D.boca(), dir, dt, { ...a, dano: a.dano * this.fuego.fuerza ** 1.6 }); if (u) this.alQuemarHueste?.(u); }
    const h = p.y - y; this.polvo.paso(dt, p.x, y, p.z, h < 16 ? (1 - Math.max(0, h) / 16) * THREE.MathUtils.smoothstep(D.amp ?? 0, .3, .9) : 0, 5 * D.d.tam, tierra == null || tierra <= -4);
    son.llama(this.fuego.on ? 1 : 0); son.aire(this.fase === 'vuela' ? clamp(Math.hypot(v.x, v.y, v.z) / 110, .08, 1) : 0);
    if (D.amp > .4 && Math.floor(D.fase / 6.28) !== this.gA) { this.gA = Math.floor(D.fase / 6.28); son.aleteo(); }
  }
  iniciaCamara(cam) {
    const p = this.telemetria.position, h = this.telemetria.heading;
    const target = new THREE.Vector3(p.x, p.y - 15, p.z);
    const offset = new THREE.Vector3(-Math.sin(h) * Math.cos(this.pitchCam), Math.sin(this.pitchCam), -Math.cos(h) * Math.cos(this.pitchCam)).multiplyScalar(this.distCam);
    cam.position.copy(target).add(offset);
    cam.lookAt(target); cam.fov = 68; cam.near = 2; cam.far = 40000; cam.updateProjectionMatrix();
    this.foco.copy(target);
  }
  avanza(dt, cam) {
    situa(this.fase === 'pie' ? 'calma' : 'vuelo'); { const ne = this.fase === 'pie' ? .35 : 2; if (cam.far < 40000 || cam.near !== ne) { cam.near = ne; cam.far = 40000; cam.updateProjectionMatrix(); } }
    let forward = (pulsada('adelante') ? 1 : 0) - (pulsada('atras') ? 1 : 0) - touchAxes.y;
    let turn = (pulsada('izquierda') ? 1 : 0) - (pulsada('derecha') ? 1 : 0) - touchAxes.x; // positivo = izquierda, como el rumbo
    this.mundo.dragon.giro = damp(this.mundo.dragon.giro ?? 0, turn * 1.4, 2.5, dt); // la cabeza entra antes en la curva
    let climb = clamp((pulsada('saltar') ? 1 : 0) - (pulsada('agachar') ? 1 : 0) + touchAxes.alza, -1, 1);
    // «Volar hasta aquí»: el dragón pone rumbo solo hasta que el jinete vuelve a mandar o se llega
    if (this.rumboSolo) {
      if (!this.destino || this.fase !== 'vuela' || Math.hypot(forward, turn, climb) > .2) this.rumboSolo = false;
      else { const m = mapToWorld(this.destino.x, this.destino.y), q = this.mundo.state.position, dx = m.x - q.x, dz = m.z - q.z, d = Math.hypot(dx, dz), da = Math.atan2(dx, dz) - this.mundo.state.heading, giro = Math.atan2(Math.sin(da), Math.cos(da)); let g = -4; for (const k of [0, 180, 420]) g = Math.max(g, this.cota(q.x + Math.sin(this.mundo.state.heading) * k, q.z + Math.cos(this.mundo.state.heading) * k)); turn = clamp(giro * 1.6, -1, 1); forward = Math.abs(giro) > 1.2 ? .35 : 1; climb = clamp((g + 110 - q.y) / 40, -1, 1); if (d < 420) { this.rumboSolo = false; this.endereza = true; this.alLlegar?.(this.destino); } }
    }
    if (this.huida && (this.fase !== 'vuela' || (this.huida.t -= dt) <= 0)) this.huida = null; if (this.huida) { this.rumboSolo = false; const a = this.huida.r - this.mundo.state.heading; turn = clamp(Math.atan2(Math.sin(a), Math.cos(a)) * 1.6, -1, 1); forward = 1; climb = .3; this.endereza = true; }
    if (this.rienda?.o === 'Angōs' && this.fase === 'vuela' && this.canibal.enPelea && Math.hypot(forward, turn, climb) < .2) { const q = this.canibal.p, s = this.mundo.state, a = Math.atan2(q.x - s.position.x, q.z - s.position.z) - s.heading; turn = clamp(Math.atan2(Math.sin(a), Math.cos(a)) * 1.8, -1, 1); climb = clamp((q.y - s.position.y) / 25, -1, 1); this.endereza = true; }
    if (raton.x || raton.y || raton.rueda) {
      const sensitivity = ajustes.sensibilidad / 100 * .00165;
      // El dedo aporta velocidad angular, no saltos de cámara por evento.
      this.velCamYaw += -raton.x * sensitivity * 60;
      this.velCamPitch += raton.y * sensitivity * 60 * (ajustes.invertirY ? -1 : 1);
      if (raton.rueda) this.zoomObjetivo = clamp(this.zoomObjetivo * 1.12 ** raton.rueda, 30, 190);
      raton.x = raton.y = raton.rueda = 0;
    }
    this.yawCam += this.velCamYaw * dt;
    this.pitchCam = clamp(this.pitchCam + this.velCamPitch * dt, -.32, 1.12);
    const amortigua = Math.exp(-7.5 * dt);
    this.velCamYaw *= amortigua; this.velCamPitch *= amortigua;
    this.distCam = damp(this.distCam, this.zoomObjetivo, 5.5, dt);
    // Se vuela hacia donde se mira: el dragón busca el rumbo de la vista y sube o baja con ella. Con el botón de mirar libre, no.
    if (this.fase !== this.faseA) { if (this.fase === 'vuela' || this.fase === 'tierra') this.endereza = true; this.faseA = this.fase; }
    const vuela = this.fase === 'vuela', libre = vuela && raton.der; if (libre) this.endereza = true; let guia = 0;
    if (pulsada('recentrar') || this.endereza && !libre) { const c = this.fase === 'tierra' ? .35 : NIVEL; this.yawCam = Math.atan2(Math.sin(this.yawCam), Math.cos(this.yawCam)); if (this.fase !== 'pie') { this.yawCam = damp(this.yawCam, 0, 5, dt); this.pitchCam = damp(this.pitchCam, c, 5, dt); if (Math.abs(this.yawCam) < .03 && Math.abs(this.pitchCam - c) < .03) this.endereza = false; } else this.endereza = false; }
    else if (vuela && !libre && !this.rumboSolo) { const e = Math.atan2(Math.sin(this.yawCam), Math.cos(this.yawCam)), a = NIVEL - this.pitchCam; guia = clamp(e * 1.7, -1, 1); turn = clamp(turn + guia, -1, 1); if (Math.abs(a) > .1) climb = clamp(climb + (a - Math.sign(a) * .1) / .42, -1, 1); }
    const h9 = this.mundo.state.heading; this.mueve(dt, { forward, turn, climb }); if (guia && this.fase === 'vuela') { const g = this.mundo.state.heading - h9; if (g * guia > 0) this.yawCam -= g * Math.abs(guia) / Math.max(Math.abs(guia), Math.abs(turn)); }
    this.cam = cam; this.refriega.avanza(dt); { const w = this.vista ??= { o: new THREE.Vector3(), d: new THREE.Vector3() }; w.o.copy(cam.position); cam.getWorldDirection(w.d); } this.arde(dt); this.sentados(dt); const ojo = this.fase === 'pie' ? this.yo.raiz.position : this.mundo.dragon.raiz.position; this.peces.avanza(dt, ojo, !!this.pie?.nada && this.fase === 'pie'); this.suelo.avanza(ojo, this.mundo.elapsed < 1.5 ? 7 : 2.6); this.arbolado.avanza(ojo, this.mundo.elapsed < 1.5 ? 5 : 1.4); this.rocas.avanza(ojo, this.mundo.elapsed < 1.5 ? 5 : 1.2); this.cascadas.avanza(ojo, this.mundo.elapsed < 1.5 ? 6 : .7); this.paso.avanza(ojo); this.muro.avanza(ojo); this.campina.avanza(ojo, this.mundo.elapsed < 1.5 ? 6 : 1.2, this.arbolado.borde ?? 300); this.marea(cam); this.trajin.avanza(dt, ojo, this.mundo.dragon.raiz.position, this.fase === 'tierra' || this.fase === 'pie'); this.vida.avanza(dt, ojo, this.mundo.dragon.raiz.position, this.fase === 'tierra' || this.fase === 'pie'); this.canibal.avanza(dt); this.golpea(dt);
    this.alActualizar?.(this.telemetria, dt);
    if (this.fase === 'pie') return this.camaraPie(dt, cam);
    // trepando, la cámara va con quien trepa y no con el dragón entero
    const e = this.esc, kt = this.kt = damp(this.kt ?? 0, e ? 1 : 0, e ? 3.5 : 2.2, dt); if (e) this.ladoT = e.lado < 0 ? -1 : 1;
    const p = this.telemetria.position, mueve = vuela && !ajustes.reducir, V = this.mundo.state.velocity, rap = mueve ? THREE.MathUtils.smoothstep(Math.hypot(V.x, V.y, V.z), 60, 250) : 0, cede = this.cede = damp(this.cede ?? 0, mueve ? clamp((this.mundo.state.yawRate ?? 0) * .34, -.26, .26) : 0, 2.2, dt) /* en las curvas la cámara llega tarde y se le ve el costado */, h0 = this.telemetria.heading + this.yawCam - cede, a = vistaTrepa(this.telemetria.heading, this.ladoT ?? 1) - h0, h = this.yawT = h0 + Math.atan2(Math.sin(a), Math.cos(a)) * (kt > .004 ? kt : 0), pit = THREE.MathUtils.lerp(this.pitchCam, .24, kt);
    const cp = Math.cos(pit), sp = Math.sin(pit);
    const offset = new THREE.Vector3(-Math.sin(h) * cp, sp, -Math.cos(h) * cp).multiplyScalar(THREE.MathUtils.lerp(this.distCam * (1 + .16 * rap) /* lanzado, se le escapa un poco a la cámara */, 9, kt));
    const target = new THREE.Vector3(p.x, p.y + 8, p.z); if (e || kt > .004) { const o = this.yo.raiz.position; this.ojoT = (this.ojoT ?? new THREE.Vector3()).set(o.x, o.y + 1.2, o.z); target.lerp(this.ojoT, kt); }
    const desired = target.clone().add(offset);
    if (cam.position.distanceToSquared(desired) > 160000) { cam.position.copy(desired); this.foco.copy(target); } // recién despegado o cambiado de sitio: la cámara nace con el dragón, no cruza Poniente
    cam.position.lerp(desired, 1 - Math.exp(-7.2 * dt));
    this.foco.lerp(target, 1 - Math.exp(-9.5 * dt));
    { const s = (terrainHeightAtWorld(cam.position.x, cam.position.z) ?? -4) + 3; if (cam.position.y < s) cam.position.y = s; }
    cam.lookAt(this.foco); if (this.sacude > 0 && !ajustes.reducir) { const k = this.sacude ** 2 * .035; cam.rotateZ(Math.sin(this.mundo.elapsed * 47) * k); cam.rotateX(Math.sin(this.mundo.elapsed * 39) * k * .6); }
    if (mueve) { const D = this.mundo.dragon, g = Math.max(0, Math.cos(D.fase)) * (D.amp ?? 0), T = this.mundo.elapsed; cam.rotateZ((this.mundo.state.bank ?? 0) * .15 + Math.sin(T * 31) * rap * .0016); cam.rotateX(g * .0035 + Math.sin(T * 23) * rap * .0012); }
    { const f = 68 + 18 * rap; if (Math.abs(cam.fov - f) > .01) { cam.fov = damp(cam.fov, f, 2, dt); cam.updateProjectionMatrix(); } }
    this.aire(dt, p); this.cielo.sigue(p, 120);
    this.estado.tiempo += dt;
  }
  // ---------- en el aire, en tierra y a pie
  /** El mar va con quien mira y conoce el fondo: de cerca el del manto fino, de lejos el ancho. */
  marea(cam) { { const h = cam.position.y - this.cota(cam.position.x, cam.position.z), H = this.hojas; this.marNubes.sigue(cam.position.y); if (H) { const u = H.material.uniforms, S = THREE.MathUtils.smoothstep; u.c.value.copy(cam.position); u.f.value = this.arbolado.tipo === 'roble' && aguaEnMundo(cam.position.x, cam.position.z) == null /* mar adentro no caen hojas de ningún árbol */ ? 1 - S(h, 22, 75) : 0; u.b.value = .25 + .75 * S(this.cielo.sol.intensity, .4, 3); H.visible = u.f.value > .02; } }
    this.lago.normalMap.offset.set(viento.value * .012 % 1, viento.value * .007 % 1); this.agua.position.x = Math.round(cam.position.x); this.agua.position.z = Math.round(cam.position.z); const [a, b] = this.suelo.l, M = cam.position.y < 320 && a.m.visible ? a : b; if (M.m.visible && (this.fo !== M || this.fx !== M.centro.x || this.fz !== M.centro.y)) { this.fo = M; this.fx = M.centro.x; this.fz = M.centro.y; const N = M.n + 1; fondo(this.olas, M.h, N, M.centro.x, M.centro.y, N * M.paso); } if (this.pradera) { const q = this.mundo.dragon.raiz.position, suelo = this.mundo.state.position.y - this.cota(q.x, q.z); this.pradera.sigue(cam, a, q, cam.position.y - this.cota(cam.position.x, cam.position.z), this.fase === 'vuela' ? .9 * Math.exp(-Math.max(0, suelo - 8) / 14) : 0, this.fase === 'pie'); } }
  /** Lo que emborrona el desenfoque: nada a pie ni despacio. Todo lo que queda a la altura del dragón, nítido. */
  get estela() { if (this.fase !== 'vuela') return null; const v = this.mundo.state.velocity; return { k: THREE.MathUtils.smoothstep(Math.hypot(v.x, v.y, v.z), 45, 130), cerca: this.distCam + 16 * this.mundo.dragon.d.tam }; }
  /** ¿Choca con algún edificio cargado? */
  tropieza(x, y, z, r = 6, alto = 6) { if (this.rocas.toca(x, y - alto, z, r)) return this.rocas; if (this.muro.toca(x, y, z, r, alto)) return this.muro; if (this.campina.toca(x, y - alto, z, r)) return this.campina; for (const a of [...this.mundo.streamer.landmarks.values(), this.paso]) { const o = a.objeto.position, lx = x - o.x, lz = z - o.z, ly = y - o.y; if (Math.abs(lx) > 330 || Math.abs(lz) > 330) continue; for (const c of a.colisiones) { if (ly + alto < c.y0 || ly - alto > c.y1) continue; if (c.rad != null) { if (Math.hypot(lx - c.x, lz - c.z) < c.rad + r) return c; } else { const dx = lx - c.x, dz = lz - c.z; if (Math.abs(dx * c.c - dz * c.s) < c.hx + r && Math.abs(dx * c.s + dz * c.c) < c.hz + r) return c; } } } return null; }
  cota(x, z) { return terrainHeightAtWorld(x, z) ?? -4; }
  /** Claro seco y llano más cercano, sin muros. */
  claro(tope = 260, n = 90, giro = .37, seco = .3 /* lo que ha de asomar del agua */) { const largo = this.mundo.dragon.d.tam * 4.4; // lo que ocupa posado, con las alas plegadas
    const p = this.mundo.state.position, h = this.mundo.state.heading; for (let i = 0; i < n; i++) { const d = tope * Math.sqrt(i / n), a = h + (i % 2 ? 1 : -1) * i * giro * (d < 60 ? 1 : .35), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, y = terrainHeightAtWorld(x, z); if (y == null || y < seco) continue; let m = 0; for (let k = 0; k < 8; k++) { const q = terrainHeightAtWorld(x + Math.sin(k * .785) * largo, z + Math.cos(k * .785) * largo); m = Math.max(m, q == null ? 99 : Math.abs(q - y)); } if (m > 2.4 || this.tropieza(x, y + 4, z, hueco(this.mundo.dragon.d.id).c) /* cola y alas, lejos de los muros */ || this.arbolado.toca(x, z, largo) || this.canibal.modo === 'rendido' && !this.canibal.off && Math.hypot(this.canibal.p.x - x, this.canibal.p.z - z) < 62) continue; return { x, y, z }; } return null; }
  /** Pide tierra. Devuelve el motivo si no puede. */
  aterriza() { const p = this.mundo.state.position; if (p.y - this.cota(p.x, p.z) > 190) return 'Demasiado alto. Baja antes de pedir tierra.'; const s = this.claro() ?? this.claro(420, 1400, 2.39996) ?? this.claro(1150, 2600, 2.39996) ?? this.claro(1150, 2600, 2.39996, -2.5) /* sin un palmo de tierra firme, en el rompiente */; /* en ladera o sobre una bahía los llanos escasean: se busca más fino y más lejos */ if (!s) return 'Aquí no cabe. Busca un claro sin tejados ni agua.'; this.meta = s; this.planeo = 14 + Math.hypot(s.x - p.x, s.z - p.z) / 30; this.fase = 'baja'; this.tB = 0; return ''; }
  despega() { if (this.fase !== 'tierra') return; if (this.esc) return; this.fase = 'salta'; this.tB = 0; this.mundo.dragon.gesto('Sōvēs'); this.mundo.dragon.ruge(); son.voz?.(this.mundo.dragon.d.voz); }
  /** Se baja quien juega; el dragón espera donde está. */
  desmonta() { if (this.esc) return ''; const D = this.mundo.dragon, h = this.mundo.state.heading, p = D.raiz.position, u = D.d.tam; for (const l of [1, -1]) for (const [x, z] of D.estribos(l)) { if (terrainHeightAtWorld(x, z) == null || this.tropieza(x, this.cota(x, z) + 1, z, .6, 1)) continue; this.esc = { t: 0, T: 3, D, lado: l, de: new THREE.Vector3(x, this.cota(x, z), z), sube: false }; D.gesto('desmonta', l < 0); son.cuero(); son.gruñe(D.d.voz); return ''; } return 'No hay dónde poner el pie.'; }
  /** Ya tiene los dos pies en el suelo. */
  pisaTierra() { const y = this.yo, h = this.mundo.state.heading; y.monta = false; y.haz(null); y.raiz.rotation.set(0, 0, 0); y.raiz.position.copy(this.esc.de); this.esc = null; this.fase = 'pie'; { const o = this.mundo.dragon.raiz.position; this.miraD = Math.atan2(o.x - y.raiz.position.x, o.z - y.raiz.position.z); } y.pisa = (a, b) => this.cota(a, b); y.cercano = true; this.pie = { r: this.miraD, v: 0, dist: 9, foco: y.raiz.position.clone() }; this.yawCam = this.kt > .5 ? this.yawT : this.miraD + .5; this.kt = 0; this.pitchCam = .2; this.ven = false; this.llevaEscolta(h); { const l = this.lugar(); this.lejos = !!l && l.d > 214; } }
  llevaEscolta(h) { const y = this.yo; if (debeLlevarEscolta(this.yo.id, FICHAS[this.yo.id])) { const pisa = (a, b) => { const z = terrainHeightAtWorld(a, b); return z != null && z > -3 && !this.tropieza(a, z + 1, b, .45, .7) && !this.arbolado.toca(a, b, .6); }; this.escolta = new Escolta(FICHAS[this.yo.id].casa ?? this.estado.casa, this.escena, { suelo: (a, b) => this.cota(a, b), pisa }); this.escolta.llega(y.raiz.position, h, 13).catch(e => console.warn('escolta', e)); } }
  monta() { const y = this.yo, D = this.mundo.dragon, p = y.raiz.position; y.vel = 0; const h = this.mundo.state.heading, o = D.raiz.position, l = Math.sin(Math.atan2(p.x - o.x, p.z - o.z) - h) < 0 ? -1 : 1, q = this.esc = { t: 0, T: 3, D, lado: l, de: p.clone(), sube: true };
    for (const [x, z] of D.estribos(l)) { /* andando hasta la zarpa del ala, como en las fortalezas */ const L = Math.hypot(x - p.x, z - p.z); if (terrainHeightAtWorld(x, z) == null || this.tropieza(x, this.cota(x, z) + 1, z, .6, 1)) continue; if (L > 1.2) { const v = clamp(L / 1.9, 1.8, 3.6) /* a más trecho, más vivo el paso */; q.anda = { t: 0, T: L / v, v, de: p.clone(), suelo: (a, b) => this.cota(a, b) }; q.de = new THREE.Vector3(x, this.cota(x, z), z); } break; }
    q.llega = () => { this.saludo = false; y.haz('trepa'); D.gesto('monta', l < 0); son.cuero(); son.gruñe(D.d.voz); }; if (!q.anda) q.llega(); this.escolta?.quita(); this.escolta = null; this.fase = 'tierra'; this.tB = 0; this.yawCam = 0; this.pitchCam = .35; }
  /** Las ocho órdenes en valyrio, en el aire, en tierra o a pie: cada una con su gesto y su consecuencia. */
  ordena(o) {
    if (this.esc || this.fase === 'baja' || this.fase === 'salta') return ''; this.saludo = false; const D = this.mundo.dragon, f = this.fase, voz = k => { D.ruge(); son.voz(D.d.voz, k); }; if (f === 'pie' && this.yo.raiz.position.distanceTo(D.raiz.position) > 260) return 'Está lejos. Tardará en oírte.'; D.gesto(o); this.rienda = null; this.ven = false; if (o !== 'Lykirī') this.tB = Math.min(this.tB ?? 0, 1);
    switch (o) {
      case 'Dracarys': this.sopT = 2.4; son.fuego(); break;
      case 'Sōvēs': if (f === 'tierra') this.despega(); else { voz(1); if (f === 'vuela') { this.rienda = { o, t: 2.6 }; son.aleteo(); } } break;
      case 'Dohaerās': if (f === 'vuela') return this.aterriza(); this.ven = f === 'pie'; this.rodeo = null; son.gruñe(D.d.voz); break;
      case 'Lykirī': this.sopT = 0; if (f === 'vuela') this.rienda = { o, t: 6 }; else this.tB = 31; son.gruñe(D.d.voz); break;
      case 'Angōs': voz(1.2); son.zarpa?.(1.2); if (f === 'vuela') this.rienda = { o, t: this.canibal.enPelea ? 7 : 2.2 }; break;
      case 'Naejot': voz(.7); this.rienda = { o, t: 4 }; if (f === 'vuela') son.aleteo(); break;
      default: this.rienda = { o, t: 6 }; son.gruñe(D.d.voz);
    } return '';
  }
  /** Lo que solo sabe hacer cada uno, también lejos de los castillos. Devuelve su ficha si sale. */
  usaHabilidad() { const D = this.mundo.dragon, h = D.d.habilidad; if (this.espera > 0 || this.esc || this.fase === 'pie' || h.id === 'embestida' && this.fase !== 'vuela') return null; this.espera = h.espera; this.hab = h.dura; D.ruge(); son.voz(D.d.voz, 1.35); if (h.id === 'negro') { this.ahogo = false; this.aliento = 100; son.fuego(); } return h; }
  habilita(dt) { const D = this.mundo.dragon, h = D.d.habilidad; this.espera = Math.max(0, (this.espera ?? 0) - dt); const si = this.hab > 0; if (si) this.hab -= dt; const n = si && h.id === 'negro'; this.fuego.fuerza = n ? 1.8 : 1; this.fuego.tinte(n ? D.d.fuegoHab : D.d.fuego); if (n) { this.sopT = Math.max(this.sopT ?? 0, .3); this.aliento = 100; } else if (si && h.id === 'guarda') { D.fauces = 1; const g = Math.floor(this.hab / 1.35); if (g !== this.golpeA) { this.golpeA = g; son.voz(D.d.voz, .8); } } }
  /** Quiebro: un bandazo hacia el lado al que se gira, para salir de una línea de tiro. */
  esquiva() { if (this.fase !== 'vuela' || this.quiebro) return false; const x = (pulsada('derecha') ? 1 : 0) - (pulsada('izquierda') ? 1 : 0) + touchAxes.x; this.quiebro = { t: 0, l: Math.abs(x) > .15 ? Math.sign(x) : (this.ladoQ = -(this.ladoQ ?? 1)) }; son.aleteo(); return true; }
  /** Acariciar al dragón en campo abierto: si no ha bajado la cabeza, se le llama y se espera. */
  mima() {
    if (this.caricia) { this.caricia.fin = true; return ''; } if (this.jinetea) return 'No tienes dragón al que acariciar.'; if (this.aCaballo) return 'Desmonta primero.'; if (this.fase !== 'pie' || this.esc) return 'Desde la silla no le llegas al morro. Baja primero.';
    const D = this.mundo.dragon, p = this.yo.raiz.position; if (!ofrece(D, p)) { const x = this.ordena('Dohaerās'); if (x) return x; } this.quiereMimo = 90; return '';
  }
  arrima(dt) {
    const y = this.yo, D = this.mundo.dragon; if (this.quiereMimo > 0 && !this.caricia) { this.quiereMimo -= dt; if (this.esc || this.aCaballo) this.quiereMimo = 0; else if (ofrece(D, y.raiz.position, true)) { this.quiereMimo = 0; this.caricia = new Caricia(D, y, y.raiz.position, { gira: r => { this.pie.r = r; y.raiz.rotation.set(0, r, 0); }, cabe: (a, b) => !this.tropieza(a, this.cota(a, b) + 1, b, .45, .7), son }); } }
    const c = this.caricia; if (c && (this.esc || this.aCaballo || this.fase !== 'pie' || !c.paso(dt))) { if (c.aviso) this.alAviso?.(c.aviso); c.quita(); this.caricia = null; }
  }
  /** El Caníbal pasa a ser el dragón de esta vista; el que te trajo levanta el vuelo y se va a su guarida. Sin telón ni carga. */
  hereda(K) {
    const M = this.mundo, s = M.state, viejo = M.dragon, id = M.dragonId; this.asiento?.riendas.tensa(null, null); if (this.jinetea) { viejo.raiz.visible = false; this.sobra = viejo; this.jinetea = null; } else this.vida.vuelve(id, viejo, s.heading, this.apoyo);
    M.dragon = K.d; M.dragonId = K.d.id; this.apoyo = K.ap; Object.assign(s.position, { x: K.p.x, y: K.p.y + K.ap, z: K.p.z }); s.heading = K.r; s.velocity.x = s.velocity.y = s.velocity.z = s.bank = s.pitch = 0; this.fuego.quita(); this.fuego = K.fuego; K.d = K.fuego = null; this.asiento = ensilla(M.dragon, !!this.viajeroId); this.aliento = 100; this.ahogo = false; this.espera = this.hab = this.sopT = this.vt = this.tB = 0; this.rienda = this.meta = this.rodeo = null; this.ven = false; this.saludo = true;
  }
  /** Un cuerpo de dragón en medio: a pie se rodea, no se atraviesa. Si ya se está dentro, deja salir. */
  bestia(x, z, p) { for (const D of [!this.jinetea && this.mundo.dragon, this.canibal.modo === 'rendido' && this.canibal.d]) { if (!D || D.quieta || D.raiz.position.distanceTo(p) > 40) continue; for (const [b, r] of D.bultos()) { if (b.y - r > p.y + 1.7) continue; const d = Math.hypot(b.x - x, b.z - z); if (d < r + .3 && d < Math.hypot(b.x - p.x, b.z - p.z)) return true; } } return false; }
  /** Lo que se le hace al Caníbal sin fuego: la embestida de quien la tiene y la zarpa cuando se le ordena atacar. */
  golpea(dt) {
    const K = this.canibal; this.sacude = Math.max(0, (this.sacude ?? 0) - dt * 1.8); this.zarpaT = Math.max(0, (this.zarpaT ?? 0) - dt); if (!K.enPelea || this.fase !== 'vuela') return; const D = this.mundo.dragon, d = K.p.distanceTo(D.raiz.position), pica = this.hab > 0 && D.d.habilidad.id === 'embestida'; if (d < 44 && !this.zarpaT) { if (pica) { K.choca(.11); this.zarpaT = 3; } else if (this.rienda?.o === 'Angōs') { K.choca(.06); D.gesto('Angōs'); son.zarpa?.(1.4); this.zarpaT = 4; } }
  }
  cercaDelDragon() { return !this.jinetea && !this.aCaballo && this.fase === 'pie' && !this.esc && this.yo.raiz.position.distanceTo(this.mundo.dragon.raiz.position) < Math.max(9 * this.mundo.dragon.d.tam, this.saludo ? this.mundo.dragon.frente + 6 : 0); }
  mueve(dt, { forward, turn, climb }) {
    if (this.esc) forward = turn = climb = 0; const ri = this.rienda; if (ri && ((ri.t -= dt) <= 0 || Math.abs(climb) > .3)) this.rienda = null; else if (ri && this.fase === 'vuela') { if (ri.o === 'Sōvēs') climb = 1; else if (ri.o === 'Umbās' || ri.o === 'Rȳbās') forward = -1; else if (ri.o === 'Lykirī') forward = Math.min(forward, .25); else forward = 1; } else if (ri?.o === 'Naejot' && this.fase === 'tierra') forward = 1; const M = this.mundo, s = M.state, p = s.position, D = M.dragon, ap = this.apoyo, g = this.cota(p.x, p.z), h = p.y - g; if (this.fase !== 'tierra' && this.fase !== 'pie') D.duerme = damp(D.duerme ?? 0, 0, 5, dt); if (this.fase === 'vuela') {
      // cerca del suelo se vuela a otra marcha, y una ladera delante hace que el dragón tire hacia arriba solo
      const f = THREE.MathUtils.lerp(.3, 1, THREE.MathUtils.smoothstep(h, 40, 420)), v = Math.hypot(s.velocity.x, s.velocity.z), ad = Math.max(...[.6, 1.2, 2].map(k => this.cota(p.x + s.velocity.x * k, p.z + s.velocity.z * k))), falta = ad + ap + 8 - p.y, ox = p.x, oy = p.y, oz = p.z; const q9 = this.quiebro; if (q9 && (q9.t += dt) > .55) this.quiebro = null; if (q9) { const l = q9.l * 150 * Math.sin(Math.min(1, q9.t / .55) * Math.PI) * dt; s.velocity.x -= Math.cos(s.heading) * l; s.velocity.z += Math.sin(s.heading) * l; } const pica = this.hab > 0 && D.d.habilidad.id === 'embestida'; M.setControls({ forward: pica ? 1 : (forward >= 0 ? CRUCERO + (1 - CRUCERO) * forward : CRUCERO * (1 + forward)) * f, roll: q9 ? q9.l * .85 : 0, turn, climb: falta > 0 ? Math.max(climb, clamp(falta / 25, .15, 1)) : climb, brake: forward < -.5 ? 1 : 0, boost: pica || pulsada('correr') ? 1 : 0 }); M.update(dt); if (falta > 60 && v > 60) { const q = Math.exp(-1.6 * dt); s.velocity.x *= q; s.velocity.z *= q; }
      const piso = this.cota(p.x, p.z) + ap; if (p.y < piso) { p.y = piso; s.velocity.y = Math.max(0, s.velocity.y); }
      // las copas se saltan, no se atraviesan: el bosque empuja hacia arriba con blandura
      const copa = this.arbolado.copa(p.x + s.velocity.x * .25, p.z + s.velocity.z * .25, ap + 2) + ap * .8; if (p.y < copa) { p.y = damp(p.y, copa, 5, dt); s.velocity.y = Math.max(s.velocity.y, 2); } if (this.tropieza((p.x + ox) / 2, (p.y + oy) / 2, (p.z + oz) / 2) || this.tropieza(p.x, p.y, p.z)) { p.x = ox; p.z = oz; p.y = Math.max(p.y, oy) + 16 * dt; s.velocity.x *= .3; s.velocity.z *= .3; s.velocity.y = 12; } M.syncDragon();
      D.pose = damp(D.pose, 0, 3, dt); if (climb < -.5 && p.y < piso + 1.5 && v < 40 && !this.aterriza()) this.fase = 'baja'; this.telemetria = M.telemetry(); return;
    }
    M.elapsed += dt; let turn2 = 0, f2 = 0; const f0 = forward, t0 = turn; let cab = 0, an = 0, vt = 0, gi = 0; const q = this.meta; this.tB = (this.tB ?? 0) + dt; if (this.fase === 'baja') {
      const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz), e = Math.atan2(Math.sin(a - s.heading), Math.cos(a - s.heading)); gi = d > 6 ? clamp(e * 1.2, -1, 1) : 0; s.heading += gi * 1.25 * dt; const v = Math.hypot(s.velocity.x, s.velocity.z), vm = clamp(d * .55, 0, 30) * Math.max(.2, Math.cos(e)), nv = damp(v, vm, 1.8, dt); s.velocity.x = Math.sin(s.heading) * nv; s.velocity.z = Math.cos(s.heading) * nv; const l = Math.min(1, this.tB / (this.planeo ?? 14)); if (d < 9 || l === 1) { p.x = damp(p.x, q.x, 2.2, dt); p.z = damp(p.z, q.z, 2.2, dt); } else { p.x += s.velocity.x * dt; p.z += s.velocity.z * dt; }
      const quiere = q.y + ap + Math.min(120, Math.max(0, d - 6) * .55), vy = clamp((quiere - p.y) * 1.1, -22, 12); s.velocity.y = damp(s.velocity.y, vy, 3, dt); p.y = Math.max(p.y + s.velocity.y * dt, this.cota(p.x, p.z) + ap); const hh = p.y - q.y - ap; D.batir = damp(D.batir, hh < 40 ? 1.7 : .4, 2.2, dt); D.freno = damp(D.freno ?? 0, hh < 45 ? 1 : .3, 2.6, dt); D.pose = damp(D.pose, hh < 5 ? .9 : 0, 3, dt); if (hh < .35 && d < 10) { if (!this.tropieza(q.x, q.y + 4, q.z, M.dragon.d.tam * 4.4)) { /* por si ha cargado un muro mientras bajaba; el claro ya se midió al elegirlo */ this.fase = 'tierra'; this.tB = 0; this.golpe = 1; D.pisa(1); D.gesto('asienta'); this.pitchCam = .32; this.zoomObjetivo = Math.min(this.zoomObjetivo, 40); son.cae?.(4); } else { this.fase = 'vuela'; this.meta = null; s.velocity.y = Math.max(12, s.velocity.y); D.batir = 1.9; this.tB = 0; } } if (climb > .5) this.fase = 'vuela';
    } else if (this.fase === 'salta') { s.velocity.y = 0; if (this.tB < .45) D.agacha = damp(D.agacha ?? 0, 1, 9, dt); else { D.agacha = damp(D.agacha ?? 0, 0, 12, dt); D.pose = damp(D.pose, 0, 4, dt); s.velocity.y = 15; p.y += 15 * dt; const v = 14 * Math.min(1, this.tB - .45); s.velocity.x = Math.sin(s.heading) * v; s.velocity.z = Math.cos(s.heading) * v; p.x += s.velocity.x * dt; p.z += s.velocity.z * dt; } D.batir = 1.9; cab = -.15; if (this.tB > 2) { this.fase = 'vuela'; D.agacha = 0; } }
    else { const pie = this.fase === 'pie', T = D.d.tierra; if (pie) { if (this.ven) { const q = this.yo.raiz.position, R = this.rodeo ??= { t: 0, l: 1, n: 0, q: 0 }; /* un muro en medio: lo bordea probando un lado y otro, cada vez más abierto */ if ((R.t -= dt) <= 0 && Math.abs(this.vt ?? 0) < .05 && (this.vePie ?? 0) > .5) { if ((R.q += dt) > .5) { R.q = 0; R.l *= -1; R.n++; R.t = 1.6 + R.n * .7; } } else R.q = 0; if (R.n > 7) { this.ven = false; this.rodeo = null; this.alAviso?.('No encuentra paso hasta ti. Sal a campo abierto y vuelve a llamarlo.'); } const a = Math.atan2(q.x - p.x, q.z - p.z) + (R.t > 0 ? R.l * Math.min(2.2, 1 + R.n * .18) : 0) - s.heading, e = Math.atan2(Math.sin(a), Math.cos(a)), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < D.frente + 1.4 + Math.abs(this.vt ?? 0) * .35) { this.ven = false; this.saludo = true; } else { turn2 = clamp(e * 1.6, -1, 1); f2 = Math.abs(e) < .9 ? 1 : .2; } this.vePie = f2; } } if (!pie || this.ven || this.rienda?.o === 'Naejot') { const forward = pie ? this.ven ? f2 : 1 : f0, turn = pie ? turn2 : t0; gi = turn; vt = forward > .1 ? forward * T.anda * (pulsada('correr') ? 2.2 : 1.35) : forward < -.1 ? -T.anda * .5 : 0; an = vt || Math.abs(turn) > .1 ? 1 : 0; s.heading += turn * .8 * dt; this.vt = damp(this.vt ?? 0, vt, 3, dt); const x = p.x + Math.sin(s.heading) * this.vt * dt, z = p.z + Math.cos(s.heading) * this.vt * dt, y = terrainHeightAtWorld(x, z); if (y != null && y > -2.5 && !this.tropieza(x, y + 4, z, 4) && Math.abs(y - g) < Math.max(.4, Math.abs(this.vt) * dt * 1.1)) { p.x = x; p.z = z; } else this.vt = 0; if (!pie && climb > .5 && this.tB > .6) this.despega(); } s.velocity.x = s.velocity.z = s.velocity.y = 0; p.y = damp(p.y, this.cota(p.x, p.z) + ap, 6, dt); D.pose = damp(D.pose, 1, 2.4, dt); D.freno = damp(D.freno ?? 0, 0, 3, dt); D.batir = damp(D.batir, .4, 3, dt); D.agacha = damp(D.agacha ?? 0, pie && this.cercaDelDragon() ? .5 : 0, 3, dt); if (an || turn || climb || this.fuego.on) this.tB = Math.min(this.tB, 1); D.duerme = damp(D.duerme ?? 0, this.tB > 30 && !(pie && this.cercaDelDragon()) ? 1 : 0, this.tB > 30 ? .8 : 3, dt); }
    D.andar = damp(D.andar ?? 0, an, 4, dt); D.velTierra = damp(D.velTierra ?? 0, Math.abs(this.vt ?? 0) || (an ? 1.4 : 0), 4, dt); s.bank = damp(s.bank, -gi * .3 * (1 - D.pose), 3, dt); { const q = this.yo.raiz.position; D.saluda = this.saludo && (this.fase === 'pie' && !this.esc || this.esc?.anda) && Math.hypot(q.x - p.x, q.z - p.z) < D.frente + 9 ? q.y + 1.5 : null; D.saludaA = q; } D.anima(dt); D.raiz.position.set(p.x, p.y, p.z); s.pitch = damp(s.pitch, -cab, 5, dt); s.yawRate = 0; D.raiz.rotation.set(-s.pitch - (D.freno ?? 0) * .46 * (1 - D.pose), s.heading, s.bank, 'YXZ'); D.ladera(dt, (x, z) => this.cota(x, z), p.y - ap); D.raiz.updateMatrixWorld(true); this.golpe = Math.max(0, (this.golpe ?? 0) - dt * 1.6); if (this.golpe) this.polvo.paso(dt, p.x, p.y - ap, p.z, this.golpe, 5 * D.d.tam, false);
    if (this.fase === 'pie') { if (this.aCaballo) this.cabalga(dt); else { this.anda(dt, forward, turn); if (!this.esc && !this.caricia && !this.canibal.enPelea) this.acerca(); this.corcel?.avanza(dt, this.yo.raiz.position); if (this.barco && this.barco !== this.corcel) this.barco.avanza(dt, this.yo.raiz.position); } if (this.jinetea) { const q = this.yo.raiz.position; p.x = q.x; p.y = q.y; p.z = q.z; s.heading = this.pie.r; } } M.streamer.update(this.fase === 'pie' ? this.yo.raiz.position : p, { budget: 1 }); this.telemetria = M.telemetry(); if (this.fase === 'pie') this.telemetria.altitudeAGL = 0;
  }
  anda(dt, forward, turn) {
    const y = this.yo, p = y.raiz.position, k = this.pie, hay = Math.hypot(forward, turn) > .08, corre = pulsada('correr') && hay, mar = aguaEnMundo(p.x, p.z), fondo = terrainHeightAtWorld(p.x, p.z) ?? -14, hondo = mar == null ? 0 : mar - fondo, n = k.n ??= {}, e = this.estado, br = hondo > HACE_PIE ? brazada(n, dt, { hay, corre, baja: pulsada('agachar'), sube: pulsada('saltar'), agua: mar, piso: fondo, aguante: e.aguante }) : null; if (!br) n.d = n.v = 0; else { e.aguante = clamp(e.aguante + br.gasta * dt, 0, 100); if (Math.random() < dt * (n.bajo ? .25 : hay ? 1.1 : .35)) { son.agua(); if (!n.bajo) this.peces?.ondas.pon(p.x, mar, p.z, hay ? 1 : .7); } } k.nada = !!br;
    const v = br ? br.v : hay ? (corre ? 5.6 : 2.05) * (hondo > .35 ? .5 : 1) * Math.min(1, Math.hypot(forward, turn)) : 0; if (hay) { const a = this.yawCam + Math.atan2(turn, forward); k.r += Math.atan2(Math.sin(a - k.r), Math.cos(a - k.r)) * (1 - Math.exp(-10 * dt)); } k.v = damp(k.v, v, br ? 2.6 : 10, dt); const x = p.x + Math.sin(k.r) * k.v * dt, z = p.z + Math.cos(k.r) * k.v * dt, pisa = (a, b) => { const h = terrainHeightAtWorld(a, b) ?? -14; const m = worldToMap({ x: a, z: b }); return m.x > 3 && m.x < 997 && m.y > 3 && m.y < 1957 && h - p.y < (br ? 1.6 /* al hacer pie se sale andando */ : .3 + k.v * dt * 1.4) && !this.tropieza(a, h + 1, b, .45, .7) && !this.arbolado.toca(a, b, .6) && !this.bestia(a, b, p); }; const ox = p.x, oz = p.z; if (pisa(x, z)) { p.x = x; p.z = z; } else for (const g of [.4, .8, 1.2, 1.55]) { /* algo delante: se bordea, y por el mismo lado mientras dure */ const da = [k.l ?? 1, -(k.l ?? 1)].find(l => pisa(p.x + Math.sin(k.r + g * l) * k.v * dt, p.z + Math.cos(k.r + g * l) * k.v * dt)); if (da) { const w = k.v * dt * Math.max(.45, Math.cos(g)); k.l = da; p.x += Math.sin(k.r + g * da) * w; p.z += Math.cos(k.r + g * da) * w; break; } } p.y = damp(p.y, br ? br.y + altura(p.x, p.z) * .75 * (1 - Math.min(1, n.d / 3)) : terrainHeightAtWorld(p.x, p.z) ?? -14, br || k.y ? 6 : 16, dt); k.y = br ? .6 : Math.max(0, (k.y ?? 0) - dt); y.nada = !!br; y.nadaP = damp(y.nadaP ?? 0, br && n.bajo ? clamp(n.v * .4, -.5, .45) : 0, 4, dt); y.vel = Math.min(k.v, Math.hypot(p.x - ox, p.z - oz) / dt * 1.3 + .02); y.raiz.rotation.set(0, k.r, 0); this.arrima(dt); y.anima(dt); this.caricia?.mano(dt); this.escolta?.avanza(dt, p, k.r, y.vel, this.yawCam); const f = Math.floor(y.fase / Math.PI); if (f !== this.pisada && y.vel > .4 && !br) { this.pisada = f; son.paso(this.cota(p.x, p.z) > 130 ? 'nieve' : 'tierra', corre); }
  }
  /** El cielo que toca aquí: el del reino, que al acercarse a una fortaleza se vuelve el suyo, y a la hora que es. Andando también. */
  aire(dt, p) {
    if ((this.miraCielo = (this.miraCielo ?? 0) - dt) <= 0) { this.miraCielo = .25; const l = this.lugar(), c = l && LUGARES[l.n.id]?.cielo, f = c ? 1 - THREE.MathUtils.smoothstep(Math.hypot(l.d, Math.max(0, p.y - 400)), 260, 1700) : 0, q = c !== this.cieloDe ? 0 : this.cieloK ?? 0, k = this.cieloK == null ? f /* se sale de la plaza con su misma luz */ : q + Math.max(-.12, Math.min(.12, f - q)); if (c && (k !== this.cieloK || c !== this.cieloDe)) this.jornada.tira(CIELOS[c], k, ['lluvia', 'nieve'].includes(LUGARES[l.n.id].particulas)); this.cieloDe = c; this.cieloK = k; }
    this.clima(p); this.jornada.avanza(dt, horas(this.estado)); const cam = this.cam, mar = this.fase === 'pie' && this.pie?.nada && cam ? aguaEnMundo(cam.position.x, cam.position.z) : null; sumerge(this.escena, mar != null && cam.position.y < mar - .05 ? mar - cam.position.y : 0);
  }
  /** Qué cae en este rincón del reino: nieve al norte y en las cumbres, lluvia en lo demás, y en Dorne, polvo y gracias. Por encima de las nubes no llueve. */
  clima(p) {
    const J = this.jornada, c = this.cam, K = J.clima ??= { k: 0, part: null }; if ((K.cada = (K.cada ?? 0) - 1) < 0) { K.cada = 20; const m = worldToMap(p), t = horas(this.estado), l = this.lugar(), suelo = this.cota(p.x, p.z), nieva = m.y < 470 || suelo > 330, seco = m.y > 1640 && !nieva, d = { bioma: seco ? 'desierto' : nieva ? 'nieve' : 'valle', ...(nieva ? { particulas: 'nieve' } : {}) }, cerca = l && l.d < 700 ? LUGARES[l.n.id] : null; K.bioma = d.bioma; const q = tiempo(t, cerca ?? d, Math.round(m.x / 260) * 2.1 + Math.round(m.y / 300) * 1.3); K.k = (nieva && !cerca ? Math.max(.3 * +(m.y < 330), q * .9) : q) * (1 - THREE.MathUtils.smoothstep(p.y - Math.max(0, suelo), 420, 760)); const tipo = cerca ? cae(cerca) : seco ? null : nieva ? 'nieve' : 'lluvia'; if (tipo !== 'lluvia' && tipo !== 'nieve') K.k = 0; else if (K.k > 0) { K.part = (this.caen ??= {})[tipo]; if (!K.part) { const n = { baja: .35, media: .65 }[perfil()] ?? 1; K.part = this.caen[tipo] = copos(tipo, Math.round((tipo === 'lluvia' ? 7000 : 3500) * n)); K.part.visible = false; this.escena.add(K.part); } } }
    for (const q of Object.values(this.caen ?? {})) { q.visible = q === J.part && J.cae > .02 && !(this.fase === 'pie' && this.pie?.nada && c && c.position.y < (aguaEnMundo(c.position.x, c.position.z) ?? -1e9)) /* bajo el agua no llueve */; if (q.visible && c) q.material.uniforms.c.value.copy(c.position); } son.lluvia(J.part === this.caen?.lluvia && J.part ? J.cae : 0);
  }
  camaraPie(dt, cam) { const k = this.pie, p = this.yo.raiz.position, c = Math.cos(this.pitchCam), m = this.aCaballo && !this.corcel.trepa ? this.corcel.p : null, t = m ? new THREE.Vector3(m.x, m.y + (this.corcel === this.barco ? 5.5 : 2.25), m.z) : new THREE.Vector3(p.x, p.y + this.yo.yCabeza * .93 - (k.nada ? k.n.bajo ? .9 : .2 : 0), p.z); k.foco.lerp(t, 1 - Math.exp(-14 * dt)); if (k.foco.distanceTo(t) > 6) k.foco.copy(t); k.dist = damp(k.dist, m && this.corcel === this.barco ? clamp(this.zoomObjetivo / 6.5, 17, 40) : clamp(this.zoomObjetivo / 14, 2.2, 9), 5, dt); cam.position.set(k.foco.x - Math.sin(this.yawCam) * c * k.dist, k.foco.y + Math.sin(this.pitchCam) * k.dist, k.foco.z - Math.cos(this.yawCam) * c * k.dist); { const x = cam.position.x, z = cam.position.z, mar = k.nada ? aguaEnMundo(x, z) : null, su = mar == null ? this.cota(x, z) : k.n.bajo ? terrainHeightAtWorld(x, z) ?? -14 : mar; cam.position.y = Math.max(cam.position.y, su + .4); bajoAgua(mar != null && cam.position.y < mar - .05); } cam.lookAt(k.foco); if (Math.abs(cam.fov - ajustes.fov) > .1) { cam.fov = damp(cam.fov, ajustes.fov, 4, dt); cam.updateProjectionMatrix(); } this.aire(dt, p); this.cielo.sigue(p, 40); this.estado.tiempo += dt; }
  /** Dónde queda un lugar, en metros del mundo. */
  sitio(id) { const n = NODOS.find(n => n.id === id); return mapToWorld(n.x, n.y); }
  /** El lugar explorable más cercano, con la distancia en metros. */
  lugar() { const p = this.fase === 'pie' ? this.yo.raiz.position : this.mundo.state.position; let m = null, d = 1e9; for (const n of NODOS) { if (!n.zona) continue; const q = mapToWorld(n.x, n.y), k = Math.hypot(q.x - p.x, q.z - p.z); if (k < d) { d = k; m = { n, d: k, lx: p.x - q.x, lz: p.z - q.z }; } } return m; }
  /** Si está en tierra junto a un lugar con recinto, cuál. */
  lugarAterrizaje() { if (this.fase !== 'tierra' && this.fase !== 'pie') return null; const l = this.lugar(); return l && l.d < 900 ? { ...l.n, lx: l.lx, lz: l.lz } : null; }
  suelta() {
    this.punta?.quita(); this.punta = null;
    this.escolta?.quita(); this.corcel?.quita();
    this.lago.normalMap.dispose(); this.paso.quita(); this.muro.quita(); this.peces.quita(); bajoAgua(false); this.canibal.quita(); this.sobra?.raiz.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material ?? [])) m.dispose(); }); this.sobra?.raiz.removeFromParent(); this.refriega.quita(); this.vida.quita(); this.trajin.quita(); this.suelo.quita(); this.arbolado.quita(); this.rocas.quita(); this.pradera?.quita(); this.cascadas.quita(); this.marNubes.quita(); this.hojas?.geometry.dispose(); this.hojas?.material.dispose(); this.campina.quita(); for (const y of [this.jinete, this.viajero]) y?.quita(); this.polvo.quita(); this.fuego.quita(); this.mundo.dispose(); this.olas.dispose(); this.cielo.quita(); this.sol.shadow.map?.dispose();
    this.escena.clear(); this.escena.dispatchEvent({ type: 'dispose' });
  }
}
