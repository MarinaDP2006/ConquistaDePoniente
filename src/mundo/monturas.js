// Transporte individual: caballo en tierra y barco en zonas con mar.
import * as THREE from 'three';
import { Rebano } from './animales.js';
import { Nave } from './naves.js';
import { pulsada } from '../cliente/nucleo/entrada.js';
import { son } from '../cliente/nucleo/audio.js';

const clamp = THREE.MathUtils.clamp;
const damp = THREE.MathUtils.damp;
const H = (x, z) => Math.hypot(x, z);

function claro(z, x, k, radio = .65) {
  const y = z.terr.y(x, k);
  if (!Number.isFinite(y) || y < (z.d.agua ?? -1e9) + .55) return null;
  if (z.obra.dentro(x, k, y + 1.1)) return null;
  const p = new THREE.Vector3(x, y, k);
  z.empuja(p, radio, 2.1);
  if (H(p.x - x, p.z - k) > .3 || z.obra.dentro(p.x, p.z, y + 1.1)) return null;
  const yy = z.terr.y(p.x, p.z);
  return Number.isFinite(yy) ? { x:p.x, y:yy, z:p.z } : null;
}
function buscaTierra(z, x, k, rumbo) {
  for (const r of [4, 5.5, 7, 9, 12]) for (let i=0;i<20;i++) {
    const a=rumbo + i * Math.PI * 2 / 20;
    const q=claro(z,x+Math.sin(a)*r,k+Math.cos(a)*r,.72);
    if(q) return q;
  }
  return claro(z,x+Math.sin(rumbo)*5,k+Math.cos(rumbo)*5,.72);
}
function buscaMar(z, x, k) {
  if (z.d.agua == null) return null;
  let mejor=null, distancia=Infinity;
  for (let r=7;r<=52;r+=3) for(let i=0;i<40;i++) {
    const a=i*Math.PI*2/40, X=x+Math.sin(a)*r, Z=k+Math.cos(a)*r;
    const profundidad=z.d.alt(X,Z);
    if (!(profundidad < z.d.agua-2.2) || z.obra.dentro(X,Z,z.d.agua)) continue;
    const d=H(X-x,Z-k);
    if(d<distancia){ distancia=d; mejor={x:X,y:z.d.agua,z:Z}; }
  }
  return mejor && distancia<=42 ? mejor : null;
}

class MonturaBase {
  constructor(z, spawn, rumbo) {
    this.z=z; this.p=new THREE.Vector3(spawn.x,spawn.y,spawn.z);
    this.rumbo=rumbo; this.vel=0; this.jug=null; this.tipo=''; this.radio=4;
    this.enTierra=true; this.lleva=false; this.trepa=false;
  }
  monta(j) {
    if(j.monta) return 'Ya estás montado.';
    this.jug=j; j.base={x:j.p.x,y:j.p.y,z:j.p.z,r:j.rumbo};
    j.monta=this; j.persona.monta=true; j.persona.haz?.(null);
    j.v.set(0,0,0); j.dist0=j.dist; j.dist=this.tipo==='barco'?8:5.2;
    j.yaw=this.rumbo; j.pitch=this.tipo==='barco'?.12:.2;
    this.vel=0; return '';
  }
  colocaJinete(j, y) {
    j.p.set(this.p.x,y,this.p.z); j.rumbo=this.rumbo;
    j.persona.raiz.rotation.y=this.rumbo; j.persona.vel=Math.abs(this.vel);
    j.persona.agacha=0; j.foco.lerp(j.p,1-Math.exp(-9/60));
    j.camara(1/60,null); // se sustituye abajo en vuela con el dt real
  }
  libera(j, spawn) {
    j.monta=null; j.persona.monta=false; j.persona.haz?.(null);
    j.dist=Math.min(8,j.dist0??3.9); j.v.set(0,0,0);
    j.coloca(spawn.x,spawn.z,this.rumbo);
    j.p.y=spawn.y; j.foco.copy(j.p);
    this.jug=null; this.vel=0; return '';
  }
}

export class MonturaCaballo extends MonturaBase {
  constructor(z,escena,spawn,rumbo) {
    super(z,spawn,rumbo); this.tipo='caballo'; this.radio=4.8;
    this.caballo=new Rebano(escena,'caballo',1,{
      suelo:(x,k)=>claro(z,x,k,.35)?.y ?? null,
      estorba:(p,r)=>z.empuja(p,r,1.8)
    });
    this.caballo.pon(0,spawn.x,spawn.z,0);
    this.p.y=z.terr.y(spawn.x,spawn.z);
    this.caballo.controla(0,this.p.x,this.p.y,this.p.z,this.rumbo,0);
    this.caballo.avanza(0);
    this.silla=this.creaSilla(escena);
    this.actualizaSilla();
  }
  creaSilla(escena) {
    const g=new THREE.Group(), cuero=new THREE.MeshStandardMaterial({color:'#3d2418',roughness:.92}),
      hierro=new THREE.MeshStandardMaterial({color:'#8a744d',metalness:.65,roughness:.45});
    const manta=new THREE.Mesh(new THREE.BoxGeometry(.78,.12,1.05),new THREE.MeshStandardMaterial({color:'#6c2720',roughness:1}));
    manta.position.y=1.68; g.add(manta);
    const asiento=new THREE.Mesh(new THREE.BoxGeometry(.62,.16,.66),cuero); asiento.position.set(0,1.79,-.03); g.add(asiento);
    const pomo=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),cuero); pomo.scale.set(.85,1,.75); pomo.position.set(0,1.91,.37); g.add(pomo);
    const respaldo=new THREE.Mesh(new THREE.BoxGeometry(.58,.34,.12),cuero); respaldo.position.set(0,1.98,-.38); g.add(respaldo);
    for(const s of [-1,1]){
      const cincha=new THREE.Mesh(new THREE.BoxGeometry(.07,.55,.09),cuero); cincha.position.set(s*.34,1.39,-.08); g.add(cincha);
      const estribo=new THREE.Mesh(new THREE.TorusGeometry(.14,.035,6,12),hierro); estribo.position.set(s*.48,1.02,-.05); estribo.rotation.x=Math.PI/2; g.add(estribo);
      const rienda=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.8,6),cuero); rienda.position.set(s*.16,1.65,.55); rienda.rotation.x=.22; g.add(rienda);
    }
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    escena.add(g); return g;
  }
  actualizaSilla() {
    this.silla.position.set(this.p.x,this.p.y,this.p.z);
    this.silla.rotation.y=this.rumbo;
    this.silla.visible=true;
  }
  baja(j) {
    const spawn=buscaTierra(this.z,this.p.x,this.p.z,this.rumbo+Math.PI/2);
    if(!spawn) return 'No hay espacio seguro para desmontar aquí.';
    this.silla.visible=false; return this.libera(j,spawn);
  }
  vuela(dt,j,cam) {
    if(j.muerto) return;
    const libre=!j.quieto&&!j.muerto, giro=libre?((pulsada('izquierda')?1:0)-(pulsada('derecha')?1:0)):0;
    const acel=libre?((pulsada('adelante')?1:0)-(pulsada('atras')?1:0)):0;
    const galopa=libre&&pulsada('correr'), objetivo=acel>0?(galopa?8:4.2):acel<0?-1.8:0;
    this.rumbo+=giro*1.45*dt;
    this.vel=damp(this.vel,objetivo,acel===0?4:2.6,dt);
    const nx=this.p.x+Math.sin(this.rumbo)*this.vel*dt, nz=this.p.z+Math.cos(this.rumbo)*this.vel*dt;
    const suelo=this.z.terr.y(nx,nz), actual=this.z.terr.y(this.p.x,this.p.z);
    const puntos=[0,1.1,-1.1,2.0,-2.0];
    let bloqueado=!Number.isFinite(suelo)||suelo<(this.z.d.agua??-1e9)+.5||Math.abs(suelo-actual)>Math.max(.8,Math.abs(this.vel*dt)*.9);
    for(const d of puntos){
      const x=nx+Math.sin(this.rumbo)*d, z=nz+Math.cos(this.rumbo)*d, y=this.z.terr.y(x,z);
      if(!Number.isFinite(y)||y<(this.z.d.agua??-1e9)+.5||this.z.obra.dentro(x,z,y+1.5)){bloqueado=true;break;}
    }
    if(!bloqueado){this.p.x=nx;this.p.z=nz;this.p.y=suelo;} else this.vel=0;
    this.caballo.controla(0,this.p.x,this.p.y,this.p.z,this.rumbo,this.vel);
    this.caballo.avanza(dt);
    this.silla.position.set(this.p.x,this.p.y,this.p.z);
    this.silla.rotation.y=this.rumbo;
    j.p.set(this.p.x,this.p.y+1.93,this.p.z); j.rumbo=this.rumbo;
    j.persona.raiz.rotation.y=this.rumbo; j.persona.vel=Math.abs(this.vel); j.persona.anima(dt);
    j.foco.lerp(j.p,1-Math.exp(-8*dt)); j.camara(dt,cam);
  }
  quita(){this.caballo.quita();this.silla.removeFromParent();this.silla.traverse(o=>o.geometry?.dispose());}
}

export class MonturaBarco extends MonturaBase {
  constructor(z,escena,spawn,rumbo,nave) {
    super(z,spawn,rumbo); this.tipo='barco'; this.nave=nave; this.radio=6;
    this.profundidad=z.d.agua??0; this.enTierra=false; this.distanciaPuerto=Infinity;
  }
  puertoCerca() {
    const q=buscaTierra(this.z,this.p.x,this.p.z,this.rumbo+Math.PI/2);
    if(!q) return null;
    const d=H(q.x-this.p.x,q.z-this.p.z);
    return d<=22?{...q,d}:null;
  }
  baja(j) {
    const q=this.puertoCerca();
    if(!q) return 'Acércate a la costa o a un puerto para desembarcar.';
    this.nave.ve(false); return this.libera(j,q);
  }
  vuela(dt,j,cam) {
    if(j.muerto) return;
    const libre=!j.quieto&&!j.muerto, giro=libre?((pulsada('izquierda')?1:0)-(pulsada('derecha')?1:0)):0;
    const acel=libre?((pulsada('adelante')?1:0)-(pulsada('atras')?1:0)):0;
    const viento=libre&&pulsada('correr'), objetivo=acel>0?(viento?7.2:4.1):acel<0?-1.2:0;
    this.rumbo+=giro*.72*dt;
    this.vel=damp(this.vel,objetivo,acel===0?1.8:1.25,dt);
    const nx=this.p.x+Math.sin(this.rumbo)*this.vel*dt, nz=this.p.z+Math.cos(this.rumbo)*this.vel*dt;
    const puntos=[-this.nave.Lm*.75,-this.nave.Lm*.35,0,this.nave.Lm*.35,this.nave.Lm*.75];
    let libreAgua=true;
    for(const d of puntos){
      const x=nx+Math.sin(this.rumbo)*d,z=nz+Math.cos(this.rumbo)*d;
      if(!(this.z.d.alt(x,z)<this.profundidad-2.1)||this.z.obra.dentro(x,z,this.profundidad)){libreAgua=false;break;}
    }
    if(libreAgua){this.p.x=nx;this.p.z=nz;}else this.vel=0;
    this.nave.pon(this.p.x,this.profundidad,this.p.z,this.rumbo,this.vel,dt,{boga:clamp(Math.abs(this.vel)/7.2,0,1)});
    const asiento=this.p.clone().add(new THREE.Vector3(-Math.sin(this.rumbo)*this.nave.Lm*.72,0,-Math.cos(this.rumbo)*this.nave.Lm*.72));
    j.p.set(asiento.x,this.profundidad+3.45,asiento.z); j.rumbo=this.rumbo;
    j.persona.raiz.rotation.y=this.rumbo; j.persona.vel=Math.abs(this.vel)*.2;
    j.foco.lerp(j.p,1-Math.exp(-6*dt)); j.camara(dt,cam);
    const puerto=this.puertoCerca(); this.enTierra=!!puerto;
  }
  quita(){this.nave.quita();}
}

export async function creaTransporte(campo,ix,iz,rumbo) {
  const {z,e}=campo;
  if(e.casa==='targaryen') return null;
  const costa=buscaMar(z,ix,iz);
  if(costa) {
    const nave=await Nave.crea(e.casa,'guardia-'+e.casa,z.escena,{armada:true});
    nave.pon(costa.x,costa.y,costa.z,rumbo,0,0,{boga:0});
    return new MonturaBarco(z,z.escena,costa,rumbo,nave);
  }
  const spawn=buscaTierra(z,ix,iz,rumbo)??{x:ix+5,y:z.terr.y(ix+5,iz),z:iz};
  return new MonturaCaballo(z,z.escena,spawn,rumbo);
}
