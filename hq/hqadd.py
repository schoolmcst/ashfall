# put light gun exports (hq/out/<id>.json) into game/src/hqdata.js without touching the others:  python3 hq/hqadd.py crossbow bongcannon
import json, base64, struct, os, sys
H = os.path.dirname(os.path.abspath(__file__)); fn = os.path.join(H, '..', 'game', 'src', 'hqdata.js'); s = open(fn).read()
k = s.index('const HQDATA = ') + 15; e = s.rindex(';'); D = json.loads(s[k:e]); b = lambda f, v: base64.b64encode(struct.pack('<%d%s' % (len(v), f), *v)).decode()
for gid in sys.argv[1:]:
    d = json.load(open(os.path.join(H, 'out', gid + '.json'))); parts = {}
    for part, ms in d['parts'].items():
        parts[part] = {}
        for m, g in ms.items():
            w = 4 if len(g['p']) // 3 > 65535 else 2
            parts[part][m] = {'p': b('h', g['p']), 'n': b('b', [max(-127, min(127, v)) for v in g['n']]), 'i': b('I' if w == 4 else 'H', g['i']), 'w': w}
    D[gid] = {'parts': parts, 'pivots': d.get('pivots', {}), 'anch': d.get('anch', {})}
    print(gid, d.get('tris'))
open(fn, 'w').write(s[:k] + json.dumps(D, separators=(',', ':')) + s[e:])
