# Overlay a gun's HQ2 side silhouette on a real side-on reference photo, both at true scale.
# python3 hq/refcmp.py <gun id> <photo> <real overall length mm> <out.png> [ref left-trim mm] [ref right-trim mm]
#   The photo's gun must point right (muzzle right). Its outline is the non-background mask, scaled so the
#   outline is exactly the real length. Ours: hq/out2/<id>.json, all parts at their pivots. Both are lined up at
#   the muzzle and the bore height there. Red = only the photo, cyan = only ours, grey = both.
#   Also prints the top / bottom edge difference (mm) every 25 mm from the muzzle.
import json, sys
import numpy as np
from PIL import Image, ImageDraw
PX = 2.0  # px per mm

def ours(gid):
    d = json.load(open(gid if gid.endswith('.json') else 'hq/out2/%s.json' % gid))
    tris = []
    for part, mats in d['parts'].items():
        pv = d['pivots'].get(part, [0, 0, 0])
        for m in mats.values():
            p = np.array(m['p'], float).reshape(-1, 3) / 16000 + pv
            i = np.array(m['i']).reshape(-1, 3)
            tris.append(p[i])
    t = np.concatenate(tris)            # (n,3,3) game coords, -z forward
    u = -t[:, :, 2] * 1000; v = t[:, :, 1] * 1000   # mm, u grows toward the muzzle
    u -= u.max()                        # muzzle at 0
    W = int(-u.min() * PX) + 4; H = int((v.max() - v.min()) * PX) + 4
    img = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(img)
    for a, b in zip(u, v):
        dr.polygon([((x - u.min()) * PX + 2, (v.max() - y) * PX + 2) for x, y in zip(a, b)], fill=255)
    return np.array(img) > 0

def ref(path, L, trimL=0, trimR=0):
    im = np.asarray(Image.open(path).convert('RGB')).astype(int)
    bg = np.median(np.concatenate([im[0], im[-1], im[:, 0], im[:, -1]]), axis=0)
    m = np.abs(im - bg).sum(2) > 60
    ys, xs = np.nonzero(m); m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    s = L * PX / m.shape[1]
    out = Image.fromarray((m * 255).astype(np.uint8)).resize((int(m.shape[1] * s), int(m.shape[0] * s)), Image.BILINEAR)
    m = np.array(out) > 127
    if trimL or trimR: m[:, :int(trimL * PX)] = 0; m[:, m.shape[1] - int(trimR * PX):] = 0
    return m

def muzzle_c(m):
    xs = np.nonzero(m.any(0))[0]; x1 = xs.max(); cols = m[:, x1 - int(8 * PX):x1 + 1]
    ys = np.nonzero(cols.any(1))[0]; return x1, (ys.min() + ys.max()) / 2

def edges(m, x):
    c = m[:, x] if 0 <= x < m.shape[1] else np.zeros(1, bool)
    ys = np.nonzero(c)[0]; return (ys.min(), ys.max()) if len(ys) else (None, None)

if __name__ == '__main__':
    gid, photo, L, outp = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
    tl = float(sys.argv[5]) if len(sys.argv) > 5 else 0; tr = float(sys.argv[6]) if len(sys.argv) > 6 else 0
    A = ref(photo, L, tl, tr); B = ours(gid)
    ax, ay = muzzle_c(A); bx, by = muzzle_c(B)
    W = int(max(ax, bx)) + 40; H = int(max(ay, by) + max(A.shape[0] - ay, B.shape[0] - by)) + 40
    oy = int(max(ay, by)) + 20
    C = np.zeros((H, W, 3), np.uint8) + 255
    def put(M, mx, my, col):
        dx, dy = W - 20 - mx, oy - int(my)
        Z = np.zeros((H, W), bool); Z[dy:dy + M.shape[0], dx:dx + M.shape[1]] = M
        return Z
    a = put(A, ax, ay, 0); b = put(B, bx, by, 0)
    C[a & ~b] = (230, 60, 60); C[b & ~a] = (40, 190, 220); C[a & b] = (120, 120, 120)
    im = Image.fromarray(C); dr = ImageDraw.Draw(im)
    for mm in range(0, int(W / PX), 50):
        x = W - 20 - mm * PX; dr.line([(x, H - 12), (x, H - 4 if mm % 100 else H)], fill=(0, 0, 0))
    im.save(outp)
    print('photo L %.0f H %.0f | ours L %.0f H %.0f mm' % (A.shape[1] / PX, A.shape[0] / PX, B.shape[1] / PX, B.shape[0] / PX))
    print(' from muzzle mm: top diff / bottom diff (ours - photo, + = ours lower)')
    for mm in range(0, int(W / PX) - 20, 25):
        x = W - 20 - int(mm * PX)
        ta, ba = edges(a, x); tb, bb = edges(b, x)
        f = lambda p, q: '  -- ' if p is None or q is None else '%+5.0f' % ((q - p) / PX)
        print('  %4d  %s %s' % (mm, f(ta, tb), f(ba, bb)))
