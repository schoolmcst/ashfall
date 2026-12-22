# Stage 4: python bake.py <key> : the light game mesh, its texture layout, the baked maps and the packed export.
#   <key>.json  geometry (positions /16000, normals /127, uv2 /65535, cell, two bones + weight, indices, LOD, headwear start)
#   <key>_n.png tangent normals   <key>_d.png colour detail (sRGB-ish: 2 * t^2.2 = factor, or the colour itself)   <key>_m.png AO, roughness, own-colour
import sys, os, json, math, time, base64; t0 = time.time()
import bpy, bmesh, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import outfit, cloth, human
from gear import ss, Surf
from PIL import Image
from scipy.ndimage import gaussian_filter
key = sys.argv[1]; OUT = outfit.OUT; SZ = int(os.environ.get('SZ', 1024)); BUD = float(os.environ.get('BUD', 1.0))
CELL = dict(cloth=8, skin=0, vest=1, pack=2, helm=3, goggle=4, glove=5, boot=6, gun=7)
OWN = dict(cloth=(.17, .19, .12), vest=(.10, .105, .08), pack=(.1, .1, .08), helm=(.12, .13, .1), goggle=(.022, .022, .024), glove=(.03, .03, .03), boot=(.05, .04, .03), gun=(.09, .09, .10), skin=(.5, .3, .2))
log = lambda *a: print(f'[{time.time() - t0:.0f}s]', *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
B, C, K, SF = outfit.dress(key); BV = B['V']; BI = outfit.BI; nb = len(human.BONES); eyes = np.array(B['eye'])
rng = np.random.RandomState(7)
# ---- smooth value noise in 3D
def vnoise(P, f, seed=0):
    q = P * f + seed * 17.3; i = np.floor(q).astype(np.int64); u = q - i; u = u * u * (3 - 2 * u)
    def h(a, b, c): n = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791) ^ (seed * 7919); n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) & 0xffff) / 65535.0
    r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1): r = r + h(i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz) * (u[..., 0] if dx else 1 - u[..., 0]) * (u[..., 1] if dy else 1 - u[..., 1]) * (u[..., 2] if dz else 1 - u[..., 2])
    return r
def fbm(P, f, o=3, s=0): return sum(vnoise(P, f * 2 ** k, s + k) * .5 ** k for k in range(o)) / sum(.5 ** k for k in range(o))
# ---- the high-detail set
body = [[a for a, _ in f] for f in B['groups']['body']]; W = B['W']
hf = [f for f in body if W[f][:, BI['head']].mean() > .02 or (BV[f][:, 1].mean() > 1.52 and abs(BV[f][:, 0]).mean() < .10)]
hf = [f for f in hf if BV[f][:, 1].mean() > 1.588 and abs(BV[f][:, 0].mean()) < .092]
def sub(V, F): ids = sorted({a for f in F for a in f}); m = {a: i for i, a in enumerate(ids)}; return V[ids], [[m[a] for a in f] for f in F], ids
hv, hF, hid = sub(BV, hf)
hi = [dict(name='head', V=hv, F=hF, cell='skin', mat='skin', bone=None, hi=False, W=W[hid]), dict(name='tr', V=C['tr'][0], F=C['tr'][1], cell='cloth', mat='cloth', bone=None, hi=False), dict(name='sh', V=C['sh'][0], F=C['sh'][1], cell='cloth', mat='cloth', bone=None, hi=False)] + K.parts
for p in hi:
    T = []; 
    for f in p['F']:
        for i in range(1, len(f) - 1): T.append((f[0], f[i], f[i + 1]))
    p['T'] = np.array(T); V = p['V']; fn = np.cross(V[p['T'][:, 1]] - V[p['T'][:, 0]], V[p['T'][:, 2]] - V[p['T'][:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, p['T'][:, k], fn)
    p['N'] = N / (np.linalg.norm(N, axis=1)[:, None] + 1e-12)
hibv = lambda ps: BVHTree.FromPolygons([Vector(v) for p in ps for v in p['V']], sum(([tuple(int(a) + o for a in t) for t in p['T']] for p, o in zip(ps, np.cumsum([0] + [len(p['V']) for p in ps[:-1]]))), []))
ALL = hibv(hi)
# ---- light on every high vertex: how open it is (and the floor)
def ao(P, N, n=26, R=.30, ALL=ALL):
    g = math.pi * (3 - math.sqrt(5)); D = np.array([[math.cos(g * i) * math.sqrt(1 - z * z), z, math.sin(g * i) * math.sqrt(1 - z * z)] for i, z in ((i, 1 - (2 * i + 1) / n / 1) for i in range(n))]); out = np.ones(len(P))
    for i, (p, m) in enumerate(zip(P, N)):
        o = Vector(p + m * .0022); hit = tot = 0.
        for d in D:
            c = d @ m
            if c < .08: d = -d; c = -c
            if c < .08: continue
            tot += c; q = ALL.ray_cast(o, Vector(d), R)
            if q[0] is not None: hit += c * (1 - (q[3] / R)) ** .7
        out[i] = 1 - hit / max(tot, 1e-6)
    return out
BARE = hibv([p for p in hi if p['name'] not in ('helmet', 'hat', 'chin', 'ear')])   # hats and straps come off: their shade must not stay on the face
for p in hi: p['ao'] = ao(p['V'], p['N'], 18 if len(p['V']) > 5000 else 26, ALL=BARE if p['name'] in ('head', 'eye') else ALL)
for p in hi:   # under the arms the shade would only be right with the arms down
    if p['name'] == 'sh' or p.get('bone') == 'torso': k = ss(.12, .145, np.abs(p['V'][:, 0])) * ss(1.50, 1.44, p['V'][:, 1]); p['ao'] = p['ao'] * (1 - k) + k * (.72 + .28 * p['ao'])
log('ao done', sum(len(p['V']) for p in hi))
# a garment's points keep the bones of the spot they were cut from (nearest-body would glue a hanging sleeve to the leg)
from scipy.spatial import cKDTree
CW = {}; GW = {}; NW = .05   # the way a point faces counts too: a sleeve lies against the ribs
for g_ in ('tr', 'sh'):
    v_, f_, _i = cloth.submesh(B, 'helper-tights', outfit.CUT[g_]); W_ = W[_i]; o_ = cloth.mesh('cw', v_, f_); m_ = o_.modifiers.new('s', 'SUBSURF'); m_.levels = m_.render_levels = 2; cloth.apply(o_); P_ = cloth.verts(o_); bpy.data.objects.remove(o_)
    assert len(P_) == len(C[g_][0]), 'cloth and its cut differ'
    t_ = BVHTree.FromPolygons([Vector(v) for v in v_], f_); R_ = np.zeros((len(P_), nb))
    for i, v in enumerate(P_): q = f_[t_.find_nearest(Vector(v))[2]]; d = np.linalg.norm(v_[q] - v, axis=1); k = 1 / (d ** 2 + 1e-6); R_[i] = (W_[q] * k[:, None]).sum(0) / k.sum()
    hN_ = [q for q in hi if q['name'] == g_][0]['N']; CW[g_] = (cKDTree(np.hstack([C[g_][0], hN_ * NW])), R_); GW[g_] = R_
# ---- the light mesh: every part cut down to its share of triangles
stiff = hibv([p for p in hi if p.get('bone') == 'torso' and not p['hi'] and p['name'] not in ('antenna', 'hstrap')])
def covered(p, n): h = stiff.ray_cast(Vector(p + n * .0005), Vector(n), .05); return h[0] is not None
SHARE = {'head': 2300, 'tr': 2100, 'sh': 1900, 'eye': 70, 'boot': 620, 'sole': 110, 'glove': 820, 'helmet': None, 'hat': None}
def lowof(p):
    o = cloth.mesh(p['name'], p['V'], p['F']); me = o.data; F0 = len(p['T'])
    if p['name'] in GW:   # the bones travel through the simplifier as vertex groups
        for j in range(nb):
            g = o.vertex_groups.new(name=str(j)); q = GW[p['name']][:, j]
            for lv in range(1, 41):
                ids = np.where(np.round(q * 40) == lv)[0]
                if len(ids): g.add([int(x) for x in ids], lv / 40, 'REPLACE')
    if p['name'] == 'sh':
        bm = bmesh.new(); bm.from_mesh(me); N = p['N']; bm.verts.ensure_lookup_table(); cv = [covered(v, n) for v, n in zip(p['V'], N)]
        for _ in range(3): cv = [cv[v.index] and all(cv[e.other_vert(v).index] for e in v.link_edges) for v in bm.verts]
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(cv[v.index] for v in f.verts)], context='FACES'); bm.to_mesh(me); bm.free(); me.calc_loop_triangles(); F0 = len(me.loop_triangles)
    if p['name'] in ('tr', 'sh'): m = o.modifiers.new('s', 'CORRECTIVE_SMOOTH' if False else 'SMOOTH'); m.factor = .5; m.iterations = 3
    tgt = SHARE.get(p['name']) or max(16, F0 * (.55 if F0 < 150 else .42 if F0 < 400 else .34)); tgt *= BUD
    if tgt < F0: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tgt / F0; m.use_collapse_triangulate = True
    cloth.apply(o); return o
low = []
for p in hi:
    if p['hi']: continue
    o = lowof(p); o['pi'] = len(low); low.append((p, o))
def ntri(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
log('low tris', sum(ntri(o) for _, o in low), {p['name']: 0 for p, _ in low}.keys())
# ---- layout: clothes and the head are cut like clothes (front / back), hard pieces by angle
WT = {'head': 2.3, 'eye': 2.5, 'tr': .92, 'sh': .92, 'glove': 1.15, 'sole': .5, 'helmet': 1.1, 'hat': 1.1, 'plateF': 1.15, 'pouch': 1.1, 'tstrap': .7, 'kstrap': .7}
def seams(p, o):
    me = o.data; bm = bmesh.new(); bm.from_mesh(me); V = np.array([cloth.b2g(v.co) for v in bm.verts]); J = B['joints']
    def side(c, n):
        if p['name'] == 'tr': l = 0 if c[0] > 0 else 1; return (l if c[1] < .93 else l, n[2] > 0)
        if p['name'] == 'sh': arm = abs(c[0]) > J['arm'][0] - .02 and True; return ((1 if c[0] > 0 else 2) if arm else 0, n[2] > 0 if not arm else n[2] > 0)
        th = math.atan2(c[0], c[2] + .005); return (0, abs(th) < 1.95)
    N = {f.index: side(np.array(cloth.b2g(f.calc_center_median())), cloth.b2g(f.normal)) for f in bm.faces}
    # majority smoothing keeps the seams tidy
    for _ in range(4):
        N2 = {}
        for f in bm.faces:
            q = [N[g.index] for e in f.edges for g in e.link_faces if g is not f] + [N[f.index]]; N2[f.index] = max(set(q), key=q.count)
        N = N2
    for e in bm.edges: e.seam = len(e.link_faces) != 2 or N[e.link_faces[0].index] != N[e.link_faces[1].index]
    bm.to_mesh(me); bm.free()
for p, o in low:
    cloth.activate(o); o.data.uv_layers.new(name='u'); soft = p['name'] in ('tr', 'sh', 'head')
    if soft: seams(p, o)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    if soft: bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.002)
    else: bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.002)
    bpy.ops.object.mode_set(mode='OBJECT')
    # texel size: scale the part's layout to its real area, times its weight
    me = o.data; me.calc_loop_triangles(); uv = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); V = cloth.verts(o); T = np.array([t.loops[:] for t in me.loop_triangles]); TV = np.array([t.vertices[:] for t in me.loop_triangles])
    a3 = np.linalg.norm(np.cross(V[TV[:, 1]] - V[TV[:, 0]], V[TV[:, 2]] - V[TV[:, 0]]), axis=1).sum(); e1, e2 = uv[T[:, 1]] - uv[T[:, 0]], uv[T[:, 2]] - uv[T[:, 0]]; a2 = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum()
    uv *= math.sqrt(a3 / max(a2, 1e-12)) * WT.get(p['name'], 1.0); me.uv_layers[0].data.foreach_set('uv', uv.ravel())
for q in bpy.context.selected_objects: q.select_set(False)
for _, o in low: o.select_set(True)
bpy.context.view_layer.objects.active = low[0][1]; bpy.context.scene.tool_settings.use_uv_select_sync = True
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0022, shape_method='AABB' if False else 'CONVEX'); bpy.ops.object.mode_set(mode='OBJECT')
log('packed')
# ---- gather
def data(o):
    me = o.data; me.calc_loop_triangles(); uv = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); V = cloth.verts(o); N = cloth.normals(o)
    return V, N, uv, np.array([t.loops[:] for t in me.loop_triangles]), np.array([t.vertices[:] for t in me.loop_triangles])
nrm = np.zeros((SZ, SZ, 3)); nrm[..., 2] = 1; det = np.full((SZ, SZ, 3), .5 ** (1 / 2.2)); mat = np.zeros((SZ, SZ, 3)); mat[..., 0] = 1; mat[..., 1] = .85; cover_ = np.zeros((SZ, SZ), bool)
fl = [p for p in hi if p['hi']]
mouth = None
def skincol(P, N, A):
    e = eyes.mean(0); x, y, z = P[:, 0] - e[0], P[:, 1] - e[1], P[:, 2] - e[2]; n = len(P); c = np.ones((n, 3)); front = z > -.035
    fine = fbm(P, 260, 2, 3); c *= (.93 + .14 * fbm(P, 38, 3, 1))[:, None] * (.95 + .10 * fine)[:, None]
    red = lambda m, k: c.__imul__(1 + m[:, None] * (np.array([.10, -.16, -.16]) * k)[None])
    red(np.exp(-((np.abs(x) - .040) / .018) ** 2 - ((y + .040) / .016) ** 2) * front, 1.0); red(np.exp(-(x / .014) ** 2 - ((y + .038) / .012) ** 2) * front, 1.1); red(ss(.062, .072, np.abs(x)) * np.exp(-((y + .02) / .03) ** 2), .9)
    # lips: along the mouth line of this head
    lp = np.exp(-(np.abs(x) / .0245) ** 4 - ((y - LIP - .0016 * np.cos(x / .008)) / .0068) ** 4) * front; c *= 1 + lp[:, None] * np.array([-.20, -.44, -.40]); c *= (1 - .5 * np.exp(-(np.abs(x) / .024) ** 6 - ((y - LIP) / .0011) ** 2) * front)[:, None]
    # brows and lashes
    bx = np.abs(x); by = .0205 + .0035 * ss(.012, .036, bx) - .006 * ss(.038, .056, bx); br = np.exp(-((y - by) / (.0046 * (1 - .45 * ss(.03, .055, bx)))) ** 4) * ss(.010, .016, bx) * ss(.057, .046, bx) * front; br = br * (.45 + .75 * vnoise(P * np.array([1, .35, 1]), 900, 5)); c *= 1 - np.clip(br, 0, .92)[:, None] * np.array([.78, .82, .84])
    d = np.min([np.linalg.norm(P - q, axis=1) for q in eyes], 0); c *= (1 - .55 * ss(.0152, .0132, d))[:, None]; c *= 1 - (.16 * ss(.026, .015, d) * (y < 0))[:, None] * np.array([.6, 1, .8])
    # cropped hair
    th = np.abs(np.arctan2(P[:, 0], P[:, 2] + .005)); line = 1.846 - .010 * np.cos(th * 3) - .098 * ss(.95, 1.35, th) - .03 * ss(1.9, 2.6, th); h = ss(line - .006, line + .006, P[:, 1] + .006 * (fbm(P, 90, 2, 9) - .5)) * (1 - ss(.070, .078, np.abs(x)) * ss(.0, .01, z + .09) * 0)
    ear = (np.abs(P[:, 0]) > .0735) & (P[:, 1] < 1.80); h = np.where(ear, 0, h); g = .30 + .30 * vnoise(P * np.array([1, 1, 1]), 700, 4); c = c * (1 - h[:, None]) + h[:, None] * g[:, None] * np.array([.62, .60, .60])
    rough = .52 - .12 * np.exp(-(x / .03) ** 2) * front + .28 * h - .14 * lp; return c, rough
vh = [p for p in hi if p['name'] == 'head'][0]; 
# the mouth line: the deepest crease in the middle of the lower face
s_ = [(p, a) for p, a in zip(vh['V'], vh['ao']) if abs(p[0]) < .006 and 1.655 < p[1] < 1.725 and p[2] > .06]; LIP = min(s_, key=lambda q: q[1])[0][1] - eyes[0][1]; log('mouth at', LIP)
allV, allN, allU, allT, allC, allW, allP = [], [], [], [], [], [], []; vo = 0
srcF = [f for f in body]; bodyb = BVHTree.FromPolygons([Vector(v) for v in BV], srcF)
def grp(o):
    me = o.data; w = np.zeros((len(me.vertices), nb))
    for v in me.vertices:
        for g in v.groups: w[v.index, g.group] = g.weight
    w /= w.sum(1)[:, None] + 1e-9; E = np.array([e.vertices[:] for e in me.edges])
    for _ in range(3):
        a = np.zeros_like(w); n = np.zeros(len(w)); np.add.at(a, E[:, 0], w[E[:, 1]]); np.add.at(a, E[:, 1], w[E[:, 0]]); np.add.at(n, E[:, 0], 1); np.add.at(n, E[:, 1], 1); w = .5 * w + .5 * a / np.maximum(n, 1)[:, None]
    return w
def look(g, V, N): d, j = CW[g][0].query(np.hstack([V, N * NW]), k=4); k = 1 / (d ** 2 + 1e-7); return (CW[g][1][j] * k[..., None]).sum(1) / k.sum(1)[:, None]
def weights(p, V, N=None, o=None):
    if p['name'] in ('kneeS', 'kneeC', 'elbow'):   # pads sit on the joint: half way between the two bones
        w = np.zeros((len(V), nb)); b = p['bone']; w[:, BI[b]] = .5; w[:, BI[b.replace('knee', 'leg').replace('elbow', 'arm')]] = .5; return w
    if p['name'] == 'kstrap': return look('tr', V, N * np.array([1, 0, 1]))
    if p.get('bone'): w = np.zeros((len(V), nb)); w[:, BI[p['bone']]] = 1; nm = p['name']
    elif p['name'] in CW: w = grp(o)
    else:
        w = np.zeros((len(V), nb))
        for i, v in enumerate(V):
            q = bodyb.find_nearest(Vector(v)); f = srcF[q[2]]; d = np.linalg.norm(BV[f] - v, axis=1); k = 1 / (d ** 2 + 1e-6); w[i] = (W[f] * k[:, None]).sum(0) / k.sum()
    if p['name'] in CW:
        if p['name'] == 'sh': 
            for h, e in (('handL', 'elbowL'), ('handR', 'elbowR')): w[:, BI[e]] += w[:, BI[h]]; w[:, BI[h]] = 0
            lo = ss(1.09, 1.03, V[:, 1]) * (np.abs(V[:, 0]) < B['joints']['arm'][0]); t = w[:, BI['torso']].copy(); w[:, BI['torso']] -= t * lo; w[:, BI['hips']] += t * lo
        if p['name'] == 'tr':
            for h, e in (('footL', 'kneeL'), ('footR', 'kneeR')): w[:, BI[e]] += w[:, BI[h]]; w[:, BI[h]] = 0
            w[:, BI['hips']] += w[:, BI['torso']]; w[:, BI['torso']] = 0
    if p['name'] == 'glove': w = weights(dict(name='g_'), V); s = p['bone'][-1]; keep = w[:, BI['hand' + s]]; w[:] = 0; k = np.clip(keep * 1.5, 0, 1) * ss(.022, .0, V[:, 1] - B['joints']['hand'][1]); k = np.where(V[:, 1] < B['joints']['hand'][1] - .02, 1, k); w[:, BI['hand' + s]] = k; w[:, BI['elbow' + s]] = 1 - k
    if p['name'] == 'boot':
        s = p['bone'][-1]; k = ss(.085, .16, V[:, 1]); w[:] = 0; w[:, BI['knee' + s]] = k; w[:, BI['foot' + s]] = 1 - k
    return w
log('baking'); K3 = SZ
for pi, (p, o) in enumerate(low):
    V, N, uv, T, TV = data(o); own = [p] + fl; bv = hibv(own); off = np.cumsum([0] + [len(q['T']) for q in own]); cage = .014 if p['name'] in ('tr', 'sh') else .009 if p['name'] != 'eye' else .003
    HP = np.concatenate([q['V'] for q in own]); HN = np.concatenate([q['N'] for q in own]); HA = np.concatenate([q['ao'] for q in own]); HT = np.concatenate([q['T'] + s for q, s in zip(own, np.cumsum([0] + [len(q['V']) for q in own[:-1]]))]); who = np.concatenate([np.full(len(q['T']), i) for i, q in enumerate(own)])
    PX, PP, PN, TS, TT, HI = [], [], [], [], [], []
    for t, tv in zip(T, TV):
        q = uv[t] * SZ - .5; a, b, c = q; ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(ar) < 1e-9: continue
        x0, y0 = np.floor(q.min(0) - 1).astype(int); x1, y1 = np.ceil(q.max(0) + 1).astype(int); gx, gy = np.meshgrid(np.arange(max(x0, 0), min(x1, SZ - 1) + 1), np.arange(max(y0, 0), min(y1, SZ - 1) + 1)); gx = gx.ravel(); gy = gy.ravel()
        w1 = ((gx - a[0]) * (c[1] - a[1]) - (gy - a[1]) * (c[0] - a[0])) / ar; w2 = ((b[0] - a[0]) * (gy - a[1]) - (b[1] - a[1]) * (gx - a[0])) / ar; w0 = 1 - w1 - w2; pad = 1.2 / math.sqrt(abs(ar)) if False else 0
        ins = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6); e = np.maximum(0, -np.minimum(np.minimum(w0, w1), w2)); near = e * math.sqrt(abs(ar)) < 1.1; m = ins | (near & ~cover_[gy, gx])
        if not m.any(): continue
        gx, gy, w0, w1, w2 = gx[m], gy[m], w0[m], w1[m], w2[m]; cover_[gy[ins[m]], gx[ins[m]]] = True; w_ = np.stack([w0, w1, w2], 1)
        P3 = w_ @ V[tv]; N3 = w_ @ N[tv]; N3 /= np.linalg.norm(N3, axis=1)[:, None] + 1e-12
        d1, d2 = V[tv[1]] - V[tv[0]], V[tv[2]] - V[tv[0]]; u1, u2 = uv[t[1]] - uv[t[0]], uv[t[2]] - uv[t[0]]; dt = u1[0] * u2[1] - u1[1] * u2[0]; S = (d1 * u2[1] - d2 * u1[1]) / dt; Tn = (d2 * u1[0] - d1 * u2[0]) / dt; S /= np.linalg.norm(S) + 1e-12; Tn /= np.linalg.norm(Tn) + 1e-12
        PX.append(np.stack([gx, gy], 1)); PP.append(P3); PN.append(N3); TS.append(np.tile(S, (len(gx), 1))); TT.append(np.tile(Tn, (len(gx), 1)))
    if not PX: continue
    PX, PP, PN, TS, TT = (np.concatenate(q) for q in (PX, PP, PN, TS, TT)); n = len(PP); hN = PN.copy(); hP = PP.copy(); hA = np.ones(n); hw = np.zeros(n, int)
    # an arm hangs against the ribs: a spot on the sleeve must not pick up the vest's webbing, or the shirt's side the arm's patches
    hb_ = np.array([0] + [1 if str(q.get('bone')).startswith(('arm', 'elbow', 'hand')) else 2 for q in fl]); g0 = hibv([p]) if p['name'] == 'sh' else None; onarm = np.abs(PP[:, 0]) > B['joints']['arm'][0] - .012
    for i in range(n):
        o0 = Vector(PP[i] + PN[i] * cage); dr = Vector(-PN[i]); go = 0.; h = (None, None, None, None); bd = 9.
        if p['name'] not in ('tr', 'sh'): h = bv.ray_cast(o0, dr, cage * 2.2); bd = 0
        for _ in range(5 if bd else 0):   # the surface this spot stands for is the nearest one that faces the same way (not the sleeve lying on it)
            r_ = bv.ray_cast(o0 + dr * go, dr, cage * 2.2 - go)
            if r_[0] is None: break
            go += r_[3] + 1e-5; ok_ = r_[1] @ dr < -.25 and not (g0 and hb_[who[r_[2]]] == (2 if onarm[i] else 1)); e_ = (0 if ok_ and who[r_[2]] > 0 else abs(go - cage)) + (0 if ok_ else 1)
            if e_ < bd: bd = e_; h = r_
            if go > cage * 2.15: break
        if bd >= 1: h = (None, None, None, None)
        if h[0] is None: h = (g0 or bv).find_nearest(Vector(PP[i]), .03)
        if h[0] is None: continue
        f = HT[h[2]]; a, b, c = HP[f]; q = np.array(h[0]); v0, v1, v2 = b - a, c - a, q - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; dn = d00 * d11 - d01 * d01
        if dn < 1e-16: continue
        s1 = (d11 * d20 - d01 * d21) / dn; s2 = (d00 * d21 - d01 * d20) / dn; bw = np.array([1 - s1 - s2, s1, s2]); m = bw @ HN[f]
        if m @ PN[i] < -.2: continue
        hN[i] = m; hP[i] = q; hA[i] = bw @ HA[f]; hw[i] = who[h[2]]
    hN /= np.linalg.norm(hN, axis=1)[:, None] + 1e-12
    # fine surface, by material, as a bump on the high normal
    mats = np.array([q['mat'] or q['cell'] for q in own], object)[hw]; cells = np.array([q['cell'] for q in own], object)[hw]; col = np.ones((n, 3)); rough = np.full(n, .85); absk = np.zeros(n); amp = np.zeros(n); f1 = fbm(hP, 26, 3, 2); f2 = vnoise(hP, 420, 6)
    grad = np.stack([vnoise(hP, 520, 21), vnoise(hP, 520, 22), vnoise(hP, 520, 23)], 1) - .5
    for mt in set(mats):
        m = mats == mt; k = m.sum(); q = hP[m]
        if mt == 'skin': cc, rr = skincol(q, hN[m], hA[m]); col[m] = cc; rough[m] = rr; amp[m] = .10
        elif mt == 'eye':
            ce = eyes[np.argmin([np.linalg.norm(q - e, axis=1) for e in eyes], 0)]; d = q - ce; d /= np.linalg.norm(d, axis=1)[:, None]; a = np.hypot(d[:, 0], d[:, 1] + .02); iris = ss(.50, .46, a) * (d[:, 2] > 0); pup = ss(.20, .17, a) * (d[:, 2] > 0); rad = vnoise(np.stack([np.arctan2(d[:, 0], d[:, 1]) * 3, a * 0, a * 0], 1), 6, 8)
            c = np.array([.50, .45, .41]) * (1 - iris)[:, None] + iris[:, None] * np.array([.085, .05, .028]) * (.6 + .9 * rad)[:, None]; c *= (1 - .7 * np.exp(-((a - .47) / .05) ** 2) * (d[:, 2] > 0))[:, None]; c = c * (1 - pup)[:, None] + .004 * pup[:, None]; gl = np.exp(-((d[:, 0] - .14) / .06) ** 2 - ((d[:, 1] - .20) / .06) ** 2) * (d[:, 2] > 0); c += gl[:, None] * .7; col[m] = c; absk[m] = 1; rough[m] = .12
        elif mt in ('cloth', 'shemagh'):
            col[m] *= (.86 + .28 * f1[m])[:, None]; rough[m] = .92; amp[m] = .16
            if mt == 'shemagh': ch = (np.sin(q[:, 1] * 420 + 3 * f1[m]) * np.sin((q[:, 0] + q[:, 2]) * 420) > .15); col[m] *= np.where(ch, 1.25, .62)[:, None]
        elif mt == 'canvas': col[m] *= (.88 + .24 * f1[m])[:, None]; rough[m] = .84; amp[m] = .20
        elif mt == 'web': col[m] *= (.84 + .20 * f2[m])[:, None]; rough[m] = .78; amp[m] = .26
        elif mt == 'velcro': col[m] *= (.75 + .5 * f2[m])[:, None]; rough[m] = .97; amp[m] = .5
        elif mt == 'flag': col[m] = np.where((np.abs(q[:, 1] - q[:, 1].mean()) < .005)[:, None], np.array([.24, .30, .20]), np.array([.05, .07, .05])); absk[m] = 1
        elif mt in ('plastic', 'shell'): col[m] *= (.90 + .18 * f1[m])[:, None]; rough[m] = .52 if mt == 'plastic' else .72; amp[m] = .10
        elif mt == 'rubber': col[m] *= .9; rough[m] = .8; amp[m] = .1
        elif mt == 'leather': col[m] *= (.72 + .5 * f1[m])[:, None]; rough[m] = .56 + .2 * f1[m]; amp[m] = .22
        elif mt == 'glove': col[m] *= (.85 + .3 * f1[m])[:, None]; rough[m] = .8; amp[m] = .2
        elif mt == 'metal': rough[m] = .36; col[m] *= (.8 + .4 * f1[m])[:, None]
        elif mt == 'glass': rough[m] = .10; col[m] = np.array([.03, .035, .03]) + ss(.0, .06, q[:, 1] - q[:, 1].mean())[:, None] * np.array([.05, .05, .03]); absk[m] = 1
    # a detail piece whose colour is not this part's own swatch brings its own colour
    d = (cells != p['cell']) & (absk == 0)
    for c in set(cells[d]): m = d & (cells == c); col[m] *= np.array(OWN[c]); absk[m] = 1
    # dirt: dusty knees and boots, dark creases, pale worn edges
    y = hP[:, 1]
    if p['cell'] != 'skin':
        dust = ss(.62, .05, y) * (.25 + .75 * fbm(hP, 14, 3, 11)) * .55; rel = absk < .5; col = np.where(rel[:, None], col * (1 - dust[:, None]) + dust[:, None] * np.array([1.45, 1.25, 1.0]), col * (1 - .5 * dust[:, None]) + .5 * dust[:, None] * np.array([.16, .13, .09])); crease = ss(.55, .15, hA); col *= (1 - .38 * crease)[:, None]
        if p['mat'] in ('canvas', 'shell', 'plastic', 'leather', 'glove'): w = 1 - np.clip((hN * PN).sum(1), 0, 1); col *= (1 + .5 * ss(.05, .45, w) * f1)[:, None]
    hN = hN + grad * amp[:, None]; hN /= np.linalg.norm(hN, axis=1)[:, None]
    # into the frame the shader builds: n = S x + T y + N z
    M = np.stack([TS, TT, PN], 2); l = np.linalg.solve(M + np.eye(3) * 1e-9, hN[..., None])[..., 0]; l /= np.linalg.norm(l, axis=1)[:, None]; l[:, 2] = np.maximum(l[:, 2], .15); l /= np.linalg.norm(l, axis=1)[:, None]
    X, Y = PX[:, 0], PX[:, 1]; nrm[Y, X] = l; det[Y, X] = np.where(absk[:, None] > .5, np.clip(col, 0, 1) ** (1 / 2.2), np.clip(col / 2, 0, 1) ** (1 / 2.2)); mat[Y, X] = np.stack([hA, rough, absk], 1)
    # vertices: split where the layout splits
    w = weights(p, V, N, o); kk = {}; loc = []
    for t, tv in zip(T, TV):
        r = []
        for l_, v_ in zip(t, tv):
            k = (v_, round(uv[l_][0] * 65535), round(uv[l_][1] * 65535))
            if k not in kk: kk[k] = vo + len(kk); allV.append(V[v_]); allN.append(N[v_]); allU.append(k[1:]); allC.append(CELL[p['cell']]); allW.append(w[v_])
            r.append(kk[k])
        loc.append(r)
    vo += len(kk); allT.append(np.array(loc)); allP.append(p)
log('baked', 'coverage', cover_.mean().round(3), 'verts', vo)
# spread colours past the island edges
known = cover_.copy() | (mat[..., 0] < 1) | (np.abs(nrm[..., 0]) > 0)
for _ in range(10):
    for im in (): pass
    g = np.zeros((SZ, SZ)); acc = [np.zeros_like(a) for a in (nrm, det, mat)]
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
        k = np.roll(known, (dy, dx), (0, 1)); g += k
        for a, s in zip(acc, (nrm, det, mat)): a += np.roll(s, (dy, dx), (0, 1)) * k[..., None]
    m = ~known & (g > 0)
    for a, s in zip(acc, (nrm, det, mat)): s[m] = a[m] / g[m][:, None]
    known |= m
nrm /= np.linalg.norm(nrm, axis=2)[..., None]
sv = lambda a, n: Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{key}_{n}.png')
sv(nrm * .5 + .5, 'n'); sv(det, 'd'); sv(mat, 'm')
# ---- order: common parts first, then what a hat replaces
HWP = ('helmet', 'hat', 'chin', 'ear'); order = sorted(range(len(allT)), key=lambda i: allP[i]['name'] in HWP); T = np.concatenate([allT[i] for i in order]); hs = sum(len(allT[i]) for i in order if allP[i]['name'] not in HWP)
V, N, U, Cc, Wt = np.array(allV), np.array(allN), np.array(allU), np.array(allC), np.array(allW)
# ---- a far version: the same vertices, fewer triangles (kept inside each part, so the textures still fit)
def lod(ratio):
    import meshoptimizer as mo
    out = []; first = 0
    for i in order:
        t = allT[i].astype(np.uint32); ids, inv = np.unique(t, return_inverse=True); P = np.ascontiguousarray(V[ids], np.float32); ix = inv.reshape(-1).astype(np.uint32); r = max(ratio, 24 / len(t)); d = np.zeros_like(ix)
        n = mo.simplify(d, ix, P, target_index_count=max(12, int(len(ix) * min(1, r)) // 3 * 3), target_error=.25); f = ids[d[:n].reshape(-1, 3)]
        out.append(f)
        if allP[i]['name'] not in HWP: first += len(f)
    return np.concatenate(out), first
T1, hs1 = lod(.20); T2, hs2 = lod(.52); log('tris', len(T), 'far', len(T1), 'mid', len(T2), 'verts', len(V), 'headwear at', hs, hs1)
top2 = np.argsort(-Wt, 1)[:, :2]; w2 = np.take_along_axis(Wt, top2, 1); w2 /= w2.sum(1)[:, None]
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
g = dict(nv=len(V), p=b64(np.round(V * 16000).astype('<i2')), n=b64(np.round(N * 127).astype('i1')), u=b64(U.astype('<u2')), c=b64(Cc.astype('u1')), b=b64(top2.astype('u1')), w=b64(np.round(w2[:, 0] * 255).astype('u1')), i=b64(T.astype('<u2')), hs=hs * 3, i1=b64(T1.astype('<u2')), hs1=hs1 * 3, i2=b64(T2.astype('<u2')), hs2=hs2 * 3, joints=B['joints'], eye=eyes.tolist())
if True:
    X = outfit.extras(SF['HD'], SF['HS'], np.array([0, 1.80, -.005])); ex = {}
    for n, kit in X.items():
        L = []
        for q in kit.parts:
            o = cloth.mesh('x', q['V'], q['F']); at = q.get('a')
            if at is not None: a = o.data.attributes.new('a', 'FLOAT', 'POINT'); a.data.foreach_set('value', at)
            o.data.calc_loop_triangles(); nt = len(o.data.loop_triangles); tg = {'hat1': 1100, 'hat2': 700, 'hat3': 800, 'hat4': 700, 'beard': 1200, 'mask1': 600, 'mask2': 600, 'stub': 1000}.get(n, 420)
            m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tg / nt); m.use_collapse_triangulate = True; cloth.apply(o); me = o.data; me.calc_loop_triangles(); V_ = cloth.verts(o) - np.array([0, 1.78, 0]); N_ = cloth.normals(o); av = np.ones(len(V_))
            if at is not None and 'a' in me.attributes: me.attributes['a'].data.foreach_get('value', av)
            L.append(dict(m=q['cell'], p=b64(np.round(V_ * 16000).astype('<i2')), n=b64(np.round(N_ * 127).astype('i1')), a=b64(np.round(np.clip(av, 0, 1) * 255).astype('u1')) if at is not None else '', i=b64(np.array([t.vertices[:] for t in me.loop_triangles]).astype('<u2'))))
        ex[n] = L
    g['ex'] = ex
json.dump(g, open(f'{OUT}/{key}.json', 'w')); log('done', os.path.getsize(f'{OUT}/{key}.json'))
