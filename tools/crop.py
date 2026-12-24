import glob,os
from PIL import Image
S=1527/1920
# id: [(blob key, natural w,h)], left-aligned?, trims l,t,r,b (px of screenshot)
M={
'mill':([('vkougg',1900,793),('jy03zz',1900,793)],0,(0,1,0,1)),
'miser':([('5zm9p2',1500,2241),('qn20m9',1500,2241)],0,(1,0,1,2)),
'bosch_church':([('yg94xx',1900,1407),('g6d8dn',1900,1407)],0,(1,0,1,2)),
'annun':([('mhcdv3',1500,1979),('82q0sw',1500,1979)],0,(1,0,1,2)),
'arrow':([('o9n6ux',1500,1940)],0,(2,2,2,3)),
'lovers':([('85mu6u',1900,640),('vnxc7l',1900,640)],0,(3,2,8,2)),
'daniel':([('oazww7',1900,642),('jcdi9e',1900,642)],0,(2,2,2,2)),
'brigida':([('7dkndt',1500,2323)],0,(2,1,2,3)),
'hudson':([('7tbgf5',1500,2471)],0,(1,1,1,3)),
'peeters':([('ykokt3',1500,1830)],0,(2,2,2,3)),
'coymans':([('jdrz5m',1500,1836)],0,(2,2,2,3)),
'leyster':([('9h7qoo',1900,1084),('qz6imz',1900,1084)],0,(3,2,3,3)),
'heda':([('v18ufk',1900,918),('6c73l0',1900,918)],0,(2,2,2,2)),
'claesz':([('og1zae',1900,566),('dsjo8c',1900,566)],0,(2,2,2,2)),
'forest':([('sjtpvx',1900,1514)],0,(2,2,3,4)),
'dance':([('t0aqsy',1900,1348)],0,(2,2,2,3)),
'maas':([('2a41or',1900,1282)],0,(2,2,2,3)),
'goyen':([('w32dyh',1900,1277)],0,(2,2,3,4)),
'rself':([('kxaerg',1500,1919)],0,(2,3,4,4)),
'road':([('4fhfqf',1900,1372)],0,(2,2,3,4)),
'ice':([('qvk0qa',1900,964)],0,(3,3,3,3)),
'hat':([('k56qa6',1500,1897)],0,(3,3,3,4)),
'court':([('p1pwfm',1500,1738)],0,(2,3,2,3)),
'bedroom':([('crm211',1900,1632)],0,(3,3,3,3)),
'gself':([('n3lnj5',1500,1956)],0,(3,3,4,4)),
'flowers':([('aqdbnj',1900,1391)],0,(2,2,2,3)),
'olives':([('bboear',1900,1499)],0,(4,2,4,4)),
'watch':([('h1u2be',1900,789),('8swy38',1900,789)],1,(8,6,5,4)),
'milkmaid':([('xe9171',1900,1058),('f7q4yc',1900,1058)],1,(8,4,6,6)),
'windmill':([('5k5k7g',1900,1611)],1,(14,24,17,20)),
'winter':([('2blz8k',1900,551),('eaqpra',1900,551)],1,(12,12,12,8)),
'drinker':([('fn87g8',1500,1795)],1,(5,4,4,6)),
'family':([('gb8x6p',1900,1494)],1,(8,9,8,6)),
'swan':([('87royo',1900,1581)],1,(16,15,11,4)),
'harvest':([('bgszxg',3811,2809)],0,(9,8,8,9)),
'pitcher':([('6kbkui',3437,3866)],0,(18,17,20,25)),
'aristotle':([('9eyyqr',3792,4000)],0,(4,4,4,4)),
'wheat':([('07fupq',3811,2951)],0,(14,18,17,15)),
'cypress':([('fqpk6w',4000,3184)],0,(38,38,38,28)),
'pearl':([('87kckk',2112,2500)],0,(3,3,4,6)),
'delft':([('4h5nqk',2500,2084)],0,(2,2,3,3)),
'goldfinch':([('z2gv19',1638,2500)],0,(6,9,6,4)),
'tulp':([('zixqj5',2500,1883)],0,(3,3,3,3)),
'bull':([('rnve0m',6000,4132)],0,(2,2,3,3)),
'balance':([('j7jv99',1768,2000)],0,(3,3,4,4)),
}
fs={f.split('-')[-2]:f for f in glob.glob('/tmp/claude-tool-results/*/*remote-browser-blob*.jpg')}
out=[]
for k,(parts,left,tr) in M.items():
    ims=[]
    for i,(b,nw,nh) in enumerate(parts):
        im=Image.open(fs[b]).convert('RGB')
        s=min(1920/nw,992/nh,1); w=nw*s*S; h=nh*s*S
        x=0 if left else (1527-w)/2; y=0 if left else (789-h)/2
        b0=[round(x),round(y),round(x+w),min(round(y+h),787 if h>786 else 789)]
        b0[0]+=tr[0]; b0[2]-=tr[2]
        if i==0: b0[1]+=tr[1]
        if i==len(parts)-1: b0[3]-=tr[3]
        ims.append(im.crop(b0))
    W=ims[0].width; H=sum(i.height for i in ims); o=Image.new('RGB',(W,H)); y=0
    for i in ims: o.paste(i,(0,y)); y+=i.height
    o.save(f'app/assets/img/{k}.jpg',quality=88,progressive=False)
    t=o.copy(); t.thumbnail((420,420),Image.LANCZOS); t.save(f'app/assets/th/{k}.jpg',quality=82)
    out.append((k,W,H))
print(len(out),out)
sh=Image.new('RGB',(1500,1500),'#400')
for n,(k,W,H) in enumerate(out):
    t=Image.open(f'app/assets/img/{k}.jpg'); t.thumbnail((205,205)); sh.paste(t,((n%7)*213+5,(n//7)*213+5))
sh.save('/tmp/sheet.png')
