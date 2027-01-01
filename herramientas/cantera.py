# La cantera: talla en Blender paños de piedra, pizarra y teja de 4 × 4 m que casan consigo mismos y saca su color y su relieve.
# Uso: pip install bpy ; python cantera.py <salida> <puntos> <semilla> <clase>   (las clases, en TALLA). El juego solo lleva las fotos que salen de aquí.
import bpy, sys, math, random
from mathutils import Vector, noise
sal, N, semi, clase = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; random.seed(semi); L = 4.0
# alto y ancho de las piezas (m), junta, canto comido, aspereza, cuánto cambian de tono y de color, vetas y ondulación de las juntas
TALLA = {
  'sillarGris': dict(al=(.28, .46), an=(.42, .98), jun=(.006, .012), rad=(.018, .04), asp=1, tono=.17, cal=.45, veta=0, onda=.012),
  'sillarNegro': dict(al=(.34, .6), an=(.55, 1.3), jun=(.003, .007), rad=(.012, .03), asp=1.5, tono=.13, cal=.3, veta=.1, onda=.008),
  'sillarArenisca': dict(al=(.26, .42), an=(.45, .95), jun=(.006, .012), rad=(.02, .05), asp=.9, tono=.15, cal=.4, veta=.3, onda=.014),
  'sillarBlanco': dict(al=(.3, .48), an=(.5, 1.1), jun=(.004, .009), rad=(.014, .032), asp=.75, tono=.1, cal=.25, veta=.06, onda=.008),
  'mamposteria': dict(al=(.17, .36), an=(.2, .62), jun=(.01, .022), rad=(.035, .07), asp=1.7, tono=.24, cal=.5, veta=.05, onda=.02),
  'pizarra': dict(al=(.25, .25), an=(.2, .34), tono=.2, cal=.35, veta=.05, onda=0),
  'teja': dict(al=(.3333, .3333), an=(.2, .2), tono=.2, cal=.35, veta=0, onda=0),
}[clase]
TEJADO = clase in ('pizarra', 'teja'); G = TALLA.get
bpy.ops.wm.read_factory_settings(use_empty=True); E = bpy.context.scene
def piedra(cx, cy, w, h, k):
    """Un sillar: caja con los cantos comidos y la cara picada. El ruido va con la piedra, así la que sale por un lado entra igual por el otro."""
    r = random.Random(k); nx, ny = max(8, int(w / .022)), max(8, int(h / .022)); o = Vector((r.random() * 90, r.random() * 90, r.random() * 90)); al = r.uniform(-.014, .016); gx, gy = r.uniform(-.02, .02), r.uniform(-.03, .03); jun = r.uniform(*G('jun')); rad = r.uniform(*G('rad')); A = G('asp'); v = []; c = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = (i / nx - .5) * w, (j / ny - .5) * h; p = Vector((x, y, 0)) + o
            bx, by = w / 2 - jun - abs(x), h / 2 - jun - abs(y); mella = max(0, noise.noise(p * 6) - .18) * .06; d = min(bx, by) - mella
            if bx < rad * 1.6 and by < rad * 1.6: d = min(d, rad * 1.6 - math.hypot(rad * 1.6 - bx, rad * 1.6 - by) - mella)
            t = max(0, min(1, d / rad)); canto = math.sqrt(max(0, 1 - (1 - t) ** 2)); z = -.05 + canto * (.05 + al + gx * x / w * 2 + gy * y / h)
            z += A * canto * (noise.noise(p * 3.1) * .010 + noise.noise(p * 11) * .0045 + noise.noise(p * 34) * .0022 - max(0, noise.noise(p * 8 + Vector((7, 3, 1))) - .35) * .03)
            X, Y = cx + x, cy + y; w0 = G('onda'); k0 = 2 * math.pi / L
            X, Y = X + w0 * (math.sin(k0 * (3 * Y + X) + 1) + .6 * math.sin(k0 * (7 * Y - 4 * X))), Y + w0 * (math.sin(k0 * (4 * X + Y) + 2) + .6 * math.sin(k0 * (9 * X + 2 * Y))); v.append((X, Y, z))
    f = [(a, a + 1, a + nx + 2, a + nx + 1) for j in range(ny) for i in range(nx) for a in [j * (nx + 1) + i]]
    m = bpy.data.meshes.new('p'); m.from_pydata(v, [], f); m.shade_smooth(); ob = bpy.data.objects.new('p', m); ob['tono'] = r.uniform(0, 1); ob['cal'] = r.uniform(0, 1); ob['sx'], ob['sy'], ob['sz'] = o; E.collection.objects.link(ob); ob.data.materials.append(MAT); return ob
def pieza(cx, cy, w, h, k):
    """Una pizarra o una teja: sube por debajo de la de arriba y asoma por encima de la de abajo."""
    r = random.Random(k); cob = clase == 'teja' and r is not None; nx, ny = (20, 20) if cob else (16, 24); H = h * (1.18 if cob else 1.9); o = Vector((r.random() * 90, r.random() * 90, r.random() * 90)); v = []; gi = r.uniform(-.012, .012); ba = r.uniform(-.012, .012); alza = r.uniform(0, .006); z0 = 0
    for j in range(ny + 1):
        for i in range(nx + 1):
            a, t = i / nx - .5, j / ny; p = Vector((a * w, t * H, 0)) + o
            if cob:
                R = w * (.5 - .05 * t) * (1.02 + gi); g = a * math.pi; x = math.sin(g) * R; y = -h / 2 + ba * .6 + t * H; z = math.cos(g) * R * .92 + (1 - t) * .075 + noise.noise(p * 14) * .003
                if i in (0, nx): z -= .03
            else:
                me = max(0, noise.noise(Vector((a * w * 9, 0, 0)) + o) - .1) * .05 + abs(a * 2) ** 6 * .016; y = -h / 2 + ba + (1 - t) * me + t * H; x = a * (w - .006) + gi * (t - .5); z = .05 * (1 - t) + alza * (1 - t) + noise.noise(p * 5) * .004 + noise.noise(Vector((p.x * 6, p.y * 22, p.z))) * .0016
                if j == 0 or i in (0, nx): z -= .02
            v.append((cx + x, cy + y, z))
    f = [(a, a + 1, a + nx + 2, a + nx + 1) for j in range(ny) for i in range(nx) for a in [j * (nx + 1) + i]]
    m = bpy.data.meshes.new('p'); m.from_pydata(v, [], f); m.shade_smooth(); ob = bpy.data.objects.new('p', m); ob['tono'] = r.uniform(0, 1); ob['cal'] = r.uniform(0, 1); ob['sx'], ob['sy'], ob['sz'] = o; E.collection.objects.link(ob); ob.data.materials.append(MAT); return ob
def nodos(tipo):
    m = bpy.data.materials.new(tipo); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); return m, t
MAT, T = nodos('todo'); n = T.nodes.new; en = T.links.new; sal_ = n('ShaderNodeOutputMaterial'); em = n('ShaderNodeEmission'); en(em.outputs[0], sal_.inputs[0])
def mate(op, a, b=None, c=None):
    q = n('ShaderNodeMath'); q.operation = op
    for i, x in enumerate((a, b, c)):
        if x is None: continue
        if isinstance(x, (int, float)): q.inputs[i].default_value = x
        else: en(x, q.inputs[i])
    return q.outputs[0]
def attr(k): a = n('ShaderNodeAttribute'); a.attribute_type = 'OBJECT'; a.attribute_name = k; return a.outputs['Fac']
geo = n('ShaderNodeNewGeometry'); co = n('ShaderNodeTexCoord'); ao = n('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = .09
# color
of = n('ShaderNodeCombineXYZ'); [en(attr(k), of.inputs[i]) for i, k in enumerate(('sx', 'sy', 'sz'))]
lo = n('ShaderNodeVectorMath'); lo.operation = 'SUBTRACT'; en(geo.outputs['Position'], lo.inputs[0]); ce = n('ShaderNodeCombineXYZ'); en(attr('cx'), ce.inputs[0]); en(attr('cy'), ce.inputs[1]); en(ce.outputs[0], lo.inputs[1]); ve = n('ShaderNodeVectorMath'); en(lo.outputs[0], ve.inputs[0]); en(of.outputs[0], ve.inputs[1])
def rui(e, d=6, r=.6): q = n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = e; q.inputs['Detail'].default_value = d; q.inputs['Roughness'].default_value = r; en(ve.outputs[0], q.inputs['Vector']); return q.outputs['Fac']
val = mate('ADD', mate('MULTIPLY', attr('tono'), G('tono')), .5); val = mate('ADD', val, mate('MULTIPLY', mate('SUBTRACT', rui(2.2), .5), .42)); val = mate('ADD', val, mate('MULTIPLY', mate('SUBTRACT', rui(38, 3, .7), .5), .36)); val = mate('ADD', val, mate('MULTIPLY', mate('MAXIMUM', mate('SUBTRACT', geo.outputs['Pointiness'], .505), 0), 2.2)); val = mate('MULTIPLY', val, mate('ADD', mate('MULTIPLY', mate('POWER', ao.outputs['AO'], 1.3), .62), .38))
if G('veta'): # vetas tumbadas, como se depositó la piedra
    ap = n('ShaderNodeVectorMath'); ap.operation = 'MULTIPLY'; en(ve.outputs[0], ap.inputs[0]); ap.inputs[1].default_value = (.5, 16, 1); q = n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 1.6; q.inputs['Detail'].default_value = 5; en(ap.outputs[0], q.inputs['Vector']); val = mate('ADD', val, mate('MULTIPLY', mate('SUBTRACT', q.outputs['Fac'], .5), G('veta')))
cal = mate('MULTIPLY', mate('ADD', mate('MULTIPLY', mate('SUBTRACT', attr('cal'), .5), .09), mate('MULTIPLY', mate('SUBTRACT', rui(1.3), .5), .12)), G('cal')); col = n('ShaderNodeCombineColor'); en(mate('MULTIPLY', val, mate('ADD', 1, cal)), col.inputs[0]); en(val, col.inputs[1]); en(mate('MULTIPLY', val, mate('SUBTRACT', 1, cal)), col.inputs[2])
no = n('ShaderNodeVectorMath'); no.operation = 'MULTIPLY_ADD'; en(geo.outputs['Normal'], no.inputs[0]); no.inputs[1].default_value = (.5, .5, .5); no.inputs[2].default_value = (.5, .5, .5)
# hiladas de alto distinto que suman justo 4 m
nh = round(L / (sum(G('al')) / 2)); al = [random.uniform(*G('al')) for _ in range(nh)]; k = L / sum(al); al = [a * k for a in al]; y = 0; q = 0; talla = pieza if TEJADO else piedra
for fila, h in enumerate(al):
    an = [random.uniform(*G('an')) for _ in range(round(L / (sum(G('an')) / 2)))]; k = L / sum(an); an = [a * k for a in an]; x = 0 if clase == 'teja' else random.uniform(0, L)
    for w in an:
        q += 1; cx, cy = (x + w / 2) % L, y + h / 2; M = .7 if TEJADO else .25
        for dx in (-L, 0, L):
            for dy in (-L, 0, L):
                if -M < cx + dx + w / 2 and cx + dx - w / 2 < L + M and -M < cy + dy + h / 2 and cy + dy - h / 2 < L + M: o = talla(cx + dx, cy + dy, w, h, semi * 1000 + q); o['cx'], o['cy'] = cx + dx, cy + dy
        x += w
    y += h
fo = bpy.data.meshes.new('fondo'); fo.from_pydata([(-1, -1, -.06), (L + 1, -1, -.06), (L + 1, L + 1, -.06), (-1, L + 1, -.06)], [], [(0, 1, 2, 3)]); fo.materials.append(MAT); fo = bpy.data.objects.new('fondo', fo); [fo.__setitem__(k, .1) for k in ('tono', 'cal', 'sx', 'sy', 'sz', 'cx', 'cy')]; E.collection.objects.link(fo)
ca = bpy.data.cameras.new('c'); ca.type = 'ORTHO'; ca.ortho_scale = L; cam = bpy.data.objects.new('c', ca); cam.location = (L / 2, L / 2, 5); E.collection.objects.link(cam); E.camera = cam
E.render.engine = 'CYCLES'; E.cycles.device = 'CPU'; E.render.threads_mode = 'FIXED'; E.render.threads = 2; E.cycles.use_denoising = False; E.render.resolution_x = E.render.resolution_y = N; E.view_settings.view_transform = 'Raw'; E.render.image_settings.file_format = 'PNG'; E.render.film_transparent = False; E.world = bpy.data.worlds.new('w')
for nom, s, mu in (('color', col.outputs[0], 20), ('normal', no.outputs[0], 6)): en(s, em.inputs[0]); E.cycles.samples = mu; E.render.filepath = f'{sal}-{nom}.png'; bpy.ops.render.render(write_still=True)
