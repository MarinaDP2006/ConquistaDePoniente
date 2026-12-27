// Redes de desplazamiento de Poniente. No se permite atajar a través de tierra.
import { CAMINOS } from './geografia.js';

export const RED_MARITIMA = [
  [[130,300],[110,520],[100,700],[170,850],[230,980],[300,1036],[300,1075],[205,1140],[130,1130],[120,1260],[130,1420],[140,1560],[215,1640],[240,1760],[330,1790],[420,1800],[560,1840],[760,1830],[930,1770],[985,1705],[960,1625],[900,1600],[890,1500],[810,1440],[850,1340],[830,1250],[840,1180],[870,1120],[890,1000],[900,860],[900,720],[850,600],[880,440],[780,390],[680,330]],
  [[830,1250],[776,1290],[700,1326]],
  [[830,1190],[740,1168],[630,1185]],
  [[900,860],[700,880],[590,830]],
  [[960,1625],[800,1640],[640,1625]],
  [[810,1440],[740,1450]],
  [[230,980],[120,1030],[130,1130]],
];

const distancia = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const curvaDragon = (a,b) => {
  const mx=(a.x+b.x)/2, my=(a.y+b.y)/2, k=.14;
  return [[a.x,a.y],[mx-(b.y-a.y)*k,my+(b.x-a.x)*k],[b.x,b.y]];
};

/**
 * Ruta sobre la red terrestre/marítima. Los extremos conectan con los dos
 * puntos de red más cercanos; si la red está desconectada no se inventa un atajo.
 */
export function calculaRuta(a,b,modo) {
  if (!a || !b || !['caballo','barco','dragon'].includes(modo)) return [];
  if (modo==='dragon') return curvaDragon(a,b);
  const lineas = modo==='barco' ? RED_MARITIMA : CAMINOS.map(c=>c[1]);
  const nodos=[], aristas=[];
  const id = (x,y) => {
    let i=nodos.findIndex(p=>distancia(p,[x,y])<12);
    if(i<0){nodos.push([x,y]);aristas.push([]);i=nodos.length-1;}
    return i;
  };
  const une=(i,j,factor=1)=>{
    if(i===j)return;
    const d=distancia(nodos[i],nodos[j])*factor;
    aristas[i].push([j,d]); aristas[j].push([i,d]);
  };
  for(const linea of lineas){
    for(let i=0;i<linea.length-1;i++){
      const a0=linea[i],b0=linea[i+1];
      const pasos=Math.max(1,Math.ceil(distancia(a0,b0)/30));
      let previo=id(...a0);
      for(let k=1;k<=pasos;k++){
        const t=k/pasos, actual=id(a0[0]+(b0[0]-a0[0])*t,a0[1]+(b0[1]-a0[1])*t);
        une(previo,actual); previo=actual;
      }
    }
  }
  const conecta=p=>{
    const i=nodos.push([p.x,p.y])-1; aristas.push([]);
    const cercanos=nodos.slice(0,i).map((q,j)=>[j,distancia(q,[p.x,p.y])]).sort((x,y)=>x[1]-y[1]).slice(0,2);
    for(const [j,d] of cercanos) if(d<=120) une(i,j,1.4);
    return i;
  };
  const inicio=conecta(a), fin=conecta(b);
  if(!aristas[inicio].length || !aristas[fin].length) return [];
  const dist=nodos.map(()=>Infinity), previo=nodos.map(()=>-1), visitado=new Uint8Array(nodos.length);
  dist[inicio]=0;
  for(let paso=0;paso<nodos.length;paso++){
    let u=-1;
    for(let i=0;i<nodos.length;i++) if(!visitado[i] && (u<0 || dist[i]<dist[u])) u=i;
    if(u<0 || !Number.isFinite(dist[u])) break;
    if(u===fin) break;
    visitado[u]=1;
    for(const [v,coste] of aristas[u]){
      const nd=dist[u]+coste;
      if(nd<dist[v]){dist[v]=nd;previo[v]=u;}
    }
  }
  if(!Number.isFinite(dist[fin])) return [];
  const camino=[]; let cursor=fin;
  while(cursor!==-1){camino.unshift(nodos[cursor]);cursor=previo[cursor];}
  return camino;
}
