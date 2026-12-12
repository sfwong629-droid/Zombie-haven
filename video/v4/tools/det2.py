import cv2,numpy as np
b=list(np.load('bb.npy',allow_pickle=True)[:100])
for i in range(101,122):
    px,py,pw,ph=b[-1]; im=cv2.imread('f/%03d.png'%i); hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
    m=((hsv[...,1]>70)&(hsv[...,2]>90)).astype(np.uint8)
    lim=int(py+ph*1.035+3); m[lim:]=0
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    n,lab,st,cen=cv2.connectedComponentsWithStats(m)
    k=max(range(1,n),key=lambda k:st[k][4]); x,y,w,h=st[k][:4]
    h=lim-y  # bottom cut by limit; use aspect
    h=w*0.575
    b.append([x,y,w,h]); 
b=np.array(b,float)
np.save('bb2.npy',b)
for i in range(96,121,3): print(i+1,b[i].round(1))
