// El Caníbal en campo abierto: ronda a espaldas de Montedragón, pelea en el aire con tu dragón y, vencido, se deja tocar por quien se le acerca sin miedo ni prisas.
// Tres salidas y ninguna mata a nadie: ganas y lo reclamas, tu dragón se agota y te saca de allí, o te alejas y él vuelve a lo suyo.
import * as THREE from 'three';
import { Dragon, Fuego, CANIBAL } from '../dragones/dragon.js';
import { Caricia, ofrece } from '../dragones/caricia.js';
import { hueco } from '../dragones/claro.js';
import { NODOS } from './geografia.js';
import { mapToWorld, worldToMap } from './mundo-vuelo.js';
import { terrainHeightAtWorld } from './mundo-terreno.js';
import { situa, son } from '../cliente/nucleo/audio.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { delAliado } from './nido.js'; import { encarna } from '../mundo/embustero.js'; import { ensilla, sienta } from '../dragones/montura.js';
const { sin, cos, max, min, abs, hypot: H, atan2, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), am = THREE.MathUtils.damp, cl = THREE.MathUtils.clamp, dif = a => atan2(sin(a), cos(a)), MAR = -4, alto = (x, z) => terrainHeightAtWorld(x, z) ?? MAR, W = V(), Q = V();
/** Hasta dónde llega su paciencia, desde el nido; y desde dónde deja de perseguir. */
const COTO = 850, SUELTA = 3600, ESPERA = { facil: 1.35, normal: 1, dificil: .75 }, PEGA = { facil: .6, normal: 1, dificil: 1.4 };
let sitio0 = null;
/** Su sitio: el rellano más llano a la espalda de la cumbre, mirado desde el castillo. Sale del relieve, no de una coordenada puesta a mano. */
export function nido() {
  if (sitio0) return sitio0; const n = NODOS.find(n => n.id === 'rocadragon'), o = mapToWorld(n.x, n.y); let c = { y: -1e9 }; for (let x = -2600; x <= 2600; x += 50) for (let z = -2600; z <= 2600; z += 50) { const y = alto(o.x + x, o.z + z); if (y > c.y) c = { x: o.x + x, y, z: o.z + z }; }
  const a = atan2(c.x - o.x, c.z - o.z); let m = null, d = 1e9; for (let r = 60; r < 700; r += 20) for (let q = -1.2; q <= 1.2; q += .1) { const x = c.x + sin(a + q) * r, z = c.z + cos(a + q) * r, y = alto(x, z); if (y < 1) continue; let k = 0; for (let i = 0; i < 8; i++) k = max(k, abs(alto(x + sin(i * .785) * 17, z + cos(i * .785) * 17) - y)); k += r * .004; if (k < d) { d = k; m = { x, y, z }; } } return sitio0 = { ...(m ?? c), cumbre: c };
}
/** Lo que queda de quien lo intentó antes: costillares, espinazos y algún yelmo a medio enterrar. */
function osario(c) {
  const g = new THREE.Group(), hueso = new THREE.MeshStandardMaterial({ color: '#cfc5ad', roughness: .85 }), hierro = new THREE.MeshStandardMaterial({ color: '#4a4540', roughness: .6, metalness: .7 }), costilla = new THREE.TorusGeometry(1, .075, 6, 14, PI * .82), larga = new THREE.CapsuleGeometry(.09, 1.3, 3, 7), casco = new THREE.SphereGeometry(.17, 12, 8, 0, 6.3, 0, 1.7); let s = 7; const az = (a, b) => { s = (s * 16807) % 2147483647; return a + s / 2147483647 * (b - a); }, pon = (geo, mat, x, z, y, r, k) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, alto(x, z) + y, z); m.rotation.set(...r); m.scale.setScalar(k); m.castShadow = m.receiveShadow = true; g.add(m); };
  for (let i = 0; i < 3; i++) { const a = az(0, 6.28), r = az(17, 30), x = c.x + sin(a) * r, z = c.z + cos(a) * r, b = az(0, 6.28), k = az(1, 2.1); for (let j = 0; j < 7; j++) pon(costilla, hueso, x + sin(b) * j * .62 * k, z + cos(b) * j * .62 * k, -.1 * k, [0, b, .28 + az(-.12, .12)], k * (1 - abs(j - 3) * .09)); }
  for (let i = 0; i < 26; i++) { const a = az(0, 6.28), r = az(9, 34); pon(larga, hueso, c.x + sin(a) * r, c.z + cos(a) * r, .06, [PI / 2 + az(-.12, .12), 0, az(0, 6.28)], az(.35, 1.3)); } for (let i = 0; i < 7; i++) { const a = az(0, 6.28), r = az(8, 26); pon(casco, hierro, c.x + sin(a) * r, c.z + cos(a) * r, .04, [az(-.9, .9), az(0, 6), az(-.9, .9)], 1); } return g;
}

export class Canibal {
  /** `v`: la vista de vuelo. */
  constructor(v) {
    this.v = v; const m = this.m = (v.estado.mundo ??= {}).canibal ??= { est: 'salvaje' }; this.off = m.est === 'mio'; if (this.off) return this.acompana(); const n = this.nido = nido(); this.p = V(n.x + 260, n.y + 230, n.z); this.r = 0; this.vel = 30; this.vy = this.gi = this.t = this.h = 0; this.modo = 'ronda'; this.vida = 1; this.abierto = 0; this.cd = 5; this.nervio = 0; this.vigor = 100; this.sano = 9; this.mira = V(); this.fT = 0; this.osario = osario(n); this.osario.visible = false; v.escena.add(this.osario);
    if (m.est === 'vencido') { this.vida = 0; this.p.set(m.x, m.y, m.z); this.r = m.r ?? 0; this.modo = 'rendido'; }
  }
  // ---------- con el aliado en la silla
  /** Si él está llamado y el dragón es suyo, vuela a tu lado también en campo abierto. */
  acompana() {
    const v = this.v, e = v.estado; if (e.mundo.aliado !== 'dragon' || !delAliado(e) || this.modo === 'ala') return; const s = v.mundo.state, q = s.position; this.p ??= V(); this.p.set(q.x - sin(s.heading - .5) * 190, q.y + 40, q.z - cos(s.heading - .5) * 190); this.r = s.heading; this.vel = 40; this.vy = this.gi = this.t = this.h = 0; this.cd = 12; this.paz = this.abierto = this.sano = 0; this.mira ??= V(); this.modo = 'ala'; this.va_ = 0; this.monta();
  }
  async monta() { if (this.y || this.subiendo) return; this.subiendo = true; const y = await encarna(); this.subiendo = false; if (this.fin || this.modo !== 'ala') return y.quita(); y.monta = true; this.v.escena.add(y.raiz); this.y = y; }
  /** Se despide: se aleja y, cuando ya no se le distingue, se recoge. */
  despide() { if (this.modo === 'ala' && !this.va_) { this.va_ = 12; this.d?.ruge(); son.voz('grave', .7); } }
  get lejos() { return H(this.p.x - this.v.mundo.state.position.x, this.p.z - this.v.mundo.state.position.z); }
  /** Esculpirlo cuesta: se hace con el telón echado si se sale cerca, y si no, al ir hacia allí. */
  carne() { if (this.d) return; const D = this.d = new Dragon(CANIBAL, { detalle: .7 }); D.raiz.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.ap = D.apoyo * D.d.tam; this.v.escena.add(D.raiz); this.fuego = new Fuego(this.v.escena, D.d.fuego); if (this.modo === 'rendido') D.pose = 1; this.pinta(0, 0); }
  get enPelea() { return !!this.pelea; }
  dice(t) { this.v.alAviso?.(t); }
  // ---------- la pelea
  empieza() { this.pelea = true; this.sola = 0; this.cd = 4; this.modo = 'busca'; this.t = 0; this.d?.ruge(); son.voz('grave', .62); this.m.visto = true; this.dice(this.vuelto ? 'El Caníbal vuelve a por ti.' : 'El Caníbal te ha visto. Nunca ha compartido el cielo con otro dragón y hoy no va a empezar.'); this.vuelto = true; }
  deja(t) { this.pelea = false; this.modo = 'ronda'; this.fT = 0; this.t = 0; if (t) this.dice(t); }
  /** Le has dado. `n` en tanto por uno. */
  hiere(n, seco) { if (this.off || this.modo === 'cae' || this.modo === 'rendido') return; if (!this.pelea) this.empieza(); this.vida -= n * (this.abierto > 0 ? 2 : 1) / (PEGA[ajustes.dificultad] ?? 1) ** .5; this.queja = (this.queja ?? 0) + n; if (seco || this.queja > .09) { this.queja = 0; son.voz('grave', .8); this.d?.pisa?.(.7); if (this.d) this.d.gritoT = 1; } if (this.vida < .55 && !this.furia) { this.furia = true; this.dice('Sangra. Ahora se lanzará en picado: cuando pliegue las alas, quiebra.'); } if (this.vida <= 0) this.cae(); }
  /** Tu llama, si lo alcanza. Igual da montado que con una orden desde el suelo. */
  quema(b, dir, dt, { alcance = 1, cono = 1, dano = 1 } = {}) { if (this.off || !this.d || this.v.huida || this.lejos > 260 * alcance) return false; let da = false; for (const [q, r] of this.cuerpo()) { Q.copy(q).sub(b); const l = Q.dot(dir); if (l < 0 || l > 125 * alcance) continue; if (Q.addScaledVector(dir, -l).length() < r + 2 + l * .12 * cono) { da = true; break; } } if (da) this.hiere(.031 * dano * dt); return da; }
  /** Dónde hay carne: morro, pecho, cadera y media cola. */
  cuerpo() { const D = this.d, T = D.d.tam; return [[D.cabeza, 1.1], [D.cuello[D.cuello.length >> 1], 1], [D.pecho, 1.9], [D.cadera, 1.5], [D.cola[D.cola.length >> 1], .8]].map(([n, r], i) => [n.getWorldPosition((this.cu ??= [V(), V(), V(), V(), V()])[i]), r * T]); }
  /** Embestida o zarpazo tuyos. */
  choca(n) { this.hiere(n, true); this.vy -= 8; this.gi += .5; }
  /** Te ha alcanzado. */
  pega(n, golpe) {
    const v = this.v, D = v.mundo.dragon; n *= (PEGA[ajustes.dificultad] ?? 1) * D.d.coraza * (v.hab > 0 && D.d.habilidad.id === 'guarda' ? .25 : 1); this.vigor = max(0, this.vigor - n); this.sano = 0; if (golpe) { son.voz(D.d.voz, .9); son.zarpa?.(1.4); D.gritoT = 1; const s = v.mundo.state; s.velocity.x += sin(this.r) * 34; s.velocity.z += cos(this.r) * 34; s.velocity.y -= 10; v.sacude = 1; } else if ((this.arde = (this.arde ?? 0) + n) > 14) { this.arde = 0; son.voz(D.d.voz, 1.1); D.gritoT = .8; }
    if (this.vigor < 35 && !this.aviso) { this.aviso = true; this.dice(`${D.d.nombre} empieza a cansarse. Aléjate del Caníbal para que recupere el aliento.`); } if (this.vigor <= 0) this.agota();
  }
  /** Tu dragón decide por los dos. */
  agota() { const v = this.v, D = v.mundo.dragon, s = v.mundo.state.position; this.vigor = 30; this.aviso = false; v.huida = { t: 11, r: atan2(s.x - this.nido.x, s.z - this.nido.z) }; this.vida = min(1, this.vida + .3); this.furia = this.vida < .55; this.deja(`${D.d.nombre} no puede más y se aleja sin preguntarte. El Caníbal no os sigue: ya ha ganado.`); this.paz = 40; son.voz(D.d.voz, .8); }
  // ---------- vencido
  /** El sitio más llano de los alrededores: ha de caber entero y con la cabeza en el suelo, a veinte metros del pecho. */
  llano(p, tope = 1500) {
    const L = hueco(CANIBAL), { v } = this; let m0 = null, k0 = 1e9; for (let i = 0; i < 1400; i++) { const d = tope * Math.sqrt(i / 1400), a = i * 2.39996, x = p.x + sin(a) * d, z = p.z + cos(a) * d, y = alto(x, z); if (y < .5) continue; let m = 0; for (let k = 0; k < 10 && m < 6; k++) for (const R of [13, 27]) m = max(m, abs(alto(x + sin(k * .628) * R, z + cos(k * .628) * R) - y) * (R < 20 ? 1.5 : 1)); if (m > 6 || m + d * .002 >= k0 || v.tropieza(x, y + 4, z, L.a) || v.arbolado.toca(x, z, 9)) continue; k0 = m + d * .002; m0 = { x, y, z }; if (m < 1.1) break; } return m0 ?? this.nido;
  }
  cae() { this.vida = 0; this.pelea = false; this.fT = 0; this.modo = 'cae'; this.t = 0; this.meta = this.llano(this.p); Object.assign(this.m, { est: 'vencido', x: this.meta.x, y: this.meta.y, z: this.meta.z, r: this.r }); son.voz('grave', .5); this.d.gritoT = 1.9; this.marca(); this.dice('El Caníbal cae. Está vivo: pósate cerca, baja y acércate andando. Si corres, se acabó la tregua.'); this.v.alVencer?.(); }
  marca() { const q = worldToMap(this.p.y > 1e8 ? this.nido : this.meta ?? this.p); this.v.destino = { nombre: 'El Caníbal', x: q.x, y: q.y, zona: null, canibal: true }; }
  /** Pie a tierra: te mide. Las prisas y el otro dragón lo ponen nervioso; la calma, no. */
  espera(dt) {
    const v = this.v, D = this.d, p = this.p, pie = v.fase === 'pie' && !v.esc && !v.aCaballo, y = v.yo?.raiz.position; p.y = am(p.y, alto(p.x, p.z), 4, dt); let ama = 0, sal = null; D.pose = am(D.pose, 1, 2, dt); D.andar = am(D.andar ?? 0, 0, 3, dt); D.velTierra = 0; for (const k of ['freno', 'giro']) D[k] = am(D[k] ?? 0, 0, 3, dt); D.agacha = am(D.agacha ?? 0, this.baja ? 1 : 0, 1.5, dt); D.batir = am(D.batir, .4, 3, dt);
    if (pie && !this.caricia) {
      const dx = y.x - p.x, dz = y.z - p.z, d = H(dx, dz), corre = v.pie.v > 3.2, otro = v.mundo.dragon.raiz.position, od = H(otro.x - p.x, otro.z - p.z); this.dp = d; if (d < 75) {
        if (!this.hola) { this.hola = true; this.dice('Te está mirando. Ni una carrera, ni un gesto brusco.'); son.gruñe?.('grave'); } const n0 = this.nervio; this.nervio = cl(this.nervio + dt * (corre ? .34 : -.09) + dt * (od < 30 ? .12 : 0), 0, 1); if (n0 < .5 && this.nervio >= .5) { this.dice(corre ? 'Enseña los dientes. Deja de correr.' : 'Tu dragón está demasiado cerca y no le gusta. Que se aparte.'); son.voz('grave', .7); } if (this.nervio >= 1) return this.harta();
        ama = this.nervio > .3 ? this.nervio : 0; const R = D.frente + 1, a = atan2(dx, dz), e = dif(a - this.r); if (abs(e) > .1 && d < 60 && !v.caricia) { this.r += cl(e, -.45, .45) * dt; D.andar = am(D.andar, .7, 4, dt); D.velTierra = 1.4; } if (d < R + 13 && this.nervio < .25 && abs(e) < 1) { sal = y.y + 1.5; if (d < R + 7 && !this.baja) { this.baja = true; this.dice('Baja la cabeza. Acércate y tiéndele la mano.'); son.gruñe?.('grave'); } }
      } else this.hola = this.baja = false;
    }
    if (this.caricia) { sal = this.v.yo.raiz.position.y + 1.5; } D.duerme = am(D.duerme ?? 0, !pie || (this.dp ?? 99) > 90 ? .35 : 0, 1.2, dt); D.amenaza = am(D.amenaza ?? 0, ama, 2.4, dt); D.saluda = sal; D.saludaA = y; p.y += this.ap; this.pinta(dt, 0); D.ladera(dt, alto, p.y - this.ap); D.raiz.updateMatrixWorld(true); p.y -= this.ap;
  }
  harta() { this.nervio = 0; this.hola = this.baja = false; this.d.saluda = null; this.vida = .3; this.furia = true; this.m.est = 'salvaje'; if (this.v.destino?.canibal) this.v.destino = null; this.desp = 0; this.p.y += this.ap; this.modo = 'ronda'; this.t = 0; this.paz = 14; son.voz('grave', .6); this.dice('Has perdido la calma y él la paciencia. El Caníbal vuelve al aire, herido y de peor humor.'); }
  /** Lo que se puede hacer junto a él: { txt, usa } o nada. */
  cerca() { const v = this.v; if (this.off || this.modo !== 'rendido' || v.fase !== 'pie' || v.esc || v.aCaballo || this.caricia || !this.d) return null; const y = v.yo.raiz.position, d = H(y.x - this.p.x, y.z - this.p.z); return d < this.d.frente + 9 && this.nervio < .3 && ofrece(this.d, y) ? { txt: 'Tender la mano al Caníbal', usa: () => { this.quiere = 60; return ''; } } : null; }
  toca(dt) {
    const v = this.v, y = v.yo, D = this.d; if (this.quiere > 0 && !this.caricia) { this.quiere -= dt; if (v.fase !== 'pie' || v.esc) this.quiere = 0; else if (ofrece(D, y.raiz.position, true)) { this.quiere = 0; v.caricia?.quita(); this.caricia = v.caricia = new Caricia(D, y, y.raiz.position, { gira: r => { v.pie.r = r; y.raiz.rotation.set(0, r, 0); }, cabe: (a, b) => !v.tropieza(a, v.cota(a, b) + 1, b, .45, .7), son }); } }
    const c = this.caricia; if (c && c.t > 3.6) this.gana(); else if (c && v.caricia !== c) this.caricia = null; // la ha dejado a medias
  }
  /** En VR la mano es la tuya: con la palma en su hocico un momento, basta. */
  get manso() { return !this.off && this.modo === 'rendido' && this.v.fase === 'pie' && this.baja && !this.caricia ? this.d : null; }
  palma(toca, dt) { this.tacto = toca ? (this.tacto ?? 0) + dt : 0; if (this.tacto > 1.4) this.gana(); }
  gana() {
    const e = this.v.estado; this.off = true; this.m.est = 'mio'; if (e.casa === 'targaryen') { /* la mano la acepta; la silla ya tenía dueño */ this.m.de = 'aliado'; e.mundo.aliado = 'dragon'; this.d.saluda = null; this.caricia = null; this.baja = false; if (this.v.destino?.canibal) this.v.destino = null; son.voz('grave', .9); this.p.y += this.ap; this.modo = 'ala'; this.va_ = 0; this.cd = 15; this.vel = 6; this.monta(); return this.v.alReclamar?.(); }
    this.d.saluda = this.v.yo.raiz.position.y + 1.5; if (this.v.destino?.canibal) this.v.destino = null; son.voz('grave', .9); this.v.hereda(this); this.v.alReclamar?.(); }
  // ---------- vuelo
  avanza(dt) {
    const ala = this.modo === 'ala'; if (this.off && !ala) { if (this.osario) this.osario.visible = H(this.nido.x - this.v.mundo.state.position.x, this.nido.z - this.v.mundo.state.position.z) < 1600; return; }
    const v = this.v, s = v.mundo.state, y = v.fase === 'pie' ? v.yo.raiz.position : s.position, p = this.p, L = H(p.x - y.x, p.y - y.y, p.z - y.z), aire = v.fase === 'vuela' && !v.jinetea; if (this.osario) this.osario.visible = H(this.nido.x - y.x, this.nido.z - y.z) < 1600; if (ala && L > 1500) { p.set(y.x - sin(s.heading) * 600, y.y + 60, y.z - cos(s.heading) * 600); this.r = s.heading; } else if (L > 9000) { if (this.d) this.d.raiz.visible = false; return; } if (!this.d) { if (L > 6500) return; this.carne(); } const D = this.d; D.raiz.visible = true; this.t += dt; this.abierto = max(0, this.abierto - dt); this.paz = max(0, (this.paz ?? 0) - dt); this.cd -= dt; this.sano += dt; if (this.sano > 7) { this.vigor = min(100, this.vigor + dt * 5); if (this.vigor > 60) this.aviso = false; }
    if (this.modo === 'rendido') { if (!v.destino && L > 700) this.marca(); this.sopla(dt, false); this.espera(dt); this.toca(dt); return; }
    if (ala) { if (this.va_ && (this.va_ -= dt) <= 0) { this.modo = ''; this.suelta(); return; } this.vuela(dt, y, L, aire); return; }
    if (!this.m.sabe && L < 3600) { this.m.sabe = true; this.dice('Algo enorme y negro ronda a espaldas de Montedragón. Los pescadores lo llaman el Caníbal.'); }
    const casa = H(y.x - this.nido.x, y.z - this.nido.z); if (!this.pelea) { this.vida = min(1, this.vida + dt * .006); if (aire && !this.paz && this.modo === 'ronda' && (casa < COTO || L < 420)) this.empieza(); }
    else { if (!aire) { this.sola += dt; if (this.sola > 22) this.deja('El Caníbal se cansa de esperar y vuelve a su roca.'); } else this.sola = 0; if (this.pelea && L > SUELTA) { this.vida = min(1, this.vida + .2); this.deja('El Caníbal da media vuelta. Esta roca es suya; el resto del cielo, tuyo.'); } } if (this.pelea) situa('combate');
    this.vuela(dt, y, L, aire);
  }
  /** Echa fuego hacia donde mira, que va siempre un poco por detrás de ti: quien quiebra, se libra. */
  sopla(dt, si) { const D = this.d, F = this.fuego; if (!F) return; const sale = F.on = D.sopla(si, dt), b = D.boca(W), dir = Q.copy(this.mira).sub(b).normalize(), v = this.v, p = v.fase === 'pie' ? v.yo.raiz.position : v.mundo.state.position; F.paso(dt, b, dir, this.vel, max(MAR, alto(b.x, b.z))); if (sale) { son.llama(.8); const X = p.x - b.x, Y = p.y - b.y, Z = p.z - b.z, l = X * dir.x + Y * dir.y + Z * dir.z; if (l > 0 && l < 175 && H(X - dir.x * l, Y - dir.y * l, Z - dir.z * l) < 6 + l * .09 && v.fase === 'vuela' && !this.off) this.pega(19 * dt); if (this.off && v.vida.quema(b, dir, dt, D.d.aliento)) v.alQuemarHueste?.(1); } }
  vuela(dt, y, L, aire) {
    const D = this.d, p = this.p, s = this.v.mundo.state, ap = this.ap, g = max(MAR, alto(p.x, p.z)), del = max(g, alto(p.x + sin(this.r) * 90, p.z + cos(this.r) * 90), alto(p.x + sin(this.r) * 220, p.z + cos(this.r) * 220)); let mx, my, mz, vm = 34, giro = .5, llama = false, bate = null; const tl = cl(L / max(45, this.vel), .3, 2.2), px = y.x + s.velocity.x * tl, py = y.y + s.velocity.y * tl, pz = y.z + s.velocity.z * tl, /* a dónde llegará su presa cuando llegue él */ vj = H(s.velocity.x, s.velocity.z), cabe = dif(atan2(y.x - p.x, y.z - p.z) - this.r), k = ESPERA[ajustes.dificultad] ?? 1; this.cabe = cabe; D.pose = am(D.pose, 0, 3, dt); D.duerme = 0; D.amenaza = am(D.amenaza ?? 0, 0, 3, dt);
    if (this.modo === 'cae') {
      const m = this.meta, dx = m.x - p.x, dz = m.z - p.z, d = H(dx, dz), h = p.y - m.y - ap; mx = m.x; mz = m.z; my = m.y + ap + min(150, max(0, d - 8) * .45); vm = cl(d * .3, 3, 44); giro = 1.1; bate = h < 45 ? 1.5 : .25; D.freno = am(D.freno ?? 0, h < 45 && d < 90 ? 1 : 0, 2.4, dt); if (d < 14 && h < 5) { p.x = am(p.x, m.x, 2, dt); p.z = am(p.z, m.z, 2, dt); D.pose = am(D.pose, .95, 5, dt); if (h < .8) { this.modo = 'rendido'; this.t = 0; p.y = m.y; D.pisa(1.4); son.cae?.(5); this.v.polvo.paso(dt, p.x, m.y, p.z, 1, 16, false); Object.assign(this.m, { x: p.x, y: p.y, z: p.z, r: this.r }); return; } } if (this.t > 40) { p.set(m.x, m.y + ap + 1, m.z); }
    } else {
      D.freno = am(D.freno ?? 0, 0, 2.4, dt); if (this.off && (aire || this.va_)) { /* a tu lado, un poco atrás y por encima; donde tú quemas, quema él */
        const h = s.heading, fx = sin(h), fz = cos(h), x = y.x - fx * 26 + fz * 46, z = y.z - fz * 26 - fx * 46, e = (x - p.x) * fx + (z - p.z) * fz; giro = 1.1; if (this.va_) { mx = p.x + sin(this.r) * 300; mz = p.z + cos(this.r) * 300; my = p.y + 80; vm = 90; } else if (L > 300) { mx = px; mz = pz; my = py + 20; vm = vj + 75; } else { mx = x + fx * 90; mz = z + fz * 90; my = y.y + 9 + 3 * sin(this.t * .7); vm = cl(vj + e * .7, 22, 190); } llama = !!this.v.echa && !this.va_; if (llama) this.mira.copy(this.v.mirilla?.p ?? W.set(y.x + fx * 120, y.y - 30, y.z + fz * 120));
      } else if (this.modo === 'ronda') { const a = this.t * .1 + 1; mx = this.nido.x + sin(a) * 330; mz = this.nido.z + cos(a) * 330; my = max(g, del, this.nido.cumbre.y) + 70 + 25 * sin(this.t * .13); }
      else if (!aire) { const a = this.t * .16; mx = y.x + sin(a) * 260; mz = y.z + cos(a) * 260; my = max(g, del, y.y) + 95; vm = 46; if (this.cd <= 0) { this.cd = this.off ? 45 : 9; D.ruge(); son.voz('grave', .7); } }
      else if (this.modo === 'busca') { // se coloca: ni pegado ni lejos, y siempre buscando tu cola
        mx = px; mz = pz; my = py + 14; vm = cl(L > 420 ? vj + 60 : L > 170 ? vj + 14 : vj - 6, 30, 150); giro = .95; if (L < 80) { /* demasiado encima: se abre hacia fuera y arriba antes de volver */ const a = this.r + (cabe > 0 ? -.9 : .9); mx = p.x + sin(a) * 200; mz = p.z + cos(a) * 200; my = max(p.y, y.y) + 35; vm = vj + 24; }
        if (this.cd <= 0 && L < 330 && abs(cabe) < .9 && this.v.mundo.elapsed > 3) { /* no repite hasta haberlo probado todo */ const u = this.usos ??= { llama: 0, zarpa: 0, sube: 0 }, q = Object.keys(u).filter(n => n !== 'sube' || this.furia).sort((a, b) => u[a] - u[b] || Math.random() - .5)[0]; u[q]++; if (q === 'sube') u.sube = max(u.sube, u.llama - 1); this.t = 0; if (q === 'sube') { this.modo = 'sube'; } else if (q === 'llama') { this.modo = 'llama'; this.mira.copy(y); D.ruge(); } else { this.modo = 'zarpa'; son.voz('grave', .75); } }
      } else if (this.modo === 'llama') { mx = px; mz = pz; my = py + 6; vm = cl(vj + (L > 150 ? 30 : -4), 34, 130); giro = 1.1; W.set(y.x + s.velocity.x * .38, y.y + s.velocity.y * .38, y.z + s.velocity.z * .38); this.mira.lerp(W, 1 - Math.exp(-2.3 * dt)); llama = this.t > .7 && abs(cabe) < 1.2 && L < 260; if (this.t > 3.2) { this.modo = 'busca'; this.cd = 3.4 * k; this.t = 0; } }
      else if (this.modo === 'sube') { mx = px; mz = pz; my = y.y + 210; vm = cl(vj + (H(p.x - y.x, p.z - y.z) - 125) * .5, 26, vj + 45); giro = 1; /* sube por detrás, sin adelantarte */ bate = 1.9; if (this.t > 11) { this.modo = 'busca'; this.t = 0; this.cd = 1; } else if (p.y - y.y > 130 && abs(cabe) < .7 && L < 420) { this.modo = 'picado'; this.t = 0; son.voz('silbo', .6); this.v.alAviso?.('¡Pliega las alas! ¡Quiebra!'); } }
      else if (this.modo === 'picado' || this.modo === 'zarpa') { // se lanza; solo corrige hasta que está encima
        const pica = this.modo === 'picado'; if (L > (pica ? 62 : 50) || !this.va) { this.va = (this.va ?? V()).set(px, py, pz); } /* ya encima no corrige: quien quiebra ahí, se libra */ mx = this.va.x; my = this.va.y; mz = this.va.z; vm = pica ? cl(vj + H(y.x - p.x, y.z - p.z) / max(.5, (p.y - y.y) / 80), 40, 175) : vj + 62; giro = pica ? 1.9 : 1.7; bate = pica ? .1 : 1.8; const q9 = this.v.quiebro; if (q9 && L < 130) this.esq = true;
        if (L < 28 || this.t > (pica ? 5 : 6) || L > 40 && this.min < 40) { if (L < 38 && !this.esq) { this.pega(pica ? 34 : 22, true); if (!this.pelea) return; this.dice(pica ? 'Te ha caído encima.' : 'Te ha clavado las zarpas.'); this.cd = 5.5 * k; } else { this.abierto = pica ? 5 : 3.2; this.cd = this.abierto + 1.5 * k; this.dice('¡Se ha pasado de largo! Dale ahora, que no puede revolverse.'); } this.modo = 'busca'; this.t = 0; this.va = null; this.esq = false; this.min = 1e9; } else this.min = min(this.min ?? 1e9, L);
      }
      if (this.abierto > 0 && this.modo === 'busca') { mx = p.x + sin(this.r) * 300; mz = p.z + cos(this.r) * 300; my = p.y + 4; vm = 40; bate = .2; }
      my = max(my, max(g, del) + ap + 16);
    }
    this.sopla(dt, llama); const dx = mx - p.x, dz = mz - p.z, d = H(dx, dz), q = d > 4 ? cl(dif(atan2(dx, dz) - this.r) * 1.6, -1, 1) : 0; this.gi = am(this.gi, q, 2, dt); this.r += this.gi * giro * dt; this.vel = am(this.vel, vm * max(.45, cos(q * .9)), this.modo === 'picado' || this.modo === 'zarpa' ? 2 : 1, dt); const cae = this.modo === 'picado', tope = cae ? 95 : 30; this.vy = am(this.vy, cl((my - p.y) * (cae ? 1.6 : .7), -tope, this.modo === 'sube' || my - p.y > 60 ? 46 : 26), cae ? 3.5 : 1.8, dt); p.x += sin(this.r) * this.vel * dt; p.z += cos(this.r) * this.vel * dt; p.y += this.vy * dt; if (this.modo !== 'cae') { const piso = max(MAR, alto(p.x, p.z)) + ap + 5; if (p.y < piso) { p.y = min(piso, p.y + 80 * dt); this.vy = max(this.vy, 6); } /* ni él atraviesa a tu dragón ni al revés */ if (aire && L < 34 && L > .1) { const e = (34 - L) / L * min(1, 7 * dt); p.x += (p.x - y.x) * e; p.y += (p.y - y.y) * e; p.z += (p.z - y.z) * e; } }
    D.batir = am(D.batir, bate ?? (this.vy > 5 ? 1.7 : this.vy < -8 ? .3 : .9 + .3 * sin(this.t * .5)), 2.4, dt); D.giro = am(D.giro ?? 0, this.gi * 1.1, 3, dt); this.pinta(dt, -atan2(this.vy, max(10, this.vel)) * .85);
  }
  pinta(dt, cab) { const D = this.d; D.raiz.position.copy(this.p); if (this.modo === 'rendido' && !dt) D.raiz.position.y += this.ap; D.raiz.rotation.set(cab - (D.freno ?? 0) * .46 * (1 - D.pose), this.r, -(D.giro ?? 0) * .7 * (1 - D.pose), 'YXZ'); D.anima(dt); D.raiz.updateMatrixWorld(true); const y = this.y; if (y && dt) { this.asiento ??= ensilla(D); y.anima(dt); sienta(this.asiento, D.raiz, y); } }
  /** Fuera el cuerpo y quien lo monta; se puede volver a llamar. */
  suelta() { this.fuego?.quita(); this.y?.quita(); this.fuego = this.y = this.asiento = null; const D = this.d; if (D) { D.raiz.removeFromParent(); const g = new Set(), m = new Set(); D.raiz.traverse(o => { if (o.geometry) g.add(o.geometry); for (const q of [].concat(o.material ?? [])) m.add(q); }); for (const q of [...g, ...m]) q.dispose(); this.d = null; } }
  quita() { this.fin = true; if (this.osario) { this.osario.removeFromParent(); const g = new Set(), m = new Set(); this.osario.traverse(o => { if (o.isMesh) { g.add(o.geometry); m.add(o.material); } }); for (const q of [...g, ...m]) q.dispose(); } this.suelta(); }
}
