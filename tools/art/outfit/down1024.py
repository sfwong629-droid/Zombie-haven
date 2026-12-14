import json,struct,io,sys
from PIL import Image
# tools/art/outfit/down1024.py IN.glb OUT.glb (3D.520): shrink the glb's texture to 1024x1024 JPEG (quality 88), as the male outfit files are
f=sys.argv[1];d=open(f,'rb').read()
jl,_=struct.unpack('<II',d[12:20]);j=json.loads(d[20:20+jl]);off=20+jl+8
bv=j['bufferViews'][j['images'][0]['bufferView']];start=bv.get('byteOffset',0);bl=bv['byteLength']
im=Image.open(io.BytesIO(d[off+start:off+start+bl])).convert('RGB')
if im.size!=(1024,1024):im=im.resize((1024,1024),Image.LANCZOS)
b=io.BytesIO();im.save(b,'JPEG',quality=88,optimize=True);new=b.getvalue()
j['images'][0]['mimeType']='image/jpeg'
cl=struct.unpack('<I',d[20+jl:24+jl])[0];bc=d[off:off+cl]
pad=(-len(new))%4;delta=len(new)+pad-(bl+((-bl)%4))
nb=bc[:start]+new+b'\0'*pad+bc[start+bl+((-bl)%4):]
bv['byteLength']=len(new)
for v in j['bufferViews']:
    if v is not bv and v.get('byteOffset',0)>start:v['byteOffset']+=delta
j['buffers'][0]['byteLength']=len(nb)
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4);nb+=b'\0'*((-len(nb))%4)
tot=12+8+len(js)+8+len(nb)
open(sys.argv[2],'wb').write(struct.pack('<4sII',b'glTF',2,tot)+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(nb),b'BIN\0')+nb)
print(f,len(d),'->',tot)
