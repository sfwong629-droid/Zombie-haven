import cv2,numpy as np
res=[]
for i in range(1,122):
    im=cv2.imread('f/%03d.png'%i); hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
    m=((hsv[...,1]>70)&(hsv[...,2]>90)).astype(np.uint8)
    m[560:]=0
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    n,lab,st,cen=cv2.connectedComponentsWithStats(m)
    # board: largest comp whose top is < 330
    best=None
    for k in range(1,n):
        x,y,w,h,a=st[k]
        if y<330 and w>100 and (best is None or a>best[4]): best=st[k]
    res.append(list(best[:4]) if best is not None else None)
    if i in (1,30,60,90,121): print(i,best)
np.save('bb.npy',np.array(res,dtype=float))
