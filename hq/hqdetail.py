# ASHFALL HQ2 detail pass (1.2.194): runs in Gun.save() when HQ2 is on, after the gun is built.
# Each DETAIL[id](g) adds parts or cuts real openings (ports, slots, flutes, vents) into what is there.
# Coordinates are game coords (x right, y up, -z muzzle). g.find(mat, point) picks the piece to cut.
import math

def _find(g, m, p, part='body'):
    best, bv = None, 1e9
    x, y, z = p
    for o in g.col.objects:
        nm = o.name.split('__')
        if len(nm) < 3 or nm[0] != part or (m and nm[1] != m): continue
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        xs = [v.x for v in bb]; ys = [v.z for v in bb]; zs = [-v.y for v in bb]
        if min(xs) - 1e-4 <= x <= max(xs) + 1e-4 and min(ys) - 1e-4 <= y <= max(ys) + 1e-4 and min(zs) - 1e-4 <= z <= max(zs) + 1e-4:
            vol = (max(xs) - min(xs)) * (max(ys) - min(ys)) * (max(zs) - min(zs))
            if vol < bv: best, bv = o, vol
    return best
Gun.find = _find

def cut_into(g, m, p, fn, part='body'):
    o = g.find(m, p, part)
    if o is None: print('HQ2 detail: nothing at', m, p); return None
    return g.slots(o, fn)

def round_z(g, z0, y, r, L, x=0.0, tip='steel', case='brass'):
    """a cartridge lying along z: case head at z0, bullet toward -z"""
    cl = L * 0.68
    g.lathe(case, [(z0 + 0.0008, r * 0.92), (z0, r), (z0 - cl * 0.82, r * 0.97), (z0 - cl * 0.9, r * 0.74), (z0 - cl, r * 0.66)], x=x, y=y, seg=16)
    g.lathe(tip, [(z0 - cl, r * 0.66), (z0 - cl - (L - cl) * 0.5, r * 0.58), (z0 - L * 0.97, r * 0.22), (z0 - L, 0.0002)], x=x, y=y, seg=14)
def round_x(g, x0, y, z, r, L, tip='steel', case='brass'):
    """a cartridge lying across x (P90 magazine), head at x0 pointing to +x"""
    cl = L * 0.6
    g.xcyl(case, r, cl, (x0 + cl / 2, y, z), 14)
    g.xcyl(tip, r * 0.7, (L - cl) * 0.6, (x0 + cl + (L - cl) * 0.3, y, z), 12)
    g.xcyl(tip, r * 0.4, (L - cl) * 0.4, (x0 + cl + (L - cl) * 0.8, y, z), 10)
def mag_top(g, py, pz, r=0.0045, L=0.057, lips=0.0085, w=0.0028, x=0.0, m='metal', fwd=0.024):
    """feed lips + the top round showing (inside the current 'mag' part)"""
    for sx in (-1, 1): g.prof(m, [(pz + fwd, py), (pz - fwd + 0.002, py), (pz - fwd + 0.006, py + r * 0.9), (pz + fwd - 0.004, py + r * 0.9)], w, x=x + sx * lips, bevel=0.0006)
    round_z(g, pz + fwd + 0.003, py + r * 0.95, r, L, x=x)
def flutes(g, target, z0, z1, y, r, n=6, w=0.0026, depth=0.0016, x=0.0):
    def f(g):
        for k in range(n):
            a = k / n * math.tau + math.pi / n
            g.box('poly', (w, depth * 2, z0 - z1), (x + math.cos(a) * r, y + math.sin(a) * r, (z0 + z1) / 2), 0, rz=a - math.pi / 2)
    return g.slots(target, f)
def holes_ring(g, target, z, y, r, n=8, hr=0.002, x=0.0, depth=0.01):
    def f(g):
        for k in range(n):
            a = k / n * math.tau
            g.box('poly', (hr * 2, depth, hr * 2), (x + math.cos(a) * r, y + math.sin(a) * r, z), 0, rz=a - math.pi / 2)
    return g.slots(target, f)
def pins(g, pts, xh, r=0.0022, m='steel'):
    for y, z in pts:
        for sx in (-1, 1): g.xcyl(m, r, 0.0012, (sx * xh, y, z), 14)
def screws(g, pts, xh, r=0.0021):
    for y, z in pts:
        for sx in (-1, 1): g.screw(sx * xh, y, z, r)
def knurl_ring(g, target, z, y, r, n=24, x=0.0, L=0.006):
    def f(g):
        for k in range(n):
            a = k / n * math.tau
            g.box('poly', (0.0008, 0.0012, L), (x + math.cos(a) * r, y + math.sin(a) * r, z), 0, rz=a)
    return g.slots(target, f)

DETAIL = {}
def D(*ids):
    def w(fn):
        for i in ids: DETAIL[i] = fn
        return fn
    return w

# ---------------------------------------------------------------- ARs (shared parts already detailed)
@D('gale', 'striker', 'sentinel')
def _ar(g):
    pass

# ---------------------------------------------------------------- AS VAL: drilled suppressor, port, top round
@D('spectre')
def _val(g):
    def vents(g):
        for i in range(7):
            for k in range(10):
                a = k / 10 * math.tau + (i % 2) * 0.31
                g.box('poly', (0.0034, 0.008, 0.0034), (math.cos(a) * 0.0235, BORE + math.sin(a) * 0.0235, -0.225 - i * 0.034), 0, rz=a - math.pi / 2)
    cut_into(g, 'metal', (0, BORE + 0.02, -0.3), vents)
    cut_into(g, 'metal', (0.011, 0.0, -0.05), lambda g: g.box('poly', (0.006, 0.012, 0.05), (0.0118, 0.012, -0.05), 0))
    pins(g, [(-0.022, -0.155), (-0.022, 0.06), (-0.006, -0.12)], 0.0122, 0.002)
    g.use('mag'); mag_top(g, -0.028, -0.105, r=0.0052, L=0.056); g.use('body')
    g.lathe('steel', [(-0.487, 0.0075), (-0.49, 0.0075)], y=BORE, seg=18)

# ---------------------------------------------------------------- AUG: rounds stacked inside the clear magazine, cut flash hider
@D('talon')
def _aug(g):
    g.use('mag')
    py, pz = -0.06, 0.04
    for i in range(9):
        yy = py - 0.004 - i * 0.0105; off = 0.0042 * (1 if i % 2 else -1)
        round_z(g, pz + 0.026 - i * 0.0006, yy, 0.0044, 0.056, x=off)
    for sx in (-1, 1): g.prof('poly', [(pz + 0.026, py + 0.004), (pz - 0.024, py + 0.004), (pz - 0.02, py + 0.008), (pz + 0.022, py + 0.008)], 0.0025, x=sx * 0.0088, bevel=0.0005)
    g.use('body')
    fh = g.find('metal', (0, BORE + 0.0112, -0.495))
    if fh:
        def f(g):
            g.lathe('poly', [(-0.52, 0.0068), (-0.47, 0.0068)], y=BORE, seg=18)
            for k in range(4): g.box('poly', (0.0032, 0.008, 0.026), (math.cos(k * 1.57 + 0.4) * 0.011, BORE + math.sin(k * 1.57 + 0.4) * 0.011, -0.5), 0, rz=k * 1.57 + 0.4 - math.pi / 2)
        g.slots(fh, f)
    screws(g, [(0.03, -0.18), (0.03, 0.06)], 0.0145, 0.0018)
    pins(g, [(-0.06, -0.06), (-0.1, -0.15)], 0.0152, 0.0026)

# ---------------------------------------------------------------- SCAR-H
@D('vanguard')
def _scar(g):
    fh = g.find('metal', (0, BORE + 0.0134, -0.59))
    if fh:
        def f(g):
            g.lathe('poly', [(-0.625, 0.0078), (-0.56, 0.0078)], y=BORE, seg=18)
            for k in range(3): g.box('poly', (0.0036, 0.008, 0.032), (math.cos(k * 2.1 + 0.5) * 0.013, BORE + math.sin(k * 2.1 + 0.5) * 0.013, -0.6), 0, rz=k * 2.1 + 0.5 - math.pi / 2)
        g.slots(fh, f)
    cut_into(g, 'tan', (0.016, 0.01, -0.08), lambda g: g.box('poly', (0.006, 0.014, 0.05), (0.0172, 0.01, -0.06), 0))
    g.prof('steel', [(-0.035, 0.004), (-0.085, 0.004), (-0.085, 0.016), (-0.035, 0.016)], 0.002, x=0.0158, bevel=0.0003)   # bolt in the port
    screws(g, [(0.01, -0.2), (0.01, -0.33), (0.02, 0.03)], 0.0172, 0.002)
    pins(g, [(-0.012, -0.13), (-0.012, 0.045), (-0.02, -0.022)], 0.0152, 0.0026)
    g.use('mag'); mag_top(g, -0.042, -0.097, r=0.0056, L=0.071, lips=0.0098, m='steel', fwd=0.03); g.use('body')
    g.xcyl('steel', 0.004, 0.003, (-0.016, 0.006, 0.255), 18)

# ---------------------------------------------------------------- MK14 chassis: real pockets
@D('arbiter')
def _mk14(g):
    ch = g.find('metal', (0, 0.0, -0.3))
    if ch:
        def f(g):
            for i in range(6):
                for sx in (-1, 1): g.prof('poly', fillet([(-0.181 - i * 0.04, -0.008), (-0.199 - i * 0.04, -0.008), (-0.199 - i * 0.04, -0.016), (-0.181 - i * 0.04, -0.016)], 0.0025, 2), 0.008, x=sx * 0.018)
        g.slots(ch, f)
    fh = g.find('metal', (0, BORE + 0.0134, -0.67))
    if fh:
        def f2(g):
            g.lathe('poly', [(-0.71, 0.0078), (-0.64, 0.0078)], y=BORE, seg=18)
            for k in range(4): g.box('poly', (0.0036, 0.008, 0.04), (math.cos(k * 1.57 + 0.8) * 0.0135, BORE + math.sin(k * 1.57 + 0.8) * 0.0135, -0.68), 0, rz=k * 1.57 + 0.8 - math.pi / 2)
        g.slots(fh, f2)
    screws(g, [(0.0, -0.05), (0.0, 0.04), (-0.02, -0.15), (-0.016, -0.38)], 0.0182, 0.0022)
    g.use('mag'); mag_top(g, -0.03, -0.11, r=0.0058, L=0.071, lips=0.0098, m='steel', fwd=0.03); g.use('body')

# ---------------------------------------------------------------- MP5 family
@D('viper', 'whisper')
def _mp5(g):
    sd = g.id == 'whisper'
    cut_into(g, 'metal', (0.012, 0.01, -0.05), lambda g: g.box('poly', (0.006, 0.012, 0.042), (0.0132, 0.01, -0.06), 0))
    g.prof('steel', [(-0.04, 0.005), (-0.08, 0.005), (-0.08, 0.015), (-0.04, 0.015)], 0.002, x=0.0118, bevel=0.0003)
    pins(g, [(0.0, 0.03), (-0.012, -0.05), (0.012, -0.17)], 0.0138, 0.0026)
    # receiver stamping: raised ribs along the sides
    for sx in (-1, 1): g.prism('metal', [(-0.0012, -0.003), (0.0012, -0.003), (0.0012, 0.003), (-0.0012, 0.003)], -0.19, 0.05, 0.0006, x=sx * 0.0133, y=0.019)
    if sd:
        def holes(g):
            for i in range(6):
                for k in range(8):
                    a = k / 8 * math.tau
                    g.box('poly', (0.003, 0.008, 0.003), (math.cos(a) * 0.021, BORE + math.sin(a) * 0.021, -0.25 - i * 0.025), 0, rz=a - math.pi / 2)
        cut_into(g, 'metal', (0, BORE + 0.02, -0.4), holes)
    else:
        bl = g.find('metal', (0, BORE, -0.36))
        g.lathe('steel', [(-0.355, 0.0095), (-0.375, 0.0095)], y=BORE, seg=18)
    g.use('mag'); mag_top(g, -0.028, -0.1, r=0.0045, L=0.03, lips=0.0082, fwd=0.016); g.use('body')
    g.ycyl('steel', 0.004, 0.006, (-0.016, 0.002, 0.03), 14)   # selector axle

# ---------------------------------------------------------------- MAC-10
@D('wasp')
def _mac(g):
    cut_into(g, 'grey', (0, 0.034, -0.05), lambda g: g.box('poly', (0.004, 0.008, 0.19), (0, 0.034, -0.05), 0))
    screws(g, [(0.02, 0.04), (0.02, -0.16), (-0.016, -0.16), (-0.016, 0.04)], 0.0172, 0.0022)
    screws(g, [(-0.06, -0.04), (-0.1, -0.044)], 0.0152, 0.002)
    g.prof('steel', [(-0.05, 0.004), (-0.12, 0.004), (-0.12, 0.018), (-0.05, 0.018)], 0.0016, x=0.0172, bevel=0.0003)
    bl = g.find('steel', (0, BORE + 0.004, -0.23))
    if bl:
        def thr(g):
            for i in range(10): g.lathe('poly', [(-0.214 - i * 0.0035, 0.0132), (-0.2155 - i * 0.0035, 0.0132), (-0.2155 - i * 0.0035, 0.0112), (-0.214 - i * 0.0035, 0.0112)], y=BORE + 0.004, seg=18) if False else g.box('poly', (0.03, 0.0016, 0.0016), (0, BORE + 0.004 + 0.0118, -0.215 - i * 0.0035), 0)
        g.slots(bl, thr)

# ---------------------------------------------------------------- P90: rows of rounds across the clear top magazine
@D('kestrel')
def _p90(g):
    for o in list(g.col.objects):
        if o.name.startswith('mag__brass'): bpy.data.objects.remove(o, do_unlink=True)
    g.use('mag')
    for row in range(2):
        for i in range(18):
            z = 0.035 - i * 0.0108
            round_x(g, -0.017 + row * 0.0, 0.0365 + row * 0.0065, z + row * 0.0054, 0.0028, 0.03)
    g.use('body')
    g.prof('steel', [(0.04, 0.006), (0.04, -0.008), (0.03, -0.012), (0.03, 0.006)], 0.006, x=0.026, bevel=0.0006)   # charging handle
    screws(g, [(-0.02, 0.1), (-0.07, 0.18)], 0.0262, 0.0024)
    cut_into(g, 'tan', (0, -0.08, 0.06), lambda g: g.box('poly', (0.006, 0.002, 0.03), (0, -0.098, 0.1), 0) if False else g.box('poly', (0.054, 0.0035, 0.004), (0, -0.07, 0.19), 0))

# ---------------------------------------------------------------- UMP / MP7
@D('bulwark')
def _ump(g):
    cut_into(g, 'poly', (0.016, 0.01, -0.05), lambda g: g.box('poly', (0.006, 0.014, 0.05), (0.0172, 0.01, -0.05), 0))
    g.prof('steel', [(-0.025, 0.004), (-0.075, 0.004), (-0.075, 0.016), (-0.025, 0.016)], 0.002, x=0.0158, bevel=0.0003)
    pins(g, [(0.0, 0.04), (-0.016, -0.05), (0.0, -0.2)], 0.0172, 0.0026)
    for i in range(5):
        for sx in (-1, 1): g.box('poly', (0.0014, 0.012, 0.004), (sx * 0.0175, -0.006, -0.15 - i * 0.012), 0.0004)   # grip ribs on the forend
    g.use('mag'); mag_top(g, -0.022, -0.1, r=0.0055, L=0.032, lips=0.0105, m='poly', fwd=0.017); g.use('body')
@D('hornet')
def _mp7(g):
    cut_into(g, 'poly', (0.015, 0.012, -0.05), lambda g: g.box('poly', (0.006, 0.012, 0.04), (0.0162, 0.012, -0.05), 0))
    pins(g, [(0.0, 0.03), (-0.01, -0.1), (0.016, -0.15)], 0.0162, 0.0024)
    for i in range(6):
        for sx in (-1, 1): g.box('poly', (0.0012, 0.014, 0.003), (sx * 0.0142, -0.07, -0.025 - i * 0.008), 0.0003)
    g.use('mag'); mag_top(g, -0.118, -0.044, r=0.0034, L=0.034, lips=0.0075, m='poly', fwd=0.017); g.use('body')

# ---------------------------------------------------------------- SAWs: drilled shroud, cut flash hider, a real belt
@D('anvil', 'titan')
def _saw(g):
    big = g.id == 'titan'; s = 1.15 if big else 1.0
    L = 0.62 if big else 0.52
    for o in list(g.col.objects):
        if o.name.startswith('mag__brass'): bpy.data.objects.remove(o, do_unlink=True)
    sh = g.find('metal', (0, BORE + 0.03, -0.3))
    if sh:
        def holes(g):
            for i in range(6):
                for sx in (-1, 0, 1): g.ycyl('poly', 0.0032, 0.03, (sx * 0.0075, BORE + 0.03, -0.235 - i * 0.03), 14)
        g.slots(sh, holes)
    fh = g.find('metal', (0, BORE + 0.0125, -L - 0.025))
    if fh:
        def f(g):
            g.lathe('poly', [(-L - 0.055, 0.0072), (-L + 0.004, 0.0072)], y=BORE, seg=18)
            for k in range(4): g.box('poly', (0.0034, 0.008, 0.034), (math.cos(k * 1.57 + 0.6) * 0.0125, BORE + math.sin(k * 1.57 + 0.6) * 0.0125, -L - 0.03), 0, rz=k * 1.57 + 0.6 - math.pi / 2)
        g.slots(fh, f)
    # belt of linked rounds from the box up into the feed tray
    g.use('mag')
    py, pz = -0.036 * s, -0.11
    for i in range(6):
        t = i / 5; y = py + 0.004 + t * 0.03; xx = 0.01 + t * 0.012
        round_z(g, pz + 0.028, y, 0.0045, 0.057, x=xx - 0.018 + i * 0.0)
        g.prof('steel', [(pz + 0.022, y - 0.005), (pz + 0.012, y - 0.005), (pz + 0.012, y + 0.005), (pz + 0.022, y + 0.005)], 0.0016, x=xx - 0.018 - 0.0048, bevel=0.0003)
    g.use('body')
    pins(g, [(-0.02, -0.15), (-0.02, 0.05), (0.02, 0.06)], 0.0222 * s, 0.003)
    g.lathe('steel', [(-0.2, 0.0145 * s), (-0.218, 0.0145 * s)], y=BORE, seg=24)      # barrel lock collar
    knurl_ring(g, g.find('steel', (0, BORE + 0.0145 * s, -0.21)), -0.209, BORE, 0.0145 * s, 30, L=0.016)

# ---------------------------------------------------------------- RPK: AK receiver details
@D('hailstorm')
def _rpk(g):
    def akcuts(g):
        g.box('poly', (0.006, 0.012, 0.058), (0.0118, 0.009, -0.058), 0)
        for sx in (-1, 1): g.xcyl('poly', 0.0065, 0.0026, (sx * 0.0118, -0.014, -0.105), 20)
    cut_into(g, 'metal', (0.0, -0.01, -0.1), akcuts)
    g.prof('steel', [(-0.04, 0.003), (0.02, 0.003), (0.02, 0.014), (-0.04, 0.014)], 0.0016, x=0.0128, bevel=0.0003)
    for z in (-0.125, -0.115):
        for sx in (-1, 1): g.xcyl('steel', 0.0021, 0.0012, (sx * 0.0121, -0.004, z), 12)
    for i in range(4): g.box('metal', (0.0205, 0.0014, 0.004), (0, 0.0296, -0.11 + i * 0.05), 0.0004)
    g.xcyl('steel', 0.0028, 0.008, (0.017, 0.008, 0.0), 16)
    holes_ring(g, g.find('metal', (0, -0.124, -0.115), 'mag'), -0.115, -0.124, 0.07, 18, 0.0018, depth=0.004) if False else None

# ---------------------------------------------------------------- bolt guns: fluted barrels, real brake ports, bolt knobs
def _sniper_barrel(g, z0, z1, y=0.012):
    b = g.find('metal', (0, y, (z0 + z1) / 2))
    if b: flutes(g, b, z0, z1, y, 0.0095, 6, 0.0028, 0.0016)
@D('hawkeye')
def _awm(g):
    _sniper_barrel(g, -0.3, -0.62)
    br = g.find('metal', (0, BORE + 0.016, -0.76))
    if br:
        def f(g):
            g.lathe('poly', [(-0.815, 0.0085), (-0.715, 0.0085)], y=BORE, seg=18)
            for k in range(3): g.box('poly', (0.04, 0.009, 0.012), (0, BORE, -0.74 - k * 0.02), 0)
        g.slots(br, f)
    screws(g, [(-0.02, -0.1), (-0.02, 0.02), (-0.03, -0.3)], 0.0232, 0.0024)
    g.use('mag'); mag_top(g, -0.04, -0.06, r=0.0065, L=0.09, lips=0.011, fwd=0.03); g.use('body')
    g.xcyl('steel', 0.0045, 0.004, (-0.023, -0.01, 0.2), 18)
@D('wraith')
def _r700(g):
    _sniper_barrel(g, -0.25, -0.6)
    cut_into(g, 'metal', (0.014, 0.022, -0.05), lambda g: g.box('poly', (0.008, 0.012, 0.06), (0.0155, 0.022, -0.04), 0))
    screws(g, [(-0.02, -0.12), (-0.03, 0.05)], 0.0202, 0.0024)
    g.xcyl('steel', 0.0045, 0.004, (-0.021, -0.02, 0.22), 18); g.xcyl('steel', 0.0045, 0.004, (-0.021, -0.03, -0.35), 18)
@D('warden')
def _m82(g):
    up = g.find('grey', (0, 0.0, -0.2))
    if up:
        def f(g):
            for i in range(7):
                for sx in (-1, 1): g.prof('poly', fillet([(-0.121 - i * 0.03, 0.006), (-0.139 - i * 0.03, 0.006), (-0.139 - i * 0.03, -0.006), (-0.121 - i * 0.03, -0.006)], 0.003, 2), 0.01, x=sx * 0.025)
        g.slots(up, f)
    br = g.find('metal', (0, BORE + 0.02, -0.72))
    if br:
        def f2(g):
            g.lathe('poly', [(-0.765, 0.0095), (-0.685, 0.0095)], y=BORE, seg=18)
            for k in range(2): g.box('poly', (0.054, 0.03, 0.012), (0, BORE, -0.705 - k * 0.03), 0)
        g.slots(br, f2)
    _sniper_barrel(g, -0.42, -0.66)
    screws(g, [(0.02, 0.0), (0.02, -0.3), (-0.025, -0.05), (-0.025, -0.33)], 0.0252, 0.0028)
    g.use('mag'); mag_top(g, -0.036, -0.1, r=0.0085, L=0.13, lips=0.0145, fwd=0.04); g.use('body')

# ---------------------------------------------------------------- lever action / pumps / coach
@D('longhorn')
def _marlin(g):
    cut_into(g, 'steel', (0.011, 0.0, -0.09), lambda g: g.box('poly', (0.004, 0.012, 0.03), (0.0122, -0.008, -0.11), 0))
    g.prof('steel', [(-0.1, -0.003), (-0.13, -0.003), (-0.13, -0.013), (-0.1, -0.013)], 0.0014, x=0.0124, bevel=0.0002)   # gate spring cover
    cut_into(g, 'steel', (0.011, 0.02, -0.06), lambda g: g.box('poly', (0.004, 0.012, 0.05), (0.0122, 0.02, -0.06), 0))
    screws(g, [(0.0, 0.01), (0.012, -0.03), (-0.015, -0.15)], 0.0124, 0.002)
    g.lathe('steel', [(-0.555, 0.0092), (-0.562, 0.0092), (-0.564, 0.0075)], y=BORE - 0.018, seg=18)
    g.xcyl('steel', 0.0018, 0.03, (0, BORE - 0.006, -0.555), 10)
    g.lathe('steel', [(-0.19, 0.0125), (-0.198, 0.0125)], y=BORE + 0.004, seg=20)
@D('breacher')
def _870(g):
    for o in list(g.col.objects):
        if o.name.startswith('body__steel') and o.dimensions.x < 0.002 and o.dimensions.y > 0.05: bpy.data.objects.remove(o, do_unlink=True)
    cut_into(g, 'metal', (0.014, 0.006, -0.1), lambda g: g.box('poly', (0.008, 0.022, 0.058), (0.0152, 0.008, -0.1), 0))
    g.prof('steel', [(-0.075, -0.004), (-0.125, -0.004), (-0.125, 0.018), (-0.075, 0.018)], 0.002, x=0.0128, bevel=0.0003)   # bolt in the port
    cut_into(g, 'metal', (0, -0.028, -0.12), lambda g: g.box('poly', (0.02, 0.006, 0.07), (0, -0.03, -0.12), 0))      # loading port
    pins(g, [(-0.014, -0.06), (-0.014, 0.02)], 0.0152, 0.0024)
    g.lathe('steel', [(-0.6, 0.0112), (-0.612, 0.0112), (-0.614, 0.009)], y=BORE - 0.02, seg=18)
    g.ycyl('steel', 0.003, 0.004, (0.0152, 0.0, -0.18), 10) if False else None
@D('rampart')
def _m4sg(g):
    for o in list(g.col.objects):
        if o.name.startswith('body__steel') and o.dimensions.x < 0.002 and o.dimensions.y > 0.05: bpy.data.objects.remove(o, do_unlink=True)
    cut_into(g, 'metal', (0.015, 0.006, -0.1), lambda g: g.box('poly', (0.008, 0.022, 0.058), (0.0162, 0.008, -0.1), 0))
    g.prof('steel', [(-0.075, -0.004), (-0.125, -0.004), (-0.125, 0.018), (-0.075, 0.018)], 0.002, x=0.0138, bevel=0.0003)
    cut_into(g, 'metal', (0, -0.028, -0.12), lambda g: g.box('poly', (0.02, 0.006, 0.07), (0, -0.03, -0.12), 0))
    pins(g, [(-0.014, -0.06), (-0.014, 0.02)], 0.0162, 0.0024)
    g.lathe('steel', [(-0.56, 0.0112), (-0.572, 0.0112), (-0.574, 0.009)], y=BORE - 0.02, seg=18)
    for i in range(6):
        for sx in (-1, 1): g.box('poly', (0.0014, 0.012, 0.004), (sx * 0.0232, BORE - 0.016, -0.3 - i * 0.02), 0.0004)
@D('coach')
def _coach(g):
    g.use('brk')
    for sx in (-0.0165, 0.0165):
        b = g.find('steel', (sx, 0.02, -0.4), 'brk')
        if b: g.bore(b, -0.665, 0.0098, 0.04, x=sx, y=0.02)
    g.use('body')
    g.xcyl('steel', 0.005, 0.044, (0, -0.012, -0.09), 20)    # hinge pin
    screws(g, [(0.0, 0.0), (-0.015, -0.04)], 0.0212, 0.0022)
    # engraved scroll lines on the action (shallow cuts)
    act = g.find('metal', (0, 0.0, -0.02))
    if act:
        def sc(g):
            for i in range(5):
                for sx in (-1, 1): g.box('poly', (0.0008, 0.0008, 0.03), (sx * 0.021, 0.014 - i * 0.008, -0.02), 0, rx=0.25 * ((i % 2) * 2 - 1))
        g.slots(act, sc)

# ---------------------------------------------------------------- AA-12
@D('mauler')
def _aa12(g):
    pins(g, [(0.0, 0.04), (-0.016, -0.05), (0.0, -0.3), (0.02, -0.2)], 0.0252, 0.003)
    for i in range(8):
        for sx in (-1, 1): g.box('poly', (0.0014, 0.02, 0.004), (sx * 0.0252, 0.006, -0.12 - i * 0.012), 0.0004)
    br = g.find('metal', (0, BORE + 0.013, -0.43))
    if br: holes_ring(g, br, -0.44, BORE, 0.0135, 8, 0.0022)

# ---------------------------------------------------------------- Python: real vent rib, fluted cylinder, chambers with case heads
@D('magnum')
def _py(g):
    for o in list(g.col.objects):
        if o.name.startswith('cyl__poly') or (o.name.startswith('body__poly')): bpy.data.objects.remove(o, do_unlink=True)
    rib = g.find('steel', (0, 0.05, -0.15))
    if rib:
        g.slots(rib, lambda g: [g.box('poly', (0.02, 0.0065, 0.016), (0, 0.0535, -0.09 - i * 0.03), 0) for i in range(5)])
    g.use('cyl')
    cy = g.find('metal', (0.006, 0.024, -0.026), 'cyl')
    if cy:
        def c(g):
            for k in range(6):
                a = k / 6 * math.tau
                g.lathe('poly', [(0.002, 0.0046), (-0.054, 0.0046)], x=0.006 + math.cos(a) * 0.016, y=0.024 + math.sin(a) * 0.016, seg=16)
                g.box('poly', (0.0045, 0.006, 0.03), (0.006 + math.cos(a + 0.52) * 0.026, 0.024 + math.sin(a + 0.52) * 0.026, -0.024), 0, rz=a + 0.52 - math.pi / 2)
            for k in range(6):
                a = k / 6 * math.tau + 0.26
                g.box('poly', (0.0022, 0.003, 0.004), (0.006 + math.cos(a) * 0.026, 0.024 + math.sin(a) * 0.026, -0.046), 0, rz=a - math.pi / 2)
        g.slots(cy, c)
        for k in range(6):
            a = k / 6 * math.tau
            g.lathe('brass', [(0.0035, 0.0052), (0.002, 0.0052), (0.002, 0.0045), (-0.01, 0.0045)], x=0.006 + math.cos(a) * 0.016, y=0.024 + math.sin(a) * 0.016, seg=16)
            g.lathe('steel', [(-0.046, 0.0036), (-0.054, 0.0026)], x=0.006 + math.cos(a) * 0.016, y=0.024 + math.sin(a) * 0.016, seg=12)
    g.use('body')
    g.tube('steel', 0.0032, -0.06, -0.24, y=0.018, seg=14)
    g.lathe('steel', [(-0.24, 0.0045), (-0.25, 0.0045)], y=0.018, seg=16)
    screws(g, [(0.02, -0.03), (0.0, 0.01)], 0.0152, 0.002)
    g.prof('steel', [(0.0, 0.03), (0.012, 0.03), (0.016, 0.02), (0.004, 0.018)], 0.003, x=-0.0155, bevel=0.0003)   # cylinder latch

# ---------------------------------------------------------------- Desert Eagle: real slide serrations, ports
@D('deadeye')
def _de(g):
    for o in list(g.col.objects):
        if o.name.startswith('slide__poly'): bpy.data.objects.remove(o, do_unlink=True)
    sl = g.find('steel', (0, 0.04, 0.0), 'slide')
    if sl:
        def f(g):
            for i in range(7):
                for sx in (-1, 1): g.box('poly', (0.0024, 0.026, 0.0022), (sx * 0.0162, 0.036, 0.039 - i * 0.005), 0, ry=sx * 0.25)
            g.box('poly', (0.014, 0.016, 0.04), (0.006, 0.054, -0.03), 0)
            g.lathe('poly', [(-0.18, 0.0062), (-0.15, 0.0062)], y=0.034, seg=20)
        g.slots(sl, f)
    g.use('slide'); b = g.lathe('steel', [(-0.01, 0.0092), (-0.176, 0.0086)], y=0.034, seg=20); g.bore(b, -0.176, 0.0045, 0.02, y=0.034)
    g.box('steel', (0.012, 0.014, 0.036), (0.004, 0.047, -0.03), 0.0006)
    g.box('steel', (0.0016, 0.004, 0.016), (0.0165, 0.045, -0.006), 0.0003)
    g.use('body')
    screws(g, [(-0.04, 0.03), (-0.09, 0.05)], 0.0172, 0.0024)
    g.prof('steel', [(0.0, 0.004), (0.014, 0.0), (0.014, -0.008), (0.0, -0.004)], 0.003, x=-0.0162, bevel=0.0004)

# ---------------------------------------------------------------- M32: chambers with grenade noses
@D('thumper')
def _m32(g):
    g.use('cyl')
    cy = g.find('od', (0, -0.012, -0.065), 'cyl')
    if cy:
        def c(g):
            for k in range(6):
                a = k / 6 * math.tau
                g.lathe('poly', [(-0.134, 0.0205), (-0.11, 0.0205)], x=math.cos(a) * 0.038, y=-0.012 + math.sin(a) * 0.038, seg=18)
        g.slots(cy, c)
        for k in range(6):
            a = k / 6 * math.tau; x, y = math.cos(a) * 0.038, -0.012 + math.sin(a) * 0.038
            g.lathe('od', [(-0.11, 0.019), (-0.122, 0.018), (-0.128, 0.013), (-0.131, 0.005), (-0.132, 0.0002)], x=x, y=y, seg=18)
    g.use('body')
    holes_ring(g, g.find('metal', (0, 0.02 + 0.03, -0.415)), -0.42, 0.02, 0.03, 10, 0.002, depth=0.008)

# ---------------------------------------------------------------- RPG: sight and rocket detail
@D('hellfire')
def _rpg(g):
    g.use('rocket')
    for k in range(8):
        a = k / 8 * math.tau
        g.box('steel', (0.0012, 0.02, 0.03), (math.cos(a) * 0.018, 0.04 + math.sin(a) * 0.018, -0.535), 0.0002, rz=a - math.pi / 2)
    g.lathe('steel', [(-0.79, 0.006), (-0.81, 0.003), (-0.82, 0.002)], y=0.04, seg=14)
    g.use('body')
    for z in (-0.12, 0.0):
        g.lathe('steel', [(z + 0.006, 0.0255), (z - 0.006, 0.0255)], y=0.04, seg=24)
    g.prof('metal', [(-0.08, 0.064), (-0.13, 0.064), (-0.13, 0.072), (-0.08, 0.072)], 0.016, x=-0.018, bevel=0.0008)
    g.xcyl('metal', 0.008, 0.024, (-0.03, 0.076, -0.105), 20)

# ---------------------------------------------------------------- attachments
@D('att_comp')
def _comp(g):
    for o in list(g.col.objects):
        if o.name.startswith('body__rubber'): bpy.data.objects.remove(o, do_unlink=True)
    b = g.find('metal', (0, 0.012, -0.03))
    def f(g):
        g.lathe('poly', [(-0.065, 0.0065), (0.002, 0.0065)], seg=18)
        for k in range(3):
            g.box('poly', (0.012, 0.01, 0.008), (0, 0.012, -0.016 - k * 0.015), 0)
            for sx in (-1, 1): g.box('poly', (0.01, 0.006, 0.008), (sx * 0.012, 0.006, -0.016 - k * 0.015), 0)
    if b: g.slots(b, f)
@D('att_brake')
def _brake(g):
    for o in list(g.col.objects):
        if o.name.startswith('body__rubber'): bpy.data.objects.remove(o, do_unlink=True)
    for m, p in (('metal', (0, 0.0, -0.03)),):
        for o in [x for x in g.col.objects if x.name.startswith('body__metal')]:
            def f(g):
                g.lathe('poly', [(-0.07, 0.0066), (0.002, 0.0066)], seg=18)
                for k in range(3): g.box('poly', (0.05, 0.016, 0.009), (0, 0, -0.016 - k * 0.016), 0)
            g.slots(o, f)
@D('att_choke')
def _choke(g):
    b = g.find('metal', (0, 0.02, -0.02))
    if b: g.bore(b, -0.052, 0.014, 0.06)
@D('att_spreader')
def _spr(g):
    for o in [x for x in g.col.objects if x.name.startswith('body__metal')]:
        g.slots(o, lambda g: g.box('poly', (0.042, 0.009, 0.06), (0, 0, -0.04), 0))
@D('att_suppressor', 'att_suppressor_p')
def _sup(g):
    b = [x for x in g.col.objects if x.name.startswith('body__metal')][0]
    g.bore(b, -0.2, 0.006, 0.02)
    for o in [x for x in g.col.objects if x.name.startswith('body__steel')]: pass
@D('att_vgrip')
def _vg(g):
    for o in list(g.col.objects):
        if o.name.startswith('body__poly') and o.dimensions.z < 0.004: bpy.data.objects.remove(o, do_unlink=True)
    gr = g.find('poly', (0, -0.05, 0.0))
    if gr:
        def f(g):
            for i in range(6): g.box('poly', (0.03, 0.0022, 0.004), (0, -0.026 - i * 0.009, 0.0148), 0)
        g.slots(gr, f)
    g.screw(0.0, -0.004, 0.0, 0.0) if False else None
    g.xcyl('steel', 0.003, 0.028, (0, -0.004, 0.012), 14)
@D('att_drum')
def _drum(g):
    d = g.find('metal', (0, -0.088, 0.0))
    if d:
        def f(g):
            for k in range(16):
                a = k / 16 * math.tau
                g.box('poly', (0.006, 0.0025, 0.004), (math.cos(a) * 0.045, -0.088 + math.sin(a) * 0.045, 0.0275), 0, rz=a)
        g.slots(d, f)
    g.ycyl('steel', 0.005, 0.012, (0.0, -0.088 + 0.0, 0.034), 16) if False else g.lathe('steel', [(0.036, 0.012), (0.04, 0.012), (0.042, 0.004)], y=-0.088, seg=18)
    g.prof('steel', [(0.044, -0.096), (0.05, -0.096), (0.05, -0.08), (0.044, -0.08)], 0.004, x=0.0, bevel=0.0004)    # winding key
@D('att_speedloader')
def _sl(g):
    for k in range(6):
        a = k / 6 * math.tau; g.ycyl('steel', 0.0034, 0.008, (math.cos(a) * 0.014, -0.039, math.sin(a) * 0.014), 12)
    knurl_ring(g, g.find('steel', (0, 0.02, 0)), 0.0, 0.02, 0.008, 16) if False else None
@D('att_reddot', 'att_holo', 'att_reflex')
def _optic(g):
    g.screw(0.0, 0.0, 0.0) if False else None
    pass

def _hq2_detail(g):
    fn = DETAIL.get(g.id)
    if fn:
        cur = g.part
        try: fn(g)
        except Exception as e:
            import traceback; traceback.print_exc(); print('HQ2 detail failed for', g.id, e)
        g.use('body')
