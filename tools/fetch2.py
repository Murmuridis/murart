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
import re
def api(u):
    r=get(u)
    e=r.get('error')
    if e:
        print('  ответ API:',e.get('code'),e.get('info','')[:160],flush=True)
        if re.search('block|denied|ratelimit|readapi|maxlag',e.get('code','')): raise Refused(e['code'])
        return {}
    return r
def items(s):
    kind,t=s.split(':',1)
    if kind=='d': return [x['id'] for x in api('https://www.wikidata.org/w/api.php?format=json&action=wbsearchentities&'+q(dict(search=t,language='ru' if re.search('[а-я]',t) else 'en',uselang='ru',type='item',limit=7))).get('search',[])]
    p=list(api(f'https://{kind}.wikipedia.org/w/api.php?format=json&action=query&'+q(dict(titles=t,redirects=1,prop='pageprops'))).get('query',{}).get('pages',{}).values())
    return [x['pageprops']['wikibase_item'] for x in p if x.get('pageprops',{}).get('wikibase_item')]
os.makedirs('out/img',exist_ok=True); meta={}
try:
  for k,(who,src) in json.load(open('tools/sources2.json')).items():
    m={'seen':[]}
    try:
        for s in src:
            for it in items(s):
                cl=api(D+q(dict(ids=it,props='claims|labels',languages='ru|en')))['entities'][it]; g=cl.get('claims',{})
                v=lambda P:[x['mainsnak']['datavalue']['value'] for x in g.get(P,[]) if 'datavalue' in x['mainsnak']]
                by=[label(x['id']) for x in v('P170')[:2]]; m['seen'].append([s,it,by,bool(v('P18'))])
                if not v('P18') or not re.search(who,' '.join(by)): continue
                m.update(id=it,ru=cl['labels'].get('ru',{}).get('value'),en=cl['labels'].get('en',{}).get('value'),dates=[x['time'][1:5] for x in v('P571')],by=by,where=[label(x['id']) for x in (v('P195')+v('P276'))[:3]],file=v('P18')[0]); break
            if m.get('file'): break
        if not m.get('file'): raise RuntimeError('нет файла')
        i=list(api(C+q(dict(titles='File:'+m['file'],prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=1920)))['query']['pages'].values())[0]['imageinfo'][0]
        x=i['extmetadata']; m.update(w=i['width'],h=i['height'],lic=x.get('LicenseShortName',{}).get('value'),author=re.sub('<[^>]+>','',x.get('Artist',{}).get('value',''))[:80])
        if not re.search('public domain|cc0|cc by',m['lic'] or '',re.I): raise RuntimeError('лицензия не подходит')
        open(f'out/img/{k}.jpg','wb').write(get(i.get('thumburl') or i['url'],True))
    except Exception as e: m['error']=repr(e)
    meta[k]=m; print(k,json.dumps(m,ensure_ascii=False),flush=True)
except Refused as e:
    print('ОТКАЗ, остановка:',e); meta['_refused']={'error':str(e)}
json.dump(meta,open('out/meta.json','w'),ensure_ascii=False,indent=1)
