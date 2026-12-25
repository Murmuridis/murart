'use strict';
const m=document.getElementById('m'),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mem={get:k=>{try{return localStorage.getItem(k)||''}catch(e){return''}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
let id=mem.get('duel-id');if(!/^[a-z0-9]{12}$/.test(id)){id='';while(id.length<12)id+='abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random()*36)];mem.set('duel-id',id)}
let k=(/[?&]k=(\d{4})/.exec(location.search)||[])[1]||'',name=mem.get('duel-name'),v=0,st=null,end=0,bet=0,betStep=0,sent=0,ctl=null,run=0,lost=false;
const sgn=n=>n>0?'+'+n:n<0?'−'+-n:'0';
const url=p=>`/api/${p}?id=${id}&k=${k}`;
async function send(o){try{return(await fetch(url('in'),{method:'POST',body:JSON.stringify(o)})).status}catch(e){return 0}}
function form(msg){run++;st=null;m.innerHTML=`<h1>МурАрт</h1><h2>Игра вдвоём</h2>${msg?`<p class="no" role="alert">${msg}</p>`:''}<label class="dim" for="n">Ваше имя</label><input id="n" maxlength="14" autocomplete="off" value="${esc(name)}">
  ${k?'':'<label class="dim" for="c">Код с большого экрана</label><input id="c" inputmode="numeric" maxlength="4" autocomplete="off">'}<button class="p" id="go">Войти в игру</button>`;
  const go=()=>{const n=m.querySelector('#n').value.trim(),c=m.querySelector('#c');if(!n)return m.querySelector('#n').focus();if(c){if(!/^\d{4}$/.test(c.value.trim()))return c.focus();k=c.value.trim()}name=n;mem.set('duel-name',n);join()};
  m.querySelector('#go').onclick=go;m.querySelectorAll('input').forEach(i=>i.onkeydown=e=>{if(e.key=='Enter')go()})}
async function join(){const r=await send({t:'hi',n:name});
  if(r==200){v=0;poll(++run)}
  else if(r==409)form('За игрой уже двое.');
  else if(r==403){k='';form('Код не подошёл. Возможно, началась новая игра: наведите камеру на код ещё раз.')}
  else form('Нет связи. Проверьте, что телефон в той же сети Wi-Fi.')}
const sleep=t=>new Promise(r=>setTimeout(r,t));
async function poll(me){while(me==run){ctl=new AbortController();const c=ctl,to=setTimeout(()=>c.abort(),20000);
    try{const r=await fetch(url('state')+'&v='+v,{signal:c.signal});
      if(me!=run)return;
      if(r.status==410)return join();
      if(r.status==403){k='';return form('Эта игра закончилась. Для новой наведите камеру на код на экране.')}
      if(r.ok){const j=await r.json();if(me!=run)return;if(j.v!=v||lost){v=j.v;lost=false;st=j.s;sent=0;end=st.ms?Date.now()+st.ms-j.age:0;if(st.ph)draw()}}else await sleep(700)}
    catch(e){if(me!=run)return;if(!c.signal.aborted){if(!lost){lost=true;draw()}await sleep(1000)}}
    finally{clearTimeout(to)}}}
// экран погас и снова включился: сразу спрашиваем заново
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ctl&&st){v=0;ctl.abort()}});
function act(o){if(sent==st.step+o.t)return;sent=st.step+o.t;m.querySelectorAll('button,input').forEach(b=>b.disabled=true);
  send(Object.assign({s:st.step},o)).then(r=>{if(r!=200){sent=0;if(st)draw()}})}
const next=t=>`<button class="p" data-n>${t}</button>`;
function draw(){const s=st,op=s.op?esc(s.op.n):'';let h='';
  const top=s.ph=='lobby'?`<div class="top"><b>${esc(s.me.n)}</b></div>`:`<div class="top"><b>${esc(s.me.n)}</b><span>${s.ph=='end'?'':s.r?s.me.coins+' монет':s.me.pts+' очков'}</span></div>`;
  const bar=s.ms?'<div class="tb" id="tb"><i></i></div>':'',wait=s.op&&!s.op.on?`${op}: нет связи`:s.od?'':`${op}: ещё думает`;
  if(lost)h='<div class="g"></div><h2 class="mid">Нет связи с большим экраном</h2><p class="mid dim">Подключаюсь снова. Проверьте Wi-Fi.</p><div class="g"></div>';
  else if(s.ph=='pause')h='<div class="g"></div><h2 class="mid">Пауза</h2><p class="mid dim">Выбор на большом экране.</p><div class="g"></div>';
  else if(s.ph=='lobby')h=`<div class="g"></div><h1 class="mid">Вы в игре</h1><p class="mid dim">${s.go?`Против вас: ${op}`:s.op?`${op}: нет связи`:'Ждём второго игрока.'}</p><div class="g"></div>${s.go?next('Начать'):'<button id="nm">Изменить имя</button>'}`;
  else if(s.ph=='intro')h=`<div class="g"></div><p class="mid gold">Раунд ${s.r+1} из 2</p><h1 class="mid">${s.r?'Аукцион':'Вопросы'}</h1><p class="mid dim">Правила на большом экране.</p><div class="g"></div>${next('Начать раунд')}`;
  else if(s.ph=='bet'){if(betStep!=s.step){betStep=s.step;bet=Math.min(s.hi,100)}
    h=bar+`<h2>Лот ${s.no} из ${s.of}. Ваша ставка</h2>`+(s.done?`<div class="big">${s.bet}</div><p class="mid dim">Ставка принята. ${wait}</p>`:s.me.coins?`<div class="big" id="bv">${bet}</div><input type="range" id="br" aria-label="Ставка" min="${s.lo}" max="${s.hi}" step="50" value="${bet}"><div class="st"><button data-b="-50">−50</button><button data-b="50">+50</button><button data-b="half">${Math.round(s.hi/100)*50}</button><button data-b="all">${s.hi}</button></div><div class="g"></div><button class="p" id="bo">Поставить</button>`
      :'<p>Монеты закончились, но игра продолжается: за верный ответ вы получите 100 монет.</p><div class="g"></div><button class="p" id="bo">Хорошо</button>')}
  else if(s.ph=='ask')h=bar+`${s.r?`<p class="gold">Ставка ${s.bet}</p>`:''}<h2>${esc(s.q)}</h2><div class="opts">${s.o.map((o,i)=>`<button data-o="${i}" ${s.done?'disabled':''} class="${s.mine==i?'on':''}">${esc(o)}</button>`).join('')}</div>${s.done?`<p class="dim">Ответ принят. ${wait}</p>`:''}`;
  else if(s.ph=='show')h=`<div class="g"></div><h1 class="mid ${s.ok?'ok':'no'}">${s.ok?'Верно':s.said?'Неверно':'Время вышло'}</h1><div class="big">${sgn(s.gain)}</div>${s.ok?'':`<p class="mid">Правильный ответ: ${esc(s.right)}</p>`}<p class="mid dim">${op}: ${s.oOk?'верно':'неверно'}, ${sgn(s.oGain)}</p><div class="g"></div>${next('Дальше')}`;
  else if(s.ph=='end'){const d=s.sum-s.oSum;h=`<div class="g"></div><h1 class="mid">${d>0?'Вы победили':d?`Победа: ${op}`:'Ничья'}</h1><div class="big">${s.sum}</div><p class="mid dim">${op}: ${s.oSum}</p><p class="mid dim">Счёт партий ${s.win}:${s.oWin}</p><div class="g"></div>${next('Ещё партия')}`}
  m.innerHTML=top+h;tick()}
m.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!st||b.disabled)return;
  if(b.dataset.n!=null)act({t:'next'});else if(b.dataset.o)act({t:'ans',v:+b.dataset.o});else if(b.id=='nm')form();
  else if(b.id=='bo')act({t:'bet',v:st.me.coins?bet:0});
  else if(b.dataset.b){const x=b.dataset.b;setBet(x=='all'?st.hi:x=='half'?Math.round(st.hi/100)*50:bet+ +x)}});
m.addEventListener('input',e=>{if(e.target.id=='br')setBet(+e.target.value)});
function setBet(n){bet=Math.max(st.lo,Math.min(st.hi,n));m.querySelector('#bv').textContent=bet;m.querySelector('#br').value=bet}
function tick(){const b=document.getElementById('tb');if(b&&end){const l=Math.max(0,end-Date.now());b.firstChild.style.width=l/300+'%';b.classList.toggle('hot',l<6000)}}
setInterval(tick,200);
if(k&&name)join();else form();
