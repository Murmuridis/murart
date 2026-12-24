import sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory='/home/claude/murart/app/assets')
H.log_message=lambda *a:None
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory='/home/claude/murart/app/assets',**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
U='http://127.0.0.1:8123/index.html'; O='/home/claude/murart/test/out/'
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server','--no-sandbox'])
    def ctx(w,h,d,q=''):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=d); g=c.new_page()
        g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        g.goto(U+q); g.wait_for_timeout(500); return g
    def key(g,*k):
        for x in k: g.keyboard.press(x); g.wait_for_timeout(60)
    # ---- ТВ только пультом
    g=ctx(960,540,1.5,'?tv'); g.screenshot(path=O+'tv1.png')
    key(g,'Enter'); g.wait_for_timeout(600); g.screenshot(path=O+'tv2.png')
    key(g,'Enter'); g.wait_for_timeout(1300); g.screenshot(path=O+'tv3.png')
    key(g,'Enter','Enter','Enter'); g.wait_for_timeout(1300); g.screenshot(path=O+'tv4.png')
    key(g,'Enter'); g.wait_for_timeout(400)
    r=g.evaluate("Q.list[0].r"); g.evaluate("answer(Q.list[0].r)"); g.wait_for_timeout(500); g.screenshot(path=O+'tv5.png')
    print('фокус после ответа:',g.evaluate("document.activeElement.textContent"))
    key(g,'Enter'); g.evaluate("answer(Q.list[1].r)"); g.wait_for_timeout(200); key(g,'Enter'); g.wait_for_timeout(300); g.screenshot(path=O+'tv6.png')
    key(g,'Enter'); g.wait_for_timeout(400); print('дома:',g.evaluate("view==home"), g.evaluate("JSON.stringify(me())"))
    key(g,'ArrowUp'); print('вверх ->',g.evaluate("document.activeElement.textContent"))
    g.evaluate("root(map)"); g.wait_for_timeout(500); g.screenshot(path=O+'tv7.png')
    seq=[]
    for k in ['ArrowDown','ArrowDown','ArrowDown','ArrowLeft','ArrowDown','ArrowRight']:
        key(g,k); seq.append(g.evaluate("document.activeElement.textContent"))
    print('карта:',seq)
    for t in ['detail','time','bel','who','twin']:
        g.evaluate(f"play('{t}')"); g.wait_for_timeout(500); g.screenshot(path=O+f'tv_{t}.png')
    g.evaluate("root(deck)"); g.wait_for_timeout(400); g.screenshot(path=O+'tv8.png')
    g.evaluate("root(games)"); g.wait_for_timeout(300); g.screenshot(path=O+'tv9.png')
    g.evaluate("root(more)"); g.wait_for_timeout(200); g.screenshot(path=O+'tv10.png')
    g.evaluate("go(sync)"); g.wait_for_timeout(200); g.screenshot(path=O+'tv11.png')
    # ---- телефон
    g=ctx(390,844,2); g.screenshot(path=O+'ph1.png')
    g.click('text=Войти в картину'); g.wait_for_timeout(500); g.screenshot(path=O+'ph2.png')
    g.click('text=На что смотреть'); g.wait_for_timeout(1300); g.screenshot(path=O+'ph3.png')
    g.evaluate("root(map)"); g.wait_for_timeout(300); g.screenshot(path=O+'ph4.png')
    for t in ['detail','time','bel']:
        g.evaluate(f"play('{t}')"); g.wait_for_timeout(500); g.screenshot(path=O+f'ph_{t}.png')
    g.evaluate("answer('Верю')"); g.wait_for_timeout(300); g.screenshot(path=O+'ph5.png')
    g.evaluate("root(deck)"); g.wait_for_timeout(300); g.screenshot(path=O+'ph6.png')
    g.evaluate("root(more)"); g.wait_for_timeout(200); g.evaluate("ACT.rem()"); g.screenshot(path=O+'ph7.png')
    # ---- планшет
    g=ctx(800,1280,1); g.screenshot(path=O+'tb1.png'); g.evaluate("go(lesson,'bull')"); g.wait_for_timeout(400); g.screenshot(path=O+'tb2.png')
    g=ctx(1280,800,1); g.screenshot(path=O+'tb3.png')
    b.close()
print('ошибки:',errs)
