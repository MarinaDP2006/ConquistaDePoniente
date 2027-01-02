# El caballo del juego, paso 1 de 2: del original de OpenGameArt (CC0) a una malla con las medidas del juego, su esqueleto y sus pesos.
#   pip install bpy pillow   ·   python piel.py riggedHorse.blend carpeta   ·   luego: node glb.mjs carpeta ../../src/cliente/public/models/caballo.glb
# Original: https://opengameart.org/content/rigged-horse (esqueleto) sobre «Horse» de Lyndon Daniels, los dos CC0. El esqueleto que traía no llega al menudillo ni a la grupa: aquí lleva otro.
import bpy, json, math, sys, os
import numpy as np
from PIL import Image, ImageFilter
blend, sale = sys.argv[1], sys.argv[2]; os.makedirs(sale, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=blend, use_scripts=False, load_ui=False); esc = bpy.context.scene
K, ANCHO, DZ = .193, .84, .04  # de sus unidades a metros (1,62 m a la cruz); algo menos de barriga, para que quien monta cierre las piernas
for n, f in (('HorseMain4k00.png', 'piel'), ('HorseMain4k00AO00.png', 'ao'), ('HorseMain4k00Norm00.p', 'nor'), ('Hair12Main2k.png', 'crin'), ('eye_texture.bmp.001', 'ojo')):
    i = bpy.data.images[n]; i.filepath_raw = f'{sale}/{f}.png'; i.file_format = 'PNG'; i.save()
# ---------- huesos, en metros: x a su izquierda, y arriba, z al frente
R = {'cuerpo': (None, 0, 1.28, 0), 'cuello': ('cuerpo', 0, 1.33, .56), 'cuello2': ('cuello', 0, 1.47, .93), 'cabeza': ('cuello2', 0, 1.66, 1.26), 'cola': ('cuerpo', 0, 1.40, -.82), 'cola2': ('cola', 0, 1.13, -1.02), 'cola3': ('cola2', 0, .82, -1.07)}
DEL = [(1.14, .60, .15), (.90, .50, .185), (.525, .445, .205), (.165, .385, .225)]
TRA = [(1.22, -.52, .13), (.90, -.37, .17), (.55, -.60, .165), (.165, -.44, .17)]
for n, s, J in (('ti', 1, TRA), ('td', -1, TRA), ('di', 1, DEL), ('dd', -1, DEL)):
    for i, (y, z, x) in enumerate(J): R[f'{n}{i}'] = (f'{n}{i-1}' if i else 'cuerpo', s * x, y, z)
ORDEN = list(R); cuerpo = bpy.data.objects['Plane']
suelo = min((cuerpo.matrix_world @ v.co).z for v in cuerpo.data.vertices)
def metros(v):
    x, y, z = v.x * K * ANCHO, (v.z - suelo) * K, -v.y * K + DZ; t = min(1, max(0, (y - .85) / .2))
    return np.array((x * (1 - .15 * math.exp(-((z - .2) / .3) ** 2) * t * t * (3 - 2 * t)), y, z))  # la cintura de la cincha, detrás del codo: ahí van las rodillas de quien monta
def malla(o):
    d = bpy.context.evaluated_depsgraph_get(); o.modifiers.clear(); m = o.data; m.calc_loop_triangles(); u = m.uv_layers[0].data if m.uv_layers else None
    P = np.array([metros(o.matrix_world @ v.co) for v in m.vertices]); return P, [(tuple(t.vertices), [tuple(u[l].uv) for l in t.loops] if u else None) for t in m.loop_triangles]
Pc, Tc = malla(cuerpo)
# pesos por calor: Blender reparte cada punto entre los huesos que tiene más a mano
def nueva(nombre, P, T):
    m = bpy.data.meshes.new(nombre); m.from_pydata([(p[0], -p[2], p[1]) for p in P], [], [t[0] for t in T]); o = bpy.data.objects.new(nombre, m); esc.collection.objects.link(o); return o
ob = nueva('c', Pc, Tc); ar = bpy.data.objects.new('a', bpy.data.armatures.new('a')); esc.collection.objects.link(ar); bpy.context.view_layer.objects.active = ar
FIN = {'cabeza': (0, 1.22, 1.50), 'cola3': (0, .5, -1.08), 'cuerpo': (0, 1.28, .5)}
bpy.ops.object.mode_set(mode='EDIT'); b2 = lambda p: (p[0], -p[2], p[1])
for k, (pa, *p) in R.items():
    b = ar.data.edit_bones.new(k); b.head = b2(p); h = next((R[q][1:] for q in ORDEN if R[q][0] == k and k not in FIN), None)
    b.tail = b2(FIN.get(k) or h or (p[0], .02, p[2] + .09))
x = ar.data.edit_bones.new('grupa'); x.head = b2((0, 1.28, 0)); x.tail = b2((0, 1.3, -.74))  # solo para repartir: sus pesos son del tronco
bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); ar.select_set(True); bpy.ops.object.parent_set(type='ARMATURE_AUTO')
W = np.zeros((len(Pc), len(ORDEN))); gn = [g.name for g in ob.vertex_groups]
for v in ob.data.vertices:
    for g in v.groups: W[v.index, ORDEN.index('cuerpo' if gn[g.group] == 'grupa' else gn[g.group])] += g.weight
sin = W.sum(1) < 1e-4; print('sin peso', int(sin.sum()), 'de', len(Pc))
# nada de la pata contraria, ni colas en la nalga
for k in range(len(ORDEN)):
    n = ORDEN[k]; lado = 1 if n[:2] in ('ti', 'di') else -1 if n[:2] in ('td', 'dd') else 0
    if lado: W[:, k] *= np.clip((Pc[:, 0] * lado + .03) / .06, 0, 1)
    if n.startswith('cola'): W[:, k] *= (Pc[:, 2] < -.8)
vec = [set() for _ in Pc]
for t, _ in Tc:
    for a in t: vec[a].update(t)
for i in np.where(W.sum(1) < 1e-4)[0]: W[i] = W[np.argsort(((Pc - Pc[i]) ** 2).sum(1))[1:12]].sum(0) + 1e-9
W /= W.sum(1, keepdims=True)
for _ in range(3): W = np.array([.5 * W[i] + .5 * W[list(v)].mean(0) if v else W[i] for i, v in enumerate(vec)])
# ---------- crin, cola y ojos, con el hueso de la piel que tienen debajo
partes = [('piel', Pc, Tc, W)]
def cerca(P): return np.array([W[np.argmin(((Pc - p) ** 2).sum(1))] for p in P])
Ph, Th = malla(bpy.data.objects['BezierCurve']); Wh = cerca(Ph)
Pq, Tq = malla(bpy.data.objects['BezierCurve.005']); Wq = np.zeros((len(Pq), len(ORDEN))); c = [ORDEN.index(k) for k in ('cola', 'cola2', 'cola3')]
for i, p in enumerate(Pq):
    f = np.interp(p[1], [.62, .95, 1.27, 1.45], [2, 1.5, .5, 0]); a = min(1, int(f)); Wq[i, c[a]] = 1 - (f - a); Wq[i, c[a + 1]] += f - a
n = len(Ph); partes.append(('crin', np.vstack((Ph, Pq)), Th + [(tuple(a + n for a in t), u) for t, u in Tq], np.vstack((Wh, Wq))))
for o in bpy.data.objects:
    if o.name.startswith('Sphere'):
        o.data.calc_loop_triangles()
ojos = []
for nm in ('Sphere', 'Sphere.002'):
    o = bpy.data.objects[nm]; P = np.array([metros(o.matrix_world @ v.co) for v in o.data.vertices]); ojos.append([*P.mean(0), float((P.max(0) - P.min(0))[1] / 2)])
# ---------- a vértices sueltos por costura, con normal suave
fuera = {}
for nombre, P, T, Wp in partes:
    N = np.zeros_like(P)
    for t, _ in T: f = np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]]); N[list(t)] += f
    # los puntos repetidos en el mismo sitio comparten normal
    cl = {}; 
    for i, p in enumerate(P): cl.setdefault(tuple(np.round(p, 4)), []).append(i)
    if nombre == 'piel':
        for l in cl.values(): N[l] = N[l].sum(0)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; ya = {}; p_, n_, u_, j_, w_, I = [], [], [], [], [], []
    for t, u in T:
        for a, q in zip(t, u):
            k = (a, round(q[0], 5), round(q[1], 5))
            if k not in ya:
                ya[k] = len(p_) // 3; p_ += P[a].round(5).tolist(); n_ += N[a].round(4).tolist(); u_ += [round(q[0], 5), round(1 - q[1], 5)]; o = np.argsort(-Wp[a])[:4]; w = Wp[a][o] / Wp[a][o].sum(); j_ += o.tolist(); w_ += w.round(5).tolist()
            I.append(ya[k])
    fuera[nombre] = dict(p=p_, n=n_, uv=u_, j=j_, w=w_, i=I); print(nombre, len(p_) // 3, 'puntos', len(I) // 3, 'triángulos')
json.dump(dict(huesos={k: R[k] for k in ORDEN}, ojos=ojos, **fuera), open(f'{sale}/malla.json', 'w'))
# ---------- hojas: el pelo sin su color (se lo da cada pelaje), con la sombra de los pliegues; las venas; y la crin en gris
def gris(f, t): return Image.open(f'{sale}/{f}.png').convert('RGB').resize((t, t), Image.LANCZOS)
T = 1024; a = np.asarray(gris('piel', T)).astype(float).mean(2); b = np.asarray(Image.fromarray(a.astype('uint8')).filter(ImageFilter.GaussianBlur(26))).astype(float); ao = np.asarray(gris('ao', T).convert('L').filter(ImageFilter.MedianFilter(17))).astype(float)  # sin las motas negras que traía en la grupa
fondo = ao < 3
d = np.clip(a / (b + 8), .45, 1.5); d = 1 + (d - 1) * .8; s = np.clip(ao / 60, .25, 1) ** .55; s[fondo] = .8; d = np.clip(d * s * 168, 0, 255); Image.fromarray(d.astype('uint8')).save(f'{sale}/pelo.jpg', quality=88)
r = gris('nor', T); m = np.asarray(r.filter(ImageFilter.MedianFilter(17))); r = np.asarray(r); raro = np.abs(r.astype(float) - m).max(2) > 34; Image.fromarray(np.where(np.asarray(Image.fromarray(raro).filter(ImageFilter.MaxFilter(7)))[:, :, None], m, r)).save(f'{sale}/relieve.jpg', quality=90)  # los mismos huecos, en el relieve
h = Image.open(f'{sale}/crin.png').convert('RGBA').resize((T, T), Image.LANCZOS); a = np.asarray(h).astype(float); g = a[:, :, :3].mean(2); al = a[:, :, 3]; m = g[al > 200].mean(); g = np.clip(150 + (g - m) * 1.25, 20, 255); Image.fromarray(np.dstack((g, al)).astype('uint8'), 'LA').save(f'{sale}/hebra.png', optimize=True)
for f in ('pelo.jpg', 'relieve.jpg', 'hebra.png'): print(f, os.path.getsize(f'{sale}/{f}') // 1024, 'KB')
