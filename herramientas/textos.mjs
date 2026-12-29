// Saca todos los textos en español del código, para traducirlos y para comprobar que no falta ninguno.
// node herramientas/textos.mjs            → lista lo que falta en src/cliente/idiomas/en.json
import { parseAst } from 'vite'; import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
const raiz = fileURLToPath(new URL('../src', import.meta.url));
/** Parece texto para leer, y no un nombre interno, un color o un estilo. */
const humano = s => /[A-Za-zÁÉÍÓÚÑáéíóúñü¿¡]{2}/.test(s) && (/[áéíóúñü¿¡]/i.test(s) || /^[A-ZÁÉÍÓÚÑ][a-z]/.test(s.trim()) || /[a-z]{2,}[,.;:]? [a-z]{2,}/i.test(s)) && !/^(Bearer |\.|#|\/|@|https?:|M\d|url|rgba?|var\()|[{}<>]|;(?! [a-záéíóúñ¿¡])|\b[\w-]+: ?[^ ;]+;|\bvec\d|px|\.js\b|=>/.test(s);
export function textos() {
  const m = new Map(), pon = (t, f) => { if (humano(t.replace(/\{\d+\}/g, ''))) { if (!m.has(t)) m.set(t, new Set()); m.get(t).add(f); } };
  for (const e of readdirSync(raiz, { recursive: true })) {
    if (!e.endsWith('.js') || /taller\/|idiomas\/|sw\.js|glsl/.test(e)) continue; const src = readFileSync(join(raiz, e), 'utf8');
    const ve = (n, p) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { for (const x of n) ve(x, p); return; } if (!n.type) return;
      if (n.type === 'ImportDeclaration' || n.type === 'ThrowStatement' || (n.type === 'CallExpression' && n.callee?.object?.name === 'console')) return;
      if (n.type === 'Literal' && typeof n.value === 'string') pon(n.value, e);
      if (n.type === 'TemplateLiteral') { let t = ''; n.quasis.forEach((q, i) => { t += q.value.cooked + (i < n.expressions.length ? `{${i}}` : ''); }); pon(t, e); }
      for (const [k, v] of Object.entries(n)) if (v && typeof v === 'object' && k !== 'loc' && !(k === 'key' && n.type === 'Property' && !n.computed)) ve(v, n); };
    ve(parseAst(src));
  }
  return m;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const d = join(raiz, 'cliente/idiomas/en.json'), en = existsSync(d) ? JSON.parse(readFileSync(d, 'utf8')) : {}, l = [...textos()].filter(([t]) => !(t.trim() in en)); for (const [t, f] of l) console.log([...f][0].split('/').pop() + '\t' + JSON.stringify(t)); console.error(l.length + ' sin traducir'); }
