# Print the photo's silhouette as runs per column in game coords (same alignment as refgrid.py).
# python3 hq/refruns.py <photo> <real length mm> <muzzle game z> <z0> <z1> [step mm]
#   Each line: z  then the y intervals (game metres, bore at 0.012) where the photo has the gun.
import sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(__file__)); import refcmp as R
photo, L, mz, z0, z1 = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5])
st = float(sys.argv[6]) if len(sys.argv) > 6 else 5
P = 4.0; R.PX = P
A = R.ref(photo, L); ax, ay = R.muzzle_c(A)
z = z0
while z <= z1 + 1e-9:
    x = int(round(ax - (z - mz) * 1000 * P))
    out = []
    if 0 <= x < A.shape[1]:
        c = A[:, x]; d = np.diff(np.concatenate([[0], c.astype(int), [0]]))
        s = np.nonzero(d == 1)[0]; e = np.nonzero(d == -1)[0]
        for a, b in zip(s, e):
            if b - a < 2: continue
            out.append('[%.3f %.3f]' % (0.012 - (b - 1 - ay) / 1000 / P, 0.012 - (a - ay) / 1000 / P))
    print('%.3f  %s' % (z, ' '.join(out))); z += st / 1000
