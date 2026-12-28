// Mesa de pruebas: /taller/dragones.html[?id=drogon&v=cara|fuego|perfil]
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Dragon, DRAGONES, Fuego } from '../../dragones/dragon.js';
const qs = new URLSearchParams(location.search), v = qs.get('v') ?? 'perfil', ids = qs.get('id') ? [qs.get('id')] : Object.keys(DRAGONES);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.autoClear = false; document.body.append(r.domElement);
const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture, W = innerWidth / ids.length; r.setScissorTest(true);
ids.forEach((id, i) => {
  const s = new THREE.Scene(); s.background = new THREE.Color('#8d9298'); s.environment = env; s.environmentIntensity = .55; const l = new THREE.DirectionalLight('#fff4e2', 3.4); l.position.set(6, 9, 7); s.add(l); const c = new THREE.PerspectiveCamera(30, W / innerHeight, .1, 300);
  const pon = (p, y, ry) => { const d = new Dragon(id); d.pose = p; d.t = 2; d.fase = 1.2; if (v !== 'perfil') d.fauces = v === 'fuego' ? 1 : .35; d.anima(.01); d.raiz.position.y = y; d.raiz.rotation.y = ry; s.add(d.raiz); d.raiz.updateMatrixWorld(true); return d; };
  if (v === 'perfil') { pon(0, 11, .9); pon(1, -10, .9); { const a = id === 'caraxes' ? 5 : 1; c.position.set(a, 4, 142); c.lookAt(a, 2, 0); }; } else { const d = pon(1, 0, .75), b = d.boca(), q = d.cabeza.getWorldPosition(new THREE.Vector3()); if (v === 'cara') { c.position.copy(q).add(new THREE.Vector3(3, 1, 15)); c.lookAt(q.x + 1.2, q.y, q.z); } else { const f = new Fuego(s, d.d.fuego), dir = new THREE.Vector3(Math.sin(.75), -.02, Math.cos(.75)); f.on = true; for (let k = 0; k < 60; k++) f.paso(.03, b, dir); c.position.copy(b).add(new THREE.Vector3(8, 4, 44)); c.lookAt(b.x + 8, b.y, b.z + 4); } }
  r.setViewport(i * W, 0, W, innerHeight); r.setScissor(i * W, 0, W, innerHeight); r.clear(); r.render(s, c); console.log(id, r.info.render.triangles);
}); document.title = 'listo';
