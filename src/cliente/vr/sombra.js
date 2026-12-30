// La sombra del sol en las gafas: se echa una vez y se queda, porque ni las torres ni el sol se mueven. Se vuelve a echar al cambiar de sitio, al alejarse o si cambia la luz. Quien camina no entra: su sombra se quedaría clavada en el suelo.
import * as THREE from 'three';
import { ajustes } from '../nucleo/ajustes.js';
const LADO = 62, LEJOS = 24;
/** En las gafas la calidad baja también la lleva, que así cuesta poco. Se quita eligiendo «Sin sombras» a mano. */
export const quiereSombra = () => ajustes.calidad !== 'personal' || ajustes.sombras !== 'no';
export class SombraFija {
  constructor(r) { this.r = r; this.c = new THREE.Vector3(); this.olvida(); }
  olvida() { this.de = null; this.luz = ''; this.t = 0; this.veces = 0; }
  /** Antes de dibujar. Devuelve cómo dejar la escena después, o nada si la sombra que hay sirve. */
  echa(escena, sol, foco, dt) {
    if (!sol?.castShadow || !sol.parent) return null; const cielo = escena.userData.cielo, luz = cielo ? cielo.dir.toArray().map(v => v.toFixed(2)).join() : ''; this.t += dt;
    const nueva = this.de !== escena, toca = nueva || luz !== this.luz || cielo && this.c.distanceTo(foco) > LEJOS || this.repasa && this.t > 2.5; /* la segunda pasada recoge lo que llegó tarde */ if (!toca) return null;
    this.repasa = nueva; this.de = escena; this.luz = luz; this.t = 0; this.veces++; this.c.copy(foco); const fuera = [];
    if (cielo) { const c = sol.shadow.camera; Object.assign(c, { left: -LADO, right: LADO, top: LADO, bottom: -LADO, near: 1, far: 500 }); c.updateProjectionMatrix(); sol.target.position.copy(foco); sol.position.copy(foco).addScaledVector(cielo.dir, 220); sol.target.updateMatrixWorld(); sol.updateMatrixWorld(); }
    for (const h of escena.children) { let vivo = false; h.traverse(o => { vivo ||= o.isSkinnedMesh || !!o.geometry?.attributes.anda; }); if (vivo) h.traverse(o => { if (o.isMesh && o.castShadow) { o.castShadow = false; fuera.push(o); } }); }
    this.r.shadowMap.needsUpdate = true; return () => { for (const o of fuera) o.castShadow = true; };
  }
}
