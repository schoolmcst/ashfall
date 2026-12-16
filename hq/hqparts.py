# ASHFALL HQ shared assemblies (AR-15 lower/upper, magazines, barrels, sights)
import os, math
exec(open(os.path.join(os.path.expanduser('~'), 'Documents', 'ashfall', 'hq', 'hqlib.py')).read(), globals())
BORE = 0.012

# ============================================================== shared AR-15 parts
def ar_lower(g, m='metal', grip='poly'):
    # lower receiver: magwell, trigger housing, buffer tower
    g.prof(m, [(0.062, 0.0), (0.062, -0.016), (0.05, -0.03), (0.012, -0.03), (-0.005, -0.036), (-0.058, -0.036), (-0.062, -0.058), (-0.128, -0.058), (-0.13, -0.036), (-0.14, -0.028), (-0.142, 0.0)], 0.022, bevel=0.0018)
    g._flare = g.prof(m, [(-0.06, -0.034), (-0.064, -0.06), (-0.126, -0.06), (-0.128, -0.034)], 0.026, bevel=0.002)      # flared magwell
    g.prof(m, [(-0.052, -0.034), (-0.056, -0.05), (0.004, -0.05), (0.012, -0.036), (0.004, -0.041), (-0.046, -0.044), (-0.046, -0.036)], 0.007, bevel=0.0008)   # trigger guard
    g.prof('steel', [(-0.02, -0.03), (-0.022, -0.045), (-0.018, -0.046), (-0.014, -0.032)], 0.004, bevel=0.0004)  # trigger
    if HQ2:   # A2 grip: lofted with a real rounded section (a2_grip)
        a2_grip(g, grip)
    else:
        g.prof(grip, [(0.008, -0.03), (0.046, -0.03), (0.052, -0.04), (0.071, -0.112), (0.064, -0.122), (0.042, -0.124), (0.036, -0.112), (0.03, -0.094), (0.024, -0.09), (0.03, -0.082), (0.02, -0.07), (0.012, -0.052), (0.004, -0.04)], 0.026, bevel=0.003, segs=3)   # A2 grip
        for i in range(4): g.box(grip, (0.028, 0.0018, 0.004), (0, -0.07 - i * 0.011, 0.047 + i * 0.0035), 0, rx=0.32)
    g.xcyl('steel', 0.0032, 0.024, (0, -0.012, -0.128)); g.xcyl('steel', 0.0032, 0.024, (0, -0.012, 0.045))   # takedown pins
    g.prof('steel', [(-0.004, -0.008), (0.006, -0.012), (0.004, -0.016), (-0.006, -0.012)], 0.003, x=-0.012, bevel=0.0003)  # selector
    g.xcyl('steel', 0.004, 0.003, (-0.0125, -0.01, 0.0))
    g.box('steel', (0.004, 0.014, 0.02), (0.0125, -0.02, -0.07), 0.0005)   # mag release / bolt catch
    if HQ2: ar_lower2(g, m, grip)
def ar_lower2(g, m, grip):
    # magwell mouth: hollow flare so the magazine sits in a real opening
    g.slots(g._flare, lambda g: g.box('poly', (0.0222, 0.02, 0.064), (0, -0.064, -0.094), 0))
    # raised fence round the mag release (right) and the bolt catch paddle (left)
    g.prof(m, [(-0.058, -0.012), (-0.058, -0.03), (-0.082, -0.03), (-0.082, -0.012)], 0.0016, x=0.0118, bevel=0.0005)
    g.xcyl('steel', 0.0045, 0.0026, (0.0128, -0.021, -0.07), 18)
    g.prof('steel', [(-0.112, -0.004), (-0.104, -0.004), (-0.1, -0.022), (-0.108, -0.03), (-0.116, -0.024)], 0.0022, x=-0.0123, bevel=0.0004)
    for k, yy in enumerate((-0.026, -0.022, -0.018)): g.box('steel', (0.0008, 0.0012, 0.006), (-0.0136, yy, -0.108), 0.0001)   # paddle grip ribs
    # pin heads proud of the receiver, with detent dimples; trigger + hammer pins
    for z, y in ((-0.128, -0.012), (0.045, -0.012), (-0.022, -0.02), (-0.004, -0.008)):
        for sx in (-1, 1):
            h = g.xcyl('steel', 0.0034 if z in (-0.128, 0.045) else 0.0024, 0.0012, (sx * 0.0114, y, z), 16)
            if z in (-0.128, 0.045): g.slots(h, lambda g, sx=sx, y=y, z=z: g.xcyl('poly', 0.0012, 0.002, (sx * 0.012, y, z), -8))
    # selector markings (engraved dots) on the left
    for zz, yy in ((-0.003, -0.0005), (0.006, -0.009), (-0.004, -0.019)):
        g.xcyl('steel', 0.0009, 0.0004, (-0.0112, yy, zz), -8)
    # receiver extension end plate + QD cup
    g.lathe('steel', [(0.062, 0.017), (0.065, 0.017)], y=0.006, seg=24)
    g.xcyl('steel', 0.0055, 0.004, (-0.017, 0.006, 0.064), 20)
def ar_upper(g, z0=0.042, z1=-0.142, m='metal'):
    g.prism(m, [(-0.011, -0.001), (0.011, -0.001), (0.0115, 0.022), (0.009, 0.029), (-0.009, 0.029), (-0.0115, 0.022)], z1, z0, 0.0012)
    g.prism(m, [(-0.0125, 0.0), (0.0125, 0.0), (0.0125, 0.012), (-0.0125, 0.012)], z1 + 0.06, z0 - 0.005, 0.0015)   # wider lower half
    g.rail(z0 - 0.002, z1, 0.029, m='metal')
    g.box('steel', (0.0015, 0.016, 0.052), (0.0128, 0.011, -0.052), 0.0003)      # ejection port cover
    g.box('metal', (0.003, 0.004, 0.006), (0.0137, 0.011, -0.03), 0.0003)
    g.lathe('steel', [(0.018, 0.0055), (0.004, 0.0055), (0.002, 0.0048)], x=0.015, y=0.02, seg=14)        # forward assist
    g.prism('poly', [(-0.004, 0.0), (0.004, 0.0), (0.004, 0.006), (-0.004, 0.006)], 0.03, z0 + 0.012, 0.0008, y=0.022)   # charging handle shaft
    g.prism('poly', [(-0.016, 0.0), (0.016, 0.0), (0.014, 0.007), (-0.014, 0.007)], z0 + 0.004, z0 + 0.014, 0.001, y=0.021)  # T-handle
    if HQ2:
        # brass deflector behind the port, dust cover hinge rod + latch bump, port opening edge
        g.prof(m, [(-0.012, 0.012), (-0.0, 0.012), (-0.0, 0.028), (-0.006, 0.028)], 0.0065, x=0.0125, bevel=0.0012)
        g.tube('steel', 0.0011, -0.025, -0.08, x=0.0135, y=0.0025, seg=10)
        g.box('steel', (0.0016, 0.004, 0.006), (0.0142, 0.012, -0.072), 0.0004)
        for i in range(3): g.box('steel', (0.0006, 0.0012, 0.036), (0.0138, 0.007 + i * 0.004, -0.052), 0.0001)
        # forward assist: serrated button face + housing
        g.lathe(m, [(0.0, 0.0072), (-0.022, 0.0072), (-0.024, 0.006)], x=0.016, y=0.016, seg=16)
        for k in range(8):
            a = k / 8 * math.tau; g.box('steel', (0.0011, 0.0011, 0.0012), (0.015 + math.cos(a) * 0.0035, 0.02 + math.sin(a) * 0.0035, 0.0185), 0)
        g.box('steel', (0.004, 0.003, 0.008), (-0.0155, 0.024, z0 + 0.009), 0.0005)     # charging handle latch
def stanag(g, piv, n=30, m='metal'):
    g.use('mag', piv); px, py, pz = piv
    L = 0.128 if n == 30 else 0.097   # USGI 30 / 20 round bodies, measured against a photo
    # gently curved box magazine, profile in z/y relative to pivot
    pts = [(0.03, 0.006), (-0.032, 0.006), (-0.034, -L * 0.55), (-0.037, -L), (0.024, -L - 0.003), (0.029, -L * 0.5)]
    g.prof(m, [(pz + z, py + y) for z, y in pts], 0.0215, x=0, bevel=0.0018)
    for i in range(int((L - 0.03) / 0.02) + 1): g.box(m, (0.0228, 0.002, 0.052), (0, py - 0.02 - i * 0.02, pz - 0.003 - i * 0.0012), 0, rx=0.0)
    g.prof('poly', [(pz + 0.029, py - L - 0.002), (pz - 0.04, py - L - 0.005), (pz - 0.042, py - L - 0.015), (pz + 0.031, py - L - 0.011)], 0.026, bevel=0.0018)  # baseplate
    if HQ2:
        for sx in (-1, 1): g.prof(m, [(pz + 0.026, py + 0.006), (pz - 0.022, py + 0.006), (pz - 0.018, py + 0.011), (pz + 0.022, py + 0.011)], 0.0028, x=sx * 0.0085, bevel=0.0006)
        cy = py + 0.0105
        g.lathe('brass', [(pz + 0.028, 0.0045), (pz - 0.008, 0.0049), (pz - 0.014, 0.0042), (pz - 0.018, 0.0031), (pz - 0.024, 0.0029)], y=cy, x=0.0, seg=18)
        g.lathe('brass', [(pz + 0.029, 0.0046), (pz + 0.026, 0.0046), (pz + 0.0255, 0.0038), (pz + 0.0245, 0.0045)], y=cy, seg=18)
        g.lathe('steel', [(pz - 0.024, 0.0029), (pz - 0.034, 0.0024), (pz - 0.04, 0.0012), (pz - 0.042, 0.0002)], y=cy, seg=14)
        # spine + stamped stop dimples on the sides
        for sx in (-1, 1):
            for k in range(3): g.xcyl(m, 0.0016, 0.0012, (sx * 0.0108, py - 0.03 - k * 0.032, pz + 0.012 - k * 0.002), -10)
    g.use('body')
def birdcage(g, z0, y=BORE):
    b = g.lathe('metal', [(z0, 0.0105), (z0 - 0.006, 0.0105), (z0 - 0.006, 0.0115), (z0 - 0.055, 0.0115), (z0 - 0.055, 0.0095)], y=y, seg=20)
    if HQ2:
        def cutters(g):
            g.lathe('poly', [(z0 - 0.058, 0.0072), (z0 - 0.004, 0.0072)], y=y, seg=24)
            for k in range(5):
                a = math.pi / 2 + (k - 2) * 0.8
                g.box('poly', (0.0034, 0.01, 0.03), (math.cos(a) * 0.0105, y + math.sin(a) * 0.0105, z0 - 0.034), 0, rz=a - math.pi / 2)
        g.slots(b, cutters); return b
    for k in range(5):
        a = k / 5 * math.tau + 0.6
        g.box('poly', (0.0035, 0.0035, 0.03), (math.cos(a) * 0.0108, y + math.sin(a) * 0.0108, z0 - 0.03), 0, rz=a)
def barrel(g, z0, z1, r=0.0075, y=BORE, m='metal'):
    b = g.lathe(m, [(z0, r + 0.003), (z0 - 0.02, r + 0.003), (z0 - 0.022, r), (z1 + 0.04, r), (z1 + 0.03, r - 0.0012), (z1, r - 0.0012)], y=y, seg=18)
    if HQ2: g.bore(b, z1, max(0.0024, r * 0.42), 0.03, y=y)
    return b


def buis(g, zr, zf, ry, fy=None):
    """folding rail sights: rear aperture at zr, front post at zf, sight line at ry + 0.034.
    fy = top of the rail under the front sight when it is lower than ry (a taller front base reaches down to it)"""
    fy = ry if fy is None else fy
    g.use('irons')
    g.prof('metal', [(zr + 0.012, ry - 0.0006), (zr - 0.012, ry - 0.0006), (zr - 0.008, ry + 0.012), (zr - 0.004, ry + 0.032), (zr + 0.006, ry + 0.032), (zr + 0.01, ry + 0.012)], 0.018, bevel=0.0009)
    g.xcyl('metal', 0.0045, 0.003, (0, ry + 0.034, zr)); g.xcyl('poly', 0.0014, 0.0035, (0, ry + 0.034, zr))
    g.prof('metal', [(zf + 0.01, fy - 0.0006), (zf - 0.01, fy - 0.0006), (zf - 0.01, ry), (zf - 0.006, ry + 0.022), (zf + 0.006, ry + 0.022), (zf + 0.01, ry)], 0.016, bevel=0.0009)
    for sx in (-0.006, 0.006): g.box('metal', (0.002, 0.014, 0.006), (sx, ry + 0.029, zf), 0.0003)
    g.box('steel', (0.0018, 0.016, 0.0018), (0, ry + 0.028, zf), 0.0002)
    g.use('body')
def ar15(g, hg_end=-0.33, muzzle=-0.465, stock='m4', fsb=True, hg='quad', mag=30, tan=False):
    """complete AR-15 (lower, upper, handguard, barrel, muzzle, stock, magazine). Returns rail top y."""
    ar_lower(g, m='tan' if tan else 'metal'); ar_upper(g, m='tan' if tan else 'metal')
    if hg == 'quad':
        oct8 = [(-0.022, -0.026), (0.022, -0.026), (0.027, -0.02), (0.027, 0.02), (0.022, 0.026), (-0.022, 0.026), (-0.027, 0.02), (-0.027, -0.02)]
        g.prism('metal', oct8, hg_end, -0.143, 0.0012, y=BORE)
        g.rail(-0.143, hg_end, BORE + 0.026, m='metal')
        g.rail(-0.15, hg_end + 0.01, BORE, m='metal', x=0.027, side=1); g.rail(-0.15, hg_end + 0.01, BORE, m='metal', x=-0.027, side=-1)
        g.prism('metal', [(-0.0106, 0), (0.0106, 0), (0.0106, -0.008), (-0.0106, -0.008)], hg_end + 0.01, -0.15, 0.0004, y=BORE - 0.026)
    else:   # slim round M-LOK handguard with slots and a full top rail
        ring = [(math.cos(a / 12 * math.tau) * 0.0225, math.sin(a / 12 * math.tau) * 0.024) for a in range(12)]
        hgo = g.prism('tan' if tan else 'metal', ring, hg_end, -0.143, 0.001, y=BORE + 0.002)
        g.rail(-0.143, hg_end, BORE + 0.026, m='metal')
        n = int((-0.15 - hg_end) / 0.04)
        if HQ2:
            def ml(g):
                for i in range(n):
                    for sx in (-1, 1): g.box('poly', (0.008, 0.0075, 0.026), (sx * 0.0225, BORE - 0.002, -0.165 - i * 0.04), 0.0)
                    g.box('poly', (0.0075, 0.008, 0.026), (0, BORE - 0.024, -0.165 - i * 0.04), 0.0)
            g.slots(hgo, ml); n = 0
        for i in range(n):
            for sx in (-1, 1): g.box('poly', (0.003, 0.008, 0.026), (sx * 0.0222, BORE - 0.002, -0.165 - i * 0.04), 0)
            g.box('poly', (0.008, 0.003, 0.026), (0, BORE - 0.022, -0.165 - i * 0.04), 0)
    g.lathe('metal', [(-0.143, 0.028), (-0.149, 0.028)], y=BORE, seg=24)
    barrel(g, -0.142, muzzle)
    if fsb:
        fz = hg_end - 0.03
        g.prof('metal', [(fz + 0.013, 0.002), (fz + 0.013, 0.026), (fz + 0.003, 0.062), (fz - 0.003, 0.062), (fz - 0.013, 0.026), (fz - 0.013, 0.002)], 0.016, bevel=0.0012)
        g.lathe('metal', [(fz + 0.015, 0.012), (fz - 0.015, 0.012)], y=BORE, seg=18)
        g.prof('metal', [(fz + 0.003, 0.062), (fz - 0.003, 0.062), (fz - 0.003, 0.072), (fz + 0.003, 0.072)], 0.012, bevel=0.0006)
        g.box('steel', (0.002, 0.012, 0.002), (0, 0.078, fz), 0.0002)
    birdcage(g, muzzle)
    g.tube('metal', 0.0145, 0.06, 0.25, y=0.006, seg=20)
    g.lathe('metal', [(0.06, 0.018), (0.068, 0.018), (0.068, 0.0145)], y=0.006, seg=20)
    if stock == 'm4':
        g.prof('poly', [(0.15, 0.024), (0.27, 0.03), (0.272, -0.07), (0.255, -0.072), (0.215, -0.03), (0.17, -0.018), (0.15, -0.012)], 0.03, bevel=0.003, segs=3)
        g.prof('rubber', [(0.268, 0.032), (0.282, 0.032), (0.284, -0.074), (0.27, -0.074)], 0.034, bevel=0.003)
        g.box('steel', (0.012, 0.006, 0.02), (0, -0.022, 0.19), 0.0008)
    elif stock == 'a2':
        g.prof('poly', [(0.062, 0.022), (0.3, 0.022), (0.305, -0.085), (0.29, -0.09), (0.16, -0.045), (0.062, -0.02)], 0.034, bevel=0.0035, segs=3)
        g.prof('metal', [(0.3, 0.024), (0.312, 0.024), (0.314, -0.09), (0.302, -0.09)], 0.037, bevel=0.002)
    elif stock == 'prs':
        g.prof('poly', [(0.15, 0.03), (0.27, 0.03), (0.275, -0.09), (0.26, -0.092), (0.24, -0.05), (0.2, -0.04), (0.2, -0.065), (0.18, -0.068), (0.17, -0.03), (0.15, -0.015)], 0.032, bevel=0.003, segs=3)
        g.prof('poly', [(0.17, 0.034), (0.25, 0.034), (0.25, 0.046), (0.17, 0.046)], 0.03, bevel=0.003)
        g.prof('rubber', [(0.27, 0.032), (0.284, 0.032), (0.286, -0.094), (0.272, -0.094)], 0.036, bevel=0.003)
    stanag(g, (0, -0.04, -0.094), n=mag)
    return 0.0375


# ---------------------------------------------------------------- photo-traced helpers (one-to-one refits)
def pl_at(pl, t):
    """point at fraction t (by length) along a polyline of (z, y)"""
    seg = [math.dist(pl[i], pl[i + 1]) for i in range(len(pl) - 1)]; L = sum(seg) * min(max(t, 0), 1)
    for i, s in enumerate(seg):
        if L <= s or i == len(seg) - 1:
            k = L / s if s else 0; a, b = pl[i], pl[i + 1]
            return (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
        L -= s
def rib_between(g, m, edgeA, edgeB, f, t0, t1, w, thick, n=14, x=0.0, bevel=0.0006):
    """a pressed rib that runs between two traced edges (e.g. a curved magazine's front and back) at fraction f"""
    c = []
    for k in range(n + 1):
        t = t0 + (t1 - t0) * k / n; a = pl_at(edgeA, t); b = pl_at(edgeB, t)
        c.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[0] - a[0], b[1] - a[1]))
    up, dn = [], []
    for z, y, dz, dy in c:
        l = math.hypot(dz, dy) or 1; up.append((z + dz / l * w / 2, y + dy / l * w / 2)); dn.append((z - dz / l * w / 2, y - dy / l * w / 2))
    return g.prof(m, up + dn[::-1], thick, x=x, bevel=bevel)
def a2_carry(g, z0=-0.108, z1=0.034, ry=0.0375, eye=0.077):
    """detachable A2 carry handle on a flat-top rail: rail clamp, open grip window, rear sight base with two protective ears and a
    thin aperture ring on a stem between them (open round the ring, so the view from the game's ADS eye is not blocked), elevation
    drum, windage knob (right) and the clamp thumb screw (left). Aperture centre at `eye` (same as the A2 BUIS)."""
    top = 0.0855; eb = eye - 0.012; bt = eye - 0.0065   # ear tops, ear base, handle bar top (the bar runs under the sight line)
    h = g.prof('metal', fillet([(z0, ry), (z1, ry), (z1, eb), (z1 - 0.03, eb), (z1 - 0.032, bt), (z0 + 0.016, bt),
                                (z0 + 0.004, bt - 0.005), (z0, ry + 0.012)], 0.003, 3), 0.0175, bevel=0.0012)
    g.prof('metal', fillet([(z1 - 0.002, ry + 0.008), (z1 - 0.032, ry + 0.008), (z1 - 0.032, eb + 0.002), (z1 - 0.002, eb + 0.002)], 0.002, 2), 0.026, bevel=0.0008)   # sight base
    for sx in (-1, 1):   # protective ears
        g.prof('metal', fillet([(z1 - 0.004, eb), (z1 - 0.03, eb), (z1 - 0.026, top + 0.0015), (z1 - 0.008, top + 0.0015)], 0.002, 2), 0.0038, x=sx * 0.0111, bevel=0.0006)
    zs = z1 - 0.017
    g.prof('steel', [(zs + 0.0015, eb), (zs - 0.0015, eb), (zs - 0.0015, eye - 0.0058), (zs + 0.0015, eye - 0.0058)], 0.003, bevel=0.0003)   # aperture stem
    g.lathe('steel', [(zs + 0.0012, 0.0040), (zs + 0.0012, 0.0058), (zs - 0.0012, 0.0058), (zs - 0.0012, 0.0040), (zs + 0.0012, 0.0040)], y=eye, seg=28, cap=False)   # aperture ring
    if HQ2:
        def win(g):
            g.prof('poly', fillet([(z0 + 0.016, ry + 0.007), (z1 - 0.038, ry + 0.007), (z1 - 0.038, bt - 0.0105), (z0 + 0.02, bt - 0.0105)], 0.005, 4), 0.03)
        g.slots(h, win)
        # rail clamp cross bolts
        for z in (z0 + 0.012, z1 - 0.014): g.xcyl('steel', 0.0022, 0.0215, (0, ry + 0.003, z), 12)
        # elevation drum (knurled) under the aperture, windage knob on the right, clamp screw knob on the left
        d = g.xcyl('metal', 0.0095, 0.0135, (0, ry + 0.017, z1 - 0.017), 32)
        g.slots(d, lambda g: [g.box('poly', (0.016, 0.0012, 0.0016), (0, ry + 0.017 + math.sin(a) * 0.0096, z1 - 0.017 + math.cos(a) * 0.0096), 0, rx=-a) for a in [i / 20 * math.tau for i in range(20)]])
        k = g.xcyl('metal', 0.0052, 0.006, (0.0155, eb - 0.004, z1 - 0.017), 24)
        g.slots(k, lambda g: [g.box('poly', (0.008, 0.0008, 0.0012), (0.0155, eb - 0.004 + math.sin(a) * 0.0053, z1 - 0.017 + math.cos(a) * 0.0053), 0, rx=-a) for a in [i / 14 * math.tau for i in range(14)]])
        g.xcyl('steel', 0.0012, 0.003, (0.0195, eb - 0.004, z1 - 0.017), 10)
        t = g.xcyl('metal', 0.0085, 0.0065, (-0.0118, ry + 0.007, z0 + 0.03), 32)
        g.slots(t, lambda g: [g.box('poly', (0.009, 0.0012, 0.0016), (-0.0118, ry + 0.007 + math.sin(a) * 0.0086, z0 + 0.03 + math.cos(a) * 0.0086), 0, rx=-a) for a in [i / 18 * math.tau for i in range(18)]])
        g.xcyl('steel', 0.003, 0.004, (-0.016, ry + 0.007, z0 + 0.03), 16)
        for z in (z0 + 0.008, z1 - 0.008): g.screw(0.009, ry + 0.012, z, 0.0022)
    else:
        g.xcyl('metal', 0.0095, 0.0135, (0, ry + 0.017, z1 - 0.017))

# ============================================================== lofted pistol grips (real rounded cross-section)
def grip_loft(g, m, O, ang, L, depth, front, width, ytop, checker=None, cavity=0.0, du=0.0012, nr=96, sq=2.6, gap=0.0):
    """Pistol grip as a loft of rounded slices along its axis.
    O = (z, y) top of the front strap, ang = rake from vertical (deg, bottom goes back), L = length along the axis,
    depth(u) / front(u) / width(u): fore-aft depth, front strap offset (+ = scooped in, - = swell), width, u = 0..L.
    Slice points above ytop are clamped to ytop (flat top against the receiver). checker = (u0, u1, pitch, depth)
    presses a diamond checker pattern into both side panels. cavity = depth of the open hole in the bottom."""
    a = math.radians(ang); ax, ay = math.sin(a), -math.cos(a); px, py = math.cos(a), math.sin(a)
    def ring(u, k=1.0, dz=0.0):
        fu = front(u); F = (O[0] + ax * u + px * fu, O[1] + ay * u + py * fu); D = depth(u) - fu; W = width(u)   # back strap = depth(u) from the axis, not from the bumps
        c = (F[0] + px * D / 2, F[1] + py * D / 2); pts = []
        for i in range(nr):
            t = 2 * math.pi * i / nr; ct, st = math.cos(t), math.sin(t)
            s = math.copysign(abs(ct) ** (2 / sq), ct); x = math.copysign(abs(st) ** (2 / sq), st)
            zz = c[0] + px * s * D / 2 * k + ax * dz; yy = c[1] + py * s * D / 2 * k + ay * dz
            xx = x * W / 2 * k
            if checker and k == 1.0 and checker[0] <= u <= checker[1] and abs(st) > 0.55 and abs(s) < 0.8:
                u0, u1, pit, dep = checker
                v = s * D / 2; q1 = (u + v) / pit; q2 = (u - v) / pit
                tri = lambda q: abs(q - round(q)) * 2
                h = min(tri(q1), tri(q2))
                edge = min(1.0, (u - u0) / 0.004, (u1 - u) / 0.004, (abs(st) - 0.55) / 0.12, (0.8 - abs(s)) / 0.1)
                xx -= math.copysign(dep * (1 - h) * max(0.0, edge), xx)
            pts.append((xx, min(yy, ytop), zz))
        return pts
    rings = []; n = max(2, int(L / du)); us = [L * i / n for i in range(n + 1)]
    for u in us: rings.append(ring(u))
    # rounded bottom edge, then the lip of the hollow and up into it
    for k, dz in ((0.985, 0.0016), (0.94, 0.0028), (0.86, 0.0033)): rings.append(ring(L, k, dz))
    if cavity > 0:
        for k, dz in ((0.74, 0.0031), (0.70, 0.0015), (0.68, -cavity * 0.5), (0.66, -cavity)): rings.append(ring(L, k, dz))
    me = bpy.data.meshes.new('grip'); bm = bmesh.new()
    vs = [[bm.verts.new(g2b(x, y, z)) for x, y, z in r] for r in rings]
    for j in range(len(vs) - 1):
        for i in range(nr):
            i2 = (i + 1) % nr
            try: bm.faces.new((vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]))
            except ValueError: pass
    bm.faces.new(vs[0][::-1]); bm.faces.new(vs[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.00002)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = g.add(me, m)
    for p in o.data.polygons: p.use_smooth = True
    return o
def bump(u, c, w, h): return h * math.exp(-((u - c) / w) ** 2)
def a2_grip(g, grip='poly', dz=0.0, dy=0.0):
    """A2 pistol grip: 25 deg rake, ~29 mm wide, oval section, finger swell between middle and ring finger,
    shallow palm swell on the back strap, checkered side panels, open bottom with the grip screw inside."""
    L = 0.0985
    depth = lambda u: 0.0455 - 0.006 * min(1, u / 0.09) + bump(u, 0.05, 0.022, 0.0022) - bump(u, 0.0, 0.008, 0.0) + bump(u, 0.0, 0.006, 0.004)
    front = lambda u: bump(u, 0.026, 0.0085, 0.0032) - bump(u, 0.047, 0.0075, 0.0052) + bump(u, 0.069, 0.010, 0.0026) + bump(u, L, 0.005, 0.0015)
    width = lambda u: 0.0262 + 0.0032 * min(1, u / 0.03) - 0.0012 * max(0, (u - 0.07) / 0.03)
    o = grip_loft(g, grip, (0.0095 + dz, -0.0322 + dy), 25, L, depth, front, width, -0.0303 + dy, checker=(0.016, 0.088, 0.0034, 0.0008), cavity=0.018)
    a = math.radians(25); ax, ay = math.sin(a), -math.cos(a); px, py = math.cos(a), math.sin(a)
    # grip screw head up inside the hollow
    cz = 0.0095 + dz + ax * (L - 0.016) + px * 0.0195; cy = -0.0322 + dy + ay * (L - 0.016) + py * 0.0195
    s = g.ycyl('steel', 0.0032, 0.003, (0, cy, cz), 14); s.rotation_euler[0] = -a
    return o
def grip_trace(g, m, pts, O, ang, L, width, ytop, checker=None, cavity=0.0, sm=0.0025, sq=2.6, inset=0.0):
    """Round pistol grip fitted to a traced side outline (closed (z, y) polygon of the grip alone).
    O = (z, y) point on the grip axis line at the top front, ang = rake (deg), L = axis length. For each u along the
    axis the line across the grip is cut with the outline: the nearest crossing is the front strap, the farthest the
    back strap. The loft (grip_loft) then gives a rounded cross-section of width(u) between them."""
    a = math.radians(ang); ax, ay = math.sin(a), -math.cos(a); px, py = math.cos(a), math.sin(a)
    N = len(pts); us = [L * i / 200 for i in range(201)]; F, B = [], []
    for u in us:
        cz, cy = O[0] + ax * u, O[1] + ay * u; ss = []
        for i in range(N):
            (z1, y1), (z2, y2) = pts[i], pts[(i + 1) % N]
            ez, ey = z2 - z1, y2 - y1; den = px * ey - py * ez
            if abs(den) < 1e-12: continue
            t = ((z1 - cz) * py - (y1 - cy) * px) / den            # along the edge
            if -1e-9 <= t <= 1 + 1e-9:
                s = ((z1 - cz) * ey - (y1 - cy) * ez) / den        # along the cross line
                ss.append(s)
        if len(ss) >= 2: F.append(min(ss) + inset); B.append(max(ss) - inset)
        else: F.append(None); B.append(None)
    for arr in (F, B):   # fill gaps from neighbours
        last = next((v for v in arr if v is not None), 0.0)
        for i in range(len(arr)):
            if arr[i] is None: arr[i] = last
            else: last = arr[i]
    def smooth(arr):
        out = []; k = max(1, int(sm / (L / 200)))
        for i in range(len(arr)):
            lo, hi = max(0, i - k), min(len(arr), i + k + 1); w = [math.exp(-((j - i) / max(1, k * 0.6)) ** 2) for j in range(lo, hi)]
            out.append(sum(arr[j] * w[j - lo] for j in range(lo, hi)) / sum(w))
        return out
    F, B = smooth(F), smooth(B)
    def at(arr, u):
        f = max(0.0, min(200.0, u / L * 200)); i = min(199, int(f)); k = f - i; return arr[i] * (1 - k) + arr[i + 1] * k
    return grip_loft(g, m, O, ang, L, lambda u: at(B, u), lambda u: at(F, u), width, ytop, checker=checker, cavity=cavity, sq=sq)
def zloft(g, m, keys, dz=0.002, nr=56, sq=2.4, round0=0.0, round1=0.0, taper=0.12):
    """Rounded body lofted along z (wood stocks, forends). keys = [(z, ytop, ybot, width), ...] in z order, linearly
    interpolated; each slice is a superellipse between ytop and ybot (the top is narrowed by `taper` like a real
    comb). round0 / round1 = radius of a rounded end at the first / last key (0 = flat end)."""
    def at(z):
        for (z1, t1, b1, w1), (z2, t2, b2, w2) in zip(keys, keys[1:]):
            if z1 <= z <= z2:
                f = (z - z1) / (z2 - z1) if z2 > z1 else 0
                return t1 + (t2 - t1) * f, b1 + (b2 - b1) * f, w1 + (w2 - w1) * f
        k = keys[0] if z < keys[0][0] else keys[-1]; return k[1], k[2], k[3]
    def ring(z, k=1.0):
        t, b, w = at(z); cy = (t + b) / 2; h = (t - b) / 2; dense = []
        for i in range(480):
            a = 2 * math.pi * i / 480 - math.pi / 2; ca, sa = math.cos(a), math.sin(a)      # start at the bottom middle
            yy = math.copysign(abs(sa) ** (2 / sq), sa); xx = math.copysign(abs(ca) ** (2 / sq), ca)
            ww = w / 2 * (1 - taper * 0.5 * (1 + yy))
            dense.append((xx * ww * k, cy + yy * h * k))
        cum = [0.0]
        for i in range(480): cum.append(cum[-1] + math.dist(dense[i], dense[(i + 1) % 480]))
        pts = []; j = 0
        for i in range(nr):                      # even spacing by arc length (even faces = no shading creases)
            L = cum[-1] * i / nr
            while cum[j + 1] < L: j += 1
            f = (L - cum[j]) / max(1e-12, cum[j + 1] - cum[j]); p1, p2 = dense[j], dense[(j + 1) % 480]
            pts.append((p1[0] + (p2[0] - p1[0]) * f, p1[1] + (p2[1] - p1[1]) * f, z))
        return pts
    z0, z1 = keys[0][0], keys[-1][0]; n = max(2, int((z1 - z0) / dz)); zs = [z0 + (z1 - z0) * i / n for i in range(n + 1)]
    rings = []
    if round0 > 0:
        for k in (0.55, 0.8, 0.93, 0.985):
            d = round0 * math.sqrt(max(0, 1 - k * k)); rings.append([(x, y, z0 - d) for x, y, _ in ring(z0, k)])
    for z in zs: rings.append(ring(z))
    if round1 > 0:
        for k in (0.985, 0.93, 0.8, 0.55):
            d = round1 * math.sqrt(max(0, 1 - k * k)); rings.append([(x, y, z1 + d) for x, y, _ in ring(z1, k)])
    me = bpy.data.meshes.new('zloft'); bm = bmesh.new()
    vs = [[bm.verts.new(g2b(x, y, z)) for x, y, z in r] for r in rings]
    for j in range(len(vs) - 1):
        for i in range(nr):
            i2 = (i + 1) % nr
            try: bm.faces.new((vs[j][i], vs[j][i2], vs[j + 1][i2], vs[j + 1][i]))
            except ValueError: pass
    bm.faces.new(vs[0][::-1]); bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = g.add(me, m)
    for p in o.data.polygons: p.use_smooth = True
    return o
