import cv2,numpy as np,os
b=np.load('bb2.npy')
k=5; pad=np.pad(b,((k//2,k//2),(0,0)),mode='edge'); bs=np.array([pad[i:i+k].mean(0) for i in range(len(b))])
SRC=70; src=cv2.imread('f/%03d.png'%SRC); sx,sy,sw,sh=b[SRC-1]
P=2.0
art=src[int(sy-P):int(sy+sh+P), int(sx-P):int(sx+sw+P)].copy()
art=cv2.resize(art,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
fr=lambda w:(P/sw)  # padding as share of width
# mirror: fixed mask from frame 1
f1=cv2.imread('f/001.png'); hsv=cv2.cvtColor(f1,cv2.COLOR_BGR2HSV)
reg=(hsv[60:260,0:330,2]<70).astype(np.uint8); n,lab,st,_=cv2.connectedComponentsWithStats(reg)
kk=max(range(1,n),key=lambda q:st[q][4]); r=(lab==kk).astype(np.uint8)*255
cs,_=cv2.findContours(r,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); r2=np.zeros_like(r); cv2.drawContours(r2,cs,-1,255,-1)
M0=np.zeros((1280,720),np.uint8); M0[60:260,0:330]=r2
x0,y0,w0,h0=cv2.boundingRect(M0); tpl=cv2.cvtColor(f1,cv2.COLOR_BGR2GRAY)[y0:y0+h0,x0:x0+w0]
print('mirror',x0,y0,w0,h0)
os.makedirs('g',exist_ok=True)
for i in range(1,122):
    im=cv2.imread('f/%03d.png'%i); x,y,w,h=bs[i-1]; s=w/sw
    X,Y,W,H=x-P*s, y-P*s, w+2*P*s, h+2*P*s
    A=np.float32([[W/art.shape[1],0,X],[0,H/art.shape[0],Y]])
    wa=cv2.warpAffine(art,A,(720,1280),flags=cv2.INTER_AREA)
    mk=cv2.warpAffine(np.full(art.shape[:2],255,np.uint8),A,(720,1280),flags=cv2.INTER_LINEAR)
    # mirror shift
    gy=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY); sy0=max(0,y0-15); sx0=max(0,x0-15)
    rr=cv2.matchTemplate(gy[sy0:y0+h0+15, sx0:x0+w0+15],tpl,cv2.TM_CCOEFF_NORMED); _,_,_,loc=cv2.minMaxLoc(rr)
    dx,dy=loc[0]+sx0-x0, loc[1]+sy0-y0
    mm=cv2.warpAffine(M0,np.float32([[1,0,dx],[0,1,dy]]),(720,1280)); mm=cv2.dilate(mm,np.ones((3,3),np.uint8))
    mk=cv2.subtract(mk,mm)
    a=(mk.astype(np.float32)/255)[...,None]
    cv2.imwrite('g/%03d.png'%i,(wa*a+im*(1-a)).astype(np.uint8))
    if i%30==1: print(i,dx,dy)
a=cv2.imread('g/105.png')[150:500,80:640]; c=cv2.imread('g/121.png')[120:470,60:620]; d=cv2.resize(cv2.imread('g/001.png')[250:480,130:480],(560,368))
cv2.imwrite('edge2.jpg',np.vstack([a,c,d]))
