// Quien camina: movimiento, cámara 360, aguante, caídas y agua.
import * as THREE from 'three';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { pulsada, raton, touchAxes } from '../cliente/nucleo/entrada.js';
import { vidaMax } from '../cliente/nucleo/campana.js';
import { son } from '../cliente/nucleo/audio.js';
const am = THREE.MathUtils.damp, cl = THREE.MathUtils.clamp, dif = a => Math.atan2(Math.sin(a), Math.cos(a)), DAÑO = { facil: .5, normal: 1, dificil: 1.6 };
export const LIMITE = 232;
export class Jugador {
  constructor(persona, zona, estado) { this.persona = persona; this.zona = zona; this.e = estado; this.p = persona.raiz.position; this.v = new THREE.Vector3(); this.rumbo = 0; this.yaw = 0; this.pitch = .16; this.dist = 3.9; this.distR = 3.9; this.suelo = true; this.corre = false; this.agachado = 0; this.vibra = 0; this.pie = 0; this.pide = {}; this.enfria = 0; this.impulso = 0; this.agotado = false; this.foco = new THREE.Vector3(); this.muerto = false; this.recorrido = 0; }
  coloca(x, z, r) { this.p.set(x, this.zona.suelo(x, z, this.zona.terr.y(x, z) + 1, 1), z); this.rumbo = this.yaw = r; this.v.set(0, 0, 0); this.persona.raiz.rotation.y = r; this.foco.copy(this.p); this.cae0 = this.p.y; }
  /** El dragón que lleva debajo, si es un dragón. */
  get dragon() { return this.monta?.d ? this.monta : null; }
  terreno() { const z = this.zona, p = this.p; if (p.y > z.terr.y(p.x, p.z) + .15) return 'piedra'; if (z.camino(p.x, p.z) > .5) return 'piedra'; return { nieve: 'nieve', montana: 'nieve', desierto: 'arena' }[z.d.bioma] ?? 'tierra'; }
  accion(a) { if (a === 'saltar') this.pide.salta = .15; if (a === 'agachar') this.agachadoOn = !this.agachadoOn; if (a === 'recentrar') { this.centra = 1; } if (a === 'correr' && ajustes.correrFijo) this.correOn = !this.correOn; }
  habilidad() { if (this.enfria > 0 || this.muerto) return false; this.enfria = 45; this.impulso = 8; this.e.aguante = 100; this.agotado = false; son.habilidad(); this.persona.ponHumor('altivez', .8); return true; }
  hiere(n) { this.e.vida = Math.max(0, this.e.vida - n * DAÑO[ajustes.dificultad]); this.vibra = Math.min(1, n / 40); son.duele(); this.golpeado = 4; if (this.e.vida <= 0) this.muere('Has caído.'); }
  /** Salto corto a un lado: hacia donde vas o, si no te mueves, hacia atrás. */
  esquiva() { const mx = (pulsada('izquierda') ? 1 : 0) - (pulsada('derecha') ? 1 : 0) - touchAxes.x, mz = (pulsada('adelante') ? 1 : 0) - (pulsada('atras') ? 1 : 0) - touchAxes.y, a = mx || mz ? this.yaw + Math.atan2(mx, mz) : this.rumbo + Math.PI; this.v.x = Math.sin(a) * 9.5; this.v.z = Math.cos(a) * 9.5; this.rueda = .3; }
  muere(t) { if (this.muerto) return; this.muerto = true; this.alMorir?.(t); }
  avanza(dt, cam) {
    const e = this.e, z = this.zona, p = this.p, s = ajustes.sensibilidad / 100 * .0023; if (this.muerto) return;
    if (raton.x || raton.y) this.centra = 0; this.yaw -= raton.x * s; this.pitch = cl(this.pitch + raton.y * s * (ajustes.invertirY ? -1 : 1), -1.05, 1.25); this.dist = cl(this.dist * 1.12 ** raton.rueda, 1.7, 8.5); raton.x = raton.y = raton.rueda = 0;
    if (this.centra) { this.yaw += dif(this.rumbo - this.yaw) * (1 - Math.exp(-7 * dt)); this.pitch = am(this.pitch, .16, 6, dt); if (Math.abs(dif(this.rumbo - this.yaw)) < .01) this.centra = 0; }
    if (this.monta) return this.monta.vuela(dt, this, cam);
    // intención
    let mx = 0, mz = 0; if (!this.quieto) { mx = (pulsada('izquierda') ? 1 : 0) - (pulsada('derecha') ? 1 : 0) - touchAxes.x; mz = (pulsada('adelante') ? 1 : 0) - (pulsada('atras') ? 1 : 0) - touchAxes.y; } const hay = mx || mz; if (!hay) this.correOn = false;
    const quiere = ajustes.correrFijo ? this.correOn : pulsada('correr'); this.agachado = am(this.agachado, this.agachadoOn ? 1 : 0, 9, dt); if (e.aguante <= 0) this.agotado = true; if (e.aguante > 25) this.agotado = false; this.corre = hay && quiere && !this.agotado && this.suelo !== null; if (this.corre && this.agachadoOn) this.agachadoOn = false;
    this.impulso = Math.max(0, this.impulso - dt); this.enfria = Math.max(0, this.enfria - dt); const agua = (z.d.agua ?? -1e9) - p.y, nada = agua > 1.15; if (this.corre) this.agachadoOn = false; /* nadie corre en cuclillas */ let vm = (this.corre ? 5.6 : this.agachadoOn ? 1.35 : 2.05) * (this.impulso ? 1.2 : 1) * (this.persona.f.enano ? .88 : 1); if (agua > .35) vm *= .5; vm *= this.lento ?? 1; if (hay) vm *= Math.max(.4, Math.min(1, Math.hypot(mx, mz))); /* la palanca a medias, a paso lento */ this.rueda = Math.max(0, (this.rueda ?? 0) - dt);
    if (nada) { e.aguante -= dt * 15; if (Math.random() < dt * 1.4) son.agua(); if (e.aguante <= 0) return this.muere('El agua no perdona. Ni la armadura.'); } else if (this.corre) e.aguante -= dt * 7.5 * (this.impulso ? .3 : 1); else e.aguante += dt * (hay ? 9 : 16); e.aguante = cl(e.aguante, 0, 100);
    this.golpeado = Math.max(0, (this.golpeado ?? 0) - dt); const tope = vidaMax(e); if (!this.golpeado && !this.escoltado) e.vida = Math.min(tope, e.vida + dt * (this.enCombate ? 1.2 : 6));
    let vx = 0, vz = 0; if (hay) { const a = this.yaw + Math.atan2(mx, mz); if ((this.lento ?? 1) === 1) this.rumbo += dif(a - this.rumbo) * (1 - Math.exp(-(this.corre ? 14 : 16) * dt)); vx = Math.sin(a) * vm; vz = Math.cos(a) * vm; } if (this.lanza > 0) { const q = Math.min(this.lanza, 6 * dt); this.lanza -= q; vx += Math.sin(this.rumbo) * q / dt; vz += Math.cos(this.rumbo) * q / dt; } const k = this.rueda ? 1.5 : this.suelo ? hay ? 15 : 13 : 2.2; this.v.x = am(this.v.x, vx, k, dt); this.v.z = am(this.v.z, vz, k, dt);
    if (this.quieto && this.miraA) this.rumbo += dif(Math.atan2(this.miraA.x - p.x, this.miraA.z - p.z) - this.rumbo) * (1 - Math.exp(-6 * dt));
    // horizontal, con cuestas y límites
    const ox = p.x, oz = p.z, h0 = z.terr.y(ox, oz); { /* a trozos de un palmo: de un salto largo, en un equipo lento, se pasaba al otro lado de una tapia */ const n = Math.max(1, Math.ceil(Math.hypot(this.v.x, this.v.z) * dt / .15)), q = dt / n; let toca = false; for (let i = 0; i < n; i++) { p.x += this.v.x * q; p.z += this.v.z * q; toca = this.cuerpos?.(p, q) || toca; z.empuja(p); } if (toca && this.suelo) { this.v.x *= .8; this.v.z *= .8; } } const dx = p.x - ox, dz = p.z - oz, L = Math.hypot(dx, dz); if (L > 1e-5) { const q = .7, hq = z.terr.y(ox + dx / L * q, oz + dz / L * q); if (p.y - h0 < .5 && (hq - h0) / q > 1.25 && z.suelo(p.x, p.z, p.y) - z.terr.y(p.x, p.z) < .05) { p.x = ox; p.z = oz; } } const R = Math.hypot(p.x, p.z); if (R > LIMITE) { p.x *= LIMITE / R; p.z *= LIMITE / R; this.borde = 1.5; } this.borde = Math.max(0, (this.borde ?? 0) - dt);
    // vertical
    let g = z.suelo(p.x, p.z, p.y); this.pide.salta = Math.max(0, (this.pide.salta ?? 0) - dt); if (this.suelo && this.pide.salta && !this.quieto && e.aguante > 6) { this.v.y = 6.1; this.suelo = false; e.aguante -= 6; this.pide.salta = 0; this.cae0 = p.y; son.salto(); }
    if (this.suelo) { if (p.y - g > .75) { this.suelo = false; this.v.y = 0; this.cae0 = p.y; } else p.y = am(p.y, g, 18, dt); } if (!this.suelo) { this.v.y -= 17 * dt; p.y += this.v.y * dt; this.cae0 = Math.max(this.cae0, p.y); if (nada) { this.v.y *= Math.exp(-5 * dt); this.cae0 = p.y; } if (p.y <= g && this.v.y <= 0) { p.y = g; this.suelo = true; const f = this.cae0 - g; if (f > .5) { son.cae(f); this.vibra = Math.min(1, f / 9); } if (f > 5.5) this.hiere((f - 5) * 11); this.v.y = 0; } }
    if (nada && z.d.agua != null) { const fl = z.d.agua - 1.2; if (p.y < fl) { p.y = am(p.y, fl, 6, dt); this.suelo = false; this.v.y = 0; } }
    // cuerpo
    const P = this.persona, vh = Math.hypot(this.v.x, this.v.z), av = Math.hypot(p.x - ox, p.z - oz) / (dt || 1); this.recorrido += av * dt; P.vel = Math.min(vh, av * 1.3 + .02); P.agacha = this.agachado; P.aire = am(P.aire ?? 0, this.suelo ? 0 : 1, 12, dt); P.raiz.rotation.y = this.rumbo; if (this.impulso <= 0 && this.imp0 > 0) P.ponHumor(P.f.humor, .6); this.imp0 = this.impulso; if (this.suelo && av > .4) { const f = Math.floor(P.fase / Math.PI); if (f !== this.pie) { this.pie = f; agua > .1 ? son.agua() : son.paso(this.terreno(), this.corre); } }
    this.camara(dt, cam);
  }
  camara(dt, cam) {
    const p = this.p, P = this.persona, alto = P.yCabeza - this.agachado * .3, ap = this.ap = am(this.ap ?? 0, this.apuntaA ? 1 : 0, 8, dt) /* apuntando: la cámara se arrima por encima del hombro */; this.foco.x = am(this.foco.x, p.x, 16, dt); this.foco.z = am(this.foco.z, p.z, 16, dt); this.foco.y = am(this.foco.y, p.y, 10, dt); const f = this.foco.clone(); f.y += alto * .93; const c = Math.cos(this.pitch), d = new THREE.Vector3(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c), dist = this.dist + (Math.min(this.dist, 2) - this.dist) * ap, hom = Math.min(.42, this.dist * .1) * (1 - ap) + .52 * ap; f.x -= Math.cos(this.yaw) * hom; f.z += Math.sin(this.yaw) * hom;
    const L = this.zona.libre(f, f.clone().addScaledVector(d, dist)); this.distR = L < this.distR ? L : am(this.distR, L, 4, dt); cam.position.copy(f).addScaledVector(d, this.distR); this.vibra = Math.max(0, this.vibra - dt * 2.4); const v = this.vibra ** 2 * .16 * ajustes.vibracion / 100 * (ajustes.reducir ? 0 : 1); if (v) { cam.position.x += (Math.random() - .5) * v; cam.position.y += (Math.random() - .5) * v; } cam.lookAt(f.x, f.y + .06, f.z); P.raiz.visible = this.distR > .75;
    const fo = ajustes.fov + (this.corre && !ajustes.reducir ? 4 : 0) - 13 * ap; if (Math.abs(cam.fov - fo) > .02) { cam.fov = am(cam.fov, fo, 5, dt); cam.updateProjectionMatrix(); }
  }
}
