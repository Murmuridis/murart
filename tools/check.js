const fs=require('fs');const s=['data.js','data2.js'].map(f=>fs.readFileSync(__dirname+'/../app/assets/'+f,'utf8').replace("'use strict';",'')).join('\n');
const {P,ART,CITY,MUS,TWINS,HALL,FALSE_}=eval(s+';({P,ART,CITY,MUS,TWINS,HALL,FALSE_})');
let e=0;const ids=new Set();
for(const p of P){if(ids.has(p.id))e++,console.log('dup',p.id);ids.add(p.id);
 if(!ART[p.a]||!MUS[p.m]||!CITY.some(c=>c[0]==p.c))e++,console.log('ref',p.id);
 if(!p.x&&p.look.some(l=>l.length!=4||l[0]<0||l[0]>1||l[1]<0||l[1]>1)||p.x&&p.look.some(l=>l.length!=1))e++,console.log('look',p.id);
 if(!p.x&&!fs.existsSync(__dirname+'/../app/assets/img/'+p.id+'.jpg'))e++,console.log('img',p.id);
 if(p.look.length!=3||p.q[1].length!=4||new Set(p.q[1]).size!=4||p.b.length!=3)e++,console.log('shape',p.id);}
console.log(P.length,'картин',Object.keys(ART).length,'художников, верю/не верю:',P.filter(p=>p.b[1]).length,'/',P.filter(p=>!p.b[1]).length,'ошибок',e,'без картин:',Object.keys(ART).filter(a=>!P.some(p=>p.a==a)));

for(const h of HALL){const q=P.filter(p=>(CITY.find(c=>c[0]==p.c)[6]||'nl')==h[0]);console.log(h[1],q.length,'без репродукции',q.filter(p=>p.x).length)}
console.log('FALSE_ без картины:',Object.keys(FALSE_).filter(k=>!ids.has(k)),'двойники:',TWINS.filter(t=>!ART[t[0]]||!ART[t[1]]),'города без картин',CITY.filter(c=>!P.some(p=>p.c==c[0])).map(c=>c[0]),'длинные:',P.filter(p=>p.s.length>330).map(p=>p.id+p.s.length));

const F=eval(fs.readFileSync(__dirname+'/../app/assets/facts.js','utf8').replace("'use strict';",'')+';({FP,FA})');for(const k in F.FP)if(!ids.has(k))console.log('факт: нет картины',k);for(const k in F.FA)if(!ART[k])console.log('факт: нет художника',k);const af=[].concat(...Object.values(F.FP),...Object.values(F.FA));console.log('фактов',af.length,'картин',Object.keys(F.FP).length,'художников',Object.keys(F.FA).length,'без источника',af.filter(f=>f.length!=2||!f[1]).length);
