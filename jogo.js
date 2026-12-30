"use strict";
/* metas, sequência, medalhas e pontos. Funções puras: tudo é recalculado do histórico a cada chamada.
   Regra geral: treino em dia de descanso da agenda fica no histórico, mas não vale ponto, meta nem medalha (só "Primeiro treino") */
const AGENDA_PADRAO=['fe','e','fe','e','fe','e','d'];
const DIA_PADRAO={fe:{min:75,km:2.5},f:{min:75,km:null},e:{min:45,km:5}},SEM_PADRAO={fb:3,dias:6,km:22.5};
const PONTOS={treino:100,recorde:50,maxRec:2,semana:200},PAUSA_DIAS=14;
const NIVEIS=[[0,'Aquecimento'],[500,'Barra vazia'],[1500,'Primeira anilha'],[3000,'Série completa'],[5500,'Ritmo firme'],[9000,'Carga progressiva'],[14000,'Barra cheia'],[21000,'Veterano do rack'],[30000,'Mestre do ferro'],[42000,'Lenda da academia']];

const dt12=k=>new Date(k+'T12:00:00'),chave=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const maisDias=(k,n)=>{const d=dt12(k);d.setDate(d.getDate()+n);return chave(d)},diaSem=k=>(dt12(k).getDay()+6)%7,segunda=k=>maisDias(k,-diaSem(k)),entre=(a,b)=>Math.round((dt12(b)-dt12(a))/864e5);
const diasMes=ym=>new Date(+ym.slice(0,4),+ym.slice(5,7),0).getDate();
const nbr=(n,d=1)=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d}),ritmoTxt=m=>{const s=Math.round(m*60);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+'/km'};

/* metas com data: cada mudança vale do dia dela em diante e nunca reescreve semanas passadas.
   metas = {v:[{de,ag,sem,dia}], mes:{"2027-01":{tipo,alvo}|{off:1}}, mesOff:"2027-01", ex:{id:{de,alvo}|{off:1}}} */
const versao=(metas,agenda,k)=>metas?.v?.findLast(x=>x.de<=k)||{ag:agenda||AGENDA_PADRAO,sem:SEM_PADRAO,dia:DIA_PADRAO};
const novaVersao=(metas,agenda,hoje,muda)=>{const m=metas||{},a=versao(m,agenda,hoje),v=m.v?.length?m.v:[{de:'0000-01-01',ag:a.ag,sem:a.sem,dia:a.dia}];
  return{...m,v:[...v.filter(x=>x.de!==hoje),{ag:a.ag,sem:a.sem,dia:a.dia,...muda,de:hoje}].sort((x,y)=>x.de<y.de?-1:1)}};
const tipoDia=(metas,agenda,k)=>versao(metas,agenda,k).ag[diaSem(k)];

/* limpa o que vem de um backup */
const okMetas=m=>{if(!m||typeof m!=='object')return null;const D=/^\d{4}-\d\d-\d\d$/,M=/^\d{4}-\d\d$/,n=(x,mx,p)=>x===null?null:typeof x==='number'&&isFinite(x)&&x>0?Math.min(x,mx):p,o={};
  const v=(Array.isArray(m.v)?m.v:[]).filter(x=>x&&D.test(x.de)&&Array.isArray(x.ag)&&x.ag.length===7&&x.ag.every(t=>t==='d'||DIA_PADRAO[t])).map(x=>({de:x.de,ag:[...x.ag],sem:{fb:n(x.sem?.fb,7,3),dias:n(x.sem?.dias,7,6),km:n(x.sem?.km,500,22.5)},
    dia:Object.fromEntries(Object.keys(DIA_PADRAO).map(t=>{const y=x.dia?.[t]||{},k=n(y.kcal,9999);return[t,{min:n(y.min,600,DIA_PADRAO[t].min),km:n(y.km,200,DIA_PADRAO[t].km),...(k===undefined?{}:{kcal:k})}]}))})).sort((a,b)=>a.de<b.de?-1:1);
  if(v.length)o.v=v;const ent=(x,f)=>Object.fromEntries(Object.entries(x&&typeof x==='object'?x:{}).map(f).filter(Boolean));
  o.mes=ent(m.mes,([k,x])=>M.test(k)&&x&&(x.off?[k,{off:1}]:n(x.alvo,9999)?[k,{tipo:x.tipo==='dias'?'dias':'km',alvo:n(x.alvo,9999)}]:null));
  if(M.test(m.mesOff))o.mesOff=m.mesOff;
  o.ex=ent(m.ex,([k,x])=>/^[\w-]{1,80}$/.test(k)&&x&&(x.off?[k,{off:1}]:n(x.alvo,9999)?[k,{de:n(x.de,9999)||0,alvo:n(x.alvo,9999)}]:null));return o};
/* folgas: sempre segundas-feiras, uma por mês */
const okFolgas=a=>{const s=new Set();return(Array.isArray(a)?[...a]:[]).filter(k=>/^\d{4}-\d\d-\d\d$/.test(k)&&diaSem(k)===0).sort().filter(k=>!s.has(k.slice(0,7))&&s.add(k.slice(0,7)))};
const okVistos=v=>({med:(Array.isArray(v?.med)?v.med:[]).filter(x=>MEDALHAS.some(m=>m.id===x)),...(/^\d{4}-\d\d-\d\d$/.test(v?.aneis)?{aneis:v.aneis}:{})});

/* anéis do dia. A meta de calorias usa a fórmula do app: musculação em ritmo normal e esteira no ritmo da meta de "só esteira" */
const kcalPrevista=(t,m,dia,peso)=>{if(!(peso>0)||!(m.min>0))return null;const e=dia.e,r=e.min>0&&e.km>0?e.min/e.km:9;
  if(t==='e')return kcal(metEsteira(m.km>0?m.km/(m.min/60):60/r),peso,m.min).tot;const me=m.km>0?Math.min(m.min,m.km*r):0;return kcal(MET_FORCA.normal,peso,m.min-me).tot+kcal(metEsteira(60/r),peso,me).tot};
const metaDia=(metas,agenda,k,t,peso)=>{const dia=versao(metas,agenda,k).dia,m=dia[t];return m?{min:m.min,km:m.km,kcal:m.kcal===undefined?kcalPrevista(t,m,dia,peso):m.kcal,auto:m.kcal===undefined}:null};
/* t = tipo do dia (pode vir da troca do dia); descanso da agenda já nasce cumprido */
const aneisDia=(logs,metas,agenda,k,t,peso)=>{const desc=t==='d'||tipoDia(metas,agenda,k)==='d',s=somaDia(logs,k,()=>0),m=desc?{}:metaDia(metas,agenda,k,t,peso);
  const it=[['kcal','Calorias','cal',s.kcal,'kcal',0],['min','Minutos','forca',s.min,'min',0],['km','Km','est',s.km,'km',2]].map(([id,nome,cor,v,un,d])=>{const g=m[id]>0?m[id]:null,ok=g!=null&&(id==='km'?v>=g-.001:Math.round(v)>=Math.round(g));return{id,nome,cor,v,un,d,meta:g,ok,p:desc||ok?1:g?Math.min(.99,v/g):0}});
  const at=it.filter(x=>x.meta!=null);return{desc,it,semK:s.semK,fechado:desc||at.length>0&&at.every(x=>x.ok)}};

/* recordes: mesma conta da força estimada, em uma passada. Devolve id do treino → exercícios que bateram a marca anterior */
const valorEx=(e,u)=>u==='kg'?Math.max(...e.sets.map(t=>t.w*(1+t.r/30))):Math.max(...e.sets.map(t=>t.r));
const recordesDe=logs=>{const H={},R=new Map();for(const l of logs){const r=[];
  for(const e of l.ex){const h=H[e.id];if(!h||!e.sets.length)continue;const u=h.s?'s':h.kg?'kg':'rep',v=valorEx(e,u),a=h.m[u]||0;if(a>0&&v>a+.01)r.push({id:e.id,name:e.name,u,antes:a,v,sets:e.sets})}
  for(const e of l.ex){if(!e.sets.length)continue;const h=H[e.id]??={m:{}},s=e.unit==='s',p=(u)=>{h.m[u]=Math.max(h.m[u]||0,valorEx(e,u))};h.s=s;if(e.sets.some(t=>t.w>0))h.kg=true;if(s)p('s');else{p('kg');p('rep')}}
  if(r.length)R.set(l.id,r)}return R};
const volume=l=>l.ex.reduce((s,e)=>s+(e.unit==='s'?0:e.sets.reduce((x,t)=>x+t.w*t.r,0)),0);

/* próxima marca de carga: a primeira é a carga inicial + 2 subidas; as seguintes só existem quando a pessoa aceita */
const marcas=(logs,metas,itens)=>itens.map(({id,name})=>{let w0=0,mx=0,st=2.5;for(const l of logs)for(const e of l.ex)if(e.id===id&&e.unit!=='s'){const w=Math.max(0,...e.sets.map(s=>s.w));if(w>0){w0||=w;mx=Math.max(mx,w);st=e.step||2.5}}
  if(!w0)return null;const m=metas?.ex?.[id];if(m?.off)return{id,name,off:true,mx,prox:mx+2*st};const de=m?m.de:w0,alvo=m?m.alvo:w0+2*st;return{id,name,mx,de,alvo,ok:mx>=alvo,p:mx>=alvo?1:Math.max(0,(mx-de)/(alvo-de||1)),prox:mx+2*st}}).filter(Boolean);

/* medalhas: n = número gravado, s = desenho, t = metal (0 bronze, 1 prata, 2 ouro, 3 titânio) */
const CATS={cor:'Meta corporal',con:'Constância',for:'Força',vol:'Volume total',est:'Esteira',esp:'Especiais'};
const MEDALHAS=[
  ...[[1,0,'Primeiro quarto'],[2,1,'Metade do caminho'],[3,2,'Três quartos'],[4,2,'Peso-alvo']].map(([q,t,nome])=>({id:'cq'+q,c:'cor',t,n:q*25+'%',l:'caminho',nome,como:q<4?`Percorra ${q*25}% do caminho até o peso-alvo, pela média de 7 dias.`:'Chegue ao peso-alvo pela média de 7 dias.'})),
  {id:'cc',c:'cor',t:2,s:'fita',nome:'Cintura-alvo',como:'Chegue à cintura que você escolheu.'},
  {id:'cg',c:'cor',t:2,s:'gota',nome:'Gordura-alvo',como:'Chegue ao percentual de gordura que você escolheu.'},
  {id:'cf',c:'cor',f:'fin',t:3,s:'pico',nome:'Meta completa',como:'Alcance todos os alvos que você escolheu: peso, cintura e gordura.'},
  {id:'t1',c:'con',t:0,s:'halter',nome:'Primeiro treino',como:'Registre seu primeiro treino.'},
  ...[[10,0],[25,1],[50,2],[100,3]].map(([n,t])=>({id:'t'+n,c:'con',t,n,l:'treinos',nome:n+' treinos',como:`Complete ${n} treinos.`})),
  ...[[1,0],[4,1],[8,2],[12,3]].map(([n,t])=>({id:'s'+n,c:'con',t,n,l:n>1?'semanas':'semana',nome:n>1?n+' semanas cumpridas':'1 semana cumprida',como:n>1?`Cumpra as metas de ${n} semanas, seguidas ou não.`:'Cumpra as metas de uma semana.'})),
  ...[[4,0],[12,1],[26,2]].map(([n,t])=>({id:'m'+n,c:'con',t,n,l:'semanas',nome:n+' semanas medindo',como:`Registre uma medida toda semana por ${n} semanas seguidas.`})),
  {id:'r1',c:'for',t:0,s:'sobe',nome:'Primeiro recorde',como:'Passe sua melhor marca em um exercício.'},
  {id:'r10',c:'for',t:1,n:10,l:'recordes',nome:'10 recordes',como:'Some 10 recordes em qualquer exercício.'},
  ...[[10,0],[25,1],[50,2]].map(([n,t])=>({id:'f'+n,c:'for',t,n:'+'+n+'%',l:'força',nome:`+${n}% de força`,como:`Aumente em ${n}% a força estimada de um exercício com carga.`})),
  ...[[10,0,'Mais que um elefante-africano macho, que pesa em média 6 t.'],[50,1,'Mais que um Boeing 737-800 vazio, que pesa cerca de 41 t.'],[100,2,'Uma baleia-azul adulta. A maioria pesa entre 72 e 135 t.'],[250,3,'Quase a Estátua da Liberdade, estimada em 254 t.']].map(([n,t,x])=>({id:'v'+n,c:'vol',t,n,l:'t',nome:n+' toneladas',como:`Levante ${n} toneladas somando todos os treinos.`,x})),
  ...[[25,0],[50,1],[100,2],[250,3]].map(([n,t])=>({id:'k'+n,c:'est',t,n,l:'km',nome:n+' km',como:`Some ${n} km na esteira.`})),
  {id:'k5',c:'est',t:0,n:5,l:'1ª vez',nome:'Primeiros 5 km',como:'Faça 5 km em um treino.'},
  {id:'p5',c:'est',t:2,s:'crono',nome:'Melhor ritmo em 5 km',como:'Melhore seu ritmo médio em um treino de 5 km ou mais.'},
  {id:'sp',c:'esp',t:1,s:'semana',nome:'Semana perfeita',como:'Faça tudo o que a agenda prevê em uma semana e cumpra as metas dela.'},
  {id:'mp',c:'esp',t:2,s:'mes',nome:'Mês perfeito',como:'Cumpra todas as semanas de um mês. A semana de folga protegida não atrapalha.'},
  {id:'dm',c:'esp',t:2,s:'bandeira',nome:'Desafio do mês',como:'Complete o desafio de um mês.'},
  {id:'vp',c:'esp',t:1,s:'volta',nome:'De volta',como:'Volte a treinar depois de uma pausa de 2 semanas ou mais. Descansar também faz parte.'}];

const jogo=({logs:todos,metas,agenda,folgas=[],hoje,medidas=[],corpo=null})=>{
  const logs=todos.filter(l=>l.date<=hoje),V=logs.filter(l=>tipoDia(metas,agenda,l.date)!=='d'),rec=recordesDe(logs),dias=new Map(),G={};
  for(const l of V){const d=dias.get(l.date)||{ex:false,est:false,km:0};d.ex||=l.ex.length>0;d.est||=l.km>0||l.min>0;d.km+=l.km||0;dias.set(l.date,d)}
  const ganha=(id,data,txt)=>(G[id]??=[]).push({data,txt});

  /* semanas, da primeira com treino até a atual */
  const S=[],atual=segunda(hoje);
  for(let k=logs.length?segunda(logs[0].date):atual;k<=atual;k=maisDias(k,7)){const v=versao(metas,agenda,maisDias(k,6)),s={k,fb:0,dias:0,km:0,atual:k===atual,folga:folgas.includes(k),em:null,meta:null};let prev=0,certo=true,ult='';
    const tp=[0,1,2,3,4,5,6].map(i=>tipoDia(metas,agenda,maisDias(k,i))),ativos=tp.filter(t=>t!=='d').length;
    /* a meta de dias nunca pede mais do que a agenda tem */
    const m=s.meta={fb:v.sem.fb&&Math.min(v.sem.fb,ativos)||null,dias:v.sem.dias&&Math.min(v.sem.dias,ativos)||null,km:v.sem.km||null};s.sem=!m.fb&&!m.dias&&!m.km;
    tp.forEach((t,i)=>{const q=maisDias(k,i),d=dias.get(q);if(t!=='d'){prev++;if(!d||t!=='e'&&!d.ex||t!=='f'&&!d.est)certo=false}if(!d)return;ult=q;s.dias++;if(d.ex)s.fb++;s.km+=d.km;
      if(!s.em&&!s.sem&&s.fb>=(m.fb||0)&&s.dias>=(m.dias||0)&&s.km>=(m.km||0)-.001)s.em=q});
    s.km=Math.round(s.km*100)/100;s.ok=!!s.em;s.perf=s.ok&&prev>0&&certo;if(s.perf)ganha('sp',ult,`Semana de ${br2(k)}: ${s.fb} full body, ${s.dias} dias ativos e ${nbr(s.km)} km.`);S.push(s)}
  let seq=0,melhor=0,c=0;for(let i=S.length;i--;){const s=S[i];if(s.ok)seq++;else if(!(s.folga||s.sem||s.atual))break}
  for(const s of S){if(s.ok)melhor=Math.max(melhor,++c);else if(!(s.folga||s.sem||s.atual))c=0}
  const oks=S.filter(s=>s.ok);for(const n of[1,4,8,12])if(oks[n-1])ganha('s'+n,oks[n-1].em,`${n>1?`Sua ${n}ª semana cumprida`:'Sua primeira semana cumprida'}: ${oks[n-1].fb} full body, ${oks[n-1].dias} dias ativos e ${nbr(oks[n-1].km)} km.`);

  /* constância, volume e esteira: a data é a do treino que passou da marca */
  const nomeL=l=>l.planName||'Treino';if(logs[0])ganha('t1',logs[0].date,`${nomeL(logs[0])}. Foi aqui que começou.`);
  for(const n of[10,25,50,100])if(V[n-1])ganha('t'+n,V[n-1].date,`O ${n}º treino foi ${nomeL(V[n-1])}.`);
  let vt=0,kt=0,nr=0,maiorKm=0,melhorR=null;
  for(const l of V){const a=vt,b=kt;vt+=volume(l);kt+=l.km||0;for(const n of[10,50,100,250])if(a<n*1000&&vt>=n*1000)ganha('v'+n,l.date,`${nbr(vt/1000)} t somadas em ${nomeL(l)}.`);
    for(const n of[25,50,100,250])if(b<n-.001&&kt>=n-.001)ganha('k'+n,l.date,`${nbr(kt)} km somados na esteira.`);
    maiorKm=Math.max(maiorKm,l.km||0);if(l.km>=5){if(!G.k5)ganha('k5',l.date,`${nbr(l.km,2)} km${l.min>0?` em ${nbr(l.min)} min`:''}.`);
      if(l.min>0){const r=l.min/l.km;if(melhorR!=null&&Math.round(r*60)<Math.round(melhorR*60))ganha('p5',l.date,`${nbr(l.km,2)} km a ${ritmoTxt(r)}. Antes era ${ritmoTxt(melhorR)}.`);melhorR=Math.min(melhorR??1e9,r)}}
    for(const r of rec.get(l.id)||[]){nr++;const x=`${r.name}: ${r.u==='kg'?`${nbr(r.antes)} → ${nbr(r.v)} kg de força estimada`:`${nbr(r.antes)} → ${nbr(r.v)} ${r.u==='s'?'segundos':'repetições'}`}.`;if(nr===1)ganha('r1',l.date,x);if(nr===10)ganha('r10',l.date,'O 10º foi em '+x)}}
  /* ganho de força por exercício com carga, desde o primeiro registro com carga */
  const f0={};let mf=0;for(const l of logs)for(const e of l.ex){if(e.unit==='s'||!e.sets.length)continue;const v=valorEx(e,'kg');if(!(v>0))continue;if(!f0[e.id]){f0[e.id]=v;continue}if(tipoDia(metas,agenda,l.date)==='d')continue;const p=v/f0[e.id]-1;mf=Math.max(mf,p);for(const n of[10,25,50])if(p>=n/100-1e-9&&!G['f'+n])ganha('f'+n,l.date,`${e.name}: ${nbr(f0[e.id])} → ${nbr(v)} kg de força estimada.`)}

  /* desafio do mês: 5% acima da média das 4 semanas completas antes do mês (o teto é 10%). Sem 4 semanas, vale o que a agenda prevê */
  const p0=logs[0]?.date,km7=(a,b)=>V.reduce((s,l)=>l.date>=a&&l.date<=b?s+(l.km||0):s,0),nd=(a,b)=>[...dias.keys()].filter(k=>k>=a&&k<=b).length;
  const desafio=ym=>{const n=diasMes(ym),a=ym+'-01',b=ym+'-'+String(n).padStart(2,'0'),m=metas?.mes?.[ym],o={ym,de:a,ate:b};
    if(m?.off||metas?.mesOff&&ym>=metas.mesOff)return{...o,off:true};
    if(!p0||p0>ym+'-07')return{...o,espera:true};
    const s0=segunda(a),w0=maisDias(s0,-28),w1=maisDias(s0,-1),tem=segunda(p0)<=w0&&nd(w0,w1)>0,tt=Array.from({length:n},(_,i)=>maisDias(a,i)),ativos=tt.filter(k=>tipoDia(metas,agenda,k)!=='d').length;let tipo,alvo,base='agenda',med=null;
    if(tem){base='media';const k4=km7(w0,w1);if(k4>0){tipo='km';med=k4/28*n;alvo=Math.max(.5,Math.floor(med*1.05*2)/2)}else{tipo='dias';med=nd(w0,w1)/28*n;alvo=Math.min(ativos,Math.max(1,Math.floor(med*1.05)))}}
    else{const dia=versao(metas,agenda,a).dia,k=tt.reduce((s,q)=>s+(dia[tipoDia(metas,agenda,q)]?.km||0),0);tipo=k>0?'km':'dias';alvo=k>0?k:ativos}
    if(m)({tipo,alvo}=m);let v=0,em=null;for(const q of tt){const d=dias.get(q);if(!d)continue;v+=tipo==='km'?d.km:1;if(!em&&v>=alvo-.001)em=q}
    return{...o,tipo,alvo,base,med,v:Math.round(v*100)/100,aceitar:base==='media'&&!m,em,ok:!!em&&(base!=='media'||!!m)}};
  const yms=[];if(p0)for(let y=p0.slice(0,7);y<=hoje.slice(0,7);y=maisDias(y+'-28',7).slice(0,7))yms.push(y);
  for(const y of yms){const d=desafio(y);if(d.ok)ganha('dm',d.em,`${d.tipo==='km'?nbr(d.alvo)+' km':d.alvo+' dias ativos'} em ${mesNome(y)}.`);
    /* mês perfeito: todas as semanas que começam no mês, cumpridas ou protegidas */
    const w=S.filter(s=>s.k.startsWith(y)),t=Array.from({length:diasMes(y)},(_,i)=>maisDias(y+'-01',i)).filter(k=>diaSem(k)===0).length;if(w.length===t&&w.every(s=>s.ok||s.folga)&&w.filter(s=>s.ok).length>=3)ganha('mp',w.at(-1).em||(maisDias(w.at(-1).k,6)<hoje?maisDias(w.at(-1).k,6):hoje),`Todas as ${t} semanas de ${mesNome(y)}.`)}
  logs.forEach((l,i)=>{if(!i)return;const g=entre(logs[i-1].date,l.date);if(g>=PAUSA_DIAS&&tipoDia(metas,agenda,l.date)!=='d')ganha('vp',l.date,`${nomeL(l)}, depois de ${g} dias.`)});

  const mc=medalhasCorpo(corpo,medidas,folgas,hoje,ganha),xc=metaEm(corpo,hoje);
  const tn=V.length,wn=oks.length,pg=(v,n,u='')=>({p:Math.min(1,v/n),txt:`${v} de ${n}${u}`}),dv=(v,n)=>Math.floor(v*10+1e-6)/10>=n?n:Math.floor(v*10+1e-6)/10;
  const prog=m=>{const n=+String(m.n??'').replace(/\D/g,'');if(m.c==='cor'){if(!xc)return{p:0,txt:'Defina sua meta'};if(m.id==='cf')return{p:0,txt:'Ainda não'};if(m.id==='cc'||m.id==='cg'){const k=m.id==='cc'?'cint':'gord',u=k==='cint'?' cm':'%',a=ultima(medidas.filter(x=>x.date<=hoje),k);return{p:0,txt:!xc[k]?'Defina o alvo':a?`Atual: ${nbr(a.media)}${u}`:'Sem medida'}}
      return{p:Math.min(1,mc.mx*100/n),txt:`${Math.floor(mc.mx*100+1e-6)} de ${n}%`}}
    if(m.id[0]==='m'&&m.id!=='mp')return pg(Math.min(mc.seq,n),n);if(m.id==='t1')return pg(0,1);if(m.id==='k5')return{p:Math.min(1,maiorKm/5),txt:`${nbr(maiorKm)} de 5 km`};if(m.id==='r1')return pg(Math.min(nr,1),1);if(m.id==='r10')return pg(nr,10);
    if(m.id==='p5')return{p:0,txt:melhorR?'Atual: '+ritmoTxt(melhorR):'Faça 5 km'};if(m.id==='dm'){const d=desafio(hoje.slice(0,7));return d.alvo&&!d.aceitar?{p:Math.min(1,d.v/d.alvo),txt:`${nbr(d.v)} de ${nbr(d.alvo)}${d.tipo==='km'?' km':''}`}:{p:0,txt:'Ainda não'}}
    if(m.id==='sp'){const s=S.at(-1);return s?.meta.dias?pg(Math.min(s.dias,s.meta.dias),s.meta.dias,' dias'):{p:0,txt:'Ainda não'}}if(m.c==='esp')return{p:0,txt:'Ainda não'};
    if(m.id[0]==='t')return pg(tn,n);if(m.id[0]==='s')return pg(wn,n);if(m.id[0]==='f')return{p:Math.min(1,mf/(n/100)),txt:`${Math.floor(mf*100+1e-6)} de ${n}%`};if(m.id[0]==='v')return{p:Math.min(1,vt/n/1000),txt:`${nbr(dv(vt/1000,n))} de ${n} t`};return{p:Math.min(1,kt/n),txt:`${nbr(dv(kt,n))} de ${n} km`}};
  /* mês e ritmo podem repetir: a data mostrada é a da conquista mais recente do ritmo e a primeira das outras */
  const medalhas=MEDALHAS.map(m=>{const g=G[m.id];return g?{...m,ok:true,vezes:g.length,...(m.id==='p5'?g.at(-1):g[0])}:{...m,ok:false,...prog(m)}});

  const pt={treino:dias.size*PONTOS.treino,recorde:V.reduce((s,l)=>s+Math.min(PONTOS.maxRec,(rec.get(l.id)||[]).length)*PONTOS.recorde,0),semana:wn*PONTOS.semana},total=pt.treino+pt.recorde+pt.semana;
  let ni=0;NIVEIS.forEach(([x],i)=>{if(total>=x)ni=i});const px=NIVEIS[ni+1];
  return{pontos:pt,total,nivel:{n:ni+1,nome:NIVEIS[ni][1],de:NIVEIS[ni][0],prox:px?.[0]??null,proxNome:px?.[1]??null,p:px?(total-NIVEIS[ni][0])/(px[0]-NIVEIS[ni][0]):1},semanas:S,semana:S.at(-1),seq,melhor,medalhas,desafio:desafio(hoje.slice(0,7)),rec}};
const br2=k=>k.slice(8)+'/'+k.slice(5,7),mesNome=y=>dt12(y+'-01').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
