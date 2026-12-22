# Stage 3b: what each soldier wears. dress(key) -> (body dict, clothes, kit). Cloth sims are cached in OUT.
import os, math, numpy as np, bpy, human, cloth
from gear import *
OUT = os.environ.get('OUT', '/tmp/people'); os.makedirs(OUT, exist_ok=True)
BI = {b: i for i, b in enumerate(human.BONES)}; PI = math.pi
def wsum(w, *n): return sum(w[BI[x]] for x in n)
CUT = {'tr': lambda c, w: .14 < c[1] < 1.07 and abs(c[0]) < .3 and wsum(w, 'armL', 'armR', 'elbowL', 'elbowR', 'handL', 'handR') < .3,
       'sh': lambda c, w: c[1] < 1.66 and (c[1] > 1.0 and wsum(w, 'torso', 'hips', 'head') > .5 or wsum(w, 'armL', 'armR', 'elbowL', 'elbowR') > .4)}
def clothes(key, B):
    f = f'{OUT}/cloth_{key}.npz'
    if os.path.exists(f) and not os.environ.get('RESIM'): d = np.load(f, allow_pickle=True); return {k: (d[k + 'V'], d[k + 'F'].tolist()) for k in ('tr', 'sh')}
    J = B['joints']; hv = J['hand'][1]
    # collider without hands (they would catch the trousers)
    keep = [q for q in ([a for a, _ in f] for f in B['groups']['body']) if B['W'][q][:, [BI['handL'], BI['handR']]].sum(1).max() < .2]
    o = cloth.mesh('col', B['V'], keep); o.modifiers.new('k', 'COLLISION'); o.collision.thickness_outer = .004; o.collision.cloth_friction = 12
    big = {'rifleman': 1.0, 'scout': .8, 'heavy': 1.1}[key]
    lt = lambda V: .006 + big * (.017 * ss(1.05, .85, V[:, 1]) - .006 * ss(.5, .3, V[:, 1])) + .017 * ss(.30, .19, V[:, 1])
    pt = lambda V: np.maximum(ss(1.0, 1.04, V[:, 1]), ss(.2, .16, V[:, 1]))
    t = cloth.garment(B, 'tr', CUT['tr'], lt, pt, frames=32, shrink=-.07)
    ax0 = J['arm'][0]
    ls = lambda V: .004 + big * .012 * ss(ax0 - .01, ax0 + .02, np.abs(V[:, 0])) * ss(J['arm'][1] - .05, J['arm'][1] - .16, V[:, 1])
    def ps(V):
        y = V[:, 1]; arm = np.abs(V[:, 0]) > ax0; return np.maximum(.35 * ss(J['arm'][1] - .13, J['arm'][1] - .05, y), np.maximum(np.maximum(ss(1.06, 1.03, y) * (~arm), ss(1.585, 1.61, y)), ss(hv + .05, hv + .02, y) * arm))
    s = cloth.garment(B, 'sh', CUT['sh'], ls, ps, frames=32, shrink=-.07)
    r = {}
    for k, q in (('tr', t), ('sh', s)): r[k] = (cloth.verts(q), [list(p.vertices) for p in q.data.polygons]); bpy.data.objects.remove(q)
    bpy.data.objects.remove(o); np.savez(f, **{k + c: np.array(x, dtype=object if c == 'F' else float) for k in r for c, x in zip('VF', r[k])}); return r
def dress(key):
    B = human.body(key); C = clothes(key, B); J = B['joints']; K = Kit(); heavy, scout, rifle = key == 'heavy', key == 'scout', key == 'rifleman'
    V = B['V']; W = B['W']; bf = [[a for a, _ in f] for f in B['groups']['body']]; ax0 = J['arm'][0]
    # ---- measuring surfaces
    trunkV, trunkF = C['sh']; m = np.abs(trunkV[:, 0]) < ax0 - .015; tf = [f for f in trunkF if all(m[a] for a in f)]
    T = Surf((trunkV, tf), (0, 0, -.01), (0, 1, 0), (0, 0, 1), 1.02, 1.56, blur=(2, 4), push=(5, 9))
    H = Surf(C['tr'], (0, 0, -.01), (0, 1, 0), (0, 0, 1), .9, 1.06, nh=30, blur=(2, 4))
    SH = Surf((trunkV, tf), (0, 1.40, -.01), (1, 0, 0), (0, 0, 1), -.15, .15, nh=60, blur=(2, 3))
    hf = [f for f in bf if W[f][:, BI['head']].mean() > .55 and V[f][:, 1].mean() > 1.62]
    HC = (0, 1.80, -.005)
    HD = Surf((V, hf), HC, (0, 1, 0), (0, 0, 1), -1.35, PI / 2, nh=110, nt=220, blur=(1, 1), sph=True)        # the face itself
    HS = Surf((V, hf), HC, (0, 1, 0), (0, 0, 1), -.9, PI / 2, nh=60, nt=160, blur=(3, 5), push=(7, 11), sph=True)   # smooth skull for hats
    NK = Surf((trunkV, trunkF) if False else (V, [f for f in bf if 1.50 < V[f][:, 1].mean() < 1.70 and abs(V[f][:, 0]).mean() < .1]), (0, 0, -.015), (0, 1, 0), (0, 0, 1), 1.53, 1.66, nh=30, blur=(2, 3))
    LEG = {s: Surf((C['tr'][0], [f for f in C['tr'][1] if (C['tr'][0][f][:, 0].mean() > 0) == (s > 0)]), (s * .1, 0, 0), (0, 1, 0), (0, 0, 1), .16, .88, nh=100, nt=120, blur=(3, 4)) for s in (-1, 1)}
    ARM = {s: Surf((trunkV, [f for f in trunkF if trunkV[f][:, 0].mean() * s > ax0 - .01]), (s * J['elbow'][0], 0, J['arm'][2]), (0, 1, 0), (0, 0, 1), J['hand'][1] + .02, J['arm'][1], nh=70, nt=100, blur=(2, 3)) for s in (-1, 1)}
    side = lambda s: 'R' if s > 0 else 'L'     # the game's name for the +x side
    vest, pack, helm, dark, glove, boot, metal, clothc = 'vest', 'pack', 'helm', 'goggle', 'glove', 'boot', 'gun', 'cloth'
    # ---- carrier
    top = 1.475; bot = 1.155
    if not scout:
        pw = .15 if rifle else .175; th = .030 if rifle else .040
        wf = lambda t: 1 - .30 * float(ss(.62, .95, t)); K.panel(T, -pw, pw, bot, top, .004, th, vest, 'torso', r=.014, cr=.02, nx=10, ny=10, w=wf, name='plateF', mat='canvas')
        rmid = T.rm(1.3) * PI
        def back(a0, a1, h0, h1, base, th, cell, **k):   # panels centred on the back
            c = PI; S2 = T; r = S2.rm((h0 + h1) / 2) + base; return K.panel(S2, c + a0 / r, c + a1 / r, h0, h1, base, th, cell, 'torso', ang=True, **k)
        back(-pw, pw, bot, top + .02, .004, th, vest, r=.014, cr=.02, nx=10, ny=10, w=wf, name='plateB', mat='canvas')
        r0 = T.rm(1.24) + .004
        for s in (-1, 1): K.panel(T, s * (pw - .012) / r0, s * (PI - (pw - .02) / r0), 1.165, 1.325, .004, .016, vest, 'torso', r=.008, nx=16, ny=6, ang=True, name='cummer', mat='canvas')
        # molle rows on the front, the sides and the back (texture only)
        for i in range(5):
            y = 1.345 + i * .026 - (0 if i < 5 else 0)
            hw = pw * (.93 if y < 1.36 else .8 - (y - 1.36) * 1.2)
            if i < 4: K.panel(T, -hw, hw, y, y + .019, .004 + th - .001, .0022, vest, 'torso', r=.002, nx=20, ny=1, hi=True, name='molle', mat='web')
        for i in range(10): y = 1.18 + i * .029; hw = pw * (.94 if y < 1.36 else .9 - (y - 1.36) * 1.3); back(-hw, hw, y, y + .019, .004 + th - .001, .0022, vest, r=.002, nx=20, ny=1, hi=True, name='molle', mat='web')
        for s in (-1, 1):
            for i in range(5): y = 1.175 + i * .030; K.panel(T, s * (pw + .0) / r0, s * (PI - (pw + .0) / r0), y, y + .019, .0195, .002, vest, 'torso', r=.002, nx=24, ny=1, ang=True, hi=True, name='molle', mat='web')
        # shoulder straps with pads and a buckle
        for s in (-1, 1):
            x = .083 if rifle else .095; K.panel(SH, .30, -PI - .32, s * (x - .024), s * (x + .024), .006, .016, vest, 'torso', r=.007, nx=18, ny=3, ang=True, name='strap', mat='canvas')
            K.panel(SH, -.65, -2.2, s * (x - .03), s * (x + .03), .012, .014, vest, 'torso', r=.008, nx=12, ny=3, ang=True, name='pad', mat='canvas')
            q = SH.p(-.28, s * x, .03); K.box(q, (.046, .026, .008), dark, 'torso', r=.003, rot=Rx(-.55), name='buckle', mat='plastic')
        # magazine pouches, three across, with a magazine showing in each
        n = 3; pwid = .082 if rifle else .088
        for i in range(n):
            c = (i - (n - 1) / 2) * (pwid + .006); f = K.panel(T, c - pwid / 2, c + pwid / 2, 1.165, 1.292, .004 + th, .030, vest, 'torso', r=.010, cr=.008, nx=5, ny=6, name='pouch', mat='canvas')
            K.panel(T, c - pwid / 2 + .009, c + pwid / 2 - .009, 1.25, 1.330, .008 + th, .021, metal, 'torso', r=.005, cr=.004, nx=4, ny=3, name='mag', mat='plastic')
            for q in (.2, .5, .8): x = c - pwid / 2 + .01 + (pwid - .02) * q; K.panel(T, x - .0015, x + .0015, 1.296, 1.327, .008 + th + .0205, .002, metal, 'torso', r=.001, nx=1, ny=1, hi=True, name='rib', mat='plastic')
            K.panel(T, c - .012, c + .012, 1.20, 1.318, .004 + th + .029, .003, dark, 'torso', r=.002, nx=2, ny=8, name='pull', mat='web')
            for y in (1.185, 1.215, 1.245): K.panel(T, c - pwid / 2 + .003, c + pwid / 2 - .003, y, y + .018, .004 + th + .0295, .002, vest, 'torso', r=.002, nx=6, ny=1, hi=True, name='molle', mat='web')
        # admin pouch with a velcro field, radio, tourniquet
        K.panel(T, -.075, .062, 1.352, 1.425, .004 + th, .018, vest, 'torso', r=.007, cr=.006, nx=6, ny=5, name='admin', mat='canvas')
        K.panel(T, -.066, .053, 1.375, 1.418, .004 + th + .0175, .0015, dark, 'torso', r=.001, nx=4, ny=2, hi=True, name='velcro', mat='velcro')
        K.panel(T, -.070, .057, 1.366, 1.369, .004 + th + .0175, .0022, dark, 'torso', r=.001, nx=8, ny=1, hi=True, name='zip', mat='metal')
        q = T.p(.98, 1.30, .045); K.box(q, (.034, .115, .058), pack, 'torso', r=.006, rot=Ry(.98 - PI / 2), name='radiop', mat='canvas'); K.box(q + [0, .072, 0], (.028, .045, .046), dark, 'torso', r=.005, rot=Ry(.98 - PI / 2), name='radio', mat='plastic')
        K.tube([q + np.array([0, .09, -.012]) + np.array(a) for a in ((0, 0, 0), (.002, .03, -.004), (.006, .10, -.02), (.012, .17, -.05))], [.006, .005, .0035, .003], dark, 'torso', k=6, name='antenna', mat='plastic')
        q = T.p(-.98, 1.265, .044); K.box(q, (.05, .12, .09), vest, 'torso', r=.012, rot=Ry(-.98 + PI / 2), name='utility', mat='canvas'); K.box(q + (T.p(-.98, 1.265, .06) - T.p(-.98, 1.265, .044)) * .3 + [0, .035, 0], (.056, .05, .094), vest, 'torso', r=.010, rot=Ry(-.98 + PI / 2), name='flap', mat='canvas')
        # back: hydration / radio panel
        bw = .10 if rifle else .13; back(-bw, bw, 1.20, 1.455, .004 + th, .042 if rifle else .07, pack, r=.022, cr=.03, nx=8, ny=8, puff=.008, name='bpack', mat='canvas')
        back(-bw + .018, bw - .018, 1.215, 1.32, (.046 if rifle else .078) + th, .020, pack, r=.012, cr=.012, nx=6, ny=5, name='bpocket', mat='canvas')
        back(-bw * .6, bw * .6, 1.43, 1.47, th + .01, .018, dark, r=.006, nx=6, ny=2, name='handle', mat='web')
        for s in (-1, 1): back(s * bw * .72 - .008, s * bw * .72 + .008, 1.20, 1.45, (.052 if rifle else .084) + th, .0025, dark, r=.002, nx=1, ny=14, hi=True, name='pstrap', mat='web')
    else:
        # chest rig: a soft bib with four pouches on a harness
        r0 = T.rm(1.24)
        K.panel(T, -.165, .165, 1.185, 1.325, .004, .012, vest, 'torso', r=.007, cr=.012, nx=12, ny=6, name='bib', mat='canvas')
        for i in range(4):
            w = .072; c = (i - 1.5) * (w + .006); K.panel(T, c - w / 2, c + w / 2, 1.18, 1.302, .014, .030, vest, 'torso', r=.011, cr=.008, nx=5, ny=6, name='pouch', mat='canvas')
            K.panel(T, c - w / 2 - .001, c + w / 2 + .001, 1.262, 1.312, .042, .006, vest, 'torso', r=.005, cr=.006, nx=4, ny=3, name='flap', mat='canvas'); K.panel(T, c - .008, c + .008, 1.245, 1.275, .047, .003, dark, 'torso', r=.002, nx=1, ny=2, hi=True, name='snap', mat='plastic')
        for s in (-1, 1):
            K.ribbon(T, [(s * .165 / r0, 1.22), (s * 1.6, 1.235), (s * 2.5, 1.27), (s * 3.0, 1.33)], .026, .004, dark, 'torso', name='hstrap', mat='web', n=16)
            K.panel(SH, .33, -PI - .55, s * .082 - .017, s * .082 + .017, .005, .007, vest, 'torso', r=.004, nx=18, ny=2, ang=True, name='strap', mat='canvas')
        # a small day pack
        def back(a0, a1, h0, h1, base, th, cell, **k): r = T.rm((h0 + h1) / 2) + base; return K.panel(T, PI + a0 / r, PI + a1 / r, h0, h1, base, th, cell, 'torso', ang=True, **k)
        back(-.115, .115, 1.17, 1.475, .004, .085, pack, r=.035, cr=.05, nx=8, ny=9, puff=.012, name='bpack', mat='canvas')
        back(-.085, .085, 1.185, 1.31, .083, .028, pack, r=.018, cr=.02, nx=6, ny=5, puff=.004, name='bpocket', mat='canvas')
        back(-.08, .08, 1.335, 1.34, .097, .004, dark, r=.002, nx=12, ny=1, hi=True, name='zip', mat='metal')
        for s in (-1, 1): back(s * .07 - .007, s * .07 + .007, 1.18, 1.46, .094, .003, dark, r=.002, nx=1, ny=14, hi=True, name='pstrap', mat='web')
        K.tube([T.p(PI + a, 1.135, .055) for a in np.linspace(-.72, .72, 9)], .045, clothc, 'torso', k=10, name='roll', mat='canvas')
        # shemagh round the neck
        rs = np.random.RandomState(4); ph = rs.rand(6) * 6
        wav = lambda U, W: 1 + .22 * np.sin(U * 25 + W * 9 + ph[0]) * np.sin(W * PI) + .18 * np.sin(U * 41 - W * 14 + ph[1]) * np.sin(W * PI)
        K.panel(NK, .0, PI * 2, 1.535, 1.625, .012, .040, helm, 'torso', r=.030, nx=44, ny=8, ang=True, ths=wav, name='shemagh', mat='shemagh')
        K.panel(T, -.075, .085, 1.40, 1.545, .010, .022, helm, 'torso', r=.014, cr=.03, nx=10, ny=10, w=lambda t: .25 + .75 * t, ths=lambda U, W: 1 + .4 * np.sin(U * 19 + W * 4) * np.sin(W * PI), name='shemaghF', mat='shemagh')
    if heavy:
        for s in (-1, 1):   # shoulder armour, collar guard
            K.panel(ARM[s], s * PI / 2 - 1.3, s * PI / 2 + 1.3, J['arm'][1] - .150, J['arm'][1] - .012, .006, .017, vest, 'arm' + side(s), r=.010, cr=.03, nx=12, ny=7, ang=True, name='shpad', mat='canvas')
        K.panel(NK, .75, PI * 2 - .75, 1.545, 1.625, .030, .016, vest, 'torso', r=.008, cr=.01, nx=22, ny=5, ang=True, name='guard', mat='canvas')
        K.panel(H, -.085, .085, .84 + .06, 1.0, .012, .016, vest, 'hips', r=.008, cr=.02, nx=6, ny=6, name='groin', mat='canvas')
    # ---- belt, buckle, belt pouches
    K.panel(H, 0, PI * 2, .985, 1.03, .004, .009, dark, 'hips', r=.004, nx=40, ny=2, ang=True, name='belt', mat='web')
    K.panel(H, -.032, .032, .983, 1.032, .012, .007, metal, 'hips', r=.004, cr=.006, nx=3, ny=3, name='bbuckle', mat='metal')
    for a, w, h in ((1.35, .075, .10), (-1.9, .10, .12), (2.25, .085, .085)):
        r = H.rm(1.0); K.panel(H, a - w / 2 / r, a + w / 2 / r, 1.04 - h, 1.04, .010, .042, vest, 'hips', r=.013, cr=.012, nx=5, ny=6, ang=True, name='bpouch', mat='canvas'); K.panel(H, a - w / 2 / r - .004, a + w / 2 / r + .004, 1.04 - h * .42, 1.045, .046, .009, vest, 'hips', r=.006, cr=.008, nx=4, ny=3, ang=True, name='flap', mat='canvas')
    # ---- thigh holster on the trigger side (-x), dump pouch strap on the other; cargo pockets
    s = -1; L = LEG[s]
    if not scout:
        K.box(L.p(-PI / 2 + .1, .80, .022), (.030, .15, .070), dark, 'legL', r=.010, name='holster', mat='plastic'); K.box(L.p(-PI / 2 + .1, .885, .024), (.026, .07, .042), metal, 'legL', r=.006, rot=Rx(-.25), name='pistol', mat='plastic')
        for y in (.775, .835): K.panel(L, 0, PI * 2, y, y + .024, .009, .004, dark, 'legL', r=.002, nx=24, ny=1, ang=True, name='tstrap', mat='web')
    for s in (-1, 1):
        L = LEG[s]; r = L.rm(.66)
        K.panel(L, s * PI / 2 - .075 / r * .9, s * PI / 2 + .075 / r * .9, .59, .745, .001, .014, clothc, 'leg' + side(s), r=.007, cr=.008, nx=6, ny=6, ang=True, puff=.005, name='cargo', mat='cloth'); K.panel(L, s * PI / 2 - .079 / r * .9, s * PI / 2 + .079 / r * .9, .705, .755, .014, .005, clothc, 'leg' + side(s), r=.004, cr=.004, nx=5, ny=2, ang=True, name='cargoF', mat='cloth')
        if not scout:   # knee pads
            K.panel(L, -1.15, 1.15, .455, .60, .006, .014, dark, 'knee' + side(s), r=.009, cr=.03, nx=8, ny=8, ang=True, name='kneeS', mat='canvas'); K.panel(L, -.80, .80, .475, .585, .018, .016, helm if heavy else dark, 'knee' + side(s), r=.012, cr=.035, nx=7, ny=7, ang=True, puff=.006, name='kneeC', mat='plastic')
            for y in (.462, .572): K.panel(L, 1.0, PI * 2 - 1.0, y, y + .02, .007, .004, dark, 'knee' + side(s), r=.002, nx=14, ny=1, ang=True, name='kstrap', mat='web')
        if heavy: K.panel(L, s * PI / 2 - 1.1, s * PI / 2 + 1.0, .66 + .09, .88, .010, .018, vest, 'leg' + side(s), r=.010, cr=.02, nx=8, ny=6, ang=True, name='thighA', mat='canvas')
        A = ARM[s]; ey = J['elbow'][1]
        if not scout: K.panel(A, PI - 1.0, PI + 1.0, ey - .065, ey + .055, .004, .013, dark, 'elbow' + side(s), r=.009, cr=.03, nx=7, ny=7, ang=True, name='elbow', mat='canvas')
        ya = J['arm'][1] - .115   # sleeve patch field and pocket
        r = A.rm(ya); K.panel(A, s * PI / 2 - .034 / r, s * PI / 2 + .034 / r, ya - .045, ya + .03, .002, .004, clothc if heavy else dark, 'arm' + side(s), r=.002, cr=.004, nx=5, ny=5, ang=True, name='sleeveP', mat='velcro')
        K.panel(A, s * PI / 2 - .024 / r, s * PI / 2 + .024 / r, ya - .025, ya + .012, .006, .0015, dark, 'arm' + side(s), r=.001, nx=3, ny=2, ang=True, hi=True, name='flag', mat='flag')
    boots(B, K, heavy); gloves(B, K, J, scout, heavy, ARM, C['sh']); head(B, K, HD, HS, HC, key)
    return B, C, K, dict(T=T, H=H, HD=HD, HS=HS, ARM=ARM, LEG=LEG, NK=NK, SH=SH)
def boots(B, K, heavy):
    """boots from a distance field: shaft, instep, toe box and heel melted together, a lugged sole under them"""
    from skimage.measure import marching_cubes
    for s in (-1, 1):
        cx, az = s * .1, -.012; x0, y0, z0 = cx - .085, 0, -.13; st = .0055; n = (32, 50, 64); g = np.meshgrid(*[np.arange(k) * st + o for k, o in zip(n, (x0, y0, z0))], indexing='ij'); P = np.stack(g, -1); X, Y, Z = P[..., 0] - cx, P[..., 1], P[..., 2]
        out = s * X   # outwards
        def ell(c, r): q = np.stack([(X - s * c[0]) / r[0], (Y - c[1]) / r[1], (Z - c[2]) / r[2]], -1); d = np.linalg.norm(q, axis=-1); return (d - 1) * min(r)
        def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
        kk = 1.05 if heavy else 1.0
        rr = np.hypot(X / (.049 * kk), (Z - az + .012) / (.058 * kk)); shaft = np.maximum((rr - 1) * .05 + .013 * ss(.150, .205, Y), np.maximum(Y - .235, .05 - Y))
        d = smin(shaft, ell((0, .060, -.035), (.044 * kk, .058, .058)), .03); d = smin(d, ell((.004, .062, .045), (.047 * kk, .052, .085)), .035); d = smin(d, ell((.004, .046, .115), (.051 * kk, .040, .072)), .03)
        d = d + .0016 * np.sin(Y * 130 + Z * 18) * np.exp(-((Y - .12) / .035) ** 2) * (Z > -.02)      # creases at the ankle
        d = np.maximum(d, .022 - Y); V, F, _, _ = marching_cubes(d, 0.0, spacing=(st,) * 3); V = V + [x0, y0, z0]
        K.add(V, [f[::-1].tolist() for f in F] if winding(V, F) < 0 else F.tolist(), 'boot', ('footR' if s > 0 else 'footL'), name='boot', mat='leather')
        # sole: the outline of the boot at the ground, thickened, with lugs
        a = np.linspace(0, 2 * PI, 41)[:-1]; ol = [];
        for t in a: zc = .035 + .150 * math.cos(t); w = (.050 if zc > .03 else .043) * (1 + .0 * t); wa = np.interp(zc, [-.115, -.07, 0, .07, .13, .185], [.030, .043, .038, .053, .050, .03]) * kk; ol.append((cx + s * .004 * (zc > 0) + math.sin(t) * wa * (1.0), zc))
        Vs = []; lv = ((.0, .97), (.004, 1.0), (.018, 1.02), (.026, 1.015), (.030, .97))
        for y, k in lv: Vs += [(cx + (x - cx) * k, y + .004 + (.010 * float(ss(.12, .19, z)) if y < .02 else .006 * float(ss(.12, .19, z))), .035 + (z - .035) * k) for x, z in ol]
        m = len(ol); Fs = [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for i in range(len(lv) - 1) for j in range(m)] + [list(range(m)), [(len(lv) - 1) * m + j for j in range(m)][::-1]]
        Vs, Fs = fixw(Vs, Fs); K.add(Vs, Fs, 'goggle', ('footR' if s > 0 else 'footL'), name='sole', mat='rubber')
        # laces, tongue, eyelets, heel tab: on the surface of the boot
        S = Surf((V, F.tolist()), (cx, .10, .0), (1, 0, 0), (0, 0, 1), -.045, .045, nt=160, nh=24, blur=(1, 2)); f = 'footR' if s > 0 else 'footL'
        for i in range(7):
            th = .30 - i * .165; y = .10; w = .021
            p = [S.p(th - (.03 if j in (0, 4) else 0), (-w + 2 * w * j / 4), .0035) for j in range(5)]; K.tube(p, .0028, 'vest', f, k=5, hi=True, name='lace', mat='web')
            for q in (-w - .003, w + .003): K.ell(S.p(th, q, .001), (.004, .004, .003), 'gun', f, nu=8, nv=5, hi=True, name='eyelet', mat='metal')
        K.panel(S, .36, -.95, -.017, .017, .000, .004, 'boot', f, r=.003, nx=12, ny=2, ang=True, hi=True, name='tongue', mat='leather')
def winding(V, F): a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; return float(np.einsum('ij,ij->', a - V.mean(0), np.cross(b - V.mean(0), c - V.mean(0))))
def gloves(B, K, J, scout, heavy, ARM, SL):
    V, W = B['V'], B['W']; o = cloth.mesh('h', V, [[a for a, _ in f] for f in B['groups']['body']]); N = cloth.normals(o); bpy.data.objects.remove(o)
    for s in (-1, 1):
        S = 'R' if s > 0 else 'L'; hb = BI['hand' + S]; F = [[a for a, _ in f] for f in B['groups']['body']]; F = [f for f in F if W[f][:, hb].mean() > .5 or (W[f][:, hb].mean() > .01 and V[f][:, 1].mean() < J['hand'][1] + .02)]
        ids = sorted({a for f in F for a in f}); m = {a: i for i, a in enumerate(ids)}; hand = V[ids] + N[ids] * .0022
        K.add(hand, [[m[a] for a in f] for f in F], 'glove', 'hand' + S, name='glove', mat='glove')
        # knuckle guard + back-of-hand plate, on a surface round the palm
        hc = hand[hand[:, 1] > J['hand'][1] - .08].mean(0); HS = Surf((hand, [[m[a] for a in f] for f in F]), (hc[0], 0, hc[2]), (0, 1, 0), (s, 0, 0), J['hand'][1] - .095, J['hand'][1] + .03, nt=80, nh=40, blur=(1, 2))
        y = J['hand'][1] - .078
        K.panel(HS, -.95, .95, y - .012, y + .016, .001, .008, 'goggle', 'hand' + S, r=.006, cr=.008, nx=12, ny=3, ang=True, ths=lambda U, W_: .62 + .38 * np.abs(np.sin(U * PI * 4)), name='knuck', mat='plastic')
        K.panel(HS, -.6, .6, y + .024, y + .058, .001, .005, 'vest', 'hand' + S, r=.004, cr=.010, nx=6, ny=4, ang=True, name='backp', mat='canvas')
        # the glove's wrist goes up inside the sleeve, a little slimmer so it can not poke out when the wrist bends
        g = K.parts[-3]; assert g['name'] == 'glove'; gv = g['V']; k = (.10 * ss(-.004, .022, gv[:, 1] - J['hand'][1]))[:, None]; ax = hand[np.abs(hand[:, 1] - J['hand'][1]) < .01].mean(0); gv[:, [0, 2]] += (ax[[0, 2]] - gv[:, [0, 2]]) * k
        # the sleeve's cuff: a turned hem that closes round the wrist; it hangs on the sleeve, so it stays with it
        A = ARM[s]; sv = SL[0]; m = (sv[:, 0] * s > J['arm'][0] - .01) & (sv[:, 1] < J['elbow'][1]); hem = np.percentile(sv[m][:, 1], 1.0); n = 36; th = np.linspace(0, PI * 2, n, endpoint=False)
        R0 = A.p(th, np.full(n, max(hem + .016, J['hand'][1] + .022)), 0.0); c = R0.mean(0); d = R0 - c; d[:, 1] = 0; r = np.linalg.norm(d, axis=1); d /= r[:, None]
        for _ in range(4): r = .5 * r + .25 * (np.roll(r, 1) + np.roll(r, -1))
        r = np.minimum(r, np.median(r) * 1.12); P = []; wr = .030 if not heavy else .033
        for dy, off, q in ((.010, None, -1), (.002, None, .35), (-.004, -.0015, 1), (-.004, .0025, 1), (-.001, .0052, 1), (.022, .0058, 1), (.027, .0045, 1), (.029, -.002, 1)):
            rr = np.full(n, .002) if q < 0 else wr + (r - wr) * q if off is None else r + off; P.append(np.stack([c[0] + d[:, 0] * rr, np.full(n, hem + dy), c[2] + d[:, 2] * rr], 1))
        F = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(P) - 1) for j in range(n)]; P = np.concatenate(P)
        t = np.array(F[4 * n]); nn = np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]])
        if nn @ (P[t].mean(0) - c) < 0: F = [f[::-1] for f in F]
        K.add(P, F, 'cloth', 'elbow' + S, name='cuff', mat='cloth')
def head(B, K, HD, HS, HC, key):
    heavy, scout = key == 'heavy', key == 'scout'
    el = lambda y, r=.10: math.asin(max(-1, min(1, (y - HC[1]) / r)))
    for e in B['eye']: K.ell(np.array(e) + [0, 0, -.0008], (.0128, .0128, .0128), 'skin', 'head', nu=20, nv=14, name='eye', mat='eye', rot=Rx(PI / 2))
    if scout:   # boonie hat
        off = .012; dome(K, HS, lambda t: .06 + .03 * math.cos(t), off, lambda t, k: .006 * math.exp(-((k - .55) / .2) ** 2) - .004 * k, 'helm', 'hat', nt=40, nk=10, mat='canvas')
        n = 48; rows = 5; V = []; 
        for i in range(rows + 1):
            q = i / rows
            for j in range(n):
                t = j / n * 2 * PI; p = HS.p(t, .06 + .03 * math.cos(t), off + .001); d = np.array([math.sin(t), 0, math.cos(t)]); w = .062 + .012 * math.cos(2 * t); wob = .012 * math.sin(3 * t + 1) + .009 * math.sin(5 * t); V.append(p + d * w * q + np.array([0, -.012 * q - .016 * q * q + wob * q * q + .030 * q * q * abs(math.sin(t)) ** 3, 0]))
        F = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(rows) for j in range(n)]; Vb = [v - np.array([0, .004, 0]) for v in V]; m = len(V); F2 = [[a + m for a in f][::-1] for f in F]; e = [[rows * n + j, rows * n + (j + 1) % n, rows * n + (j + 1) % n + m, rows * n + j + m] for j in range(n)]
        K.add(np.array(V + Vb), [f for f in F] + F2 + e, 'helm', 'head', name='hat', mat='canvas')
        K.panel(HS, 0, PI * 2, .11, .27, off + .001, .003, 'vest', 'head', r=.002, nx=36, ny=2, ang=True, name='hat', mat='web')
        return
    off = .020 if not heavy else .026
    rim = (lambda t: -.02 + .13 * math.cos(t) + (.17 * math.exp(-((abs(math.remainder(t, 2 * PI)) - 1.75) / .42) ** 2) if not heavy else -.20 * math.exp(-((abs(math.remainder(t, 2 * PI)) - 1.75) / .55) ** 2)) - (.32 if not heavy else .36) * float(ss(2.1, 2.8, abs(math.remainder(t, 2 * PI)))))
    dome(K, HS, rim, off, lambda t, k: .0045 * math.exp(-(k / .10) ** 2) * 0, 'helm', 'helmet', nt=48, nk=14, mat='shell', lip=.012)
    # cover seams, rails, shroud, counterweight, edge band
    for s in (-1, 1):
        if not heavy:
            K.panel(HS, s * 1.05, s * 2.15, rim(1.6) + .02, rim(1.6) + .22, off, .008, 'goggle', 'head', r=.004, cr=.02, nx=8, ny=3, ang=True, name='helmet', mat='plastic')
            for i in range(5): K.panel(HS, s * (1.18 + i * .19), s * (1.27 + i * .19), rim(1.6) + .07, rim(1.6) + .16, off + .0075, .0025, 'goggle', 'head', r=.0015, nx=2, ny=2, ang=True, hi=True, name='helmet', mat='plastic')
        # headset cup under the helmet + band to it
        ear = np.array([s * .088, 1.762, -.010]); 
        if not heavy: K.ell(ear, (.020, .037, .030), 'vest', 'head', nu=16, nv=10, rot=None, name='ear', mat='plastic'); K.ell(ear + [s * .012, 0, 0], (.012, .026, .020), 'goggle', 'head', nu=14, nv=8, name='ear', mat='plastic')
        # chin straps
        K.ribbon(HD, [(s * 1.30, rim(1.3) + .03), (s * 1.02, -.42), (s * .62, -.86), (s * .22, -1.02), (0, -1.03)], .013, .0022, 'goggle', 'head', base=.0025, n=22, name='chin', mat='web')
        K.ribbon(HD, [(s * 2.05, rim(2.0) + .02), (s * 1.45, -.42), (s * 1.02, -.62)], .012, .002, 'goggle', 'head', base=.0028, n=12, name='chin', mat='web')
    K.panel(HS, -.21, .21, rim(0) + .10, rim(0) + .40, off, .007, 'goggle', 'head', r=.004, cr=.012, nx=5, ny=4, ang=True, name='helmet', mat='plastic')
    q = HS.p(0., rim(0) + .24, off + .012); K.box(q, (.022, .026, .014), 'gun', 'head', r=.003, rot=Rx(-.35), name='helmet', mat='metal')
    K.panel(HS, PI - .40, PI + .40, -.02, .30, off, .022, 'helm', 'head', r=.010, cr=.02, nx=7, ny=5, ang=True, name='helmet', mat='canvas')
    for a, b in ((.55, 1.25), (1.9, 2.7), (-1.25, -.55), (-2.7, -1.9)): K.panel(HS, a, b, .62, .88, off, .0018, 'goggle', 'head', r=.001, nx=5, ny=3, ang=True, hi=True, name='helmet', mat='velcro')
    if heavy:   # goggles parked on the front of the helmet
        K.panel(HS, -.85, .85, .30, .62, off + .002, .026, 'goggle', 'head', r=.012, cr=.02, nx=12, ny=5, ang=True, name='helmet', mat='plastic'); K.panel(HS, -.72, .72, .35, .57, off + .027, .004, 'gun', 'head', r=.004, cr=.012, nx=12, ny=4, ang=True, name='helmet', mat='glass')
        K.panel(HS, .8, PI * 2 - .8, .40, .52, off + .001, .004, 'goggle', 'head', r=.002, nx=30, ny=1, ang=True, name='helmet', mat='web')
def dome(K, S, rim, off, bump, cell, name, nt=48, nk=12, mat='', lip=0):
    V = []; F = []; ks = np.linspace(0, 1, nk + 1) ** .9
    rows = []
    if lip:   # turn the edge under so the shell looks thick
        rows += [(0.0, -lip), (0.0, -lip * .3)]
    rows += [(k, 0.0) for k in ks[:-1]]
    for k, dz in rows:
        for j in range(nt): t = j / nt * 2 * PI; e = rim(t); h = e + (PI / 2 - e) * k; V.append(S.p(t, h, off + dz + bump(t, k)))
    m = len(rows); V.append(S.p(0., PI / 2, off + bump(0, 1)))
    F = [[i * nt + j, i * nt + (j + 1) % nt, (i + 1) * nt + (j + 1) % nt, (i + 1) * nt + j] for i in range(m - 1) for j in range(nt)] + [[(m - 1) * nt + j, (m - 1) * nt + (j + 1) % nt, m * nt] for j in range(nt)]
    return K.add(np.array(V), F, cell, 'head', name=name, mat=mat)

def extras(HD, HS, HC):
    """things worn on the head by choice, fitted to this head: hats (instead of the helmet), beards, masks, paint, scars"""
    X = {}; rs = np.random.RandomState(3)
    def kit(n): X[n] = Kit(); return X[n]
    wrap = lambda t: math.remainder(t, 2 * PI)
    k = kit('hat1')   # beanie with a rolled cuff
    low = lambda t: .02 + .10 * math.cos(t) - .30 * float(ss(1.2, 2.6, abs(wrap(t)))); dome(k, HS, low, .008, lambda t, q: .010 * math.exp(-((q - .95) / .2) ** 2) + .0012 * math.sin(t * 46) * (1 - q), 'm', 'h', nt=92, nk=12)
    n = 92; V = []; 
    for q in range(7):
        for j in range(n): t = j / n * 2 * PI; a = q / 6; V.append(HS.p(t, low(t) + .30 * a - .01, .008 + .008 * math.sin(PI * min(max(a, .0), 1)) ** .5 + .0014 * math.sin(t * 46)))
    k.add(V, [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(6) for j in range(n)], 'd', 'head')
    k = kit('hat2')   # cap
    lowc = lambda t: .10 + .02 * math.cos(t) - .20 * float(ss(1.4, 2.8, abs(wrap(t)))); dome(k, HS, lowc, .007, lambda t, q: .004 * math.sin(PI * min(1, q * 1.4)) + .0009 * (abs(math.sin(t * 3)) < .06), 'm', 'h', nt=72, nk=10)
    V = []; n = 20; m = 7
    for lay in (0, 1):
        for i in range(m + 1):
            for j in range(n + 1):
                a = (j / n - .5) * 2.1; q = i / m; p = HS.p(a, lowc(a) + .02, .006); d = np.array([math.sin(a) * .35, 0, 1.0]); V.append(p + d * .075 * q * math.cos(a * .62) + np.array([0, -.004 - .014 * q - .018 * (a / 1.05) ** 2 * q - .003 * lay, 0]))
    w = n + 1; o = (m + 1) * w; F = [[i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j][::-1] for i in range(m) for j in range(n)]; F += [[a + o for a in f][::-1] for f in F]; k.add(V, F, 'm', 'head'); k.ell(HS.p(0, PI / 2, .010), (.007, .004, .007), 'd', 'head', nu=10, nv=6); k.tube([HS.p(a, lowc(a) + .012, .0075) for a in np.linspace(-1.12, 1.12, 24)], .005, 'd', 'head', k=6)
    k = kit('hat3')   # hood
    V = []; nt, nk = 60, 16; sk = np.array([HS.p(np.linspace(0, 2 * PI, 120), np.full(120, h)) for h in np.linspace(-.75, 1.5, 40)]).reshape(-1, 3)
    for i in range(nk + 1):
        a = i / nk   # from the face opening to the back: each ring keeps clear of the skull (and the ears) at its own depth
        z = .050 - .170 * a; near = sk[np.abs(sk[:, 2] - z) < .012]; c = np.array([0, 1.785, z])
        for j in range(nt + 1):
            b = (j / nt - .5) * 2 * PI * .80; R = np.array([math.sin(b), math.cos(b)]); rr = (.090 + .012 * math.sin(PI * a)) * (1 - .93 * a ** 7)
            if len(near): e = near[:, :2] - c[:2]; q = e @ R; o_ = np.abs(e @ np.array([-R[1], R[0]])); m_ = (q > 0) & (o_ < .02); rr = max(rr, (q[m_].max() if m_.any() else 0) / (1.18 if R[1] > 0 else 1.1) + .010)
            rr += .003 * math.sin(b * 5 + a * 4); y = R[1] * rr * 1.18; V.append(c + np.array([R[0] * rr * (1.0 + .10 * (y < 0)), y - (.055 * a if y < 0 else 0), -.018 * math.cos(b) * (1 - a) * -1]))
    V = np.array(V).reshape(nk + 1, nt + 1, 3)
    for _ in range(3): V[1:-1, 1:-1] = (.4 * V[1:-1, 1:-1] + .15 * (V[:-2, 1:-1] + V[2:, 1:-1] + V[1:-1, :-2] + V[1:-1, 2:]))
    V = V.reshape(-1, 3)
    w = nt + 1; k.add(V, [[i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j] for i in range(nk) for j in range(nt)], 'm', 'head'); k.tube(V[:w], .0055, 'd', 'head', k=6)
    k = kit('hat4')   # bandana tied at the back
    lowb = lambda t: .09 + .04 * math.cos(t) - .30 * float(ss(1.2, 2.8, abs(wrap(t)))); dome(k, HS, lowb, .0045, lambda t, q: .0018 * math.sin(q * 26 + 3 * math.cos(t)) * abs(math.sin(t / 2)), 'm', 'h', nt=72, nk=14)
    q = HS.p(PI, -.16, .012); k.ell(q, (.020, .014, .012), 'd', 'head', nu=12, nv=8)
    for s, a in ((-1, .35), (1, .6)): k.box(q + [s * .016, -.045, -.006], (.030, .085, .004), 'm', 'head', r=.0015, rot=Rz(s * a) @ Rx(.15))
    # hair on the face: shells over the jaw, thick in the middle and thinning to nothing; 'a' = how opaque
    def shell(name, mask, off, t0, t1, h0, h1, nt=44, nh=24, jit=.0, k=None):
        k = k or kit(name); T, Hh = np.meshgrid(np.linspace(t0, t1, nt + 1), np.linspace(h0, h1, nh + 1)); M = np.clip(np.vectorize(mask)(T, Hh), 0, 1); P = HD.p(T, Hh, M * off + .0006 + (rs.rand(*T.shape) * jit * M)); w = nt + 1
        F = [[i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j] for i in range(nh) for j in range(nt)]; Mf = M.ravel(); F = [f for f in F if Mf[f].max() > .02]; q = k.add(P.reshape(-1, 3), F, 'm', 'head'); q['a'] = Mf; return k
    mouth = math.asin((1.7000 - HC[1]) / .11)
    jtop = lambda t: -.70 + .55 * float(ss(.62, 1.36, abs(t)))
    jaw = lambda t, h: float(ss(1.45, 1.30, abs(t)) * ss(jtop(t) + .05, jtop(t) - .12, h) * ss(-1.33, -1.18, h)) * (1 - .97 * math.exp(-((t / .27) ** 4 + ((h + .775) / .085) ** 4)))
    must = lambda t, h: math.exp(-(t / .30) ** 6) * math.exp(-((h + .690 + .10 * abs(t)) / .040) ** 4)
    shell('stub', lambda t, h: max(jaw(t, h) * ss(1.45, .9, abs(t)), must(t, h)), .0011, -1.5, 1.5, -1.35, -.05, nt=60, nh=36)
    shell('beard', lambda t, h: max(jaw(t, h), must(t, h)), .011, -1.45, 1.45, -1.35, -.05, nt=80, nh=48, jit=.004)
    shell('must', lambda t, h: must(t, h), .0055, -.5, .5, -.85, -.45, nt=36, nh=18, jit=.002)
    shell('goat', lambda t, h: max(math.exp(-(t / .33) ** 6) * float(ss(-.84, -.92, h) * ss(-1.33, -1.2, h)), .9 * math.exp(-((abs(t) - .30) / .07) ** 4) * float(ss(-.70, -.76, h) * ss(-1.0, -.9, h))), .012, -.6, .6, -1.35, -.5, nt=40, nh=40, jit=.004)
    # masks
    def cover(name, h1, h0, off, flare, k=None):
        k = kit(name); nt, nh = 72, 12; V = []
        for i in range(nh + 1):
            q = i / nh
            for j in range(nt):
                t = j / nt * 2 * PI; top = h1(t); h = top + (h0 - top) * q; V.append(HS.p(t, h, off + flare * q + .0015 * math.sin(t * 9 + q * 5) * q) if False else HD.p(t, h, off + flare * q + .0018 * math.sin(t * 9 + q * 5) * q))
        k.add(V, [[(i + 1) * nt + j, (i + 1) * nt + (j + 1) % nt, i * nt + (j + 1) % nt, i * nt + j] for i in range(nh) for j in range(nt)], 'm', 'head'); return k
    top = lambda t: -.45 + .10 * math.sin(min(abs(wrap(t)), PI / 2)) - .05 * float(ss(1.6, 3.0, abs(wrap(t))))
    k = cover('mask1', top, -1.0, .006, .008); k.ell(HD.p(PI, -.40, .012), (.020, .013, .012), 'd', 'head', nu=12, nv=8)
    k.panel(HD, -.62, .62, -1.25, -.98, .012, .004, 'm', 'head', r=.002, nx=12, ny=5, ang=True)
    cover('mask2', top, -1.2, .0055, .005)
    # paint and scars lie on the skin
    lay = lambda name, L: [kit(name)] + [shell(name, m, .0004, *b, k=X[name]) for m, b in L]
    st = lambda tc, hc, tl, hl, rot: (lambda t, h: float(math.exp(-(((t - tc) * math.cos(rot) + (h - hc) * math.sin(rot)) / tl) ** 6 - ((-(t - tc) * math.sin(rot) + (h - hc) * math.cos(rot)) / hl) ** 6)))
    bb = lambda tc, hc, w=.42: (tc - w, tc + w, hc - w * .8, hc + w * .8, 22, 18)
    lay('paint1', [(st(s * .62, -.50, .22, .045, s * .5), bb(s * .62, -.50)) for s in (-1, 1)] + [(st(s * .60, -.66, .19, .04, s * .5), bb(s * .60, -.66)) for s in (-1, 1)] + [(st(0, .02, .42, .045, 0), bb(0, .02, .5))])
    lay('paint2', [(st(s * .36, -.475, .17, .055, s * -.12), bb(s * .36, -.475, .3)) for s in (-1, 1)])
    lay('paint3', [(st(s * a, -.58, .022, .20, 0), bb(s * a, -.58, .3)) for s in (-1, 1) for a in (.52, .66)])
    lay('scarC', [(st(.62, -.56, .012, .16, .35), bb(.62, -.56, .28))]); lay('scarB', [(st(-.36, -.17, .012, .13, -.25), bb(-.36, -.17, .28))])
    return X
