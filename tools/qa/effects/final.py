import subprocess,os,glob
from PIL import Image,ImageDraw,ImageFont
D='/mnt/project-files/pictures/effects/';os.makedirs(D,exist_ok=True)
F='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';f=ImageFont.truetype(F,30);fs=ImageFont.truetype(F,24)
W=600;HH=440
# scene: title, frame, crop (x,y,w) of 720 frame, step
S={'boom':('Explosion',4,(130,120,460),2),'molo':('Molotov',5,(130,120,460),3),'gun':('Gunshot',1,(60,150,460),1),'melee':('Bat hit',1,(180,90,400),2),'burn':('Burnt zombies',4,(180,160,400),2),
'spit':('Spit',3,(330,130,390),2),'rot':('Rotbomb',3,(90,120,520),3),'traps':('Fire trench',12,(330,230,390),2),'rain':('Rain',5,(120,180,540),2),'conf':('Building finished',4,(180,80,480),3),'lvl':('Level up',7,(170,10,440),4)}
def path(s,v,i): return f'out/f_{s}_{v}_{i:03d}.jpg'
def cut(p,c,w=W,h=HH):
    a=Image.open(p).convert('RGB');x,y,cw=c;ch=cw*h//w;return a.crop((x,y,x+cw,y+ch)).resize((w,h),Image.LANCZOS)
def row(title,a,b):
    o=Image.new('RGB',(W*2+8,HH+44),(24,24,28));d=ImageDraw.Draw(o);d.text((14,5),title+', now',font=f,fill=(225,225,225));d.text((W+22,5),'New idea',font=f,fill=(190,240,90));o.paste(a,(0,44));o.paste(b,(W+8,44));return o
def sheet(name,rows):
    o=Image.new('RGB',(W*2+8,(HH+56)*len(rows)),(24,24,28))
    for i,r in enumerate(rows):o.paste(r,(0,i*(HH+56)))
    o.save(D+name,quality=90)
R=lambda s:row(S[s][0],cut(path(s,0,S[s][1]),S[s][2]),cut(path(s,1,S[s][1]),S[s][2]))
sheet('1_fights.jpg',[R(s) for s in('boom','molo','gun','melee')])
sheet('2_zombies_and_traps.jpg',[R(s) for s in('burn','spit','rot','traps')])
sh=lambda m,v:Image.open(f'out/sh_{m}{v}_0.jpg').convert('RGB')
def cs(m,v):
    a=sh(m,v);w=a.width;h=w*HH//W;return a.crop((0,w//10,w,w//10+h)).resize((W,HH),Image.LANCZOS)
sheet('3_town_and_strongholds.jpg',[R(s) for s in('rain','conf','lvl')]+[row('Foundry heat',cs('raid_foundry',0),cs('raid_foundry',1)),row('Plant gas',cs('plant_tanks',0),cs('plant_tanks',1))])
ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1208x484','-r','30','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-movflags','+faststart',D+'effects_now_and_new.mp4'],stdin=subprocess.PIPE)
S['crowd']=('Big fight',0,(120,60,600),2)
for s in('boom','molo','gun','melee','burn','spit','rot','traps','rain','conf','lvl','crowd'):
    n=len(glob.glob(f'out/f_{s}_1_*.jpg'));L=[row(S[s][0],cut(path(s,0,i),S[s][2]),cut(path(s,1,i),S[s][2])).tobytes() for i in range(n)]
    reps=3 if s=='gun' else 1 if s in('crowd','lvl') else 2
    for _ in range(reps):
        for b in L:
            for _ in range(S[s][3]):ff.stdin.write(b)
        for _ in range(8):ff.stdin.write(L[-1])
ff.stdin.close();ff.wait()
