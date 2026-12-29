// La Sala de los Reyes: portada cinematográfica de Conquista Westerros.
import * as THREE from 'three';
import { ajustes } from '../nucleo/ajustes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;

function material(color, roughness = .86, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
function bloque(escena, mat, w, h, d, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z); m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true; escena.add(m); return m;
}
function columna(escena, piedra, metal, x, z, alto = 11) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, .65, 12), piedra);
  base.position.set(x, .32, z); base.castShadow = base.receiveShadow = true; escena.add(base);
  const fuste = new THREE.Mesh(new THREE.CylinderGeometry(.68, .84, alto - 1.8, 12), piedra);
  fuste.position.set(x, alto / 2 + .55, z); fuste.castShadow = fuste.receiveShadow = true; escena.add(fuste);
  const anillo = new THREE.Mesh(new THREE.CylinderGeometry(.94, .94, .34, 12), metal);
  anillo.position.set(x, alto - .25, z); anillo.castShadow = true; escena.add(anillo);
  const capitel = new THREE.Mesh(new THREE.BoxGeometry(1.8, .65, 1.8), piedra);
  capitel.position.set(x, alto + .2, z); capitel.castShadow = true; escena.add(capitel);
}
function espada(escena, acero, oro, x, y, z, giro = 0, escala = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.z = giro; g.scale.setScalar(escala);
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(.105, 2.8, .045), acero);
  hoja.position.y = 1.35; hoja.castShadow = true; g.add(hoja);
  const punta = new THREE.Mesh(new THREE.ConeGeometry(.075, .38, 4), acero);
  punta.position.y = 2.94; g.add(punta);
  const guarda = new THREE.Mesh(new THREE.BoxGeometry(.7, .12, .14), oro);
  guarda.position.y = -.05; guarda.castShadow = true; g.add(guarda);
  const empunadura = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .5, 8), material('#34271c'));
  empunadura.position.y = -.36; g.add(empunadura);
  const pomo = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), oro);
  pomo.position.y = -.65; g.add(pomo); escena.add(g); return g;
}
function estandarte(escena, color, x, z, giro = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = giro;
  const mastil = new THREE.Mesh(new THREE.CylinderGeometry(.055, .075, 8, 8), material('#8d7653', .6, .35));
  mastil.position.y = 5; g.add(mastil);
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 4, 12, 16), new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: .93 }));
  tela.position.set(1.2, 5.3, 0); tela.castShadow = true; tela.userData.tela = true; g.add(tela);
  escena.add(g); return g;
}
function brasa(escena, piedra, luz, x, z) {
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(.48, .62, 1.2, 10), piedra);
  pedestal.position.set(x, .6, z); pedestal.castShadow = true; escena.add(pedestal);
  const cuenco = new THREE.Mesh(new THREE.CylinderGeometry(.65, .42, .42, 10), material('#292522', .45, .55));
  cuenco.position.set(x, 1.35, z); escena.add(cuenco);
  const fuego = new THREE.Mesh(new THREE.ConeGeometry(.34, 1.45, 7), new THREE.MeshBasicMaterial({ color: '#ff8b32' }));
  fuego.position.set(x, 2.2, z); escena.add(fuego);
  const llama = new THREE.PointLight('#ff9a4c', 35, 18, 1.7);
  llama.position.set(x, 2.1, z); escena.add(llama);
  return { fuego, llama, phase: x * 1.7 + z };
}

export class Portada {
  async carga(renderer, avance = () => {}) {
    const baja = ajustes.calidad === 'baja' || ajustes.perfilAuto === 'baja';
    const escena = this.escena = new THREE.Scene();
    escena.background = new THREE.Color('#090b10');
    escena.fog = new THREE.FogExp2('#111117', .014);
    const piedra = material('#37343a'), piedraOscura = material('#211f25'), piedraClara = material('#62565a');
    const acero = material('#85858b', .36, .86), oro = material('#b18a43', .38, .68);
    const suelo = new THREE.Mesh(new THREE.PlaneGeometry(46, 60), material('#28262a', .68));
    suelo.rotation.x = -Math.PI / 2; suelo.position.set(0, .02, -3); suelo.receiveShadow = true; escena.add(suelo);
    // Losas y juntas: la sala tiene escala arquitectónica y profundidad.
    const junta = material('#17171b');
    for (let x = -21; x <= 21; x += 3) for (let z = -31; z <= 22; z += 3) {
      const tile = new THREE.Mesh(new THREE.BoxGeometry(2.92, .055, 2.92), material((Math.abs(x + z) % 6 < 3) ? '#302d32' : '#29272c'));
      tile.position.set(x, .06, z); tile.receiveShadow = true; escena.add(tile);
    }
    // Muros laterales y testero del salón.
    bloque(escena, piedraOscura, 1.2, 15, 58, -22.5, 0, -4);
    bloque(escena, piedraOscura, 1.2, 15, 58, 22.5, 0, -4);
    bloque(escena, piedraOscura, 46, 15, 1.2, 0, 0, -33);
    bloque(escena, piedra, 46, 1.1, 1.2, 0, 14.8, -4);
    for (const z of [16, 5, -6, -17, -28]) {
      columna(escena, piedra, oro, -18.5, z, 12.8);
      columna(escena, piedra, oro, 18.5, z, 12.8);
      bloque(escena, piedraClara, 38, .45, .75, 0, 12.4, z);
    }
    // Ventanales altos de lanceta, con vidrios color rubí y luz fría desde el exterior.
    for (const x of [-13.5, -7.5, 7.5, 13.5]) {
      const arco = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, .24, 16, 1, true, 0, Math.PI), material('#a64d46', .35, .22));
      arco.rotation.z = Math.PI / 2; arco.position.set(x, 8.6, -32.25); escena.add(arco);
      bloque(escena, material('#4d2630', .32, .25), 1.65, 5.1, .14, x, 3.2, -32.34);
      bloque(escena, oro, .09, 6.2, .18, x, 2.7, -32.18);
      const luz = new THREE.PointLight('#a43d45', 8, 17); luz.position.set(x, 8, -29); escena.add(luz);
    }
    // Plataforma ceremonial y trono de hierro.
    bloque(escena, piedraOscura, 12, .6, 9, 4.5, .15, -20);
    bloque(escena, piedra, 9, .65, 6.4, 4.5, .65, -20);
    bloque(escena, oro, 8.2, .12, 5.6, 4.5, 1.3, -20);
    bloque(escena, material('#141418', .38, .74), 3.8, 2.1, 2.6, 4.5, 1.38, -20);
    bloque(escena, material('#17171c', .4, .72), 3.5, 7.1, .7, 4.5, 3.2, -22.55);
    bloque(escena, material('#202026', .38, .78), .65, 5.6, 2.7, 2.65, 3.25, -21.4);
    bloque(escena, material('#202026', .38, .78), .65, 5.6, 2.7, 6.35, 3.25, -21.4);
    for (let i = 0; i < 17; i++) {
      const x = 2.25 + (i % 6) * .9, y = 5 + Math.floor(i / 6) * 1.55;
      espada(escena, acero, oro, x, y, -23.15, (i % 3 - 1) * .17, .72 + (i % 4) * .12);
    }
    // Brazos del trono y detalles de dragones tallados en el respaldo.
    for (const s of [-1, 1]) {
      const dragon = new THREE.Mesh(new THREE.ConeGeometry(.58, 2.7, 5), material('#39383e', .58, .48));
      dragon.position.set(4.5 + s * 1.52, 4.6, -21.1); dragon.rotation.z = s * .36; escena.add(dragon);
      const ojo = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), material('#b73c32', .25, .6));
      ojo.position.set(4.5 + s * 1.45, 5.3, -20.72); escena.add(ojo);
    }
    // Banderas de las casas en la galería. Son decoración del salón, no botones.
    this.banderas = [
      estandarte(escena, '#8e1e28', -15, -12, .25), estandarte(escena, '#69747a', -10, -12, .1),
      estandarte(escena, '#b48a3a', -5, -12, 0), estandarte(escena, '#32634b', 0, -12, 0),
      estandarte(escena, '#b75c2b', 9, -12, -.1), estandarte(escena, '#4b7093', 14, -12, -.2)
    ];
    this.brasas = [
      brasa(escena, piedra, null, -12, 8), brasa(escena, piedra, null, 12, 8),
      brasa(escena, piedra, null, -12, -9), brasa(escena, piedra, null, 12, -9),
      brasa(escena, piedra, null, -6, -26), brasa(escena, piedra, null, 15, -26)
    ];
    const hemi = new THREE.HemisphereLight('#aab7ca', '#241d20', .85); escena.add(hemi);
    const key = new THREE.DirectionalLight('#e4d7bc', 2.2); key.position.set(-5, 15, 8); key.castShadow = true; key.shadow.mapSize.set(baja ? 512 : 1024, baja ? 512 : 1024); escena.add(key);
    const fill = new THREE.DirectionalLight('#8d9ab3', .5); fill.position.set(5, 8, -17); escena.add(fill);
    this.t = 0; this.intro = ajustes.reducir ? 1 : 0; this.raton = new THREE.Vector2(); this.sua = new THREE.Vector2();
    this.posInicial = V(-1.5, 6.4, 20); this.targetInicial = V(3.2, 4.1, -19);
    avance(.95, 'Abriendo las puertas del salón');
    return this;
  }
  mira() { /* la portada nueva no selecciona casas */ }
  punto() { return null; }
  salta() { this.intro = 1; }
  avanza(dt, cam) {
    this.t += dt;
    if (this.intro < 1) this.intro = Math.min(1, this.intro + dt / 5.8);
    const k = this.intro >= 1 ? 1 : this.intro ** 2 * (3 - 2 * this.intro);
    const drift = ajustes.reducir ? 0 : 1;
    const px = this.posInicial.x + Math.sin(this.t * .075) * .55 * drift;
    const py = this.posInicial.y + Math.sin(this.t * .11) * .12 * drift;
    const tx = this.targetInicial.x + Math.sin(this.t * .05) * .3 * drift;
    this.sua.x = lerp(this.sua.x, this.raton.x, 1 - Math.exp(-2.2 * dt));
    this.sua.y = lerp(this.sua.y, this.raton.y, 1 - Math.exp(-2.2 * dt));
    cam.position.set(lerp(px - 4, px, k), lerp(py + 1, py, k), this.posInicial.z);
    cam.lookAt(tx + this.sua.x * 1.2, 4.1 - this.sua.y * .45, -19);
    cam.fov = 43; cam.near = .1; cam.far = 150; cam.updateProjectionMatrix();
    for (const q of this.brasas) {
      const w = .82 + .18 * Math.sin(this.t * 7 + q.phase);
      q.fuego.scale.y = w; q.fuego.rotation.y += dt * .7;
      q.llama.intensity = 28 + 12 * w;
    }
    for (let i = 0; i < this.banderas.length; i++) {
      const tela = this.banderas[i].children.find(o => o.userData.tela);
      if (tela) tela.rotation.y = Math.sin(this.t * .7 + i) * .09;
    }
  }
  suelta(cam) {
    cam?.clearViewOffset();
    this.escena.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) for (const m of [].concat(o.material)) m.dispose();
    });
  }
}
