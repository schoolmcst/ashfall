# ASHFALL gun part seating (1.2.210). Shared by hqlib.save2 (runs it on every HQ2 export) and hq/partcheck.py (reports).
# A gun's exported meshes (data['parts'][part][mat] = {p: int xyz /16000 relative to the part pivot, i: triangles}) are split
# into islands (triangles that share a vertex position). Two islands are joined when a vertex of one is within TOL of the other's
# surface or lies inside it (closed mesh). Everything not joined to the biggest group "floats".
# seat(data): a floating group whose gap to the main group is at most SNAP is moved straight onto it (gap + 0.3 mm, so it bites
# in): fit clearances like a pin 0.5 mm smaller than its hole, a sight 1 mm above its rail. Bigger gaps are left for the source
# to fix (partcheck lists them).
import math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np
TOL = 0.0004
SNAP = 0.0016
BITE = 0.0003

def islands(P, I):
    key = np.round(P * 16000).astype(np.int64)
    _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1)
    par = np.arange(inv.max() + 1)
    def f(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    T = inv[I]
    for a, b, c in T:
        ra, rb = f(a), f(b)
        if ra != rb: par[rb] = ra
        ra, rc = f(a), f(c)
        if ra != rc: par[rc] = ra
    root = np.array([f(x) for x in range(len(par))])
    rv = root[inv]          # root per vertex index
    tr = root[T[:, 0]]; out = []
    for r in np.unique(tr):
        ti = np.nonzero(tr == r)[0]; vi = np.nonzero(rv == r)[0]; out.append((vi, ti))
    return out

def inside(bvh, p):
    votes = 0
    for d in (Vector((1, 0.0013, 0.0007)), Vector((-0.0011, -1, 0.0017))):
        n, o = 0, Vector(p)
        for _ in range(64):
            loc, nor, idx, dist = bvh.ray_cast(o, d, 1.0)
            if loc is None: break
            n += 1; o = loc + d * 1e-6
        votes += n % 2
    return votes == 2

def build(data, skip=()):
    """islands of every part/material in game coordinates: list of dicts (part, m, vi, P, n, lo, hi, bvh)"""
    isl = []
    for part, mats in data['parts'].items():
        pv = np.array(data.get('pivots', {}).get(part, [0, 0, 0]), dtype=float)
        for m, g in mats.items():
            if m in skip or not g['i']: continue
            P = np.array(g['p'], dtype=float).reshape(-1, 3) / 16000 + pv; I = np.array(g['i'], dtype=np.int64).reshape(-1, 3)
            for vi, ti in islands(P, I):
                Q = P[vi]; remap = np.full(len(P), -1, dtype=np.int64); remap[vi] = np.arange(len(vi))
                tris = remap[I[ti]].tolist()
                isl.append(dict(part=part, m=m, vi=vi, P=Q, n=len(ti), lo=Q.min(0), hi=Q.max(0),
                                bvh=BVHTree.FromPolygons([Vector(q) for q in Q], tris, epsilon=0.0)))
    return isl

def touching(A, B, tol=TOL):
    if A['bvh'].overlap(B['bvh']): return True      # surfaces cross (a pin through a receiver: no vertex inside)
    S, L = (A, B) if len(A['P']) <= len(B['P']) else (B, A)
    msk = np.all(S['P'] >= L['lo'] - tol, 1) & np.all(S['P'] <= L['hi'] + tol, 1)
    cand = S['P'][msk]
    for q in cand:
        if L['bvh'].find_nearest(Vector(q), tol)[0] is not None: return True
    if len(cand) and any(inside(L['bvh'], q) for q in cand[:: max(1, len(cand) // 12)]): return True
    msk2 = np.all(L['P'] >= S['lo'] - tol, 1) & np.all(L['P'] <= S['hi'] + tol, 1)
    c2 = L['P'][msk2]
    for q in c2[:: max(1, len(c2) // 200)]:
        if S['bvh'].find_nearest(Vector(q), tol)[0] is not None: return True
    if len(c2) and any(inside(S['bvh'], q) for q in c2[:: max(1, len(c2) // 12)]): return True
    return False

def groups(isl, tol=TOL):
    N = len(isl); par = list(range(N))
    def f(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    lo = np.array([s['lo'] for s in isl]); hi = np.array([s['hi'] for s in isl])
    for a in range(N):
        A = isl[a]
        ov = np.nonzero(np.all(lo <= A['hi'] + tol, 1) & np.all(hi >= A['lo'] - tol, 1))[0]
        for b in ov:
            if b <= a or f(a) == f(b): continue
            if touching(A, isl[b], tol): par[f(b)] = f(a)
    gs = {}
    for i in range(N): gs.setdefault(f(i), []).append(i)
    main = max(gs.values(), key=lambda g: sum(isl[i]['n'] for i in g))
    return [g for g in gs.values() if g is not main], main

def nearest(isl, grp, targets, reach):
    """smallest distance from the group's vertices to the target islands: (dist, move vector) or None"""
    P = np.concatenate([isl[i]['P'] for i in grp]); lo, hi = P.min(0), P.max(0)
    best = None
    for j in targets:
        J = isl[j]
        if np.any(J['lo'] > hi + reach) or np.any(J['hi'] < lo - reach): continue
        for q in P:
            h = J['bvh'].find_nearest(Vector(q), reach if best is None else best[0])
            if h[0] is not None and (best is None or h[3] < best[0]): best = (h[3], np.array(h[0]) - q)
    return best

DIRS = [np.array(v, dtype=float) for v in ((0, -1, 0), (0, 1, 0), (0, 0, 1), (0, 0, -1), (1, 0, 0), (-1, 0, 0))]
def along(isl, grp, targets, reach):
    """move straight along an axis: (dist, unit dir) of the shortest ray from the group's vertices to the targets.
    Groups centred on x = 0 (sights, pins, posts) never move sideways, so they stay on the bore line."""
    P = np.concatenate([isl[i]['P'] for i in grp]); lo, hi = P.min(0), P.max(0)
    cen = abs(lo[0] + hi[0]) < 0.0004
    T = [isl[j] for j in targets if not (np.any(isl[j]['lo'] > hi + reach) or np.any(isl[j]['hi'] < lo - reach))]
    if not T: return None
    sub = P[:: max(1, len(P) // 500)]; best = None
    for d in DIRS[:4] if cen else DIRS:
        dv = Vector(d)
        for q in sub:
            o = Vector(q) - dv * 0.00005
            for J in T:
                h = J['bvh'].ray_cast(o, dv, reach if best is None else best[0])
                if h[0] is not None and (best is None or h[3] < best[0]): best = (h[3], d)
    return best

def seat(data, snap=SNAP, passes=5, log=None):
    moved = 0
    for _ in range(passes):
        isl = build(data); loose, main = groups(isl)
        if not loose: break
        ms = set(main); n0 = moved
        for grp in loose:
            r = along(isl, grp, ms, snap)
            if r is None: continue
            d, v = r
            mv = v * (d + BITE)
            for i in grp:
                s = isl[i]; g = data['parts'][s['part']][s['m']]['p']
                for k in s['vi']:
                    for a in range(3): g[k * 3 + a] = int(round(g[k * 3 + a] + mv[a] * 16000))
            moved += 1
            if log is not None: log.append((s['part'] + '/' + s['m'], [round(float(x), 4) for x in s['P'].mean(0)], round(d * 1000, 2)))
        if moved == n0: break
    return moved
