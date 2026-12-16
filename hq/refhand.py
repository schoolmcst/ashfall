# Hand grid for photos with busy backgrounds (no mask): draws game-coordinate lines every 10 mm.
# python3 hq/refhand.py <photo> <out> <muzzle x px> <bore y px> <px per mm> <muzzle game z> <bore game y> [scale]
import sys
from PIL import Image, ImageDraw, ImageFont
p,o,xm,yb,ppm,zm,yg=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:8]); sc=float(sys.argv[8]) if len(sys.argv)>8 else 1
im=Image.open(p).convert('RGB'); im=im.resize((int(im.width*sc),int(im.height*sc))); xm*=sc;yb*=sc;ppm*=sc
d=ImageDraw.Draw(im); F=ImageFont.load_default(size=16)
import math
k=0
while True:
    z=round(zm+k*0.01,3); x=xm-k*10*ppm
    if x<0: break
    d.line([(x,0),(x,im.height)],fill=(0,255,255) if k%5==0 else (0,120,120),width=1)
    if k%5==0: d.text((x+2,2),'%.2f'%z,fill=(255,255,0),font=F)
    k+=1
for k in range(-30,30):
    y=yb-k*10*ppm
    if 0<=y<im.height:
        d.line([(0,y),(im.width,y)],fill=(0,255,255) if k%5==0 else (0,120,120),width=1)
        if k%5==0: d.text((2,y+1),'%.3f'%(yg+k*0.01),fill=(255,255,0),font=F)
im.save(o)
