// Lupa sobre las manos (solo desarrollo): /taller/mano.html?id=daemon&arma=1&vistas=8
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import '../../personajes/tropas.js'; import { Persona } from '../../personajes/persona.js'; import * as A from '../../personajes/armas.js';
const q = new URLSearchParams(location.search), W = innerWidth, H = innerHeight, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#a39d92'); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture; const l = new THREE.DirectionalLight('#fff', 4); l.position.set(2, 4, 4); s.add(l);
if (q.has('vr')) { // las manos que se ven con las gafas: /taller/mano.html?vr=robert,daenerys&cierra=0
  const { manoDe } = await import('../vr/manos-propias.js'), ids = q.get('vr').split(','), co = +(q.get('col') ?? 4), fi = Math.ceil(ids.length / co), c = new THREE.PerspectiveCamera(26, W / co / (H / fi), .02, 20); r.setScissorTest(true);
  for (const [i, id] of ids.entries()) { const p = new Persona(id); await p.montar({ calidad: 'baja' }); const G = new THREE.Group(); for (const [L, x] of [['Left', -.13], ['Right', .13]]) { const m = manoDe(p, L, new Set((p.taller.manos ?? []).map(q => q.obj))); m.g.position.x = x; m.g.rotation.x = +(q.get('rx') ?? 1.35); G.add(m.g); s.add(G); m.cierra(+(q.get('cierra') ?? 0)); if (q.has('arma') && L === 'Right') m.coge(A.espada({ l: .88 })); } const x = (i % co) * W / co, y = (fi - 1 - (i / co | 0)) * H / fi; r.setViewport(x, y, W / co, H / fi); r.setScissor(x, y, W / co, H / fi); const pr = +(q.get('palma') ?? 0); c.position.set(0, pr ? -.75 : .8, pr ? .1 : .3); c.lookAt(0, 0, .02); r.render(s, c); s.remove(G); }
  document.title = 'listo'; throw new Error('fin');
}
const p = new Persona(q.get('id') ?? 'daemon'); await p.montar(); s.add(p.raiz); if (q.has('arma')) { const e = await A.espada({ l: .88 }); p.enMano(e, 'Right', new THREE.Euler(+(q.get('rx') ?? 1.35), 0, 0)); p.guarda(true); p.enGuardia = p.armada = true; } for (let i = 0; i < 60; i++) p.anima(.033); p.raiz.updateMatrixWorld(true);
const c = new THREE.PerspectiveCamera(30, W / 4 / (H / 2), .02, 20), v = new THREE.Vector3(); r.autoClear = false; r.setScissorTest(true); let k = 0;
for (const L of ['Right', 'Left']) for (const a of [-1.2, 0, 1.2, 3]) { p.h[L + 'HandMiddle1'].getWorldPosition(v); const x = (k % 4) * W / 4, y = (1 - (k >> 2)) * H / 2; k++; r.setViewport(x, y, W / 4, H / 2); r.setScissor(x, y, W / 4, H / 2); r.clear(); c.position.set(v.x + Math.sin(a) * .75, v.y + .22, v.z + Math.cos(a) * .75); c.lookAt(v); r.render(s, c); }
document.title = 'listo';
