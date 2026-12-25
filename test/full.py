import threading,http.server
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory='/home/claude/murart/app/assets',**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8124),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server','--no-sandbox'])
    for name,w,h,q in [('ТВ',960,540,'?tv'),('телефон',390,844,''),('телефон малый',360,640,''),('планшет',1280,800,''),('планшет стоя',800,1280,'')]:
        g=b.new_context(viewport={'width':w,'height':h}).new_page(); g.on('pageerror',lambda e:errs.append(name+': '+str(e)))
        g.goto('http://127.0.0.1:8124/index.html'+q); g.wait_for_timeout(300)
        r=g.evaluate('''async()=>{
          const out={over:[],wide:[],n:0}; const chk=t=>{const k=$('.pan');out.n++;if(k&&k.scrollHeight>k.clientHeight+3)out.over.push(t+' +'+(k.scrollHeight-k.clientHeight));
            for(const e of document.querySelectorAll('.pan *')){if(e.scrollWidth>e.clientWidth+2&&e.clientWidth>0&&getComputedStyle(e).display!='inline'){out.wide.push(t);break}}};
          for(const p of ROUTE){me().hall=hallOf(p);L=null;go(lesson,p.id);const np=pages(p).length;for(let i=0;i<np;i++){chk('урок '+p.id+i);if(i<np-1)ACT.step()}
            ACT.lq();for(const x of [0,1]){chk('вопрос '+p.id);answer(x&&Math.random()<.2?'нет':Q.list[Q.i].r);chk('ответ '+p.id);ACT.next()}ACT.fin()}
          const afterLessons={seen:seen().length,got:got().length,rank:rank()};
          for(const t of ['who','detail','time','twin','bel'])for(let r=0;r<4;r++){play(t);while(Q.i<Q.list.length){const q=Q.list[Q.i];if(!q.two&&(!q.o.includes(q.r)||new Set(q.o).size!=q.o.length))throw Error('варианты '+t+q.p.id);chk(t+' '+q.p.id);answer(Math.random()<.7?q.r:'нет');chk(t+' ответ '+q.p.id);ACT.next()}ACT.fin()}
          ACT.facts();for(let i=0;i<allF().length;i++){chk('факт '+i);if(!/Источник: ./.test($('.src').textContent))throw Error('нет источника '+i);ACT.nf()}root(home);for(const c of CITY){exam(c[0]);while(Q.i<Q.list.length){chk('экз');answer(Q.list[Q.i].r);ACT.next()}ACT.fin()}
          const ex=Object.keys(me().ex).length;
          // повторение: сдвигаем сроки
          for(const k in me().cards){me().cards[k].due=day();me().cards[k].box=0}
          const d0=due().length;check();const n=Q.list.length;const ids=Q.list.map(q=>q.p.id);answer('нет');ACT.next();while(Q.i<Q.list.length){answer(Q.list[Q.i].r);ACT.next()}
          const gaps=ids.map(i=>me().cards[i].due-day());
          for(const h of HALL){me().hall=h[0];city=null;root(map);if(!isFinite(document.querySelectorAll('.pt').length)||document.querySelectorAll('.pt').length!=cities().length)throw Error('карта '+h[0]);root(home);root(deck)};const m0=JSON.parse(JSON.stringify(me()));const o=JSON.parse(JSON.stringify(me()));o.cards={pearl:{box:4,due:day()+60,got:true},bad:{box:1}};o.xp=99999;const mg=merge(o);
          root(map);const btn=$('.mpi .btn').getBoundingClientRect();
          return {экранов:out.n,переполнение:out.over.slice(0,12),всего:out.over.length,шире:out.wide.slice(0,5),afterLessons,ex,d0,n,gaps,merge:[mg,me().cards.pearl.box,!me().cards.bad,me().xp],кнопкаКарты:Math.round(btn.bottom)+'/'+innerHeight,кадр:stack.length}}''')
        print(name,r)
    b.close()
print('ошибки',errs)
