"""Toca una partitura con notas grabadas de una orquesta (VSCO 2 Community Edition, CC0). Sin síntesis: solo grabaciones, sala y mezcla."""
import json, os, re, glob
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt, resample_poly
SR = 44100; AQUI = os.path.dirname(os.path.abspath(__file__)); BIB = os.environ.get('VSCO', 'vsco-2-ce').rstrip('/') + '/'
NOTAS = {}
for x in json.load(open(AQUI + '/notas.json')):
    if x['i'] == 'timp': x['n'] = x['nom'] = {'1': 42.47, '2': 46.8, '3': 49.5, '4': 52.42, '5': 54.6}[re.search(r'Timpani(\d)', x['f'])[1]]  # medido en sus parciales: un timbal no es armónico y engaña al afinador
    elif 'n' in x and abs(x['n'] - x['nom']) > .3: continue  # grabación de afinación dudosa: sobran vecinas
    if 'n' in x: NOTAS.setdefault(x['i'], []).append(x)
CORTAS = ('pizz', 'spic', 'stac', 'harp', 'timp', 'glock', 'marimba')
corta = lambda i: any(c in i for c in CORTAS)
# dónde se sienta cada cual: volumen, lado (-1..1), cuánta sala, ataque, caída, copias
SITIO = {'vln': (0.88, -.5, .34, .07, .30, 1), 'vln2': (.70, -.2, .36, .08, .30, 1), 'vla': (.78, .18, .34, .08, .30, 1), 'vc': (.95, .42, .28, .07, .32, 1), 'cb': (.95, .55, .22, .07, .30, 2), 'solo': (1.0, -.25, .30, .05, .22, 1), 'vcsolo': (1.1, .12, .30, .05, .25, 1),
  'hn': (.80, -.35, .46, .05, .30, 3), 'tbn': (0.8, .35, .40, .05, .25, 2), 'tba': (.60, .45, .34, .05, .22, 1), 'tpt': (0.58, .15, .42, .04, .20, 2), 'tpt_mute': (0.55, .2, .42, .04, .20, 1), 'fl': (0.82, -.12, .42, .06, .22, 1), 'ob': (0.78, .05, .40, .05, .20, 1), 'cl': (0.8, .1, .40, .06, .22, 1), 'bn': (.58, .2, .36, .05, .20, 1),
  'harp': (0.4, -.6, .34, 0, .9, 1), 'timp': (1.25, .3, .36, 0, 1.2, 1), 'glock': (0.5, -.4, .5, 0, 1.2, 1), 'marimba': (.4, .3, .4, 0, .5, 1)}
def sitio(i): return SITIO.get(i) or SITIO[i.split('_')[0]]
FUENTE = {'vln2': 'vln', 'vln2_spic': 'vln_spic', 'vln2_pizz': 'vln_pizz', 'vln2_trem': 'vln_trem', 'vcsolo': 'vc'}
PERC = {'bombo': ('VSCO 1 Percussion/drums/bass/bdrum_', ['ppp_1', 'pp_1', 'mp_1', 'f_1', 'fff_1'], .9, 0, .34), 'bombo_seco': ('VSCO 1 Percussion/drums/bass/bdrum_muted_', ['ppp_1', 'pp_1', 'mp_1', 'mf_1', 'fff_1'], .8, .1, .26),
  'gran': ('VSCO 1 Percussion/drums/other/ethnic/giant/hand/EthnicLargeHand_hit_', ['ppp_1', 'pp_1', 'mp_1', 'f_1', 'ff_1'], .8, .15, .30), 'gran_palo': ('VSCO 1 Percussion/drums/other/ethnic/giant/sticks/EthnicLargeSticks_hit_', ['ppp_1', 'p_1', 'mp_1', 'mf_1', 'fff_1'], .7, .2, .32),
  'mano': ('VSCO 1 Percussion/drums/other/ethnic/congo/open/ethnicLowOpen_hit_', ['pp_1', 'pp_2', 'mp_1', 'mp_2', 'f_1'], .5, -.2, .24), 'tenor': ('VSCO 1 Percussion/drums/tenor/tenor_lower/tenor_', ['ppp_1', 'mf_4', 'f_1', 'fff_2'], .7, .25, .32), 'tenorH': ('VSCO 1 Percussion/drums/tenor/tenor_higher/tenorH_', ['p_1', 'f_1', 'ff_4', 'fff_4'], .6, -.25, .32),
  'yunque': ('Percussion/Anvil_Hit1_', ['v1_Sum', 'v2_Sum', 'v3_Sum'], 0.2, .35, .55), 'tronco': ('Percussion/LogDrumLo_MedM_', ['v1_rr1_Sum', 'v2_rr1_Sum', 'v3_rr1_Sum'], 0.5, -.3, .4), 'pandero': ('Percussion/Tamb1-Hit_', ['v1_rr1_Sum', 'v2_rr1_Sum'], 0.28, -.35, .3), 'gong': ('VSCO 1 Percussion/varMetal/Gong/gong_hit_', ['pppp', 'pp', 'p', 'mp', 'mf', 'f'], .4, .4, .4),
  'plato': ('VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_', ['p', 'mp', 'f'], 0.45, .3, .4), 'plato_crece': ('VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_', ['roll2_cresc'], 0.32, .3, .4), 'bombo_trueno': ('VSCO 1 Percussion/drums/bass/bdrum_', ['roll-quietest', 'roll_quieter', 'roll1'], .6, 0, .4), 'triangulo': ('Percussion/Triangle6-HitM_', ['v1_rr1_Sum'], 0.28, -.3, .5)}
_mem = {}
def lee(f):
    if f not in _mem:
        x, sr = sf.read(f, always_2d=True, dtype='float32'); x = x if x.shape[1] == 2 else np.repeat(x, 2, 1); _mem[f] = resample_poly(x, SR, sr, axis=0).astype('float32') if sr != SR else x[:, :2]
    return _mem[f]
def lado(x, p):  # panorama de igual potencia que conserva la anchura de la toma
    a = (p + 1) * np.pi / 4; y = np.empty_like(x); m = x.mean(1); an = .55; y[:, 0] = (m + an * (x[:, 0] - m)) * np.cos(a) * 1.414; y[:, 1] = (m + an * (x[:, 1] - m)) * np.sin(a) * 1.414; return y
PASOS = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(n):
    if not isinstance(n, str): return n
    g = re.fullmatch(r'([A-G])([#b]?)(-?\d)', n); return 12 * (int(g[3]) + 1) + PASOS[g[1]] + {'#': 1, 'b': -1, '': 0}[g[2]]
TIPOS = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11], 'sus4': [0, 5, 7], 'sus2': [0, 2, 7], 'add9': [0, 2, 4, 7], 'madd9': [0, 2, 3, 7], 'dim': [0, 3, 6], 'm6': [0, 3, 7, 9], '6': [0, 4, 7, 9], '5': [0, 7], 'm7b5': [0, 3, 6, 10], 'aug': [0, 4, 8]}
def acorde(s):
    a, _, b = s.partition('/'); g = re.fullmatch(r'([A-G][#b]?)(.*)', a); r = midi(g[1] + '0') % 12; return [(r + k) % 12 for k in TIPOS[g[2]]], midi(b + '0') % 12 if b else r
class Obra:
    def __init__(s, tempo, seed=1, viento=0.0): s.tempo = tempo if isinstance(tempo, list) else [(0, tempo)]; s.ev = []; s.rng = np.random.default_rng(seed); s.fin = 0; s.vaiven = viento
    def seg(s, b):  # de pulsos a segundos, con cambios de tempo graduales
        t = 0; T = s.tempo; p = 0
        for (a, x), (c, y) in zip(T, T[1:] + [(1e9, T[-1][1])]):
            if b <= a: break
            e = min(b, c); k = (y - x) / (c - a) if c < 1e8 else 0; v0, v1 = x, x + k * (e - a); t += (e - a) * 60 / v0 if abs(v1 - v0) < 1e-6 else 60 / k * np.log(v1 / v0)
        return t + s.vaiven * np.sin(b * .19)
    def nota(s, i, t, d, n, v=.6, lig=False, arco=(.85, 1, .8), corre=0): s.ev.append((i, t, d, midi(n), v, lig, arco, corre))
    def golpe(s, i, t, v=.5): s.ev.append((i, t, 0, None, v, False, None, 0))
    def canta(s, insts, t, txt, v=.6, oct=0, arco=(.85, 1, .82), forma=True):
        """Una melodía: «D4:1.5 E4:.5 r:1». Las notas se ligan y la frase respira: crece hacia la mitad y afloja."""
        L = []; b = t
        for w in txt.split():
            if w == '|': continue
            n, d = w.split(':'); d = float(d); L.append((n, b, d)); b += d
        T = b - t; ant = None
        for n, a, d in L:
            if n == 'r': ant = None; continue
            u = (a - t) / T; k = .88 + .18 * np.sin(np.pi * min(1, u * 1.15)) if forma else 1
            for i in ([insts] if isinstance(insts, str) else insts):
                o = oct
                if isinstance(i, tuple): i, o = i[0], oct + i[1]
                s.nota(i, a, d, midi(n) + 12 * o, v * k, lig=ant is not None, arco=arco)
            ant = n
        return b
    def pad(s, partes, t, prog, v=.4, arco=(.7, 1, .75)):
        """Acordes con las voces bien llevadas. `partes`: [(instrumento, centro)]; `prog`: «Dm:4 Bb:4»."""
        voz = [midi(c) for _, c in partes]; cen = voz[:]
        for w in prog.split():
            if w == '|': continue
            a, d = w.rsplit(':', 1); d = float(d); pcs, _ = acorde(a); falta = list(pcs); nue = []
            for k in range(len(partes)):
                op = [q for q in range(cen[k] - 8, cen[k] + 9) if q % 12 in (falta or pcs) and q not in nue]; op = op or [q for q in range(cen[k] - 8, cen[k] + 9) if q % 12 in pcs]
                q = min(op, key=lambda q: abs(q - voz[k]) + .25 * abs(q - cen[k]) + (3 if k and nue and abs(q - nue[-1]) < 3 else 0)); nue.append(q)
                if q % 12 in falta: falta.remove(q % 12)
            for k, (i, _) in enumerate(partes): s.nota(i, t, d, nue[k], v, lig=voz[k] != cen[k], arco=arco)
            voz = nue; t += d
        return t
    def bajo(s, insts, t, prog, v=.45, oct=2, ritmo=None, arco=(.8, 1, .75)):
        """`ritmo`: lista de (dónde, cuánto) dentro de cada acorde; sin él, notas largas."""
        for w in prog.split():
            if w == '|': continue
            a, d = w.rsplit(':', 1); d = float(d); _, b = acorde(a); n = 12 * (oct + 1) + b
            if b > 7: n -= 12
            for i in insts:
                o = i[1] if isinstance(i, tuple) else 0; i = i[0] if isinstance(i, tuple) else i
                for x, l in (ritmo or [(0, d)]):
                    if x < d: s.nota(i, t + x, min(l, d - x), n + 12 * o, v * (1 if x == 0 else .84), arco=arco)
            t += d
        return t
    def arpegio(s, i, t, prog, paso, orden, base, v=.45, acento=None):
        """`orden`: escalones del acorde que se van tocando desde `base`."""
        k = 0
        for w in prog.split():
            if w == '|': continue
            a, d = w.rsplit(':', 1); d = float(d); pcs, b = acorde(a); B = midi(base); esc = sorted(q for q in range(B - 2, B + 34) if q % 12 in pcs); lo = min(range(len(esc)), key=lambda j: abs(esc[j] - B)); m = round(d / paso)
            for j in range(m):
                e = orden[j % len(orden)]
                if e is None: continue
                s.nota(i, t + j * paso, paso * (1 if corta(i) else .9), esc[min(len(esc) - 1, lo + e)], v * ((acento or [1])[j % len(acento or [1])]))
            t += d; k += 1
        return t
    def ritmo(s, i, t, compases, largo, pat, v=.5):
        """`pat`: [(pulso, fuerza)] que se repite cada compás."""
        for c in range(compases):
            for b, f in pat: s.golpe(i, t + c * largo + b, v * f)
    # ---- a sonido
    def toca(s, cola=5.0):
        fin = s.seg(s.fin); N = int((fin + cola) * SR) + SR; bus = {}; rr = {}
        for i, tb, db, n, v, lig, arco, _ in sorted(s.ev, key=lambda e: (e[1], e[0], e[3] or 0)):
            if tb >= s.fin: raise ValueError(f'{i} entra después del final ({tb})')
            t0 = s.seg(tb)
            if n is None:
                pre, capas, g, pan, sala = PERC[i]; k = min(len(capas) - 1, int(v * len(capas))); f = BIB + pre + capas[k] + '.wav'; x = lee(f); m = np.abs(x).max() or 1; on = int(np.argmax(np.abs(x).max(1) > m * .04)) if 'crece' not in i and 'trueno' not in i else 0; y = x[max(0, on - 60):on + int(7 * SR)] / m * g * (.12 + .88 * v ** 1.35)
                fo = int(.6 * SR); y = y.copy(); fo = min(fo, len(y)); y[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5; s._suma(bus, 'perc_' + ('metal' if i in ('yunque', 'gong', 'plato', 'plato_crece', 'triangulo', 'pandero') else 'piel'), lado(y, pan), t0 + s.rng.normal(0, .005), N, sala); continue
            g, pan, sala, ata, cae, cop = sitio(i); fu = FUENTE.get(i, i); B = NOTAS[fu]; du = max(.08, s.seg(tb + db) - t0); C = corta(fu)
            for c in range(cop):
                des = 0 if cop == 1 else [(-1, 0), (1, 1), (0, -1)][c][0]; busca = n + (0 if cop == 1 else [0, 1.6, -1.6][c]); D = sorted({q['din'] for q in B}); obj = D[min(len(D) - 1, int(v * len(D) * .999))]
                q = min([q for q in B if abs(q['n'] - n) <= 7.6] or B, key=lambda q: abs(q['n'] - busca) + 2 * max(0, abs(q['n'] - busca) - 4) + 1.1 * abs(q['din'] - obj) + (0 if C or q['dura'] > du * 1.02 else 2.5) + (.35 if rr.get(i) == q['f'] else 0)); rr[i] = q['f']; dn = q['n'] - q['nom']; real = q['n'] if abs(dn) < .34 else q['nom']
                if abs(n - real) > 7.6: raise ValueError(f'{i}: no hay grabación cerca de la nota {n}')
                x = lee(BIB + q['f']); r = 2 ** ((n - real + (0 if cop == 1 else des * .05)) / 12); ini = q['on'] + (int(.10 * SR) if lig and not C else 0); quiere = du + (cae * 2.2 if not C else max(cae, .5) + (3.0 if fu in ('harp', 'timp', 'glock') else .4)); L = min(int(quiere * SR), int((len(x) - ini - 4) / r))
                if L < 400: continue
                pos = ini + np.arange(L) * r; j = pos.astype(int); fr = (pos - j)[:, None].astype('float32'); y = x[j] * (1 - fr) + x[j + 1] * fr
                T = np.arange(L) / SR; niv = (.13 / max(q['rms'], 1e-5) if not C else .42 / max(q['pico'], 1e-5)) * g * (.62 if 'pizz' in fu else .85 if 'spic' in fu else 1) * (.10 + .90 * v ** 1.45) / cop ** .62
                if C: en = np.where(T < du, 1, np.exp(-(T - du) / max(.12, cae if fu in ('harp', 'timp', 'glock') else .25)))
                else:
                    a = ata * (1.5 if lig else 1) * (1.35 - .5 * v); en = np.minimum(1, T / a) ** 1.3; e0, e1, e2 = arco; en = en * np.interp(T, [0, du * .45, du], [e0, e1, e2]); en = np.where(T < du, en, en * np.exp(-(T - du) / (cae * .42)))
                fo = min(L, int(.03 * SR)); en[-fo:] *= np.linspace(1, 0, fo); y = y * (en * niv)[:, None].astype('float32')
                s._suma(bus, i.split('_')[0], lado(y, np.clip(pan + des * .16, -1, 1)), max(0, t0 + s.rng.normal(0, .004 if C else .009) + (0 if cop == 1 else [0, .013, .021][c]) - (0 if C else .035)), N, sala)
        return s._mezcla(bus, N, fin, cola)
    def _suma(s, bus, k, y, t, N, sala):
        if k not in bus: bus[k] = [np.zeros((N, 2), 'float32'), sala]
        a = max(0, int(t * SR)); n = min(len(y), N - a); bus[k][0][a:a + n] += y[:n]
    def _mezcla(s, bus, N, fin, cola):
        seco = np.zeros((N, 2), 'float32'); hum = np.zeros((N, 2), 'float32')
        for k, (b, sala) in bus.items():
            hp = {'cb': 32, 'tba': 34, 'vc': 45, 'perc_piel': 28, 'timp': 40}.get(k, 90); b = sosfilt(butter(2, hp, 'hp', fs=SR, output='sos'), b, axis=0)
            if k in ('vln', 'vln2', 'solo', 'tpt', 'ob'): b = sosfilt(butter(1, 9500, 'lp', fs=SR, output='sos'), b, axis=0)  # sin aspereza de arco pegado al micro
            seco += b.astype('float32') * (1 - sala * .45); hum += b.astype('float32') * sala
        ir = sala_ir(); h = np.stack([fftconvolve(hum[:, c], ir[:, c])[:N] for c in (0, 1)], 1); h = sosfilt(butter(2, 140, 'hp', fs=SR, output='sos'), h, axis=0); m = seco + h * .95; F = int((fin + cola) * SR); m = m[:F]; f = int(1.6 * SR); m[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.6; s.pistas = {k: b[:F] for k, (b, _) in bus.items()} if os.environ.get('PISTAS') else {}; return m, fin
_ir = None
def sala_ir():
    """Una nave de piedra con tapices: primeras paredes y cola que se apaga antes en los agudos."""
    global _ir
    if _ir is None:
        r = np.random.default_rng(77); n = int(3.4 * SR); t = np.arange(n) / SR; y = np.zeros((n, 2))
        for lo, hi, rt in ((90, 300, 2.9), (300, 900, 2.6), (900, 2600, 2.1), (2600, 6000, 1.4), (6000, 12000, .8)): y += sosfilt(butter(2, (lo, hi), 'bp', fs=SR, output='sos'), r.normal(size=(n, 2)), axis=0) * np.exp(-6.91 * t / rt)[:, None]
        y *= np.minimum(1, t / .035)[:, None]; pre = int(.022 * SR); y = np.vstack([np.zeros((pre, 2)), y])[:n]
        for ms, a, p in ((17, .5, -.7), (23, .45, .6), (31, .4, -.3), (43, .34, .8), (57, .28, -.9), (71, .22, .2)): k = int(ms * SR / 1000); y[k, 0] += a * 6 * (1 - p) / 2; y[k, 1] += a * 6 * (1 + p) / 2
        _ir = (y / np.sqrt((y ** 2).sum(0).mean()) * .62).astype('float32')
    return _ir
def allana(m, cuanto=.35, ventana=9.0):
    """Acerca lo flojo a lo fuerte, despacio y dando la vuelta al anillo: la música respira, pero no obliga a tocar el volumen."""
    from scipy.ndimage import uniform_filter1d
    p = m.astype('float64').mean(1) ** 2
    for _ in range(3): p = uniform_filter1d(p, int(ventana / 2 * SR), mode='wrap')
    r = np.sqrt(p) + 1e-6; return m * ((r / np.median(r)) ** -cuanto)[:, None]
def termina(m, lufs=-18.0, techo=-1.5):
    """Sonoridad pareja entre pistas y picos a raya, sin aplastar. Trata la pista como un anillo: el limitador no nota dónde acaba."""
    import pyloudnorm as pyln; from scipy.ndimage import minimum_filter1d, uniform_filter1d
    met = pyln.Meter(SR); T = 10 ** (techo / 20); W = SR; m = m.astype('float64'); n = len(m)
    for _ in range(3):
        m = m * 10 ** ((lufs - met.integrated_loudness(m)) / 20); a = np.vstack([m[-W:], m, m[:W]]); p = np.abs(resample_poly(a, 4, 1, axis=0)).max(1).reshape(-1, 4).max(1); w = int(.006 * SR)
        g = uniform_filter1d(minimum_filter1d(np.minimum(1, T / np.maximum(p, 1e-9)), 2 * w + 1), w); m = m * g[W:W + n, None]
    return m
