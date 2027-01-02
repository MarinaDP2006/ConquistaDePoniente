"""Las armas del juego en un solo archivo glTF, desde los modelos CC0 de Poly Haven.
   python3 -I herramientas/armas.py <carpeta con un directorio por modelo, glTF 1k> src/cliente/public/models/armas.glb
Cada arma queda con el origen en la empuñadura, el filo o el asta hacia +Y y el corte hacia +X."""
import io, json, struct, sys
import numpy as np
from PIL import Image
D, SALE = sys.argv[1:3]
# nombre: (modelo, nº de malla, escala, sube, gira el corte de +Z a +X, lado de la foto)
ARMAS = {
    'hacha': ('wooden_axe_03', 0, 1, .03, True, 512),
    'daga': ('ornate_medieval_dagger', 0, 1, .012, False, 512),
    'vaina': ('ornate_medieval_dagger', 1, 1, 0, False, 512),
    'martillo': ('ornate_war_hammer', 0, 1.6, -.03, False, 512),
}
TIPO = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; CUANTOS = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
bina, vistas, acc, mallas, nodos, fotos, mats, texs = bytearray(), [], [], [], [], [], [], []
def mete(b, destino=None):
    while len(bina) % 4: bina.append(0)
    v = {'buffer': 0, 'byteOffset': len(bina), 'byteLength': len(b)}
    if destino: v['target'] = destino
    vistas.append(v); bina.extend(b); return len(vistas) - 1
def dato(a, tipo, comp, destino, lim=False):
    d = {'bufferView': mete(a.tobytes(), destino), 'componentType': comp, 'count': len(a) if a.ndim == 1 or tipo != 'SCALAR' else a.size, 'type': tipo}
    if lim: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
    acc.append(d); return len(acc) - 1
hechas = {}
for nombre, (mod, k, esc, sube, gira, lado) in ARMAS.items():
    j = json.load(open(f'{D}/{mod}/{mod}.gltf')); b = open(f"{D}/{mod}/{j['buffers'][0]['uri']}", 'rb').read(); p = j['meshes'][k]['primitives'][0]
    def lee(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(TIPO[a['componentType']]); n = CUANTOS[a['type']]; paso = v.get('byteStride', t.itemsize * n)
        return np.ndarray((a['count'], n), t, b, v.get('byteOffset', 0) + a.get('byteOffset', 0), (paso, t.itemsize)).copy()
    P, N, U, I = [lee(p['attributes'][x]) for x in ('POSITION', 'NORMAL', 'TEXCOORD_0')] + [lee(p['indices']).ravel()]
    if gira: P, N = (np.stack([q[:, 2], q[:, 1], -q[:, 0]], 1) for q in (P, N))
    P = P * esc + [0, sube, 0]
    if mod not in hechas:
        ims = [i['uri'] for i in j['images']]; ids = {}
        for que, clave in (('color', '_diff_'), ('normal', '_nor_gl_'), ('arm', '_arm_')):
            f = io.BytesIO(); Image.open(f'{D}/{mod}/' + next(i for i in ims if clave in i)).convert('RGB').resize((lado, lado), Image.LANCZOS).save(f, 'WEBP', quality=84, method=6)
            fotos.append({'name': f'{nombre}-{que}', 'mimeType': 'image/webp', 'bufferView': mete(f.getvalue())}); texs.append({'source': len(fotos) - 1}); ids[que] = {'index': len(texs) - 1}
        mats.append({'name': nombre, 'normalTexture': ids['normal'], 'occlusionTexture': ids['arm'], 'pbrMetallicRoughness': {'baseColorTexture': ids['color'], 'metallicRoughnessTexture': ids['arm']}}); hechas[mod] = len(mats) - 1
    at = {'POSITION': dato(P.astype('<f4'), 'VEC3', 5126, 34962, True), 'NORMAL': dato(N.astype('<f4'), 'VEC3', 5126, 34962), 'TEXCOORD_0': dato(U.astype('<f4'), 'VEC2', 5126, 34962)}
    mallas.append({'name': nombre, 'primitives': [{'attributes': at, 'indices': dato(I.astype('<u2'), 'SCALAR', 5123, 34963), 'material': hechas[mod]}]}); nodos.append({'name': nombre, 'mesh': len(mallas) - 1})
    print(nombre, len(I) // 3, 'triángulos', P.min(0).round(3), P.max(0).round(3))
while len(bina) % 4: bina.append(0)
J = json.dumps({'asset': {'version': '2.0', 'copyright': 'CC0, Poly Haven'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodos)))}], 'nodes': nodos, 'meshes': mallas, 'materials': mats, 'textures': texs, 'images': fotos, 'accessors': acc, 'bufferViews': vistas, 'buffers': [{'byteLength': len(bina)}]}, separators=(',', ':')).encode()
J += b' ' * (-len(J) % 4)
open(SALE, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(bina)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(bina), 0x004E4942) + bina)
print(SALE, (28 + len(J) + len(bina)) // 1024, 'KB')
