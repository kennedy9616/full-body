"use strict";
/* tempo, calorias e somas por período. Funções puras: recebem os treinos e não mexem na tela nem no armazenamento */
const MET_FORCA={normal:3.5,intenso:5};
/* km/h → MET. Compendium of Physical Activities, edição de 2011 */
const MET_ESTEIRA=[[4.8,3.5],[5.6,4.3],[6.4,5],[7.2,7],[8,8.3],[9.7,9.8]];
const metEsteira=v=>{const T=MET_ESTEIRA;if(v<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(v<=T[i][0]){const[a,x]=T[i-1],[b,y]=T[i];return x+(y-x)*(v-a)/(b-a)}return T.at(-1)[1]};
/* total = MET × peso × horas; extra desconta o repouso, que vale 1 MET */
const kcal=(met,peso,min)=>({tot:met*peso*min/60,ext:(met-1)*peso*min/60});
/* m = musculação, e = esteira; null quando falta peso, tempo ou distância. "todo" só existe se nada falta */
const gasto=l=>{const f=l.ex.length>0,c=l.km>0||l.min>0,m=f&&l.peso>0&&l.minMusc>0?kcal(MET_FORCA[l.ritmo]||MET_FORCA.normal,l.peso,l.minMusc):null,e=l.peso>0&&l.km>0&&l.min>0?kcal(metEsteira(l.km/(l.min/60)),l.peso,l.min):null;
  const ok=(f||c)&&(!f||m)&&(!c||e);return{m,e,todo:ok?{tot:(m?.tot||0)+(e?.tot||0),ext:(m?.ext||0)+(e?.ext||0)}:null}};
const semTempo=l=>l.ex.length>0&&!(l.minMusc>0)||l.km>0&&!(l.min>0);
const minutos=l=>(l.ex.length?l.minMusc||0:0)+(l.min||0);
/* soma de um período, com as duas datas incluídas; semK e semT contam os treinos com dado faltando */
const somaPeriodo=(logs,de,ate,vol)=>{const r={kcalM:0,kcalE:0,kcal:0,extra:0,minM:0,minE:0,min:0,km:0,vol:0,n:0,dias:0,semK:0,semT:0},D=new Set();
  for(const l of logs)if(l.date>=de&&l.date<=ate){const g=gasto(l);r.n++;D.add(l.date);r.kcalM+=g.m?.tot||0;r.kcalE+=g.e?.tot||0;r.extra+=(g.m?.ext||0)+(g.e?.ext||0);r.minM+=l.ex.length?l.minMusc||0:0;r.minE+=l.min||0;r.km+=l.km||0;r.vol+=vol(l);if(!g.todo)r.semK++;if(semTempo(l))r.semT++}
  r.kcal=r.kcalM+r.kcalE;r.min=r.minM+r.minE;r.dias=D.size;return r};
const somaDia=(logs,d,vol)=>somaPeriodo(logs,d,d,vol);
/* tempo da sessão por horários salvos: seg = [etapa, início, fim ou null] */
const tempoSessao=(s,et,agora)=>s.seg.reduce((t,[e,a,b])=>!et||e===et?t+Math.max(0,(b??agora)-a):t,0);
