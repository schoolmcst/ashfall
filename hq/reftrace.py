# Trace part outlines from a side-on reference photo into game-coordinate (z, y) point lists for g.prof().
# python3 hq/reftrace.py <photo> <real length mm> <muzzle game z> name:z0,z1,y0,y1[:eps_mm] ...
#   Same env as refcmp.py (FLIP, CROP, ATHR, THR). The mask is clipped to each box, the biggest outline inside
#   is simplified (Douglas-Peucker, eps mm, default 0.6) and printed as a Python list (metres, bore at y 0.012).
#   HOLES=1 also prints inner outlines (e.g. the trigger guard opening).
import sys, os
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__)); import refcmp as R
photo, L, mz = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
P = 8.0; R.PX = P
A = R.ref(photo, L); ax, ay = R.muzzle_c(A)
def X(z): return ax - (z - mz) * 1000 * P
def Y(y): return ay - (y - 0.012) * 1000 * P
for spec in sys.argv[4:]:
    bits = spec.split(':'); name = bits[0]; z0, z1, y0, y1 = map(float, bits[1].split(','))
    eps = float(bits[2]) if len(bits) > 2 else 0.6
    xa, xb = sorted([int(X(z0)), int(X(z1))]); ya, yb = sorted([int(Y(y0)), int(Y(y1))])
    M = np.zeros(A.shape, np.uint8); xa, ya = max(xa, 0), max(ya, 0)
    M[ya:yb, xa:xb] = A[ya:yb, xa:xb]
    M = cv2.morphologyEx(M, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    cs, hier = cv2.findContours(M, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    if not cs: print(name, '= []  # nothing'); continue
    outs = [i for i in range(len(cs)) if hier[0][i][3] < 0]
    big = max(outs, key=lambda i: cv2.contourArea(cs[i]))
    sel = [big] + ([i for i in range(len(cs)) if hier[0][i][3] == big and cv2.contourArea(cs[i]) > 20 * P * P] if os.environ.get('HOLES') else [])
    for k, i in enumerate(sel):
        c = cv2.approxPolyDP(cs[i], eps * P, True)[:, 0, :]
        pts = [(round(mz + (ax - x) / 1000 / P, 4), round(0.012 - (y - ay) / 1000 / P, 4)) for x, y in c]
        print('%s%s = %s' % (name, '' if k == 0 else '_hole%d' % k, '[' + ', '.join('(%g, %g)' % p for p in pts) + ']'))
