"""Copia y adapta los assets humanos CC0 (HumanForge / MakeHuman). Uso: python3 herramientas/preparar-humanos.py <humanforge/assets/human>"""
import sys, json, shutil, os
from PIL import Image
import numpy as np
O = sys.argv[1]; D = os.path.join(os.path.dirname(__file__), '../src/cliente/public/humanos')
PELO = ['long01','ponytail01','braid01','short01','short02','short03','short04','culturalibre_hair_01','culturalibre_hair_02','sonntag78_junglebook_hair','rehmanpolanski_hair_bun_brown','bob02','toigo_curled_under_bob']
ROPA = ['amira01','abaya01','jalabiya01','dress_maxi01','gown01','shoes03']
CEJAS = ['eyebrow001','eyebrow004','eyebrow006','eyebrow008','eyebrow009','eyebrow010','eyebrow012']
PEST = ['eyelashes01','eyelashes02']
m = json.load(open(f'{O}/manifest.json'))
def vale(p):
    k, i = p['kind'], p['id']
    return {'hair': i in PELO, 'clothes': i in ROPA, 'eyebrows': i in CEJAS, 'eyelashes': i in PEST}.get(k, True)
m['proxies'] = [p for p in m['proxies'] if vale(p)]
m['skins'] = [s for s in m['skins'] if 'asian' not in s['id'].replace('caucasian','') and 'african' not in s['id']]
m.pop('mobileTextures', None); m.pop('eyeOptions', None)
for d in ('eyes','skins','textures','proxies'): os.makedirs(f'{D}/{d}', exist_ok=True)
for p in m['proxies']:
    p.pop('preview', None)
    shutil.copy(f"{O}/{p['file']}", f"{D}/{p['file']}")
    for t in ('texture','normalTexture'):
        if p.get(t):
            if p['kind'] == 'hair' and t == 'texture':
                # Pelo neutro y claro: el color de cada persona lo pone el tinte (el plateado Targaryen lo necesita).
                a = np.asarray(Image.open(f"{O}/{p[t]}").convert('RGBA')).astype(float)
                l = a[..., :3] @ [.3, .59, .11]; w = a[..., 3] > 120
                lo, hi = np.percentile(l[w], [2, 96]); l = np.clip((l - lo) / max(hi - lo, 1), 0, 1.15)
                l = np.clip(70 + 178 * l ** .8, 0, 255)
                a[..., 0] = a[..., 1] = a[..., 2] = l
                Image.fromarray(a.astype('uint8')).save(f"{D}/{p[t]}", quality=88, method=6)
            else: shutil.copy(f"{O}/{p[t]}", f"{D}/{p[t]}")
for s in m['skins']: shutil.copy(f"{O}/skins/{s['id']}_2k.webp", f"{D}/skins/{s['id']}_2k.webp"); shutil.copy(f"{O}/skins/{s['id']}_1k.webp", f"{D}/skins/{s['id']}_1k.webp")
for e in m['eyes']: shutil.copy(f'{O}/eyes/{e}.webp', f'{D}/eyes/{e}.webp')
import colorsys
im = np.asarray(Image.open(f'{O}/eyes/blue.webp').convert('RGB').convert('HSV')).copy()
sat = im[..., 1] > 40
im[..., 0] = np.where(sat, 193, im[..., 0]); im[..., 1] = np.where(sat, np.minimum(255, im[..., 1] * .95), im[..., 1])
Image.fromarray(im, 'HSV').convert('RGB').save(f'{D}/eyes/violeta.webp', quality=92)
m['eyes'].append('violeta')
json.dump(m, open(f'{D}/manifest.json', 'w'), separators=(',', ':'))
print(len(m['proxies']), 'piezas,', [s['id'] for s in m['skins']])
