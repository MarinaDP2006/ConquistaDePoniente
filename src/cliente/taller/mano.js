// Lupa sobre las manos (solo desarrollo): /taller/mano.html?id=daemon&arma=1&vistas=8
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import '../../personajes/tropas.js'; import { Persona } from '../../personajes/persona.js'; import * as A from '../../personajes/armas.js';
const q = new URLSearchParams(location.search), W = innerWidth, H = innerHeight, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#a39d92'); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture; const l = new THREE.DirectionalLight('#fff', 4); l.position.set(2, 4, 4); s.add(l);
const p = new Persona(q.get('id') ?? 'daemon'); await p.montar(); s.add(p.raiz); if (q.has('arma')) { const e = await A.espada({ l: .88 }); p.enMano(e, 'Right', new THREE.Euler(+(q.get('rx') ?? 1.35), 0, 0)); p.guarda(true); p.enGuardia = p.armada = true; } for (let i = 0; i < 60; i++) p.anima(.033); p.raiz.updateMatrixWorld(true);
const c = new THREE.PerspectiveCamera(30, W / 4 / (H / 2), .02, 20), v = new THREE.Vector3(); r.autoClear = false; r.setScissorTest(true); let k = 0;
for (const L of ['Right', 'Left']) for (const a of [-1.2, 0, 1.2, 3]) { p.h[L + 'HandMiddle1'].getWorldPosition(v); const x = (k % 4) * W / 4, y = (1 - (k >> 2)) * H / 2; k++; r.setViewport(x, y, W / 4, H / 2); r.setScissor(x, y, W / 4, H / 2); r.clear(); c.position.set(v.x + Math.sin(a) * .75, v.y + .22, v.z + Math.cos(a) * .75); c.lookAt(v); r.render(s, c); }
document.title = 'listo';
