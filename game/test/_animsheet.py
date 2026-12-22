# contact sheets from _anim.js pictures: python3 test/_animsheet.py <dir> <tag> [columns]
import sys, glob, os
from PIL import Image, ImageDraw
d, tag = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
rows = {}
for f in sorted(glob.glob(os.path.join(d, 'an_%s_*.jpg' % tag))):
    n = os.path.basename(f)[len('an_%s_' % tag):-4]; k = n.split('_')[0]; rows.setdefault(k, []).append((n, f))
for k, L in rows.items():
    W, H = Image.open(L[0][1]).size; r = (len(L) + cols - 1) // cols; im = Image.new('RGB', (W * min(cols, len(L)), H * r))
    for i, (n, f) in enumerate(L):
        a = Image.open(f); ImageDraw.Draw(a).text((6, 6), n, fill=(255, 255, 0)); im.paste(a, ((i % cols) * W, (i // cols) * H))
    im.save(os.path.join(d, 'sheet_%s_%s.jpg' % (tag, k)), quality=88)
print(len(rows), 'sheets')
