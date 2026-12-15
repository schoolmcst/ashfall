# pack HQ2 exports (hq/out2/*.json) into game/src/hqdata2.js: one gzip blob (base64) + an index.
# per mesh: positions int16 (/16000), normals int8 x3, wear uint8 x4 (occlusion, convex edge, concave, -), indices uint16/32
import json, base64, struct, glob, os, sys, gzip, io
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'out2')
dst = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'game', 'src', 'hqdata2.js')
blob = io.BytesIO(); index = {}
def put(b):
    while blob.tell() % 4: blob.write(b'\0')
    o = blob.tell(); blob.write(b); return o
tris = 0
for f in sorted(glob.glob(os.path.join(src, '*.json'))):
    gid = os.path.basename(f)[:-5]; d = json.load(open(f)); parts = {}
    for part, mats in d['parts'].items():
        parts[part] = {}
        for m, g in mats.items():
            p, n, w, i = g['p'], g['n'], g['g'], g['i']
            assert max(abs(v) for v in p) < 32767, gid
            nv = len(p) // 3; W = 4 if nv > 65535 else 2
            parts[part][m] = [nv, len(i), W,
                put(struct.pack('<%dh' % len(p), *p)), put(struct.pack('<%db' % len(n), *[max(-127, min(127, v)) for v in n])),
                put(bytes(w)), put(struct.pack('<%d%s' % (len(i), 'I' if W == 4 else 'H'), *i))]
            tris += len(i) // 3
    index[gid] = {'parts': parts, 'pivots': d.get('pivots', {}), 'anch': d.get('anch', {})}
    if d.get('marks'): index[gid]['mk'] = d['marks']
raw = blob.getvalue(); gz = gzip.compress(raw, 9)
js = ('/* ================================================================== HQ2 weapon meshes (1.2.194): Blender, hq/guns_*.py with HQ2=1; packed by hq/hqpack2.py */\n'
      'const HQ2_INDEX = ' + json.dumps(index, separators=(',', ':')) + ';\nconst HQ2_BLOB = "' + base64.b64encode(gz).decode() + '";\n')
open(dst, 'w').write(js)
print(len(index), 'guns', tris, 'tris', len(raw) // 1024, 'KB raw', len(gz) // 1024, 'KB gz', len(js) // 1024, 'KB js')
