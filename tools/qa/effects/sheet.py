import sys;from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);fs=sys.argv[4:]
ims=[]
for f in fs:
    i=Image.open(f).convert('RGB');ims.append(i.resize((w,int(i.height*w/i.width))))
h=ims[0].height;r=-(-len(ims)//cols);S=Image.new('RGB',(cols*w,r*h))
for k,i in enumerate(ims):S.paste(i,(k%cols*w,k//cols*h))
S.save(out,quality=88)
