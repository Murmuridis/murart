const fs=require('fs');const s=fs.readFileSync(__dirname+'/../app/assets/data.js','utf8');
const {P,ART,CITY,MUS,TWINS}=eval(s.replace("'use strict';",'')+';({P,ART,CITY,MUS,TWINS})');
let e=0;const ids=new Set();
for(const p of P){if(ids.has(p.id))e++,console.log('dup',p.id);ids.add(p.id);
 if(!ART[p.a]||!MUS[p.m]||!CITY.some(c=>c[0]==p.c))e++,console.log('ref',p.id);
 if(!fs.existsSync(__dirname+'/../app/assets/img/'+p.id+'.jpg'))e++,console.log('img',p.id);
 if(p.look.length!=3||p.q[1].length!=4||new Set(p.q[1]).size!=4||p.b.length!=3)e++,console.log('shape',p.id);}
console.log(P.length,'картин',Object.keys(ART).length,'художников, верю/не верю:',P.filter(p=>p.b[1]).length,'/',P.filter(p=>!p.b[1]).length,'ошибок',e,'без картин:',Object.keys(ART).filter(a=>!P.some(p=>p.a==a)));
