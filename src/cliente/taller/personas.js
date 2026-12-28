// Mesa de pruebas (solo desarrollo): /taller/personas.html?ids=ned,jon&vista=cara&vel=3
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Persona } from '../../personajes/persona.js';
const q = new URLSearchParams(location.search), ids = (q.get('ids') ?? 'ned').split(','), vista = q.get('vista') ?? 'cuerpo', vel = +(q.get('vel') ?? 0), giro = +(q.get('giro') ?? 0);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#77736c'); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture; s.environmentIntensity = .5;
const l = new THREE.DirectionalLight('#fff2dd', 3); l.position.set(2, 4, 4); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.normalBias = .02; Object.assign(l.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); s.add(l);
const cara = vista === 'cara', c = new THREE.PerspectiveCamera(cara ? 20 : 26, innerWidth / innerHeight, .05, 50), sep = cara ? .42 : .95; window.err = [];
window.personasIds = []; window.personasErrores = []; const ps = []; for (const [i, id] of ids.entries()) { try { const [id0, pelo] = id.split(':'); const p = new Persona(id0); if (pelo) p.f = { ...p.f, cuerpo: { ...p.f.cuerpo, hair: pelo } }; await p.montar({ calidad: 'baja' }); window.personasIds.push(id0); p.raiz.position.x = (i - (ids.length - 1) / 2) * sep; p.raiz.rotation.y = giro; s.add(p.raiz); if (cara) p.raiz.position.y = 1.6 - p.yCabeza; p.vel = vel; p.t = i; ps.push(p); } catch (e) { window.personasErrores.push({ id, error: e?.message ?? String(e) }); console.error(id, e.stack); } }
if (cara) { c.position.set(0, 1.6, 2.6); c.lookAt(0, 1.6, 0); } else { c.position.set(0, 1.2, 4.6 * Math.max(1, ids.length / 3.2 * 1.6 / (innerWidth / innerHeight) * 1.2)); c.lookAt(0, .95, 0); }
for (let k = 0; k < 40; k++) for (const p of ps) p.anima(.033); r.render(s, c); console.log('tri', r.info.render.triangles, 'calls', r.info.render.calls); document.title = 'listo';
