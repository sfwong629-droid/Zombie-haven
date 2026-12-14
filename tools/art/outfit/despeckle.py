import json,struct,numpy as np,io,sys
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
# tools/art/outfit/despeckle.py IN.glb OUT.glb (3D.510): the turnout coat's dark specks came from the texture atlas leaking: unused islands (heads, hair)
# sat right beside the coat's islands and the mip levels pulled their dark colours in. This pads every unused texel with the nearest used colour,
# The dark hairlines on the chest and thighs turned out to be cracks in the mesh (the island seams were decimated apart by a few mm, so the dark inside
# showed through): step 0 snaps vertices closer than 4 mm (of a 0.9 high body) together, which closes them.
# then fills any isolated small dark spot in a light area with the local median, and writes the 1024 JPEG back into the glb (same size).
import sys
f=sys.argv[1];d=open(f,'rb').read()
jl,_=struct.unpack('<II',d[12:20]);j=json.loads(d[20:20+jl]);off=20+jl+8
def acc(i):
    a=j['accessors'][i];bv=j['bufferViews'][a['bufferView']]
    n={'VEC2':2,'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']];dt={5126:'f4',5123:'u2',5125:'u4',5121:'u1'}[a['componentType']]
    o=off+bv.get('byteOffset',0)+a.get('byteOffset',0)
    return np.frombuffer(d,dt,a['count']*n,o).reshape(a['count'],n)
p=j['meshes'][0]['primitives'][0]
from scipy.spatial import cKDTree
pa=j['accessors'][p['attributes']['POSITION']];pbv=j['bufferViews'][pa['bufferView']];po=off+pbv.get('byteOffset',0)+pa.get('byteOffset',0)
P=np.frombuffer(d,'f4',pa['count']*3,po).reshape(-1,3).astype(float);tr=cKDTree(P);root=-np.ones(len(P),int)
for i in range(len(P)):   # greedy clusters: a vertex joins the first centre within 4 mm, else is a centre (nobody moves more than 4 mm)
    if root[i]>=0:continue
    for k in tr.query_ball_point(P[i],float(__import__("os").environ.get("ZH_WELD","0.004"))):
        if root[k]<0:root[k]=i
Q=P.copy()
for r in set(root.tolist()):
    m=root==r
    if m.sum()>1:Q[m]=P[m].mean(0)
print('weld: moved',int((np.abs(Q-P).sum(1)>0).sum()),'max move',float(np.abs(Q-P).max()))
# the copies of one seam vertex also got different skin weights from the weight transfer, so they pulled apart as soon as the body bent or even sat in rest pose: give each cluster one set
def span(k,n,w):
    a=j['accessors'][p['attributes'][k]];bv=j['bufferViews'][a['bufferView']];return off+bv.get('byteOffset',0)+a.get('byteOffset',0)
d=bytearray(d);d[po:po+len(P)*12]=Q.astype('f4').tobytes()
jo,wo=span('JOINTS_0',4,1),span('WEIGHTS_0',4,4)
J=np.frombuffer(bytes(d[jo:jo+len(P)*4]),'u1').reshape(-1,4).copy();W=np.frombuffer(bytes(d[wo:wo+len(P)*16]),'f4').reshape(-1,4).copy()
print('weights differing inside clusters:',int((np.abs(W-W[root]).sum(1)>1e-3).sum()))
J=J[root];W=W[root];d[jo:jo+len(P)*4]=J.tobytes();d[wo:wo+len(P)*16]=W.astype('f4').tobytes();d=bytes(d)
pa['min']=Q.min(0).tolist();pa['max']=Q.max(0).tolist()
uv=acc(p['attributes']['TEXCOORD_0']);idx=acc(p['indices']).reshape(-1,3)
S=1024;mk=Image.new('L',(S,S),0);dr=ImageDraw.Draw(mk)
for t in idx: dr.polygon([(uv[i,0]*S,uv[i,1]*S) for i in t],fill=255)
used=np.asarray(mk)>0
im=np.asarray(Image.open(io.BytesIO(d[off+j['bufferViews'][j['images'][0]['bufferView']].get('byteOffset',0):][:j['bufferViews'][j['images'][0]['bufferView']]['byteLength']])).convert('RGB')).astype(float)
# 1. fill unused texels with nearest used colour (padding), so mips never pull in unrelated dark blobs
core=ndi.binary_erosion(used,iterations=1)
dist,(iy,ix)=ndi.distance_transform_edt(~core,return_indices=True)
pad=im[iy,ix]
out=np.where(core[...,None],im,pad)
# 2. despeckle: isolated dark spots in light areas -> median of surroundings
L=out.mean(2);med=ndi.median_filter(L,size=9);dk=(med-L>14)&(med>90)
lab,n=ndi.label(dk);sz=ndi.sum(dk,lab,range(1,n+1));sm=np.isin(lab,[i+1 for i in range(n) if sz[i]<40])
sm=ndi.binary_dilation(sm,iterations=1)&(med>90)
medrgb=np.stack([ndi.median_filter(out[...,c],size=9) for c in range(3)],-1)
out=np.where(sm[...,None],medrgb,out)
print('used',used.mean(),'despeckled',sm.sum())
ORIG=j['bufferViews'][j['images'][0]['bufferView']]['byteLength']   # keep the texture about as big as it was
res=Image.fromarray(out.round().astype('uint8'))
for q in range(95,60,-3):
    b=io.BytesIO();res.save(b,'JPEG',quality=q,optimize=True)
    if b.tell()<=ORIG*1.05:break
print(q,b.tell());new=b.getvalue();res.save('/tmp/'+sys.argv[2].split('/')[-1]+'_tex_after.png')
# rewrite glb
bi=j['images'][0]['bufferView'];bv=j['bufferViews'][bi]
start=bv['byteOffset'];bl=bv['byteLength']
binchunk=d[off:];cl=struct.unpack('<I',d[20+jl:24+jl])[0];binchunk=d[off:off+cl]
pad_n=(-len(new))%4;newb=new+b'\0'*pad_n
nb=binchunk[:start]+newb+binchunk[start+bl+((-bl)%4):]
delta=len(newb)-(bl+((-bl)%4))
bv['byteLength']=len(new)
for v in j['bufferViews']:
    if v is not bv and v.get('byteOffset',0)>start: v['byteOffset']+=delta
j['buffers'][0]['byteLength']=len(nb)
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
nb+=b'\0'*((-len(nb))%4)
tot=12+8+len(js)+8+len(nb)
o=struct.pack('<4sII',b'glTF',2,tot)+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(nb),b'BIN\0')+nb
open(sys.argv[2],'wb').write(o);print(len(o))
