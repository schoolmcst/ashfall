# Find pieces of a gun that float (touch nothing else).  Uses hq/seat.py.
# Run with the bpy venv (needs mathutils):  python hq/partcheck.py [ids...]   (default: every gun in hq/out2 that is not att_*; ATT=1 adds attachments)
# Env: TOL (m, default 0.0004), JSON=<file> writes the report, SEAT=1 also seats the out2 files in place (same as a rebuild does).
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy   # noqa: F401  (makes mathutils importable)
import numpy as np
from mathutils import Vector
import seat
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out2')
TOL = float(os.environ.get('TOL', seat.TOL))

def check(d):
    isl = seat.build(d); loose, main = seat.groups(isl, TOL); out = []
    others = lambda g: [j for j in range(len(isl)) if j not in set(g)]
    for g in loose:
        P = np.concatenate([isl[i]['P'] for i in g]); c = (P.min(0) + P.max(0)) / 2; sz = (P.max(0) - P.min(0)) * 1000
        r = seat.nearest(isl, g, main, 0.02); gap = r[0] * 1000 if r else 99
        out.append(dict(c=[round(float(x), 4) for x in c], mm=[round(float(x), 1) for x in sz], tris=sum(isl[i]['n'] for i in g),
                        what=sorted({isl[i]['part'] + '/' + isl[i]['m'] for i in g}), gap=round(gap, 2)))
    out.sort(key=lambda x: -x['gap'])
    return len(isl), out

if __name__ == '__main__':
    ids = [a for a in sys.argv[1:] if not a.startswith('-')] or sorted(f[:-5] for f in os.listdir(OUT) if f.endswith('.json') and (os.environ.get('ATT') or not f.startswith('att_')))
    rep = {}; tot = 0
    for gid in ids:
        fn = os.path.join(OUT, gid + '.json'); d = json.load(open(fn))
        if os.environ.get('SEAT') == '1':
            n = seat.seat(d)
            if n: json.dump(d, open(fn, 'w'), separators=(',', ':'))
        n, loose = check(d); rep[gid] = loose; tot += len(loose)
        print('%-10s islands %5d  loose %d' % (gid, n, len(loose)))
        for l in loose: print('    gap %6.2f mm  c %s  mm %s  tris %d %s' % (l['gap'], l['c'], l['mm'], l['tris'], l['what']))
    print('TOTAL loose', tot)
    if os.environ.get('JSON'): json.dump(rep, open(os.environ['JSON'], 'w'), indent=1)
