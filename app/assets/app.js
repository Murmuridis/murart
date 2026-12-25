'use strict';
const A=window.MurArt||null,$=s=>document.querySelector(s),app=$('#app');
const by={};P.forEach(p=>by[p.id]=p);
const VER=A&&A.version?A.version():'в браузере',GAP=[1,3,7,21,60];
const RANK=[[0,'Зритель'],[5,'Любитель'],[12,'Знаток'],[20,'Коллекционер'],[30,'Эксперт'],[45,'Хранитель музея'],[65,'Куратор'],[85,'Директор музея'],[105,'Живая энциклопедия']];
const day=()=>{const d=new Date();return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)};
const rnd=n=>Math.floor(Math.random()*n),shuf=a=>{a=a.slice();for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pl=(n,a,b,c)=>{const m=n%100,k=n%10;return n+' '+(m>10&&m<15?c:k==1?a:k>1&&k<5?b:c)};
const tv=()=>!!(A&&A.isTv())||/[?&]tv/.test(location.search);

/* ---------- состояние ---------- */
const fresh=n=>({name:n,cards:{},xp:0,streak:0,last:0,ex:{}});
let S={cur:0,prof:[fresh('Я')],rem:{on:false,h:20,m:0}};
try{const j=JSON.parse(localStorage.getItem('murart'));if(j&&j.prof&&j.prof.length)S=Object.assign(S,j)}catch(e){}
const me=()=>S.prof[S.cur]||S.prof[0];
const save=()=>{try{localStorage.setItem('murart',JSON.stringify(S))}catch(e){}};
const card=id=>me().cards[id];
const seen=()=>P.filter(p=>card(p.id)),got=()=>P.filter(p=>card(p.id)&&card(p.id).got),due=()=>P.filter(p=>card(p.id)&&card(p.id).due<=day());
const rank=()=>{const n=got().length;let r;for(const x of RANK)if(n>=x[0])r=x[1];return r};
const ROUTE=[].concat(...CITY.map(c=>P.filter(p=>p.c==c[0])));
// залы
const CT={};CITY.forEach(c=>CT[c[0]]=c);
const hallOf=p=>CT[p.c][6]||'nl',HR={};HALL.forEach(h=>HR[h[0]]=ROUTE.filter(p=>hallOf(p)==h[0]));
const hall=()=>HR[me().hall]?me().hall:'nl',hinfo=h=>HALL.find(x=>x[0]==(h||hall())),cities=()=>CITY.filter(c=>(c[6]||'nl')==hall());
const IM=P.filter(p=>!p.x),types=p=>p.x?['fact','who','bel']:['fact','who','detail','bel'];
function touch(){const m=me(),d=day();if(m.last!=d){m.streak=m.last==d-1?m.streak+1:1;m.last=d}save()}
function streak(){const m=me();return m.last>=day()-1?m.streak:0}
function learn(p){if(!card(p.id))me().cards[p.id]={box:0,due:day()+1,got:false};touch()}
function grade(p,ok,pts){const c=card(p.id),m=me();
  if(ok)m.xp+=pts||10;
  if(c){if(!ok){c.box=0;c.due=day()+1}
    else{c.got=true;if(c.due<=day()){c.due=day()+GAP[Math.min(c.box+1,4)];c.box=Math.min(c.box+1,4)}}}
  touch()}
// объединение прогресса двух устройств: берём лучшее
function merge(o){if(!o||typeof o!='object'||!o.cards)return false;const m=me();
  for(const id in o.cards){if(!by[id])continue;const a=m.cards[id],b=o.cards[id];
    const box=Math.max(0,Math.min(4,+b.box||0)),d=+b.due||day();
    if(!a)m.cards[id]={box,due:d,got:!!b.got};
    else{if(box>a.box||(box==a.box&&d>a.due)){a.box=box;a.due=d}a.got=a.got||!!b.got}}
  m.xp=Math.max(m.xp,+o.xp||0);
  if((+o.last||0)>m.last){m.last=+o.last;m.streak=+o.streak||1}else if(+o.last==m.last)m.streak=Math.max(m.streak,+o.streak||0);
  for(const k in o.ex||{})if(CITY.some(c=>c[0]==k))m.ex[k]=true;
  save();return true}

/* ---------- экран и фокус ---------- */
let wide=false,view=null,stack=[],timer=0,guard=null; // guard: экран игры вдвоём (two.js)
function fit(){const w=innerWidth,h=innerHeight;wide=w>h*1.15;
  document.documentElement.style.fontSize=(wide?Math.max(11,Math.min(w/60,h/33.75)):Math.max(15,Math.min(w/24.4,h/46)))+'px';
  document.body.classList.toggle('wide',wide)}
function draw(html,foc){app.innerHTML=html;
  const f=foc&&$(foc)||$('[data-f]')||$('#app button');
  if(f&&document.body.classList.contains('kbd'))f.focus({preventScroll:true})}
function go(fn,...a){stack.push([fn,a]);if(stack.length>30)stack.splice(1,1);show()}
function show(foc){clearTimeout(timer);if(A&&A.awake)A.awake(false);const [fn,a]=stack[stack.length-1];view=fn;if(guard&&fn!=guard.view)guard.leave();fn(...a,foc)}
function root(fn){stack=[[fn,[]]];show('.nav .on')}
function back(){if(stopHost())return true;if(guard&&view==guard.view&&guard.back())return true;if(stack.length>1){stack.pop();show();return true}if(stack[0]&&stack[0][0]!=home){root(home);return true}return false}
window.appBack=back;
const nav=on=>'<div class="nav"><b>МурАрт</b>'+[['home','Сегодня'],['map','Карта'],['games','Игры'],['deck','Колода'],['more',U.st=='new'?'Ещё •':'Ещё']].map(n=>`<button data-a="nav" data-v="${n[0]}" class="${n[0]==on?'on':''}">${n[1]}</button>`).join('')+'</div>';
const img=(p,t)=>`${t?'th':'img'}/${p.id}.jpg`;
const meta=p=>`${ART[p.a][0]}, ${p.y}`;
// карточка-рассказ: когда репродукции нет
const plate=(p,h)=>`<div class="plt"><div><b>${h?'?':ART[p.a][0]}</b><strong>${p.t}</strong><span>${p.y}</span></div></div>`;
const pic=(p,h)=>p.x?plate(p,h):`<img src="${img(p)}" alt="${esc(p.t)}">`;
const thumb=(p,lazy)=>p.x?`<div class="tpl"><b>${ART[p.a][0].split(' ').pop()}</b></div>`:`<img ${lazy?'loading="lazy"':''} src="${img(p,1)}" alt="">`;
const srch=p=>'https://www.google.com/search?udm=2&q='+encodeURIComponent(ART[p.a][0]+' '+p.t);

/* ---------- сегодня ---------- */
function today(){const r=HR[hall()];return r.find(p=>!card(p.id))||r[day()%r.length]}
const PORT={};
function home(){const p=today(),d=due().length,n=seen().length,H=HR[hall()],hs=H.filter(x=>card(x.id)).length,hg=H.filter(x=>card(x.id)&&card(x.id).got).length,all=hs>=H.length,im=new Image;
  const put=()=>{const port=p.x||PORT[p.id]<1.15;
  draw(`<div class="hero ${port?'port':''} ${p.x?'px':''}">${pic(p)}<div class="sh"></div>
  <div class="st">${streak()?pl(streak(),'день','дня','дней')+' подряд':rank()}</div>
  <div class="tx"><div><div class="gold">${hinfo()[1]}. ${all?'Картина дня':hs?'Дальше по пути':'Начало пути'}: ${CT[p.c][1]}</div>
  <h1>${p.t}</h1><div class="dim">${p.h}</div>
  <div class="dim" style="font-size:.9em">${rank()}, собрано в зале ${hg} из ${H.length}${streak()>1&&wide?', '+pl(streak(),'день','дня','дней')+' подряд':''}</div></div>
  <div class="bt"><button class="btn p" data-f data-a="les" data-v="${p.id}">Войти в картину</button>
  ${n?`<button class="btn" data-a="check">${d?'Повторить: '+pl(d,'картина','картины','картин'):'Проверить себя'}</button>`:`<button class="btn" data-a="nav" data-v="games">Сразу играть</button>`}
  <button class="btn" data-a="halls">Выбрать зал</button></div></div></div>`+nav('home'))};
  if(p.x||PORT[p.id])put();else{im.onload=()=>{PORT[p.id]=im.width/im.height;if(view==home)put()};im.onerror=()=>{PORT[p.id]=1.4;put()};im.src=img(p)}}

/* ---------- увеличение картины ---------- */
function frame(p,x,y,z){const b=$('.pic'),i=$('.pic img');if(!b||!i)return;
  const f=()=>{const W=b.clientWidth,H=b.clientHeight,r=i.naturalWidth/i.naturalHeight,w=Math.min(W,H*r),h=w/r;
    i.style.width=w+'px';i.style.height=h+'px';
    let s=1,tx=(W-w)/2,ty=(H-h)/2;
    if(z){s=z*Math.max(1,Math.min(1.6,W/w*.7));tx=W/2-x*w*s;ty=H/2-y*h*s;
      const lim=(t,V,v)=>v*s<=V?(V-v*s)/2:Math.min(0,Math.max(V-v*s,t));tx=lim(tx,W,w);ty=lim(ty,H,h)}
    i.style.transform=`translate(${tx}px,${ty}px) scale(${s})`};
  if(i.complete&&i.naturalWidth)f();else i.onload=f}
const X='<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l12 12M15 3L3 15"/></svg>';
const shell=(pic,pan,q)=>`<div class="les ${q||''}"><div class="pic">${pic}<button class="x" data-a="back" aria-label="Закрыть">${X}</button></div><div class="pan scroll">${pan}</div></div>`;

/* ---------- урок ---------- */
let L=null;
function lesson(id,only){const p=by[id];if(!L||L.id!=id)L={id,st:0,only:!!only};
  draw(shell(pic(p),'<div id="pan" style="display:contents"></div>'));frame(p);pan()}
// страницы урока: рассказ, три детали, факты (если есть), мастер
const pages=p=>['s',0,1,2].concat(FP[p.id]?['fp']:[],FA[p.a]?['fa']:[],['m']);
const facts=l=>l.map(f=>`<p>${f[0]}</p><p class="src">Источник: ${f[1]}</p>`).join('');
function pan(){const p=by[L.id],a=ART[p.a],s=L.st,pg=pages(p),kd=pg[s],k=$('#pan');if(!k)return;let h='';
  const dots=`<div class="dots">${pg.map((_,i)=>`<i class="${i<=s?'on':''}"></i>`).join('')}</div>`;
  if(s==0)h=`${dots}<div class="gold">${meta(p)}</div><h1>${p.t}</h1><p>${p.s}</p><p class="dim" style="font-size:.85em">${MUS[p.m]}.${p.part?' Показан фрагмент.':''}${p.x==1?' Репродукции нет: авторские права ещё действуют.':p.x?' Репродукции в приложении пока нет.':''}</p><div class="g"></div>${p.x?`<div class="row"><button class="btn" data-a="find" data-v="${p.id}">Увидеть</button><button class="btn p" data-f data-a="step">Дальше</button></div>`:'<button class="btn p" data-f data-a="step">На что смотреть</button>'}`;
  else if(s<4){const l=p.look[s-1];h=`${dots}<div class="gold">${p.x?'Представьте':'Деталь'} ${s} из 3</div><h2>${l[l.length-1]}</h2><div class="g"></div><div class="row"><button class="btn" data-a="prev">Назад</button><button class="btn p" data-f data-a="step">Дальше</button></div>`}
  else if(kd!='m')h=`${dots}<div class="gold">${kd=='fp'?'История картины':'Из жизни художника'}</div><h2>${kd=='fp'?p.t:a[0]}</h2>${facts((kd=='fp'?FP[p.id]:FA[p.a]).slice(0,2))}<div class="g"></div><div class="row"><button class="btn" data-a="prev">Назад</button><button class="btn p" data-f data-a="step">Дальше</button></div>`;
  else h=`${dots}<div class="gold">Как узнать руку мастера</div><h1>${a[0]}</h1><div class="dim">${a[1]}</div><p>${a[2]}</p><div class="g"></div>
    ${L.only?'<button class="btn p" data-f data-a="back">Готово</button>':'<button class="btn p" data-f data-a="lq">Забрать карту: 2 вопроса</button>'}`;
  k.innerHTML=h;k.parentNode.scrollTop=0;
  if(p.x);else if(s>0&&s<4)frame(p,...p.look[s-1]);else frame(p);
  const f=k.querySelector('[data-f]');if(document.body.classList.contains('kbd'))f.focus({preventScroll:true})}

/* ---------- вопросы ---------- */
const AH={};P.forEach(p=>(AH[p.a]=AH[p.a]||{})[hallOf(p)]=1);
const near=p=>{const g=ART[p.a][3],h=hallOf(p),w=a=>(ART[a][3]==g?0:2)+(AH[a]&&AH[a][h]?0:1);return shuf(Object.keys(ART).filter(a=>a!=p.a)).sort((a,b)=>w(a)-w(b))};
const twin=p=>TWINS.find(t=>t[0]==p.a||t[1]==p.a);
function make(type,p,pool){
  if(type=='fact')return{type,p,q:p.q[0],o:shuf(p.q[1]),r:p.q[1][0],e:p.q[2]};
  if(type=='who')return{type,p,q:p.x?'Кто автор?':'Чья это рука?',o:shuf([ART[p.a][0]].concat(near(p).slice(0,3).map(a=>ART[a][0]))),r:ART[p.a][0],e:`«${p.t}», ${p.y}. ${ART[p.a][2]}`};
  if(type=='detail'){const l=p.look[rnd(3)];const w=x=>(ART[x.a][3]==ART[p.a][3]?0:2)+(hallOf(x)==hallOf(p)?0:1),o=shuf(IM.filter(x=>x!=p&&x.a!=p.a)).sort((a,b)=>w(a)-w(b)).slice(0,3);
    return{type,p,l,z:0,q:'Из какой картины эта деталь?',o:shuf([p.t].concat(o.map(x=>x.t))),r:p.t,e:`${meta(p)}. ${l[3]}`}}
  if(type=='time'){const c=shuf(pool&&pool.length>5?pool:IM).filter(x=>Math.abs(x.n-p.n)>=12);const x=c[0]||IM.find(x=>Math.abs(x.n-p.n)>=12);const f=p.n<x.n?p:x;
    return{type,p,two:shuf([p,x]),q:'Что написали раньше?',r:f.id,e:`«${p.t}»: ${p.y}. «${x.t}»: ${x.y}.`}}
  if(type=='twin'){const t=twin(p);return{type,p,q:`${ART[t[0]][0]} или ${ART[t[1]][0]}?`,o:[ART[t[0]][0],ART[t[1]][0]],r:ART[p.a][0],e:`«${p.t}». ${t[2]}`}}
  const x=FALSE_[p.id]&&Math.random()<.68?[FALSE_[p.id][0],false,FALSE_[p.id][1]]:p.b;
  return{type:'bel',p,q:x[0],o:['Верю','Не верю'],r:x[1]?'Верю':'Не верю',e:x[2]}}
let Q=null;
// выбор картин: сначала те, что пора повторить, затем изученные, затем новые
function pick(n,flt){const f=flt||(()=>true),d=shuf(due().filter(f)),s=shuf(seen().filter(p=>f(p)&&!d.includes(p))),nw=P.filter(p=>f(p)&&!card(p.id)),uh=shuf(nw.filter(p=>hallOf(p)==hall())),u=uh.concat(shuf(nw.filter(p=>hallOf(p)!=hall())));
  const known=d.concat(s),k=Math.min(known.length,Math.max(Math.ceil(n*.7),n-u.length));return known.slice(0,k).concat(u).slice(0,n)}
function start(list,o){Q=Object.assign({list,i:0,ok:0,pts:0,ans:null,miss:[]},o);if(stack[stack.length-1][0]==quiz)stack.pop();go(quiz)}
function check(){const s=shuf(due());const rest=shuf(seen().filter(p=>!s.includes(p)));
  const ps=s.concat(rest).slice(0,Math.max(5,Math.min(10,s.length)));if(!ps.length)return;
  start(ps.map((p,i)=>{const T=types(p);return make(T[(i+rnd(2))%T.length],p)}),{name:s.length?'Повторение':'Проверка',again:check})}
const GAME={who:['Чья рука?','Узнайте художника по картине'],detail:['Деталь','Виден только фрагмент. Чем раньше узнали, тем больше очков'],time:['Лента времени','Какую картину написали раньше?'],twin:['Двойники','Два похожих мастера. Кто из них?'],bel:['Веришь или нет','Правда или выдумка о картине']};
const COVER={who:'pearl',detail:'watch',time:'annun',twin:'coymans',bel:'swan'};
function play(g){const ps=pick(8,g=='twin'?p=>!p.x&&twin(p):g=='bel'?null:p=>!p.x);start(ps.map(p=>make(g,p,seen().filter(x=>!x.x))),{name:GAME[g][0],again:()=>play(g)})}
function exam(c){const ps=shuf(P.filter(p=>p.c==c)),all=[];for(let k=0;k<4;k++)ps.forEach((p,i)=>{const T=types(p);if(k<T.length)all.push([T[(i+k)%T.length],p])});
  const l=all.slice(0,Math.max(6,Math.min(10,ps.length+2))).map(x=>make(x[0],x[1]));
  start(l,{name:'Экзамен. '+CITY.find(x=>x[0]==c)[1],exam:c,again:()=>exam(c)})}
function quiz(foc){if(Q.i>=Q.list.length)return result();
  const q=Q.list[Q.i],p=q.p,done=Q.ans!=null,ok=done&&Q.ans==q.r;let pc;
  if(q.two)pc=`<div class="two">${q.two.map(x=>`<button data-a="ans" data-v="${x.id}" ${done?'disabled':''} class="${done?(x.id==q.r?'ok':x.id==Q.ans?'no':''):''}"><img src="${img(x)}" alt=""><span>${x.t}${done?', '+x.y:''}</span></button>`).join('')}</div>`;
  else if(q.type=='bel')pc=`<div class="bel"><div class="card bk"><div class="tpl"></div><div class="nm">${p.t}</div></div><div class="card">${thumb(p)}<div class="nm">${p.t}</div></div></div>`;
  else if(q.type=='detail'&&!done)pc='<div class="lens"><img alt=""></div>';
  else pc=pic(p,q.type=='who'&&!done);
  const pts=[100,60,30][q.z||0];
  const pan=`<div style="display:flex;justify-content:space-between" class="dim"><span>${Q.name}</span><span>${Q.i+1} из ${Q.list.length}</span></div><h2>${q.q}</h2>`+
  (q.two?(done?'':'<p class="dim">Выберите картину</p>'):`<div class="opts">${q.o.filter(o=>!done||o==q.r||o==Q.ans).map((o,i)=>`<button class="opt ${done?(o==q.r?'ok':o==Q.ans?'no':''):''}" ${done?'disabled':''} ${i?'':'data-f'} data-a="ans" data-v="${esc(o)}">${o}</button>`).join('')}</div>`)+
  (done?`<div class="ver ${ok?'ok':'no'}">${ok?'Верно':q.two?'Нет':q.type=='bel'?(q.r=='Верю'?'Нет, это правда':'Нет, это выдумка'):'Нет. '+q.r}</div><p>${q.e}</p><div class="g"></div><button class="btn p" data-n data-a="next">${Q.i+1<Q.list.length?'Дальше':'Итог'}</button>`
    :q.type=='detail'?`<div class="g"></div>${q.z<2?`<button class="btn" data-a="out">Отдалить. Сейчас ${pts} очков</button>`:`<div class="dim">Сейчас ${pts} очков</div>`}`:'<div class="g"></div>');
  draw(shell(pc,pan,'q'),done?'[data-n]':foc||(q.two?'.two button':'[data-f]'));
  if(done){const b=$('[data-n]');if(b)setTimeout(()=>b.scrollIntoView&&b.scrollIntoView({block:'end'}),30)}
  if(q.type=='detail'&&!done)lens(q);else if(!q.two&&q.type!='bel'){frame(p);if(done&&q.l)setTimeout(()=>frame(p,q.l[0],q.l[1],1.4),900)}}
function lens(q){const b=$('.pic'),l=$('.lens'),i=l.querySelector('img'),D=Math.min(b.clientWidth,b.clientHeight)*.82;l.style.width=l.style.height=D+'px';
  i.onload=()=>{const d=l.clientWidth,z=[1.05,.7,.45][q.z]*q.l[2],m=Math.min(i.naturalWidth,i.naturalHeight),s=d/m*Math.max(1.15,z),w=i.naturalWidth*s,h=i.naturalHeight*s;
    const c=(v,V)=>Math.min(0,Math.max(d-V,d/2-v*V));i.style.cssText=`position:absolute;transition:none;width:${w}px;height:${h}px;left:${c(q.l[0],w)}px;top:${c(q.l[1],h)}px`};i.src=img(q.p)}
function answer(v){if(Q.ans!=null)return;const q=Q.list[Q.i];Q.ans=v;const ok=v==q.r;const pts=q.type=='detail'?[100,60,30][q.z]/10:10;
  if(ok){Q.ok++;Q.pts+=pts*10}else if(!Q.miss.includes(q.p))Q.miss.push(q.p);
  if(Q.les&&ok&&card(q.p.id)){card(q.p.id).got=true;me().xp+=pts;touch()}else if(!Q.les)grade(q.p,ok,pts);else touch();
  show()}
function result(){const n=Q.list.length,good=Q.ok/n>=.8;if(Q.exam&&good){me().ex[Q.exam]=true;save()}
  const line=Q.les?(Q.ok?'Карта в вашей колоде':'Карта пока не ваша. Она вернётся завтра'):Q.exam?(good?'Экзамен сдан. Город пройден':'Для зачёта нужно 80%'):good?'Отличный глаз':Q.ok/n>=.5?'Хорошо. Ошибки вернутся завтра':'Трудно, но теперь вы это видели';
  const nx=Q.les&&HR[hall()].find(p=>!card(p.id));
  draw(`<div class="scr end"><div class="big">${Q.ok} из ${n}</div><h2>${line}</h2>
  ${Q.miss.length&&!Q.les?`<div class="strip" style="max-width:90%">${Q.miss.slice(0,wide?6:3).map(p=>`<button class="th" data-a="open" data-v="${p.id}">${thumb(p)}<span>${p.t}</span></button>`).join('')}</div>`:''}
  <div class="dim">${rank()}. В колоде ${got().length} из ${P.length}</div>
  <div class="row" style="width:min(100%,30rem)">${nx?`<button class="btn" data-a="les" data-v="${nx.id}">Ещё картина</button>`:Q.les?'':'<button class="btn" data-a="again">Ещё раз</button>'}<button class="btn p" data-f data-a="fin">Готово</button></div></div>`)}

/* ---------- карта ---------- */
let BX=HALL[0][3];const pr=(lo,la)=>[(lo-BX[0])/(BX[2]-BX[0])*1020,(BX[3]-la)/(BX[3]-BX[1])*1000];
const path=(a,z)=>'M'+a.map(c=>pr(c[0],c[1]).map(v=>v.toFixed(1)).join(' ')).join('L')+(z?'Z':'');
let city=null;
function map(foc){BX=hinfo()[3];if(!city||!cities().some(c=>c[0]==city))city=today().c;const G=GEO[hall()];const c=CITY.find(x=>x[0]==city),ps=P.filter(p=>p.c==city),k=ps.filter(p=>card(p.id)).length;
  const pts=cities().map(c=>{const [x,y]=pr(c[2],c[3]),q=P.filter(p=>p.c==c[0]),n=q.filter(p=>card(p.id)).length;return`<button class="pt ${c[4]} ${me().ex[c[0]]?'done':n?'part':''} ${c[0]==city?'sel':''}" data-x="${x/1020}" data-y="${y/1000}" data-a="city" data-v="${c[0]}" ${c[0]==city?'data-f':''}><i></i><span>${c[1]}</span></button>`}).join('');
  const way=cities().map(c=>[c[2],c[3]]);
  draw(`<div class="${wide?'mpw':'scr scroll'}"><div class="mp"><svg viewBox="0 0 1020 1000" preserveAspectRatio="xMidYMid meet" overflow="visible" aria-hidden="true">
  <path d="${G.land.map(l=>path(l,1)).join('')}" fill="#2a2419" fill-rule="evenodd" stroke="#6f5f41" stroke-width="3" stroke-linejoin="round"/>${(G.lake||[]).map(l=>`<path d="${path(l,1)}" fill="#0f2023" stroke="#6f5f41" stroke-width="3" stroke-linejoin="round"/>`).join('')}
  ${G.river.map(r=>`<path d="${path(r)}" fill="none" stroke="#1d3d42" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
  <path d="${path(way)}" fill="none" stroke="#e3c27a" stroke-opacity=".55" stroke-width="3" stroke-dasharray="3 11" stroke-linecap="round"/></svg>${pts}</div>
  <div class="mpi scroll" style="${wide?'display:flex;flex-direction:column;gap:.8rem':'padding:1.1rem 1.25rem 6rem;display:flex;flex-direction:column;gap:.8rem;overflow:visible'}">
  <button class="hl gold" data-a="halls">${hinfo()[1]}<i>Сменить зал</i></button><h1>${c[1]}</h1><p>${c[5]}</p><div class="dim">Изучено ${k} из ${ps.length}</div><div class="bar"><i style="width:${k/ps.length*100}%"></i></div>
  <div class="strip" style="flex:none">${ps.map(p=>`<button class="th ${card(p.id)?'':'new'}" data-a="open" data-v="${p.id}">${thumb(p)}<span>${p.t}</span></button>`).join('')}</div>
  ${wide?'<div style="flex:1"></div>':''}
  ${k<ps.length?`<button class="btn p" data-a="les" data-v="${ps.find(p=>!card(p.id)).id}">${k?'Продолжить':'Сойти в городе'}</button>`:`<button class="btn p" data-a="exam" data-v="${city}">${me().ex[city]?'Экзамен сдан. Повторить':'Сдать экзамен'}</button>`}
  </div></div>`+nav('map'),foc||'.nav .on');place()}
function place(){const m=$('.mp');if(!m)return;const W=m.clientWidth,H=m.clientHeight,s=Math.min(W/1020,H/1000),ox=(W-1020*s)/2,oy=(H-1000*s)/2;
  document.querySelectorAll('.pt').forEach(b=>{b.style.left=ox+b.dataset.x*1020*s+'px';b.style.top=oy+b.dataset.y*1000*s+'px'})}

/* ---------- игры, колода, ещё ---------- */
// лента проверенных фактов
let FL=[],FI=0;const allF=()=>Object.keys(FP).reduce((r,k)=>r.concat(FP[k].map(f=>({p:by[k],f,t:by[k].t,l:'История картины'}))),[]).concat(Object.keys(FA).reduce((r,k)=>r.concat(FA[k].map(f=>({p:P.find(p=>p.a==k&&!p.x)||P.find(p=>p.a==k),f,t:ART[k][0],l:'Из жизни художника'}))),[]));
function factv(){if(!FL.length)FL=shuf(allF());const x=FL[FI%FL.length];draw(shell(pic(x.p),`<div style="display:flex;justify-content:space-between;gap:1rem"><span class="gold">${x.l}</span><span class="dim">${FI%FL.length+1} из ${FL.length}</span></div><h1>${x.t}</h1>${facts([x.f])}<p class="dim" style="font-size:.85em">На картине: ${x.p.t}, ${meta(x.p)}</p><div class="g"></div><div class="row"><button class="btn" data-a="open" data-v="${x.p.id}">К картине</button><button class="btn p" data-f data-a="nf">Ещё факт</button></div>`));frame(x.p)}
function games(){draw(`<div class="page scroll"><h1 style="margin-bottom:1.2rem">Игры</h1><div class="list"><button class="it" data-a="duel"><img src="th/dance.jpg" alt=""><div><h2>Вдвоём</h2><div class="dim">Вопросы на этом экране, ответы с двух телефонов. В конце аукцион</div></div></button>${Object.keys(GAME).map((g,i)=>`<button class="it" data-a="play" data-v="${g}"><img src="th/${COVER[g]}.jpg" alt=""><div><h2>${GAME[g][0]}</h2><div class="dim">${GAME[g][1]}</div></div></button>`).join('')}
  <button class="it" data-a="facts"><img src="th/mona.jpg" alt=""><div><h2>Проверенные факты</h2><div class="dim">Истории картин и художников с указанием источника</div></div></button>
  <button class="it" data-a="gal"><img src="th/delft.jpg" alt=""><div><h2>Режим галереи</h2><div class="dim">Картины сменяют друг друга, как в музее</div></div></button></div></div>`+nav('games'),'.nav .on')}
let dh='';
function deck(foc){if(!HR[dh])dh=hall();const H=HR[dh],g=l=>l.filter(p=>card(p.id)&&card(p.id).got).length;
  draw(`<div class="page scroll"><h1>Колода шедевров</h1><p class="dim" style="margin:.5rem 0 1rem">Собрано ${got().length} из ${P.length}. Карта ваша, когда вы верно ответили на вопрос о картине.</p>
  <div class="chips">${HALL.map(h=>`<button class="chip ${h[0]==dh?'on':''}" data-a="dh" data-v="${h[0]}">${h[1]} <i>${g(HR[h[0]])}/${HR[h[0]].length}</i></button>`).join('')}</div>
  <div class="deck">${H.map(p=>{const c=card(p.id);return`<button class="dc ${c&&c.got?'':'lock'}" data-a="open" data-v="${p.id}">${thumb(p,1)}<span>${p.t}</span></button>`}).join('')}</div></div>`+nav('deck'),foc||'.nav .on')}
/* ---------- залы ---------- */
function halls(){draw(`<div class="page scroll"><h1>Залы</h1><p class="dim" style="margin:.5rem 0 1.1rem">Каждый день вас ждёт картина из выбранного зала. Собранное в других залах сохраняется.</p>
  <div class="list">${HALL.map(h=>{const l=HR[h[0]],n=l.filter(p=>card(p.id)).length;return`<button class="it" data-a="hall" data-v="${h[0]}" ${h[0]==hall()?'data-f':''}><img src="th/${h[4]}.jpg" alt=""><div style="flex:1"><h2>${h[1]}</h2><div class="dim">${h[2]}</div><div class="dim" style="font-size:.88em;margin:.35rem 0">${h[0]==hall()?'<span class="gold">Вы здесь.</span> ':''}Изучено ${n} из ${l.length}</div><div class="bar"><i style="width:${n/l.length*100}%"></i></div></div></button>`}).join('')}</div>
  <button class="btn" data-a="back" style="margin-top:1.2rem;min-width:12rem">Назад</button></div>`)}
/* ---------- картина в интернете: на ТВ через код для телефона ---------- */
function find(id){const p=by[id],q=qrcode(0,'L');q.addData(srch(p));q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;
  draw(`<div class="scr end"><h2>${p.t}</h2><div class="dim">${meta(p)}</div><svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${n+6}" height="${n+6}" fill="#fff"/><path d="${d}" fill="#000"/></svg>
  <p class="dim" style="max-width:30rem">Наведите камеру телефона на код: откроется поиск этой картины.</p><button class="btn p" data-f data-a="back">Назад</button></div>`)}
const hm=()=>String(S.rem.h).padStart(2,'0')+':'+String(S.rem.m).padStart(2,'0');
function more(foc){const m=me();draw(`<div class="page scroll"><h1 style="margin-bottom:.8rem">Ещё</h1><div class="cols"><div>
  <div class="set"><div><b>${esc(m.name)}</b><div class="dim">${rank()}, ${pl(m.xp,'очко','очка','очков')}, ${pl(streak(),'день','дня','дней')} подряд</div></div><button class="btn" data-a="prof">Профили</button></div>
  <div class="set"><div><b>Перенос прогресса</b><div class="dim">Между ТВ, телефоном и планшетом по домашнему Wi-Fi</div></div><button class="btn" data-a="sync">Открыть</button></div></div><div>
  ${tv()?'<div class="set"><div><b>Напоминания</b><div class="dim">Включаются на телефоне или планшете</div></div></div>':`<div class="set"><div><b>Напоминание</b><div class="dim">${S.rem.on?'Каждый день в '+hm():'Выключено'}</div></div><button class="btn" id="rb" data-a="rem">${S.rem.on?'Выключить':'Включить'}</button></div>
  ${S.rem.on?`<div class="set"><div>Время</div><div class="row"><button class="btn" id="rm" data-a="time" data-v="-30">Раньше</button><button class="btn" id="rp" data-a="time" data-v="30">Позже</button></div></div>`:''}`}
  <div class="set"><div><b>Обновление</b><div class="dim" id="ut">${updText()}</div></div>${['load','wait','ask'].includes(U.st)?'':U.st=='new'||U.st=='stop'||U.st=='bad'?'<button class="btn p" id="ub" data-a="upd" data-v="1">Обновить</button>':'<button class="btn" id="ub" data-a="upd">Проверить</button>'}</div>
  <div class="set"><div><b>О приложении</b><div class="dim">МурАрт ${VER}. Залов: ${HALL.length}, работ: ${P.length}, художников: ${Object.keys(ART).length}. Репродукции: открытые коллекции музеев и Викисклад, общественное достояние. Снимок картины Мане «Бар в „Фоли-Бержер“»: Jean-Pierre Dalbéra, CC BY 2.0. Снимок картины Малевича «Спортсмены»: shakko, CC BY-SA 4.0, обрезан. Тексты лицензий: creativecommons.org. Берега на картах: Natural Earth.</div></div></div></div></div></div>`+nav('more'),foc||'.nav .on')}
const U={st:'',name:'',p:0};
function updText(){return{wait:'Проверяю…',last:'У вас последняя версия',new:`Доступна версия ${U.name}`,load:`Загружаю: ${U.p}%`,ask:'Подтвердите установку в системном окне. Прогресс сохранится.',
  stop:'Установка отменена',bad:'Не удалось обновить. Попробуйте ещё раз',fail:'Не удалось проверить. Нужен интернет'}[U.st]||'Версия '+VER}
window.onUpd=(st,name,p)=>{const old=U.st;U.st=st;if(name)U.name=name;U.p=p;
  if(U.quiet){U.quiet=false;if(st=='fail')U.st='';if(st=='new'&&[home,map,games,deck].includes(view)){const b=$('.nav [data-v=more]');if(b)b.textContent='Ещё •'}}
  if(view!=more)return;if(st=='load'&&old=='load'){$('#ut').textContent=updText();return}more(document.activeElement&&document.activeElement.id=='ub'||old=='wait'?'#ub':null)};
function updQuiet(){if(!A||!A.updCheck||S.upd==day())return;S.upd=day();save();U.quiet=true;A.updCheck()}
function prof(){draw(`<div class="page scroll"><h1 style="margin-bottom:.8rem">Профили</h1>${S.prof.map((p,i)=>`<div class="set"><div><b>${esc(p.name)}</b><div class="dim">Карт: ${Object.values(p.cards).filter(c=>c.got).length}</div></div>${i==S.cur?'<span class="gold">Сейчас</span>':`<button class="btn" data-a="usep" data-v="${i}">Выбрать</button>`}</div>`).join('')}
  <p class="dim" style="margin:1.2rem 0 .5rem">Имя</p><input id="nm" maxlength="16" placeholder="Например, Бася">
  <div class="row" style="margin-top:.8rem"><button class="btn" data-a="ren">Переименовать текущий</button>${S.prof.length<4?'<button class="btn p" data-a="addp">Добавить</button>':''}</div>
  <button class="btn" data-a="back" style="margin-top:1rem" data-f>Назад</button></div>`)}

/* ---------- перенос ---------- */
let host=false,num='',msg='';
function stopHost(){if(!host)return false;host=false;if(A)A.syncStop();show();return true}
function sync(foc){draw(`<div class="page scroll"><h1>Перенос прогресса</h1><p class="dim" style="margin:.6rem 0 1.1rem">Оба устройства должны быть в одной сети Wi-Fi. Прогресс объединится: лучшее сохранится на обоих. Переносится текущий профиль (${esc(me().name)}).</p>
  <div class="cols"><div><h2 style="margin-bottom:.7rem">1. На первом устройстве</h2>${host?`<div class="code">${host}</div><p class="dim">Введите этот код на втором устройстве. Не закрывайте экран.</p>`:'<button class="btn p" data-f data-a="host">Показать код</button>'}</div>
  <div style="margin-top:${wide?0:'1.6rem'}"><h2 style="margin-bottom:.7rem">2. На втором устройстве</h2><div class="code" style="min-height:1.5em">${num||'&nbsp;'}</div><div class="pads">${[1,2,3,4,5,6,7,8,9,0].map(n=>`<button class="btn" id="k${n}" data-a="key" data-v="${n}">${n}</button>`).join('')}</div>
  <div class="row" style="margin-top:.7rem;max-width:19rem"><button class="btn" id="kd" data-a="key" data-v="x">Стереть</button><button class="btn p" data-a="join" ${num.length==5?'':'disabled'}>Связать</button></div></div></div>
  <p class="gold" style="min-height:1.5em;margin-top:.9rem">${msg}</p><button class="btn" data-a="back">Назад</button></div>`,foc)}
window.onSync=(ok,txt)=>{host=false;let r=false;if(ok)try{r=merge(JSON.parse(txt))}catch(e){}
  msg=r?'Готово. Прогресс объединён.':'Не получилось. Проверьте код и что оба устройства в одной сети.';num='';if(view==sync)show()};

/* ---------- галерея ---------- */
function gallery(){const l=shuf(IM);let i=-1,k=0;draw('<div class="gal"><img alt=""><img alt=""><div class="cap"></div></div>');if(A&&A.awake)A.awake(true);
  const im=document.querySelectorAll('.gal img');
  const step=()=>{if(view!=gallery||!$('.gal'))return;i=(i+1)%l.length;const p=l[i],a=im[k],b=im[1-k];k=1-k;a.onload=()=>{a.classList.add('on');b.classList.remove('on');$('.cap').innerHTML=`${p.t}<div class="gold" style="font-size:.85em">${meta(p)}</div>`};a.src=img(p);clearTimeout(timer);timer=setTimeout(step,20000)};
  gallery.step=step;step()}

/* ---------- действия ---------- */
const NAV={home,map,games,deck,more};
const ACT={
halls:()=>go(halls),hall:v=>{me().hall=v;save();city=null;dh=v;stack.pop();const f=stack[0]&&stack[0][0];root(f==map||f==deck?f:home)},dh:v=>{dh=v;deck(`.chip[data-v=${v}]`)},
find:v=>{const u=srch(by[v]);if(tv())go(find,v);else if(A&&A.openUrl)A.openUrl(u);else window.open(u)},
nav:v=>{city=v=='map'?null:city;if(v=='deck')dh=hall();root(NAV[v])},back,
les:v=>{L=null;if(view==quiz)stack.pop();go(lesson,v)},open:v=>{L=null;go(lesson,v,!!card(v))},
facts:()=>{FL=[];FI=0;go(factv)},nf:()=>{FI++;factv()},
step:()=>{L.st++;pan()},prev:()=>{L.st--;pan()},
lq:()=>{const p=by[L.id];learn(p);stack.pop();L=null;start([make('fact',p),make(Math.random()<.5?'bel':'who',p)],{name:'Карта',les:true})},
check,play,exam,ans:answer,again:()=>Q.again(),
next:()=>{Q.i++;Q.ans=null;show()},out:()=>{Q.list[Q.i].z++;show('[data-a=out]')},
fin:()=>{stack.pop();if(!stack.length)stack=[[home,[]]];show()},
city:v=>{city=v;map(`.pt[data-v=${v}]`)},gal:()=>go(gallery),
prof:()=>go(prof),usep:v=>{S.cur=+v;save();show()},
addp:()=>{const n=$('#nm').value.trim();if(!n)return $('#nm').focus();S.prof.push(fresh(n));S.cur=S.prof.length-1;save();show()},
ren:()=>{const n=$('#nm').value.trim();if(!n)return $('#nm').focus();me().name=n;save();show()},
rem:()=>{S.rem.on=!S.rem.on;setRem();more('#rb')},
time:v=>{let t=(S.rem.h*60+S.rem.m+ +v+1440)%1440;S.rem.h=Math.floor(t/60);S.rem.m=t%60;setRem();more(v<0?'#rm':'#rp')},
upd:v=>{U.quiet=false;if(!A||!A.updCheck)return onUpd('fail','',0);if(v){U.st='load';U.p=0;A.updInstall()}else{U.st='wait';A.updCheck()}more()},
sync:()=>{num='';msg='';go(sync)},
host:()=>{const c=A?A.syncHost(JSON.stringify(me())):'';if(c){host=c;msg=''}else msg='Нет подключения к Wi-Fi.';sync()},
key:v=>{if(v=='x')num=num.slice(0,-1);else if(num.length<5)num+=v;sync(num.length==5?'[data-a=join]':v=='x'?'#kd':'#k'+v)},
join:()=>{msg='Связываю…';const c=num;sync();if(A)A.syncJoin(c,JSON.stringify(me()));else onSync(false)}};
function setRem(){save();if(A&&A.remind)A.remind(S.rem.on,S.rem.h,S.rem.m)}
app.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b){if(view==gallery)gallery.step();return}if(b.disabled)return;ACT[b.dataset.a](b.dataset.v)});

/* ---------- пульт ---------- */
function move(dx,dy){const c=document.activeElement,all=[...document.querySelectorAll('#app button:not(:disabled),#app input')].filter(b=>b.offsetParent!==null);
  if(!all.length)return;if(!all.includes(c)){(document.querySelector('[data-f]')||all[0]).focus();return}
  const r=c.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,bs=1e9;
  for(const b of all){if(b==c)continue;const q=b.getBoundingClientRect(),x=q.left+q.width/2,y=q.top+q.height/2;
    const main=dx?(x-cx)*dx:(y-cy)*dy;if(main<4)continue;
    const gap=dx?Math.max(0,q.top-r.bottom,r.top-q.bottom):Math.max(0,q.left-r.right,r.left-q.right);
    const edge=dx?(dx>0?q.left-r.right:r.left-q.right):(dy>0?q.top-r.bottom:r.top-q.bottom);
    const s=Math.max(0,edge)+gap*3+Math.abs(dx?y-cy:x-cx)*.25;if(s<bs){bs=s;best=b}}
  if(best){best.focus({preventScroll:true});best.scrollIntoView({block:'nearest',inline:'nearest'});const p=best.closest('.page');if(p){const q=best.getBoundingClientRect(),h=innerHeight;if(q.bottom>h-20)p.scrollTop+=q.bottom-h+30;const top=wide?90:20;if(q.top<top&&!best.closest('.nav'))p.scrollTop-=top-q.top}}
  else{const s=document.querySelector('.pan.scroll,.page.scroll,.mpi.scroll');if(s&&dy)s.scrollTop+=dy*120}}
addEventListener('keydown',e=>{const k=e.key,inp=document.activeElement&&document.activeElement.tagName=='INPUT';
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(k)){
    if(!document.body.classList.contains('kbd')){document.body.classList.add('kbd');if(!document.activeElement||document.activeElement==document.body){e.preventDefault();const f=$('[data-n]')||$('[data-f]')||$('#app button');if(f)f.focus();return}}
    if(view==gallery){e.preventDefault();gallery.step();return}
    if(inp&&(k=='ArrowLeft'||k=='ArrowRight'||k=='Enter'))return;
    e.preventDefault();
    if(k=='Enter'){if(!e.repeat&&document.activeElement&&document.activeElement.click)document.activeElement.click();return}
    move(k=='ArrowRight'?1:k=='ArrowLeft'?-1:0,k=='ArrowDown'?1:k=='ArrowUp'?-1:0)}
  else if(k=='Escape'){e.preventDefault();back()}});
addEventListener('touchstart',()=>document.body.classList.remove('kbd'),{passive:true});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(document.activeElement&&document.activeElement.tagName=='INPUT')return;fit();if(view==lesson&&L)lesson(L.id);else if(view!=gallery)show()},150)});
fit();if(tv())document.body.classList.add('kbd');if(S.rem.on)setRem();
stack=[[home,[]]];show();updQuiet();
