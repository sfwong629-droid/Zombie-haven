from PIL import Image,ImageDraw,ImageFont
import glob
fp='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda s:ImageFont.truetype(fp,s)
O='/mnt/project-files/pictures/characters/'
def stack(title,a,b,out,labels=None,side=False,scale=1,wrap=0,cw=0):
  A,B=[Image.open('/tmp/w/o/'+x).convert('RGB') for x in (a,b)]
  if wrap:
    def w(i):
      n=i.width//cw;r=-(-n//wrap);I=Image.new('RGB',(wrap*cw,r*i.height),'white')
      for k in range(n): I.paste(i.crop((k*cw,0,(k+1)*cw,i.height)),((k%wrap)*cw,(k//wrap)*i.height))
      return I
    A,B=w(A),w(B)
  if scale!=1:A,B=[i.resize((int(i.width*scale),int(i.height*scale)),Image.LANCZOS) for i in (A,B)]
  lh=0 if not labels else 24
  if side: W=A.width*2+20;H=A.height+100
  else: W=A.width;H=(A.height+lh+40)*2+56
  I=Image.new('RGB',(W,H),'white');d=ImageDraw.Draw(I);d.text((12,10),title,font=F(28),fill='#111')
  y=54
  for k,(im,t,c) in enumerate([(A,'Today','#444'),(B,'Mock-up','#a02020')]):
    x=k*(A.width+20) if side else 0
    d.text((x+12,y),t,font=F(22),fill=c);I.paste(im,(x,y+36))
    if labels:
      w=im.width/len(labels)
      for j,l in enumerate(labels): d.text((w*(j+.5),y+36+im.height+4),l,font=F(13),fill='#333',anchor='ma')
    if not side:y+=im.height+lh+40
  I.save(O+out,quality=90)
stack('1. All of it together, by day','cr_ad1.png','cr_bd1.png','1-everything.jpg',side=True)
stack('1. All of it together, at night','cr_an1.png','cr_bn1.png','1-everything-night.jpg',side=True)
stack('2. Own clothes','B2a.png','B2b.png','2-own-clothes.jpg',wrap=8,cw=112,scale=1.4)
stack('3. Redrawn hats','B3a.png','B3b.png','3-hats.jpg',labels=['Bandana','Police cap','Beanie','Straw hat','Hard hat','Bike helmet','Football','Army','Riot','Headlamp','Gas mask','Tactical cap','SWAT'])
stack('4. Heads up','B4a.png','B4b.png','4-heads-up.jpg')
stack('5. Mixed hordes and soft foot shadows','B5a.png','B5b.png','5-hordes.jpg',side=True)
stack('6. Clearer weapons','B6a.png','B6b.png','6-weapons.jpg',labels=['Knife','Machete','Katana','Spear','Hatchet','Crowbar','Pistol','Revolver','Magnum','SMG'])
