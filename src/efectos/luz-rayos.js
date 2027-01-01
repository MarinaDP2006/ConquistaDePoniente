// Luz trazada con rayos: recoge la piedra y la tierra de un lugar, se la da al trazador en otro hilo y reparte el resultado a todo lo que se dibuja, quieto o en movimiento, con una rejilla de sondas.
// No es el trazado por hardware de una tarjeta RTX, que ni el navegador ni unas Quest ofrecen: los rayos se lanzan una vez al entrar, y lo que cuesta después es leer tres texturas.
import * as THREE from 'three';
import { LIGERO } from '../mundo/recorte.js';
import { ajustes, alCambiar } from '../cliente/nucleo/ajustes.js';
const C = THREE.ShaderChunk, cambia = (k, a, b) => { if (!C[k].includes(a)) throw new Error('Three.js ha cambiado: ' + k); C[k] = C[k].replace(a, b); };
// Three.js ya sabe pasar una rejilla de sondas a cualquier material. Se cambia cómo se lee: tres capas en vez de siete, y sustituye a la luz de ambiente en vez de sumarse.
C.lightprobes_pars_fragment = `#if NUM_LIGHT_PROBE_GRIDS > 0
uniform vec3 uDia;uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
vec4 luzRayos(vec3 p,vec3 n){vec3 g=probesMax[0]-probesMin[0],r=probesResolution[0],e=g/r,q=p+n*e*.5,b=min(q-probesMin[0],probesMax[0]-q)/e;float k=smoothstep(.2,2.5,min(b.x,min(b.y,b.z)))*probesIntensity[0];if(k<=0.)return vec4(0.);
vec3 u=clamp((q-probesMin[0])/g,.5/r,1.-.5/r);float P=r.z+2.,z=u.z*r.z+1.,D=3.*P;vec4 a=textureLod(probesSH[0],vec3(u.xy,z/D),0.),c=textureLod(probesSH[0],vec3(u.xy,(z+P)/D),0.),d=textureLod(probesSH[0],vec3(u.xy,(z+2.*P)/D),0.),m=vec4(1.,n.y,n.z,n.x);return vec4(max(vec3(dot(a,m),dot(c,m),dot(d,m)),vec3(a.x,c.x,d.x)*.22)*1.35*uDia,k);}
#endif`;
{ const a = C.lights_fragment_begin.indexOf('#if NUM_LIGHT_PROBE_GRIDS > 0'), f = '#pragma unroll_loop_end', b = C.lights_fragment_begin.lastIndexOf(f, C.lights_fragment_begin.indexOf('#if defined( RE_IndirectSpecular )', a)), c = C.lights_fragment_begin.indexOf('#endif', b); if (a < 0 || b < 0 || c < 0) throw new Error('Three.js ha cambiado: lights_fragment_begin');
  C.lights_fragment_begin = C.lights_fragment_begin.slice(0, a) + `#if NUM_LIGHT_PROBE_GRIDS > 0
	vec4 lzR=luzRayos(((vec4(geometryPosition,1.)-viewMatrix[3])*viewMatrix).xyz,transformNormalByInverseViewMatrix(geometryNormal,viewMatrix));vec3 lzA=irradiance;irradiance=mix(irradiance,lzR.rgb,lzR.a);
	` + C.lights_fragment_begin.slice(c); }
// Una llama no es un punto: pegada a la pared, la quemaba hasta dejarla blanca.
cambia('lights_pars_begin', 'max( pow( lightDistance, decayExponent ), 0.01 )', 'max( pow( lightDistance, decayExponent ), 1.6 )');
// Una antorcha que no llega hasta aquí no se calcula: eran ocho por píxel, con todo su brillo, aunque ardieran a cien metros.
cambia('lights_fragment_begin', 'RE_Direct( directLight,', 'if(directLight.visible)RE_Direct( directLight,');
cambia('lights_fragment_maps', 'irradiance += getIBLIrradiance( geometryNormal );', `
#if NUM_LIGHT_PROBE_GRIDS > 0
			vec3 lzI=getIBLIrradiance(geometryNormal);lzA+=lzI;irradiance+=lzI*(1.-lzR.a)+lzA*.28*lzR.a;/* el ojo se hace a la sombra: un resto de la luz de antes */
#else
			irradiance += getIBLIrradiance( geometryNormal );
#endif`);
// Lo que no ve el cielo tampoco lo refleja.
cambia('lights_fragment_maps', 'radiance += iblRadiance;', `
#if NUM_LIGHT_PROBE_GRIDS > 0
	iblRadiance*=mix(1.,sqrt(clamp(dot(lzR.rgb,vec3(.3,.6,.1))/max(1e-4,dot(lzA,vec3(.3,.6,.1))),0.,1.)),lzR.a);
#endif
	radiance += iblRadiance;`);
const M = new THREE.Matrix4(), V = new THREE.Vector3(), medias = new WeakMap(); let g2;
/** Color medio de una textura, en lineal. */
function media(t) { const i = t?.image; if (!i || !(i.width > 0)) return null; if (medias.has(i)) return medias.get(i); let c = null; try { if (!g2) { const l = document.createElement('canvas'); l.width = l.height = 8; g2 = l.getContext('2d', { willReadFrequently: true }); } g2.clearRect(0, 0, 8, 8); g2.drawImage(i, 0, 0, 8, 8); const d = g2.getImageData(0, 0, 8, 8).data, q = new THREE.Color(), s = [0, 0, 0]; let n = 0; for (let k = 0; k < 256; k += 4) { if (d[k + 3] < 40) continue; q.setRGB(d[k] / 255, d[k + 1] / 255, d[k + 2] / 255, THREE.SRGBColorSpace); s[0] += q.r; s[1] += q.g; s[2] += q.b; n++; } c = n ? s.map(v => v / n) : null; } catch { /* una textura que no se deja leer cuenta como blanca */ } medias.set(i, c); return c; }
const lista = c => [c.r, c.g, c.b], vale = m => m && !m.transparent && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial);
/** Triángulos del lugar, en el mundo, con el color de cada material. */
export function recoge(esc, caja, orilla) {
  const mats = [], ind = new Map(), trozos = []; let n = 0; const B = new THREE.Box3(), z = caja.clone().expandByScalar(orilla); esc.updateMatrixWorld(true);
  esc.traverse(o => { const g = o.geometry, m = o.material; if (!o.isMesh || o.isSkinnedMesh || !o.visible || o.userData.sinRayos || !vale(m) || !g?.attributes.position) return; if (!ind.has(m)) { ind.set(m, mats.length); const t = m.userData.tinte, a = media(m.map) ?? [1, 1, 1], c = lista(t ?? m.color).map((v, k) => Math.min(.9, (v * a[k]) ** .8 * (m.metalness > .5 ? .6 : 1))), e = m.emissive && m.emissiveIntensity > 0 && !m.emissiveMap ? lista(m.emissive).map(v => v * m.emissiveIntensity) : null; mats.push({ c, op: m.alphaTest > 0 ? .45 : 1, e: e && o.isInstancedMesh ? null : e, doble: m.side === 2 }); }
    const p = g.attributes.position, ix = g.index, T = (ix ? ix.count : p.count) / 3 | 0, k = o.isInstancedMesh ? o.count : 1; if (T * k > 260000 && k > 1) return; g.boundingBox ?? g.computeBoundingBox();
    for (let i = 0; i < k; i++) { M.copy(o.matrixWorld); if (o.isInstancedMesh) { const q = new THREE.Matrix4(); o.getMatrixAt(i, q); M.multiply(q); } if (!B.copy(g.boundingBox).applyMatrix4(M).intersectsBox(z)) continue; const s = new Float32Array(T * 9); let w = 0; for (let j = 0; j < T; j++) { const a = w; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let v = 0; v < 3; v++) { V.fromBufferAttribute(p, ix ? ix.getX(j * 3 + v) : j * 3 + v).applyMatrix4(M); s[w++] = V.x; s[w++] = V.y; s[w++] = V.z; x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); z0 = Math.min(z0, V.z); z1 = Math.max(z1, V.z); } if (x1 < z.min.x || x0 > z.max.x || z1 < z.min.z || z0 > z.max.z) w = a; } if (w) { trozos.push([s.subarray(0, w), ind.get(m)]); n += w / 9; } } });
  const p = new Float32Array(n * 9), m = new Uint16Array(n); let i = 0; for (const [s, k] of trozos) { p.set(s, i * 9); m.fill(k, i, i += s.length / 9); } return { p, m, mats };
}
const quiere = () => ajustes.rayos === 'si' || ajustes.rayos !== 'no' && (LIGERO || (ajustes.calidad === 'auto' ? ajustes.perfilAuto : ajustes.calidad) !== 'baja');
/** Una por lugar. Se mete en la escena desde el principio, apagada: así los materiales se compilan una sola vez. */
export class LuzRayos extends THREE.Object3D {
  constructor(esc, datos) {
    super(); this.isLight = this.isLightProbeGrid = true; this.priority = 0; this.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -1e4, -1), new THREE.Vector3(1, -9999, 1)); this.resolution = new THREE.Vector3(1, 1, 1); this.intensity = 0; this.meta = 0; this.esc = esc; this.datos = datos; this.texture = this.capa(new Uint16Array(4 * 9), 1, 1, 9); this.esc.add(this); this.quita = alCambiar(() => this.mira()); this.mira();
  }
  capa(d, x, y, z) { const t = new THREE.Data3DTexture(d, x, y, z); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
  mira() { const si = quiere(); this.meta = si && this.lista ? 1 : 0; if (si && !this.hilo && !this.lista) this.lanza(); }
  lanza() {
    const { caja, tope, orilla = 60, cielo, sol, focos, areas, agua = null, ambiente, vueltas = LIGERO ? [6, 6, 6, 24, 24] : [6, 6, 6, 24, 32, 48] } = this.datos(), t = caja.getSize(new THREE.Vector3()), e = Math.max(this.minimo ?? .6, Math.cbrt(t.x * t.y * t.z / tope)), n = [t.x, t.y, t.z].map(v => Math.max(4, Math.round(v / e))), o = recoge(this.esc, caja, orilla); this.caja = caja; this.n = n;
    this.hilo = new Worker(new URL('./trazador.hilo.js', import.meta.url), { type: 'module' }); this.hilo.onerror = x => { console.warn('La luz trazada no arranca:', x.message); this.hilo = null; }; this.hilo.onmessage = ({ data: d }) => { this.pon(d); if (d.vuelta === d.de) this.hilo = null; };
    this.hilo.postMessage({ o: { ...o, cielo, sol, focos: focos ?? [], areas: areas ?? [], agua, ambiente, caja: { min: caja.min.toArray(), max: caja.max.toArray() }, n }, vueltas, desde: 3 }, [o.p.buffer, o.m.buffer]);
  }
  pon({ atlas, ...d }) { const [x, y, z] = this.n; if (!this.lista) { this.texture.dispose(); this.texture = this.capa(atlas, x, y, (z + 2) * 3); this.boundingBox.copy(this.caja); this.resolution.set(x, y, z); this.lista = true; } else { this.texture.image.data = atlas; this.texture.needsUpdate = true; } this.dice = d; this.mira(); }
  avanza(dt) { if (this.intensity !== this.meta) { const k = this.meta - this.intensity; this.intensity = Math.abs(k) < .01 ? this.meta : this.intensity + k * (1 - Math.exp(-2.2 * dt)); } }
  suelta() { this.hilo?.terminate(); this.hilo = null; this.quita(); this.texture.dispose(); this.removeFromParent(); }
}
/** Un castillo entero: cielo, sol y todos sus fuegos. */
export const luzDeZona = z => new LuzRayos(z.escena, () => {
  const c = new THREE.Box3(), A = z.obra.col.filter(q => q.tipo !== 'arbol' && Math.hypot(q.x, q.z) < 100); for (const q of A) { const r = Math.min(q.r ?? 2, 12); c.expandByPoint(V.set(q.x - r, Math.max(q.y0, z.terr.y(q.x, q.z)), q.z - r)); c.expandByPoint(V.set(q.x + r, Math.min(q.y1, z.terr.y(q.x, q.z) + 45), q.z + r)); } if (c.isEmpty()) c.set(new THREE.Vector3(-30, 0, -30), new THREE.Vector3(30, 20, 30)); c.min.x = Math.max(c.min.x, -100); c.min.z = Math.max(c.min.z, -100); c.max.x = Math.min(c.max.x, 100); c.max.z = Math.min(c.max.z, 100); c.expandByVector(new THREE.Vector3(8, 5, 8));
  const k = z.cielo.c, col = n => lista(new THREE.Color(k[n])), B = z.base, gris = n => { const [r, g, b] = col(n), l = r * .3 + g * .59 + b * .11; return [r + (l * 1.04 - r) * .5, g + (l - g) * .5, b + (l * .95 - b) * .5]; }, foc = new Set(z.obra.focos ?? []);
  return { caja: c, tope: LIGERO ? 26000 : 60000, agua: z.d.agua ?? null, cielo: { alto: gris('alto'), medio: gris('medio'), bajo: gris('bajo'), sol: col('sol'), nube: col('nube'), cub: k.cub, env: B.env, base: lista(B.color).map(v => v * B.hemi / Math.PI), dir: B.dir }, sol: { dir: B.dir, c: col('sol').map(v => v * k.luz) },
    focos: (z.obra.luces ?? []).map(l => ({ p: [l.x, l.y + .5, l.z], c: lista(new THREE.Color('#ff9340')).map(v => v * 14 * (l.s ?? 1)), lejos: 16, dec: 1.8, ya: [...foc].some(f => Math.hypot(f.position.x - l.x, f.position.z - l.z) < .01) })) };
});
/** Una sala: lo que entra por las ventanas, lo que arde dentro y un resto de penumbra que se pierde en los rincones. */
export const luzDeSala = I => new LuzRayos(I.escena, () => {
  const c = new THREE.Box3(), b = new THREE.Box3(); I.escena.updateMatrixWorld(true); I.escena.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || !vale(o.material) || o.userData.sinRayos) return; b.setFromObject(o); if (b.getSize(V).length() < 260) c.union(b); }); if (c.isEmpty()) c.set(new THREE.Vector3(-8, 0, -8), new THREE.Vector3(8, 6, 8)); c.min.max(new THREE.Vector3(-45, -40, -140)); c.max.min(new THREE.Vector3(45, 26, 60)); c.expandByScalar(1.2);
  let h = null; I.escena.traverse(o => { if (o.isHemisphereLight) h = o; }); const k = I.zona.cielo?.c, sol = lista(new THREE.Color(k?.sol ?? '#fff1da')).map(v => v * 2.6 * Math.min(3.4, Math.max(1, k?.luz ?? 2)) * (I.zona.jornada?.claro ?? 1)), f = lista(h?.color ?? new THREE.Color('#d9dfe8')), t = lista(h?.groundColor ?? new THREE.Color('#7a5f48')), q = (h?.intensity ?? 2) / Math.PI * .62, ya = I.focos.map(l => { l.updateWorldMatrix(true, false); const p = new THREE.Vector3().setFromMatrixPosition(l.matrixWorld); return { p: p.toArray(), c: lista(l.color).map(v => v * (l.userData.b ?? l.intensity)), lejos: l.distance || 30, dec: l.decay, ya: true }; });
  return { caja: c, tope: LIGERO ? 9000 : 22000, orilla: 2, cielo: null, sol: null, focos: [...ya, ...(I.o.luces ?? []).filter(l => !ya.some(y => Math.hypot(y.p[0] - l.x, y.p[2] - l.z) < .1)).map(l => ({ p: [l.x, l.y + .4, l.z], c: lista(new THREE.Color('#ff9340')).map(v => v * 9 * (l.s ?? 1)), lejos: 12, dec: 1.8 }))], areas: I.haces.map(([x, y, z, ry, w, a]) => ({ p: [x + Math.sin(ry) * .3, y, z + Math.cos(ry) * .3], n: [Math.sin(ry), 0, Math.cos(ry)], w, h: a, c: sol })), ambiente: { c: f.map((v, i) => (v * .6 + t[i] * .4) * q), alcance: 5 }, vueltas: LIGERO ? [8, 8, 8, 40, 60] : [8, 8, 8, 48, 80, 120] };
});
