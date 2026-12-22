# ASHFALL HQ gun library: realistic part builders. Run inside Blender (via the R() helper).
# Game coordinates: x right, y up, -z toward the muzzle. Blender: bx = gx, by = -gz, bz = gy.
import bpy, bmesh, json, math, os
from mathutils import Vector, Matrix

HQ = os.path.join(os.path.expanduser('~'), 'Documents', 'ashfall', 'hq')
OUT = os.path.join(HQ, 'out'); PREV = os.path.join(HQ, 'previews')
for d in (OUT, PREV): os.makedirs(d, exist_ok=True)

# preview colours (the game uses its own materials keyed by these names)
MATCOL = {'metal': ((0.035, 0.037, 0.04), 0.85, 0.42), 'steel': ((0.16, 0.17, 0.18), 0.95, 0.3), 'poly': ((0.018, 0.018, 0.02), 0.0, 0.6),
          'wood': ((0.22, 0.09, 0.035), 0.0, 0.5), 'brass': ((0.6, 0.42, 0.12), 1.0, 0.3), 'tan': ((0.32, 0.26, 0.17), 0.0, 0.7),
          'od': ((0.12, 0.13, 0.08), 0.0, 0.7), 'grey': ((0.11, 0.115, 0.12), 0.6, 0.45), 'rubber': ((0.01, 0.01, 0.01), 0.0, 0.9),
          'lens': ((0.05, 0.1, 0.12), 0.5, 0.05)}

def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections): bpy.data.collections.remove(c)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)

def mat(k):
    m = bpy.data.materials.get('hq_' + k)
    if not m:
        m = bpy.data.materials.new('hq_' + k); m.use_nodes = True
        col, met, rough = MATCOL[k]
        b = next((nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED'), None)
        if b:
            b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = met; b.inputs['Roughness'].default_value = rough
        m.diffuse_color = (*col, 1)
    return m

def g2b(x, y, z): return Vector((x, -z, y))

# HQ2 (1.2.194): higher quality build + export with baked AO / edge data. Old scripts run unchanged.
HQ2 = bool(globals().get('HQ2', os.environ.get('HQ2')))
OUT2 = os.path.join(HQ, 'out2')
os.makedirs(OUT2, exist_ok=True)
def qseg(n): return -n if n < 0 else (min(72, int(n * 2.2)) if HQ2 else n)
def qbs(segs): return max(segs + 1, 3) if HQ2 else segs

def fillet(pts, r=0.003, n=4):
    """round the corners of a closed 2D polygon. r: radius for every corner, or a list per point (0 = sharp)"""
    out = []; N = len(pts)
    for i in range(N):
        rr = r[i] if isinstance(r, (list, tuple)) else r
        p0, p1, p2 = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % N])
        a, b = (p0 - p1), (p2 - p1)
        la, lb = a.length, b.length
        if rr <= 0 or la < 1e-9 or lb < 1e-9: out.append(tuple(p1)); continue
        a.normalize(); b.normalize()
        ang = math.acos(max(-1, min(1, a.dot(b))))
        if ang < 1e-3 or ang > math.pi - 1e-3: out.append(tuple(p1)); continue
        d = min(rr / math.tan(ang / 2), la * 0.45, lb * 0.45)
        s0, s1 = p1 + a * d, p1 + b * d
        for k in range(n + 1):     # quadratic bezier through the corner
            t = k / n; q = s0 * (1 - t) ** 2 + p1 * 2 * t * (1 - t) + s1 * t * t
            out.append((q.x, q.y))
    return out
def spline(ctrl, n=6):
    """Catmull-Rom through open control points (z, y)"""
    P = [Vector(c) for c in ctrl]; out = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            q = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
            out.append((q.x, q.y))
    out.append(tuple(P[-1])); return out

class Gun:
    """Collects parts. Each object is named part__mat__n. Parts other than 'body' are exported relative to their pivot."""
    def __init__(self, gid):
        clear(); self.id = gid; self.n = 0; self.pivots = {}; self.anch = {}
        self.col = bpy.data.collections.new(gid); bpy.context.scene.collection.children.link(self.col)
        self.part = 'body'
    def use(self, part, pivot=None):
        self.part = part
        if pivot is not None: self.pivots[part] = list(pivot)
        return self
    def add(self, me, m, bevel=0.0, segs=2, angle=35, loc=None, rot=None):
        self.n += 1
        o = bpy.data.objects.new('%s__%s__%d' % (self.part, m, self.n), me)
        o.data.materials.append(mat(m))
        if loc is not None: o.location = loc
        if rot is not None: o.rotation_euler = rot
        if getattr(self, '_cutq', None) is not None:
            o.name = 'cut__x__%d' % self.n; self._cutq.append(o); self.col.objects.link(o); o.hide_render = True; o.display_type = 'WIRE'; return o
        if bevel > 0:
            md = o.modifiers.new('bv', 'BEVEL'); md.width = bevel; md.segments = -segs if segs < 0 else qbs(segs); md.limit_method = 'ANGLE'; md.angle_limit = math.radians(angle); md.harden_normals = False
        self.col.objects.link(o)
        return o

    # ---------------- HQ2: boolean cuts. with g.cutting(): ... builds cutters; g.cut(target, cutters) subtracts them
    def cutting(self):
        g = self
        class _C:
            def __enter__(s): g._cutq = []; return g._cutq
            def __exit__(s, *a): s.q = g._cutq; g._cutq = None
        return _C()
    def cut(self, target, cutters):
        for c in cutters:
            md = target.modifiers.new('cut', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.solver = 'EXACT'; md.object = c
        # booleans first, bevel last
        bv = target.modifiers.get('bv')
        if bv:
            w, sg, ang = bv.width, bv.segments, bv.angle_limit; target.modifiers.remove(bv)
            md = target.modifiers.new('bv', 'BEVEL'); md.width = w; md.segments = sg; md.limit_method = 'ANGLE'; md.angle_limit = ang
        return target

    # ---------------- primitives
    def prof(self, m, pts, thick, x=0.0, bevel=0.0015, segs=3, angle=35):
        """side silhouette: pts are (z, y) in game coords, extruded across x (centred on x)"""
        me = bpy.data.meshes.new('p'); bm = bmesh.new()
        h = thick / 2
        a = [bm.verts.new(g2b(x - h, y, z)) for z, y in pts]
        b = [bm.verts.new(g2b(x + h, y, z)) for z, y in pts]
        n = len(pts)
        bm.faces.new(a[::-1]); bm.faces.new(b)
        for i in range(n):
            j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        return self.add(me, m, bevel, segs, angle)
    def prism(self, m, xy, z0, z1, bevel=0.0012, segs=2, angle=35, x=0.0, y=0.0):
        """cross-section xy (game x, y) swept along game z from z0 to z1"""
        me = bpy.data.meshes.new('q'); bm = bmesh.new()
        a = [bm.verts.new(g2b(x + px, y + py, z0)) for px, py in xy]
        b = [bm.verts.new(g2b(x + px, y + py, z1)) for px, py in xy]
        n = len(xy)
        bm.faces.new(a); bm.faces.new(b[::-1])
        for i in range(n):
            j = (i + 1) % n; bm.faces.new((a[i], b[i], b[j], a[j]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        return self.add(me, m, bevel, segs, angle)
    def box(self, m, size, center, bevel=0.0008, rx=0.0, ry=0.0, rz=0.0):
        w, h, d = size; cx, cy, cz = center
        me = bpy.data.meshes.new('b'); bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts: v.co.x *= w; v.co.y *= d; v.co.z *= h
        bm.to_mesh(me); bm.free()
        return self.add(me, m, bevel, 2, 40, loc=g2b(cx, cy, cz), rot=(rx, -rz, ry))
    def lathe(self, m, zr, x=0.0, y=0.0, seg=24, bevel=0.0, cap=True):
        """revolve (z, r) pairs around an axis parallel to game z through (x, y)"""
        me = bpy.data.meshes.new('l'); bm = bmesh.new(); seg = qseg(seg)
        rings = []
        for z, r in zr:
            ring = []
            for k in range(seg):
                a = k / seg * math.tau
                ring.append(bm.verts.new(g2b(x + math.cos(a) * r, y + math.sin(a) * r, z)))
            rings.append(ring)
        for i in range(len(rings) - 1):
            A, B = rings[i], rings[i + 1]
            for k in range(seg):
                l = (k + 1) % seg; bm.faces.new((A[k], A[l], B[l], B[k]))
        if cap:
            bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        return self.add(me, m, bevel, 1, 30)
    def tube(self, m, r, z0, z1, x=0.0, y=0.0, seg=20, r1=None):
        return self.lathe(m, [(z0, r), (z1, r if r1 is None else r1)], x, y, seg)
    def xcyl(self, m, r, length, center, seg=12):
        """pin / screw head lying across x"""
        cx, cy, cz = center; seg = qseg(seg)
        me = bpy.data.meshes.new('c'); bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=length)
        bm.to_mesh(me); bm.free()
        return self.add(me, m, 0, loc=g2b(cx, cy, cz), rot=(0, math.pi / 2, 0))
    def ycyl(self, m, r, length, center, seg=14, r2=None):
        cx, cy, cz = center; seg = qseg(seg)
        me = bpy.data.meshes.new('c'); bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=length)
        bm.to_mesh(me); bm.free()
        return self.add(me, m, 0, loc=g2b(cx, cy, cz))

    # ---------------- common assemblies
    def rail(self, z0, z1, y, w=0.0212, m='metal', x=0.0, side=0):
        """picatinny rail: base + cross slots. side: 0 top, 1 right, -1 left (rotated)"""
        if z0 < z1: z0, z1 = z1, z0          # 1.2.219: given front to back (seven rails had come out without teeth)
        L = z0 - z1
        if HQ2: return self.rail2(z0, z1, y, w, m, x, side)
        if side == 0:
            self.prism(m, [(-w / 2, 0), (w / 2, 0), (w / 2 + 0.002, 0.004), (w / 2 - 0.001, 0.0085), (-w / 2 + 0.001, 0.0085), (-w / 2 - 0.002, 0.004)], z1, z0, 0.0004, 1, x=x, y=y)
            n = int(L / 0.01)
            for i in range(n):
                self.box('poly' if m != 'poly' else 'metal', (w + 0.005, 0.003, 0.0045), (x, y + 0.0072, z0 - 0.005 - i * 0.01), 0)
        else:
            s = side
            self.prism(m, [(0, -w / 2), (0, w / 2), (s * 0.0085, w / 2 - 0.001), (s * 0.0085, -w / 2 + 0.001)], z1, z0, 0.0004, 1, x=x, y=y)
            n = int(L / 0.01)
            for i in range(n):
                self.box('poly', (0.003, w + 0.004, 0.0045), (x + s * 0.0072, y, z0 - 0.005 - i * 0.01), 0)
    def rail2(self, z0, z1, y, w, m, x, side):
        """HQ2 picatinny: a base up to the slot floor plus real teeth (10 mm pitch, 5.3 mm slots), spine groove on top"""
        L = z0 - z1; n = max(1, int(L / 0.01)); pad = (L - n * 0.01) / 2
        def P(pts):   # (across, up) -> (x, y) for this side (2 = under, teeth down)
            if side == 0: return [(a, u) for a, u in pts]
            if side == 2: return [(a, -u) for a, u in pts]
            return [(side * u, a) for a, u in pts]
        hw = w / 2
        base = [(-hw, 0), (hw, 0), (hw + 0.0012, 0.0022), (hw - 0.0004, 0.0046), (-hw + 0.0004, 0.0046), (-hw - 0.0012, 0.0022)]
        tooth = [(-hw, 0.004), (hw, 0.004), (hw + 0.0022, 0.0052), (hw + 0.0006, 0.0072), (hw - 0.0012, 0.0094), (-hw + 0.0012, 0.0094), (-hw - 0.0006, 0.0072), (-hw - 0.0022, 0.0052)]
        sx, sy = (x, y)
        self.prism(m, P(base), z1, z0, 0.0004, -1, x=sx, y=sy)
        for i in range(n):
            za = z0 - pad - i * 0.01 - 0.0024; zb = za - 0.0052
            self.prism(m, P(tooth), zb, za, 0.00035, -1, x=sx, y=sy)
        return None
    def bore(self, target, z, r, depth=0.03, x=0.0, y=0.0):
        """drill a muzzle bore into target (z = muzzle face, the hole goes toward +z)"""
        with self.cutting() as q: self.lathe('poly', [(z - 0.003, r), (z + depth, r)], x=x, y=y, seg=16)
        self._bored = getattr(self, '_bored', []) + [target]
        return self.cut(target, q)
    def autobore(self):
        """drill the muzzle of every gun: whatever body piece sits on the bore line at the muzzle gets a hole"""
        A = self.anch; L = A['len']; y = A.get('muzzleY', 0.0); r = max(0.0022, min(0.0075, A.get('barrelR', 0.008) * 0.5))
        bored = getattr(self, '_bored', [])
        hit = []
        for o in list(self.col.objects):
            part = o.name.split('__')[0]
            if part != 'body' or o in bored or o.type != 'MESH': continue
            bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
            xs = [v.x for v in bb]; zs = [v.z for v in bb]; ys = [-v.y for v in bb]   # game z = -blender y
            if min(xs) < -r and max(xs) > r and min(zs) < y - r and max(zs) > y + r and min(ys) <= -L + 0.012 and max(ys) > -L - 0.004:
                hit.append(o)
        for o in hit: self.bore(o, -L - 0.004, r, 0.035, y=y)
    def slots(self, target, fn):
        """cut whatever fn(g) builds out of target"""
        with self.cutting() as q: fn(self)
        return self.cut(target, q)
    def screw(self, x, y, z, r=0.0022, m='steel'):
        if HQ2:   # domed head with a hex socket
            s = 1 if x >= 0 else -1
            h = self.xcyl(m, r, 0.0016, (x, y, z), 10)
            with self.cutting() as q:
                self.xcyl('poly', r * 0.42, 0.003, (x + s * 0.0012, y, z), -6)
            self.cut(h, q); return h
        self.xcyl(m, r, 0.0016, (x, y, z), 10)

    # ---------------- export
    # 1.2.221: pieces that move when you shoot or reload (charging handles, bolts, hammers) become parts of their own: every piece that lies
    # fully inside one of the boxes (x0, x1, y0, y1, z0, z1) of MOVERS[gun] is moved to that part
    def movers(self):
        for part, piv, regs in MOVERS[self.id]:
            self.pivots[part] = list(piv); got = []
            for o in self.col.objects:
                pt, m, n = o.name.split('__')
                if pt != 'body' or not o.data.vertices: continue
                w = [o.matrix_basis @ v.co for v in o.data.vertices]
                b = (min(v.x for v in w), max(v.x for v in w), min(v.z for v in w), max(v.z for v in w), min(-v.y for v in w), max(-v.y for v in w))
                if any(b[0] >= r[0] and b[1] <= r[1] and b[2] >= r[2] and b[3] <= r[3] and b[4] >= r[4] and b[5] <= r[5] for r in regs):
                    o.name = '%s__%s__%s' % (part, m, n); got.append(m + n)
            print('MOVER', self.id, part, len(got), got)

    def save(self, preview=None):
        if preview is None: preview = globals().get('PREVIEW', False)
        data = {'parts': {}, 'pivots': self.pivots, 'anch': self.anch}
        if HQ2 and '_hq2_detail' in globals(): _hq2_detail(self)
        if HQ2 and self.anch.get('len') and not self.id.startswith('att_'): self.autobore()
        if HQ2 and self.id in MOVERS: self.movers()
        dg = bpy.context.evaluated_depsgraph_get()
        groups = {}
        for o in self.col.objects:
            part, m, _ = o.name.split('__')
            if part == 'cut': continue
            groups.setdefault((part, m), []).append(o)
        if HQ2: return save2(self, groups, dg, preview)
        tris = 0
        for (part, m), objs in groups.items():
            piv = self.pivots.get(part, [0, 0, 0])
            g = export_group(objs, dg, piv); tris += len(g['i']) // 3
            data['parts'].setdefault(part, {})[m] = g
        data['tris'] = tris
        with open(os.path.join(OUT, self.id + '.json'), 'w') as fh: json.dump(data, fh, separators=(',', ':'))
        if preview: render_preview(self)
        print('HQ', self.id, 'tris', tris)
        return tris

WN_KEEP = 0.0 if os.environ.get('WN') == '0' else 0.45
_AR_CH = [('ch', (0, 0, 0), [(-0.018, 0.018, 0.0205, 0.0286, 0.0295, 0.0575)])]
_AK = lambda y: [('bcg', (0, 0, 0), [(0.012, 0.035, y - 0.0042, y + 0.0042, -0.114, -0.102), (0.0095, 0.013, y - 0.0161, y - 0.0009, -0.1056, -0.0494)])]
_MP = [('ch', (0, 0, 0), [(-0.0395, -0.009, 0.036, 0.062, -0.292, -0.267)]), ('bcg', (0, 0, 0), [(0.009, 0.0135, 0.01, 0.024, -0.1056, -0.0564)])]
MOVERS = {'marc': _AR_CH, 'striker': _AR_CH, 'gale': _AR_CH, 'sentinel': _AR_CH, 'viper': _MP, 'whisper': _MP,
    'kv47': _AK(0.0185), 'hailstorm': _AK(0.026),
    'spectre': [('bcg', (0, 0, 0), [(0.0155, 0.033, 0.0065, 0.0185, -0.101, -0.0815), (0.0095, 0.0145, 0.0155, 0.0285, -0.058, -0.012)])],
    'talon': [('ch', (0, 0, 0), [(-0.043, -0.018, 0.0155, 0.0275, -0.2285, -0.216)]), ('bcg', (0, 0, 0), [(0.0185, 0.0225, -0.0015, 0.0095, 0.007, 0.063)])],
    'vanguard': [('bcg', (0, 0, 0), [(-0.0325, -0.0195, 0.0065, 0.0175, -0.1155, -0.1025)])],
    'arbiter': [('bcg', (0, 0, 0), [(0.0255, 0.0345, 0.0015, 0.0175, -0.1725, -0.1175), (0.0075, 0.0165, 0.019, 0.029, -0.025, -0.015)])],
    'wasp': [('bcg', (0, 0, 0), [(-0.0065, 0.0065, 0.0315, 0.0525, -0.0465, -0.0335)])],
    'kestrel': [('ch', (0, 0, 0), [(0.0235, 0.0335, 0.0065, 0.0175, -0.1685, -0.0815), (-0.0335, -0.0235, 0.0065, 0.0175, -0.1685, -0.0815)])],
    'bulwark': [('ch', (0, 0, 0), [(-0.0365, -0.0235, 0.0135, 0.0345, -0.2125, -0.1915)])],
    'hornet': [('ch', (0, 0, 0), [(-0.0175, 0.0175, 0.0255, 0.0325, 0.1175, 0.1285)])],
    'anvil': [('ch', (0, 0, 0), [(0.0235, 0.0435, -0.0115, 0.0015, -0.1745, -0.1495)])],
    'warden': [('bcg', (0, 0, 0), [(0.0285, 0.0545, 0.013, 0.030, 0.0815, 0.0985), (0.0215, 0.0275, -0.0045, 0.0165, -0.0615, 0.0115)])],
    'rampart': [('bcg', (0, 0, 0), [(0.011, 0.016, 0.0, 0.0215, -0.1025, -0.0215), (0.0145, 0.0435, 0.004, 0.0185, -0.0895, -0.0745)])],
    'mauler': [('ch', (0, 0, 0), [(-0.0425, -0.0255, 0.0405, 0.0515, -0.3365, -0.3235)])],
    'breacher': [('bcg', (0, 0, 0), [(0.0095, 0.015, 0.0055, 0.0195, -0.1635, -0.0925)])],
    'titan': [('ch', (0, 0, 0), [(0.0185, 0.0335, -0.083, -0.044, -0.142, -0.061)])],
    'magnum': [('ham', (0, 0.02, -0.002), [(-0.0045, 0.0045, 0.0265, 0.047, -0.009, 0.019)])],
    'longhorn': [('ham', (0, 0.008, 0.036), [(-0.0045, 0.0045, 0.009, 0.034, 0.027, 0.061)]), ('bcg', (0, 0, 0), [(0.0085, 0.0145, 0.005, 0.0155, -0.0905, -0.0225)])],
    'coach': [('ham', (0, 0, 0.002), [(0.0205, 0.0296, -0.007, 0.048, -0.005, 0.051)]), ('ham2', (0, 0, 0.002), [(-0.0296, -0.0205, -0.007, 0.048, -0.005, 0.051)])],
    'hawkeye': [('bolt', (0, 0.016, 0.03), [(-0.0145, 0.0805, -0.013, 0.031, 0.0335, 0.1005)])],
}

def corner_normals(me, angle=math.radians(34)):
    by_vert = {}
    for p in me.polygons:
        for vi in p.vertices: by_vert.setdefault(vi, []).append(p)
    cosA = math.cos(angle); out = {}
    for p in me.polygons:
        pn = p.normal
        for li, vi in zip(p.loop_indices, p.vertices):
            # weighted normals (AAA hard-surface trick): the biggest faces at a corner decide its normal, so flat panels
            # shade dead flat and the thin bevel strips carry the whole bend as a crisp highlight
            qs = [q for q in by_vert[vi] if q.normal.dot(pn) >= cosA]
            amax = max((q.area for q in qs), default=0.0)
            acc = Vector((0, 0, 0))
            for q in qs:
                if q.area >= amax * WN_KEEP: acc += q.normal * max(q.area, 1e-12)
            out[li] = acc.normalized() if acc.length > 1e-12 else pn.copy()
    return out

def export_group(objs, dg, piv):
    pos, nor, idx, lut = [], [], [], {}
    px, py, pz = piv
    for o in objs:
        oe = o.evaluated_get(dg); me = oe.to_mesh(); mw = o.matrix_world; mn = mw.to_3x3()
        cn = corner_normals(me); me.calc_loop_triangles()
        for t in me.loop_triangles:
            for li, vi in zip(t.loops, t.vertices):
                w = mw @ me.vertices[vi].co; n = (mn @ cn[li]).normalized()
                gp = (round((w.x - px) * 4000), round((w.z - py) * 4000), round((-w.y - pz) * 4000))
                gn = (round(n.x * 127), round(n.z * 127), round(-n.y * 127))
                key = gp + gn; k = lut.get(key)
                if k is None: k = len(pos) // 3; lut[key] = k; pos.extend(gp); nor.extend(gn)
                idx.append(k)
        oe.to_mesh_clear()
    return {'p': pos, 'n': nor, 'i': idx}

def render_preview(gun):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else sc.render.engine
    sc.render.resolution_x, sc.render.resolution_y = 1400, 560
    sc.render.film_transparent = False
    w = sc.world or bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get('Background')
    if bg: bg.inputs[0].default_value = (0.08, 0.085, 0.09, 1); bg.inputs[1].default_value = 1.0
    # bounds
    mn = Vector((1e9, 1e9, 1e9)); mx = -mn
    for o in gun.col.objects:
        for c in o.bound_box:
            v = o.matrix_world @ Vector(c); mn = Vector(map(min, mn, v)); mx = Vector(map(max, mx, v))
    ctr = (mn + mx) / 2; size = max(mx.y - mn.y, (mx.z - mn.z) * 2.5)
    cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = size * 1.08
    cam = bpy.data.objects.new('cam', cam_d); bpy.context.scene.collection.objects.link(cam)
    cam.location = ctr + Vector((1.5, 0, 0)); cam.rotation_euler = (math.pi / 2, 0, math.pi / 2)
    sc.camera = cam
    lights = []
    for loc, e in (((1.0, -0.5, 0.9), 220), ((0.9, 0.9, 0.2), 90), ((-0.8, 0.2, 1.0), 160)):
        ld = bpy.data.lights.new('l', 'AREA'); ld.energy = e; ld.size = 1.2
        lo = bpy.data.objects.new('l', ld); lo.location = ctr + Vector(loc); bpy.context.scene.collection.objects.link(lo)
        tr = lo.constraints.new('TRACK_TO'); tr.target = cam; tr.track_axis = 'TRACK_NEGATIVE_Z'
        lo.constraints.remove(tr); d = ctr - lo.location; lo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        lights.append(lo)
    sc.render.filepath = os.path.join(PREV, gun.id + '.png')
    bpy.ops.render.render(write_still=True)
    # 3/4 view
    cam_d.type = 'PERSP'; cam_d.lens = 70
    cam.location = ctr + Vector((size * 1.5, size * 1.15, size * 0.6)); d = ctr - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(PREV, gun.id + '_34.png')
    bpy.ops.render.render(write_still=True)
    for o in [cam] + lights: bpy.data.objects.remove(o, do_unlink=True)


def drum_mag(g, m, R, zf, zb, cy, cx=0.0, lever=True):
    """round drum magazine like the 75-round AK one: axis along the barrel, flat stamped face toward the muzzle (zf), ribbed
    shell going back to zb, hub with a bore, loading lever from the hub to the rim, clip plate with two rivets at the top"""
    L = zb - zf; e = 0.0028; pr = [(zb - 0.0015, 0.0004), (zb - 0.0015, 0.36 * R), (zb - 0.0015, 0.4 * R), (zb, 0.43 * R), (zb, 0.47 * R), (zb, 0.8 * R), (zb, 0.84 * R), (zb - 0.0025, 0.885 * R), (zb - 0.007, 0.9 * R)]
    n = 4; z0, z1 = zb - 0.008, zf + 0.012; st = (z0 - z1) / n
    for k in range(n):   # four rolled ribs, the shell steps out a little toward the front
        a = z0 - k * st; r = R * (0.955 + 0.045 * k / (n - 1))
        if not HQ2: pr += [(a, r - e), (a - st * 0.3, r), (a - st * 0.65, r)]; continue   # light version for the guns in other soldiers' hands
        pr += [(a, r - e), (a - st * 0.18, r - 0.0006), (a - st * 0.3, r), (a - st * 0.62, r), (a - st * 0.74, r - 0.0006), (a - st * 0.92, r - e)]
    pr += [(zf + 0.0105, R - e), (zf + 0.009, R - 0.0008), (zf + 0.0075, R), (zf + 0.0035, R), (zf + 0.0012, R - 0.0012), (zf, R - 0.0036), (zf, R * 0.915), (zf + 0.0014, R * 0.885),   # rolled lip, then the face
           (zf + 0.0014, R * 0.5), (zf - 0.0004, R * 0.47), (zf - 0.0004, R * 0.37), (zf + 0.0006, R * 0.35), (zf + 0.0006, 0.0004)]
    if not HQ2: pr = pr[2:4] + [pr[5]] + pr[7:7 + 3 * n + 1] + [(zf + 0.0075, R), (zf + 0.0012, R - 0.0012), (zf, R * 0.915), (zf + 0.0014, R * 0.885), (zf + 0.0014, R * 0.5), (zf - 0.0004, R * 0.46)]
    g.lathe(m, pr, x=cx, y=cy, seg=32 if HQ2 else 20)
    if HQ2: g.lathe('steel' if m == 'metal' else 'metal', [(zf + 0.0024, R * 0.878), (zf + 0.0012, R * 0.878), (zf + 0.0009, R * 0.868), (zf + 0.0009, R * 0.84), (zf + 0.0009, R * 0.54), (zf + 0.0009, R * 0.5), (zf + 0.0024, R * 0.49)], x=cx, y=cy, seg=32, cap=False)   # bright stamped face
    h = zf + 0.0012; r1 = R * 0.17
    if not HQ2: g.lathe('steel', [(h, r1 * 1.2), (h - 0.0082, r1 * 1.1)], x=cx, y=cy, seg=12); g.prism(m, [(-0.0125, R + 0.004), (0.0125, R + 0.004), (0.013, R * 0.66), (-0.013, R * 0.66)], zf - 0.0016, zf + 0.004, 0, x=cx, y=cy); return
    g.lathe('steel', [(h, r1 * 1.5), (h - 0.003, r1 * 1.5), (h - 0.0036, r1 * 1.4), (h - 0.0036, r1), (h - 0.0082, r1), (h - 0.009, r1 * 0.92), (h - 0.009, r1 * 0.5), (h - 0.0045, r1 * 0.46), (h - 0.0045, 0.0004)], x=cx, y=cy, seg=22)
    P = lambda r, a: (math.cos(a) * r, math.sin(a) * r)
    if lever:   # teardrop arm: wraps the hub, runs out to the rim
        A0 = math.radians(132); ux, uy = math.cos(A0), math.sin(A0); rr = R * 0.3; tip = R * 0.8
        ln = [(-uy * w + ux * d, ux * w + uy * d) for d, w in [(rr * 0.6, rr * 0.8), (tip * 0.62, R * 0.125), (tip * 0.95, R * 0.1), (tip, R * 0.06), (tip, -R * 0.06), (tip * 0.95, -R * 0.1), (tip * 0.62, -R * 0.125), (rr * 0.6, -rr * 0.8)]]
        ln += [P(rr, A0 - math.radians(d)) for d in range(70, 300, 20)]
        g.prism(m, ln, zf - 0.0026, zf + 0.002, 0.0008, x=cx, y=cy)
        c, d = P(tip * 0.88, A0); g.lathe('steel', [(zf - 0.002, 0.0026), (zf - 0.0036, 0.0024), (zf - 0.0042, 0.0015)], x=cx + c, y=cy + d, seg=12)
    # clip plate over the top of the face
    g.prism(m, [(-0.0125, R + 0.004), (0.0125, R + 0.004), (0.0165, R * 0.74), (0.013, R * 0.66), (-0.013, R * 0.66), (-0.0165, R * 0.74)], zf - 0.0016, zf + 0.004, 0.0006, x=cx, y=cy)
    for sx in (-1, 1): g.lathe('steel', [(zf - 0.001, 0.0027), (zf - 0.0026, 0.0025), (zf - 0.0032, 0.0014)], x=cx + sx * 0.0078, y=cy + R * 0.79, seg=12)
    if HQ2:
        for k in range(14):   # stamped round-count dashes
            a = math.radians(100 + k * 24.5)
            if abs((math.degrees(a) - 90 + 180) % 360 - 180) < 22 or abs((math.degrees(a) - 132 + 180) % 360 - 180) < 14: continue
            c, d = P(R * 0.77, a); g.box('steel' if m == 'metal' else 'metal', (0.0075, 0.0016, 0.0018), (cx + c, cy + d, zf + 0.0008), 0.0004, rz=a)
        for k in range(6):
            a = math.radians(140 + k * 40); c, d = P(R * 0.42, a); g.lathe(m, [(zf + 0.0002, 0.0014), (zf - 0.001, 0.0011)], x=cx + c, y=cy + d, seg=10)

# ================================================================== HQ2 export: AO + convex/concave edge data per vertex
from mathutils.bvhtree import BVHTree
def _dirs(n=24):
    out = []; ga = math.pi * (3 - math.sqrt(5))
    for i in range(n):
        z = 1 - (i + 0.5) / n; r = math.sqrt(max(0, 1 - z * z)); a = i * ga
        out.append(Vector((math.cos(a) * r, math.sin(a) * r, z)))
    return out
_HEMI = _dirs(28)
def split_smears(me, mw, bvh, longer=0.02, near=0.007, diff=0.3):
    """The shade is stored per corner, so on a long triangle a dark corner used to smear all the way across. Long edges whose
    two ends differ a lot get a cut `near` metres from the darker end (twice at most)."""
    bm = bmesh.new(); bm.from_mesh(me); mn = mw.to_3x3(); changed = False
    def ao(co, n):
        t1 = n.orthogonal().normalized(); t2 = n.cross(t1); org = co + n * 0.0004; hit = tot = 0.0
        for d in _HEMI:
            loc, nn, ii, dist = bvh.ray_cast(org, (t1 * d.x + t2 * d.y + n * d.z).normalized(), 0.03)
            if loc is not None: hit += d.z * (1 - dist / 0.03) ** 0.5
            tot += d.z
        return 1 - hit / tot
    for rnd in range(2):
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3]); bm.normal_update(); cache = {}
        def at(v, f):
            n = (mn @ f.normal).normalized(); k = (v.index, round(n.x * 20), round(n.y * 20), round(n.z * 20))
            if k not in cache: cache[k] = ao(mw @ v.co, n)
            return cache[k]
        bm.verts.index_update(); ed, pc = [], {}
        for e in bm.edges:
            L = e.calc_length()
            if L < longer or not e.link_faces: continue
            dd = max((at(e.verts[0], f) - at(e.verts[1], f) for f in e.link_faces if f.calc_area() > 1e-9), key=abs, default=0)
            if abs(dd) < diff: continue
            ed.append(e); pc[e] = near / L if dd < 0 else 1 - near / L
        if not ed: break
        changed = True; bmesh.ops.bisect_edges(bm, edges=ed, cuts=1, edge_percents=pc)
    if not changed: bm.free(); return me
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    m2 = bpy.data.meshes.new('split'); bm.to_mesh(m2); bm.free(); m2.calc_loop_triangles(); return m2
def save2(gun, groups, dg, preview):
    import time; t0 = time.time()
    # one BVH over every visible piece (world space) for occlusion
    verts, polys = [], []
    meshes = {}
    for (part, m), objs in groups.items():
        for o in objs:
            oe = o.evaluated_get(dg); me = oe.to_mesh(); mw = o.matrix_world.copy()
            me.calc_loop_triangles(); meshes[o.name] = (me, mw, oe)
            if o.data.vertices and '__rubber__' not in o.name:      # (grip caps are meant to shrink) a cut that failed takes the whole piece with it: its box must stay about as big
                bx = lambda M: [max(v.co[i] for v in M.vertices) - min(v.co[i] for v in M.vertices) if M.vertices else 0 for i in range(3)]
                if any(q < p * 0.6 - 0.002 for p, q in zip(bx(o.data), bx(me))): print('ERR PART SHRANK', gun.id, o.name, [round(x, 3) for x in bx(o.data)], [round(x, 3) for x in bx(me)])
            if m in ('lens', 'bglass', 'bwater'): continue   # see-through: no shade on what is inside
            b = len(verts); verts.extend(mw @ v.co for v in me.vertices)
            polys.extend(tuple(b + i for i in t.vertices) for t in me.loop_triangles)
    bvh = BVHTree.FromPolygons(verts, polys, epsilon=0.0)
    for k in list(meshes):   # 1.2.219: no shade smears across long flat triangles
        me, mw, oe = meshes[k]; meshes[k] = (split_smears(me, mw, bvh), mw, oe)
    data = {'parts': {}, 'pivots': gun.pivots, 'anch': gun.anch, 'v': 2}
    tris = 0
    for (part, m), objs in groups.items():
        piv = gun.pivots.get(part, [0, 0, 0]); px, py, pz = piv
        pos, nor, gw, idx, lut = [], [], [], [], {}
        for o in objs:
            me, mw, oe = meshes[o.name]; mn = mw.to_3x3()
            cn = corner_normals(me)
            # convexity per vertex from its neighbours (bevel bands light up), in metres-independent units
            nb = {}
            for e in me.edges:
                a, b = e.vertices; nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
            cv = {}
            for v in me.vertices:
                ns = nb.get(v.index, ()); 
                if not ns: cv[v.index] = 0.0; continue
                acc = 0.0
                for u in ns:
                    d = v.co - me.vertices[u].co; L = d.length
                    if L > 1e-7: acc += v.normal.dot(d) / L
                cv[v.index] = acc / len(ns)
            aoc = {}
            for t in me.loop_triangles:
                for li, vi in zip(t.loops, t.vertices):
                    w = mw @ me.vertices[vi].co; n = (mn @ cn[li]).normalized()
                    gp = (round((w.x - px) * 16000), round((w.z - py) * 16000), round((-w.y - pz) * 16000))
                    gn = (round(n.x * 127), round(n.z * 127), round(-n.y * 127))
                    key = gp + gn; k = lut.get(key)
                    if k is None:
                        ak = (vi, gn)
                        if ak not in aoc:
                            # hemisphere occlusion within 3 cm
                            t1 = n.orthogonal().normalized(); t2 = n.cross(t1)
                            org = w + n * 0.0004; hit = 0.0; tot = 0.0
                            for d in _HEMI:
                                rd = (t1 * d.x + t2 * d.y + n * d.z).normalized(); wgt = d.z
                                loc, nn, ii, dist = bvh.ray_cast(org, rd, 0.03)
                                if loc is not None: hit += wgt * (1 - dist / 0.03) ** 0.5
                                tot += wgt
                            aoc[ak] = 1 - hit / tot
                        ao = aoc[ak]; c = cv[vi]
                        k = len(pos) // 3; lut[key] = k; pos.extend(gp); nor.extend(gn)
                        gw.extend((int(max(0, min(255, (1 - ao) * 255))), int(max(0, min(255, c * 900))), int(max(0, min(255, -c * 900))), 80 if o.get('grain') else 0))   # 80 = upright grain (wooden pistol grips)
                    idx.append(k)
        for o in objs: meshes[o.name][2].to_mesh_clear()
        tris += len(idx) // 3
        data['parts'].setdefault(part, {})[m] = {'p': pos, 'n': nor, 'g': gw, 'i': idx}
    data['tris'] = tris
    if os.environ.get('SEAT') != '0':   # 1.2.210: close small fit gaps so no piece floats (hq/seat.py)
        try:
            import sys as _s; _d = os.path.dirname(os.path.abspath(OUT2))
            if _d not in _s.path: _s.path.insert(0, _d)
            import seat; lg = []; n = seat.seat(data, log=lg)
            if n: print('HQ2 seat', gun.id, n, 'pieces', lg[:12])
        except Exception as e: print('SEAT FAIL', gun.id, e)
    if gun.anch.get('len') and not gun.id.startswith('att_'):
        try: data['marks'] = place_marks(gun, groups, meshes)
        except Exception as e: print('MARKS FAIL', gun.id, e)
    with open(os.path.join(OUT2, gun.id + '.json'), 'w') as fh: json.dump(data, fh, separators=(',', ':'))
    print('HQ2', gun.id, 'marks', len(data.get('marks', [])) , 'tris', tris, 'sec %.1f' % (time.time() - t0))
    return tris

# 1.2.197 MARKINGS: find flat spots for engravings (maker stamp, serial, selector letters, mag round marks, barrel text).
# Everything here is in GAME coordinates (x right, y up, -z forward); the game projects canvas text onto the mesh at runtime.
MARK_OK = {'metal', 'steel', 'poly', 'tan', 'od', 'grey'}
def place_marks(gun, groups, _meshes):
    dg = bpy.context.evaluated_depsgraph_get()
    bv = {}
    for (part, m), objs in groups.items():
        if part in ('irons', 'cut') or m == 'lens': continue
        V, P, M = bv.setdefault(part, ([], [], []))
        for o in objs:
            oe = o.evaluated_get(dg); me = oe.to_mesh(); mw = o.matrix_world; me.calc_loop_triangles()
            b = len(V); V.extend(Vector(((mw @ v.co).x, (mw @ v.co).z, -(mw @ v.co).y)) for v in me.vertices)
            for t in me.loop_triangles: P.append(tuple(b + i for i in t.vertices)); M.append(m)
            oe.to_mesh_clear()
    trees = {p: (BVHTree.FromPolygons(V, P, epsilon=0.0), M) for p, (V, P, M) in bv.items() if P}
    A = gun.anch; L = A['len']; hr = A.get('hand_r', [0, -0.08, 0.05]); hl = A.get('hand_l') or [0, -0.01, -L * 0.45]
    my = A.get('muzzleY', 0.0); ry = A.get('railY', my + 0.02)
    def hit(tree, mats, side, y, z, want):
        o = Vector((side * 0.4, y, z)); dv = Vector((-side, 0, 0))
        loc, n, i, d = tree.ray_cast(o, dv, 0.8)
        if loc is None or n.x * side < 0.86 or mats[i] not in want: return None
        for t2, _m2 in trees.values():
            if t2 is tree: continue
            l2, n2, i2, d2 = t2.ray_cast(o, dv, d - 0.0004)
            if l2 is not None: return None
        return loc.x
    def find(part, side, y0, y1, z0, z1, sizes, want=None, py=None, pz=None, tol=0.00025, step=0.003):
        want = want or getattr(gun, 'mark_ok', MARK_OK)
        if part not in trees: return None
        tree, mats = trees[part]
        py = (y0 + y1) / 2 if py is None else py; pz = (z0 + z1) / 2 if pz is None else pz
        for (w, h) in sizes:
            best = None
            y = y0
            while y <= y1 + 1e-9:
                z = z0
                while z <= z1 + 1e-9:
                    x0 = hit(tree, mats, side, y, z, want)
                    if x0 is not None:
                        ok = True
                        for fy in (-0.6, -0.3, 0, 0.3, 0.6):
                            for fz in (-0.56, -0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42, 0.56):
                                x = hit(tree, mats, side, y + fy * h, z + fz * w, want)
                                if x is None or abs(x - x0) > tol: ok = False; break
                            if not ok: break
                        if ok:   # 1.2.219: then every 1.4 mm (a pin head used to slip through the coarse grid)
                            ny_, nz_ = int(h * 1.3 / 0.0014) + 1, int(w * 1.16 / 0.0014) + 1
                            for iy in range(ny_ + 1):
                                for iz in range(nz_ + 1):
                                    x = hit(tree, mats, side, y + (iy / ny_ - 0.5) * 1.3 * h, z + (iz / nz_ - 0.5) * 1.16 * w, want)
                                    if x is None or abs(x - x0) > tol: ok = False; break
                                if not ok: break
                        if ok:
                            sc = ((y - py) / 0.02) ** 2 + ((z - pz) / 0.05) ** 2
                            if best is None or sc < best[0]: best = (sc, x0, y, z)
                    z += step
                y += step
            if best:
                piv = gun.pivots.get(part, [0, 0, 0])
                return [round(best[1] - piv[0], 5), round(best[2] - piv[1], 5), round(best[3] - piv[2], 5), side, w, h, part]
        return None
    out = []
    def add(kind, r):
        if r: out.append([kind] + r)
    zr0 = min(hl[2] + 0.02, hr[2] - 0.05); zr1 = hr[2] + 0.04
    big = [(0.07, 0.016), (0.055, 0.013), (0.042, 0.011), (0.032, 0.009), (0.024, 0.007)]
    rp = 'slide' if 'slide' in trees else 'body'
    yA = hr[1] + 0.02; yB = max(ry, my) + 0.01
    add('stamp', find(rp, -1, yA, yB, zr0 - 0.06, zr1, big, py=(yA + yB) / 2 + 0.005, pz=(zr0 + zr1) / 2 - 0.02))
    add('stampR', find(rp, 1, yA, yB, zr0 - 0.06, zr1, big[1:], py=(yA + yB) / 2 + 0.005, pz=(zr0 + zr1) / 2 - 0.02))
    add('sel', find('body', -1, hr[1] + 0.025, hr[1] + 0.075, hr[2] - 0.07, hr[2] + 0.02, [(0.024, 0.013), (0.018, 0.01), (0.014, 0.008)], want={'metal', 'grey', 'steel'}, py=hr[1] + 0.045, pz=hr[2] - 0.025))
    add('serial', find('body', -1, hr[1] - 0.01, hr[1] + 0.04, zr0 - 0.08, hr[2] - 0.01, [(0.03, 0.0055), (0.022, 0.0045), (0.016, 0.0038)], want={'metal', 'grey', 'steel'}, py=hr[1] + 0.012, pz=hr[2] - 0.06))
    if 'mag' in trees:
        piv = gun.pivots.get('mag', [0, 0, 0])
        add('mag', find('mag', -1, piv[1] - 0.17, piv[1] - 0.02, piv[2] - 0.06, piv[2] + 0.06, [(0.012, 0.06), (0.01, 0.045), (0.008, 0.032), (0.007, 0.022)], py=piv[1] - 0.07, pz=piv[2], tol=0.0012))
    add('brl', find('body', -1, my - 0.004, my + 0.004, -L + 0.03, -L * 0.55, [(0.05, 0.0042), (0.036, 0.0036), (0.026, 0.003)], want={'steel', 'metal'}, py=my, pz=-L * 0.8, tol=0.0009, step=0.002))
    return out

# HQ2 per-gun detail pass
if HQ2: exec(open(os.path.join(HQ, 'hqdetail.py')).read(), globals())
