# tools/art/outfit/close_cracks.py IN.glb OUT.glb (Chef coat, 16 Dec): the thin dark slivers on the women's Chef coat were open seams in the mesh
# (fem_fit.py pushed the two sides of a texture seam apart by up to about 1 cm, and the dark outline behind showed through).
# Only vertices on an open edge, on the front and sides of the torso, are snapped together when within ZH_CRACK metres (default 0.010), each group
# to its mean, and the group gets one set of skin weights (like despeckle.py), so the seam stays shut when the body moves. Texture untouched.
import json,struct,numpy as np,sys,os
from scipy.spatial import cKDTree
from collections import Counter
f,out=sys.argv[1],sys.argv[2];d=bytearray(open(f,'rb').read());R0=float(os.environ.get('ZH_CRACK','0.010'))
jl,_=struct.unpack('<II',d[12:20]);j=json.loads(bytes(d[20:20+jl]));off=20+jl+8
p=j['meshes'][0]['primitives'][0]
def span(k,a=None):
    a=j['accessors'][p['attributes'][k] if a is None else a];bv=j['bufferViews'][a['bufferView']];return off+bv.get('byteOffset',0)+a.get('byteOffset',0),a['count']
po,n=span('POSITION');jo,_=span('JOINTS_0');wo,_=span('WEIGHTS_0');io_,ni=span(None,p['indices'])
ia=j['accessors'][p['indices']];dt={5123:'u2',5125:'u4'}[ia['componentType']]
P=np.frombuffer(bytes(d[po:po+n*12]),'f4').reshape(-1,3).astype(float);I=np.frombuffer(bytes(d[io_:io_+ni*np.dtype(dt).itemsize]),dt).reshape(-1,3)
t=cKDTree(P);root=np.arange(n)
for a,b in t.query_pairs(1e-6,output_type='ndarray'): root[max(a,b)]=root[min(a,b)]
E=Counter()
for tri in root[I]:
    for a,b in ((tri[0],tri[1]),(tri[1],tri[2]),(tri[2],tri[0])):E[(min(a,b),max(a,b))]+=1
H=P[:,1].max();bv=set()
for (a,b),c in E.items():
    if c==1:bv.update((a,b))
bv=np.array(sorted(bv));y=P[bv,1]/H;keep=(y>.42)&(y<.82)&(P[bv,2]>-0.02);bv=bv[keep]
# all copies of each chosen position
alls=np.nonzero(np.isin(root,bv))[0];tb=cKDTree(P[alls]);grp=-np.ones(len(alls),int)
for i in range(len(alls)):
    if grp[i]>=0:continue
    for k in tb.query_ball_point(P[alls[i]],R0):
        if grp[k]<0:grp[k]=i
Q=P.copy();J=np.frombuffer(bytes(d[jo:jo+n*4]),'u1').reshape(-1,4).copy();W=np.frombuffer(bytes(d[wo:wo+n*16]),'f4').reshape(-1,4).copy();moved=0
for g in np.unique(grp):
    m=alls[grp==g]
    if len(np.unique(root[m]))<2:continue
    Q[m]=P[m].mean(0);J[m]=J[m[0]];W[m]=W[m[0]];moved+=len(m)
print('open-edge vertices on the torso',len(bv),'snapped',moved,'max move m',float(np.abs(Q-P).max()))
d[po:po+n*12]=Q.astype('f4').tobytes();d[jo:jo+n*4]=J.tobytes();d[wo:wo+n*16]=W.astype('f4').tobytes()
pa=j['accessors'][p['attributes']['POSITION']];pa['min']=Q.min(0).tolist();pa['max']=Q.max(0).tolist()
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
if len(js)!=jl: raise SystemExit('json size changed')
d[20:20+jl]=js;open(out,'wb').write(bytes(d))
