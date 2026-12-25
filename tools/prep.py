# Готовит картинки залов: обрезка, размер, миниатюры
import cv2,numpy as np,sys,json,subprocess
from PIL import Image
S='/home/claude/assets/img/';O='app/assets/'
ids=json.loads(subprocess.check_output(['node','-e',"const fs=require('fs');const s=['data.js','data2.js'].map(f=>fs.readFileSync('app/assets/'+f,'utf8').replace(\"'use strict';\",'')).join('\\n');console.log(JSON.stringify(eval(s+';P.filter(p=>!p.x).map(p=>p.id)')))"]))
src={'dance2':'matisse'}
import os
for k in ids:
    f=S+src.get(k,k)+'.jpg'
    g=S.replace('assets','assets2')+k+'.jpg'
    if os.path.exists(g): f=g
    if os.path.exists(O+f'img/{k}.jpg') and not os.path.exists(f): continue
    im=Image.open(f).convert('RGB');w,h=im.size
    if k=='sportsmen': im=im.crop((int(w*.228),int(h*.145),int(w*.766),int(h*.776)))
    if k=='mondrian': im=im.crop((int(w*.024),int(h*.024),int(w*.982),int(h*.976)))
    if k=='modigliani': im=im.crop((14,14,w-14,h-14))
    if k=='filonov':
        a=np.array(im);q=np.float32([[.016,.018],[.965,.012],[.990,.945],[.022,.982]])*np.float32([w,h]);W,H=1560,1340
        im=Image.fromarray(cv2.warpPerspective(a,cv2.getPerspectiveTransform(q,np.float32([[0,0],[W,0],[W,H],[0,H]])),(W,H),flags=cv2.INTER_AREA))
    if k=='ophelia':
        a=np.array(im);c=a.copy();m=np.zeros((h+2,w+2),np.uint8)
        for x in (0,w-1): cv2.floodFill(c,m,(x,0),(0,0,0),(12,)*3,(12,)*3,4|cv2.FLOODFILL_FIXED_RANGE)
        z=cv2.dilate(m[1:-1,1:-1],np.ones((7,7),np.uint8));a[z>0]=(13,11,9);im=Image.fromarray(a)
    if k=='dnieper': im=im.point([round(255*(i/255)**(1/1.4)) for i in range(256)]*3)
    im.thumbnail((1500,1500),Image.LANCZOS)
    for q in (80,74,68,62):
        im.save(O+f'img/{k}.jpg',quality=q,progressive=True)
        if os.path.getsize(O+f'img/{k}.jpg')<330000: break
    im.thumbnail((420,420),Image.LANCZOS);im.save(O+f'th/{k}.jpg',quality=78)
