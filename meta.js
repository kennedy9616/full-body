"use strict";
/* meta corporal: médias, composição, ritmo, previsão e avisos. Funções puras: recebem as medidas e não mexem na tela.
   medida = {date, peso, gord?, cint?}, uma por dia, em ordem de data. gord em %, cint em cm.
   corpo = {v:[{de, em, ini, p0, alvo, alt?, gord?, cint?, fim?}]}: cada mudança vale do dia dela em diante */
const LIM={peso:[20,400],gord:[2,75],cint:[30,250],alt:[100,250]},dentro=(k,v)=>typeof v==='number'&&v>=LIM[k][0]&&v<=LIM[k][1];
const dataOk=k=>/^\d{4}-\d\d-\d\d$/.test(k)&&!isNaN(dt12(k))&&chave(dt12(k))===k;
const okMedida=m=>m&&dataOk(m.date)&&dentro('peso',m.peso)?{date:m.date,peso:m.peso,...(dentro('gord',m.gord)?{gord:m.gord}:{}),...(dentro('cint',m.cint)?{cint:m.cint}:{})}:null;
const DESDE='0000-01-01';
const okCorpo=c=>{const v=(Array.isArray(c?.v)?c.v:[]).filter(x=>x&&(x.de===DESDE||dataOk(x.de))&&dataOk(x.ini)&&dentro('peso',x.p0)&&dentro('peso',x.alvo)&&x.p0!==x.alvo).map(x=>({de:x.de,em:dataOk(x.em)?x.em:x.ini,ini:x.ini,p0:x.p0,alvo:x.alvo,
  ...Object.fromEntries(['alt','gord','cint'].filter(k=>dentro(k,x[k])).map(k=>[k,x[k]])),...(dataOk(x.fim)&&x.fim>x.ini?{fim:x.fim}:{})})).sort((a,b)=>a.de<b.de?-1:1);return v.length?{v}:null};
const metaEm=(c,k)=>c?.v.findLast(x=>x.de<=k)||null;
/* corrigir no mesmo dia substitui; em outro dia cria uma versão nova, e as medalhas da meta anterior continuam valendo */
const novaMeta=(c,hoje,o)=>{const v=c?.v||[],u=v.at(-1);if(!u)return{v:[{...o,de:DESDE,em:hoje}]};return u.em===hoje?{v:[...v.slice(0,-1),{...o,de:u.de,em:hoje}]}:{v:[...v.filter(x=>x.de<hoje),{...o,de:hoje,em:hoje}]}};

/* média dos 7 dias que terminam em k; null quando não há medida neles */
const mediaDe=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null,arr1=v=>Math.round(v*10+1e-9)/10;
const media7=(M,k,campo='peso')=>{const a=maisDias(k,-6);return mediaDe(M.filter(m=>m.date>=a&&m.date<=k&&m[campo]>0).map(m=>m[campo]))};
/* último registro do campo e a média de 7 dias nessa data */
const ultima=(M,campo='peso')=>{const m=M.findLast(x=>x[campo]>0);return m?{date:m.date,v:m[campo],media:media7(M,m.date,campo)}:null};
const composicao=(peso,gord)=>({gorda:peso*gord/100,magra:peso*(1-gord/100)});
const serieComp=M=>M.filter(m=>m.gord>0).map(m=>({date:m.date,...composicao(m.peso,m.gord)}));
/* massas atuais: média de 7 dias na data da última medida com gordura */
const compAtual=M=>{const C=serieComp(M),u=C.at(-1);return u?{date:u.date,gorda:media7(C,u.date,'gorda'),magra:media7(C,u.date,'magra')}:null};
const pesoPrevisto=(magra,gordAlvo)=>magra/(1-gordAlvo/100);

/* reta que melhor passa pelas medidas das últimas 4 semanas, em unidade por semana */
const tendencia=(M,campo,hoje)=>{const a=maisDias(hoje,-27),P=M.filter(m=>m.date>=a&&m.date<=hoje&&m[campo]>0).map(m=>[entre(a,m.date),m[campo]]);if(P.length<2||P.at(-1)[0]-P[0][0]<6)return null;
  const mx=mediaDe(P.map(p=>p[0])),my=mediaDe(P.map(p=>p[1]));return P.reduce((s,[x,y])=>s+(x-mx)*(y-my),0)/P.reduce((s,[x])=>s+(x-mx)**2,0)*7};
/* média de cada uma das últimas n semanas, da mais antiga à atual */
const blocos=(M,campo,hoje,n=4)=>Array.from({length:n},(_,i)=>media7(M,maisDias(hoje,-7*(n-1-i)),campo));

/* onde a pessoa está no caminho. Medidas anteriores ao início da meta não contam */
const caminho=(x,M)=>{const u=ultima(M),at=u&&u.date>=x.ini?u:null,v=at?at.media:x.p0,d=x.p0-x.alvo,p=(x.p0-arr1(v))/d;return{at,v,p:Math.max(0,Math.min(1,p)),feito:Math.max(0,Math.sign(d)*(x.p0-v)),falta:Math.max(0,Math.sign(d)*(v-x.alvo)),ok:p>=1}};
/* ritmo necessário até a data final. A data sugerida mantém o ritmo em até 1% por semana mesmo no menor peso do caminho */
const ritmoMeta=(atual,alvo,de,fim)=>{const d=Math.abs(atual-alvo),n=entre(de,fim)/7;if(!(n>0)||!d)return null;const kg=d/n;return{kg,perde:alvo<atual,passa:kg>atual*.01+1e-9,sugere:maisDias(de,Math.ceil(d/(Math.min(atual,alvo)*.01)*7))}};

/* data prevista: exige 3 semanas de medidas dentro das últimas 4 */
const previsao=(x,M,hoje)=>{const R=M.filter(m=>m.date<=hoje),c=caminho(x,R);if(c.ok)return{t:'ok'};const J4=R.filter(m=>m.date>=maisDias(hoje,-27)),sem=blocos(R,'peso',hoje).filter(v=>v!=null).length;
  if(!c.at||sem<3||entre(J4[0].date,J4.at(-1).date)<14||entre(R[0].date,R.at(-1).date)<20)return{t:'poucos'};
  const s=tendencia(R,'peso',hoje),dir=Math.sign(x.alvo-x.p0),n=c.falta/(s*dir)*7;return s*dir<.05||n>3650?{t:'sem',s}:{t:'data',s,date:maisDias(hoje,Math.ceil(n))}};

/* avisos: só o que ajuda a decidir. Peso subindo não gera aviso */
const avisosCorpo=(x,M,hoje)=>{const R=M.filter(m=>m.date<=hoje),o=[],P=blocos(R,'peso',hoje),cheio=P.every(v=>v!=null);
  const G=blocos(serieComp(R),'magra',hoje),magraCai=G.every(v=>v!=null)&&G.every((v,i)=>!i||v<G[i-1])&&G[3]<=G[0]*.99,rapido=cheio&&P.every((v,i)=>!i||v<P[i-1]*.99);
  if(rapido||magraCai)o.push({k:'ritmo',t:'Vale desacelerar um pouco',p:`${rapido?'Seu peso caiu mais de 1% por semana nas últimas 3 semanas.':'Sua massa magra vem caindo nas últimas 4 semanas.'} Um ritmo mais leve ajuda a manter o músculo. Procure um nutricionista para ajustar o plano.`});
  if(cheio&&Math.max(...P)-Math.min(...P)<=P[3]*.005){const C=R.filter(m=>m.cint>0&&m.date>=maisDias(hoje,-27)),a=C[0],b=C.at(-1);
    if(a&&entre(a.date,b.date)>=14){const d=b.cint-a.cint,n=Math.round(entre(a.date,b.date)/7);
      if(d<=-1)o.push({k:'cintura',t:'Sua cintura está diminuindo',p:`Foram ${nbr(-d)} cm em ${n} semanas, com o peso estável. Isso é progresso: o corpo muda mesmo quando a balança não mexe.`});
      else if(d<1&&x&&x.alvo<x.p0&&!caminho(x,R).ok)o.push({k:'parado',t:'Peso e cintura estáveis há 3 semanas',p:'Vale revisar o registro de comida e os passos do dia. Pequenos ajustes costumam bastar.'})}}
  return o};

/* cintura e gordura pedem uma medida por semana; só cobra o que a pessoa acompanha */
const faltaMedir=(x,M,hoje)=>{const q=['cint','gord'],u=k=>M.findLast(m=>m[k]>0)?.date,usa=q.filter(k=>x?.[k]||u(k));return(usa.length?usa:q).filter(k=>!u(k)||entre(u(k),hoje)>=7)};

/* medalhas do corpo: a data é a da medida que chegou lá, então oscilar depois não tira nada */
const medalhasCorpo=(corpo,medidas,folgas,hoje,ganha)=>{const M=medidas.filter(m=>m.date<=hoje),tem=new Set(),da=(id,k,t)=>{if(!tem.has(id)){tem.add(id);ganha(id,k,t)}};let mx=0,fim=false;
  for(const m of M){const x=metaEm(corpo,m.date);if(!x||m.date<x.ini)continue;const v=media7(M,m.date),p=(x.p0-arr1(v))/(x.p0-x.alvo);if(x===corpo.v.at(-1))mx=Math.max(mx,p);
    for(const q of[1,2,3,4])if(p>=q/4-1e-9)da('cq'+q,m.date,`Média de 7 dias: ${nbr(v)} kg.`);
    for(const[id,k,u]of[['cc','cint',' cm de cintura'],['cg','gord','% de gordura']])if(x[k]&&m[k]>0&&arr1(media7(M,m.date,k))<=x[k])da(id,m.date,`Você chegou a ${nbr(media7(M,m.date,k))}${u}.`);
    if(!fim&&tem.has('cq4')&&(!x.cint||tem.has('cc'))&&(!x.gord||tem.has('cg'))){fim=true;da('cf',m.date,'Todos os alvos que você escolheu, alcançados.')}}
  /* semanas seguidas com medida; semana protegida guarda a contagem, como na sequência de treinos */
  let c=0,melhor=0;if(M.length)for(let k=segunda(M[0].date),h=segunda(hoje);k<=h;k=maisDias(k,7)){const m=M.find(x=>x.date>=k&&x.date<=maisDias(k,6));if(m){c++;melhor=Math.max(melhor,c);for(const n of[4,12,26])if(c===n)da('m'+n,m.date,`${n} semanas seguidas com medida.`)}else if(k!==h&&!folgas.includes(k))c=0}
  return{mx:Math.max(0,mx),seq:c,melhor}};
