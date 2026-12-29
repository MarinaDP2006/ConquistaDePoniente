// Mesa de pruebas de las monturas: /taller/silla.html[?id=syrax&v=lado|atras|frente|cabeza|todo&dos=1&pose=0..1&quien=rhaenyra]
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Dragon } from '../../dragones/dragon.js';
import { ensilla, sienta } from '../../dragones/montura.js';
import { Persona } from '../../personajes/persona.js';
const qs = new URLSearchParams(location.search), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#8d9298'); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture; s.environmentIntensity = .55; const l = new THREE.DirectionalLight('#fff4e2', 3.2); l.position.set(6, 9, 7); s.add(l);
const D = new Dragon(qs.get('id') ?? 'syrax'); D.t = 2; D.fase = 1.2; D.pose = +(qs.get('pose') ?? 1); D.anima(.01); s.add(D.raiz); const t0 = performance.now(), a = ensilla(D, qs.has('dos')), ms = performance.now() - t0, gente = [];
for (const [id, d] of [[qs.get('quien') ?? D.d.jinete, false], ...qs.has('dos') ? [['tyrion', true]] : []]) if (id !== 'nadie') { const y = new Persona(id); await y.montar({ calidad: 'alta' }); y.monta = true; s.add(y.raiz); gente.push([y, d]); }
for (let k = 0; k < 60; k++) for (const [y, d] of gente) { y.anima(.03); sienta(a, D.raiz, y, d); } if (!gente.length) { D.raiz.updateMatrixWorld(true); a.riendas.tensa(null, null); }
const c = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, .05, 300), o = a.getWorldPosition(new THREE.Vector3()), V = { lado: [[3.4, 1.1, 1.6], [0, 0, 0]], izq: [[4, .9, -.8], [0, -.3, 0]], atras: [[1.6, 1.3, -3.2], [0, .1, 0]], frente: [[-1.5, 1.4, 3.1], [0, 0, 0]], ojos: [[0, .75, -.02], [0, -.2, 1.5]], todo: [[13, 5, 15], [0, 0, 3]] }, v = qs.get('v') ?? 'lado';
if (v === 'cabeza') { const h = D.cabeza.getWorldPosition(new THREE.Vector3()); c.position.copy(h).add(new THREE.Vector3(5.5, 2, 2)); c.lookAt(h.x, h.y - .3, h.z - .3); } else { const [p, q] = V[v]; c.position.copy(o).add(new THREE.Vector3(...p)); c.lookAt(o.clone().add(new THREE.Vector3(...q))); }
await new Promise(z => setTimeout(z, 1500)); r.render(s, c); let n = 0; D.raiz.traverse(m => { if (m.isMesh && !m.isSkinnedMesh) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; }); console.log('montura', ms.toFixed(0), 'ms', n, 'tris'); document.title = 'listo';
