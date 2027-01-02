// La sombra de lo que se mueve en la tarjeta. Babylon la saca del programa entero del material: calculaba soles, reflejos, lluvia y niebla para acabar escribiendo solo la profundidad,
// y uno distinto por material. Aquí se corta en cuanto se sabe si el punto existe (recorte de hojas y pelo), y los que quedan iguales se comparten.
import { ShadowDepthWrapper } from '@babylonjs/core/Materials/shadowDepthWrapper.js';
const DESDE = '#define CUSTOM_FRAGMENT_BEFORE_LIGHTS', HASTA = '#define CUSTOM_FRAGMENT_MAIN_END';
const corta = f => { const a = f.indexOf(DESDE), b = f.lastIndexOf(HASTA); return a < 0 || b < a ? f : f.slice(0, a) + f.slice(b); };
/** Huella corta del código: guardarlo entero serían varios megas. */
const huella = t => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length; };
export class Sombra extends ShadowDepthWrapper {
  _makeEffect(sub, ...r) {
    const e = this._getBaseEffect(sub)?.[0], f = e?._fragmentSourceCodeBeforeMigration; if (!f) return super._makeEffect(sub, ...r);
    e._fragmentSourceCodeBeforeMigration = corta(f); try { return super._makeEffect(sub, ...r); } finally { e._fragmentSourceCodeBeforeMigration = f; }
  }
  /** Mismo código y mismos datos, mismo programa. Se pide con el código ya cortado. */
  _getSourceEffectToken(e) { return 'sombra' + huella([e.vertexSourceCodeBeforeMigration, e.fragmentSourceCodeBeforeMigration, e.getUniformNames(), e.getSamplers?.(), e.getAttributesNames?.()].join('\u0001')); }
}
