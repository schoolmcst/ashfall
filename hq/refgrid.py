# Draw a real side-on photo at true scale with a game-coordinate grid, to read off part positions.
# python3 hq/refgrid.py <photo> <real length mm> <muzzle game z (e.g. -0.6)> <out.png> [zoom z0,z1 in game m]
#   Same env as refcmp.py (FLIP, CROP, ATHR, THR). y = 0 at the bore line at the muzzle (+ BORE 0.012 in game).
#   Grid: thin line every 10 mm, labelled every 50 mm, values in game metres.
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
FNT = ImageFont.load_default(size=22)
sys.path.insert(0, os.path.dirname(__file__)); import refcmp as R
photo, L, mz, outp = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
P = float(os.environ.get('GP', 4)); R.PX = P
A = R.ref(photo, L); ph = R.PHOTO; ax, ay = R.muzzle_c(A)
BORE = 0.012
def gx(z): return ax - (z - mz) * 1000 * P * -1 * -1 if False else ax + (z - mz) * 1000 * P * -1 * -1
# game z grows toward the stock (+z back); photo x grows toward the muzzle (right). x = ax - (z - mz)*1000*P
def X(z): return ax - (z - mz) * 1000 * P
def Y(y): return ay - (y - BORE) * 1000 * P
im = ph.copy().convert('RGB'); pad = 70
C = Image.new('RGB', (im.width + 2 * pad, im.height + 2 * pad), 'white'); C.paste(im, (pad, pad)); dr = ImageDraw.Draw(C)
z0 = mz + (ax - im.width) / 1000 / P; z1 = mz + ax / 1000 / P
for mm in range(int(np.floor(mz * 100)) * 10, int(np.ceil(z1 * 1000)) + 1, 10):
    x = X(mm / 1000) + pad
    if x < pad or x > im.width + pad: continue
    big = mm % 50 == 0
    dr.line([(x, pad), (x, im.height + pad)], fill=(255, 0, 0) if big else (255, 170, 170), width=1)
    if big: dr.text((x - 28, 4 + (mm // 50 % 2) * 26), '%.2f' % (mm / 1000), fill=(200, 0, 0), font=FNT)
ytop = BORE + ay / 1000 / P; ybot = BORE - (im.height - ay) / 1000 / P
for mm in range(int(np.floor(ybot * 100)) * 10, int(np.ceil(ytop * 1000)) + 1, 10):
    y = Y(mm / 1000) + pad
    big = mm % 50 == 0
    dr.line([(pad, y), (im.width + pad, y)], fill=(0, 0, 255) if big else (170, 170, 255), width=1)
    if big: dr.text((2, y - 11), '%.2f' % (mm / 1000), fill=(0, 0, 200), font=FNT)
if len(sys.argv) > 5:
    a, b = map(float, sys.argv[5].split(','))
    xa, xb = sorted([X(a) + pad, X(b) + pad]); C = C.crop((int(xa) - 70, 0, int(xb), C.height))
    D = Image.new('RGB', C.size, 'white'); D.paste(C, (0, 0)); dd = ImageDraw.Draw(D)
    for mm in range(int(np.floor(ybot * 20)) * 50, int(np.ceil(ytop * 1000)) + 1, 50):
        dd.text((2, Y(mm / 1000) + pad - 11), '%.2f' % (mm / 1000), fill=(0, 0, 200), font=FNT)
    C = D
C.save(outp); print('photo spans game z %.3f .. %.3f' % (mz, mz + A.shape[1] / P / 1000))
