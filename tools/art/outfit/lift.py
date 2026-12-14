import json,struct,io,sys,numpy as np
from PIL import Image,ImageFilter
# tools/art/outfit/lift.py IN.glb OUT.glb [gamma] [contrast] (3D.512): brighten the darks of an outfit texture (keeps hue, stays black/navy) and add local contrast so plates and straps read at phone size
f=sys.argv[1];d=open(f,'rb').read();g=float(sys.argv[3]) if len(sys.argv)>3 else .72;ct=float(sys.argv[4]) if len(sys.argv)>4 else 1.6
jl,_=struct.unpack('<II',d[12:20]);j=json.loads(d[20:20+jl]);off=20+jl+8
bv=j['bufferViews'][j['images'][0]['bufferView']];s=off+bv.get('byteOffset',0)
im=Image.open(io.BytesIO(d[s:s+bv['byteLength']])).convert('RGB');a=np.asarray(im).astype(float)/255
a=a**g                                   # lift the darks
bl=np.asarray(im.filter(ImageFilter.GaussianBlur(6))).astype(float)/255**1;bl=(bl/255)**g if bl.max()>1 else bl**g
a=np.clip(bl+(a-bl)*ct,0,1)               # local contrast: edges of plates and straps stand out
a=np.clip(a+0.012,0,1)
res=Image.fromarray((a*255).round().astype('uint8'))
for q in range(95,60,-3):
    b=io.BytesIO();res.save(b,'JPEG',quality=q,optimize=True)
    if b.tell()<=bv['byteLength']*1.05:break
new=b.getvalue();print('mean before',np.asarray(im).mean(),'after',np.asarray(res).mean(),q,len(new),bv['byteLength'])
jo=j['buffers'][0];cl=struct.unpack('<I',d[20+jl:24+jl])[0];bc=d[off:off+cl];start=bv.get('byteOffset',0);bl0=bv['byteLength']
nb=bc[:start]+new+b'\0'*((-len(new))%4)+bc[start+bl0+((-bl0)%4):];delta=len(new)+((-len(new))%4)-(bl0+((-bl0)%4))
bv['byteLength']=len(new)
for v in j['bufferViews']:
    if v is not bv and v.get('byteOffset',0)>start:v['byteOffset']+=delta
jo['byteLength']=len(nb);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4);nb+=b'\0'*((-len(nb))%4)
o=struct.pack('<4sII',b'glTF',2,20+len(js)+8+len(nb)-8+8-0)  # placeholder
tot=12+8+len(js)+8+len(nb)
o=struct.pack('<4sII',b'glTF',2,tot)+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(nb),b'BIN\0')+nb
open(sys.argv[2],'wb').write(o);res.save('/tmp/riot_after.png');im.save('/tmp/riot_before.png')
