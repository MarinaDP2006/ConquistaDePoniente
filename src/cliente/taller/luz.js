// Mesa de luz del vuelo, con el motor y la escena del juego: /taller/luz.html?id=altojardin&hora=17&g=20 (grados respecto al sol)&alto=90&lejos=420[&dragon=syrax][&cielo=oro][&calidad=alta]
import * as THREE from 'three';
const q = new URLSearchParams(location.search); localStorage.setItem('poniente.ajustes', JSON.stringify({ calidad: 'personal', escala: 100, sombras: 'alta', aa: 'msaa4', vegetacion: 'alta', reducir: true, pos: q.get('pos') !== '0' }));
const { Motor } = await import('../nucleo/motor.js'), { VistaVuelo } = await import('../escenas/vuelo.js'), { nueva } = await import('../nucleo/estado.js');
const m = new Motor(document.querySelector('canvas')); m.congela = true; const v = new VistaVuelo({ estado: nueva('targaryen', 'daenerys'), dragonId: q.get('dragon') ?? 'drogon', render: m.r, ...(q.has('cielo') && { cielo: q.get('cielo') }) }); await v.sube();
window.L = { v, m, THREE, async va(b) {
  const q = new URLSearchParams(b), n = (k, d) => +(q.get(k) ?? d), h = n('hora', 17), S = v.mundo.state, id = q.get('id') ?? 'altojardin', sitio = v.sitio(id), T = performance.now(); m.vista = null; v.jornada.fuerza(h); v.jornada.avanza(0, h, true);
  const d = v.cielo.dir, r = Math.atan2(d.x, d.z) + n('g', 20) * Math.PI / 180, l = n('lejos', 420), X = sitio.x - Math.sin(r) * l, Z = sitio.z - Math.cos(r) * l, Y = Math.max(v.cota(sitio.x, sitio.z), v.cota(X, Z)) + n('alto', 90);
  const pon = () => { S.position.x = X; S.position.z = Z; S.position.y = Y; S.heading = r; S.velocity.x = S.velocity.z = 0; v.yawCam = n('lado', 0); v.pitchCam = n('pica', .2); }; let i = 0;
  for (; i < 260 && (i < 50 || !v.suelo.l[1].m.visible || v.suelo.l[1].obra || v.cascadas.obra || !v.mundo.streamer.landmarks.has(id) || v.mundo.streamer.pending.length); i++) { pon(); v.avanza(.05, m.cam); if (i % 6 === 5) await new Promise(r => setTimeout(r, 1)); }
  m.vista = v; v.cielo.nubla(m.r, m.cam.position, true); console.log('sol', id, h, d.toArray().map(x => x.toFixed(2)).join(' '), 'pasos', i, Math.round(performance.now() - T) + ' ms');
} };
await L.va(location.search); requestAnimationFrame(() => requestAnimationFrame(() => { document.title = 'listo'; }));
