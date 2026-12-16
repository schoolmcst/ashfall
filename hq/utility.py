# ASHFALL HQ utility (1.2.211): the equipment slot, modelled from real items at real size.
#   u_frag   = M67 fragmentation grenade (63.5 mm steel sphere, M213 fuze, spoon, pull ring, safety clip)
#   u_stun   = M84 stun grenade (44.5 mm hex steel tube with ports, M201A1-type fuze, pull ring + triangle ring)
#   u_m18    = M18 smoke grenade (63.5 x 114 mm sheet steel can, 4 emission holes, M201A1 fuze) - HOTBOX / SKUNK / HEALING SMOKE /
#              WEED DECOY use it with their own top / band colours (the game tints 'top' and 'band')
#   u_semtex = our sticky grenade: a short ribbed charge on a tacky foam pad, M213-type fuze, status LED
#   u_decoy  = speaker canister with grille, battery cap, whip antenna, amber LED
#   u_sensor = unattended ground sensor: rugged box, faceted PIR dome, rubber antenna, LED, adhesive pad
#   u_trophy = tripod, hub, mast and a turning head (part 'head') with two launch tubes and radar panels
#   u_knife  = one-piece throwing knife, 229 mm, V-ground edge, paracord wrapped handle, lanyard hole
#   u_molotov= 0.5 l glass bottle (fuel inside), rag stuffed in the neck and tied with twine
# Grenades: part 'spoon' (pivot = its hinge) flies off on the throw, part 'pin' (ring, pin, clip) stays in your hand.
# y is up, the grenade's centre of mass near y 0; the knife points down -z (like the guns).
import os, math
exec(open(os.path.join(os.path.expanduser('~'), 'Documents', 'ashfall', 'hq', 'hqparts.py')).read(), globals())
MATCOL.update({'top': ((0.5, 0.5, 0.48), 0.2, 0.6), 'band': ((0.6, 0.5, 0.05), 0.1, 0.6), 'led': ((0.1, 0.9, 0.2), 0.0, 0.3),
               'glass': ((0.25, 0.13, 0.04), 0.0, 0.05), 'fuel': ((0.5, 0.3, 0.05), 0.0, 0.1), 'cloth': ((0.45, 0.4, 0.3), 0.0, 0.95),
               'cord': ((0.03, 0.03, 0.03), 0.0, 0.9), 'label': ((0.12, 0.13, 0.08), 0.0, 0.7)})

# ---------------------------------------------------------------- helpers (vertical lathe, rings, free cylinders, torus)
def ylathe(g, m, yr, x=0.0, z=0.0, seg=32, bevel=0.0, cap=True, sx=1.0, sz=1.0, rot=0.0):
    """revolve (y, r) pairs around a vertical axis through (x, z); sx/sz squash it into an oval; rot turns the start angle"""
    me = bpy.data.meshes.new('yl'); bm = bmesh.new(); seg = qseg(seg); rings = []
    for y, r in yr:
        rings.append([bm.verts.new(g2b(x + math.cos(k / seg * math.tau + rot) * r * sx, y, z + math.sin(k / seg * math.tau + rot) * r * sz)) for k in range(seg)])
    for i in range(len(rings) - 1):
        A, B = rings[i], rings[i + 1]
        for k in range(seg):
            l = (k + 1) % seg; bm.faces.new((A[k], A[l], B[l], B[k]))
    if cap:
        if yr[0][1] > 1e-6: bm.faces.new(rings[0][::-1])
        if yr[-1][1] > 1e-6: bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return g.add(me, m, bevel, 1, 30)

def cyl(g, m, r, length, center, yaw=0.0, pitch=0.0, seg=16, r2=None):
    """cylinder along game y turned by pitch (about game x, toward -z) then yaw (about game y)"""
    cx, cy, cz = center; seg = qseg(seg)
    me = bpy.data.meshes.new('cy'); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=length)
    bm.to_mesh(me); bm.free()
    return g.add(me, m, 0, loc=g2b(cx, cy, cz), rot=(pitch, 0, yaw))

def torus(g, m, R, r, center, axis='z', seg=32, rseg=10, sy=1.0):
    """ring of radius R, wire r; axis = the ring's axis in game coords ('x', 'y' or 'z'); sy squashes it along game y"""
    cx, cy, cz = center; seg = qseg(seg); rseg = max(6, qseg(rseg) // 2 * 2)
    me = bpy.data.meshes.new('to'); bm = bmesh.new(); rings = []
    for i in range(seg):
        a = i / seg * math.tau; ca, sa = math.cos(a), math.sin(a); ring = []
        for j in range(rseg):
            b = j / rseg * math.tau; d = R + math.cos(b) * r; h = math.sin(b) * r
            if axis == 'z': p = (ca * d, sa * d * sy, h)
            elif axis == 'x': p = (h, sa * d * sy, ca * d)
            else: p = (ca * d, h * sy, sa * d)
            ring.append(bm.verts.new(g2b(cx + p[0], cy + p[1], cz + p[2])))
        rings.append(ring)
    for i in range(seg):
        A, B = rings[i], rings[(i + 1) % seg]
        for j in range(rseg):
            k = (j + 1) % rseg; bm.faces.new((A[j], A[k], B[k], B[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return g.add(me, m, 0)

def strip(g, m, path, width, thick, x=0.0):
    """a bent strip (spoon, clip): path = (z, y) points of its outer face, width across x, thickness inward (toward +z side normal)"""
    outer, inner = [], []
    n = len(path)
    for i, (z, y) in enumerate(path):
        za, ya = path[max(i - 1, 0)]; zb, yb = path[min(i + 1, n - 1)]
        tz, ty = zb - za, yb - ya; L = math.hypot(tz, ty) or 1; nz, ny = ty / L, -tz / L      # left normal of the walk
        outer.append((z, y)); inner.append((z + nz * thick, y + ny * thick))
    return g.prof(m, outer + inner[::-1], width, x=x, bevel=0.0004, segs=2)

def blade(g, m, spine, edge, grind, half, x=0.0):
    """knife blade along z: per station (z, y_spine, y_grind, y_edge); flat sides +-half from spine to grind, V grind to the edge"""
    me = bpy.data.meshes.new('bl'); bm = bmesh.new(); V = []
    for (z, ys, yg, ye) in spine:
        V.append([bm.verts.new(g2b(x - half, ys, z)), bm.verts.new(g2b(x - half, yg, z)), bm.verts.new(g2b(x, ye, z)),
                  bm.verts.new(g2b(x + half, yg, z)), bm.verts.new(g2b(x + half, ys, z))])
    for i in range(len(V) - 1):
        A, B = V[i], V[i + 1]
        for k in range(5):
            l = (k + 1) % 5; bm.faces.new((A[k], A[l], B[l], B[k]))
    bm.faces.new(V[0][::-1]); bm.faces.new(V[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return g.add(me, m, 0.0003, 1, 40)

def surf_r(prof, y):
    """radius of a (y, r) lathe profile at height y"""
    for (y0, r0), (y1, r1) in zip(prof, prof[1:]):
        if y0 <= y <= y1: return r0 + (r1 - r0) * (y - y0) / ((y1 - y0) or 1)
    return prof[-1][1] if y > prof[-1][0] else prof[0][1]

# ---------------------------------------------------------------- the fuze (M213 / M201A1 type), spoon and pin, on top of a body
def fuze(g, y0, body, two_pins=False, spoon_to=None):
    """y0 = top of the body neck; body = (y, r) profile the spoon hugs on the -z side; spoon_to = lowest y of the spoon"""
    g.use('body')
    # threaded neck into the body, fuze body, striker housing (the hump the lever pivots on)
    ylathe(g, 'grey', [(y0 - 0.006, 0.0094), (y0 - 0.001, 0.0094), (y0, 0.0101), (y0 + 0.0025, 0.0101), (y0 + 0.003, 0.0095), (y0 + 0.016, 0.0092),
                       (y0 + 0.0175, 0.0084), (y0 + 0.0185, 0.0)], seg=28)
    for i in range(5): ylathe(g, 'grey', [(y0 - 0.0055 + i * 0.0011, 0.0094), (y0 - 0.005 + i * 0.0011, 0.0098), (y0 - 0.0045 + i * 0.0011, 0.0094)], seg=28, cap=False)
    # striker housing across the top (along z), lever hinge lugs at its -z end, pin lugs on the -z side
    g.prism('grey', [(-0.0062, 0.0), (0.0062, 0.0), (0.0062, 0.0055), (0.004, 0.0078), (-0.004, 0.0078), (-0.0062, 0.0055)], -0.0118, 0.0085, y=y0 + 0.0135, bevel=0.0008)
    for sx in (-1, 1):
        g.box('grey', (0.002, 0.0105, 0.0065), (sx * 0.0063, y0 + 0.0175, -0.0102), 0.0005)        # hinge lugs
        g.box('grey', (0.0024, 0.0085, 0.006), (sx * 0.0068, y0 + 0.0065, -0.0098), 0.0005)        # pin lugs (hold the lever's tabs)
    g.xcyl('steel', 0.0011, 0.0162, (0.0, y0 + 0.0198, -0.0112), 10)                                  # lever hinge pin
    for sx in (-1, 1): g.xcyl('steel', 0.0016, 0.0008, (sx * 0.0083, y0 + 0.0198, -0.0112), 10)          # its peened heads
    # SPOON (lever): hinge hook over the pin, flat over the top, then down the -z side hugging the body
    top = y0 + 0.0222; zl = -0.0112
    path = [(0.006, top - 0.002), (0.004, top), (-0.004, top), (-0.0095, top - 0.0005), (-0.0128, top - 0.0035), (-0.0134, y0 + 0.012), (-0.0134, y0 + 0.003)]
    yy = y0 + 0.001; lo = spoon_to if spoon_to is not None else body[0][0] + 0.02
    while yy > lo:
        path.append((-(surf_r(body, yy) + 0.0014), yy)); yy -= 0.003
    zt, yt = path[-1]; path += [(zt - 0.0012, yt - 0.003), (zt - 0.003, yt - 0.0052)]
    g.use('spoon', [0.0, y0 + 0.0198, zl])
    strip(g, 'grey', path, 0.0118, 0.0011)
    for sx in (-1, 1): g.box('grey', (0.0011, 0.006, 0.006), (sx * 0.0061, top - 0.0035, -0.0108), 0.0003)   # side cheeks that wrap the hinge pin
    g.box('grey', (0.0118, 0.0011, 0.0055), (0.0, top - 0.0035 - 0.0026, 0.004), 0.0003)                       # tail under the striker housing lip
    # PIN: straight pin through the pin lugs and the lever tabs, pull ring on +x, the jungle clip over the lever
    g.use('pin', [0.0, y0 + 0.0065, -0.0098])
    py, pz = y0 + 0.0065, -0.0098
    g.xcyl('steel', 0.0009, 0.0226, (0.0035, py, pz), 10)
    g.box('steel', (0.006, 0.0018, 0.0018), (-0.0108, py - 0.0006, pz), 0.0004)                                   # bent-over end on -x
    torus(g, 'steel', 0.0118, 0.0011, (0.0146 + 0.0118, py - 0.0012, pz), axis='z', seg=40, rseg=8)              # pull ring
    if two_pins:
        tz = pz + 0.003
        g.xcyl('steel', 0.0008, 0.019, (-0.002, py - 0.003, tz), 10)
        tri = [(0.0, 0.0), (0.0, 0.016), (-0.012, 0.008)]
        for (a, b) in zip(tri, tri[1:] + tri[:1]):
            L = math.hypot(b[0] - a[0], b[1] - a[1]); cz, cy2 = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            g.box('steel', (0.0016, L + 0.0016, 0.0016), (-0.0115, py - 0.003 - 0.008 + cy2, tz + cz - 0.001), 0.0005, rx=math.atan2(b[0] - a[0], b[1] - a[1]))
    else:
        # safety clip (the "jungle clip"): a spring strip from the fuze neck, over the lever, hooked behind it
        cy0 = y0 + 0.0005
        g.box('steel', (0.0035, 0.0007, 0.0225), (0.0, cy0, -0.0002), 0.0002)
        g.box('steel', (0.0035, 0.0062, 0.0007), (0.0, cy0 - 0.0028, -(surf_r(body, cy0 - 0.003) + 0.0029)), 0.0002)
        g.box('steel', (0.0035, 0.0007, 0.0035), (0.0, cy0 - 0.0057, -(surf_r(body, cy0 - 0.006) + 0.0016)), 0.0002)
    g.use('body')

# ---------------------------------------------------------------- M67 frag
def frag():
    g = Gun('u_frag')
    # steel body: a slightly egg-shaped 63.5 mm sphere (66 mm tall), threaded fuze well at the top; the weld seam round the middle
    B = [(-0.0335, 0.0), (-0.0332, 0.0052), (-0.0318, 0.0118), (-0.029, 0.0175), (-0.0245, 0.0236), (-0.018, 0.0281), (-0.009, 0.0311), (0.0, 0.0318),
         (0.009, 0.0311), (0.017, 0.0284), (0.0232, 0.0238), (0.0276, 0.0177), (0.0303, 0.0122), (0.0318, 0.0104), (0.0322, 0.0)]
    ylathe(g, 'od', B, seg=56)
    ylathe(g, 'od', [(-0.0012, 0.0316), (-0.0005, 0.03215), (0.0005, 0.03215), (0.0012, 0.0316)], seg=56)          # weld bead
    ylathe(g, 'od', [(-0.0334, 0.0), (-0.0336, 0.0035), (-0.0331, 0.0062), (-0.0328, 0.0)], seg=24)                   # bottom fill plug
    # yellow filler band + the printed label band (text drawn by the game)
    ylathe(g, 'band', [(0.0146, surf_r(B, 0.0146) + 0.0006), (0.0186, surf_r(B, 0.0186) + 0.0006)], seg=56, cap=False)
    ylathe(g, 'band', [(0.0146, surf_r(B, 0.0146) - 0.0002), (0.0146, surf_r(B, 0.0146) + 0.0006)], seg=56, cap=False)
    ylathe(g, 'band', [(0.0186, surf_r(B, 0.0186) + 0.0006), (0.0186, surf_r(B, 0.0186) - 0.0002)], seg=56, cap=False)
    ylathe(g, 'label', [(-0.0128, surf_r(B, -0.0128) + 0.0006), (-0.0035, surf_r(B, -0.0035) + 0.0006)], seg=56, cap=False)
    ylathe(g, 'label', [(-0.0128, surf_r(B, -0.0128) - 0.0002), (-0.0128, surf_r(B, -0.0128) + 0.0006)], seg=56, cap=False)
    ylathe(g, 'label', [(-0.0035, surf_r(B, -0.0035) + 0.0006), (-0.0035, surf_r(B, -0.0035) - 0.0002)], seg=56, cap=False)
    fuze(g, 0.0318, B)
    g.anch = dict(kind='grenade', h=0.093, r=0.0318, label=[-0.0128, -0.0035, 0.0318])
    return g.save()

# ---------------------------------------------------------------- M84 stun
def stun():
    g = Gun('u_stun')
    # hexagonal steel tube, 44.5 mm across, 98 mm long, 2 rows of round ports on each face; caps both ends
    R = 0.0222 / math.cos(math.pi / 6); y0, y1 = -0.052, 0.046
    hx = ylathe(g, 'metal', [(y0 + 0.004, R), (y1 - 0.004, R)], seg=-6, rot=math.pi / 6)
    def ports(g):
        for k in range(6):
            a = k / 6 * math.tau
            for yy in (-0.026, -0.006, 0.014, 0.032):
                cyl(g, 'poly', 0.0058, 0.008, (math.sin(a) * 0.0222, yy, math.cos(a) * 0.0222), yaw=a, pitch=math.pi / 2, seg=18)
    g.slots(hx, ports)
    ylathe(g, 'poly', [(y0 + 0.006, 0.0178), (y1 - 0.006, 0.0178)], seg=24)                                         # the inner charge seen through the ports
    for (ya, yb) in ((y0, y0 + 0.0045), (y1 - 0.0045, y1)):                                                            # end caps (rolled lips)
        ylathe(g, 'metal', [(ya, 0.0), (ya, R - 0.0012), (ya + 0.001, R + 0.0006), (yb - 0.001, R + 0.0006), (yb, R - 0.0012), (yb, 0.0)], seg=-6, rot=math.pi / 6)
    ylathe(g, 'metal', [(y0 - 0.0012, 0.0), (y0 - 0.0012, 0.011), (y0, 0.0128)], seg=28)
    ylathe(g, 'label', [(y0 + 0.0052, R + 0.0006), (y0 + 0.0125, R + 0.0006)], seg=-6, rot=math.pi / 6, cap=False)
    ylathe(g, 'top', [(y1 - 0.0047, R + 0.00065), (y1 - 0.0005, R + 0.00065)], seg=-6, rot=math.pi / 6, cap=False)
    fuze(g, y1 + 0.004, [(y0, R - 0.0005), (y1, R - 0.0005)], two_pins=True, spoon_to=-0.03)
    ylathe(g, 'grey', [(y1, 0.0094), (y1 + 0.0042, 0.0094)], seg=28)
    g.anch = dict(kind='grenade', h=0.123, r=0.0256, label=[y0 + 0.0052, y0 + 0.0125, R])
    return g.save()

# ---------------------------------------------------------------- M18 smoke
def m18():
    g = Gun('u_m18')
    r = 0.0318; y0, y1 = -0.06, 0.054
    ylathe(g, 'od', [(y0 + 0.002, 0.0), (y0 + 0.002, r - 0.0012), (y0 + 0.0035, r), (y1 - 0.0035, r), (y1 - 0.002, r - 0.0012), (y1 - 0.002, 0.0)], seg=56)
    for ya in (y0, y1 - 0.0045):                                                                                    # rolled seams
        ylathe(g, 'od', [(ya, 0.0), (ya, r - 0.0004), (ya + 0.0008, r + 0.0009), (ya + 0.0037, r + 0.0009), (ya + 0.0045, r - 0.0004), (ya + 0.0045, 0.0)], seg=56)
    for yy in (y0 + 0.024, y1 - 0.026): ylathe(g, 'od', [(yy, r), (yy + 0.0006, r + 0.0004), (yy + 0.0014, r + 0.0004), (yy + 0.002, r)], seg=56, cap=False)
    # painted top (smoke colour) and the label band
    tp = ylathe(g, 'top', [(y1 - 0.0045, 0.0), (y1 - 0.0045, r - 0.0003), (y1 + 0.0006, r - 0.0003), (y1 + 0.0006, 0.0)], seg=56)
    def holes(g):
        for k in range(4):
            a = k / 4 * math.tau + math.pi / 4
            g.ycyl('poly', 0.0042, 0.006, (math.cos(a) * 0.0185, y1 + 0.0006, math.sin(a) * 0.0185), 20)
    g.slots(tp, holes)
    for k in range(4):                                                                                              # tape over the holes, dark inside
        a = k / 4 * math.tau + math.pi / 4
        g.ycyl('poly', 0.0042, 0.0008, (math.cos(a) * 0.0185, y1 - 0.0022, math.sin(a) * 0.0185), 20)
    ylathe(g, 'band', [(y1 - 0.0125, r + 0.0006), (y1 - 0.0055, r + 0.0006)], seg=56, cap=False)
    ylathe(g, 'label', [(y0 + 0.0048, r + 0.0006), (y1 - 0.0128, r + 0.0006)], seg=56, cap=False)
    g.ycyl('poly', 0.0042, 0.0012, (0.0, y0 - 0.0001, 0.0), 20)                                                     # bottom hole tape
    fuze(g, y1 + 0.0026, [(y0, r), (y1, r)], spoon_to=y1 - 0.042)
    ylathe(g, 'grey', [(y1 - 0.001, 0.0101), (y1 + 0.0028, 0.0101)], seg=28)
    g.anch = dict(kind='grenade', h=0.1435, r=0.0318, label=[y0 + 0.0048, y1 - 0.0128, r])
    return g.save()

# ---------------------------------------------------------------- sticky grenade (SEMTEX)
def semtex():
    g = Gun('u_semtex')
    r = 0.0265; y0, y1 = -0.028, 0.03
    ylathe(g, 'od', [(y0, 0.0), (y0, r - 0.002), (y0 + 0.002, r), (y1 - 0.004, r), (y1 - 0.001, r - 0.003), (y1, 0.011), (y1, 0.0)], seg=48)
    for k in range(12):                                                                                             # grip ribs
        a = k / 12 * math.tau
        g.box('od', (0.0032, 0.042, 0.0026), (math.cos(a) * (r + 0.0006), -0.002, math.sin(a) * (r + 0.0006)), 0.0007, ry=-a)
    ylathe(g, 'band', [(y1 - 0.0085, r + 0.0006), (y1 - 0.0055, r + 0.0006)], seg=48, cap=False)
    # tacky foam pad underneath (the sticky part) with its rim
    ylathe(g, 'rubber', [(y0 + 0.001, 0.0), (y0 + 0.001, r - 0.001), (y0 - 0.003, r - 0.0015), (y0 - 0.0075, r - 0.006), (y0 - 0.0095, 0.012), (y0 - 0.0098, 0.0)], seg=48)
    ylathe(g, 'top', [(y0 - 0.0005, r + 0.0006), (y0 + 0.0035, r + 0.0006)], seg=48, cap=False)
    fuze(g, y1 + 0.004, [(y0, r), (y1, r)], spoon_to=y0 + 0.012)
    ylathe(g, 'grey', [(y1 - 0.001, 0.0101), (y1 + 0.0042, 0.0101)], seg=28)
    # status LED in a little bezel on the side of the fuze
    g.xcyl('led', 0.0021, 0.0026, (0.0096, y1 + 0.0105, 0.0), 14)
    g.xcyl('grey', 0.0031, 0.0016, (0.0088, y1 + 0.0105, 0.0), 16)
    g.anch = dict(kind='grenade', h=0.0855, r=0.0265)
    return g.save()

# ---------------------------------------------------------------- DECOY
def decoy():
    g = Gun('u_decoy')
    r = 0.024; y0, y1 = -0.05, 0.05
    can = ylathe(g, 'od', [(y0 + 0.012, r), (y1 - 0.012, r)], seg=48)
    def grille(g):
        for row in range(4):
            for k in range(14):
                a = (k + row * 0.5) / 14 * math.tau; yy = 0.008 + row * 0.0058
                cyl(g, 'poly', 0.0014, 0.004, (math.sin(a) * r, yy, math.cos(a) * r), yaw=a, pitch=math.pi / 2, seg=10)
    g.slots(can, grille)
    ylathe(g, 'poly', [(y0 + 0.013, r - 0.0018), (y1 - 0.013, r - 0.0018)], seg=32)
    ylathe(g, 'rubber', [(y0, 0.0), (y0, r - 0.003), (y0 + 0.002, r + 0.0012), (y0 + 0.0125, r + 0.0012), (y0 + 0.0135, r - 0.0004), (y0 + 0.0135, 0.0)], seg=48)
    for k in range(20):                                                                                             # knurled battery cap
        a = k / 20 * math.tau
        g.box('rubber', (0.0016, 0.0085, 0.0016), (math.cos(a) * (r + 0.0016), y0 + 0.0068, math.sin(a) * (r + 0.0016)), 0.0004, ry=-a)
    ylathe(g, 'rubber', [(y1 - 0.0135, 0.0), (y1 - 0.0135, r - 0.0004), (y1 - 0.0125, r + 0.0012), (y1 - 0.002, r + 0.0012), (y1, r - 0.004), (y1 + 0.001, 0.0)], seg=48)
    ylathe(g, 'band', [(-0.012, r + 0.0006), (-0.006, r + 0.0006)], seg=48, cap=False)
    ylathe(g, 'label', [(-0.034, r + 0.0006), (-0.015, r + 0.0006)], seg=48, cap=False)
    # LED dome, pull-tab switch, whip antenna with ferrule and ball tip
    ylathe(g, 'led', [(y1, 0.0045), (y1 + 0.0028, 0.0035), (y1 + 0.0038, 0.0)], seg=20)
    ylathe(g, 'grey', [(y1 - 0.0005, 0.0058), (y1 + 0.0012, 0.0058)], seg=20)
    g.box('band', (0.006, 0.0025, 0.012), (0.0, y1 + 0.0002, 0.0135), 0.0008)
    cyl(g, 'steel', 0.0024, 0.006, (0.0, y1 + 0.003, -0.0145), seg=14)
    cyl(g, 'steel', 0.0009, 0.072, (0.0, y1 + 0.006 + 0.036, -0.0145), seg=8)
    g.ycyl('rubber', 0.0019, 0.003, (0.0, y1 + 0.0425 + 0.036, -0.0145), 12)
    g.anch = dict(kind='device', h=0.18, r=0.0252, label=[-0.034, -0.015, r])
    return g.save()

# ---------------------------------------------------------------- MOTION SENSOR
def sensor():
    g = Gun('u_sensor')
    W, H, D = 0.072, 0.036, 0.052
    g.box('od', (W, H, D), (0.0, H / 2, 0.0), 0.006)
    for sx in (-1, 1):                                                                                               # rubber bumpers on the corners
        for sz in (-1, 1): g.box('rubber', (0.012, H - 0.004, 0.012), (sx * (W / 2 - 0.004), H / 2, sz * (D / 2 - 0.004)), 0.003)
    g.box('grey', (W - 0.012, 0.0025, D - 0.012), (0.0, H + 0.0008, 0.0), 0.0008)                                    # top plate
    for sx in (-1, 1):
        for sz in (-1, 1): g.ycyl('steel', 0.0016, 0.0012, (sx * 0.026, H + 0.0024, sz * 0.017), 12)
    # faceted PIR dome on the front face (-z) in a bezel
    g.box('grey', (0.03, 0.026, 0.004), (0.0, H / 2, -D / 2 - 0.0008), 0.0012)
    me = bpy.data.meshes.new('pir'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=0.0105)
    for v in bm.verts:
        if v.co.y > 0: v.co.y *= 0.55
        else: v.co.y = 0.0
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bm.to_mesh(me); bm.free()
    g.add(me, 'lens', 0, loc=g2b(0.0, H / 2, -D / 2 - 0.0026))
    # antenna (rubber duck) in a swivel, LED, adhesive pad under it
    g.ycyl('grey', 0.0045, 0.006, (0.026, H + 0.004, 0.012), 16)
    g.ycyl('rubber', 0.0032, 0.05, (0.026, H + 0.031, 0.012), 14, r2=0.0024)
    g.ycyl('rubber', 0.0026, 0.004, (0.026, H + 0.058, 0.012), 14)
    g.ycyl('led', 0.0024, 0.0022, (-0.025, H + 0.0028, 0.016), 14)
    g.box('rubber', (W - 0.01, 0.0025, D - 0.01), (0.0, -0.0008, 0.0), 0.0008)
    g.box('band', (0.034, 0.0006, 0.012), (-0.006, H + 0.0024, -0.006), 0.0002)
    g.anch = dict(kind='device', h=0.096, r=0.036)
    return g.save()

# ---------------------------------------------------------------- TROPHY SYSTEM
def trophy():
    g = Gun('u_trophy')
    # tripod: hub with three hinged legs and rubber feet
    ylathe(g, 'od', [(0.06, 0.0), (0.06, 0.03), (0.064, 0.034), (0.094, 0.034), (0.098, 0.03), (0.098, 0.0)], seg=40)
    for k in range(3):
        a = k / 3 * math.tau; ca, sa = math.cos(a), math.sin(a)
        g.box('metal', (0.018, 0.014, 0.012), (ca * 0.036, 0.07, sa * 0.036), 0.002, ry=-a)                           # hinge block
        L = math.hypot(0.13, 0.068); mx, my = ca * (0.04 + 0.065), 0.07 - 0.034
        g.box('metal', (L, 0.009, 0.014), (mx, my, sa * (0.04 + 0.065)), 0.002, ry=-a, rz=-math.atan2(0.068, 0.13))
        g.box('rubber', (0.03, 0.008, 0.022), (ca * 0.168, 0.004, sa * 0.168), 0.003, ry=-a)
    # mast with a locking collar
    ylathe(g, 'metal', [(0.098, 0.011), (0.29, 0.011)], seg=24)
    ylathe(g, 'grey', [(0.2, 0.0145), (0.212, 0.0145)], seg=24)
    g.box('grey', (0.012, 0.008, 0.01), (0.019, 0.206, 0.0), 0.002)
    ylathe(g, 'grey', [(0.284, 0.0), (0.284, 0.022), (0.296, 0.022), (0.296, 0.0)], seg=32)                         # turntable
    # turning head: radar block with 4 panels, two launch tubes, LED on top
    g.use('head', [0.0, 0.296, 0.0])
    g.box('od', (0.1, 0.062, 0.076), (0.0, 0.296 + 0.0312, 0.0), 0.006)
    for (sx, sz, ry) in ((0, -1, 0), (0, 1, math.pi), (-1, 0, -math.pi / 2), (1, 0, math.pi / 2)):
        w = 0.07 if sz else 0.05
        g.box('grey', (w, 0.042, 0.003), (sx * 0.0505, 0.296 + 0.036, sz * 0.0385), 0.001, ry=ry)
    for sx in (-1, 1):
        cyl(g, 'metal', 0.011, 0.09, (sx * 0.03, 0.296 + 0.082, -0.01), pitch=-0.6, seg=24)
        cyl(g, 'poly', 0.0085, 0.091, (sx * 0.03, 0.296 + 0.082, -0.01), pitch=-0.6, seg=20)
        g.box('od', (0.02, 0.03, 0.03), (sx * 0.03, 0.296 + 0.07, 0.004), 0.002)
    ylathe(g, 'led', [(0.296 + 0.0618, 0.006), (0.296 + 0.068, 0.0045), (0.296 + 0.0705, 0.0)], x=0.0, z=0.026, seg=18)
    g.anch = dict(kind='device', h=0.43, r=0.17)
    return g.save()

# ---------------------------------------------------------------- THROWING KNIFE
def knife():
    g = Gun('u_knife')
    # 229 mm one-piece 1055-type steel: spear blade to -z, flat tang with paracord wrap, lanyard hole at +z
    tip, ric, end = -0.118, -0.006, 0.111
    S = []
    for i in range(15):
        t = i / 14; z = tip + (ric - tip) * t
        w = 0.0145 * math.sin(min(1, t * 1.25) * math.pi / 2) ** 0.75 + 0.0001
        S.append((z, w * 0.62, w * 0.18, -w * 0.9))
    blade(g, 'steel', S, None, None, 0.0024)
    # flat tang (full thickness) from the ricasso to the end, with a rounded butt
    tang = g.prof('steel', fillet([(ric, 0.009), (end, 0.0085), (end, -0.011), (ric, -0.013)], [0.001, 0.005, 0.005, 0.001], 4), 0.0048, bevel=0.0005)
    g.slots(tang, lambda g: g.xcyl('poly', 0.0042, 0.02, (0.0, -0.001, end - 0.0105), 20))
    # paracord: 18 tight wraps, each a rounded band with a little twist, crossed on the edge side
    z0, z1, n = 0.008, 0.09, 18
    for i in range(n):
        z = z0 + (z1 - z0) * (i + 0.5) / n
        g.box('cord', (0.0092, 0.0255, 0.0044), (0.0, -0.001, z), 0.0019, rx=(0.13 if i % 2 else -0.13))
    g.box('cord', (0.0094, 0.004, 0.012), (0.0, -0.0145, z1 + 0.002), 0.0016)                                       # the knot under the handle
    g.anch = dict(kind='knife', h=0.229, r=0.016)
    return g.save()

# ---------------------------------------------------------------- MOLOTOV
def molotov():
    g = Gun('u_molotov')
    # 0.5 l round liquor bottle, 205 mm tall, 72 mm wide; centre of mass ~ 1/3 up, so the bottle stands from y -0.07
    yb = -0.07
    P = [(yb, 0.0), (yb, 0.028), (yb + 0.003, 0.0345), (yb + 0.012, 0.036), (yb + 0.105, 0.036), (yb + 0.125, 0.033), (yb + 0.148, 0.023),
         (yb + 0.162, 0.0145), (yb + 0.172, 0.012), (yb + 0.196, 0.0115), (yb + 0.198, 0.0135), (yb + 0.2045, 0.0135), (yb + 0.2055, 0.0)]
    ylathe(g, 'glass', P, seg=48)
    ylathe(g, 'glass', [(yb + 0.0015, 0.0), (yb + 0.0035, 0.012), (yb + 0.0075, 0.0)], seg=32)                       # punt in the base
    ylathe(g, 'fuel', [(yb + 0.004, 0.0), (yb + 0.004, 0.0335), (yb + 0.1, 0.0335), (yb + 0.1, 0.0)], seg=40)          # fuel, 2/3 full
    # rag: a twisted plug down the neck, a puffed top, a tail hanging down the side, tied with twine
    ylathe(g, 'cloth', [(yb + 0.17, 0.0), (yb + 0.17, 0.0095), (yb + 0.204, 0.0098), (yb + 0.212, 0.014), (yb + 0.222, 0.0125), (yb + 0.232, 0.0075), (yb + 0.236, 0.0)],
           seg=18, sx=1.0, sz=0.85)
    tail = [(0.006, yb + 0.212), (0.0135, yb + 0.208), (0.0168, yb + 0.198), (0.016, yb + 0.185), (0.0185, yb + 0.168), (0.026, yb + 0.152), (0.034, yb + 0.136)]
    strip(g, 'cloth', [(-z, y) for (z, y) in tail], 0.016, 0.0022, x=0.003)
    for i in range(3): ylathe(g, 'cord', [(yb + 0.1865 + i * 0.0026, 0.0125), (yb + 0.1875 + i * 0.0026, 0.0137), (yb + 0.1885 + i * 0.0026, 0.0125)], seg=28, cap=False)
    g.box('cord', (0.002, 0.012, 0.002), (0.0136, yb + 0.182, 0.0), 0.0008, rz=0.3)
    ylathe(g, 'label', [(yb + 0.03, 0.0365), (yb + 0.085, 0.0365)], seg=48, cap=False, sx=1, sz=1, rot=0)
    g.anch = dict(kind='bottle', h=0.236 + 0.07, r=0.036, label=[yb + 0.03, yb + 0.085, 0.036])
    return g.save()

WHICH = globals().get('ONLY', None)
res = {}
for f in (frag, stun, m18, semtex, decoy, sensor, trophy, knife, molotov):
    if WHICH and f.__name__ not in WHICH: continue
    try: res[f.__name__] = f()
    except Exception as e:
        import traceback; traceback.print_exc(); res[f.__name__] = 'ERR ' + str(e)
print('UTILITY', res)
