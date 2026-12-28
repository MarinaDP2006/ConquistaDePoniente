// Mesa de pruebas: /taller/zonas.html?id=invernalia&v=aire|suelo[&cam=x,y,z&mira=x,y,z] (alturas sobre el suelo del recinto)
import * as THREE from 'three';
import { Zona } from '../../mundo/zona.js';
const q = new URLSearchParams(location.search), id = q.get('id'), v = q.get('v') ?? 'aire';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(devicePixelRatio); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .9; document.body.append(r.domElement);
const z = new Zona(id), T0 = performance.now(); await z.carga(r, { calidad: 'alta', vegetacion: 'alta', sombras: 'alta' });
const c = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .1, 4000), [x, k, ry] = z.d.inicio, y = z.suelo(x, k, z.terr.y(x, k));
const tres = (k, d) => { const [a, b, e] = (q.get(k) ?? d).split(',').map(Number); return [a, y + b, e]; }; if (v === 'aire') { c.position.set(...tres('cam', '130,95,190')); c.lookAt(...tres('mira', '0,12,-20')); } else { c.position.set(x - Math.sin(ry) * 5, y + 2.6, k - Math.cos(ry) * 5); c.lookAt(x + Math.sin(ry) * 20, y + 5, k + Math.cos(ry) * 20); }
z.avanza(0, v === 'aire' ? new THREE.Vector3(0, y, 0) : new THREE.Vector3(x, y, k), c, v === 'aire' ? 150 : 55); r.render(z.escena, c); console.log(id, 'ms', Math.round(performance.now() - T0), 'tri', r.info.render.triangles, 'calls', r.info.render.calls); document.title = 'listo';
