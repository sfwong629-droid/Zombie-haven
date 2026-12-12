import cairocffi as cairo, numpy as np, cv2, subprocess, math
S=720/390; W,H=720,1280
cap=[(.4,None,'You seeing this?'),(3.2,'the loudspeaker','Welcome to Sunnyside! Dinner is served at six.')]
cache={}
def rr(c,x,y,w,h,r):
    c.new_path(); c.arc(x+w-r,y+r,r,-math.pi/2,0); c.arc(x+w-r,y+h-r,r,0,math.pi/2); c.arc(x+r,y+h-r,r,math.pi/2,math.pi); c.arc(x+r,y+r,r,math.pi,1.5*math.pi); c.close_path()
def ov(sec,ci):
    k=(sec,ci)
    if k in cache: return cache[k]
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(s); c.scale(S,S)
    c.select_font_face('DejaVu Sans',0,1); c.set_font_size(13)
    # status bar safe area ~ 50pt
    top=14+44; x=16
    e=c.text_extents('LIVE'); rr(c,x,top-12,e[4]+16,22,6); c.set_source_rgb(1,.23,.19); c.fill()
    c.set_source_rgb(1,1,1); c.move_to(x+8,top+4); c.show_text('LIVE')
    c.set_font_size(16); c.move_to(x+e[4]+26,top+5); c.set_source_rgba(0,0,0,.5); c.show_text('Marcus'); c.set_source_rgb(1,1,1); c.move_to(x+e[4]+25,top+4); c.show_text('Marcus')
    c.select_font_face('DejaVu Sans',0,0); c.set_font_size(14); tt='0:%02d'%sec; e2=c.text_extents(tt); c.move_to(390-16-e2[4],top+4); c.set_source_rgba(1,1,1,.85); c.show_text(tt)
    # controls
    cy=693.3-36-34-31
    for i,(bx,col) in enumerate(((195-31-28-62,(1,1,1,.2)),(195-31,(1,1,1,.2)),(195+31+28,(1,.23,.19,1)))):
        c.arc(bx+31,cy+31,31,0,2*math.pi); c.set_source_rgba(*col); c.fill()
    c.set_source_rgb(1,1,1); c.set_line_width(2.2)
    # speaker icon
    bx=195-31-28-62+31; c.move_to(bx-10,cy+27); c.line_to(bx-5,cy+27); c.line_to(bx+2,cy+21); c.line_to(bx+2,cy+41); c.line_to(bx-5,cy+35); c.line_to(bx-10,cy+35); c.close_path(); c.fill()
    # shrink icon
    bx=195; c.new_path(); c.move_to(bx-8,cy+23); c.line_to(bx-8,cy+39); c.line_to(bx+8,cy+39); c.stroke()
    # end: x
    bx=195+31+28+31; c.new_path(); c.move_to(bx-8,cy+23); c.line_to(bx+8,cy+39); c.move_to(bx+8,cy+23); c.line_to(bx-8,cy+39); c.set_line_width(2.8); c.stroke()
    if ci>=0:
        at,by,tx=cap[ci]; c.set_font_size(17); full=((by+': ') if by else '')+tx
        words=full.split(); lines=[]; cur=''
        for w in words:
            tr=(cur+' '+w).strip()
            if c.text_extents(tr)[4]>390-36-20: lines.append(cur); cur=w
            else: cur=tr
        lines.append(cur); lh=26; base=693.3-140-len(lines)*lh
        for j,l in enumerate(lines):
            e=c.text_extents(l); lx=195-e[4]/2; ly=base+j*lh
            rr(c,lx-10,ly-2,e[4]+20,lh+2,8); c.set_source_rgba(0,0,0,.62); c.fill()
        for j,l in enumerate(lines):
            e=c.text_extents(l); lx=195-e[4]/2; ly=base+j*lh+19
            if by and j==0:
                p=by+':'; c.set_source_rgba(1,1,1,.7); c.move_to(lx,ly); c.show_text(p); e3=c.text_extents(p+' ')
                c.set_source_rgb(1,1,1); c.move_to(lx+e3[4],ly); c.show_text(l[len(p)+1:])
            else:
                c.set_source_rgb(1,1,1); c.move_to(lx,ly); c.show_text(l)
    a=np.ndarray((H,W,4),np.uint8,s.get_data()).copy(); cache[k]=a; return a
cap_=cv2.VideoCapture('slow.mp4'); fps=24
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','720x1280','-r','24','-i','-','-i','v4.wav','-map','0:v','-map','1:a','-c:v','libx264','-crf','20','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-shortest','prev_tmp.mp4'],stdin=subprocess.PIPE)
i=0
while True:
    ok,f=cap_.read()
    if not ok: break
    t=i/fps; ci=max([j for j,(at,_,_) in enumerate(cap) if at<=t],default=-1)
    o=ov(int(t),ci); a=o[...,3:4].astype(np.float32)/255
    f=(o[...,:3]*1.0+f*(1-a)).astype(np.uint8)  # premultiplied
    if i in (40,120): cv2.imwrite('prev_%d.png'%i,f)
    p.stdin.write(f.tobytes()); i+=1
p.stdin.close(); p.wait(); print(i)
