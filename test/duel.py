# Игра вдвоём целиком: настоящий сервер, экран ТВ и две страницы телефонов
import threading,http.server,subprocess,queue,json,random,os,sys,urllib.request,urllib.error
from playwright.sync_api import sync_playwright
R='/home/claude/murart';OUT=R+'/test/out';os.makedirs(OUT,exist_ok=True);os.makedirs('/tmp/jd',exist_ok=True)
subprocess.run(['javac','-nowarn','-encoding','UTF-8','-d','/tmp/jd',R+'/app/src/nl/mikem/murart/Duel.java',R+'/app/src/nl/mikem/murart/Sync.java',R+'/test/java/D.java'],check=True,stderr=subprocess.DEVNULL)
J=subprocess.Popen(['java','-cp','/tmp/jd','nl.mikem.murart.D',R+'/app/assets'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,encoding='utf-8')
ev,op=queue.Queue(),queue.Queue()
def rd():
    for l in J.stdout:
        p=l.rstrip('\n').split('\t'); (op if p[0]=='O' else ev).put(p[1:])
threading.Thread(target=rd,daemon=True).start()
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=R+'/app/assets',**k)
    def log_message(s,*a): pass
    def do_POST(s):
        b=s.rfile.read(int(s.headers['content-length'])).decode(); J.stdin.write(b+'\n'); J.stdin.flush()
        r=op.get(timeout=5)[0] if b=='open' else ''; s.send_response(200); s.end_headers(); s.wfile.write(r.encode())
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8125),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK='''(()=>{const c=b=>{const x=new XMLHttpRequest;x.open('POST','/b',false);x.send(b);return x.responseText};window.PUSHED=[];
window.MurArt={isTv:()=>%s,version:()=>'t',awake(){},duelOpen:()=>c('open'),duelPush:(i,j)=>{PUSHED.push(JSON.parse(j));c('push\\t'+i+'\\t'+j)},duelDrop:i=>c('drop\\t'+i),duelClose:()=>c('close')}})()'''
errs=[];bad=[]
def ok(c,t):
    if not c: bad.append(t); print('ОШИБКА',t)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server','--no-sandbox'])
    def page(w,h,tv=None):
        c=b.new_context(viewport={'width':w,'height':h}); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
        if tv is not None: g.add_init_script(MOCK%('true' if tv else 'false'))
        return g
    def pump(ms=60):
        T.wait_for_timeout(ms)
        while not ev.empty():
            i,j=ev.get(); T.evaluate('([i,j])=>onDuel(i,j)',[i,j])
    def until(f,t,n=80):
        for _ in range(n):
            if f(): return True
            pump()
        ok(False,'не дождался: '+t); return False
    over=[]
    def fits(t):
        for g,n in ((T,'ТВ'),(X,'тел1'),(Y,'тел2')):
            r=g.evaluate('''()=>{const k=document.querySelector('.pan')||document.scrollingElement;let w=[];document.querySelectorAll('button,h1,h2,p,.pl,.opt').forEach(e=>{if(e.scrollWidth>e.clientWidth+2&&e.clientWidth)w.push(e.textContent.slice(0,30))});return[k.scrollHeight-k.clientHeight,w]}''')
            if r[0]>3 or r[1]: over.append((n,t,r))
    for tv,w,h in ((True,960,540),(False,1280,800),(False,390,844)):
        T=page(w,h,tv); T.goto('http://127.0.0.1:8125/index.html'); T.evaluate('root(games)'); T.click('[data-a=duel]'); pump()
        tag=f'{w}'; T.screenshot(path=f'{OUT}/d{tag}-lobby.png'); a=T.evaluate('[D.addr,D.pin]'); U=f'http://{a[0]}/'
        X=page(390,844);Y=page(360,640)
        def st(path,**k):
            try: return urllib.request.build_opener(urllib.request.ProxyHandler({})).open(urllib.request.Request(U+path,**k),timeout=5).status
            except urllib.error.HTTPError as e: return e.code
        if tv:
            ok(st('app.js')==404 and st('../VERSION')==404 and st('data.js')==404 and st('fonts/../app.js')==404,'лишние файлы закрыты')
            ok(st('api/state?id=aaaaaaaaaaaa&k=xxxx')==403,'чужой код'); ok(st('api/in?id=aaaaaaaaaaaa&k='+a[1],data=b'x'*3000)==400,'длинный запрос')
        X.goto(U+'?k='+a[1]); X.fill('#n','Бася'); X.screenshot(path=f'{OUT}/p-form.png'); X.click('#go'); until(lambda:T.evaluate('D.pl.length')==1,'первый')
        Y.goto(U); Y.fill('#n','<b>Женечка'); Y.fill('#c',a[1]); Y.click('#go'); until(lambda:T.evaluate('D.pl.length')==2,'второй')
        until(lambda:Y.query_selector('[data-n]'),'кнопка начать'); T.screenshot(path=f'{OUT}/d{tag}-ready.png')
        Z=page(390,844); Z.goto(U+'?k='+a[1]); Z.fill('#n','Третий'); Z.click('#go'); Z.wait_for_selector('.no'); ok('двое' in Z.inner_text('.no'),'третий лишний'); Z.close()
        Y.click('[data-n]'); until(lambda:T.evaluate('D.ph')=='intro','правила'); T.screenshot(path=f'{OUT}/d{tag}-intro.png'); fits('правила')
        n=0;shot=set();exp=[0,0]
        while T.evaluate('D.ph')!='end' and n<80 and not bad:
            n+=1; s=T.evaluate('({ph:D.ph,step:D.step,r:D.r,i:D.i,t:D.q&&D.q.type,o:D.q?opts(D.q).map(x=>x[0]):[],a:D.q&&D.q.r,co:D.pl.map(p=>p.coins)})'); ph=s['ph']
            for g in (X,Y): until(lambda:g.evaluate('st&&st.step')==s['step'],'телефон отстал '+ph)
            fits(f"{ph} {s['t']}")
            key=ph+(s['t'] or '')+str(s['r'])
            if key not in shot and tv: shot.add(key); T.wait_for_timeout(1200 if ph!='ask' else 300); T.screenshot(path=f'{OUT}/d-{key}.png'); X.screenshot(path=f'{OUT}/p-{key}.png')
            if ph=='ask':
                ok('right' not in X.evaluate('JSON.stringify(st)'),'подсказка в вопросе')
                if tv and n==4:
                    T.keyboard.press('Enter'); ok(T.evaluate('D.ph')=='ask','OK на пульте не мешает'); T.evaluate('back()'); ok(T.evaluate('D.ask'),'пауза'); T.screenshot(path=f'{OUT}/d-pause.png'); until(lambda:X.evaluate('st.ph')=='pause','пауза на телефоне')
                    T.keyboard.press('Enter'); until(lambda:X.evaluate('st.ph')=='ask','дальше после паузы')
                if tv and n==7:
                    X.reload(); until(lambda:X.query_selector('[data-o]'),'возврат после перезагрузки')
                ri=s['o'].index(s['a']); c=ri if random.random()<.7 else (ri+1)%len(s['o'])
                X.click(f'[data-o="{c}"]'); until(lambda:T.evaluate('D.pl[0].ans')!=None or T.evaluate('D.ph')!='ask','ответ 1')
                ok(T.evaluate('D.ph')=='ask','ждём второго'); until(lambda:Y.evaluate('st.od'),'второй видит'); ok(Y.evaluate('!("oOk" in st)&&!JSON.stringify(st).includes("said")'),'чужой ответ скрыт')
                if tv and n==10: T.evaluate('D.end=Date.now()+300')
                else: Y.click('[data-o="0"]')
                until(lambda:T.evaluate('D.ph')=='show','показ')
                q=T.evaluate('D.pl.map(p=>[p.ok,p.gain,p.bet])')
                ok(q[0][0]==(c==ri),'зачёт 1')
                if s['r']: ok(q[0][1]==((q[0][2] or 100) if c==ri else -q[0][2]),'ставка')
            elif ph=='bet':
                if s['co'][0]: X.click('[data-b=half]' if s['i']<4 else '[data-b=all]')
                X.click('#bo'); until(lambda:T.evaluate('D.pl[0].bet')!=None,'ставка 1')
                if s['co'][1]: Y.click('[data-b=all]')
                Y.click('#bo'); until(lambda:T.evaluate('D.ph')=='ask','торги закрыты')
            else:
                if ph=='show' and n%2: T.keyboard.press('Enter') if tv else T.click('[data-a=dn]')
                else: X.click('[data-n]')
                until(lambda:T.evaluate('D.step')>s['step'],'дальше')
        until(lambda:X.evaluate('st.ph')=='end','итог на телефоне'); fits('итог'); T.screenshot(path=f'{OUT}/d{tag}-end.png'); X.screenshot(path=f'{OUT}/p-end.png'); print(tag,'сыграно',T.evaluate('D.pl.map(p=>[p.n,p.pts,p.coins,p.win])'),'шагов',n)
        if tv:
            X.click('[data-n]'); until(lambda:T.evaluate('D.ph')=='intro','ещё партия'); X.context.close(); until(lambda:not T.evaluate('D.pl[0].on'),'обрыв виден',300); T.screenshot(path=f'{OUT}/d-lost.png')
            X=page(390,844); X.goto(U+'?k='+a[1]); X.fill('#n','Бася'); until(lambda:False,'',1) if 0 else None
            for _ in range(200): pump()
            X.click('#go'); until(lambda:T.evaluate('D.pl[0].on'),'вернулся с другого телефона'); ok(T.evaluate('D.pl.length')==2,'двое')
            T.evaluate('back()'); T.click('[data-a=dq]'); ok(T.evaluate('D===null'),'сервер закрыт'); until(lambda:Y.evaluate('lost||!st'),'телефон узнал о конце')
        # без зависаний: быстрый набор партий по всем залам
        r=T.evaluate('''()=>{const s=[];const old=D;duelLeave();duelNew();for(const h of [''].concat(HALL.map(x=>x[0])))for(let i=0;i<60;i++){D.hall=h;duelSet();const [a,b]=D.sets,ids=a.concat(b).map(q=>q.p.id);if(a.length!=10||b.length!=5||new Set(ids).size!=15||a.concat(b).some(q=>!q.p||(D.hall&&hallOf(q.p)!=h)||!opts(q).some(o=>o[0]==q.r)))s.push(h+ids)}root(home);return s.slice(0,5)}'''); ok(not r,'набор '+str(r))
        T.context.close();X.context.close();Y.context.close()
    b.close()
J.terminate();print('не влезло',len(over));[print(' ',o) for o in over[:25]];print('ошибки страниц',errs[:5]);print('ИТОГ','ЕСТЬ ОШИБКИ' if bad or errs else 'всё верно')
