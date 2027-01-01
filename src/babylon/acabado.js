// El último toque de la pantalla: alisa los bordes, da el color de la casa, oscurece las esquinas y corrige para quien no distingue colores.
import { PostProcess } from '@babylonjs/core/PostProcesses/postProcess.js';
import { Effect } from '@babylonjs/core/Materials/effect.js';
import { pone } from './traductor.js';
let hecho = false;
export class Acabado {
  /** `P.gusto.final`: el mismo sombreador y los mismos valores que usaba el juego. */
  constructor(P, cam) {
    const F = P.gusto.final; if (!F) return; if (!hecho) { hecho = true; Effect.ShadersStore.acabadoFragmentShader = F.fragmentShader.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D textureSampler;').replace(/\btDiffuse\b/g, 'textureSampler').replace('varying vec2 u;', 'varying vec2 vUV;\n#define u vUV\n'); }
    const t = { sim: 'mat3', cor: 'mat3', on: 'float', vin: 'float', px: 'vec2' }; this.p = new PostProcess('acabado', 'acabado', Object.keys(t), null, 1, cam, 2, P.motor); this.p.onApply = e => { for (const [n, q] of Object.entries(t)) pone(e, n, q, F.uniforms[n].value); };
  }
  suelta(cam) { this.p?.dispose(cam); this.p = null; }
}
