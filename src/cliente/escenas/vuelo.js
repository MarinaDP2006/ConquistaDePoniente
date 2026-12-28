// Vista global de vuelo: cámara de seguimiento, entrada y aterrizaje en nodos con zona jugable.
import * as THREE from 'three';
import { pulsada, raton, touchAxes } from '../nucleo/entrada.js';
import { ajustes } from '../nucleo/ajustes.js';
import { Persona } from '../../personajes/persona.js';
import { Fuego } from '../../dragones/dragon.js';
import { ensilla, sienta } from '../../dragones/companero.js';
import { multiplayer } from '../nucleo/multijugador.js';
import { MundoVolable } from '../../mapa/mundo-volable.js';
import { terrainHeightAtWorld } from '../../mapa/mundo-terreno.js';
import { NODOS } from '../../mapa/geografia.js';
import { materia } from '../nucleo/texturas.js';
import { Polvo } from '../../dragones/polvo.js';
import { son } from '../nucleo/audio.js';
import { Cielo, mar } from '../../mundo/paisaje.js';
import '../estilos/vuelo.css';

const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;
/** Tierra vista desde el aire: manchas de campo a varias escalas y roca en las laderas, sobre el color de cada región. */
function vistePais(m) {
  const S = materia('hierba'), R = materia('roca');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tS: { value: S.map }, tR: { value: R.map } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPa,vNa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPa=position;vNa=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPa,vNa;uniform sampler2D tS,tR;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 q=vPa.xz;float g0=texture2D(tS,q*.00021).g,g1=texture2D(tS,q.yx*.0013+.3).g,g2=texture2D(tS,q*.011).g,lejos=smoothstep(200.,2600.,length(vViewPosition));vec3 g3=texture2D(tS,q*.07).rgb;
      float cerca=mix(dot(g3,vec3(.33)),g2,lejos),med=dot(texture2D(tS,q*.0007,8.).rgb,vec3(.33));
      diffuseColor.rgb*=clamp(1.+(g0-med)*1.5+(g1-med)*1.7+(cerca-med)*1.5,.45,1.7);
      vec3 ro=texture2D(tR,q*.0045).rgb*mix(.7,1.3,texture2D(tR,q*.0006).g)*1.7;diffuseColor.rgb=mix(diffuseColor.rgb,ro*mix(vec3(.5),diffuseColor.rgb,.35),smoothstep(.02,.16,1.-normalize(vNa).y+(g1-med)*.08));`);
  };
  m.customProgramCacheKey = () => 'pais'; m.needsUpdate = true;
}
export class VistaVuelo {
  constructor({ estado, dragonId, riderId, render, cielo = 'claro' }) {
    this.estado = estado;
    this.escena = new THREE.Scene();
    this.escena.name = 'Poniente_Mundo_Global';
    // El mismo cielo que en tierra: sol, nubes y la luz del aire sobre las escamas.
    this.cielo = new Cielo(cielo); this.cielo.pon(this.escena, render); this.sol = this.cielo.sol;
    this.escena.fog = new THREE.Fog(new THREE.Color(this.cielo.c.bajo).lerp(new THREE.Color(this.cielo.c.medio), .35), 3500, 30000);
    const terrainSegments = ajustes.calidad === 'auto' ? ({ baja: 24, media: 40, alta: 56 }[ajustes.perfilAuto] ?? 32) : ({ baja: 24, media: 40, alta: 56, ultra: 64, personal: 40 })[ajustes.calidad] ?? 40;
    this.mundo = new MundoVolable({ scene: this.escena, dragonId, riderId, startLocation: estado.zona, streamRadius: 2, terrainSegments });
    vistePais(this.mundo.streamer.material);
    { const { water, waterMaterial } = this.mundo.streamer, olas = mar(-4, '#1f4350', .35); water.material = olas.material; olas.geometry.dispose(); waterMaterial.dispose(); this.olas = olas.material; }
    // Aliento y polvo. El fuego de aquí arriba se ve y alumbra; lo que arde y cae sigue estando en las zonas.
    const D = this.mundo.dragon; this.fuego = new Fuego(this.escena, D.d.fuego); this.aliento = 100; this.ahogo = false; this.polvo = new Polvo(this.escena); this.riderId = riderId;
    this.yawCam = 0;
    this.pitchCam = .6;
    this.distCam = 58;
    this.velCamYaw = 0; this.velCamPitch = 0; this.zoomObjetivo = 58;
    this.foco = new THREE.Vector3();
    this.telemetria = this.mundo.telemetry();
    this.remoteStates = new Map();
    this.remoteMeshes = new Map();
    this.offRemote = multiplayer.onRemoteUpdate(list => { this.remoteStates = new Map(list.map(p => [p.id, p])); });
  }
  /** Quien lleva las riendas, en su silla. Se espera antes de abrir el telón para que no aparezca de golpe. */
  async sube() { const y = new Persona(this.riderId); await y.montar({ calidad: ajustes.calidad === 'baja' ? 'baja' : 'media' }); this.asiento = ensilla(this.mundo.dragon); y.monta = true; y.raiz.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.escena.add(y.raiz); this.jinete = y; sienta(this.asiento, this.mundo.dragon.raiz, y); }
  arde(dt) {
    const D = this.mundo.dragon, a = D.d.aliento, echa = raton.izq && this.aliento > 2 && !this.ahogo; if (this.aliento <= 2) this.ahogo = true; if (this.aliento > 30) this.ahogo = false; this.aliento = clamp(this.aliento + dt * (echa ? -a.gasto : 15), 0, 100); if (echa && !this.echa) son.fuego(); this.echa = echa;
    D.fauces = damp(D.fauces, echa ? 1 : 0, 9, dt); this.fuego.on = echa && D.fauces > .4; const v = this.mundo.state.velocity, dir = new THREE.Vector3(0, -.22, 1).applyQuaternion(D.raiz.quaternion).normalize(); this.fuego.paso(dt, D.boca(), dir, Math.hypot(v.x, v.y, v.z));
    const p = D.raiz.position, tierra = terrainHeightAtWorld(p.x, p.z), y = Math.max(tierra ?? -4, -4), h = p.y - y; this.polvo.paso(dt, p.x, y, p.z, h < 16 ? (1 - Math.max(0, h) / 16) * THREE.MathUtils.smoothstep(D.amp ?? 0, .3, .9) : 0, 5 * D.d.tam, tierra == null || tierra <= -4);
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
    if (cam.far < 40000 || cam.near !== 2) { cam.near = 2; cam.far = 40000; cam.updateProjectionMatrix(); }
    const forward = (pulsada('adelante') ? 1 : 0) - (pulsada('atras') ? 1 : 0) - touchAxes.y;
    const turn = (pulsada('izquierda') ? 1 : 0) - (pulsada('derecha') ? 1 : 0) - touchAxes.x; // positivo = izquierda, como el rumbo
    this.mundo.dragon.giro = damp(this.mundo.dragon.giro ?? 0, turn * 1.4, 2.5, dt); // la cabeza entra antes en la curva
    const climb = (pulsada('saltar') ? 1 : 0) - (pulsada('agachar') ? 1 : 0);
    this.mundo.setControls({ forward, turn, climb, brake: pulsada('interactuar') ? 1 : 0, boost: pulsada('correr') ? 1 : 0 });
    if (pulsada('recentrar')) { this.yawCam = damp(this.yawCam, 0, 4, dt); this.pitchCam = damp(this.pitchCam, .6, 4, dt); }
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
    this.telemetria = this.mundo.update(dt);
    this.arde(dt); if (this.jinete) { this.jinete.anima(dt); sienta(this.asiento, this.mundo.dragon.raiz, this.jinete); }
    this.actualizaRemotos(dt);
    this.alActualizar?.(this.telemetria, dt);
    const p = this.telemetria.position, h = this.telemetria.heading + this.yawCam;
    const cp = Math.cos(this.pitchCam), sp = Math.sin(this.pitchCam);
    const offset = new THREE.Vector3(-Math.sin(h) * cp, sp, -Math.cos(h) * cp).multiplyScalar(this.distCam);
    const target = new THREE.Vector3(p.x, p.y + 8, p.z);
    const desired = target.clone().add(offset);
    cam.position.lerp(desired, 1 - Math.exp(-7.2 * dt));
    this.foco.lerp(target, 1 - Math.exp(-9.5 * dt));
    cam.lookAt(this.foco);
    if (cam.fov !== 68) { cam.fov = damp(cam.fov, 68, 3, dt); cam.updateProjectionMatrix(); }
    this.cielo.sigue(p, 60);
    this.estado.tiempo += dt;
  }
  actualizaRemotos(dt) {
    const vivos = new Set();
    for (const [id, state] of this.remoteStates) {
      if (state.mode !== 'flight' || !state.position || ![state.position.x,state.position.y,state.position.z].every(Number.isFinite)) continue;
      vivos.add(id);
      let group = this.remoteMeshes.get(id);
      if (!group) {
        group = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 7), new THREE.MeshStandardMaterial({ color:0x9a4930, roughness:.82 }));
        body.scale.set(1.7,.55,.65);
        const wingGeo = new THREE.BoxGeometry(5.5,.16,2.1);
        const wingMat = new THREE.MeshStandardMaterial({ color:0x4b3030, roughness:.9, side:THREE.DoubleSide });
        const left = new THREE.Mesh(wingGeo,wingMat); left.position.set(-4.2,.15,0); left.rotation.z=-.12;
        const right = new THREE.Mesh(wingGeo,wingMat); right.position.set(4.2,.15,0); right.rotation.z=.12;
        group.add(body,left,right); this.escena.add(group); this.remoteMeshes.set(id,group);
      }
      group.visible = true;
      const target = new THREE.Vector3(state.position.x,state.position.y,state.position.z);
      group.position.lerp(target,1-Math.exp(-8*dt));
      group.rotation.y += Math.atan2(Math.sin((state.heading||0)-group.rotation.y),Math.cos((state.heading||0)-group.rotation.y))*(1-Math.exp(-8*dt));
    }
    for (const [id,group] of this.remoteMeshes) if (!vivos.has(id)) group.visible=false;
  }
  lugarAterrizaje() {
    if (!this.mundo.canLand(true)) return null;
    const { map } = this.mundo.telemetry();
    let best = null, distance = Infinity;
    for (const node of NODOS) {
      if (!node.zona) continue;
      const d = Math.hypot(node.x - map.x, node.y - map.y);
      if (d < distance) { distance = d; best = node; }
    }
    return distance <= 12 ? best : null;
  }
  suelta() {
    this.offRemote?.();
    for (const group of this.remoteMeshes.values()) { group.traverse(o=>{ if(o.geometry)o.geometry.dispose(); if(o.material){ if(Array.isArray(o.material))o.material.forEach(m=>m.dispose()); else o.material.dispose(); } }); }
    this.remoteMeshes.clear();
    this.jinete?.raiz.removeFromParent(); this.jinete?.quita(); this.polvo.quita(); this.fuego.g?.dispose(); this.fuego.m.material.dispose(); this.fuego.m.removeFromParent(); this.mundo.dispose(); this.olas.dispose(); this.cielo.env?.dispose(); this.cielo.mat.dispose(); this.cielo.m.geometry.dispose(); this.sol.shadow.map?.dispose();
    this.escena.clear();
  }
}
