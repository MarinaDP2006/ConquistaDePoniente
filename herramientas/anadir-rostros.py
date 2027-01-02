"""Pasa pelo, barbas, botas y pieles de los paquetes de MakeHuman al formato del juego.
Uso: python3 -I herramientas/anadir-rostros.py <carpeta con los paquetes extraídos>
Paquetes (https://static.makehumancommunity.org/assets/assetpacks.html): hair01, hair02, bodyparts05, suits02, skins01, skins02."""
import sys, os, json, gzip, struct, glob
import numpy as np
from PIL import Image, ImageFilter
O = sys.argv[1]; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/cliente/public/humanos')
# carpeta, clase, nombre en el juego, lado de la textura
PIEZAS = [
    ('cortu_short_messy_hair', 'hair', 'corto', 1024), ('punkduck_alpha7_curly', 'hair', 'rizos', 1024), ('punkduck_alpha7_curly2', 'hair', 'rizos2', 1024),
    ('rehmanpolanski_beard_viking', 'beard', 'barba', 1024), ('rehmanpolanski_moustache_viking', 'beard', 'bigote', 512),
    ('rehmanpolanski_viking_boots', 'clothes', 'botas', 1024),
]
PIELES = [('toigo_light_skin_female_freckles', 'pecosa'), ('toigo_light_skin_male_freckles', 'pecoso')]
CARDADO = {'rizos': .3, 'rizos2': .42}  # cuánto se rebaja la coronilla
DESPEJA = {'rizos2'}  # los mechones que cruzan los ojos se quitan enteros
def apunta(): json.dump(m, open(f'{D}/manifest.json', 'w'), separators=(',', ':'), ensure_ascii=False)
solo = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None

def glb(f):
    b = gzip.open(f).read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]
    T = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def lee(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(T[a['componentType']]); c = C[a['type']]; s = v.get('byteStride') or t.itemsize * c; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        r = np.lib.stride_tricks.as_strided(np.frombuffer(bin_, 'u1', offset=o), (a['count'], t.itemsize * c), (s, 1)).copy().view(t).reshape(a['count'], c)
        if a.get('normalized'): r = r / {'i1': 127, 'u1': 255, '<i2': 32767, '<u2': 65535}[T[a['componentType']]]
        return r
    p = j['meshes'][0]['primitives'][0]; return {k: lee(i) for k, i in p['attributes'].items()}, j

cuerpo, _ = glb(f'{D}/body.glb.gz'); m = json.load(open(f'{D}/manifest.json')); cabeza = next(i for i, b in enumerate(m['bones']) if b['name'].endswith(':Head'))
# cada vértice de la malla base, con sus huesos; los auxiliares (donde se apoya el pelo) van con la cabeza
mapa = next(k for k in cuerpo if k.upper().startswith('_') and cuerpo[k].shape[1] == 1); pesos = np.zeros((m['vertexCount'], len(m['bones']))); pesos[:, cabeza] = 1
J = cuerpo[next(k for k in cuerpo if 'JOINTS' in k)].astype(int); W = cuerpo[next(k for k in cuerpo if 'WEIGHTS' in k)]; visto = set()
for v, b in enumerate(cuerpo[mapa][:, 0].astype(int)):
    if b in visto: continue
    visto.add(b); pesos[b] = 0; np.add.at(pesos[b], J[v], W[v])

def busca(nom, ext): return sorted(f for f in glob.glob(f'{O}/**/{nom}/*', recursive=True) if f.lower().endswith(ext))
def mhclo(f):
    R, We, Of, e, z, mat, obj, n = [], [], [], {}, 50, None, None, False
    for l in open(f, encoding='utf8', errors='ignore'):
        w = l.split()
        if not w or w[0][0] == '#': continue
        if n and w[0].lstrip('-').isdigit():
            if len(w) == 1: R.append([int(w[0])] * 3); We.append([1, 0, 0]); Of.append([0, 0, 0])
            else: R.append([int(x) for x in w[:3]]); We.append([float(x) for x in w[3:6]]); Of.append([float(x) * .1 for x in w[6:9]])
            continue
        if w[0] == 'verts': n = True; continue
        n = False
        if w[0][1:] == '_scale': e[w[0][0]] = [int(w[1]), int(w[2]), float(w[3]) * .1]
        elif w[0] == 'z_depth': z = int(w[1])
        elif w[0] == 'material': mat = w[1]
        elif w[0] in ('obj_file',): obj = w[1]
    return np.array(R), np.array(We, 'f4'), np.array(Of, 'f4'), [e['x'], e['y'], e['z']], z, mat, obj
def malla(f):
    V, U, T = {}, [], []; ids = []
    for l in open(f, encoding='utf8', errors='ignore'):
        w = l.split()
        if not w: continue
        if w[0] == 'vt': U.append([float(w[1]), float(w[2])])
        elif w[0] == 'f':
            q = []
            for x in w[1:]:
                a = x.split('/'); k = (int(a[0]) - 1, int(a[1]) - 1 if len(a) > 1 and a[1] else -1)
                if k not in V: V[k] = len(ids); ids.append(k)
                q.append(V[k])
            T += [[q[0], q[i], q[i + 1]] for i in range(1, len(q) - 1)]
    return ids, np.array([[U[b][0], 1 - U[b][1]] if b >= 0 else [0, 0] for _, b in ids], 'f4'), np.array(T, '<u2')
def escribe(f, at, tri):
    vis, ac, cuerpo_ = [], [], b''; T = {'f4': 5126, 'u1': 5121, 'u2': 5123}; prim = {'attributes': {}}
    for k, a in [*at.items(), ('i', tri.reshape(-1, 1))]:
        a = np.ascontiguousarray(a); cuerpo_ += b'\0' * (-len(cuerpo_) % 4); c = a.shape[1]; paso = a.itemsize * c; pad = -paso % 4 if k != 'i' else 0
        if pad: a = np.concatenate([a, np.zeros((len(a), pad // a.itemsize), a.dtype)], 1)
        v = {'buffer': 0, 'byteOffset': len(cuerpo_), 'byteLength': a.nbytes}
        if k != 'i': v['byteStride'] = paso + pad
        vis.append(v); ac.append({'bufferView': len(vis) - 1, 'componentType': T[a.dtype.str[1:]], 'count': len(a), 'type': {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[c]}); cuerpo_ += a.tobytes()
        if k == 'i': prim['indices'] = len(ac) - 1
        else: prim['attributes'][k] = len(ac) - 1
        if k == 'POSITION': ac[-1]['min'] = a.min(0).tolist(); ac[-1]['max'] = a.max(0).tolist()
    cuerpo_ += b'\0' * (-len(cuerpo_) % 4); j = json.dumps({'asset': {'version': '2.0'}, 'accessors': ac, 'bufferViews': vis, 'buffers': [{'byteLength': len(cuerpo_)}], 'meshes': [{'primitives': [prim]}], 'nodes': [{'mesh': 0}], 'scenes': [{'nodes': [0]}]}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    b = struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(cuerpo_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(cuerpo_), 0x004E4942) + cuerpo_
    open(f, 'wb').write(gzip.compress(b, 9, mtime=0))
def neutro(im, pelo=True):
    """Pelo neutro y claro: el color de cada persona lo pone el tinte."""
    a = np.asarray(im.convert('RGBA')).astype(float); l = a[..., :3] @ [.3, .59, .11]; w = a[..., 3] > 120; lo, hi = np.percentile(l[w], [2, 96]); l = np.clip((l - lo) / max(hi - lo, 1), 0, 1.15); a[..., 3] = np.clip((a[..., 3] - 45) * 1.22, 0, 255)  # sin velo: el borde de la tarjeta se veía como un alambre
    g = np.asarray(im.convert('L')).astype(float)
    if not pelo: a[..., 3] = 255; a[..., 0] = a[..., 1] = a[..., 2] = np.clip(150 + 1.9 * (g - np.asarray(Image.fromarray(g.astype('uint8')).filter(ImageFilter.GaussianBlur(24))).astype(float)) + .5 * (g - g.mean()), 30, 255); return Image.fromarray(a.astype('uint8')).convert('RGB')
    a[..., 0] = a[..., 1] = a[..., 2] = np.clip(70 + 178 * l ** .8, 0, 255); return Image.fromarray(a.astype('uint8'))
def textura(nom, mat):
    f = [x for x in busca(nom, '.mhmat')]; t = None
    for x in f:
        for l in open(x, encoding='utf8', errors='ignore'):
            w = l.split()
            if w and w[0] == 'diffuseTexture': t = os.path.normpath(os.path.join(os.path.dirname(x), ' '.join(w[1:])))
    return t if t and os.path.exists(t) else next(iter(busca(nom, ('.png', '.jpg'))), None)

def base():
    b = gzip.open(f"{D}/{m['shapes']['file']}").read(); N = m['vertexCount']; P = np.zeros((N, 3))
    for k in range(3): a = np.frombuffer(b, 'u1', N * 2, m['shapes']['baseOffset'] + k * N * 2).astype(int); P[:, k] = m['shapes']['baseMin'][k] + (np.cumsum(a[:N] | a[N:] << 8) & 65535) * m['shapes']['baseScale'][k]
    return P
ropa = False
for carp, clase, id_, lado in PIEZAS:
    if solo and id_ not in solo: continue
    R, We, Of, esc, z, mat, obj = mhclo(busca(carp, '.mhclo')[0]); ids, uv, tri = malla(busca(carp, '.obj')[0]); v = np.array([a for a, _ in ids]); R, We, Of = R[v], We[v], Of[v]
    if id_ in CARDADO:
        P = base(); X = np.einsum('ij,ijk->ik', We, P[R]) + Of * np.array([abs(P[a, k] - P[b, k]) / d for k, (a, b, d) in enumerate(esc)]); ojo = P[14598:14742].mean(0); ojo[0] = 0; Of = Of * (1 - CARDADO[id_] * np.clip((X[:, 1:2] - ojo[1] - .03) / .07, 0, 1))
    if id_ in DESPEJA:
        par = list(range(len(X)))
        def raiz(a):
            while par[a] != a: par[a] = par[par[a]]; a = par[a]
            return a
        for a, b, c in tri.tolist(): par[raiz(a)] = raiz(b); par[raiz(b)] = raiz(c)
        gr = np.array([raiz(a) for a in range(len(X))]); tapa = (np.abs(X[:, 0]) < .043) & (X[:, 1] < ojo[1] + .025) & (X[:, 1] > ojo[1] - .09) & (X[:, 2] > ojo[2] - .01); malos = np.unique(gr[tapa]); antes = len(tri); tri = tri[~np.isin(gr[tri[:, 0]], malos)]; print('  despejado', antes, '->', len(tri), 'mechones', len(malos), 'de', len(np.unique(gr)), 'ojo', ojo)
        usa = np.unique(tri); nuevo = np.zeros(len(X), int); nuevo[usa] = np.arange(len(usa)); tri = nuevo[tri].astype('<u2'); R, We, Of, uv = R[usa], We[usa], Of[usa], uv[usa]
    if clase == 'clothes' and not ropa:  # los auxiliares de la ropa se mueven con la piel que tienen al lado
        P = base(); piel = np.array(sorted(visto)); ropa = True
        for v in sorted(set(R.ravel().tolist()) - visto): pesos[v] = pesos[piel[((P[piel] - P[v]) ** 2).sum(1).argmin()]]
    w = np.einsum('ij,ijk->ik', np.clip(We, 0, None), pesos[R]); w /= np.maximum(w.sum(1, keepdims=True), 1e-9); j = np.argsort(-w, 1)[:, :4]; pw = np.take_along_axis(w, j, 1); pw /= pw.sum(1, keepdims=True)
    if id_ == 'botas':  # el pie va de una pieza, del talón a la punta: cosido dedo a dedo, la suela salía mordida en los pies pequeños
        X = np.einsum('ij,ijk->ik', We, P[R]) + Of * np.array([abs(P[a, k] - P[b, k]) / d for k, (a, b, d) in enumerate(esc)]); suelo = P[piel][:, 1].min()
        for lado_ in (1, -1):
            pie = piel[(P[piel][:, 0] * lado_ > 0) & (P[piel][:, 1] < suelo + .05)]; tal, pun = pie[P[pie][:, 2].argmin()], pie[P[pie][:, 2].argmax()]; q = (X[:, 0] * lado_ > 0) & (X[:, 1] < suelo + .085)
            u = np.clip((X[q, 2] - P[tal, 2]) / (P[pun, 2] - P[tal, 2]), 0, 1); R[q] = [tal, pun, tal]; We[q] = np.stack([1 - u, u, u * 0], 1); Of[q] = (X[q] - np.einsum('ij,ijk->ik', We[q], P[R[q]])) / np.array([abs(P[a, k] - P[b, k]) / d for k, (a, b, d) in enumerate(esc)])
    nom = f'{"hair" if clase == "beard" else clase}-{id_}'.replace('ñ', 'n'); tx = textura(carp, mat); im = None
    if tx: im = Image.open(tx).convert('RGBA'); im = im.reduce(max(1, min(im.size) // lado // 2)); im.thumbnail((lado, lado), Image.LANCZOS); im = neutro(im, clase != 'clothes'); im.save(f'{D}/textures/{nom}.webp', quality=86, method=6)
    escribe(f'{D}/proxies/{nom}.glb.gz', {'_REFS': R.astype('<u2'), '_REFW': We.astype('<f4'), '_OFFS': Of.astype('<f4'), '_JOINTS': j.astype('u1'), '_WEIGHTS': pw.astype('<f4'), 'POSITION': Of.astype('<f4'), 'TEXCOORD_0': uv.astype('<f4')}, tri)
    clave = id_.replace('ñ', 'n'); m['proxies'] = [p for p in m['proxies'] if not (p['id'] == clave)]
    m['proxies'].append({'id': clave, 'kind': 'hair' if clase == 'beard' else clase, 'file': f'proxies/{nom}.glb.gz', 'triangles': len(tri), 'transparent': bool(im) and clase != 'clothes', 'tintable': True, 'zDepth': z, 'scale': esc, **({'texture': f'textures/{nom}.webp', 'textureSize': max(im.size)} if im else {}), 'doubleSided': True})
    apunta(); print(nom, len(tri), 'triángulos', im and im.size, os.path.getsize(f'{D}/proxies/{nom}.glb.gz') // 1024, 'KB')
for carp, id_ in PIELES:
    if solo and id_ not in solo: continue
    f = textura(carp, None); im = Image.open(f).convert('RGB'); print(id_, os.path.basename(f), im.size)
    for lado, s in ((2048, '2k'), (1024, '1k')): im.resize((lado, lado), Image.LANCZOS).save(f'{D}/skins/{id_}_{s}.webp', quality=88, method=6)
    c = np.asarray(im.resize((64, 64))).reshape(-1, 3).mean(0).astype(int); m['skins'] = [s for s in m['skins'] if s['id'] != id_] + [{'id': id_, 'tags': ['caucasian'], 'swatch': '#%02x%02x%02x' % tuple(c)}]; apunta()
