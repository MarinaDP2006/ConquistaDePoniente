// Censo de manos: todo personaje, soldado y vecino tiene dos manos y diez dedos a la vista, con guante o sin él.
// Uso: node pruebas/manos.mjs [parte/de] — por ejemplo 1/2 y 2/2 para repartirlo en dos.
import { chromium } from './playwright.mjs';
import { fileURLToPath } from 'node:url'; import { createServer } from 'vite';
const [yo, de] = (process.argv[2] ?? '1/1').split('/').map(Number), raiz = fileURLToPath(new URL('..', import.meta.url));
const sv = await createServer({ server: { port: 5190 + yo, host: '127.0.0.1', hmr: false }, cacheDir: `node_modules/.vite-manos-${yo}`, logLevel: 'error' }); await sv.listen();
const url = sv.resolvedUrls.local[0], nav = await chromium.launch(), p = await nav.newPage(), err = []; p.setDefaultTimeout(120000); p.on('pageerror', e => err.push(e.message));
await p.route('**/censo', r => r.fulfill({ contentType: 'text/html', body: `<!doctype html><script type="module">import { FICHAS } from '/@fs${raiz}src/personajes/fichas.js'; import '/@fs${raiz}src/personajes/tropas.js'; import { Persona } from '/@fs${raiz}src/personajes/persona.js'; import { hornea } from '/@fs${raiz}src/personajes/multitud.js'; import { DataUtils, Object3D } from '/@id/three'; import { manoDe } from '/@fs${raiz}src/cliente/vr/manos-propias.js'; window.O3 = Object3D; window.H = hornea; window.MD = manoDe; window.DU = DataUtils; window.F = FICHAS; window.P = Persona;</script>` }));
await p.goto(url + 'censo'); await p.waitForFunction(() => window.P);
const ids = (await p.evaluate(() => Object.keys(F))).filter((_, i) => i % de === yo - 1); let mal = 0;
for (const id of ids) {
  const falta = await p.evaluate(async id => {
    const q = new P(id); await q.montar({ calidad: 'baja' }); const D = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'], c = {}; for (const L of ['Left', 'Right']) for (const d of D) c[L + 'Hand' + d] = 0;
    q.raiz.traverse(o => { if (!o.isSkinnedMesh || !o.visible) return; const g = o.geometry, I = g.attributes.skinIndex, W = g.attributes.skinWeight, ix = g.index, r = g.drawRange, n = o.skeleton.bones.map(b => b.name.replace('mixamorig:', '')), de = new Map(), cual = v => { if (!de.has(v)) { let m = 0; for (let k = 1; k < 4; k++) if (W.getComponent(v, k) > W.getComponent(v, m)) m = k; de.set(v, n[I.getComponent(v, m)]); } return de.get(v); };
      for (let i = r.start; i < Math.min(ix.count, r.start + r.count); i += 3) { const h = cual(ix.getX(i)); if (/Hand(Thumb|Index|Middle|Ring|Pinky)[23]/.test(h)) c[h.slice(0, -1)]++; } });
    // los dedos cierran hacia la palma (donde va el pulgar) y lo que se empuña queda dentro del puño
    const V = q.raiz.position.constructor, w = n => q.h[n].getWorldPosition(new V()), gesto = []; for (const cierra of [false, true]) { q.enGuardia = q.armada = cierra; for (let i = 0; i < 40; i++) q.anima(.05); q.raiz.updateMatrixWorld(true);
      for (const [L, l] of [['Left', 1], ['Right', -1]]) { const m = w(L + 'Hand'), d = w(L + 'HandMiddle1').sub(m), palma = d.clone().cross(w(L + 'HandIndex1').sub(w(L + 'HandPinky1'))).normalize().multiplyScalar(l); for (const k of D.slice(1)) if (w(`${L}Hand${k}3`).sub(w(`${L}Hand${k}1`)).dot(palma) < .004) gesto.push(`${L}${k} se dobla al revés`);
        if (cierra && L === 'Right') { const g = new V().setFromMatrixPosition(q.agarre[L]).applyMatrix4(q.h[L + 'Hand'].matrixWorld); for (const k of D.slice(1)) for (const j of [2, 3]) { const x = w(`${L}Hand${k}${j}`).distanceTo(g) / q.talla; if (x > .068) gesto.push(`${k}${j} no abraza (${(x * 100).toFixed(1)} cm)`); } } } }
    // con las gafas: el arma en la mano, y cada dedo apoyado en el mango, ni metido dentro ni por detrás
    if (F[id] && !q.f.nino) for (const L of ['Left', 'Right']) { const m = MD(q, L, new Set((q.taller.manos ?? []).map(x => x.obj))), a = new O3(), h = {}; m.cierra(1); m.coge(a); m.cierra(1); m.g.updateMatrixWorld(true); m.g.traverse(b => { if (b.isBone) h[b.name.replace(/^mixamorig:?/, '')] = b; }); const inv = a.matrixWorld.clone().invert(); for (const k of D.slice(1)) { const l = [1, 2, 3, 4].map(i => h[`${L}Hand${k}${i}`]).filter(Boolean).map(b => new V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv)); let x = 9; for (let i = 1; i < l.length; i++) for (let t = 0; t <= 1; t += .1) { const u = l[i - 1].clone().lerp(l[i], t); x = Math.min(x, Math.hypot(u.x, u.z)); } if (x < .0165 || x > .026) gesto.push(`VR ${L}${k} a ${(x * 100).toFixed(1)} cm del eje del mango`); } const dedo = () => { m.g.updateMatrixWorld(true); return new V().setFromMatrixPosition(h[L + 'HandIndex3'].matrixWorld); }, con = dedo(); a.visible = false; m.cierra(1); const sin = dedo(); a.visible = true; m.cierra(1); if (con.distanceTo(sin) < .005) gesto.push(`VR ${L}: con el arma guardada el puño no se cierra`); if (con.distanceTo(dedo()) > .0005) gesto.push(`VR ${L}: al sacarla no vuelve a agarrarla`); m.quita(); }
    const vacias = q.raiz.getObjectByName('body') ? [] : ['cuerpo']; q.quita?.(); return [...vacias, ...new Set(gesto), ...Object.entries(c).filter(([, v]) => v < 12).map(([k]) => k)];
  }, id).catch(e => ['no monta: ' + e.message.slice(0, 200)]);
  if (falta.length) { mal++; console.log('  MAL  ', id, falta.join(' ')); }
}
// Los oficios: la herramienta va en las manos y en su sitio, y nada atraviesa a quien la lleva
const vecinos = ids.filter(id => /^vecin/.test(id)); let peor = {};
for (const id of vecinos) {
  const r = await p.evaluate(async id => {
    const q = new P(id); await q.montar({ calidad: 'baja' }); const V = q.raiz.position.constructor, M = q.raiz.matrix.constructor, fallos = new Set(), peor = {}, w = o => o.getWorldPosition(new V()), puno = L => new V().setFromMatrixPosition(new M().multiplyMatrices(q.h[L + 'Hand'].matrixWorld, q.agarre[L]));
    const eje = o => new V(0, 1, 0).transformDirection(o.matrixWorld), alEje = (x, o) => { const d = eje(o), v = x.clone().sub(w(o)); return v.addScaledVector(d, -v.dot(d)).length(); }, mide = (k, v, tope, menos) => { peor[k] = menos ? Math.min(peor[k] ?? 9, v) : Math.max(peor[k] ?? -9, v); if (menos ? v < tope : v > tope) fallos.add(k); };
    for (const n of ['barre', 'hachea', 'cubo', 'acarrea', 'remueve', 'siembra']) {
      q.haz(null); for (let i = 0; i < 30; i++) q.anima(.05); q.haz(n); q.vel = n === 'cubo' || n === 'acarrea' ? 1.2 : 0; for (let i = 0; i < 40; i++) q.anima(.05);
      for (let i = 0; i < 60; i++) { q.anima(.05); q.raiz.updateMatrixWorld(true); const u = q.util;
        if (n === 'barre') { for (const L of ['Left', 'Right']) mide('barre: la mano suelta el palo', alEje(puno(L), u), .04); const pie = new V(0, -1.27, 0).applyMatrix4(u.matrixWorld).y - q.raiz.position.y; mide('barre: la escoba no toca el suelo', Math.abs(pie), .08); mide('barre: el palo atraviesa el pecho', alEje(w(q.h.Spine2), u), .16, true); }
        if (n === 'hachea') { for (const L of ['Left', 'Right']) mide('hachea: la mano suelta el mango', alEje(puno(L), u), .05); const d = puno('Left').sub(w(q.h.Spine)), f = new V(0, 0, 1).transformDirection(q.raiz.matrixWorld); if (Math.abs(d.y) < .25) mide('hachea: la mano se hunde en la barriga', d.dot(f), .2, true); }
        if (n === 'cubo' || n === 'siembra') mide(n + ': se vuelca', eje(u).y, .99, true);
        if (n === 'cubo') { const d = new V(0, -.28, 0).applyMatrix4(u.matrixWorld).sub(w(q.h.Hips)); mide('cubo: se mete en la ropa', Math.hypot(d.x, d.z), q.f.sexo === 'f' ? .42 : .32, true); }
        if (n === 'acarrea') { mide('acarrea: el saco tapa la cara', w(u).sub(w(q.h.Head)).dot(new V(0, 0, 1).transformDirection(q.raiz.matrixWorld)), 0); mide('acarrea: el saco se hunde en el hombro', w(u).y - w(q.h.RightArm).y, .08, true); }
        if (n === 'remueve') mide('remueve: el cazo se sale del cuenco', new V(0, -.31, 0).applyMatrix4(u.children[0].matrixWorld).distanceTo(new V(0, .035, 0).applyMatrix4(u.children[1].matrixWorld)), .06); }
    }
    if (q.f.sexo === 'f') { const o = q.raiz.getObjectByName('body'), g = o.geometry, I = g.attributes.skinIndex, W = g.attributes.skinWeight, hu = o.skeleton.bones.map(b => /UpLeg$/.test(b.name)); rodilla = new V().setFromMatrixPosition(q.reposo.LeftLeg).y + .02; let k = 0; for (let i = 0; i < g.index.count; i++) { const v = g.index.getX(i); let m = 0; for (let j = 1; j < 4; j++) if (W.getComponent(v, j) > W.getComponent(v, m)) m = j; if (hu[I.getComponent(v, m)] && g.attributes.position.getY(v) > rodilla) k++; } mide('sentada: el muslo asoma por la falda', k, 0); }
    q.quita?.(); return { fallos: [...fallos], peor };
  }, id).catch(e => ({ fallos: ['oficios: ' + e.message.slice(0, 200)], peor: {} }));
  for (const [k, v] of Object.entries(r.peor)) (peor[k] ??= []).push(v);
  if (r.fallos.length) { mal++; console.log('  MAL  ', id, r.fallos.map(k => k + ' (' + r.peor[k]?.toFixed(3) + ')').join(' · ')); }
}
// Y la gente que se dibuja en grupo: con su herramienta cuando trabaja, sin ella cuando no, y sin miembros estirados
for (const id of ['vecina-tyrell', 'vecino-stark'].filter(id => ids.includes(id))) {
  const r = await p.evaluate(async id => {
    const h = await H(id, ['espera', 'barre', 'hachea', 'acarrea', 'porta', 'refugia'], .028), s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; h.material.onBeforeCompile(s); const d = s.uniforms.tH.value.image.data, ix = h.geometria.index.array, x = (f, v, k) => DU.fromHalfFloat(d[((f * h.N + v) * 2) * 4 + k]), out = {};
    for (const [n, [f0, c]] of Object.entries(h.tomas)) { let M = 0, y1 = -9; for (let f = f0; f < f0 + c; f++) for (let t = 0; t < ix.length; t += 3) { const [a, b] = [ix[t], ix[t + 1]], L = Math.hypot(x(f, a, 0) - x(f, b, 0), x(f, a, 1) - x(f, b, 1), x(f, a, 2) - x(f, b, 2)); if (!(L <= M)) M = L; y1 = Math.max(y1, x(f, a, 1)); } out[n] = [+M.toFixed(2), +y1.toFixed(2)]; } return out;
  }, id).catch(e => ({ error: e.message.slice(0, 200) }));
  const ok = !r.error && r.espera[0] < .3 && r.refugia[0] < .3 && r.barre[0] > 1 && r.hachea[0] > .5 && r.hachea[1] > r.espera[1] + .2 && r.porta[0] < .3; if (!ok) mal++; console.log(ok ? '  bien ' : '  MAL  ', id, 'de lejos:', JSON.stringify(r));
}
if (vecinos.length) console.log('  peor caso ·', Object.entries(peor).map(([k, v]) => k + ' ' + (/atraviesa|vuelca|mete|hunde/.test(k) ? Math.min(...v) : Math.max(...v)).toFixed(3)).join(' · '));
await nav.close(); await sv.close(); if (err.length) { mal++; console.log(err.slice(0, 5).join('\n')); }
console.log(mal ? mal + ' MAL' : `  bien  ${ids.length} personajes con sus dos manos y sus diez dedos, y los oficios en su sitio\nTodo en orden`); process.exit(mal ? 1 : 0);
