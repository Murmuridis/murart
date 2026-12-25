import threading,sys,json
D=json.dumps(sys.argv[1].split(',')) if len(sys.argv)>1 else 'null'
import threading,http.server
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory='/home/claude/murart/app/assets',**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8125),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
O='/home/claude/murart/test/out/';errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server','--no-sandbox'])
    for n,w,h,d,q in [('T',960,540,1.2,'?tv'),('F',390,844,1,'')]:
        g=b.new_context(viewport={'width':w,'height':h},device_scale_factor=d).new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.goto('http://127.0.0.1:8125/index.html'+q);g.wait_for_timeout(400)
        def sh(k,js,t=700): g.evaluate(js);g.wait_for_timeout(t);g.screenshot(path=O+f'{n}_{k}.png')
        sh('halls',"go(halls)");sh('home_ru',"ACT.hall('ru')")
        for x in ('ru','su','eu','xx'): sh('map_'+x,f"me().hall='{x}';city=null;root(map)")
        sh('deck',"me().hall='su';dh='su';root(deck)");sh('homex',"me().hall='xx';for(const p of HR.xx.slice(0,10))learn(p);root(home)");sh('homex2',"for(const p of HR.xx)if(!p.x)learn(p);root(home)")
        sh('lx',"L=null;root(home);go(lesson,'guernica')");sh('lx1',"ACT.step()");sh('find',"go(find,'guernica')")
        sh('bel',"start([make('bel',by.dvoika)],{name:'x'})");sh('who',"start([make('who',by.dvoika)],{name:'x'})")
        sh('l1',"root(home);L=null;go(lesson,'filonov')");sh('l2',"L=null;go(lesson,'sportsmen')");sh('more',"root(more)")
    # детали: контактный лист
    g=b.new_context(viewport={'width':960,'height':540}).new_page();g.goto('http://127.0.0.1:8125/index.html?tv');g.wait_for_timeout(300)
    ids=g.evaluate("(DET=>IM.filter(p=>(DET?DET.includes(p.id):hallOf(p)!='nl')).map(p=>p.id))("+D+")")
    for i in ids:
        g.evaluate(f"L=null;root(home);go(lesson,'{i}')");g.wait_for_timeout(150)
        for s in (1,2,3):
            g.evaluate("ACT.step()");g.wait_for_timeout(1200);g.screenshot(path=O+f'd_{i}_{s}.jpg',type='jpeg',quality=70,clip={'x':0,'y':0,'width':960,'height':540})
print(errs)
