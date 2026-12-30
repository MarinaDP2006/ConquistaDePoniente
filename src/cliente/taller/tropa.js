// Mesa de pruebas (solo desarrollo): /taller/tropa.html?ids=guardia-stark,guardia-tully&celda=.034&clip=vela&d=5
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { hornea, Multitud } from '../../personajes/multitud.js';
const q = new URLSearchParams(location.search), ids = (q.get('ids') ?? 'guardia-stark').split(','), clip = q.get('clip') ?? 'vela', d = +(q.get('d') ?? 5);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#77736c'); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture; s.environmentIntensity = .5;
const l = new THREE.DirectionalLight('#fff2dd', 3); l.position.set(2, 4, 4); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.normalBias = .02; Object.assign(l.shadow.camera, { left: -6, right: 6, top: 4, bottom: -4 }); s.add(l);
const n = +(q.get('n') ?? 2), W = ids.length * n * .95; let k = 0; for (const id of ids) { const h = await hornea(id, [clip], +(q.get('celda') ?? .034)), m = new Multitud(h, n); console.log(id, 'vertices', h.N, 'caras', h.caras); m.l.forEach((f, i) => { f.clip = clip; f.p.set((k++ + .5) * .95 - W / 2, 0, 0); f.r = +(q.get('giro') ?? .15); f.t = +(q.get('t') ?? 1) + i * .4; }); m.avanza(0); s.add(m.m); }
const c = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .05, 60); c.position.set(0, 1.35, d); c.lookAt(0, 1, 0); r.compile(s, c); r.render(s, c); document.title = 'listo';
