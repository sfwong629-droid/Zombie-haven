import sys;from PIL import Image
o=sys.argv[1];I=[Image.open(f) for f in sys.argv[2:]];w=max(i.width for i in I);S=Image.new('RGB',(w,sum(i.height for i in I)+8*(len(I)-1)),(255,0,255));y=0
for i in I:S.paste(i,(0,y));y+=i.height+8
S.save(o,quality=88)
