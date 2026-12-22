# ASHFALL HQ guns, batch F (1.2.219): the CROSSBOW and THE BONG (our own designs).
# HQ2=1 -> hq/out2 (detailed, packed by hqpack2.py); without it -> hq/out (light, for guns in other players' hands; hq/hqadd.py puts them in hqdata.js)
import os, math, json
exec(open(os.path.join(os.path.expanduser('~'), 'Documents', 'ashfall', 'hq', 'hqparts.py')).read(), globals())
MATCOL.update({'cord': ((0.35, 0.27, 0.16), 0.0, 0.9), 'string': ((0.1, 0.5, 0.12), 0.0, 0.7), 'carbon': ((0.02, 0.02, 0.022), 0.2, 0.35), 'vane': ((0.2, 0.9, 0.15), 0.0, 0.5),
               'bglass': ((0.6, 0.9, 0.8), 0.0, 0.05), 'gglass': ((0.05, 0.5, 0.15), 0.0, 0.08), 'bwater': ((0.1, 0.5, 0.5), 0.0, 0.05), 'bud': ((0.12, 0.35, 0.05), 0.0, 0.9),
               'ember': ((1.0, 0.25, 0.03), 0.0, 0.6), 'bshell': ((0.25, 0.9, 0.2), 0.0, 0.2), 'smoke': ((0.6, 0.65, 0.6), 0.0, 1.0)})
def A(**k):
    a = dict(muzzleY=BORE, adsZ=-0.3, stockY=0.0, magDir=[0, -1, 0], magReach=0.16, magStyle='short'); a.update(k); return a
def yprism(g, m, xz, y0, y1, bevel=0.001, segs=2, angle=35):
    """top-view outline (game x, z) extruded from y0 up to y1"""
    me = bpy.data.meshes.new('yp'); bm = bmesh.new()
    a = [bm.verts.new(g2b(x, y0, z)) for x, z in xz]; b = [bm.verts.new(g2b(x, y1, z)) for x, z in xz]; n = len(xz)
    bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(n): j = (i + 1) % n; bm.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return g.add(me, m, bevel, segs, angle)
def spline3(ctrl, n=8):
    P = [Vector(c) for c in ctrl]; out = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(n):
            t = k / n; out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-1]); return out
def sweep(g, m, pts, r, seg=10, closed=False):
    """round rod along 3D points (game coords). r = radius or list per point"""
    P = [Vector(g2b(*p)) for p in pts]; seg = max(6, int(seg * (1.6 if HQ2 else 0.7))); N = len(P); up = None; rings = []
    me = bpy.data.meshes.new('sw'); bm = bmesh.new()
    for i in range(N):
        a = P[(i - 1) % N] if (closed or i) else P[0]; b = P[(i + 1) % N] if (closed or i < N - 1) else P[-1]; t = (b - a).normalized()
        if up is None: up = t.orthogonal().normalized()
        up = (up - t * up.dot(t)).normalized(); s = t.cross(up); rr = r[i] if isinstance(r, (list, tuple)) else r
        rings.append([bm.verts.new(P[i] + (up * math.cos(k / seg * math.tau) + s * math.sin(k / seg * math.tau)) * rr) for k in range(seg)])
    for i in range(N if closed else N - 1):
        A_, B_ = rings[i], rings[(i + 1) % N]
        for k in range(seg): l = (k + 1) % seg; bm.faces.new((A_[k], A_[l], B_[l], B_[k]))
    if not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return g.add(me, m)
def ribbon(pts, w):
    """outline (x, z) of a band of width w[i] along pts"""
    L, R = [], []; N = len(pts)
    for i in range(N):
        a, b = Vector(pts[max(0, i - 1)]), Vector(pts[min(N - 1, i + 1)]); t = (b - a).normalized(); n = Vector((-t.y, t.x)); h = w[i] / 2; p = Vector(pts[i])
        L.append(tuple(p + n * h)); R.append(tuple(p - n * h))
    return L + R[::-1]
circ = lambda cx, cz, r, n=40: [(cx + math.cos(k / n * math.tau) * r, cz + math.sin(k / n * math.tau) * r) for k in range(n)]
seg_n = lambda a, b: a if HQ2 else b

# ============================================================== CROSSBOW: compact compound bow on a railed alloy frame
AX = 0.022                       # the bolt lies on this height
def crossbow():
    g = Gun('crossbow')
    # ---- barrel (flight deck): alloy, bolt groove on top, windows down the sides, a slot the cables cross through
    dk = g.prism('metal', [(-0.0135, -0.021), (0.0135, -0.021), (0.0175, -0.013), (0.0175, 0.0145), (0.0145, 0.0178), (-0.0145, 0.0178), (-0.0175, 0.0145), (-0.0175, -0.013)], -0.408, -0.03, 0.0012)
    if HQ2:
        def dcut(g):
            g.prism('poly', [(-0.0042, 0.03), (0.0042, 0.03), (0.0042, 0.0165), (0.0, 0.0118), (-0.0042, 0.0165)], -0.42, 0.0, 0)
            for i in range(3):
                z = -0.12 - i * 0.034
                g.prof('poly', fillet([(z, 0.0095), (z - 0.026, 0.0095), (z - 0.021, -0.0085), (z + 0.005, -0.0085)], 0.003, 4), 0.06)
            g.box('poly', (0.06, 0.0115, 0.118), (0, -0.0075, -0.292), 0.003)
        g.slots(dk, dcut)
    for sx in (-1, 1): g.box('steel', (0.0036, 0.0012, 0.33), (sx * 0.0078, 0.0181, -0.225), 0.0004)                      # wear strips each side of the groove
    # cable slide riding in the slot
    g.box('poly', (0.026, 0.0085, 0.03), (0, -0.0075, -0.268), 0.002)
    # ---- trigger housing with the string latch, scope rail bridge
    hs = g.prof('metal', fillet([(0.078, 0.03), (0.082, 0.02), (0.082, -0.022), (0.074, -0.0305), (-0.06, -0.0305), (-0.068, -0.022), (-0.068, 0.008), (-0.056, 0.0445), (0.062, 0.0445)],
                                [0.004, 0.003, 0.004, 0.004, 0.004, 0.003, 0.003, 0.004, 0.005], 4), 0.039, bevel=0.0022, segs=3)
    if HQ2:
        g.slots(hs, lambda g: [g.prof('poly', fillet([(-0.08, 0.036), (-0.036, 0.036), (-0.03, 0.03), (-0.03, 0.016), (-0.08, 0.0145)], [0, 0.003, 0.003, 0.002, 0], 3), 0.031),        # throat: string + nock go in here
                               g.box('poly', (0.06, 0.0075, 0.03), (0, AX, -0.053), 0.0015),                                 # side slits the string slides through
                               g.prof('poly', fillet([(0.03, 0.036), (0.052, 0.036), (0.058, 0.018), (0.036, 0.018)], 0.003, 3), 0.06)])                                             # weight cut
        for sx in (-1, 1):
            for z, y in ((-0.05, -0.022), (0.066, 0.004), (0.004, 0.034), (-0.022, 0.036)): g.screw(sx * 0.0198, y, z, 0.003)
    else: g.box('rubber', (0.02, 0.016, 0.004), (0, 0.025, -0.069), 0)
    # latch claw, anti dry-fire finger, trigger, guard
    g.prof('steel', fillet([(-0.036, 0.034), (-0.044, 0.031), (-0.0465, 0.0205), (-0.0435, 0.0185), (-0.041, 0.026), (-0.03, 0.028), (-0.028, 0.034)], 0.0012, 3), 0.012, bevel=0.0006)
    g.xcyl('steel', 0.0024, 0.034, (0, 0.031, -0.0315), 14)
    g.prof('steel', spline([(-0.006, -0.028), (-0.004, -0.038), (-0.0065, -0.046), (-0.012, -0.0535)], 5) + spline([(-0.0085, -0.0545), (-0.002, -0.047), (0.001, -0.038), (0.0025, -0.028)], 5), 0.0075, bevel=0.0009)
    gd = g.prof('metal', fillet([(0.013, -0.0295), (0.012, -0.062), (-0.043, -0.066), (-0.058, -0.05), (-0.06, -0.0295)], [0.001, 0.006, 0.014, 0.01, 0.001], 5), 0.013, bevel=0.0014)
    g.slots(gd, lambda g: g.prof('poly', fillet([(0.0095, -0.026), (0.0085, -0.0585), (-0.041, -0.0622), (-0.0545, -0.0485), (-0.0565, -0.026)], [0, 0.004, 0.011, 0.008, 0], 5), 0.04)) if HQ2 else \
        g.box('rubber', (0.0134, 0.024, 0.05), (0, -0.042, -0.023), 0)
    # safety: lever each side, S / F dots; crank socket (sprocket) for the cocking handle at the back right
    for sx in (-1, 1):
        g.xcyl('steel', 0.0052, 0.004, (sx * 0.0205, 0.004, 0.022), 22)
        g.prof('steel', fillet([(0.026, 0.0075), (0.018, 0.0085), (0.0005, 0.003), (0.0005, -0.0005), (0.019, -0.001), (0.026, 0.0005)], 0.0014, 3), 0.0026, x=sx * 0.0233, bevel=0.0005)
        g.xcyl('gglass', 0.0011, 0.0008, (sx * 0.0197, 0.0125, 0.004), 12)
    sk = g.xcyl('steel', 0.0118, 0.007, (0.0225, -0.012, 0.056), 32)
    if HQ2:
        g.slots(sk, lambda g: [g.xcyl('poly', 0.0056, 0.006, (0.0258, -0.012, 0.056), -6)] + [g.box('poly', (0.012, 0.0026, 0.0026), (0.0225, -0.012 + math.sin(k * math.tau / 12) * 0.0121, 0.056 + math.cos(k * math.tau / 12) * 0.0121), 0, rx=0.785 - k * math.tau / 12) for k in range(12)])
    # scope rail: a bridge over the throat
    g.prof('metal', fillet([(0.06, 0.0435), (0.06, 0.05), (-0.126, 0.05), (-0.126, 0.0462), (-0.07, 0.0445), (-0.05, 0.04), (0.05, 0.04)], [0.001, 0.0006, 0.0006, 0.0015, 0.004, 0.002, 0.002], 3), 0.0205, bevel=0.001)
    g.rail(0.059, -0.125, 0.0495, w=0.0212, m='metal')
    # ---- grip, stock: skeleton with an adjustable cheek riser and a vented pad
    a2_grip(g, 'poly', top=lambda z: -0.0288)
    st = g.prof('od', fillet([(0.08, 0.026), (0.12, 0.022), (0.3, 0.022), (0.306, 0.014), (0.309, -0.105), (0.296, -0.112), (0.262, -0.1), (0.205, -0.052), (0.15, -0.031), (0.08, -0.024)],
                             [0.002, 0.01, 0.006, 0.004, 0.008, 0.008, 0.02, 0.03, 0.02, 0.002], 6), 0.036, bevel=0.0045, segs=4)
    if HQ2:
        g.slots(st, lambda g: [g.prof('poly', fillet([(0.135, 0.004), (0.272, 0.004), (0.281, -0.006), (0.283, -0.07), (0.272, -0.077), (0.214, -0.034), (0.16, -0.0135), (0.135, -0.0105)], [0.004, 0.006, 0.006, 0.008, 0.008, 0.02, 0.015, 0.004], 6), 0.06, bevel=0.001),
                               g.box('poly', (0.006, 0.003, 0.03), (0.0185, 0.013, 0.108), 0.001), g.box('poly', (0.006, 0.003, 0.03), (-0.0185, 0.013, 0.108), 0.001),
                               g.xcyl('poly', 0.0048, 0.06, (0, -0.088, 0.29), 20)])
        for sx in (-1, 1): g.screw(sx * 0.0182, -0.012, 0.094, 0.0034); g.screw(sx * 0.0182, 0.0115, 0.292, 0.0028)
    zloft(g, 'poly', [(0.142, 0.035, 0.0262, 0.024), (0.15, 0.0375, 0.0255, 0.028), (0.262, 0.0375, 0.0255, 0.028), (0.272, 0.035, 0.0262, 0.024)], round0=0.003, round1=0.003, taper=0.3)
    for z in (0.172, 0.24):
        g.ycyl('steel', 0.0034, 0.024, (0, 0.021, z), 18)
        for i in range(3): g.ycyl('grey', 0.0038, 0.0007, (0, 0.0235 + i * 0.0013, z), 18)
    kn = g.xcyl('grey', 0.0074, 0.008, (0.021, 0.013, 0.206), 26)
    if HQ2: g.slots(kn, lambda g: [g.box('poly', (0.012, 0.0016, 0.0016), (0.021, 0.013 + math.sin(k * math.tau / 16) * 0.0076, 0.206 + math.cos(k * math.tau / 16) * 0.0076), 0, rx=0.785 - k * math.tau / 16) for k in range(16)])
    pd = g.prof('rubber', fillet([(0.3055, 0.0215), (0.32, 0.021), (0.3255, 0.008), (0.3235, -0.04), (0.327, -0.098), (0.32, -0.111), (0.3065, -0.1085)], [0.001, 0.006, 0.01, 0.05, 0.01, 0.006, 0.001], 5), 0.0375, bevel=0.0035, segs=3)
    if HQ2: g.slots(pd, lambda g: [g.box('poly', (0.05, 0.0034, 0.007), (0, 0.006 - i * 0.0098, 0.3148), 0.0012) for i in range(11)])
    # ---- fore-end: polymer, finger wings that keep the thumb under the string, side slots, screws
    fe = g.prism('od', fillet([(-0.0165, -0.0605), (0.0165, -0.0605), (0.0225, -0.049), (0.0215, -0.0165), (-0.0215, -0.0165), (-0.0225, -0.049)], [0.008, 0.008, 0.01, 0.002, 0.002, 0.01], 6), -0.345, -0.085, 0.0025, 3)
    if HQ2:
        def fcut(g):
            for i in range(5):
                for sx in (-1, 1): g.box('poly', (0.008, 0.0065, 0.026), (sx * 0.0228, -0.034, -0.115 - i * 0.043), 0.0028)
            for i in range(17): g.box('poly', (0.05, 0.0024, 0.0045), (0, -0.0607, -0.11 - i * 0.0135), 0.0008)
        g.slots(fe, fcut)
    wing = fillet([(-0.0205, -0.088), (-0.036, -0.1), (-0.0405, -0.125), (-0.0405, -0.245), (-0.034, -0.272), (-0.0205, -0.284), (0.0205, -0.284), (0.034, -0.272), (0.0405, -0.245), (0.0405, -0.125), (0.036, -0.1), (0.0205, -0.088)], [0.001] + [0.01] * 4 + [0.001] * 2 + [0.01] * 4 + [0.001], 4)
    wg = yprism(g, 'od', wing, -0.0185, -0.0142, 0.0016, 2)
    if HQ2: g.slots(wg, lambda g: [yprism(g, 'poly', fillet([(sx * 0.025, z), (sx * 0.0355, z), (sx * 0.0355, z - 0.02), (sx * 0.025, z - 0.02)], 0.003, 4), -0.03, 0.0, 0) for sx in (-1, 1) for z in (-0.128, -0.158, -0.188, -0.218)])
    # ---- riser: machined alloy, windows, limb pockets
    ro = fillet([(-0.019, -0.348), (-0.05, -0.352), (-0.098, -0.374), (-0.1, -0.398), (-0.084, -0.41), (-0.05, -0.402), (-0.024, -0.416), (0.024, -0.416), (0.05, -0.402), (0.084, -0.41), (0.1, -0.398), (0.098, -0.374), (0.05, -0.352), (0.019, -0.348)],
                [0.002, 0.01, 0.006, 0.004, 0.006, 0.012, 0.006, 0.006, 0.012, 0.006, 0.004, 0.006, 0.01, 0.002], 5)
    rz = yprism(g, 'metal', ro, -0.025, 0.0165, 0.0022, 3)
    if HQ2:
        def rcut(g):
            for sx in (-1, 1):
                yprism(g, 'poly', fillet([(sx * 0.028, -0.361), (sx * 0.048, -0.3625), (sx * 0.066, -0.3705), (sx * 0.064, -0.392), (sx * 0.05, -0.3905), (sx * 0.031, -0.4)], 0.004, 4), -0.05, 0.05, 0)
            g.prism('poly', [(-0.0135, 0.03), (0.0135, 0.03), (0.0135, 0.0125), (-0.0135, 0.0125)], -0.43, -0.33, 0)
            for sx in (-1, 1): g.box('poly', (0.034, 0.005, 0.06), (sx * 0.05, -0.0045, -0.414), 0.0015)
        g.slots(rz, rcut)
    for sx in (-1, 1):
        for yy in (0.036, -0.026):                                     # limb pockets above and below, bolts through them
            pk = g.box('grey', (0.032, 0.0135, 0.026), (sx * 0.083, yy - 0.001, -0.388), 0.0022, ry=-sx * 0.5)
        g.ycyl('grey', 0.0062, 0.075, (sx * 0.083, 0.005, -0.389), 22)
        for yy, s in ((0.0435, 1), (-0.034, -1)):
            h = g.ycyl('steel', 0.0055, 0.0035, (sx * 0.083, yy, -0.389), 20)
            if HQ2: g.slots(h, lambda g, yy=yy, s=s, sx=sx: g.ycyl('poly', 0.0026, 0.004, (sx * 0.083, yy + s * 0.0015, -0.389), -6))
    # foot stirrup: rubber-dipped steel loop
    lp = [(-0.02, -0.006, -0.405), (-0.034, -0.006, -0.424), (-0.052, -0.006, -0.446), (-0.055, -0.006, -0.474), (-0.044, -0.006, -0.493), (-0.02, -0.006, -0.5), (0.02, -0.006, -0.5), (0.044, -0.006, -0.493), (0.055, -0.006, -0.474), (0.052, -0.006, -0.446), (0.034, -0.006, -0.424), (0.02, -0.006, -0.405)]
    sp = spline3(lp, seg_n(8, 3)); sweep(g, 'steel', sp, 0.0042, 12)
    lo, hi = int(len(sp) * 0.3), int(len(sp) * 0.7); sweep(g, 'rubber', sp[lo:hi + 1], 0.0056, 12)
    # ---- the bow itself, twice: drawn (bowc) and let go (bowd); the game shows one of them
    for part, tip, mid in (('bowc', (0.171, -0.262), (0.138, -0.338)), ('bowd', (0.2, -0.3), (0.146, -0.358))):
        g.use(part, (0, 0, 0))
        for sx in (-1, 1):
            c = spline([(sx * 0.07, -0.393), (sx * 0.1, -0.383), (sx * mid[0], mid[1]), (sx * tip[0], tip[1]), (sx * (tip[0] + (tip[0] - mid[0]) * 0.13), tip[1] + (tip[1] - mid[1]) * 0.13)], seg_n(6, 3))
            n = len(c); w = [0.0075 - 0.003 * math.sin(min(1, i / n * 1.25) * math.pi) for i in range(n)]
            for y0, y1 in ((0.0305, 0.0405), (-0.0315, -0.0215)): yprism(g, 'carbon', ribbon(c, w), y0, y1, 0.0009, 2, 60)
            cx, cz = sx * tip[0], tip[1]
            # axle, spacers, E-clips
            g.ycyl('steel', 0.0024, 0.079, (cx, 0.0045, cz), 16)
            for yy in (0.0425, -0.0335): g.ycyl('steel', 0.0044, 0.0014, (cx, yy, cz), 18)
            for yy, h in ((0.0296, 0.003), (-0.0158, 0.013)): g.ycyl('grey', 0.0046, h, (cx, yy, cz), 18)
            # cam: string wheel (two flanges and a core = the groove), spokes cut out, smaller cable wheel under it
            ex, ez = cx - sx * 0.004, cz - 0.007                       # off-centre: that is what makes it a cam
            def spokes(g, ex=ex, ez=ez):
                for k in range(5):
                    a = k / 5 * math.tau + 0.5
                    q = [(ex + math.cos(a + d) * r, ez + math.sin(a + d) * r) for d, r in ((-0.42, 0.0215), (-0.2, 0.0222), (0.0, 0.0225), (0.2, 0.0222), (0.42, 0.0215), (0.3, 0.0125), (-0.3, 0.0125))]
                    if all(math.dist(p, (cx, cz)) > 0.0062 for p in q): yprism(g, 'poly', fillet(q, 0.0018, 2), -0.03, 0.05, 0)
            for y0, y1, r, m in ((0.0243, 0.0282, 0.0285, 'grey'), (0.0193, 0.0245, 0.0252, 'metal'), (0.0155, 0.0195, 0.0285, 'grey')):
                o = yprism(g, m, circ(ex, ez, r, seg_n(34, 16)), y0, y1, 0.0007, 2)
                if HQ2: g.slots(o, spokes)
            for y0, y1, r, m in ((0.0125, 0.0157, 0.0165, 'grey'), (0.0085, 0.0127, 0.0138, 'metal'), (0.0055, 0.0087, 0.0165, 'grey')): yprism(g, m, circ(cx - sx * 0.002, cz - 0.002, r, seg_n(26, 12)), y0 - 0.013, y1 - 0.013, 0.0006, 2)
            for k in range(3):
                a = k / 3 * math.tau; g.ycyl('steel', 0.0016, 0.036, (cx + math.cos(a) * 0.0085, 0.01, cz + math.sin(a) * 0.0085), 10)
        # string on the string wheels, cables crossing under the deck to the other side
        sy = 0.0219; ex, ez = tip[0] - 0.004, tip[1] - 0.007; R = 0.0262
        if part == 'bowc':
            nz = -0.0425
            for sx in (-1, 1):
                p0, p1 = (sx * 0.0058, nz), None
                # tangent from the latch point to the back of the wheel
                d = math.dist((ex, ez), (0.0058, nz)); th = math.atan2(ez - nz, ex - 0.0058); b = math.asin(R / d); t2 = th + b; L = math.sqrt(d * d - R * R)
                p1 = (0.0058 + math.cos(t2) * L, nz + math.sin(t2) * L); a0 = math.atan2(p1[1] - ez, p1[0] - ex)
                arc = [(ex + math.cos(a0 - k * 0.2) * R, ez + math.sin(a0 - k * 0.2) * R) for k in range(8)]
                sweep(g, 'string', [(sx * x, sy, z) for x, z in [(0.0058, nz)] + [p1] + arc[1:]], 0.0017, 8)
                sweep(g, 'cord', [(sx * (0.0058 + (p1[0] - 0.0058) * t), sy, nz + (p1[1] - nz) * t) for t in (0.0, 0.1, 0.2, 0.32)], 0.0021, 8)
            sweep(g, 'cord', [(-0.0058, sy, nz), (0, sy, nz + 0.0004), (0.0058, sy, nz)], 0.0021, 8)
        else:
            zb = ez + R
            arc = [(ex + math.cos(math.pi / 2 - k * 0.2) * R, ez + math.sin(math.pi / 2 - k * 0.2) * R) for k in range(9)]
            full = [(-x, z) for x, z in arc[::-1]] + [(-0.09, zb), (0.0, zb), (0.09, zb)] + arc
            sweep(g, 'string', [(x, sy, z) for x, z in full], 0.0017, 8); sweep(g, 'cord', [(-0.05, sy, zb), (0, sy, zb), (0.05, sy, zb)], 0.0021, 8)
        for sx in (-1, 1):
            zc = tip[1] + 0.012; yy = -0.0025 - sx * 0.0004
            sweep(g, 'string', [(sx * (tip[0] + 0.008), yy, tip[1] + 0.0088), (sx * tip[0], yy, zc), (sx * 0.02, yy - 0.003 + sx * 0.0018, -0.268 + sx * 0.004), (-sx * 0.02, yy - 0.003 + sx * 0.0018, -0.268 + sx * 0.004), (-sx * (tip[0] - 0.018), -0.004, tip[1] - 0.006)], 0.0014, 8)
        # rubber string stoppers on the limbs
        for sx in (-1, 1): g.ycyl('rubber', 0.0052, 0.0725, (sx * 0.118, 0.0045, -0.372 if part == 'bowc' else -0.3765), 16)
    # ---- the bolt: carbon shaft, half-moon nock, three vanes, insert and a three-blade broadhead
    g.use('rocket', (0, 0, 0))
    g.lathe('carbon', [(-0.058, 0.00405), (-0.425, 0.00405)], y=AX, seg=18)
    nk = g.lathe('vane', [(-0.0445, 0.0036), (-0.0455, 0.0043), (-0.056, 0.0043), (-0.0595, 0.0041)], y=AX, seg=18)
    g.lathe('grey', [(-0.424, 0.0044), (-0.434, 0.0044), (-0.438, 0.0036), (-0.446, 0.0036)], y=AX, seg=18)
    for z in (-0.13, -0.137): g.lathe('vane', [(z, 0.0042), (z - 0.004, 0.0042)], y=AX, seg=18)                              # crest rings
    g.lathe('steel', [(-0.445, 0.0038), (-0.4755, 0.0034), (-0.483, 0.0022), (-0.49, 0.0002)], y=AX, seg=16)
    for k in range(3):
        a = math.pi / 2 + k * math.tau / 3
        for m, pts, th in (('vane', [(-0.066, 0.0035), (-0.069, 0.0118), (-0.078, 0.0122), (-0.116, 0.0035)], 0.0009), ('steel', [(-0.447, 0.003), (-0.4495, 0.0142), (-0.4515, 0.0142), (-0.4835, 0.0014)], 0.0009)):
            o = g.prof(m, pts if m == 'steel' else fillet(pts, [0, 0.002, 0.002, 0], 3), th, bevel=0.0002); o.data.transform(Matrix.Rotation(-(a - math.pi / 2) , 4, 'Y')); o.data.transform(Matrix.Translation((0, 0, AX)))
            if m == 'steel' and HQ2: pass
    buis(g, 0.046, -0.1125, 0.059)
    g.use('body')
    g.anch = A(hand_r=[0, -0.084, 0.058], hand_l=[0, -0.028, -0.2], len=0.47, muzzleY=AX, sightY=0.093, railY=0.059, opticZ=-0.02, adsZ=-0.3, barrelR=0.01, stockZ=0.1, magReach=0.12)
    return g.save()

# ============================================================== THE BONG: a glass beaker piece on an alloy launcher frame
BY = 0.05
def shell(prof_o, wall):
    """closed (z, r) loop of a glass wall"""
    inner = [(z, max(0.0015, r - wall)) for z, r in prof_o][::-1]
    return prof_o + inner
def lathe_loop(g, m, zr, x=0.0, y=0.0, seg=40):
    o = g.lathe(m, zr + [zr[0]], x=x, y=y, seg=seg, cap=False)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def bong():
    g = Gun('bongcannon')
    # ---- glass: flared mouthpiece, long neck with three ice pinches, shoulder, beaker, thick rounded base
    P = spline([(-0.452, 0.0365), (-0.446, 0.0352), (-0.436, 0.0312), (-0.42, 0.03), (-0.2, 0.03), (0.0, 0.03), (0.035, 0.0315), (0.07, 0.0385), (0.12, 0.0515), (0.158, 0.0608), (0.172, 0.0618), (0.18, 0.057), (0.1835, 0.046)], seg_n(5, 3))
    gl = lathe_loop(g, 'bglass', shell(P, 0.0026), y=BY, seg=24)
    g.lathe('bglass', [(0.1795, 0.0465), (0.1835, 0.0465)], y=BY, seg=24)                                                    # base plate
    tor = lambda m, z, R, r, n=10, seg=34: lathe_loop(g, m, [(z + math.cos(k / n * math.tau) * r, R + math.sin(k / n * math.tau) * r) for k in range(n)], y=BY, seg=seg)
    tor('gglass', -0.4515, 0.0352, 0.0034, seg_n(14, 7)); tor('gglass', 0.176, 0.0585, 0.0042, seg_n(14, 7))                 # green lip and foot rings
    for z in (-0.36, -0.348, 0.012): tor('gglass', z, 0.0302, 0.002, seg_n(8, 6))
    for k in range(3):                                                                                                        # ice pinches: glass pushed inward
        a = k / 3 * math.tau + math.pi / 6; x, y = math.cos(a), math.sin(a)
        sweep(g, 'gglass', [(x * r, BY + y * r, -0.1 + (0.0305 - r) * 0.1) for r in (0.0305, 0.026, 0.02, 0.0165)], [0.0085, 0.0065, 0.0048, 0.003], 12)
    # percolator: dome with six arms standing in the neck
    g.lathe('gglass', [(-0.003, 0.028), (0.0005, 0.028)], y=BY, seg=28); g.lathe('bglass', [(0.0, 0.006), (-0.03, 0.006), (-0.036, 0.0075), (-0.041, 0.0055), (-0.0435, 0.001)], y=BY, seg=18)
    for k in range(6):
        a = k / 6 * math.tau; sweep(g, 'gglass', [(math.cos(a) * r, BY + math.sin(a) * r, z) for r, z in ((0.006, -0.036), (0.012, -0.036), (0.0168, -0.031), (0.018, -0.022), (0.018, -0.002))], 0.0026, 8)
    # water in the beaker (the gun is held level: a flat surface), bubbles
    W = [(z, r - 0.0034) for z, r in P if z > 0.02 and r > 0.0505 or 0.02 < z < 0.16]
    W = [(0.03, 0.0268)] + [w for w in W if w[0] > 0.031] ; W[-1] = (0.179, W[-1][1])
    wt = g.lathe('bwater', W, y=BY, seg=24); g.slots(wt, lambda g: g.box('poly', (0.2, 0.1, 0.4), (0, BY + 0.05 - 0.006, 0.1), 0))
    if HQ2:
        import random; rn = random.Random(4)
        for i in range(16):
            z = rn.uniform(0.09, 0.165); r = rn.uniform(0.0012, 0.0032); x = rn.uniform(-0.03, 0.03); y = BY - rn.uniform(0.008, 0.026)
            g.lathe('bglass', [(z - r * math.cos(t), max(0.0001, r * math.sin(t))) for t in [k * math.pi / 6 for k in range(7)]], x=x, y=y, seg=8)
    # ---- downstem and bowl, on the left where you can see them: joint, stem into the water, glass bowl with a bud and an ember
    d = Vector((-0.7, 0.68, -0.14)).normalized(); O = Vector((-0.031, BY + 0.031, 0.108)); at = lambda t: tuple(O + d * t)
    sweep(g, 'gglass', [at(-0.052), at(-0.02), at(0.0), at(0.03)], 0.0042, 12)
    sweep(g, 'bglass', [at(-0.004), at(0.004), at(0.006), at(0.02), at(0.0215)], [0.0095, 0.0092, 0.0075, 0.0078, 0.0088], 16)   # the joint
    bowlP = [(0.026, 0.0042), (0.03, 0.0062), (0.036, 0.0115), (0.044, 0.0152), (0.054, 0.0165), (0.057, 0.0172)]
    # bowl: revolve round d
    def rev(m, tr, seg=26):
        up = d.orthogonal().normalized(); s = d.cross(up); seg = qseg(seg) if HQ2 else 14; me = bpy.data.meshes.new('rv'); bm = bmesh.new()
        R = [[bm.verts.new(g2b(*(O + d * t + (up * math.cos(k / seg * math.tau) + s * math.sin(k / seg * math.tau)) * r))) for k in range(seg)] for t, r in tr]
        for i in range(len(R) - 1):
            for k in range(seg): l = (k + 1) % seg; bm.faces.new((R[i][k], R[i][l], R[i + 1][l], R[i + 1][k]))
        bm.faces.new(R[0][::-1]); bm.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return g.add(me, m)
    rev('gglass', bowlP + [(0.057, 0.0145), (0.046, 0.0125), (0.0385, 0.0085)])
    sweep(g, 'gglass', [tuple(O + d * 0.045 + Vector((-0.0135, -0.004, -0.0065))), tuple(O + d * 0.044 + Vector((-0.021, -0.008, -0.0085))), tuple(O + d * 0.036 + Vector((-0.0215, -0.011, -0.0065)))], [0.0034, 0.003, 0.0038], 10)   # finger tab
    import random; rn = random.Random(9); e1 = d.orthogonal().normalized(); e2 = d.cross(e1)
    for i in range(seg_n(34, 9)):                                                                                             # the bud: a heap of lumpy flower
        a = rn.uniform(0, math.tau); rr = 0.0105 * math.sqrt(rn.random()); h = 0.0545 + 0.0125 * (1 - (rr / 0.0125) ** 2) * rn.uniform(0.6, 1); c = O + d * h + (e1 * math.cos(a) + e2 * math.sin(a)) * rr
        me = bpy.data.meshes.new('bd'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=rn.uniform(0.0032, 0.0046))
        for v in bm.verts: v.co *= rn.uniform(0.82, 1.2)
        bm.to_mesh(me); bm.free(); g.add(me, 'ember' if i % 5 == 0 and rr < 0.007 else 'bud', loc=g2b(*c))
    rev('bud', [(0.04, 0.0084), (0.047, 0.0122), (0.0535, 0.0138), (0.055, 0.0115)])
    # ---- frame: spine under the glass, two hose clamps, a cup behind the beaker
    fr = g.prof('metal', fillet([(0.2, -0.012), (0.2, -0.0305), (-0.075, -0.0305), (-0.092, -0.022), (-0.092, 0.006), (-0.078, 0.018), (-0.062, 0.018), (-0.05, -0.012)],
                                [0.002, 0.004, 0.006, 0.006, 0.004, 0.002, 0.002, 0.012], 5), 0.034, bevel=0.0022, segs=3)
    if HQ2:
        g.slots(fr, lambda g: [g.prof('poly', fillet([(z, -0.0165), (z + 0.026, -0.0165), (z + 0.022, -0.0265), (z - 0.004, -0.0265)], 0.002, 3), 0.06) for z in (0.085, 0.12, 0.155)] +
                              [g.lathe('poly', [(-0.2, 0.0318), (0.036, 0.0318), (0.07, 0.041), (0.12, 0.054), (0.158, 0.0632), (0.21, 0.0632)], y=BY, seg=40)])
        for sx in (-1, 1):
            for z, y in ((0.06, -0.0215), (0.19, -0.0215), (-0.082, -0.022)): g.screw(sx * 0.0172, y, z, 0.003)
    def clamp_ring(z, w=0.011):
        lathe_loop(g, 'rubber', [(z - w / 2 - 0.0012, 0.0297), (z + w / 2 + 0.0012, 0.0297), (z + w / 2 + 0.0012, 0.0327), (z - w / 2 - 0.0012, 0.0327)], y=BY, seg=24)
        lathe_loop(g, 'steel', [(z - w / 2, 0.0325), (z + w / 2, 0.0325), (z + w / 2, 0.0342), (z - w / 2, 0.0342)], y=BY, seg=24)
        g.box('steel', (0.009, 0.013, w + 0.004), (0.0365, BY + 0.002, z), 0.0012)                                         # worm-screw housing
        s = g.ycyl('grey', 0.0036, 0.0205, (0.0385, BY + 0.0035, z), 16)
        if HQ2:
            g.slots(s, lambda g: g.box('poly', (0.008, 0.0022, 0.0012), (0.0385, BY + 0.0142, z), 0))
            g.slots(s, lambda g: [])
            for k in range(20):
                a = math.radians(100 + k * 8); g.box('metal', (0.0013, 0.0004, w * 0.55), (math.cos(a) * 0.0343, BY + math.sin(a) * 0.0343, z), 0, rz=a + math.pi / 2)
    for z in (-0.07, -0.285): clamp_ring(z)
    cup = lathe_loop(g, 'rubber', [(0.15, 0.0585), (0.172, 0.0612), (0.186, 0.0585), (0.1875, 0.02), (0.183, 0.02), (0.182, 0.055), (0.17, 0.0582)], y=BY, seg=24) if False else None
    lathe_loop(g, 'rubber', [(0.1825, 0.056), (0.1875, 0.056), (0.1875, 0.0475), (0.1825, 0.0475)], y=BY, seg=24); bk = lathe_loop(g, 'metal', [(0.187, 0.0555), (0.194, 0.0555), (0.196, 0.0535), (0.196, 0.0485), (0.194, 0.047), (0.187, 0.047)], y=BY, seg=40)
    for k in range(3):                                                                                                        # open cage: you look through the base into the water
        a = k / 3 * math.tau + math.pi / 2; sweep(g, 'steel', [(math.cos(a) * r, BY + math.sin(a) * r, 0.1905) for r in (0.0495, 0.03, 0.009)], 0.0022, 9)
    lathe_loop(g, 'steel', [(0.1885, 0.0108), (0.193, 0.0108), (0.193, 0.0068), (0.1885, 0.0068)], y=BY, seg=22)
    if HQ2:
        for k in range(3): a = k / 3 * math.tau + 0.52; g.lathe('steel', [(0.1955, 0.0036), (0.1985, 0.0036), (0.1992, 0.003)], x=math.cos(a) * 0.0513, y=BY + math.sin(a) * 0.0513, seg=12)
    g.prof('metal', fillet([(0.187, 0.006), (0.2, 0.006), (0.2, -0.029), (0.18, -0.029), (0.187, -0.006)], [0.001, 0.003, 0.003, 0.002, 0.004], 4), 0.03, bevel=0.002)
    for a in (0.9, math.pi - 0.9):                                                                                            # two straps from the cup forward over the beaker
        sweep(g, 'steel', [(math.cos(a) * r, BY + math.sin(a) * r, z) for z, r in ((0.193, 0.052), (0.19, 0.0615), (0.178, 0.0655), (0.158, 0.0645), (0.12, 0.0552), (0.07, 0.0422), (0.045, 0.0365), (0.02, 0.0335), (-0.066, 0.0335))], 0.0021, 9)
    # ---- wire stock and pad
    for sx in (-1, 1):
        sweep(g, 'steel', spline3([(sx * 0.012, 0.003, 0.195), (sx * 0.0135, 0.008, 0.215), (sx * 0.0135, 0.026, 0.3), (sx * 0.0125, 0.02, 0.334)], seg_n(5, 2)), 0.0042, 10)
        sweep(g, 'steel', spline3([(sx * 0.0105, -0.021, 0.192), (sx * 0.012, -0.024, 0.215), (sx * 0.012, -0.056, 0.3), (sx * 0.0115, -0.062, 0.334)], seg_n(5, 2)), 0.0042, 10)
    g.prof('metal', fillet([(0.328, 0.036), (0.3335, 0.036), (0.3335, -0.078), (0.328, -0.078)], 0.002, 3), 0.034, bevel=0.0015)
    pd = g.prof('rubber', fillet([(0.3325, 0.039), (0.345, 0.037), (0.35, 0.02), (0.3475, -0.02), (0.3515, -0.066), (0.346, -0.08), (0.3325, -0.081)], [0.001, 0.006, 0.01, 0.05, 0.01, 0.005, 0.001], 5), 0.038, bevel=0.0035, segs=3)
    if HQ2: g.slots(pd, lambda g: [g.box('poly', (0.05, 0.003, 0.01), (0, 0.026 - i * 0.0092, 0.3498), 0.0012) for i in range(11)])
    # ---- grip, guard, trigger, selector
    a2_grip(g, 'rubber', top=lambda z: -0.0288)
    gd = g.prof('metal', fillet([(0.013, -0.0295), (0.012, -0.062), (-0.04, -0.066), (-0.056, -0.05), (-0.058, -0.0295)], [0.001, 0.006, 0.014, 0.01, 0.001], 5), 0.013, bevel=0.0014)
    g.slots(gd, lambda g: g.prof('poly', fillet([(0.0095, -0.026), (0.0085, -0.0585), (-0.038, -0.0622), (-0.0525, -0.0485), (-0.0545, -0.026)], [0, 0.004, 0.011, 0.008, 0], 5), 0.04)) if HQ2 else \
        g.box('rubber', (0.0134, 0.024, 0.048), (0, -0.042, -0.022), 0)
    g.prof('steel', spline([(-0.006, -0.028), (-0.004, -0.038), (-0.0065, -0.046), (-0.012, -0.0535)], 5) + spline([(-0.0085, -0.0545), (-0.002, -0.047), (0.001, -0.038), (0.0025, -0.028)], 5), 0.0075, bevel=0.0009)
    for sx in (-1, 1):
        g.xcyl('steel', 0.0048, 0.004, (sx * 0.018, -0.0215, 0.026), 20); g.box('steel', (0.0026, 0.0036, 0.018), (sx * 0.0203, -0.0205, 0.0185), 0.0009, rx=0.1)
    # ---- gas bottle under the neck, wrapped in hemp cord: it is the fore-end. Brass valve, gauge, braided hose to the frame
    cy, cr = -0.0065, 0.0205
    g.lathe('od', spline([(-0.0905, 0.0195), (-0.098, cr), (-0.2, cr), (-0.292, cr), (-0.306, 0.0165), (-0.313, 0.0105), (-0.322, 0.0095)], seg_n(5, 3)), y=cy, seg=32)
    N = seg_n(30, 10); pitch = 0.144 / N
    for i in range(N): lathe_loop(g, 'cord', [(-0.112 - i * pitch + math.cos(k / 6 * math.tau) * pitch * 0.53, cr + 0.0008 + math.sin(k / 6 * math.tau) * 0.0022) for k in range(seg_n(6, 5))] if HQ2 else [(-0.112 - i * pitch + pitch * 0.5, cr), (-0.112 - i * pitch, cr + 0.003), (-0.112 - i * pitch - pitch * 0.5, cr)], y=cy, seg=14)
    g.box('cord', (0.0045, 0.03, 0.0035), (0.0215, cy + 0.002, -0.19), 0.0012, rx=0.16)                                      # the tied-off end
    # bracket: bottle to the front clamp
    g.prof('metal', fillet([(-0.279, 0.0205), (-0.291, 0.0205), (-0.291, 0.011), (-0.279, 0.011)], 0.001, 2), 0.02, bevel=0.0008)
    lathe_loop(g, 'steel', [(-0.2795, cr - 0.0006), (-0.2905, cr - 0.0006), (-0.2905, cr + 0.0016), (-0.2795, cr + 0.0016)], y=cy, seg=32)
    g.lathe('brass', [(-0.32, 0.0112), (-0.329, 0.0112), (-0.33, 0.009), (-0.342, 0.0085), (-0.343, 0.006), (-0.35, 0.0058)], y=cy, seg=-6 if False else 20)
    hw = g.lathe('steel', [(-0.349, 0.0125), (-0.356, 0.0125), (-0.3575, 0.0112)], y=cy, seg=26)                            # hand wheel
    if HQ2: g.slots(hw, lambda g: [g.lathe('poly', [(-0.37, 0.0032), (-0.34, 0.0032)], x=math.cos(k / 8 * math.tau) * 0.0142, y=cy + math.sin(k / 8 * math.tau) * 0.0142, seg=10) for k in range(8)])
    g.xcyl('brass', 0.0036, 0.022, (-0.0165, cy, -0.336), 16); g.xcyl('brass', 0.0056, 0.006, (-0.0225, cy, -0.336), -6)       # hose fitting (left)
    hose = spline3([(-0.025, cy, -0.336), (-0.034, cy + 0.002, -0.33), (-0.0375, cy + 0.008, -0.305), (-0.0365, cy + 0.0085, -0.22), (-0.036, cy + 0.003, -0.14), (-0.032, cy - 0.006, -0.09), (-0.022, cy - 0.0105, -0.066), (-0.016, cy - 0.0115, -0.058)], seg_n(8, 3))
    sweep(g, 'rubber', hose, [0.0034 + (0.0004 if i % 2 else 0) for i in range(len(hose))] if HQ2 else 0.0034, 12)
    g.xcyl('brass', 0.0052, 0.008, (-0.0195, cy - 0.0115, -0.058), -6)
    # pressure gauge on top of the valve
    g.ycyl('brass', 0.0028, 0.012, (0, cy + 0.0135, -0.336), 14); g.lathe('brass', [(-0.342, 0.0088), (-0.329, 0.0088), (-0.328, 0.0082)], y=cy + 0.0255, seg=26)
    g.lathe('grey', [(-0.3292, 0.0074), (-0.3276, 0.0074)], y=cy + 0.0255, seg=24); g.box('ember', (0.0009, 0.0058, 0.0006), (0.0012, cy + 0.0275, -0.3274), 0, rz=-0.5)
    # ---- top rail on two posts, folding sights
    g.prof('metal', fillet([(-0.052, 0.0835), (-0.064, 0.083), (-0.28, 0.083), (-0.292, 0.0835), (-0.294, 0.094), (-0.05, 0.094)], [0.001, 0.002, 0.002, 0.001, 0.001, 0.001], 3), 0.0205, bevel=0.001)
    g.rail(-0.051, -0.293, 0.0935, w=0.0212, m='metal')
    if HQ2:
        for z in (-0.07, -0.285):
            for sx in (-1, 1): g.screw(sx * 0.0104, 0.0885, z, 0.0026)
    buis(g, -0.062, -0.28, 0.1029)
    # ---- the shell in the mouth: a stoppered glass ball full of green, brass collar
    g.use('rocket', (0, BY, -0.405))
    n = seg_n(16, 8); g.lathe('bshell', [(-0.408 - math.cos(k / n * math.pi) * 0.0245, max(0.0002, math.sin(k / n * math.pi) * 0.0245)) for k in range(n + 1)], y=BY, seg=28)
    lathe_loop(g, 'brass', [(-0.4045, 0.0236), (-0.4115, 0.0236), (-0.4115, 0.0262), (-0.4045, 0.0262)], y=BY, seg=30)
    g.lathe('brass', [(-0.43, 0.0088), (-0.437, 0.0088), (-0.439, 0.0068)], y=BY, seg=22); g.lathe('cord', [(-0.438, 0.005), (-0.445, 0.0054), (-0.4465, 0.0042)], y=BY, seg=14)
    g.use('body')
    g._bored = list(g.col.objects)                                                                                            # glass: nothing to drill
    g.anch = A(hand_r=[0, -0.084, 0.058], hand_l=[0, 0.001, -0.19], len=0.45, muzzleY=BY, sightY=0.137, railY=0.103, opticZ=-0.14, adsZ=-0.32, barrelR=0.034, stockZ=0.1, magReach=0.2)
    return g.save()
_save = Gun.save
def _lsave(self, *a):
    if not HQ2:                       # light version: thin out the dense pieces
        for o in self.col.objects:
            n = len(o.data.polygons)
            if n > 90 and not o.name.startswith('cut'):
                md = o.modifiers.new('dc', 'DECIMATE'); md.ratio = max(0.08, 90 / n)
    return _save(self, *a)
Gun.save = _lsave
ONLY_ = globals().get('ONLY', None); res = {}
for f in (crossbow, bong):
    if ONLY_ and f.__name__ not in ONLY_: continue
    try: res[f.__name__] = f()
    except Exception as e:
        import traceback; traceback.print_exc(); res[f.__name__] = 'ERR ' + str(e)
print('BATCH F', res)
