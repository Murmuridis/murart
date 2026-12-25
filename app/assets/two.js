'use strict';
/* Игра вдвоём: вопросы здесь, ответы с телефонов. Правила на этой странице, связь в Duel.java */
const ROUND1=['who','detail','time','fact','twin','bel','detail','who','time','bel'],LOTS=5,ASK=30000,BET=30000,START=1000,MINBET=50,MAXBET=500,ZOOM=[100,60,30];
let D=null;
const both=()=>D.pl.length==2&&D.pl.every(p=>p.on),total=p=>p.pts+p.coins;
const left=()=>D.hold!=null?D.hold:D.end?Math.max(0,D.end-Date.now()):0;
function duelNew(){let a='';try{a=A&&A.duelOpen?A.duelOpen():''}catch(e){}
  const m=a.split(':');D={pl:[],ph:'lobby',step:1,hall:'',addr:m.length==3?m[0]+':'+m[1]:'',pin:m[2]||'',end:0,hold:null,ask:false,tick:setInterval(duelTick,200)}}
function duelLeave(){if(!D)return;clearInterval(D.tick);D=null;if(A&&A.duelClose)A.duelClose()}
const pool=()=>P.filter(p=>!D.hall||hallOf(p)==D.hall);

/* ---------- набор вопросов ---------- */
function duelSet(){const old=S.tw||[],ps=shuf(pool()).sort((a,b)=>old.includes(a.id)-old.includes(b.id)),used=[];
  const take=f=>{const p=ps.find(p=>!used.includes(p)&&f(p));if(p)used.push(p);return p};
  const lots=[],im=p=>!p.x;
  for(let i=0;i<LOTS;i++){const p=take(im)||take(()=>true)||ps[i];lots.push(make(['who','fact','bel'][rnd(3)],p))}
  const pi=pool().filter(p=>im(p)&&!used.includes(p));
  const first=ROUND1.map(t=>{if(t=='fact'||t=='bel')return null;const p=take(t=='twin'?p=>im(p)&&twin(p):im);return p&&make(t,p,pi)});
  const list=first.map((q,i)=>{if(q)return q;const p=take(p=>p.x)||take(()=>true)||ps[i];return make(ROUND1[i]=='bel'||i%2?'bel':'fact',p)});
  S.tw=used.map(p=>p.id).concat(old.filter(id=>!used.some(p=>p.id==id))).slice(0,80);save();
  D.sets=[list,lots]}
const opts=q=>q.two?q.two.map(x=>[x.id,x.t]):q.o.map(o=>[o,o]);

/* ---------- ход игры ---------- */
function phase(ph,ms){D.ph=ph;D.step++;D.end=ms?Date.now()+ms:0;D.hold=null;D.ask=false;if(view==duel)show();duelPush()}
function duelNext(){if(!D||D.ask)return;const ph=D.ph;
  if(ph=='lobby'||ph=='end'){if(!both())return;duelSet();D.r=0;D.i=0;D.pl.forEach(p=>{p.pts=0;p.coins=START;p.gain=0;p.ans=null;p.bet=null});phase('intro')}
  else if(ph=='intro')duelAsk();
  else if(ph=='show'){D.i++;if(D.i<D.sets[D.r].length)duelAsk();else if(!D.r){D.r=1;D.i=0;phase('intro')}
    else{const [a,b]=D.pl;if(total(a)!=total(b))(total(a)>total(b)?a:b).win++;phase('end')}}}
function duelAsk(){D.q=D.sets[D.r][D.i];D.q.z=0;D.pl.forEach(p=>{p.ans=null;p.bet=null;p.gain=0});if(D.r)phase('bet',BET);else phase('ask',ASK)}
const low=p=>Math.min(MINBET,p.coins),high=p=>Math.min(MAXBET,p.coins);
function duelBets(){D.pl.forEach(p=>{if(p.bet==null)p.bet=low(p)});phase('ask',ASK)}
function duelShow(){const q=D.q;D.pl.forEach(p=>{const ok=p.ok=p.ans===q.r;
    if(D.r){p.gain=ok?(p.coins?p.bet:100):-p.bet;p.coins+=p.gain}else{p.gain=ok?(q.type=='detail'?ZOOM[p.z]:100):0;p.pts+=p.gain}});phase('show')}
function duelReady(){if(!D||D.hold!=null)return;if(D.ph=='bet'&&D.pl.every(p=>p.bet!=null))duelBets();else if(D.ph=='ask'&&D.pl.every(p=>p.ans!=null))duelShow()}
function duelTick(){if(!D||D.hold!=null||!D.end)return;const l=left(),b=$('#tb');
  if(b){b.firstChild.style.width=l/(D.ph=='bet'?BET:ASK)*100+'%';b.classList.toggle('hot',l<6000)}
  if(D.ph=='ask'&&D.q.type=='detail'){const z=l>ASK*2/3?0:l>ASK/3?1:2;if(z!=D.q.z){D.q.z=z;if(view==duel&&$('.lens')){lens(D.q);const e=$('#zp');if(e)e.textContent=ZOOM[z]}}}
  if(l<=0){if(D.ph=='bet')duelBets();else if(D.ph=='ask')duelShow()}}

/* ---------- телефоны ---------- */
function duelState(p){const o=D.pl.find(x=>x!=p),q=D.q,r={ph:D.ask?'pause':D.ph,step:D.step,me:{n:p.n,pts:p.pts,coins:p.coins},op:o?{n:o.n,on:o.on}:null};
  if(D.ph=='lobby')r.go=both();
  if(D.ph=='intro')r.r=D.r;
  if(['bet','ask','show'].includes(D.ph)){r.r=D.r;r.no=D.i+1;r.of=D.sets[D.r].length}
  if(D.ph=='bet'||D.ph=='ask'){r.ms=left();r.done=D.ph=='bet'?p.bet!=null:p.ans!=null;r.od=!!o&&(D.ph=='bet'?o.bet!=null:o.ans!=null)}
  if(D.ph=='bet'){r.lo=low(p);r.hi=high(p);r.bet=p.bet}
  if(D.ph=='ask'){r.q=q.q;r.o=opts(q).map(x=>x[1]);r.mine=p.ans==null?-1:opts(q).findIndex(x=>x[0]==p.ans);if(D.r)r.bet=p.bet}
  if(D.ph=='show'){const n=v=>{const x=opts(q).find(x=>x[0]==v);return x?x[1]:''};r.q=q.q;r.ok=p.ok;r.gain=p.gain;r.right=n(q.r);r.said=n(p.ans);r.oOk=o&&o.ok;r.oGain=o&&o.gain}
  if(D.ph=='end'){r.sum=total(p);r.oSum=o?total(o):0;r.win=p.win;r.oWin=o?o.win:0}
  return r}
function duelPush(){if(D&&A&&A.duelPush)D.pl.forEach(p=>A.duelPush(p.id,JSON.stringify(duelState(p))))}
window.onDuel=(id,js)=>{if(!D)return;let m;try{m=JSON.parse(js)}catch(e){return}if(!m||typeof m!='object')return;
  let p=D.pl.find(x=>x.id==id);const num=v=>typeof v=='number'&&v==Math.floor(v)?v:-1;
  if(m.t=='hi'){let n=Array.from(String(m.n||'').replace(/\s+/g,' ').trim()).slice(0,14).join('');if(!n)n='Игрок';
    if(D.pl.some(x=>x!=p&&x.n.toLowerCase()==n.toLowerCase()))n+=' 2';
    if(!p){if(D.pl.length<2)D.pl.push(p={id,pts:0,coins:START,win:0,ans:null,bet:null,gain:0});
      // место ушедшего вместе с его очками получает тот, кто вошёл вместо него
      else{p=D.pl.find(x=>!x.on);if(!p){if(A.duelDrop)A.duelDrop(id);return}p.id=id}}
    p.n=n;p.on=true;duelRef();duelPush();return}
  if(!p)return;
  if(m.t=='link'){p.on=!!m.on;duelRef();duelPush();return}
  if(num(m.s)!=D.step||D.ask)return;
  if(m.t=='next'&&['lobby','intro','show','end'].includes(D.ph))return duelNext();
  if(m.t=='ans'&&D.ph=='ask'&&p.ans==null){const o=opts(D.q)[num(m.v)];if(!o)return;p.ans=o[0];p.z=D.q.z||0}
  else if(m.t=='bet'&&D.ph=='bet'&&p.bet==null){const v=num(m.v);if(v<low(p)||v>high(p)||v%50)return;p.bet=v}
  else return;
  duelRef();duelPush();duelReady()};

/* ---------- большой экран ---------- */
const sgn=n=>n>0?'+'+n:n<0?'−'+-n:'0';
function chips(){return D.pl.map((p,i)=>{let s='';
  if(!p.on)s='<em class="off">нет связи</em>';
  else if(D.ph=='bet')s=p.bet!=null?'<em class="yes">ставка сделана</em>':'<em>делает ставку</em>';
  else if(D.ph=='ask')s=p.ans!=null?'<em class="yes">ответ принят</em>':'<em>думает</em>';
  else if(D.ph=='show')s=`<em class="${p.ok?'yes':'off'}">${p.ans==null?'без ответа':p.ok?'верно':'неверно'}, ${sgn(p.gain)}</em>`;
  return`<div class="pl p${i}"><b>${esc(p.n)}</b><strong>${D.r?p.coins:p.pts}</strong>${s}${D.r&&D.ph=='ask'?`<small>ставка ${p.bet}</small>`:''}</div>`}).join('')}
// обновляет только таблички игроков, чтобы картина не мигала
function duelRef(){if(view!=duel||!D)return;const k=$('#pls');if(k)k.innerHTML=chips();else show()}
function duelQR(u){const q=qrcode(0,'L');q.addData(u);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;
  return`<svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" shape-rendering="crispEdges" role="img" aria-label="Код для телефона"><rect x="-3" y="-3" width="${n+6}" height="${n+6}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`}
function duel(foc){if(!D)duelNew();if(A&&A.awake)A.awake(true);
  if(D.ask)return draw(`<div class="scr end"><h1>Закончить игру?</h1><p class="dim">Счёт этой партии не сохранится.</p><div class="row" style="width:min(100%,30rem)"><button class="btn" data-a="dq">Закончить</button><button class="btn p" data-f data-a="dc">Играть дальше</button></div></div>`);
  if(D.ph=='lobby')return duelLobby(foc);
  if(D.ph=='intro')return draw(`<div class="scr end"><div class="gold">Раунд ${D.r+1} из 2</div><h1>${D.r?'Аукцион':'Вопросы'}</h1><p class="dl">${D.r?`У каждого ${START} монет. Сначала видна только картина. Поставьте от ${MINBET} до ${MAXBET} на то, что ответите верно, и только потом увидите вопрос. Верно: ставка ваша. Неверно или без ответа: ставка сгорает.`:'Десять вопросов. Каждый отвечает со своего телефона, ответы откроются одновременно. За верный ответ 100 очков. Если показана деталь, она постепенно отдаляется: узнали раньше, получили больше.'}</p>
    <div class="pls" id="pls">${chips()}</div><button class="btn p" data-f data-a="dn" style="min-width:14rem">Начать раунд</button></div>`);
  if(D.ph=='end')return duelEnd();
  const q=D.q,p=q.p,done=D.ph=='show',bet=D.ph=='bet';let pc;
  if(bet)pc=pic(p,true);
  else if(q.two)pc=`<div class="two">${q.two.map(x=>`<button disabled class="${done?(x.id==q.r?'ok':'no'):''}"><img src="${img(x)}" alt=""><span>${x.t}${done?', '+x.y:''}</span></button>`).join('')}</div>`;
  else if(q.type=='bel')pc=`<div class="bel"><div class="card bk"><div class="tpl"></div><div class="nm">${p.t}</div></div><div class="card">${thumb(p)}<div class="nm">${p.t}</div></div></div>`;
  else if(q.type=='detail'&&!done)pc='<div class="lens"><img alt=""></div>';
  else pc=pic(p,q.type=='who'&&!done);
  const who=v=>D.pl.map((x,i)=>x.ans===v?`<i class="p${i}">${esc(x.n)}</i>`:'').join('');
  const body=bet?`<h2>Сколько поставите?</h2><p class="dim">Вопрос будет об этой картине: об авторе, истории или легенде.</p>`
    :`<h2>${q.q}</h2>${done?`<div class="opts">${opts(q).filter(o=>o[0]==q.r||D.pl.some(x=>x.ans===o[0])).map(o=>`<div class="opt ${o[0]==q.r?'ok':'no'}">${o[1]}<span class="wh">${who(o[0])}</span></div>`).join('')}</div><p>${q.e}</p>`
      :q.two?'<p class="dim">Выберите картину на телефоне.</p>':`<div class="opts">${q.o.map(o=>`<div class="opt">${o}</div>`).join('')}</div>`}`;
  const x=document.body.classList.contains('kbd')?'':`<button class="x" data-a="back" aria-label="Закрыть">${X}</button>`;
  draw(`<div class="les q dq"><div class="pic">${pc}${x}</div><div class="pan scroll"><div class="dh dim"><span>${D.r?'Аукцион, лот':'Вопрос'} ${D.i+1} из ${D.sets[D.r].length}</span>${q.type=='detail'&&!done&&!bet?`<span><b id="zp">${ZOOM[q.z]}</b> очков</span>`:''}</div>${done?'':'<div class="tb" id="tb"><i></i></div>'}${body}<div class="g"></div><div class="pls" id="pls">${chips()}</div>${done?'<button class="btn p" data-f data-a="dn">Дальше</button>':''}</div></div>`);
  const pn=$('.dq .pan');if(pn.scrollHeight>pn.clientHeight+3)pn.classList.add('tight');
  if(q.type=='detail'&&!done&&!bet)lens(q);else if(bet||!q.two&&q.type!='bel'){frame(p);if(done&&q.l)setTimeout(()=>{if(D&&D.ph=='show'&&D.q==q)frame(p,q.l[0],q.l[1],1.4)},900)}
  duelTick()}
function duelLobby(foc){const u=D.addr&&`http://${D.addr}/?k=${D.pin}`,slot=i=>{const p=D.pl[i];return`<div class="pl p${i} ${p?'':'no'}"><b>${p?esc(p.n):'Ждём игрока'}</b>${p?p.on?'<em class="yes">готов к игре</em>':'<em class="off">нет связи</em>':''}</div>`};
  if(!u)return draw(`<div class="scr end"><h1>Вдвоём</h1><p class="dl">${A&&!A.duelOpen||!A?'Игра вдвоём работает в приложении МурАрт.':'Нет домашней сети. Подключите это устройство к Wi-Fi и попробуйте ещё раз.'}</p><div class="row" style="width:min(100%,30rem)"><button class="btn" data-a="back">Назад</button><button class="btn p" data-f data-a="dr">Ещё раз</button></div></div>`);
  draw(`<div class="page scroll lob"><div class="lq">${duelQR(u)}<div><p>Наведите камеру каждого телефона на код.</p><p class="dim">Или откройте в браузере телефона</p><div class="ad">${D.addr}</div><p class="dim">и введите код <b class="gold">${D.pin}</b></p></div></div>
  <div class="lr"><h1>Вдвоём</h1><p class="dim">Вопросы на этом экране, ответы с телефонов. Телефоны должны быть в той же домашней сети Wi-Fi.</p><div class="pls">${slot(0)}${slot(1)}</div>
  <button class="btn" data-a="dh2" id="dh2">Картины: ${D.hall?hinfo(D.hall)[1]:'все залы'}</button>
  <div class="row"><button class="btn" data-a="back">Назад</button><button class="btn p" ${both()?'':'disabled'} data-a="dn" id="dgo">Начать</button></div></div></div>`,both()?foc||'#dgo':'#dh2')}
function duelEnd(){const [a,b]=D.pl,d=total(a)-total(b),w=d>0?a:b;
  draw(`<div class="scr end"><div class="gold">Партия окончена</div><h1>${d?'Победа: '+esc(w.n):'Ничья'}</h1>
  <div class="fin">${D.pl.map((p,i)=>`<div class="pl p${i}"><b>${esc(p.n)}</b><strong>${total(p)}</strong><em>${pl(p.pts,'очко','очка','очков')} + ${pl(p.coins,'монета','монеты','монет')}</em>${a.win+b.win?`<em>Побед: ${p.win}</em>`:''}</div>`).join('')}</div>
  <div class="row" style="width:min(100%,30rem)"><button class="btn" data-a="dq">Готово</button><button class="btn p" data-f data-a="dn">Ещё партия</button></div></div>`)}
// «Назад» во время партии сначала спрашивает
guard={view:duel,leave:duelLeave,back(){if(!D||D.ph=='lobby'||D.ph=='end')return false;
  if(D.ask)ACT.dc();else{D.hold=D.end?left():null;D.ask=true;show();duelPush()}return true}};
Object.assign(ACT,{duel:()=>go(duel),dn:duelNext,dr:()=>{duelLeave();show()},
dh2:()=>{const k=[''].concat(HALL.map(h=>h[0]));D.hall=k[(k.indexOf(D.hall)+1)%k.length];show('#dh2')},
dc:()=>{D.ask=false;if(D.hold!=null)D.end=Date.now()+D.hold;D.hold=null;show();duelPush();duelReady()},
dq:()=>{stack.pop();if(!stack.length)stack=[[home,[]]];show()}});
