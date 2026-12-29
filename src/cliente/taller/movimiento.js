// Mesa de pruebas del movimiento: tira de fotogramas y medida de cuánto patina el pie de apoyo.
// /taller/movimiento.html?id=daenerys&vel=2   ·   ?dragon=drogon&hace=crucero|sube|planea|frena|gira
import * as THREE from 'three'; import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const q = new URLSearchParams(location.search), n = +(q.get('n') ?? 8), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#8d9298'); s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture; s.environmentIntensity = .6; const l = new THREE.DirectionalLight('#fff4e2', 3); l.position.set(6, 9, 7); s.add(l); r.setScissorTest(true);
const cols = Math.min(n, +(q.get('cols') ?? 4)), W = innerWidth / cols, H = innerHeight / Math.ceil(n / cols), c = new THREE.PerspectiveCamera(30, W / H, .1, 400), foto = i => { const x = i % cols * W, y = innerHeight - (1 + Math.floor(i / cols)) * H; r.setViewport(x, y, W, H); r.setScissor(x, y, W, H); r.render(s, c); };
if (q.get('dragon')) {
  const { Dragon } = await import('../../dragones/dragon.js'), d = new Dragon(q.get('dragon')), hace = q.get('hace') ?? 'crucero', P = { crucero: [.8], sube: [1.7], planea: [.2], frena: [1.8, 1], gira: [.8, 0, 1], salta: [1.9, 0, 0, 1], posado: [.4, 0, 0, 0, 1] }[hace]; s.add(d.raiz); d.pose = P[3] || P[4] ? 1 : 0; d.batir = P[0]; d.freno = P[1] ?? 0; d.giro = P[2] ?? 0; d.agacha = P[3] ?? 0; d.t = +(q.get('t') ?? 2); for (let i = 0; i < 120; i++) d.anima(1 / 60);
  const a = q.get('vista') === 'frente' ? [0, 6, 95] : [80, 12, 40]; c.position.set(...a); c.lookAt(0, 0, 0); const paso = +(q.get('cada') ?? .16); for (let i = 0; i < n; i++) { foto(i); for (let k = 0; k < 10; k++) d.anima(paso / 10); } console.log('amplitud', d.amp?.toFixed(2));
} else {
  const { Persona } = await import('../../personajes/persona.js'), p = new Persona(q.get('id') ?? 'daenerys'); await p.montar({ calidad: 'baja' }); s.add(p.raiz); const v = +(q.get('vel') ?? 2), dt = 1 / 60, giro = +(q.get('giro') ?? 0); p.vel = v; if (q.get('guardia')) p.enGuardia = true;
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#77736b' })); suelo.rotation.x = -Math.PI / 2; s.add(suelo);
  const paso = () => { p.raiz.rotation.y += giro * dt; p.raiz.position.x += Math.sin(p.raiz.rotation.y) * v * dt; p.raiz.position.z += Math.cos(p.raiz.rotation.y) * v * dt; p.anima(dt); p.raiz.updateMatrixWorld(true); }; for (let i = 0; i < 90; i++) paso();
  // patinazo: lo que avanza la punta del pie más bajo entre cuadro y cuadro, frente a lo que avanza el cuerpo
  const A = {}, w = new THREE.Vector3(); let aire = 0, des = 0, tot = 0, min = 9, max = -9; for (let i = 0; i < 240; i++) { paso(); let b = null; for (const L of ['Left', 'Right']) { p.h[L + 'ToeBase'].getWorldPosition(w); const o = A[L]; if (!b || w.y < b.y) b = { L, y: w.y, d: o ? Math.hypot(w.x - o.x, w.z - o.z) : 0 }; A[L] = w.clone(); } if (b.y < .06) { des += b.d; tot += v * dt; } else aire++; min = Math.min(min, b.y); max = Math.max(max, b.y); }
  console.log(`${q.get('id') ?? 'daenerys'} a ${v} m/s: patina ${(des / tot * 100).toFixed(0)} % mientras pisa, ${(aire / 2.4).toFixed(0)} % del tiempo en el aire, pie de apoyo entre ${min.toFixed(3)} y ${max.toFixed(3)} m`);
  if (q.get('golpe')) { const { GOLPES } = await import('../../personajes/persona.js'), T = GOLPES[q.get('golpe')].T; p.armada = true; for (let i = 0; i < 60; i++) paso(); p.golpe(q.get('golpe')); const o = p.raiz.position; for (let i = 0; i < n; i++) { c.position.set(o.x + 4.4, 1.35, o.z + 2.6); c.lookAt(o.x, .95, o.z); foto(i); for (let k = 0; k < 6; k++) p.anima(T / (n - 1) / 6); } document.title = 'listo'; }
  else {
  const cada = +(q.get('cada') ?? (v > 3 ? .09 : .14)); for (let i = 0; i < n; i++) { const o = p.raiz.position; c.position.set(o.x + (q.get('vista') === 'frente' ? 0 : 5.2), 1.15, o.z + (q.get('vista') === 'frente' ? 5.2 : .6)); c.lookAt(o.x, .9, o.z); foto(i); for (let k = 0; k < cada / dt; k++) paso(); }
}
}
document.title = 'listo';
