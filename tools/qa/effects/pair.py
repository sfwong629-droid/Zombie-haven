# pair.py scene i j k -> before row over after row
import sys,glob
from PIL import Image,ImageDraw,ImageFont
s=sys.argv[1];ix=list(map(int,sys.argv[2:]));W=440
F='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';f=ImageFont.truetype(F,26)
o=Image.new('RGB',(W*len(ix)+6*(len(ix)-1),W*2+88),(24,24,28));d=ImageDraw.Draw(o)
for v in(0,1):
    y=v*(W+44);d.text((12,y+7),['NOW','NEW IDEA'][v],font=f,fill=[(230,230,230),(190,240,90)][v])
    for n,i in enumerate(ix):
        a=Image.open(f'out/f_{s}_{v}_{i:03d}.jpg').convert('RGB').resize((W,W),Image.LANCZOS);o.paste(a,(n*(W+6),y+44))
o.save(f'out/p_{s}.jpg',quality=90)
