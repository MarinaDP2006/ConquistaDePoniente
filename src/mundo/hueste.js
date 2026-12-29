// Lo que se mueve más allá de tu brazo: centinelas en las murallas, la columna en el camino, las líneas que chocan cuando hay guerra y los barcos que bogan.
// Solo imagen: no pega, no decide y no se sincroniza. Lee el estado de la campaña y calla.
import * as THREE from 'three';
import { hornea, Multitud } from '../personajes/multitud.js';
import { Nave } from './naves.js';
import { viento } from '../personajes/taller.js';
import { estandarte } from '../cliente/nucleo/texturas.js';
import { llamas } from '../cliente/escenas/encargo.js';
import { ajustes } from '../cliente/nucleo/ajustes.js';
import { son } from '../cliente/nucleo/audio.js';
const { sin, cos, max, min, abs, hypot: H, atan2, PI } = Math, dif = a => atan2(sin(a), cos(a)), azar = (a, b) => a + Math.random() * (b - a), V = new THREE.Vector3(), am = THREE.MathUtils.damp;
export const SOLDADOS_POR_EJERCITO = 100;
const CUANTOS = { baja: { al: 0, col: 0, lin: SOLDADOS_POR_EJERCITO, tr: SOLDADOS_POR_EJERCITO, naves: 2 }, media: { al: 0, col: 0, lin: SOLDADOS_POR_EJERCITO, tr: SOLDADOS_POR_EJERCITO, naves: 3 }, alta: { al: 0, col: 0, lin: SOLDADOS_POR_EJERCITO, tr: SOLDADOS_POR_EJERCITO, naves: 3 }, ultra: { al: 0, col: 0, lin: SOLDADOS_POR_EJERCITO, tr: SOLDADOS_POR_EJERCITO, naves: 4 } }, EJE = new THREE.Vector3(0, 0, 1), RUMBO = new THREE.Vector3(), Q1 = new THREE.Quaternion(), M1 = new THREE.Matrix4(), UNO = new THREE.Vector3(1, 1, 1);
export class Hueste {
  constructor(campo) { this.c = campo; this.z = campo.z; this.e = campo.e; this.grupos = []; this.naves = []; this.sueltos = []; const d = this.z.d; this.casa = d.casa; this.rel = d.casa === this.e.casa ? 'propia' : this.e.reino[d.casa]?.est ?? 'neutral'; this.n = CUANTOS[ajustes.calidad === 'auto' ? ajustes.perfilAuto ?? 'media' : ajustes.calidad] ?? CUANTOS.media; this.deEllos = d.casa === 'trono' ? 'capadorada' : 'guardia-' + d.casa; this.mia = 'guardia-' + this.e.casa; this.guarnicion = ['conquistada', 'ruina'].includes(this.rel) ? this.mia : this.deEllos; this.vivo = true; }
  mete(m) { this.grupos.push(m); this.z.escena.add(m.m); return m; }
  /** Se monta después de entrar, sin retrasar la llegada: lo lejano puede aparecer un segundo más tarde. */
  async monta() {
    const o = this.z.obra, h = await hornea(this.guarnicion, ['marcha', 'vela', 'instruye', 'vitorea']); if (!this.vivo) return this; this.almenas(h, o); await this.columna(h); if (!this.vivo) return this; await this.formacion(h); if (!this.vivo) return this; if (this.rel === 'guerra') await this.campoDeBatalla(); if (this.vivo && this.z.d.agua != null) await this.flota(); this.listo = true; return this;
  }
  almenas(h, o) {
    if (this.n.al <= 0) return;
    const j = this.z.d.inicio, l = o.col.filter(c => c.tipo === 'muralla' && !c.rad && c.hz > 4.5 && c.hx > .9 && c.y1 - o.alt(c.x, c.z) > 4.5).sort((a, b) => H(a.x - j[0], a.z - j[1]) - H(b.x - j[0], b.z - j[1])), si = []; for (const c of l) { if (si.length >= this.n.al) break; if (si.every(q => H(q.x - c.x, q.z - c.z) > 15)) si.push(c); } if (!si.length) return;
    this.al = this.mete(new Multitud(h, si.length)); this.al.l.forEach((f, i) => { const c = si[i]; f.c = c; f.u = azar(-1, 1) * (c.hz - 1); f.d = i % 2 ? 1 : -1; f.q = azar(0, 9); });
  }
  /** La tropa del lugar, siempre a la vista: formación compacta o despliegue de reserva seguro. */
  async formacion(h) {
    const n = SOLDADOS_POR_EJERCITO, j = this.z.d.inicio;
    const s = this.llano(38, 120, 62, [7, 13]) ?? this.llano(38, 165, 80, [6, 10]) ?? this.llano(10, 225, 55, [5, 9]);
    const m = this.mete(new Multitud(h, n)), ry = s ? atan2(j[0] - s[0], j[1] - s[2]) : 0;
    this.tr = { m, fase:0, t:7, u:0, vel:0, d:1, ry, an:Math.max(4, Math.round(Math.sqrt(n * 1.6))) };
    if (s) {
      this.tr.x=s[0]; this.tr.z=s[2];
      m.l.forEach((f,i)=>{f.base=[(i%this.tr.an-(this.tr.an-1)/2)*1.25,-(i/this.tr.an|0)*1.5+n/this.tr.an*.75];f.clip='vela';f.r=ry;f.ap=[0,0];});
    } else {
      const sitios=this.posicionesReserva(n);
      if (sitios.length<n) {
        this.falloFormacion=`La sede solo encontró ${sitios.length} de ${n} posiciones despejadas para su ejército.`;
        this.z.escena.remove(m.m); m.quita(); this.grupos=this.grupos.filter(g=>g!==m); this.tr=null; return;
      }
      this.tr.esparcida=true; this.tr.sitios=sitios;
      const centro=sitios.reduce((a,p)=>{a.x+=p.x;a.z+=p.z;return a;},{x:0,z:0});
      this.tr.x=centro.x/n; this.tr.z=centro.z/n;
      for(let i=0;i<n;i++){const f=m.l[i],p=sitios[i];f.sitio=p;f.p.set(p.x,p.y,p.z);f.r=ry;f.clip='vela';f.t=i*.031;}
    }
    this.tr.pano=await this.pendon(h.id===this.mia?this.e.casa:this.casa);
    if(this.vivo){this.z.escena.add(this.tr.pano);this.sueltos.push(this.tr.pano);}
  }
  /** Encuentra cien emplazamientos terrestres separados, fuera de sólidos y tejados. Solo se usa cuando no existe una explanada continua. */
  posicionesReserva(total) {
    const [ix,iz]=this.z.d.inicio, agua=this.z.d.agua??-1e9, sitios=[], minDist=1.05;
    for(let radio=14;radio<=230&&sitios.length<total;radio+=1.7){
      const pasos=Math.max(24,Math.ceil(2*Math.PI*radio/1.35));
      for(let i=0;i<pasos&&sitios.length<total;i++){
        const a=i/pasos*Math.PI*2, x=ix+Math.sin(a)*radio, z=iz+Math.cos(a)*radio, y=this.z.terr.y(x,z);
        if(!Number.isFinite(y)||y<agua+1.1||this.z.techado?.(x,z)||this.z.obra.dentro(x,z,y+.8))continue;
        let suave=true;
        for(const [dx,dz] of [[.65,0],[-.65,0],[0,.65],[0,-.65]]){
          const h=this.z.terr.y(x+dx,z+dz);
          if(!Number.isFinite(h)||Math.abs(h-y)>1.05||h<agua+.8||this.z.obra.dentro(x+dx,z+dz,h+.6)){suave=false;break;}
        }
        if(!suave||sitios.some(p=>H(p.x-x,p.z-z)<minDist))continue;
        sitios.push({x,y,z});
      }
    }
    return sitios;
  }
  instruccion(dt, j) {
    const t=this.tr,s=sin(t.ry),c=cos(t.ry);
    if((t.t-=dt)<=0){t.fase=(t.fase+1)%4;t.t=[azar(6,10),azar(14,20),azar(4,6),99][t.fase];const anim=['vela','instruye','vitorea','marcha'][t.fase];for(const f of t.m.l){t.m.pon(f,anim,t.fase===1?(t.esparcida?0:-f.base[1]*.04+1):t.fase===3?0:undefined);f.ritmo=t.fase===1||t.fase===3?1:azar(.92,1.08);}}
    if(t.esparcida){
      if(t.fase===3)t.u+=dt*.4;
      for(let i=0;i<t.m.l.length;i++){const f=t.m.l[i],p=t.sitios[i],balance=t.fase===3?Math.sin(t.u+i*.33)*.12:0;f.p.set(p.x+Math.sin(t.ry)*balance,p.y,p.z+Math.cos(t.ry)*balance);f.r+=dif(t.ry-f.r)*min(1,5*dt);}
      t.m.avanza(dt);t.pano?.position.set(t.x,this.z.terr.y(t.x,t.z),t.z);if(t.pano)t.pano.rotation.y=t.ry+.4;return;
    }
    if(t.fase===3){t.vel=am(t.vel,1.4,3,dt);t.u+=t.vel*t.d*dt;if(t.u*t.d>5){t.d*=-1;t.t=0;t.fase=3;}}else t.vel=am(t.vel,0,5,dt);
    const r=t.ry+(t.fase===3&&t.d<0?PI:0);
    for(const f of t.m.l){const u=f.base[0],v=f.base[1]+t.u,x=t.x+u*c+v*s,z=t.z-u*s+v*c,a=x+f.ap[0]-j.x,b=z+f.ap[1]-j.z,e=H(a,b)||.01,k=e<1?(1-e):0;f.ap[0]=am(f.ap[0]+a/e*k,0,.8,dt);f.ap[1]=am(f.ap[1]+b/e*k,0,.8,dt);f.p.x=x+f.ap[0];f.p.z=z+f.ap[1];f.p.y=this.z.terr.y(f.p.x,f.p.z);f.r+=dif(r-f.r)*min(1,5*dt);}
    t.m.avanza(dt);const v=t.m.l.length/t.an*.75+2.2+t.u,x=t.x+v*s,z=t.z+v*c;t.pano?.position.set(x,this.z.terr.y(x,z),z);if(t.pano)t.pano.rotation.y=t.ry+.4;
  }
  /** El camino más largo que haya, medido en metros. */
  camino() {
    const l = (this.z.d.caminos ?? []).map(([p]) => p).filter(p => p.length > 1).map(p => { let q = p.map(([x, k]) => new THREE.Vector2(x, k)); const s = [0], r = [q[0]]; for (let i = 1; i < q.length; i++) { const L = q[i].distanceTo(q[i - 1]), n = Math.ceil(L / 4); for (let k = 1; k <= n; k++) { const v = q[i - 1].clone().lerp(q[i], k / n); if (H(v.x, v.y) > 225) continue; s.push(s.at(-1) + r.at(-1).distanceTo(v)); r.push(v); } } return { r, s, L: s.at(-1) }; }).sort((a, b) => b.L - a.L);
    if (l[0]?.L > 45) return l[0];
    // Si la zona no trae un camino cartografiado, no desaparece la guarnición:
    // se busca un claro comprobado y se patrulla en formación alrededor de él.
    const claro = this.llano(48, 100);
    if (!claro) return null;
    const [x, , z] = claro, [ix, iz] = this.z.d.inicio, rumbo = atan2(ix - x, iz - z), sx = cos(rumbo), sz = -sin(rumbo);
    const r = Array.from({ length: 11 }, (_, i) => new THREE.Vector2(x + sx * (i * 3 - 15), z + sz * (i * 3 - 15))), s = [0];
    for (let i = 1; i < r.length; i++) s.push(s.at(-1) + r[i].distanceTo(r[i - 1]));
    return { r, s, L: s.at(-1), patrulla: true };
  }
  async columna(h) {
    if (this.n.col <= 0) return;
    const c = this.camino(); if (!c) return; if (H(c.r[0].x, c.r[0].y) < H(c.r.at(-1).x, c.r.at(-1).y)) { c.r.reverse(); const L = c.L; c.s = c.s.map(s => L - s).reverse(); } const m = this.mete(new Multitud(h, this.n.col)); this.co = { ...c, m, u: c.L * .35, d: -1, vel: 0, giro: 0, fin: max(20, c.L - 34) }; m.l.forEach((f, i) => { f.fila = i >> 1; f.lado = i % 2 ? 1 : -1; f.clip = 'marcha'; f.t = 0; f.ritmo = 1; }); this.co.pano = await this.pendon(h.id === this.mia ? this.e.casa : this.casa); this.z.escena.add(this.co.pano);
  }
  async pendon(casa) { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, 3.6, 7), new THREE.MeshStandardMaterial({ color: '#4a3826', roughness: .9 })); p.position.y = 1.8; g.add(p); const t = casa === 'trono' ? null : await estandarte(casa), q = new THREE.PlaneGeometry(.95, 1.5, 8, 10); q.translate(.48, 2.7, 0); const m = new THREE.MeshStandardMaterial({ side: 2, roughness: .9, ...(t ? { map: t, alphaTest: .5 } : { color: '#7a1a20' }) }); m.onBeforeCompile = s => { s.uniforms.uT = viento; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=position.x*(.22*sin(uT*4.2-position.x*5.)+.08*sin(uT*7.+position.y*4.));'); }; m.customProgramCacheKey = () => 'pendon'; const f = new THREE.Mesh(q, m); f.castShadow = p.castShadow = true; g.add(f); return g; }
  en(c, u) { u = THREE.MathUtils.clamp(u, 0, c.L); let i = 1; while (i < c.s.length - 1 && c.s[i] < u) i++; const a = c.r[i - 1], b = c.r[i], k = (u - c.s[i - 1]) / (c.s[i] - c.s[i - 1] || 1); return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, atan2(b.x - a.x, b.y - a.y)]; }
  /** Un llano lejos de los muros donde quepan dos líneas de frente. */
  llano(r0 = 95, r1 = 185, ideal = 105, anillos = [9, 18]) { const z = this.z, [ix, iz] = z.d.inicio, agua = z.d.agua ?? -1e9; let m = null, n = 1e9; const via = (this.co?.r ?? []).filter((_, i) => i % 3 === 0); for (let i = 0; i < 500; i++) { const r = r0 + (r1 - r0) * Math.sqrt(i / 500), a = i * 2.4, x = ix * .4 + sin(a) * r, k = iz * .4 + cos(a) * r; if (H(x, k) > 200 || via.some(p => H(p.x - x, p.y - k) < 12)) continue; const y = z.terr.y(x, k); if (y < agua + 1.5 || z.techado?.(x, k)) continue; let d = 0; for (let j = 0; j < 12; j++) for (const q of anillos) { const X = x + sin(j * .524) * q, K = k + cos(j * .524) * q, h = z.terr.y(X, K); d = max(d, h < agua + .8 || z.obra.dentro(X, K, h) ? 99 : abs(h - y)); } const v = d * 8 + abs(H(x - ix, k - iz) - ideal) * .1 + (this.tr && H(x - this.tr.x, k - this.tr.z) < 45 ? 200 : 0); if (d < 7 && v < n) { n = v; m = [x, y, k]; } } return m; }
  async campoDeBatalla() {
    const s = this.llano(); if (!s) return; const [a, b] = [await hornea(this.mia, ['pelea', 'acomete', 'cae', 'bruces', 'vitorea', 'corre']), await hornea(this.deEllos, ['pelea', 'acomete', 'cae', 'bruces', 'vela', 'corre'])]; if (!this.vivo) return; const j = this.z.d.inicio, ry = atan2(j[0] - s[0], j[1] - s[2]), n = this.n.lin; this.ba = { x: s[0], z: s[2], ry, e: 0, t: 0, prox: 2, ruido: 1, salva: 5, vuelve: -99, lados: [] }; { let q = 10; for (; q < 52; q += 3) { const X = s[0] + sin(ry) * (q + 6), K = s[2] + cos(ry) * (q + 6); if (this.z.terr.y(X, K) < (this.z.d.agua ?? -1e9) + 1 || this.z.obra.dentro(X, K, this.z.terr.y(X, K) + .5)) break; } this.ba.huida = q; }
    for (const [k, h] of [a, b].entries()) { const m = this.mete(new Multitud(h, n)); this.ba.lados.push(m); m.l.forEach((f, i) => { const an = Math.ceil(n / 2), fila = i / an | 0, u = (i % an - (an - 1) / 2) * 1.7 + azar(-.3, .3), v = (k ? 1 : -1) * (.85 + fila * 1.9 + azar(-.15, .2)); f.base = [u, v]; f.k = k; f.lid = i % 3 === 1 ? 'acomete' : 'pelea'; f.clip = f.lid; f.t = azar(0, 2.6); f.fila = fila; }); const p = await this.pendon(k ? this.casa : this.e.casa); p.userData.v = (k ? 1 : -1) * 5; this.ba.lados[k].pano = p; this.z.escena.add(p); this.sueltos.push(p); }
    const G = new THREE.BufferGeometry(), N = 26; G.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: N }, (_, i) => [i / N, i * .618 % 1, i * .377 % 1]).flat(), 3)); const P = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: viento, e: { value: innerHeight } }, vertexShader: 'uniform float t,e;varying float a;void main(){float k=fract(position.x+t*.13);vec3 p=vec3((position.y-.5)*22.,.3+k*2.6,(position.z-.5)*7.);vec4 m=modelViewMatrix*vec4(p,1.);a=(1.-k)*smoothstep(0.,.2,k);gl_Position=projectionMatrix*m;gl_PointSize=min(e*.3,e*(1.2+k*2.4)/-m.z);}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.5,.45,.38,a*.2*smoothstep(1.,.1,d));}' })); P.frustumCulled = false; P.position.set(s[0], s[1], s[2]); P.rotation.y = ry; this.z.escena.add(P); this.sueltos.push(P); this.ba.polvo = P; const A = this.fa = { m: new THREE.InstancedMesh(new THREE.CylinderGeometry(.014, .014, .8, 4).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: '#4a3a28', roughness: .9 }), 48), l: [] }; A.m.count = 0; A.m.frustumCulled = false; this.z.escena.add(A.m); this.sueltos.push(A.m);
  }
  /** Por dónde se puede navegar: el arco de mar más largo que rodea el lugar. */
  rutaMar() { const d = this.z.d, ho = (x, k) => d.alt(x, k) < d.agua - 2.2 && !this.z.obra.dentro(x, k, d.agua); let m = null; for (const R of [130, 160, 190, 225, 265, 310]) { const n = 72, si = Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return [-14, 0, 14].every(q => [-.05, 0, .05].every(w => ho(sin(a + w) * (R + q), cos(a + w) * (R + q)))); }); if (si.every(Boolean)) return { R, a0: 0, a1: 2 * PI, todo: true }; let i0 = si.indexOf(false), l = 0; for (let k = 1; k <= n; k++) { if (si[(i0 + k) % n]) l++; else { const L = l / n * 2 * PI * R - R * .1; if (l && L > 70 && (!m || L > m.L * 1.6)) m = { R, L, a0: (i0 + k - l) / n * 2 * PI, a1: (i0 + k - 1) / n * 2 * PI }; l = 0; } } } return m; }
  async flota() {
    const r = this.rutaMar(); if (!r) return; const guerra = this.rel === 'guerra', [ix, iz] = this.z.d.inicio, a = atan2(ix, iz), L = (r.a1 - r.a0) * r.R, n = guerra ? this.n.naves > 2 && L > 230 ? 4 : 2 : min(this.n.naves, r.todo ? 9 : max(1, L / 70 | 0));
    for (let i = 0; i < n; i++) { const casa = guerra ? i % 2 ? this.casa : this.e.casa : this.rel === 'propia' || i === 0 ? this.casa : null, v = await Nave.crea(casa, guerra && i % 2 ? this.deEllos : guerra ? this.mia : this.guarnicion, this.z.escena, { armada: guerra }); if (!this.vivo) { v.quita(); return; } Object.assign(v, { r, R: r.R + (i % 2 ? 1 : -1) * (r.todo ? 9 : 6) * (i ? 1 : 0), a: r.todo ? a + i * (guerra ? .16 : 2 * PI / n) : THREE.MathUtils.clamp(r.a0 + (r.a1 - r.a0) * (guerra ? .4 : (i + .5) / n), r.a0, r.a1), d: i % 2 && !guerra ? -1 : 1, vel: 0 }); this.naves.push(v); }
    if (guerra) { const p = 85 / r.R; if (n > 2 && !r.todo) this.naves[0].r = { ...r, a1: r.a1 - p }; this.duelos = []; for (let i = 0; i < n; i += 2) this.duelos.push({ a: this.naves[i], b: this.naves[i + 1], tras: i ? p : 0, fase: 'tiro', t: i ? 21 : 14, sep: .2 + 8 / r.R, off: 15, dh: 0 }); await this.combateNaval(); }
  }
  async combateNaval() { const n = 40, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { e: { value: innerHeight } }, vertexShader: 'uniform float e;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=max(2.,min(e*.06,e*.55/-m.z));}', fragmentShader: 'void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(mix(vec3(1.,.85,.5),vec3(1.,.3,.05),d),(1.-d));}' })); m.frustumCulled = false; this.z.escena.add(m); this.sueltos.push(m); this.fl = { m, l: Array.from({ length: n }, () => ({ t: 9 })), prox: 2 }; for (const v of this.naves) { const f = llamas(1.5); f.position.set(0, v.tam * 1.1, -4); f.visible = false; v.g.add(f); v.fuego = f; }
    // las planchas del abordaje, con quien pelea encima
    const mat = new THREE.MeshStandardMaterial({ color: '#6b5238', roughness: .9 }); for (const d of this.duelos) { const g = d.puente = new THREE.Group(); for (const z of [-2.6, 2.4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(5.4, .09, .95), mat); p.position.set(3.7, d.a.tam * 1.62, z); p.castShadow = true; g.add(p); } g.visible = false; d.a.g.add(g); }
  }
  // ---------- cada cuadro
  avanza(dt) {
    if (!this.listo) return; const j = this.c.j.p; if (this.al) { for (const f of this.al.l) { const c = f.c, a = c.s, b = c.c; if ((f.q -= dt) > 0) { this.al.pon(f, 'vela'); f.r += dif(atan2(b, -a) * 1 + (f.lado ?? 0) - f.r) * min(1, 2 * dt); } else { this.al.pon(f, 'marcha'); f.u += f.d * 1.25 * dt; f.r += dif(atan2(a * f.d, b * f.d) - f.r) * min(1, 5 * dt); if (abs(f.u) > c.hz - 1.2) { f.u = Math.sign(f.u) * (c.hz - 1.2); f.d *= -1; f.q = azar(5, 16); f.lado = Math.random() < .5 ? 0 : PI; } } f.p.set(c.x + a * f.u, c.y1, c.z + b * f.u); } this.al.avanza(dt); }
    if (this.co) this.marcha(dt, j); if (this.tr) this.instruccion(dt, j); if (this.ba) this.batalla(dt, j); if (this.duelos) this.mar(dt); else for (const n of this.naves) this.boga(n, dt); if (this.fl) this.flechas(dt);
  }
  marcha(dt, j) {
    const c = this.co, [x, k, r] = this.en(c, c.u), s = c.d; const cerca = c.m.l.some(f => H(f.p.x - j.x, f.p.z - j.z) < 3.2 && !f.fuera), para = c.giro > 0 || cerca; c.vel = am(c.vel, para ? 0 : 1.4, 3, dt); c.u += c.vel * s * dt; if (c.giro > 0) { c.giro -= dt; if (c.giro <= 0) c.d *= -1; } else if (c.u < 6 && s < 0 || c.u > c.fin && s > 0) c.giro = 9;
    const n = Math.ceil(c.m.l.length / 2) * 1.45; for (const f of c.m.l) { const u = c.u + (f.fila * 1.45 + 1.4 - n / 2) * -c.d, [a, b, ry] = this.en(c, u), q = ry + (c.d < 0 ? PI : 0), X = a + cos(ry) * f.lado * .62, K = b - sin(ry) * f.lado * .62; f.p.set(X, this.z.suelo(X, K, this.z.terr.y(X, K) + .5), K); if (c.vel > .25) f.r += dif(q - f.r) * min(1, 6 * dt); c.m.pon(f, c.vel > .25 ? 'marcha' : 'vela', c.vel > .25 ? 0 : undefined); } const [a, b, ry] = this.en(c, c.u + (n / 2 + .4) * c.d); c.pano.position.set(a, this.z.terr.y(a, b), b); c.pano.rotation.y = ry + (c.d < 0 ? PI : 0); c.m.avanza(dt);
  }
  /** Cuánto se oye algo desde donde estás, y por qué lado. */
  oye(x, z, L) { const j = this.c.j, d = H(x - j.p.x, z - j.p.z); return [this.c.dentro ? 0 : max(0, 1 - d / L) ** 1.6, d < 2 ? 0 : THREE.MathUtils.clamp(-sin(atan2(x - j.p.x, z - j.p.z) - (j.yaw ?? 0)), -1, 1)]; }
  /** Dos líneas que se golpean. Caen, los de atrás ocupan el hueco; si te acercas, los de enfrente se retiran, se rehacen a la vista y vuelven a cargar. */
  batalla(dt, j) {
    const b = this.ba, s = sin(b.ry), c = cos(b.ry), cerca = H(j.x - b.x, j.z - b.z), D = this.c.dr; b.t += dt; if (!b.rota && b.t - b.vuelve > 24 && (cerca < 20 || D && D.fuegoT > 0 && H(D.p.x - b.x, D.p.z - b.z) < 70)) { b.rota = b.t; b.polvo.visible = false; }
    if (b.rota && b.t - b.rota > 34) { b.rota = 0; b.vuelve = b.t; b.polvo.visible = true; for (const m of b.lados) for (const f of m.l) { if (f.k) { f.entra = max(2, f.lejos ?? 0); f.lejos = 0; m.pon(f, 'corre'); } else m.pon(f, f.lid); } }
    b.vaiven = am(b.vaiven ?? 0, sin(b.t * .21) * 2.2, .8, dt); const lucha = !b.rota && b.t - b.vuelve > 9;
    if (lucha && (b.prox -= dt) <= 0) { b.prox = azar(.7, 1.9) * 24 / (this.n.lin + 8); const m = b.lados[Math.random() < .5 ? 0 : 1], v = m.l.filter(f => !f.cae && !f.entra && f.fila === 0), f = v[Math.random() * v.length | 0]; if (f) { f.cae = 7; m.pon(f, Math.random() < .5 ? 'cae' : 'bruces', 0); } }
    if (lucha && (b.ruido -= dt) <= 0) { b.ruido = azar(.12, .5); son.refriega(...this.oye(b.x, b.z, 95)); }
    if (lucha && (b.salva -= dt) <= 0) { b.salva = azar(6, 11); const de = Math.random() < .5 ? 1 : -1; son.andanada(...this.oye(b.x, b.z, 130)); for (let i = 0; i < 24; i++) { const u = azar(-9, 9), v = azar(14, 18) * de, U = u + azar(-3, 3), W = -azar(4, 9) * de, P = [[u, v], [U, W]].map(([u, v]) => { const x = b.x + u * c + v * s, z = b.z - u * s + v * c; return [x, this.z.terr.y(x, z), z]; }); this.fa.l.push({ a: P[0], b: P[1], t: -azar(0, .5), T: 1.5 }); } if (this.fa.l.length > 48) this.fa.l.splice(0, this.fa.l.length - 48); }
    this.saetas(dt);
    for (const [k, m] of b.lados.entries()) { for (const f of m.l) { let [u, v] = f.base; if (f.cae) { f.cae -= dt; if (f.cae <= 0) { f.cae = 0; f.entra = 9 * (k ? 1 : -1); m.pon(f, 'corre'); } } if (f.entra) { f.entra = Math.sign(f.entra) * max(0, abs(f.entra) - 4.2 * dt); if (!f.entra) m.pon(f, f.lid); } v += f.entra ?? 0; let r = b.ry + (k ? PI : 0); v += b.vaiven; if (b.rota && !f.cae) { if (k) { const q = b.huida; f.entra = 0; if ((f.lejos ?? 0) < q) { f.lejos = min(q, (f.lejos ?? 0) + dt * 4.2); r += PI; m.pon(f, 'corre'); } else m.pon(f, 'vela'); } else { f.entra = 0; m.pon(f, 'vitorea'); } } v += f.lejos ?? 0; if (!(f.cae && f.cae < 6.2)) { f.p.x = b.x + u * c + v * s; f.p.z = b.z - u * s + v * c; } f.p.y = this.z.terr.y(f.p.x, f.p.z) - (f.cae && f.cae < 1.4 ? (1.4 - f.cae) * .35 : 0); f.fuera = this.z.d.agua != null && f.p.y < this.z.d.agua; f.r += dif(r - f.r) * min(1, 9 * dt); } m.avanza(dt); const v = m.pano.userData.v + b.vaiven + (k ? max(...m.l.slice(0, 4).map(f => (f.lejos ?? 0) + abs(f.entra ?? 0))) : 0), X = b.x + v * s, K = b.z + v * c; m.pano.position.set(X, this.z.terr.y(X, K), K); m.pano.rotation.y = b.ry + .5; }
  }
  /** Las flechas suben, bajan y se quedan clavadas un rato. */
  saetas(dt) {
    const A = this.fa; let n = 0; for (const q of A.l) { q.t += dt; const k = q.t / q.T; if (k < 0) continue; const w = min(1, k), alto = 7.5; V.set(q.a[0] + (q.b[0] - q.a[0]) * w, q.a[1] + 1.7 + (q.b[1] - q.a[1] - 1.4) * w + 4 * alto * w * (1 - w), q.a[2] + (q.b[2] - q.a[2]) * w); RUMBO.set(q.b[0] - q.a[0], q.b[1] - q.a[1] - 1.4 + 4 * alto * (1 - 2 * w), q.b[2] - q.a[2]).normalize(); A.m.setMatrixAt(n++, M1.compose(V, Q1.setFromUnitVectors(EJE, RUMBO), UNO)); } A.l = A.l.filter(q => q.t < q.T + 9); A.m.count = n; A.m.instanceMatrix.needsUpdate = true;
  }
  /** La batalla del mar: se cruzan flechas, se arriman, se abordan, y la que pierde arde, escora y se va al fondo. Luego llega otra. */
  mar(dt) {
    const g = this.naves[0], junto = this.duelos.some(d => d.fase === 'aborda' || d.fase === 'arrima'); this.boga(g, dt, junto); const w = this.z.d.agua, gira = g.vira ? THREE.MathUtils.smoothstep(g.vira, 0, 1) * PI : 0;
    for (const d of this.duelos) {
      const { a, b } = d, r = g.r; if (a !== g) { a.R = g.R; a.a = am(a.a, g.a + d.tras, 2, dt); this.situa(a, g, gira, 0, dt); } d.t -= dt; const pega = d.fase === 'aborda', [k, x] = this.oye(a.x ?? 0, a.z ?? 0, 240);
      if (d.t <= 0 && !g.vira) {
        if (d.fase === 'tiro') { d.fase = 'arrima'; d.t = 9; } else if (d.fase === 'arrima') { d.fase = 'aborda'; d.t = azar(15, 22); son.naufragio(k * .4, x); } else if (pega) { d.fase = 'hunde'; d.t = 24; b.arde = 30; son.naufragio(k, x); } else { d.fase = 'tiro'; d.t = azar(16, 26); d.dh = 0; b.arde = 0; d.sep = min(1.1, 95 / r.R); d.off = 26; b.ve(true); for (const q of b.rem.l) b.rem.pon(q, 'vela'); }
        const c = d.fase === 'aborda', la = -g.d; /* la otra nave va siempre por fuera */ d.puente.visible = c; d.puente.rotation.y = la > 0 ? 0 : PI; for (const [m, si] of [[a.rem, c], [b.rem, c]]) for (const [i, q] of m.l.entries()) { q.r = si ? (m === a.rem ? la : -la) * PI / 2 + azar(-.3, .3) : q.r; m.pon(q, si ? i % 2 ? 'pelea' : 'acomete' : d.fase === 'hunde' && m === a.rem ? 'vela' : q.clip); }
      }
      const cierra = d.fase === 'arrima' || pega; d.sep = am(d.sep, cierra ? 0 : d.fase === 'hunde' ? .02 : 14 / r.R, cierra ? .75 : .16, dt); d.off = am(d.off, cierra ? 7.45 : d.fase === 'hunde' ? 17 : 15, cierra ? .75 : .4, dt); if (d.fase === 'hunde') { d.dh = min(1, d.dh + dt / 17); if (d.dh >= 1) b.ve(false); if (Math.random() < dt * .5) son.naufragio(k * .5 * (1 - d.dh), x); } if (pega && Math.random() < dt * 3) son.refriega(k, x);
      b.vel = a.vel; b.R = g.R + d.off; b.a = r.todo ? a.a - d.sep : max(r.a0, a.a - d.sep); this.situa(b, g, gira, d.dh, dt);
    }
  }
  /** Una nave que sigue el rumbo de la que manda. */
  situa(n, g, gira, hunde, dt) { const R = n.R + (g.vira ? sin(g.vira * PI) * 9 : 0); n.vel = g.vel; n.pon(sin(n.a) * R, this.z.d.agua, cos(n.a) * R, n.a + PI / 2 * g.d + gira * g.d, hunde ? 0 : n.vel, dt, { boga: hunde ? 0 : min(1, n.vel / 2.5), cae: g.vira ? .05 * g.d : 0, hunde }); n.arde = max(0, (n.arde ?? 0) - dt); n.fuego.visible = n.arde > 0 && hunde < .8; }
  boga(n, dt, junto) {
    const r = n.r, w = n.d * n.vel / n.R; if (!r.todo) { const da = n.d > 0 ? r.a1 - n.a : n.a - r.a0; if (da * n.R < 26 && !n.vira && !junto) n.vira = 1e-3; } n.vel = am(n.vel, n.vira ? 1.1 : junto ? .35 : 3.1, .5, dt); if (n.vira) { n.vira += dt / 14; if (n.vira >= 1) { n.vira = 0; n.d *= -1; } else n.a += w * (1 - 2 * THREE.MathUtils.smoothstep(n.vira, 0, 1)) * dt; } else n.a += w * dt;
    const gi = n.vira ? THREE.MathUtils.smoothstep(n.vira, 0, 1) * PI : 0, R = n.R + (n.vira ? sin(n.vira * PI) * 9 : 0), x = sin(n.a) * R, k = cos(n.a) * R, ry = n.a + PI / 2 * n.d + gi * n.d; n.pon(x, this.z.d.agua, k, ry, n.vel, dt, { boga: junto ? .15 : 1, cae: n.vira ? .05 * n.d : 0 }); if (n.fuego) { n.arde = max(0, (n.arde ?? 0) - dt); n.fuego.visible = n.arde > 0; }
  }
  flechas(dt) {
    const f = this.fl, u = this.duelos[f.k = f.k ?? 0], { a, b } = u, p = f.m.geometry.attributes.position; f.prox -= dt; const d = H(a.x - b.x, a.z - b.z); if (f.prox <= 0 && u.fase !== 'tiro') { f.k = (f.k + 1) % this.duelos.length; f.prox = .8; } else if (f.prox <= 0) { f.prox = azar(2.6, 4.5); son.andanada(...this.oye(a.x, a.z, 220)); const de = Math.random() < .55 ? a : b, al = de === a ? b : a; f.al = al; let n = 0; for (const q of f.l) if (q.t > q.T || !q.T) { q.t = -azar(0, .7); q.T = 1.2 + d * .02; q.a = [de.x + azar(-3, 3), de.z + azar(-3, 3)]; q.b = [al.x + azar(-5, 5), al.z + azar(-5, 5)]; q.al = al; if (++n > 12) break; } }
    f.l.forEach((q, i) => { q.t += dt; if (q.T && q.t >= 0 && q.t < q.T) { const u = q.t / q.T; p.setXYZ(i, q.a[0] + (q.b[0] - q.a[0]) * u, this.z.d.agua + 3 + sin(u * PI) * (6 + d * .16), q.a[1] + (q.b[1] - q.a[1]) * u); } else { p.setXYZ(i, 0, -999, 0); if (q.T && q.t >= q.T && !q.dado) { q.dado = true; if (Math.random() < .22) q.al.arde = 9; } } if (q.t < 0) q.dado = false; }); p.needsUpdate = true;
  }
  quita() { this.vivo = false; for (const g of this.grupos) g.quita(); for (const d of this.duelos ?? []) for (const m of d.gente ?? []) m.quita(); for (const n of this.naves) n.quita(); }
}
