import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Dragon, DRAGONES } from '../../dragones/dragon.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#9a9a9c'); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture; s.environmentIntensity = .6; const l = new THREE.DirectionalLight('#fff', 3); l.position.set(3, 6, 5); s.add(l);
Object.keys(DRAGONES).forEach((k, i) => [0, 1].forEach(p => { const d = new Dragon(k); d.pose = p; d.t = 2; d.fase = 1 + i; d.anima(.01); d.raiz.position.set((i - 1) * 22, p ? -7 : 5, 0); d.raiz.rotation.y = .7; s.add(d.raiz); }));
const c = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .1, 300); c.position.set(0, 6, 62); c.lookAt(0, -1, 0); r.render(s, c); document.title = 'listo';
