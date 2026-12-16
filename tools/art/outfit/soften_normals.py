# tools/art/outfit/soften_normals.py IN.glb OUT.glb (Chef coat grey patch, 16 Dec): the women's outfits got their chest pushed out by fem_fit.py,
# so the cloth between the bust and the waist slopes down. In the game's three-band toon light any face turned more than about 70 degrees from
# the light drops into the middle band, and on the white Chef coat that slope showed as a flat grey patch from the bust to the belt.
# This only rewrites the NORMAL data (shape, texture, weights untouched): on the front of the torso, normals that point down are tipped back
# towards straight ahead (their downward part is cut to at most -ZH_NY, default 0.12), with a soft edge so there is no seam, then smoothed over ZH_SM metres (default 1.5 cm, only with neighbours facing the same way).
import json,struct,numpy as np,sys,os
from scipy.spatial import cKDTree
f,out=sys.argv[1],sys.argv[2];d=bytearray(open(f,'rb').read())
jl,_=struct.unpack('<II',d[12:20]);j=json.loads(bytes(d[20:20+jl]));off=20+jl+8
p=j['meshes'][0]['primitives'][0]
def span(k):
    a=j['accessors'][p['attributes'][k]];bv=j['bufferViews'][a['bufferView']];return off+bv.get('byteOffset',0)+a.get('byteOffset',0),a['count']
po,n=span('POSITION');no,_=span('NORMAL')
P=np.frombuffer(bytes(d[po:po+n*12]),'f4').reshape(-1,3).astype(float);N=np.frombuffer(bytes(d[no:no+n*12]),'f4').reshape(-1,3).astype(float)
H=P[:,1].max();NY=float(os.environ.get('ZH_NY','0.12'));SM=float(os.environ.get('ZH_SM','0.015'))
# the front torso: from just over the belt (55% of the height) to the collar bone (80%), front half, inside the arms
y=P[:,1]/H;ax=np.abs(P[:,0])
def ramp(v,a,b):return np.clip((v-a)/(b-a),0,1)
w=ramp(y,.55,.60)*(1-ramp(y,.74,.80))*(1-ramp(ax,.10,.14))*ramp(N[:,2],-.05,.25)
M=N.copy();lo=-NY;dn=M[:,1]<lo
M[dn,1]=lo;M/=np.linalg.norm(M,axis=1,keepdims=True)
# a light smoothing of the tipped normals over 1.5 cm so neighbouring faces do not band differently
t=cKDTree(P);S=np.zeros_like(M)
for i in np.nonzero(w>0)[0]:
    k=np.array(t.query_ball_point(P[i],SM));k=k[(M[k]@M[i])>0];S[i]=M[k].mean(0)
S[w==0]=M[w==0];S/=np.linalg.norm(S,axis=1,keepdims=True)
R=N*(1-w[:,None])+S*w[:,None];R/=np.linalg.norm(R,axis=1,keepdims=True)
print('changed',int((np.abs(R-N).sum(1)>1e-3).sum()),'of',n,'max turn deg',float(np.degrees(np.arccos(np.clip((R*N).sum(1),-1,1))).max()))
d[no:no+n*12]=R.astype('f4').tobytes();open(out,'wb').write(bytes(d))
