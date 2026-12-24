# Разовая загрузка картин из общественного достояния с Викисклада.
# По одному запросу, с паузой, с честным User-Agent. Любой отказ 401/403 останавливает всё.
import json,os,time,urllib.parse,urllib.request,urllib.error
UA='MurArt/1.2 (https://github.com/Murmuridis/murart; one-time asset fetch for a free educational art app) python-urllib'
class Refused(BaseException): pass
def get(u,raw=False):
    for k in range(3):
        try:
            d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=60).read(); time.sleep(1.5); return d if raw else json.loads(d)
        except urllib.error.HTTPError as e:
            if e.code in (401,403): raise Refused(f'{e.code} {u} {e.read()[:300]}')
            if e.code in (429,503):
                w=int(e.headers.get('Retry-After') or 30)
                if w>120: raise Refused(f'{e.code} retry-after {w}')
                time.sleep(w); continue
            raise
    raise Refused('лимит запросов')
q=urllib.parse.urlencode
W='https://en.wikipedia.org/w/api.php?format=json&action=query&';C='https://commons.wikimedia.org/w/api.php?format=json&action=query&';D='https://www.wikidata.org/w/api.php?format=json&action=wbgetentities&'
lab={}
def label(i):
    if i not in lab:
        l=get(D+q(dict(ids=i,props='labels',languages='ru|en')))['entities'][i].get('labels',{})
        lab[i]=(l.get('ru') or l.get('en') or {}).get('value',i)
    return lab[i]
os.makedirs('out/img',exist_ok=True); meta={}
try:
  for k,c in json.load(open('tools/sources.json')).items():
    m={}
    try:
        f=None
        for s in c:
            kind,t=s.split(':',1)
            if kind=='w':
                p=list(get(W+q(dict(titles=t,redirects=1,prop='pageprops|pageimages',piprop='name')))['query']['pages'].values())[0]
                it=p.get('pageprops',{}).get('wikibase_item')
                if not it: continue
                cl=get(D+q(dict(ids=it,props='claims|labels',languages='ru|en')))['entities'][it]; g=cl['claims']
                v=lambda P:[x['mainsnak']['datavalue']['value'] for x in g.get(P,[]) if 'datavalue' in x['mainsnak']]
                m=dict(wiki=p['title'],ru=cl['labels'].get('ru',{}).get('value'),dates=[x['time'][1:5] for x in v('P571')],by=[label(x['id']) for x in v('P170')[:2]],where=[label(x['id']) for x in (v('P195')+v('P276'))[:3]])
                f=(v('P18') or [p.get('pageimage')])[0]
            elif kind=='f': f=t
            else:
                r=get(C+q(dict(list='search',srnamespace=6,srlimit=6,srsearch=t+' filetype:bitmap')))['query']['search']
                m['alt']=[x['title'] for x in r]; f=r[0]['title'][5:] if r else None
            if f: break
        if not f: raise RuntimeError('нет файла')
        i=list(get(C+q(dict(titles='File:'+f,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=1920)))['query']['pages'].values())[0]['imageinfo'][0]
        x=i['extmetadata']; m.update(file=f,w=i['width'],h=i['height'],lic=x.get('LicenseShortName',{}).get('value'),copyrighted=x.get('Copyrighted',{}).get('value'))
        open(f'out/img/{k}.jpg','wb').write(get(i.get('thumburl') or i['url'],True))
    except Exception as e: m['error']=repr(e)
    meta[k]=m; print(k,json.dumps(m,ensure_ascii=False),flush=True)
except Refused as e:
    print('ОТКАЗ, остановка:',e); meta['_refused']={'error':str(e)}
json.dump(meta,open('out/meta.json','w'),ensure_ascii=False,indent=1)
