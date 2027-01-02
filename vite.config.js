import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { resume } from './src/cliente/idiomas/huella.js';

const r = p => fileURLToPath(new URL(p, import.meta.url));

// `descarga.json`: la lista de archivos con su tamaño y su huella, para comprobar que el instalador lo lleva todo y para poner al día el de Android.
function listaDeDescarga() {
  let salida;
  return {
    name: 'lista-de-descarga', apply: 'build',
    configResolved(c) { salida = resolve(c.root, c.build.outDir); },
    closeBundle() {
      const ficheros = readdirSync(salida, { recursive: true, withFileTypes: true }).filter(d => d.isFile()).map(d => join(d.parentPath, d.name)).map(f => { const b = readFileSync(f); return [relative(salida, f).split(sep).join('/'), b.length, createHash('sha256').update(b).digest('hex')]; }).filter(([f]) => !['descarga.json'].includes(f)).sort((a, b) => a[0] < b[0] ? -1 : 1);
      const version = createHash('sha256').update(JSON.stringify(ficheros)).digest('hex').slice(0, 12);
      writeFileSync(join(salida, 'descarga.json'), JSON.stringify({ version, fecha: new Date().toISOString(), programa: 1 /* lo que tiene que saber hacer el programa instalado: ver Actualiza.java */, bytes: ficheros.reduce((n, f) => n + f[1], 0), ficheros }));
    }
  };
}

// El diccionario se escribe con las frases en español y viaja con sus huellas: la mitad de peso para quien juega en inglés.
const inglesLigero = { name: 'ingles-ligero', enforce: 'pre', transform: { filter: { id: /[\\/]idiomas[\\/]en\.json$/ }, handler: t => JSON.stringify(resume(JSON.parse(t))) } };

// Los sombreadores viajan como texto y el compactador no los toca: se les quitan comentarios y sangrías, sin tocar una palabra de lo que se compila.
// Los de Three se dejan como vienen: el juego injerta código en ellos buscando frases exactas.
const aprieta = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*(?=\n)/g, '').replace(/\n\s+/g, '\n');
const sombreadoresLigeros = {
  name: 'sombreadores-ligeros', apply: 'build', transform: {
    filter: { id: [/[\\/]src[\\/].*\.js$/, /[\\/]three[\\/]examples[\\/]jsm[\\/].*\.js$/], code: /gl_|vec[234]/ },
    handler(t) {
      const l = []; (function mira(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(mira); if (n.type === 'TemplateLiteral' && /void main|gl_|\bvec[234]\b/.test(n.quasis.map(q => q.value.raw).join(' '))) for (const q of n.quasis) l.push([q.start, q.value.raw]); for (const k in n) if (k !== 'type') mira(n[k]); })(this.parse(t).body);
      for (const [a, v] of l.sort((x, y) => y[0] - x[0])) { const de = t.indexOf(v, a); if (v && de >= 0 && de <= a + 1) t = t.slice(0, de) + aprieta(v) + t.slice(de + v.length); }
      return { code: t, map: null };
    }
  }
};

// El sistema de animación por pistas de Three no se usa (aquí los cuerpos se mueven con cuentas propias), pero unas asignaciones sueltas impedían dejarlo fuera.
const sinPistas = { name: 'sin-pistas-de-three', apply: 'build', transform: { filter: { id: /[\\/]three[\\/]build[\\/]three\.core\.js$/ }, handler: t => ({ code: t.replace(/^(?:\w*KeyframeTrack|PropertyBinding)\.[\s\S]*?;$/gm, ''), map: null }) } };

// Los nombres en inglés de las medidas del cuerpo y de la cara son de un editor que el juego no lleva.
const sinRotulosDeEditor = { name: 'sin-rotulos-de-editor', apply: 'build', enforce: 'pre', transform: { filter: { id: /[\\/]humanforge[\\/]sliders\.ts$/ }, handler: t => ({ code: t.replace(/\b(pair|pairLR|one)\(('\w+'), '[^']*', '(\w+)'/g, "$1($2, '', ''"), map: null }) } };
// Los avisos de Three para quien programa: en el juego ya hecho no los lee nadie.
const sinAvisos = { name: 'sin-avisos-de-three', apply: 'build', transform: { filter: { id: /[\\/]three[\\/]build[\\/]three\.(?:core|module)\.js$/ }, handler: t => ({ code: t.replace(/^\s*warn(?:Once)?\( [^\n]* \);(?=\s*(?:\/\/.*)?$)/gm, ';').replace(/^\ttoJSON\([^\n]*\) \{\n(?:(?!\t\}\n)[^\n]*\n)*?\t\}\n/gm, m => /super\.toJSON|metadata|data\./.test(m) ? '' : m) /* ni se guardan escenas de Three en un archivo: eso es de su editor */, map: null }) } };
// Y las quejas de su ayudante de geometrías, que repite la misma frase una docena de veces. En desarrollo se siguen viendo.
const sinQuejas = { name: 'sin-quejas-de-geometrias', apply: 'build', transform: { filter: { id: /[\\/]utils[\\/]BufferGeometryUtils\.js$/ }, handler: t => ({ code: t.replace(/^\s*console\.error\( [^\n]* \);$/gm, ';'), map: null }) } };

// Lo mismo con los sombreadores de materiales que el juego no usa: dibujos animados, plástico, «matcap», cristal que deja pasar la luz, irisado, normales, fondos de foto y líneas a trazos. El mate no se quita: con él se hacen los focos de la sala de luz de Three (RoomEnvironment). Si alguno hiciera falta, se borra su nombre de aquí.
const SOBRAN = /^\t(?:(?:meshtoon|meshmatcap|meshnormal|meshphong|shadow|equirect|backgroundCube|linedashed)_(?:vert|frag)|lights_(?:toon|phong)_(?:pars_)?fragment|gradientmap_pars_fragment|(?:transmission|iridescence|alphahash)_(?:pars_)?fragment|vsm_(?:vert|frag)|batching_(?:pars_)?vertex|displacementmap_(?:pars_)?vertex|clipping_planes_(?:pars_)?(?:vertex|fragment)|logdepthbuf_(?:pars_)?(?:vertex|fragment)): (\w+(?:\$\w+)?),?$/gm;
// Y dentro de los que sí se usan, los trozos de lo que ningún material del juego enciende.
const NUNCA = /^\s*#(ifdef|ifndef)\s+USE_(?:ANISOTROPY|ANISOTROPYMAP|DISPERSION|IRIDESCENCE|IRIDESCENCEMAP|IRIDESCENCE_THICKNESSMAP|TRANSMISSION|TRANSMISSIONMAP|THICKNESSMAP|ALPHAHASH|BATCHING|BATCHING_COLOR|LIGHTMAP|CLEARCOAT_NORMALMAP|CLEARCOATMAP|CLEARCOAT_ROUGHNESSMAP|SHEEN_COLORMAP|SHEEN_ROUGHNESSMAP|SPECULAR_COLORMAP|SPECULAR_INTENSITYMAP|DISPLACEMENTMAP|LOGARITHMIC_DEPTH_BUFFER|REVERSED_DEPTH_BUFFER)\s*$/;
const poda = s => { const pila = [], sale = []; for (const l of s.split('\n')) { const m = l.match(NUNCA), va = pila.every(x => x.va); if (m) { pila.push({ nunca: true, va: m[1] === 'ifndef' }); continue; } if (/^\s*#if/.test(l)) pila.push({ va: true }); const u = pila.at(-1); if (/^\s*#else/.test(l) && u?.nunca) { u.va = !u.va; continue; } if (/^\s*#endif/.test(l)) { pila.pop(); if (u?.nunca) continue; } if (va) sale.push(l); } return sale.join('\n'); };
const sinSobrantes = { name: 'sin-sombreadores-sobrantes', apply: 'build', transform: { filter: { id: /[\\/]three[\\/]build[\\/]three\.module\.js$/ }, handler(t) { let n = 0; for (const [, v] of [...t.matchAll(SOBRAN)]) t = t.replace(new RegExp('^((?:const|var) ' + v.replace('$', '\\$') + ' = )"(?:[^"\\\\]|\\\\.)*";$', 'm'), (_, a) => (n++, a + '"";')); if (n < 38) this.error('Three.js ha cambiado: solo se han quitado ' + n + ' sombreadores'); t = t.replace(/^((?:const|var) \w+(?:\$\w+)? = )("(?:[^"\\]|\\.)*#include(?:[^"\\]|\\.)*"|"(?:[^"\\]|\\.)*#if(?:[^"\\]|\\.)*");$/gm, (_, a, s) => a + JSON.stringify(poda(JSON.parse(s)).replace(/\n\s+/g, '\n') /* y sin sangrías: nadie las busca al injertar */) + ';'); return { code: t, map: null }; } } };

// `J.Clase_metodo_n` pasa a ser el nombre corto que esa función lleva en el binario de Jolt. Se lee de su propio envoltorio, así que al cambiar de versión se vuelve a casar solo; y si una no existe, no se compila.
const joltDirecto = {
  name: 'jolt-directo', enforce: 'pre', transform: {
    filter: { id: /[\\/]mundo[\\/]jolt\.js$/ }, handler(t) {
      const e = readFileSync(r('./node_modules/jolt-physics/dist/jolt-physics.wasm.js'), 'utf8'), n = new Map([...e.matchAll(/Module\._emscripten_bind_(\w+)=\s*c\.([\w$]+)/g)].map(m => [m[1], m[2]])); n.set('memoria', /(\w+)=c\.(\w+);c=\1\.buffer/.exec(e)?.[2]).set('arranca', /=!0,\w+\(\w+\),\w+\.(\w+)\(\),Module\.onRuntimeInitialized/.exec(e)?.[1]);
      return { code: t.replace(/\bJ\.(\w+)/g, (_, k) => 'J.' + (n.get(k) ?? this.error('Jolt no tiene ' + k))), map: null };
    }
  }
};

// Babylon trae cada sombreador dos veces: para WebGL y para WebGPU. El juego dibuja con WebGL, que es lo que tiene cualquier equipo; los otros se dejan en blanco.
const sinWebGPU = { name: 'sin-webgpu', apply: 'build', enforce: 'pre', transform: { filter: { id: /[\\/]@babylonjs[\\/]core[\\/]ShadersWGSL[\\/].*\.js$/ }, handler: t => ({ code: t.replace(/^import .*$/gm, '').replace(/^(const shader = )`[\s\S]*?`;$/m, "$1'';").replace(/^\/\/ Sideeffect[\s\S]*?(?=\/\*\*|^export)/m, '').replace(/^.*ShaderStore\..*$/gm, ''), map: null }) } };

// El sombreador físico de Babylon trae trozos para todo lo imaginable: se le quitan los de lo que ningún material del juego enciende. Pesa menos y, sobre todo, cada programa se prepara antes.
const NUNCA_B = /^\s*#(ifdef|ifndef)\s+(?:DEBUGMODE|CLEARCOAT\w*|ANISOTROPIC\w*|SHEEN\w*|IRIDESCENCE\w*|SS_\w+|SUBSURFACE|DETAIL|BENTNORMAL|BASE_WEIGHT|BASE_DIFFUSE_ROUGHNESS|IBL_CDF_FILTERING|IBL_SHADOW_TEXTURE|USEIRRADIANCEMAP|REALTIME_FILTERING|OPACITY|MICROSURFACEMAP|LIGHTMAP|PREPASS\w*|DECAL|PARALLAX|MORPHTARGETS\w*|BAKED_VERTEX_ANIMATION_TEXTURE|SHADOWCSMDEBUG\{X\}|IESLIGHTTEXTURE\{X\}|PROJECTEDLIGHTTEXTURE\{X\}|AREALIGHT\{X\}|CLUSTLIGHT\{X\}|SHADOWPCSS\{X\}|SHADOWESM\{X\}|SHADOWCLOSEESM\{X\}|SHADOWPOISSON\{X\}|REFLECTIONMAP_(?:SPHERICAL|PLANAR|PROJECTION|EQUIRECTANGULAR\w*|MIRROREDEQUIRECTANGULAR\w*|SKYBOX\w*)|LOGARITHMICDEPTH|ORDER_INDEPENDENT_TRANSPARENCY\w*|CLIPPLANE\d?|USE_REVERSE_DEPTHBUFFER|LEGACY_SPECULAR_ENERGY_CONSERVATION|TWOSIDEDLIGHTING_NO|METALLIC_REFLECTANCE|REFLECTANCE)\s*$/, AVISO_B = /^const shader = `([\s\S]*?)`;$/m;
const podaB = t => { const s = t.replace(/\/\*[\s\S]*?\*\//g, ''), pila = [], sale = []; for (const l of s.split(/\r?\n/)) { const m = l.match(NUNCA_B), va = pila.every(x => x.va); if (m) { pila.push({ nunca: true, va: m[1] === 'ifndef' }); continue; } const u = pila.at(-1); if (/^\s*#(?:else|elif)/.test(l) && u?.nunca) { if (/elif/.test(l)) return s; u.va = !u.va; continue; } if (/^\s*#endif/.test(l)) { pila.pop(); if (u?.nunca) continue; if (va) sale.push(l); continue; } if (/^\s*#if/.test(l)) pila.push({ va: true }); if (va) sale.push(l); } return pila.length ? s : sale.join('\n'); };
const sombreadorJusto = { name: 'sombreador-fisico-justo', apply: 'build', enforce: 'pre', transform: { filter: { id: /[\\/]@babylonjs[\\/]core[\\/]Shaders[\\/].*\.js$/ }, handler: t => ({ code: t.replace(AVISO_B, (_, c) => 'const shader = `' + (podaB(c).trim() ? podaB(c) : '//') + '`;' /* vacío, lo iría a buscar fuera */), map: null }) } };

// El cargador de modelos glTF trae además dos familias de materiales enteras. Aquí los materiales los pone el juego (`skipMaterials` en mundo/modelo.js): se quedan fuera.
const sinMaterialesDeModelo = { name: 'sin-materiales-de-modelo', apply: 'build', enforce: 'pre', transform: { filter: { id: /[\\/]@babylonjs[\\/]loaders[\\/]glTF[\\/]2\.0[\\/]glTFLoader\.pure\.js$/ }, handler(t) { let n = 0; t = t.replace(/if \(needs(?:Open)?PBR && /g, () => (n++, 'if (false && ')); if (n !== 2) this.error('El cargador glTF de Babylon ha cambiado: se esperaban 2 materiales y hay ' + n); return { code: t, map: null }; } } };

// Sigue los `import` desde quien dibuja (src/babylon): lo que no aparezca por ahí es solo del cargador de modelos.
const delDibujo = new Set(), repartoDeBabylon = { name: 'reparto-de-babylon', apply: 'build', buildEnd() { delDibujo.clear(); const cola = [...this.getModuleIds()].filter(m => /[\\/]src[\\/]babylon[\\/]/.test(m)); if (!cola.length) this.error('No aparece quien dibuja (src/babylon)'); while (cola.length) { const m = cola.pop(); if (delDibujo.has(m)) continue; delDibujo.add(m); cola.push(...this.getModuleInfo(m)?.importedIds ?? []); } } };

export default defineConfig({
  plugins: [repartoDeBabylon, sinWebGPU, sombreadorJusto, sinMaterialesDeModelo, joltDirecto, sinRotulosDeEditor, sinAvisos, sinQuejas, inglesLigero, sombreadoresLigeros, sinPistas, sinSobrantes, listaDeDescarga()],
  root: r('./src/cliente'),
  base: './',
  publicDir: r('./src/cliente/public'),
  build: {
    outDir: r('./dist'),
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // Three.js se sirve como chunk independiente para evitar un único paquete inicial enorme.
        // Los textos de la campaña van aparte del código, y lo que comparten con el menú, aparte de los textos: el menú no los arrastra.
        codeSplitting: {
          groups: [
            { name: 'three-vendor', test: /[\\/]node_modules[\\/]three[\\/]/, priority: 3 },
            { name: 'babylon-sombras', test: /[\\/]@babylonjs[\\/]core[\\/]Shaders/, priority: 3 },
            // Babylon va en dos: lo que alcanza el dibujo, que hace falta en la portada, y lo que solo usa el cargador de modelos, que llega con el mundo y por eso se llama como él: la prueba de arranque lo retiene y el menú tiene que salir igual
            { name: id => delDibujo.has(id) ? 'babylon' : 'juego-modelos', test: /[\\/]node_modules[\\/]@babylonjs[\\/]/, priority: 2 },
            { name: 'reino', test: /[\\/](?:datos[\\/]casas|mapa[\\/]geografia)\.js$/, priority: 2 },
            { name: 'historia', test: /[\\/]datos[\\/](?:cronicas|misiones|voces|rivales)\.js$/, priority: 1 },
            /* oficios y patios: tablas que no dependen de nada más que de three, para que el trozo grande no crezca sin fin */ { name: 'oficios', test: /[\\/](?:personajes[\\/]clips|dragones[\\/]gestos|mundo[\\/](?:patios|nado|entranas|remates|rejilla|sitio))\.js$/, priority: 1 }
          ]
        }
      }
    }
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    fs: { allow: [r('.')] }
  },
  preview: { host: '127.0.0.1', port: 4173 }
});
