# Stage 3: gear. Everything is laid on the dressed body: a Surf measures the body's outline by casting rays from an axis,
# and panels / ribbons / pouches are grown out of that surface, so vests, belts and pads follow the person under them.
import numpy as np, math, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.ndimage import gaussian_filter, map_coordinates
from cloth import g2b, b2g, mesh, verts
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
class Surf:
    """radius r(theta, h) of a shape round an axis. o origin, ax axis, f the direction of theta 0, theta grows towards ax x f"""
    def __init__(s, tris, o, ax, f, h0, h1, nt=180, nh=90, blur=(3, 3), push=0, sph=False):
        s.o = np.array(o, float); s.ax = np.array(ax, float); s.f = np.array(f, float); s.g = np.cross(s.ax, s.f); s.h0, s.h1, s.nt, s.nh, s.sph = h0, h1, nt, nh, sph
        V, F = tris; b = BVHTree.FromPolygons([Vector(p) for p in V], F); R = np.full((nh, nt), np.nan)
        for i in range(nh):
            for j in range(nt):
                p, d = s.ray(j / nt * 2 * math.pi, h0 + (h1 - h0) * i / (nh - 1)); far = 0.6
                h = b.ray_cast(Vector(p + d * far), Vector(-d), far * (1.0 if not sph else 1.0))
                if h[0] is not None: R[i, j] = far - h[3]
        for i in range(nh):   # holes: from the neighbours
            m = np.isnan(R[i]); 
            if m.all(): continue
            if m.any(): x = np.arange(nt); R[i, m] = np.interp(x[m], x[~m], R[i, ~m], period=nt)
        bad = np.isnan(R).all(1); idx = np.arange(nh)
        if bad.any(): 
            for j in range(nt): R[bad, j] = np.interp(idx[bad], idx[~bad], R[~bad, j])
        if push:   # stiff gear bridges the hollows: take the local maximum first
            from scipy.ndimage import maximum_filter; R = np.maximum(R, maximum_filter(R, size=push, mode=('nearest', 'wrap')) - 0.004)
        if blur: R = np.maximum(gaussian_filter(R, blur, mode=('nearest', 'wrap')), 0.02)
        s.R = R
    def ray(s, th, h):
        if s.sph:   # h = elevation
            c = math.cos(h); return s.o, (s.f * math.cos(th) + s.g * math.sin(th)) * c + s.ax * math.sin(h)
        return s.o + s.ax * h, s.f * math.cos(th) + s.g * math.sin(th)
    def r(s, th, h):
        th = np.asarray(th, float); h = np.asarray(h, float); a = np.mod(th / (2 * np.pi), 1) * s.nt; b = np.clip((h - s.h0) / (s.h1 - s.h0) * (s.nh - 1), 0, s.nh - 1)
        a, b = np.broadcast_arrays(a, b); R = np.concatenate([s.R, s.R[:, :1]], 1); return map_coordinates(R, [np.atleast_1d(b), np.atleast_1d(a)], order=1, mode='nearest').reshape(a.shape)
    def p(s, th, h, off=0.0):
        th = np.asarray(th, float); h = np.asarray(h, float); r = s.r(th, h) + off
        d = s.f * np.cos(th)[..., None] + s.g * np.sin(th)[..., None]
        if s.sph: d = d * np.cos(h)[..., None] + s.ax * np.sin(h)[..., None]; return s.o + d * r[..., None]
        return s.o + s.ax * h[..., None] + d * r[..., None]
    def rm(s, h): return float(np.mean(s.r(np.linspace(-0.5, 0.5, 9), np.full(9, h))))
def prof(d, r): t = np.clip(d / max(r, 1e-6), 0, 1); return np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1))
def spaced(a, b, r, n):
    """n+1 parameters 0..1 of a width w = b - a, bunched near the rounded edges"""
    w = max(abs(b - a), 1e-6); e = min(r / w, 0.45); k = [0, .08, .3, 1]; q = [e * t for t in k]; mid = np.linspace(e, 1 - e, max(n, 2) + 1)[1:-1]; return np.array(q + list(mid) + [1 - t for t in q[::-1]])
class Kit:
    """collects parts: dict(name, V, F, cell, bone, hi, low)"""
    def __init__(s): s.parts = []
    def add(s, V, F, cell, bone, hi=False, name='', mat=''):
        s.parts.append(dict(V=np.asarray(V, float), F=[list(f) for f in F], cell=cell, bone=bone, hi=hi, name=name, mat=mat)); return s.parts[-1]
    def panel(s, S, a0, a1, h0, h1, base, th, cell, bone, r=0.012, cr=0.0, nx=8, ny=8, hi=False, name='', mat='', w=None, puff=0.0, ths=None, ang=False):
        """a rounded slab on S: a0..a1 = arc length from theta 0 (metres; radians when ang), h0..h1 = height; base = gap, th = thickness;
        w(t) = half-width factor by height 0..1; cr = corner radius; puff = extra bulge in the middle"""
        rm = 1.0 if ang else S.rm((h0 + h1) / 2) + base; u = spaced(a0, a1, r, nx); v = spaced(h0, h1, r, ny); U, W = np.meshgrid(u, v)
        A = a0 + (a1 - a0) * U; H = h0 + (h1 - h0) * W; wd, ht = abs(a1 - a0), abs(h1 - h0)
        if ang: wd = wd * S.rm((h0 + h1) / 2)
        c = (a0 + a1) / 2
        if w is not None: A = c + (A - c) * np.vectorize(w)(W)
        dx = np.minimum(U, 1 - U) * wd; dy = np.minimum(W, 1 - W) * ht
        if cr:   # pull the corners in to a radius
            X = (U - .5) * wd; Y = (W - .5) * ht; qx = np.abs(X) - (wd / 2 - cr); qy = np.abs(Y) - (ht / 2 - cr); m = (qx > 0) & (qy > 0); L = np.maximum(np.maximum(qx, qy) / np.maximum(np.hypot(qx, qy), 1e-9), 0)
            X = np.where(m, np.sign(X) * (wd / 2 - cr + qx * L), X); Y = np.where(m, np.sign(Y) * (ht / 2 - cr + qy * L), Y); A = A + (X - (U - .5) * wd) / (rm if False else 1) / (wd / abs(a1 - a0)); H = H + (Y - (W - .5) * ht)
        z = th * prof(np.minimum(dx, dy), r) + puff * np.sin(np.pi * U) * np.sin(np.pi * W)
        if ths is not None: z = z * ths(U, W)
        P = S.p(A / rm, H, base + z); ny_, nx_ = U.shape; F = []
        flip = (a1 < a0) != (h1 < h0)
        for i in range(ny_ - 1):
            for j in range(nx_ - 1): q = [i * nx_ + j, i * nx_ + j + 1, (i + 1) * nx_ + j + 1, (i + 1) * nx_ + j]; F.append(q[::-1] if flip else q)
        return s.add(P.reshape(-1, 3), F, cell, bone, hi, name, mat)
    def ribbon(s, S, pts, w, th, cell, bone, base=0.002, n=24, hi=False, name='', mat='', ang=True):
        """a strap along (theta, h) points on S"""
        pts = np.array(pts, float); t = np.linspace(0, len(pts) - 1, n + 1); T = np.interp(t, range(len(pts)), pts[:, 0]); H = np.interp(t, range(len(pts)), pts[:, 1])
        k = np.array([.25, .5, .25])
        for _ in range(3): T[1:-1] = np.convolve(T, k, 'valid'); H[1:-1] = np.convolve(H, k, 'valid')
        C = S.p(T, H, base); d = np.gradient(C, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9
        N = S.p(T, H, base + .01) - C; N /= np.linalg.norm(N, axis=1)[:, None]; B = np.cross(d, N); B /= np.linalg.norm(B, axis=1)[:, None] + 1e-9
        cols = [(-w / 2, 0), (-w / 2, th), (w / 2, th), (w / 2, 0)]; P = np.stack([C + B * x + N * (y) for x, y in cols], 1); F = []
        for i in range(n):
            for j in range(3): F.append([i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + j + 1, i * 4 + j + 1][::-1])
        F += [[0, 1, 2, 3][::-1], [n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4][::-1]]
        return s.add(fixw(P.reshape(-1, 3), F)[0], fixw(P.reshape(-1, 3), F)[1], cell, bone, hi, name, mat)
    def tube(s, pts, r, cell, bone, k=8, hi=False, name='', mat='', cap=True):
        P = np.array(pts, float); n = len(P); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; up = np.array([0, 0, 1.0]) if abs(d[0][2]) < .8 else np.array([1.0, 0, 0]); V = []; rr = np.broadcast_to(r, (n,))
        for i in range(n):
            a = np.cross(d[i], up); a /= np.linalg.norm(a); b = np.cross(d[i], a); up = b if False else up
            for j in range(k): q = j / k * 2 * math.pi; V.append(P[i] + (a * math.cos(q) + b * math.sin(q)) * rr[i])
        F = [[i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j] for i in range(n - 1) for j in range(k)]
        if cap: F += [list(range(k))[::-1], [(n - 1) * k + j for j in range(k)]]
        return s.add(V, F, cell, bone, hi, name, mat)
    def box(s, c, d, cell, bone, r=0.004, rot=None, hi=False, name='', mat='', seg=2):
        """a bevelled box, centre c, size d"""
        import bmesh; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts: v.co = Vector((v.co.x * d[0], v.co.y * d[1], v.co.z * d[2]))
        if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, min(d) * .45), segments=seg, affect='EDGES', profile=.5)
        V = np.array([v.co[:] for v in bm.verts]); bm.verts.index_update(); F = [[v.index for v in f.verts] for f in bm.faces]; bm.free()
        if rot is not None: V = V @ np.asarray(rot).T
        return s.add(V + np.array(c), F, cell, bone, hi, name, mat)
    def ell(s, c, d, cell, bone, nu=16, nv=10, rot=None, hi=False, name='', mat='', cut=None):
        V = []; F = []
        for i in range(nv + 1):
            a = math.pi * i / nv
            for j in range(nu): b = j / nu * 2 * math.pi; V.append([math.sin(a) * math.sin(b) * d[0], math.cos(a) * d[1], math.sin(a) * math.cos(b) * d[2]])
        for i in range(nv):
            for j in range(nu): F.append([i * nu + j, (i + 1) * nu + j, (i + 1) * nu + (j + 1) % nu, i * nu + (j + 1) % nu])
        V = np.array(V); V = V if rot is None else V @ np.asarray(rot).T; return s.add(V + np.array(c), F, cell, bone, hi, name, mat)
def fixw(V, F):
    """orient a closed shape outwards"""
    V = np.asarray(V, float); c = V.mean(0); vol = 0
    for f in F:
        for i in range(1, len(f) - 1): vol += np.dot(V[f[0]] - c, np.cross(V[f[i]] - c, V[f[i + 1]] - c))
    return V, (F if vol >= 0 else [f[::-1] for f in F])
def Rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
