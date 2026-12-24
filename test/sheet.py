import sys
from PIL import Image
out,w,cols,*fs=sys.argv[1:]; w=int(w);cols=int(cols)
im=[Image.open('/home/claude/murart/test/out/'+f+'.png').convert('RGB') for f in fs]
im=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in im]; h=max(i.height for i in im)
o=Image.new('RGB',(cols*(w+10),-(-len(im)//cols)*(h+10)),'#777')
for n,i in enumerate(im): o.paste(i,((n%cols)*(w+10),(n//cols)*(h+10)))
o.save(out)
