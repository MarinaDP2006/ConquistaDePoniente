// Vista global de vuelo: cámara de seguimiento, entrada y aterrizaje en nodos con zona jugable.
import * as THREE from 'three';
import { pulsada, raton, touchAxes } from '../nucleo/entrada.js';
import { ajustes } from '../nucleo/ajustes.js';
import { multiplayer } from '../nucleo/multijugador.js';
import { MundoVolable } from '../../mapa/mundo-volable.js';
import { NODOS } from '../../mapa/geografia.js';
import '../estilos/vuelo.css';

const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;
export class VistaVuelo {
  constructor({ estado, dragonId, riderId }) {
    this.estado = estado;
    this.escena = new THREE.Scene();
    this.escena.name = 'Poniente_Mundo_Global';
    this.escena.background = new THREE.Color('#91a9b5');
    this.escena.fog = new THREE.Fog('#91a9b5', 7000, 38000);
    this.sol = new THREE.DirectionalLight('#fff0d6', 2.2);
    this.sol.position.set(-18000, 26000, 9000);
    this.sol.castShadow = true;
    this.sol.shadow.camera.left = -1800;
    this.sol.shadow.camera.right = 1800;
    this.sol.shadow.camera.top = 1800;
    this.sol.shadow.camera.bottom = -1800;
    this.sol.shadow.camera.near = 10;
    this.sol.shadow.camera.far = 60000;
    this.escena.add(this.sol, this.sol.target, new THREE.HemisphereLight('#d5e5ee', '#65594b', 1.25));
    const terrainSegments = ajustes.calidad === 'auto' ? ({ baja: 24, media: 40, alta: 56 }[ajustes.perfilAuto] ?? 32) : ({ baja: 24, media: 40, alta: 56, ultra: 64, personal: 40 })[ajustes.calidad] ?? 40;
    this.mundo = new MundoVolable({ scene: this.escena, dragonId, riderId, startLocation: estado.zona, streamRadius: 2, terrainSegments });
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
  iniciaCamara(cam) {
    const p = this.telemetria.position, h = this.telemetria.heading;
    const target = new THREE.Vector3(p.x, p.y - 15, p.z);
    const offset = new THREE.Vector3(-Math.sin(h) * Math.cos(this.pitchCam), Math.sin(this.pitchCam), -Math.cos(h) * Math.cos(this.pitchCam)).multiplyScalar(this.distCam);
    cam.position.copy(target).add(offset);
    cam.lookAt(target); cam.fov = 68; cam.far = 40000; cam.updateProjectionMatrix();
    this.foco.copy(target);
  }
  avanza(dt, cam) {
    if (cam.far < 40000) { cam.far = 40000; cam.updateProjectionMatrix(); }
    const forward = (pulsada('adelante') ? 1 : 0) - (pulsada('atras') ? 1 : 0) - touchAxes.y;
    const turn = (pulsada('derecha') ? 1 : 0) - (pulsada('izquierda') ? 1 : 0) + touchAxes.x;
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
    this.sol.target.position.set(p.x, 0, p.z);
    this.sol.position.set(p.x - 18000, p.y + 26000, p.z + 9000);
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
    this.mundo.dispose();
    this.escena.clear();
  }
}
