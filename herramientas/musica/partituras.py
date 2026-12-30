"""Las diez composiciones originales. Cada una tiene su compás, su modo y su forma: no comparten molde."""
from orquesta import Obra
OLA = (.25, 1, .3); LARGO = (.8, 1, .85); SECO = (1, .8, .5)

def menu():  # Re menor, 4/4, ancho y solemne. Motivo: re-mi-fa-la que se posa en el si bemol
    o = Obra(68, 11, .02)
    A = 'Dm:4 Bb:4 F:4 C:4 Dm:4 Gm:4 A7:4 Dm:4'; B = 'Bb:4 C:4 Am:4 Dm:4 Bb:4 F:4 Gm:4 A:4'
    M = 'D4:1.5 E4:.5 F4:1 A4:1 | Bb4:3 A4:1 | A4:2 F4:1 G4:1 | G4:3 E4:1 | F4:1.5 G4:.5 A4:1 D5:1 | D5:2 Bb4:1 A4:1 | A4:2 G4:1 E4:1 | D4:4'
    P = 'D5:2 C5:1 Bb4:1 | C5:3 G4:1 | C5:2 E5:2 | D5:3 A4:1 | Bb4:1.5 C5:.5 D5:2 | C5:2 A4:2 | Bb4:1.5 A4:.5 G4:2 | A4:2 C#5:2'
    I = 'Dm:4 Bb:4 Gm:4 A:4'; t = 0
    o.pad([('vc', 'A2'), ('vla', 'D3'), ('vla', 'F3')], t, I, .32); o.bajo(['cb'], t, I, .4); o.canta('hn', t + 4, 'D4:1.5 E4:.5 F4:1 A4:1 | G4:3 r:1 | E4:4', .34)
    for b in (0, 8): o.golpe('bombo', b, .42)
    t = 16; o.canta(['vcsolo', 'vla'], t, M, .52); o.pad([('vc', 'A2'), ('vln2', 'A3'), ('vln2', 'F4')], t, A, .3); o.bajo(['cb'], t, A, .42); o.arpegio('harp', t, A, 1, [0, 2, 3, 2], 'D3', .3)
    o.ritmo('bombo', t, 4, 8, [(0, 1), (7, .5)], .42)
    t = 48; o.canta(['vln', 'hn'], t, M, .62); o.canta('vln', t, M, .42, 1); o.pad([('vc', 'D3'), ('vla', 'A3'), ('vln2', 'F4'), ('tbn', 'A2')], t, A, .36); o.bajo(['cb', ('vc', 1)], t, A, .5)
    o.ritmo('bombo', t, 8, 4, [(0, 1), (3, .5), (3.5, .6)], .46)
    for b in (0, 16): o.nota('timp', t + b, 2, 'D3', .5)
    t = 80; o.canta(['vln2', 'ob'], t, P, .5); o.canta('hn', t + 16, 'D4:2 F4:2 | A3:2 C4:2 | D4:2 Bb3:2 | E4:4', .42); o.pad([('vc', 'D3'), ('vla', 'G3'), ('vla', 'D4')], t, B, .33); o.bajo(['cb'], t, B, .42); o.arpegio('harp', t, B, .5, [0, 1, 2, 3, 4, 3, 2, 1], 'C3', .3)
    o.golpe('plato_crece', t + 27, .5); o.nota('timp', t + 28, 1, 'A2', .4); o.nota('timp', t + 30, 1, 'A2', .5); o.nota('timp', t + 31, 1, 'A2', .6)
    t = 112; o.canta(['vln', 'tpt'], t, M, .7, 1); o.canta(['vln2', 'hn'], t, M, .62); o.pad([('vc', 'D3'), ('vla', 'A3'), ('vla', 'F4'), ('tbn', 'A2'), ('tbn', 'F3')], t, A, .48); o.bajo(['cb', ('vc', 1), 'tba'], t, A, .58)
    o.ritmo('bombo', t, 8, 4, [(0, 1), (2, .5), (3, .55), (3.5, .7)], .55); o.ritmo('tenor', t, 8, 4, [(2.5, .5), (3, .6), (3.5, .75)], .4); o.golpe('plato', t, .6)
    for b in (0, 8, 16, 24): o.nota('timp', t + b, 2, 'D3', .6)
    o.nota('timp', t + 24, 2, 'A2', .55)
    t = 144; o.pad([('vc', 'A2'), ('vla', 'D3'), ('vln2', 'A3')], t, I, .34); o.bajo(['cb'], t, I, .4); o.canta('hn', t, 'A4:3 G4:1 | F4:3 D4:1 | Bb3:2 D4:2 | C#4:4', .36); o.golpe('bombo', t, .5); o.golpe('bombo', t + 12, .35)
    o.fin = 160; return o

def targaryen():  # Mi menor con la segunda rebajada, 5/4: la cuerda aprieta y el motivo siempre sube
    o = Obra(92, 21, .015); A = 'Em:5 C:5 Em:5 F:5 Em:5 Am:5 B:5 Em:5'; B = 'Am:5 F:5 C:5 G:5 Am:5 F:5 B7:5 B:5'; I = 'Em:5 F:5 Em:5 F:5'
    M = 'E4:2 F#4:1 G4:2 | C5:3 B4:2 | B4:3 E5:2 | C5:5 | E4:2 F#4:1 G4:2 | A4:3 C5:2 | B4:3 D#5:2 | E5:5'
    P = 'A4:3 E5:2 | F5:3 E5:1 C5:1 | E5:3 D5:1 C5:1 | D5:3 B4:2 | C5:3 A4:2 | A4:2 C5:1 F5:2 | F#5:3 E5:1 D#5:1 | B4:5'
    OST = [0, 0, 1, 0, 0, 2, 0, 1, 0, 2]; AC = [1, .55, .7, .95, .55, .7, .9, .6, .85, .6]
    def tambor(t, n, v): o.ritmo('gran', t, n, 5, [(0, 1), (1.5, .8), (3, .9), (4, .6)], v); o.ritmo('bombo', t, n, 5, [(0, 1), (3, .7)], v)
    t = 0; o.pad([('vla_trem', 'B3'), ('vln_trem', 'E4')], t, I, .26); o.arpegio('vc_spic', t, I, .5, OST, 'E2', .42, AC); o.bajo(['cb'], t, I, .4); tambor(t, 4, .34); o.canta('tba', t + 10, 'E2:5 | F2:5', .36)
    t = 20; o.canta('hn', t, M, .5); o.arpegio('vc_spic', t, A, .5, OST, 'E2', .46, AC); o.pad([('vla_trem', 'B3'), ('vln_trem', 'G4')], t, A, .24); o.bajo(['cb'], t, A, .42); tambor(t, 8, .4)
    t = 60; o.canta(['vln', 'vln2'], t, P, .62); o.canta('vcsolo', t, P, .44, -1); o.arpegio('vla_spic', t, B, .5, [0, 1, 2, 1, 0, 2, 1, 2, 1, 2], 'E3', .4, AC); o.pad([('vc', 'E3'), ('hn', 'A3')], t, B, .34); o.bajo(['cb', ('vc', 1)], t, B, .46); o.ritmo('gran', t, 8, 5, [(0, 1), (3, .7)], .4); o.golpe('plato_crece', t + 37, .5)
    t = 100; o.canta(['hn', ('tbn', -1)], t, M, .66); o.canta(['vln', 'tpt'], t, M, .58, 1); o.arpegio('vc_spic', t, A, .5, OST, 'E2', .55, AC); o.arpegio('vla_spic', t, A, .5, [2, 1, 2, 2, 1, 3, 2, 1, 2, 1], 'E3', .42, AC); o.pad([('vla', 'B3'), ('tbn', 'G3')], t, A, .4); o.bajo(['cb', 'tba'], t, A, .54); tambor(t, 8, .56); o.golpe('plato', t, .6); o.ritmo('tenor', t, 8, 5, [(4, .6), (4.5, .8)], .45)
    t = 140; C = 'Em:5 C:5 Am:5 F:5'; o.canta('solo', t, 'B4:3 G4:2 | E5:3 G4:2 | C5:3 B4:1 A4:1 | A4:5', .42); o.pad([('vc', 'G2'), ('vla', 'B3')], t, C, .28); o.arpegio('harp', t, C, 1, [0, 2, 4, 3, 1], 'E3', .32); o.bajo(['cb'], t, C, .34); o.golpe('gong', t, .3)
    t = 160; o.pad([('vla_trem', 'B3'), ('vln_trem', 'E4'), ('hn', 'G3')], t, I, .32); o.arpegio('vc_spic', t, I, .5, OST, 'E2', .44, AC); o.bajo(['cb'], t, I, .42); tambor(t, 4, .4); o.canta('hn', t, 'E3:2 F#3:1 G3:2 | A3:5 | B3:2 E4:1 G4:2 | A4:5', .4)
    o.fin = 180; return o

def stark():  # La menor natural, 3/4 lentísimo. Violonchelo solo, mucho aire, un tambor de vez en cuando
    o = Obra(54, 31, .03); A = 'Am:3 F:3 C:3 Em:3 Am:3 Dm:3 Em:3 Am:3'; B = 'F:3 G:3 Am:3 C:3 F:3 G:3 Em:3 Am:3'
    M = 'E3:1 A3:2 | C4:2 A3:1 | G3:3 | B3:2 G3:1 | A3:1 C4:2 | D4:1.5 C4:.5 A3:1 | B3:2 G3:1 | A3:3'
    P = 'C4:2 A4:1 | B4:2 G4:1 | A4:3 | G4:2 E4:1 | F4:2 A4:1 | G4:2 D4:1 | E4:3 | C4:2 A3:1'
    I = 'Am:3 Am:3 F:3 Em:3'
    t = 0; o.pad([('vc', 'E2'), ('vla', 'C3')], t, I, .28, OLA); o.bajo(['cb'], t, I, .38); o.nota('solo', t, 6, 'E5', .16, arco=OLA); o.nota('solo', t + 6, 3, 'A5', .14, arco=OLA); o.nota('solo', t + 9, 3, 'G5', .14, arco=OLA); o.golpe('bombo', 0, .36)
    t = 12; o.canta('vcsolo', t, M, .56); o.pad([('vla', 'C3'), ('vla', 'E3')], t, A, .24); o.bajo(['cb'], t, A, .34); o.ritmo('bombo', t, 4, 6, [(0, 1)], .32)
    t = 36; o.canta(['vla', 'vcsolo'], t, M, .54); o.canta('hn', t, 'A3:3 | A3:3 | C4:3 | B3:3 | C4:3 | A3:3 | G3:3 | E3:3', .32); o.pad([('vc', 'A2'), ('vln2', 'C4'), ('vln2', 'E4')], t, A, .26); o.bajo(['cb'], t, A, .4); o.ritmo('bombo', t, 8, 3, [(0, 1), (2.5, .35)], .34)
    t = 60; o.canta(['vln2', 'cl'], t, P, .46); o.canta('vcsolo', t, 'A2:3 | B2:3 | C3:3 | E3:3 | A2:3 | B2:3 | G2:3 | A2:3', .42); o.pad([('vla', 'C3'), ('vla', 'F3')], t, B, .3); o.bajo(['cb'], t, B, .42); o.arpegio('harp', t, B, 1.5, [0, 2], 'A2', .26); o.ritmo('bombo', t, 4, 6, [(0, 1)], .36)
    for b in range(0, 24, 6): o.nota('vln_trem', t + b, 3, 'A5' if b % 12 == 0 else 'E5', .12, arco=OLA)
    t = 84; o.canta(['vc', 'vcsolo', 'vla'], t, M, .62); o.canta('vln', t, M, .44, 1); o.pad([('hn', 'E3'), ('vla', 'C4'), ('vln2', 'E4'), ('tbn', 'A2')], t, A, .34); o.bajo(['cb', 'tba'], t, A, .46); o.ritmo('bombo', t, 8, 3, [(0, 1), (2, .4), (2.5, .5)], .44)
    o.fin = 108; return o

def lannister():  # Sol menor, 4/4: chacona sobre un bajo que baja por semitonos. Todo en su sitio, y algo no va bien
    o = Obra(96, 41, .01); G = 'Gm:2 D/F#:2 Gm/F:2 C/E:2 Eb:2 Cm:2 D:4'; B = 'Bb:4 F/A:4 Gm:4 Dm:4 Eb:4 Bb/D:4 Cm:4 D:4'
    M = 'D4:1 G4:1 A4:1.5 F#4:.5 | G4:1 Bb4:1 C5:1.5 Bb4:.5 | Bb4:1 G4:1 Eb5:1 C5:1 | D5:1.5 C5:.5 A4:1 F#4:1'
    N = 'Bb4:1 D5:1 D5:1.5 C5:.5 | Bb4:1 D5:1 E5:1.5 C5:.5 | Eb5:1 D5:1 C5:1 Eb5:1 | D5:2 F#4:1 A4:1'
    P = 'D5:3 C5:.5 Bb4:.5 | C5:2 A4:2 | Bb4:3 A4:.5 G4:.5 | A4:4 | G4:1.5 Bb4:.5 Eb5:2 | D5:2 Bb4:2 | C5:1.5 D5:.5 Eb5:1 C5:1 | D5:2 A4:2'
    AC = [1, .5, .7, .5]
    def suelo(t, v=.46, spic=True, pizz=True):
        if pizz: o.bajo(['cb_pizz', ('vc_pizz', 1)], t, G, v, ritmo=[(0, 1), (1, 1), (2, 1), (3, 1)])
        if spic: o.arpegio('vla_spic', t, G, .5, [1, 1, 2, 1], 'D3', v * .8, AC); o.arpegio('vln2_spic', t, G, .5, [2, 2, 3, 2], 'G3', v * .72, AC)
    def paso(t, n, v): o.ritmo('bombo_seco', t, n, 4, [(0, 1), (2, .7)], v); o.ritmo('tenorH', t, n, 4, [(1, .5), (3, .5), (3.5, .4)], v * .7)
    t = 0; suelo(t, .46, False); o.arpegio('harp', t, G, 1, [0, 2], 'G3', .28)
    t = 16; suelo(t, .44, True); o.canta('hn', t, M, .46); paso(t, 4, .3)
    t = 32; suelo(t); o.canta(['vln', 'ob'], t, M, .52); o.pad([('vc', 'G2'), ('hn', 'D3')], t, G, .3); paso(t, 4, .36)
    t = 48; suelo(t); o.canta('tpt', t, N, .44); o.pad([('vc', 'G2'), ('hn', 'D3'), ('hn', 'G3')], t, G, .32); paso(t, 4, .4)
    t = 64; suelo(t, .52); o.canta(['vln', 'vln2'], t, N, .6); o.canta('hn', t, 'G3:2 A3:2 | Bb3:2 G3:2 | G3:2 Eb4:2 | A3:4', .42); o.bajo(['cb', ('vc', 1)], t, G, .42); paso(t, 4, .44); o.nota('timp', t, 2, 'G2', .4); o.nota('timp', t + 12, 2, 'D3', .4)
    t = 80; o.canta(['vln', 'vln2'], t, P, .52); o.pad([('vc', 'D3'), ('vla', 'F3'), ('vla', 'Bb3')], t, B, .36); o.bajo(['cb'], t, B, .44); o.arpegio('harp', t, B, .5, [0, 1, 2, 3, 4, 3, 2, 1], 'Bb2', .28); o.canta('hn', t + 16, 'Eb4:4 | F4:4 | G4:4 | F#4:4', .36); o.golpe('triangulo', t, .4); o.golpe('triangulo', t + 16, .4)
    t = 112; suelo(t, .36, False); o.canta('ob', t, M, .42); o.arpegio('harp', t, G, .5, [0, 1, 2, 1], 'G3', .28); o.nota('vln_trem', t + 8, 8, 'D5', .14, arco=OLA)
    t = 128; suelo(t, .48); o.canta(['tpt_mute', 'cl'], t, N, .46); o.pad([('vc', 'G2'), ('tbn', 'D3')], t, G, .32); paso(t, 4, .42); o.golpe('plato_crece', t + 13, .4)
    t = 144; suelo(t, .58); o.canta(['vln', 'tpt'], t, M, .64, 1); o.canta(['hn', 'vln2'], t, M, .56); o.pad([('tbn', 'D3'), ('tbn', 'G3'), ('vc', 'G2')], t, G, .42); o.bajo(['cb', 'tba'], t, G, .52); paso(t, 4, .54); o.nota('timp', t, 2, 'G2', .6); o.nota('timp', t + 12, 2, 'D3', .6); o.golpe('plato', t, .5)
    t = 160; suelo(t, .56); o.canta(['vln', 'tpt'], t, N, .62); o.canta(['hn'], t, 'G3:2 A3:2 | Bb3:2 G3:2 | G3:2 Eb4:2 | A3:4', .5); o.bajo(['cb', 'tba'], t, G, .5); paso(t, 4, .52); o.nota('timp', t, 2, 'G2', .55)
    t = 176; suelo(t, .4, True); o.pad([('vc', 'G2'), ('vla', 'D3')], t, G, .3); o.canta('hn', t + 8, 'G3:2 Eb4:2 | D4:4', .34); paso(t, 2, .3)
    o.fin = 192; return o

def baratheon():  # Re dórico en doce por ocho: galope de tambores y metal a pecho descubierto. El pulso es la corchea
    o = Obra(276, 51, .02); A = 'Dm:12 C:12 F:6 C:6 Dm:12 Dm:12 G:12 Bb:6 C:6 Dm:12'; B = 'Bb:12 F:12 C:12 Dm:12 Bb:12 F:12 G:12 A:12'; I = 'Dm:12 Dm:12 C:12 Dm:12'
    M = 'D4:3 D4:2 E4:1 F4:3 A4:3 | G4:6 E4:3 C4:3 | F4:3 A4:3 G4:3 E4:3 | D4:12 | D4:3 D4:2 E4:1 F4:3 A4:3 | B4:6 A4:3 G4:3 | Bb4:3 D5:3 C5:3 G4:3 | A4:12'
    P = 'D5:6 Bb4:3 F4:3 | C5:6 A4:6 | G4:3 C5:3 E5:6 | D5:9 A4:3 | F5:6 D5:3 Bb4:3 | A4:3 C5:3 F5:6 | D5:6 B4:3 G4:3 | A4:6 C#5:6'
    AC = [1, .45, .65]; OST = [0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 2, 1]
    def galope(t, n, v):
        o.ritmo('gran', t, n, 12, [(0, 1), (2, .45), (3, .7), (6, .9), (8, .45), (9, .75), (11, .5)], v); o.ritmo('bombo', t, n, 12, [(0, 1), (6, .8)], v); o.ritmo('gran_palo', t, n // 2, 24, [(21, .6), (22, .7), (23, .85)], v * .8)
    t = 0; galope(t, 4, .46); o.bajo(['cb', ('vc', 1)], t + 24, 'C:12 Dm:12', .4); o.canta('tbn', t + 24, 'G3:6 E3:6 | D3:12', .36)
    t = 48; galope(t, 8, .46); o.canta(['tbn', 'vcsolo'], t, M, .54, -1); o.canta('hn', t, M, .46); o.arpegio('vc_spic', t, A, 1, OST, 'D2', .44, AC * 4); o.bajo(['cb'], t, A, .42)
    t = 144; galope(t, 8, .52); o.canta(['hn', 'vla'], t, M, .62); o.canta('vln', t, M, .5, 1); o.arpegio('vc_spic', t, A, 1, OST, 'D2', .5, AC * 4); o.arpegio('vln2_spic', t, A, 1, [2, 1, 2, 3, 1, 2, 2, 1, 2, 3, 2, 1], 'A3', .36, AC * 4); o.pad([('tbn', 'A2'), ('tbn', 'F3')], t, A, .4); o.bajo(['cb', 'tba'], t, A, .5)
    t = 240; o.canta(['vln', 'vln2'], t, P, .64); o.canta('hn', t, 'Bb3:6 D4:6 | A3:6 C4:6 | C4:6 G4:6 | F4:12 | D4:6 F4:6 | C4:6 A3:6 | B3:6 D4:6 | E4:12', .5); o.pad([('vla', 'F3'), ('vla', 'Bb3'), ('vc', 'D3')], t, B, .42); o.bajo(['cb', ('vc', 1)], t, B, .5); o.ritmo('gran', t, 8, 12, [(0, 1), (6, .7), (9, .5), (11, .5)], .48); o.ritmo('bombo', t, 8, 12, [(0, 1)], .5); o.golpe('plato_crece', t + 86, .55)
    t = 336; galope(t, 4, .5); o.ritmo('tenor', t, 4, 12, [(k, .4 + .05 * (k % 3 == 0) * 6) for k in range(12)], .4); o.arpegio('vc_spic', t, I, 1, OST, 'D2', .5, AC * 4); o.bajo(['cb'], t, I, .4); o.canta('tba', t + 24, 'C3:6 G2:6 | D3:12', .4)
    t = 384; galope(t, 8, .62); o.canta(['hn', ('tbn', -1)], t, M, .68); o.canta(['tpt', 'vln'], t, M, .62, 1); o.arpegio('vc_spic', t, A, 1, OST, 'D2', .56, AC * 4); o.arpegio('vla_spic', t, A, 1, [2, 1, 2, 3, 1, 2, 2, 1, 2, 3, 2, 1], 'A3', .44, AC * 4); o.pad([('tbn', 'A2'), ('vla', 'F3'), ('vln2', 'A3')], t, A, .46); o.bajo(['cb', 'tba'], t, A, .58); o.golpe('plato', t, .65)
    for b in (0, 48): o.nota('timp', t + b, 3, 'D3', .65); o.nota('timp', t + b + 6, 3, 'A2', .55)
    t = 480; galope(t, 4, .44); o.pad([('vc', 'A2'), ('vla', 'D3'), ('hn', 'A3')], t, I, .34); o.bajo(['cb'], t, I, .42); o.canta('hn', t, 'A4:6 F4:3 D4:3 | A3:12 | G3:6 E3:6 | D3:12', .4)
    o.fin = 528; return o

def tyrell():  # Re mayor, 3/4 de jardín: arpa, flauta y violines claros; a media tarde, una nube
    o = Obra(100, 61, .03); A = 'D:3 Bm:3 G:3 A:3 D:3 F#m:3 G:3 A:3'; B = 'Bm:3 F#m:3 G:3 D:3 Em:3 Bm:3 C:3 A:3'; Z = 'G:3 A:3 Bm:3 G:3 Em:3 G:3 A:3 A:3'
    M = 'F#5:1.5 G5:.5 A5:1 | B5:2 F#5:1 | G5:1.5 F#5:.5 D5:1 | E5:3 | F#5:1.5 G5:.5 A5:1 | A5:2 C#5:1 | B4:1 D5:1 G5:1 | E5:3'
    P = 'D5:2 B4:1 | C#5:2 A4:1 | B4:1.5 C#5:.5 D5:1 | A4:3 | G4:1 B4:1 E5:1 | D5:2 F#5:1 | E5:2 C5:1 | C#5:3'
    AR = [0, 2, 3, 4, 3, 2]; I = 'D:3 G/D:3 D:3 A:3'
    t = 0; o.arpegio('harp', t, I, .5, AR, 'D3', .42); o.pad([('vln2', 'A4'), ('vla', 'F#4')], t, I, .2, OLA)
    t = 12; o.canta('fl', t, M, .5); o.arpegio('harp', t, A, .5, AR, 'D3', .38); o.pad([('vla', 'A3'), ('vln2', 'D4')], t, A, .24); o.bajo(['cb_pizz', ('vc_pizz', 1)], t, A, .36, ritmo=[(0, 1)])
    t = 36; o.canta('vln', t, M, .5); o.canta('fl', t, 'A5:3 | F#5:3 | D5:3 | C#5:3 | D5:3 | F#5:3 | G5:3 | A5:3', .32); o.arpegio('harp', t, A, .5, AR, 'D3', .36); o.pad([('vc', 'F#3'), ('vla', 'A3'), ('vln2', 'D4')], t, A, .28); o.bajo(['cb', ('vc_pizz', 1)], t, A, .36, ritmo=[(0, 3)]); o.arpegio('vla_pizz', t, A, 1, [None, 2, 3], 'D3', .3)
    t = 60; o.canta('solo', t, P, .48); o.arpegio('harp', t, B, .5, AR, 'B2', .34); o.pad([('vc', 'D3'), ('vla', 'F#3')], t, B, .28); o.bajo(['cb'], t, B, .32)
    t = 84; o.canta(['vc', 'cl'], t, P, .54, -1); o.pad([('vla_trem', 'F#3'), ('vln_trem', 'B4')], t, B, .22); o.bajo(['cb'], t, B, .4); o.arpegio('harp', t, B, .5, AR, 'B2', .3); o.ritmo('bombo', t, 4, 6, [(0, 1)], .26); o.canta('ob', t + 12, 'B4:3 | F#5:2 D5:1 | G5:3 | E5:3', .32)
    t = 108; o.canta('ob', t, M, .44, 0); o.arpegio('vln2_pizz', t, A, .5, [0, 1, 2, 3, 2, 1], 'D4', .32); o.arpegio('vla_pizz', t, A, 1, [None, 1, 2], 'D3', .3); o.bajo(['cb_pizz', ('vc_pizz', 1)], t, A, .38, ritmo=[(0, 1)]); o.ritmo('triangulo', t, 4, 6, [(0, 1)], .3)
    t = 132; o.canta(['vln', 'fl'], t, M, .6); o.canta('hn', t, 'F#4:3 | D4:3 | D4:3 | C#4:3 | F#4:3 | C#4:3 | B3:3 | C#4:3', .36); o.arpegio('harp', t, A, .5, AR, 'D3', .42); o.pad([('vc', 'A2'), ('vla', 'F#3'), ('vln2', 'A3')], t, A, .36); o.bajo(['cb', ('vc', 1)], t, A, .42); o.golpe('plato', t, .3); o.nota('timp', t, 2, 'D3', .3)
    t = 156; o.canta('vln', t, 'D5:2 B4:1 | C#5:3 | D5:2 F#5:1 | B4:3 | E5:2 B4:1 | D5:2 B4:1 | A4:3 | C#5:3', .42); o.arpegio('harp', t, Z, .5, AR, 'D3', .36); o.pad([('vc', 'D3'), ('vla', 'B3')], t, Z, .28); o.bajo(['cb'], t, Z, .32); o.canta('fl', t + 12, 'G5:3 | G5:2 D5:1 | E5:3 | A4:3', .32)
    o.fin = 180; return o

def martell():  # Re con segunda aumentada, compás de diez (3+3+2+2): piel, cuerda pulsada y un violín que ornamenta
    o = Obra(210, 71, .02); A = 'D:10 D:10 Eb:10 D:10 Gm:10 Cm:10 Eb:10 D:10'; B = 'Gm:10 F:10 Eb:10 D:10 Gm:10 F:10 Eb:10 D:10'
    M = 'D4:3 Eb4:1 F#4:2 G4:2 A4:2 | A4:3 G4:1 F#4:2 G4:2 F#4:2 | G4:3 Bb4:3 A4:1 G4:1 Eb4:2 | D4:10 | Bb4:3 A4:1 G4:2 A4:2 Bb4:2 | C5:3 Bb4:1 G4:2 Eb4:4 | G4:3 Bb4:3 A4:1 G4:1 Eb4:2 | F#4:3 Eb4:1 D4:6'
    P = 'D5:6 C5:1 Bb4:1 A4:2 | C5:6 A4:4 | Bb4:3 A4:1 G4:2 Bb4:4 | A4:10 | D5:3 Eb5:1 D5:2 Bb4:4 | C5:3 D5:1 C5:2 A4:4 | Bb4:3 C5:1 Bb4:2 G4:4 | F#4:6 A4:4'
    LA = [0, None, 2, 1, None, 2, 0, 3, 2, 1]; I = 'D:10 D:10 Eb:10 D:10'
    def piel(t, n, v, pan=True):
        o.ritmo('mano', t, n, 10, [(0, 1), (2, .4), (3, .8), (5, .45), (6, .75), (8, .85), (9, .5)], v); o.ritmo('gran', t, n, 10, [(0, 1), (6, .6)], v * .8)
        if pan: o.ritmo('pandero', t, n, 10, [(3, .6), (6, .5), (8, .8)], v)
    t = 0; piel(t, 4, .44, False); o.arpegio('harp', t, I, 1, LA, 'D3', .4); o.nota('vc', t + 10, 30, 'D3', .22, arco=OLA)
    t = 40; piel(t, 8, .44); o.canta('cl', t, M, .54); o.arpegio('harp', t, A, 1, LA, 'D3', .38); o.bajo(['cb_pizz', ('vc_pizz', 1)], t, A, .42, ritmo=[(0, 3), (6, 2)])
    t = 120; piel(t, 8, .48); o.canta('solo', t, M, .56, 1); o.canta('vla', t, M, .42); o.arpegio('vln2_pizz', t, A, 1, LA, 'D4', .32); o.arpegio('harp', t, A, 1, LA, 'D3', .34); o.bajo(['cb', ('vc_pizz', 1)], t, A, .4, ritmo=[(0, 6), (6, 4)])
    t = 200; piel(t, 8, .42); o.canta(['vln', 'vln2'], t, P, .58); o.canta('cl', t, 'G4:10 | A4:10 | G4:10 | F#4:10 | G4:10 | F4:10 | Eb4:10 | D4:10', .34); o.pad([('vc', 'D3'), ('vla', 'G3'), ('hn', 'Bb3')], t, B, .34); o.bajo(['cb', ('vc', 1)], t, B, .44); o.arpegio('harp', t, B, 1, [0, 1, 2, 3, 2, 1, 2, 3, 4, 2], 'D3', .32)
    t = 280; o.ritmo('mano', t, 4, 10, [(0, 1), (6, .6)], .36); o.canta('solo', t, 'A4:6 G4:1 F#4:1 Eb4:2 | D4:10 | Eb4:3 F#4:3 G4:4 | A4:10', .44); o.nota('vc', t, 20, 'D3', .28, arco=OLA); o.nota('vc', t + 20, 10, 'C3', .26, arco=OLA); o.nota('vc', t + 30, 10, 'D3', .28, arco=OLA); o.arpegio('harp', t, 'D:10 D:10 Cm:10 D:10', 1, [0, None, None, 2, None, None, 3, None, 2, None], 'D3', .34)
    t = 320; piel(t, 8, .58); o.canta(['vln', 'solo'], t, M, .62, 1); o.canta(['vln2', 'cl', 'hn'], t, M, .52); o.arpegio('harp', t, A, 1, LA, 'D3', .4); o.arpegio('vla_spic', t, A, 1, LA, 'D3', .4); o.pad([('vc', 'A2'), ('tbn', 'D3')], t, A, .36); o.bajo(['cb', ('vc_pizz', 1)], t, A, .5, ritmo=[(0, 6), (6, 4)])
    o.fin = 400; return o

def greyjoy():  # Fa menor con la segunda rebajada, 6/4: cada compás es una ola que levanta y suelta
    o = Obra(66, 81, .05); A = 'Fm:6 Db:6 Gb:6 Fm:6'; C = 'Fm:6 Db:6 Bbm:6 C:6'; B = 'Db:6 Ab:6 Eb:6 Fm:6 Db:6 Ab:6 Gb:6 C:6'
    M = 'F3:3 Ab3:3 | Db4:4 Ab3:2 | Bb3:3 Db4:3 | C4:6'; N = 'F3:2 Ab3:2 C4:2 | F4:4 Db4:2 | Db4:4 Bb3:2 | C4:3 E4:3'; P = 'F4:4 Db4:2 | Eb4:4 C4:2 | Bb3:2 Eb4:2 G4:2 | Ab4:4 F4:2 | Ab4:4 F4:2 | Eb4:4 C4:2 | Db4:3 Bb3:3 | C4:6'
    def remo(t, n, v): o.ritmo('gran', t, n, 6, [(0, 1), (2.5, .5), (3, .8), (5.5, .45)], v); o.ritmo('bombo', t, n, 6, [(0, 1)], v)
    def ola(t, prog, v, metal=False):
        o.pad([('vc', 'C3'), ('vla', 'F3'), ('vla', 'Ab3')], t, prog, v, OLA); o.bajo(['cb', ('vc', 1)], t, prog, v * 1.25, arco=OLA)
        if metal: o.pad([('tbn', 'F2'), ('tbn', 'C3')], t, prog, v * .95, OLA); o.bajo(['tba'], t, prog, v * 1.1, arco=OLA)
    t = 0; ola(t, 'Fm:6 Gb:6', .36); remo(t, 2, .42); o.golpe('gong', t, .3)
    t = 12; ola(t, A, .34); remo(t, 4, .44); o.canta(['vcsolo', 'bn'], t, M, .56)
    t = 36; ola(t, C, .38, True); remo(t, 4, .5); o.canta(['tbn', 'vcsolo'], t, N, .54); o.golpe('bombo_trueno', t + 20, .5)
    t = 60; ola(t, B, .36); o.canta(['vla', 'hn'], t, P, .52); o.ritmo('bombo', t, 8, 6, [(0, 1), (3, .5)], .4); o.arpegio('vc_spic', t + 24, 'Db:6 Ab:6 Gb:6 C:6', .5, [0, 1, 2, 1, 0, 2, 0, 1, 2, 1, 0, 1], 'Db3', .34, [1, .5, .6, .8, .5, .6]); o.golpe('bombo_trueno', t + 44, .7)
    t = 108; ola(t, C, .46, True); remo(t, 4, .6); o.ritmo('tronco', t, 4, 6, [(1.5, .5), (4.5, .6)], .4); o.canta(['tbn', 'hn'], t, N, .66); o.canta('vln2', t, N, .46, 1); o.golpe('yunque', t, .3); o.golpe('yunque', t + 12, .3)
    o.fin = 132; return o

def arryn():  # Fa lidio, 4/4 suspendido: mucho cielo arriba, trompas al fondo; en medio, el precipicio
    o = Obra(60, 91, .06); I = 'F:4 G/F:4 F:4 G/F:4'; A = 'F:4 G/F:4 Am:4 Em:4 F:4 C/E:4 Dm7:4 G:4'; B = 'Dm:4 Bb:4 Gm:4 A:4 Dm:4 Bb:4 E:4 E:4'
    M = 'C5:3 A4:1 | D5:2 B4:2 | C5:1 E5:3 | G5:3 E5:1 | A5:3 G5:1 | E5:4 | F5:2 D5:2 | D5:2 B4:2'
    P = 'D4:3 A3:1 | F4:3 D4:1 | G4:2 Bb4:2 | A4:4 | D4:1 F4:1 A4:2 | Bb4:3 F4:1 | G#4:2 B4:2 | B4:4'
    AI = (.45, 1, .5)
    t = 0; o.pad([('vln', 'A4'), ('vln2', 'C5'), ('vla', 'F4')], t, I, .26, AI); o.nota('vc', 0, 16, 'F3', .24, arco=AI); o.canta('hn', t + 2, 'C4:2 F4:4 | r:2 D4:2 G4:4', .3); o.arpegio('harp', t, I, 2, [2, 4], 'F4', .26); o.nota('glock', 0, 4, 'C6', .3)
    t = 16; o.canta('solo', t, M, .44); o.pad([('vln2', 'A4'), ('vla', 'F4'), ('vla', 'C4')], t, A, .24, AI); o.bajo([('vc', 1)], t, A, .28); o.arpegio('harp', t, A, 1, [0, 2, 4, 3], 'F3', .28)
    for b, n in ((0, 'C6'), (8, 'E6'), (16, 'A6'), (24, 'D6')): o.nota('glock', t + b, 4, n, .28)
    t = 48; o.canta('hn', t, P, .54); o.pad([('vla_trem', 'A3'), ('vln_trem', 'D4'), ('vln_trem', 'F4')], t, B, .3, OLA); o.bajo(['cb', ('vc', 1)], t, B, .46); o.canta('vln', t + 16, 'A4:2 D5:2 | D5:2 F5:2 | E5:4 | G#4:4', .46); o.ritmo('bombo', t, 4, 8, [(0, 1), (6, .5)], .4); o.nota('timp', t + 24, 2, 'E3', .4); o.golpe('plato_crece', t + 27, .4); o.pad([('tbn', 'A2')], t + 16, 'Dm:4 Bb:4 E:4 E:4', .3)
    t = 80; o.canta(['vln', 'fl'], t, M, .54); o.canta('hn', t, 'F4:4 | G4:4 | E4:4 | G4:4 | F4:4 | G4:4 | F4:2 A4:2 | G4:4', .36); o.pad([('vln2', 'A4'), ('vla', 'F4'), ('vla', 'C4'), ('vc', 'A3')], t, A, .32, AI); o.bajo(['cb', ('vc', 1)], t, A, .36); o.arpegio('harp', t, A, .5, [0, 2, 3, 4, 5, 4, 3, 2], 'F3', .3)
    for b, n in ((0, 'C6'), (8, 'E6'), (16, 'A6')): o.nota('glock', t + b, 4, n, .3)
    o.fin = 112; return o

def tully():  # Sol mayor, 6/8 que corre como un río: arpa y pizzicato por debajo, viola y chelo cantando
    o = Obra(174, 101, .04); A = 'G:6 D/F#:6 Em:6 C:6 G:6 D:6 C:6 D:6'; B = 'Em:6 Bm:6 C:6 G:6 Am:6 Em:6 C:6 D:6'; I = 'G:6 C/G:6 G:6 D:6'; Z = 'C:6 G/B:6 Am:6 Em:6 C:6 G/B:6 Am7:6 D:6'
    M = 'B3:3 D4:3 | A3:3 D4:3 | G4:3 F#4:2 E4:1 | E4:3 C4:3 | D4:3 B3:3 | F#4:3 D4:3 | E4:2 D4:1 C4:3 | D4:6'
    P = 'G4:4 F#4:1 E4:1 | D4:3 F#4:3 | E4:2 G4:1 C5:3 | B4:6 | C5:4 B4:1 A4:1 | G4:3 E4:3 | E4:2 F#4:1 G4:3 | A4:6'
    RIO = [0, 2, 3, 4, 3, 2]; R2 = [4, 3, 2, 3, 2, 1]
    def rio(t, p, v=.36, dos=False):
        o.arpegio('harp', t, p, 1, RIO, 'G2', v, [1, .7, .8, .9, .75, .7])
        if dos: o.arpegio('vla_pizz', t, p, 1, R2, 'D3', v * .8, [.9, .6, .7])
    t = 0; rio(t, I, .4); o.pad([('vln2', 'D4')], t, I, .2, OLA)
    t = 24; rio(t, A); o.canta('vla', t, M, .52); o.bajo([('vc', 1)], t, A, .3); o.pad([('vln2', 'D4')], t, A, .18, OLA)
    t = 72; rio(t, A, .36, True); o.canta(['vcsolo', 'cl'], t, M, .52); o.canta('fl', t, 'D5:6 | D5:6 | B4:6 | G4:3 E5:3 | D5:6 | A4:6 | G4:6 | A4:6', .3); o.pad([('vla', 'B3'), ('vln2', 'G4')], t, A, .26); o.bajo(['cb'], t, A, .34)
    t = 120; rio(t, B); o.canta(['vln2', 'vla'], t, P, .54); o.pad([('vc', 'G3'), ('hn', 'B3')], t, B, .3); o.bajo(['cb', ('vc', 1)], t, B, .4); o.ritmo('bombo', t, 4, 12, [(0, 1)], .26)
    t = 168; rio(t, I, .34); o.canta('ob', t, 'D5:3 B4:3 | C5:3 G4:3 | B4:6 | A4:6', .38); o.arpegio('marimba', t, I, 1, [2, None, 3, None, 4, None], 'G3', .22)
    t = 192; rio(t, A, .4, True); o.canta(['vln', 'vc'], t, M, .58, 1); o.canta('hn', t, M, .46); o.pad([('vla', 'B3'), ('vln2', 'G4')], t, A, .34); o.bajo(['cb', ('vc', 1)], t, A, .44); o.ritmo('bombo', t, 4, 12, [(0, 1), (9, .4)], .34)
    t = 240; rio(t, B, .38); o.canta(['vln', 'vcsolo'], t, P, .6); o.pad([('vc', 'G3'), ('vla', 'B3'), ('hn', 'E4')], t, B, .36); o.bajo(['cb', ('vc', 1)], t, B, .46); o.ritmo('bombo', t, 4, 12, [(0, 1), (9, .4)], .36); o.nota('timp', t + 42, 3, 'D3', .34)
    t = 288; rio(t, Z, .34); o.canta('vcsolo', t, 'E4:3 G4:3 | D4:6 | C4:3 E4:3 | B3:6 | E4:2 D4:1 C4:3 | D4:3 B3:3 | C4:3 A3:3 | A3:6', .44); o.pad([('vla', 'G3'), ('vln2', 'C4')], t, Z, .26); o.bajo(['cb'], t, Z, .32)
    o.fin = 336; return o

TODAS = {'menu-principal': menu, 'casas/targaryen': targaryen, 'casas/stark': stark, 'casas/lannister': lannister, 'casas/baratheon': baratheon, 'casas/tyrell': tyrell, 'casas/martell': martell, 'casas/greyjoy': greyjoy, 'casas/arryn': arryn, 'casas/tully': tully}
