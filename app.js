"use strict";
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8),copy=o=>JSON.parse(JSON.stringify(o));
const num=s=>{s=String(s??'').trim().replace(',','.');const n=parseFloat(s);return s===''||!isFinite(n)||n<0?null:n};
const f=(n,d=1)=>n==null?'':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d});
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date()),day=s=>new Date(s+'T12:00:00'),br=s=>day(s).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
const mon=s=>{const d=day(s);d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)};
const norm=s=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const LS='treino-rascunho';
let db=null,plans=[],logs=[],goal=3,peso=null,pesoCfg=null,medidas=[],corpoM=null,agenda=null,metas=null,folgas=[],vistos={med:[]},D=null,E=null,sel=null,q=Promise.resolve(),dt=0,note='';

/* armazenamento: um único JSON no localStorage, no formato {"fichas/id":{...},"treinos/id":{...},"medidas/AAAA-MM-DD":{...},"config/geral":{...}} */
const KEY='treino-dados',BK='treino-ultimo-backup',INICIAL={"fichas/full-a": {"name": "Full body A", "order": 0, "items": [{"id": "leg-horizontal", "name": "Leg horizontal pés paralelos", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 5, "rest": 40, "link": true, "leg": false}, {"id": "puxada-triangulo", "name": "Puxada triângulo", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 2.5, "rest": 75, "link": false, "leg": false}, {"id": "supino-inclinado-articulado", "name": "Supino inclinado articulado", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 2.5, "rest": 40, "link": true, "leg": false}, {"id": "cadeira-flexora", "name": "Cadeira flexora", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 2.5, "rest": 75, "link": false, "leg": false}, {"id": "voador-inverso", "name": "Voador inverso", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 2.5, "rest": 40, "link": true, "leg": false}, {"id": "triceps-polia", "name": "Tríceps na polia barra reta", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 2.5, "rest": 75, "link": false, "leg": false}, {"id": "panturrilha-maquina", "name": "Panturrilha máquina", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 5, "rest": 40, "link": true, "leg": false}, {"id": "prancha", "name": "Prancha ventral", "unit": "s", "sets": 3, "lo": 20, "hi": 40, "step": 0, "rest": 75, "link": false, "leg": false}]}, "fichas/full-b": {"name": "Full body B", "order": 1, "items": [{"id": "afundo", "name": "Afundo", "unit": "kg", "sets": 3, "lo": 8, "hi": 10, "step": 2, "rest": 40, "link": true, "leg": true}, {"id": "remada-articulada", "name": "Remada articulada pronada", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 2.5, "rest": 75, "link": false, "leg": false}, {"id": "supino-inclinado-halteres", "name": "Supino inclinado com halteres", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 2, "rest": 40, "link": true, "leg": false}, {"id": "cadeira-extensora", "name": "Cadeira extensora", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 2.5, "rest": 75, "link": false, "leg": false}, {"id": "cadeira-flexora", "name": "Cadeira flexora", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 2.5, "rest": 40, "link": true, "leg": false}, {"id": "biceps-barra", "name": "Bíceps barra reta", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 2, "rest": 75, "link": false, "leg": false}, {"id": "elevacao-frontal", "name": "Elevação frontal com halteres", "unit": "kg", "sets": 3, "lo": 10, "hi": 12, "step": 1, "rest": 40, "link": true, "leg": false}, {"id": "prancha", "name": "Prancha ventral", "unit": "s", "sets": 3, "lo": 20, "hi": 40, "step": 0, "rest": 75, "link": false, "leg": false}]}, "config/geral": {"meta": 3}};
let S,subs=[];
const load=()=>{const t=localStorage.getItem(KEY);if(t===null){S=copy(INICIAL);localStorage.setItem(KEY,JSON.stringify(S));return}try{S=JSON.parse(t)}catch{localStorage.setItem(KEY+'-danificado-'+Date.now(),t);S=copy(INICIAL)}};
const put=n=>{localStorage.setItem(KEY,JSON.stringify(n));S=n;for(const s of subs)setTimeout(s,0)};
const snap=p=>({id:p.split('/').pop(),exists:p in S,data:()=>S[p]}),col=c=>({docs:Object.keys(S).filter(k=>k.startsWith(c+'/')).map(snap)});
const local={doc:p=>({get:async()=>snap(p),set:async d=>put({...S,[p]:copy(d)}),update:async d=>put({...S,[p]:{...S[p],...copy(d)}}),delete:async()=>{const n={...S};delete n[p];put(n)},onSnapshot:f=>{subs.push(()=>f(snap(p)));f(snap(p))}}),collection:c=>({onSnapshot:f=>{subs.push(()=>f(col(c)));f(col(c))}})};
addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){load();for(const s of subs)s()}});
/* exportar e importar */
const pack=()=>JSON.stringify({app:'treino',versao:3,exportadoEm:new Date().toISOString(),fichas:plans,treinos:logs,...(medidas.length?{medidas}:{}),config:{meta:goal,...(pesoCfg?{peso:pesoCfg}:{}),...(corpoM?{corpo:corpoM}:{}),...(agenda?{agenda}:{}),...(metas?{metas}:{}),...(folgas.length?{folgas}:{}),vistos}},null,2);
const N=(v,d=0)=>{const n=Number(v);return isFinite(n)&&n>=0?n:d},T=v=>String(v??'').slice(0,300),okId=v=>/^[\w-]{1,80}$/.test(v)?v:uid();
const exItem=e=>({id:okId(e.id),name:T(e.name),unit:e.unit==='s'?'s':'kg',lo:N(e.lo,10),hi:N(e.hi,12),step:N(e.step,2.5),rest:N(e.rest,75),link:!!e.link,leg:!!e.leg,...(MUSC[e.musc]?{musc:e.musc}:{})});
/* campos opcionais do treino, criados na versão 2 do backup: tempo de musculação, peso usado, ritmo e horários */
const extras=l=>({...(N(l.minMusc)?{minMusc:N(l.minMusc)}:{}),...(N(l.peso)?{peso:N(l.peso)}:{}),...(l.ritmo==='normal'||l.ritmo==='intenso'?{ritmo:l.ritmo}:{}),...(N(l.ini)?{ini:N(l.ini)}:{}),...(N(l.fim)?{fim:N(l.fim)}:{})});
const okAg=a=>Array.isArray(a)&&a.length===7&&a.every(x=>TIPOS[x]);
const unpack=t=>{const j=JSON.parse(t);if(!j||!Array.isArray(j.fichas)||!Array.isArray(j.treinos))throw 0;const n={'config/geral':{meta:Math.min(7,Math.max(1,Math.round(N(j.config?.meta,3)))),...(N(j.config?.peso)?{peso:N(j.config.peso)}:{}),...(okCorpo(j.config?.corpo)?{corpo:okCorpo(j.config.corpo)}:{}),...(okAg(j.config?.agenda)?{agenda:[...j.config.agenda]}:{}),...(okMetas(j.config?.metas)?{metas:okMetas(j.config.metas)}:{}),...(Array.isArray(j.config?.folgas)?{folgas:okFolgas(j.config.folgas)}:{}),...(j.config?.vistos?{vistos:okVistos(j.config.vistos)}:{})}};
  j.fichas.forEach((p,i)=>{n['fichas/'+okId(p.id)]={name:T(p.name),order:N(p.order,i),items:p.items.map(x=>({...exItem(x),sets:Math.min(10,Math.max(1,Math.round(N(x.sets,3))))}))}});
  for(const l of j.treinos){if(!/^\d{4}-\d\d-\d\d$/.test(l.date))throw 0;n['treinos/'+okId(l.id)]={planId:T(l.planId),planName:T(l.planName),date:l.date,ts:N(l.ts),km:N(l.km),min:N(l.min),note:T(l.note),...extras(l),ex:l.ex.map(e=>({...exItem(e),sets:e.sets.map(s=>({w:N(s.w),r:N(s.r)}))})).filter(e=>e.sets.length)}}
  for(const x of Array.isArray(j.medidas)?j.medidas:[]){const m=okMedida(x);if(m)n['medidas/'+m.date]=m}
  return n};

/* cálculos */
const order=(a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.ts||0)-(b.ts||0);
const vol=l=>l.ex.reduce((s,e)=>s+(e.unit==='s'?0:e.sets.reduce((x,t)=>x+t.w*t.r,0)),0);
const hist=id=>{const h=[];for(const l of logs)for(const e of l.ex)if(e.id===id&&e.sets.length)h.push({date:l.date,name:e.name,unit:e.unit,sets:e.sets,log:l.id});
  if(!h.length)return{pts:[],u:''};const u=h.at(-1).unit==='s'?'s':h.some(x=>x.sets.some(t=>t.w>0))?'kg':'rep';
  return{u,name:h.at(-1).name,all:h,pts:h.filter(x=>(x.unit==='s')===(u==='s')).map(x=>({date:x.date,v:u==='kg'?Math.max(...x.sets.map(t=>t.w*(1+t.r/30))):Math.max(...x.sets.map(t=>t.r))})).filter(p=>p.v>0)}};
const tip=(it,skip)=>{const h=(hist(it.id).all||[]).filter(x=>x.log!==skip&&(x.unit==='s')===(it.unit==='s')),n=it.sets,s=it.unit==='s',step=it.step||0;
  if(!h.length)return{t:s?'Primeira vez: segure com o abdômen firme.':'Primeira vez: escolha uma carga em que sobrariam 2 repetições. Use 0 para peso do corpo.',sets:Array.from({length:n},()=>({w:s?0:null,r:it.lo}))};
  const L=h.at(-1).sets,w=Math.max(...L.map(t=>t.w)),done=L.length>=Math.min(2,n)&&L.every(t=>t.r>=it.hi),low=L.every(t=>t.r<it.lo),last=L.map(t=>s?f(t.r)+' s':f(t.w)+' kg × '+f(t.r)).join(', ');
  const at=i=>L[Math.min(i,L.length-1)],same=L.every(t=>t.w===w);
  if(s)return{t:'Última: '+last+'.',b:done?'Segure '+f(it.hi+5)+' s hoje.':'Tente 5 s a mais.',sets:Array.from({length:n},(_,i)=>({w:0,r:at(i).r}))};
  if(done)return{t:'Última: '+last+'.',b:same?'Suba para '+f(w+step)+' kg.':'Suba '+f(step)+' kg em cada série.',sets:Array.from({length:n},(_,i)=>({w:at(i).w+step,r:it.lo}))};
  if(low&&w>step)return{t:'Última: '+last+'.',b:same?'Volte para '+f(w-step)+' kg.':'Tire '+f(step)+' kg de cada série.',sets:Array.from({length:n},(_,i)=>({w:Math.max(0,at(i).w-step),r:it.lo}))};
  return{t:'Última: '+last+'.',b:'Mesma carga, 1 repetição a mais.',sets:Array.from({length:n},(_,i)=>({w:at(i).w,r:at(i).r}))}};
const next=()=>{if(!plans.length)return null;const i=plans.findIndex(p=>p.id===logs.at(-1)?.planId);return plans[(i+1)%plans.length]};

/* rascunho */
const started=()=>!!D&&(D.logId||D.ses||D.minMusc||D.km||D.min||D.note||D.ex.some(e=>e.sets.some(s=>s.ok)));
const make=p=>({ts:0,logId:null,planId:p.id,planName:p.name,date:'',km:'',min:'',note:'',ex:p.items.map(it=>({...copy(it),n:it.sets,sets:tip(it).sets}))});
const keep=()=>{D.ts=Date.now();try{localStorage.setItem(LS,JSON.stringify(D))}catch{}clearTimeout(dt);dt=setTimeout(()=>{const c=copy(D);if(db)write(()=>db.doc('rascunho/atual').set({d:c,ts:c.ts})).catch(()=>{})},900)};
const drop=()=>{clearTimeout(dt);const ts=Date.now();try{localStorage.setItem(LS,JSON.stringify({ts,ex:null}))}catch{}D=null;if(db)write(()=>db.doc('rascunho/atual').set({d:null,ts})).catch(()=>{})};

/* aparência */
const TEMA='treino-tema',tema=()=>{let t=null;try{t=localStorage.getItem(TEMA)}catch{}const R=document.documentElement;if(t==='light'||t==='dark')R.dataset.theme=t;else delete R.dataset.theme;
  const claro=t?t==='light':matchMedia('(prefers-color-scheme:light)').matches;$('tc').content=claro?'#f2f2f7':'#000000'};
matchMedia('(prefers-color-scheme:light)').addEventListener('change',()=>tema());

/* movimento */
const calmo=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,CURVA='cubic-bezier(.32,.72,0,1)';
const anima=(el,k,ms=380)=>new Promise(r=>{if(calmo()||!el.animate){r();return}const a=el.animate(k,{duration:ms,easing:CURVA});let f=false;const fim=()=>{if(!f){f=true;r()}};a.onfinish=a.oncancel=fim;setTimeout(fim,ms+80)});
const conta=root=>{if(calmo())return;for(const el of root.querySelectorAll('[data-c]')){const fim=el.textContent,v=+el.dataset.c,d=+(el.dataset.d||0);let t0=null,pronto=false;if(!v)continue;
  const p=t=>{t0??=t;const x=Math.max(0,Math.min(1,(t-t0)/600));if(pronto||!el.isConnected)return;if(x>=1){pronto=true;el.textContent=fim;return}el.textContent=f(v*(1-(1-x)**3),d);requestAnimationFrame(p)};setTimeout(()=>{pronto=true;el.textContent=fim},750);requestAnimationFrame(p)}};
const nn=(v,d=0)=>`<span data-c="${v}" data-d="${d}">${f(v,d)}</span>`;

/* ícones e desenhos */
const ic=(d,w=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={x:ic('<path d="M6 6l12 12M18 6L6 18"/>',2.4),lista:ic('<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',2.4),mais:ic('<path d="M12 5v14M5 12h14"/>',2.6),menos:ic('<path d="M5 12h14"/>',2.6),ok:ic('<path d="M4.5 13l5 5L19.5 7"/>',3),volta:ic('<path d="M15 5l-7 7 7 7"/>',2.4),vai:ic('<path d="M9 5l7 7-7 7"/>',2.4),sobe:ic('<path d="M12 19V5M6 11l6-6 6 6"/>',2.2),info:ic('<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.500h.01"/>'),pontos:ic('<path d="M5 12h.01M12 12h.01M19 12h.01"/>',3.6),
  cal:ic('<rect x="3.5" y="5" width="17" height="15.5" rx="4"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),pausa:ic('<path d="M8.5 6v12M15.5 6v12"/>',3.4),ficha:ic('<rect x="5" y="3.500" width="14" height="17" rx="3.500"/><path d="M9 9h6M9 13h6M9 17h3"/>'),dados:ic('<path d="M12 4v11M7.500 8.500L12 4l4.500 4.500M5 14v3.500A2.500 2.500 0 0 0 7.500 20h9a2.500 2.500 0 0 0 2.500-2.500V14"/>'),ajustes:ic('<path d="M4 8h8M18 8h2M4 16h2M12 16h8"/><circle cx="15" cy="8" r="2.600"/><circle cx="9" cy="16" r="2.600"/>'),
  play:'<svg class="play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3.800v16.400c0 1 1 1.500 1.800 1L21 13c.8-.5.8-1.500 0-2L7.800 2.800C7 2.300 6 2.800 6 3.800z"/></svg>'};
/* anilha: disco com furo na cor do tipo; esteira no mesmo treino vira aro azul */
const anilha=(c,aro,fundo='card')=>`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="var(--${aro||c})"/>${aro?`<circle cx="20" cy="20" r="16" fill="var(--${fundo})"/><circle cx="20" cy="20" r="14.500" fill="var(--${c})"/>`:''}<circle cx="20" cy="20" r="${aro?8:11}" fill="none" stroke="#0003" stroke-width="1.500"/><circle cx="20" cy="20" r="4" fill="var(--${fundo})"/></svg>`;
const vazio=h=>`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.500" fill="none" stroke="var(--${h?'ink':'track'})" stroke-width="3"/></svg>`;
const tipo=l=>l.ex.length?anilha('forca',l.km?'est':''):anilha('est');
const ids=()=>{const m=new Map();for(const p of plans)for(const i of p.items)m.set(i.id,i.name);for(const l of logs)for(const e of l.ex)if(!m.has(e.id))m.set(e.id,e.name);return m};
const musculo=e=>{if(MUSC[e.musc])return e.musc;let id=e.id;if(e.fresh&&e.name){const k=[...ids()].find(([,n])=>norm(n)===norm(e.name));if(k)id=k[0]}
  for(const p of plans)for(const i of p.items)if(i.id===id&&MUSC[i.musc])return i.musc;for(let i=logs.length;i--;)for(const x of logs[i].ex)if(x.id===id&&MUSC[x.musc])return x.musc;return PADRAO[id]||null};
const av=e=>{const m=musculo(e);return`<div class="av">${m?foco(m):corpo([],0)}</div>`};
const nser=n=>n+(n===1?' série':' séries'),nex=n=>n+(n===1?' exercício':' exercícios'),nse=p=>p.items.reduce((s,i)=>s+i.sets,0),feitas=l=>l.ex.reduce((s,e)=>s+e.sets.length,0);
const sv=(e,s)=>e.unit==='s'?f(s.r)+'\u00a0s':f(s.w,2)+'\u00a0kg\u00a0×\u00a0'+f(s.r),dia=(s,o)=>day(s).toLocaleDateString('pt-BR',o),info=(k,t)=>`<button class="ib" data-a="info" data-k="${k}" aria-label="${t}">${IC.info}</button>`;

/* cabeçalho que encolhe ao rolar */
const cab=(t,pai)=>`<div class="top ${pai?'sub':''}">${pai?`<button class="vt" data-a="ir" data-h="${pai}" aria-label="Voltar">${IC.volta}</button>`:''}<span>${t}</span></div>`;
const pagina=(t,corpoHtml,{pai,sup}={})=>`${cab(t,pai)}<main>${sup?`<p class="dt">${sup}</p>`:''}<h1>${t}</h1>${corpoHtml}</main>`;

/* resumo */
const linhaTreino=l=>`<button class="li" data-a="ver" data-id="${esc(l.id)}">${tipo(l)}<div><b>${esc(l.planName)}</b><span>${dia(l.date,{weekday:'long',day:'numeric',month:'short'}).replace('.','')}</span></div>${l.ex.length?`<p class="n">${f(vol(l),0)}<small>kg</small></p>`:`<p class="n e">${l.km?f(l.km)+'<small>km</small>':f(l.min)+'<small>min</small>'}</p>`}</button>`;
const janela=(a,b,fn)=>logs.reduce((s,l)=>{const x=Math.round((day(today())-day(l.date))/864e5);return x>=a&&x<b?s+fn(l):s},0);
const ganhos=()=>[...ids()].map(([id,name])=>({id,name,h:hist(id)})).filter(x=>x.h.pts.length).map(x=>({...x,a:x.h.pts[0].v,b:x.h.pts.at(-1).v,n:x.h.pts.length})).map(x=>({...x,p:(x.b/x.a-1)*100}));
const media=R=>{const c=R.filter(x=>x.n>1);return c.length?c.reduce((s,x)=>s+x.p,0)/c.length:null};
const sinal=(v,d=0)=>{const t=f(Math.abs(v),d);return(t==='0'?'':v>0?'+':'−')+t};
const seta=(v,c,d=0)=>{const z=f(Math.abs(v),d)==='0';return`<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="15" fill="var(--${c})"/><path d="${z?'M9 12.500h12M9 17.500h12':v>0?'M15 21.500V9M9.500 14L15 8.500 20.500 14':'M15 8.500V21M9.500 16L15 21.500 20.500 16'}" fill="none" stroke="${c==='est'?'#fff':'#000'}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`};
/* os últimos 7 dias contra os 7 anteriores; seta só com 2 semanas de dados e sem treino incompleto nas duas */
const atras=n=>{const d=day(today());d.setDate(d.getDate()-n);return iso(d)};
const tendencias=()=>{const o=[],c=(n,ic,v,u,s,k)=>o.push(`<div class="card">${ic}<p>${n}</p><div class="n ${k}">${v}<small>${u}</small></div><span>${s}</span></div>`),liso=k=>`<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="15" fill="var(--${k})"/></svg>`;
  const a=somaPeriodo(logs,atras(6),today(),vol),b=somaPeriodo(logs,atras(13),atras(7),vol),m=media(ganhos()),dados=t=>{const l=logs.find(t);return!!l&&l.date<=atras(13)};
  const par=(n,x,y,u,k,d,ok,ap='',falta=0)=>{if(!(x+y>0))return;if(ok&&y>0){const p=(x/y-1)*100;c(n,seta(p,k),sinal(p),'%','em 7 dias',k)}else if(x>0)c(n,liso(k),ap+f(x,d),u,falta?'parcial, 7 dias':'em 7 dias',k)};
  if(m!=null)c('Força',dados(l=>l.ex.length)?seta(m,'forca'):liso('forca'),sinal(m),'%','desde o início','forca');
  par('Volume',a.vol,b.vol,'kg','forca',0,dados(l=>l.ex.length));
  if(a.km+b.km>0){if(dados(l=>l.km>0))c('Esteira',seta(a.km-b.km,'est',1),sinal(a.km-b.km,1),'km','em 7 dias','est');else if(a.km)c('Esteira',liso('est'),f(a.km),'km','em 7 dias','est')}
  par('Calorias',a.kcal,b.kcal,'kcal','cal',0,!a.semK&&!b.semK&&dados(l=>gasto(l).todo),'≈ ',a.semK);par('Minutos',a.min,b.min,'min','tempo',0,!a.semT&&!b.semT&&dados(l=>minutos(l)>0),'',a.semT);
  return o.length?`<div class="hh"><h2>Tendências</h2>${info('tend','Como as tendências são calculadas')}</div><section class="tr">${o.join('')}</section>`:''};

/* agenda: um tipo por dia, de segunda a domingo */
const TIPOS={fe:'Full body e esteira',f:'Só full body',e:'Só esteira',d:'Descanso'},PADRAO_AG=AGENDA_PADRAO,TROCA='treino-troca';
const tipoAgenda=k=>(agenda||PADRAO_AG)[(day(k).getDay()+6)%7],tipoAgendaEm=k=>tipoDia(metas,agenda,k);
/* a troca vale só para o dia em que foi feita e não muda a agenda */
const hoje=()=>{let x=null;try{x=JSON.parse(localStorage.getItem(TROCA))}catch{}if(x?.date!==today()||!TIPOS[x.t])x=null;return{t:x?.t||tipoAgenda(today()),p:x?.id&&plans.find(p=>p.id===x.id)||next()}};
const feitoHoje=t=>logs.filter(l=>l.date===today()&&(t==='e'||t==='d'||l.ex.length)).at(-1);
const btTroca='<button class="lk2" data-a="trocar">Trocar treino</button>';
const cartaoHoje=()=>{if(started()){const t=D.ex.reduce((s,e)=>s+e.sets.length,0),k=D.ex.reduce((s,e)=>s+e.sets.filter(x=>x.ok).length,0);
    return`<section class="card hoje"><div><p class="k">${D.logId?'Correção em andamento':'Treino em andamento'}</p><p class="t">${esc(D.planName)}</p><div class="f">${D.ses?`<div><div class="n" id="tot">${relogio(tempoSessao(D.ses,null,Date.now()))}</div><span>${D.ses.rev?'falta salvar':rodando()?'tempo total':'em pausa'}</span></div>`:''}${t?`<div><div class="n">${k}<small>de ${t}</small></div><span>séries feitas</span></div>`:''}</div></div><button class="go" data-a="cont">${IC.play}${D.ses?'Voltar ao treino':'Continuar'}</button></section>`}
  const{t,p}=hoje(),l=feitoHoje(t);
  if(l){const g=gasto(l).todo;return`<section class="card hoje"><div><p class="k">Feito hoje</p><p class="t">${esc(l.planName)}</p><div class="f">${minutos(l)&&!semTempo(l)?`<div><div class="n">${nn(minutos(l))}</div><span>minutos</span></div>`:''}${g?`<div><div class="n cal">≈ ${nn(g.tot)}</div><span>kcal</span></div>`:''}${l.ex.length?`<div><div class="n">${nn(feitas(l))}</div><span>séries</span></div>`:''}</div></div><button class="go sec" data-a="ver" data-id="${esc(l.id)}">Ver treino</button></section>`}
  if(t==='d')return`<section class="card hoje"><div><p class="k tempo">Hoje</p><p class="t">Descanso</p></div><button class="go sec" data-a="trocar">Treinar hoje</button></section>`;
  if(t==='e')return`<section class="card hoje"><div><p class="k est">Treino de hoje</p><p class="t">Só esteira</p></div><button class="go est" data-a="ini" data-id="*esteira">${IC.play}Iniciar</button>${btTroca}</section>`;
  if(!p)return`<section class="card hoje"><div><p class="k">Primeira ficha</p><p class="t">Monte seu treino</p></div><button class="go" data-a="newp">Criar ficha</button></section>`;
  const ms=p.items.map(musculo).filter(Boolean);return`<section class="card hoje"><div><p class="k">Treino de hoje</p><p class="t">${esc(p.name)}</p><div class="f"><div><div class="n">${nn(p.items.length)}</div><span>${p.items.length===1?'exercício':'exercícios'}</span></div><div><div class="n">${nn(nse(p))}</div><span>séries</span></div></div>${t==='fe'?'<p class="mais">e esteira</p>':''}</div><div class="figs">${corpo(ms,0)}${corpo(ms,1)}</div><button class="go" data-a="ini" data-id="${esc(p.id)}">${IC.play}Iniciar</button>${btTroca}</section>`};
const vResumo=()=>{const h=new Date().getHours(),hj=today(),m=day(mon(hj));
  const sem=[...'STQQSSD'].map((c,i)=>{const d=new Date(m);d.setDate(d.getDate()+i);const k=iso(d),L=logs.filter(l=>l.date===k),u=L.length?{ex:L.flatMap(l=>l.ex),km:L.reduce((s,l)=>s+(l.km||0),0)}:null;return`<div class="${k===hj?'h':''}" role="img" aria-label="${dia(k,{weekday:'long'})}: ${u?u.ex.length?u.km?'força e esteira':'força':'esteira':'sem treino'}">${c}${u?tipo(u):vazio(k===hj)}</div>`}).join('');
  return pagina('Resumo',`${blocoMeta()}${cartaoAneis()}${cartaoNovas()}${cartaoHoje()}<section class="card sem">${sem}</section>${cartaoSemana()}${logs.length?`<h2>Últimos treinos</h2><section class="card lst">${logs.slice(-3).reverse().map(linhaTreino).join('')}</section>`:''}${tendencias()}`,{sup:`${h<5?'Boa noite':h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'} · ${dia(hj,{weekday:'long',day:'numeric',month:'long'}).replace('-feira','')}`})};

/* treinar */
const vTreinar=()=>{const{t,p}=hoje(),livre=!feitoHoje(t)&&!started(),L=p?[p,...plans.filter(x=>x.id!==p.id)]:[];
  const est=`<button class="card tc" data-a="ini" data-id="*esteira" aria-label="Iniciar só esteira"><div>${livre&&t==='e'?'<p class="k est">Hoje</p>':''}<p class="t">Só esteira</p><p class="mut">Distância e tempo</p></div><span class="pl est">${IC.play}</span></button>`;
  const fs=L.map((p,i)=>{const ms=p.items.map(musculo).filter(Boolean);return`<button class="card tc" data-a="ini" data-id="${esc(p.id)}" aria-label="Iniciar ${esc(p.name)}"><div>${i||!livre||t==='e'||t==='d'?'':'<p class="k">Hoje</p>'}<p class="t">${esc(p.name)}</p><p class="mut">${nex(p.items.length)} · ${nser(nse(p))}</p></div><div class="figs">${corpo(ms,0)}${corpo(ms,1)}</div><span class="pl forca">${IC.play}</span></button>`}).join('');
  return pagina('Treinar',`${started()?cartaoHoje():livre&&t==='d'?'<section class="card desc"><p class="k tempo">Hoje</p><p class="t">Descanso</p></section>':''}${t==='e'?est+fs:fs+est}
  ${plans.length?'':'<button class="bt" data-a="newp">Criar ficha</button>'}<button class="bt sec" data-a="semc">Registrar sem cronômetro</button>`)};

/* calendário */
let mes=null;
const vCal=()=>{mes??=today().slice(0,7);const [a,m]=mes.split('-').map(Number),ini=new Date(a,m-1,1,12),n=new Date(a,m,0).getDate(),fora=(ini.getDay()+6)%7,hj=today(),ult=[hj,...logs.map(l=>l.date)].sort().at(-1).slice(0,7),lim=iso(new Date(+hj.slice(0,4),+hj.slice(5,7),1,12)).slice(0,7),fut=ult>lim?ult:lim,pri=[hj,...logs.map(l=>l.date)].sort()[0].slice(0,7);
  const L=logs.filter(l=>l.date.startsWith(mes));let c='<i></i>'.repeat(fora);
  for(let d=1;d<=n;d++){const k=mes+'-'+String(d).padStart(2,'0'),t=L.filter(l=>l.date===k),fo=t.some(l=>l.ex.length),es=t.some(l=>l.km);c+=t.length?`<button class="d ${fo?'fo':'es'} ${fo&&es?'am':''} ${k===hj?'hj':''}" data-a="dia" data-id="${k}" aria-label="${d}, ${fo?es?'força e esteira':'força':'esteira'}"><b>${d}</b></button>`:k>hj&&tipoAgenda(k)!=='d'?`<div class="d pv ${tipoAgenda(k)}" role="img" aria-label="${d}, previsto: ${TIPOS[tipoAgenda(k)]}"><b>${d}</b></div>`:`<div class="d ${k===hj?'hj':''}"><b>${d}</b></div>`}
  const v=L.reduce((s,l)=>s+vol(l),0),km=L.reduce((s,l)=>s+(l.km||0),0);
  return pagina('Calendário',`<section class="card cld"><div class="cm"><button data-a="mes" data-d="-1" aria-label="Mês anterior" ${mes<=pri?'disabled':''}>${IC.volta}</button><b>${ini.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</b><button data-a="mes" data-d="1" aria-label="Próximo mês" ${mes>=fut?'disabled':''}>${IC.vai}</button></div><div class="cs" aria-hidden="true">${[...'STQQSSD'].map(x=>`<span>${x}</span>`).join('')}</div><div class="cg">${c}</div><div class="lg"><span><i class="forca"></i>Força</span><span><i class="est"></i>Esteira</span><span><i class="prev"></i>Previsto</span></div></section>
  ${L.length?`<section class="card tres"><div><span>Treinos</span><p class="n">${nn(L.length)}</p></div><div><span>Volume</span><p class="n forca">${nn(v)}<small>kg</small></p></div><div><span>Esteira</span><p class="n est">${nn(km,1)}<small>km</small></p></div></section>`:mes>hj.slice(0,7)?'':'<p class="vz">Nenhum treino neste mês.</p>'}`)};
/* detalhe do treino: o mesmo no resumo final e no calendário */
const SD='<b class="sd">sem dados</b>',dado=(t,v,u='',c='',d=0,ap='')=>`<div><span>${t}</span><p class="n ${c}">${v==null?SD:`${ap}${nn(v,d)}<small>${u}</small>`}</p></div>`;
const relogio=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600);return h?h+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):mmss(s)};
const duracao=m=>{m=Math.round(m);return m<60?`${m}<small>min</small>`:`${Math.floor(m/60)}<small>h</small>${m%60?` ${m%60}<small>min</small>`:''}`};
const recordes=l=>(J().rec.get(l.id)||[]).map(e=>e.name);
const anterior=l=>{const i=logs.findIndex(x=>x.id===l.id);return logs.slice(0,Math.max(0,i)).filter(x=>l.ex.length?x.ex.length&&x.planId===l.planId:!x.ex.length).at(-1)};
const compara=l=>{const a=anterior(l);if(!a)return'';const o=[],c=(t,x,y,u,k,d=0)=>{if(x>0&&y>0)o.push(`<div><span>${t}</span><p class="n ${k}">${sinal(x-y,d)}<small>${u}</small></p></div>`)};
  c('Volume',vol(l),vol(a),'kg','forca');if(!semTempo(l)&&!semTempo(a))c('Tempo',minutos(l),minutos(a),'min','');c('Esteira',l.km,a.km,'km','est',1);c('Calorias',gasto(l).todo?.tot,gasto(a).todo?.tot,'kcal','cal');
  return o.length?`<h2 class="h3">Comparado a ${br(a.date)}</h2><section class="card tres">${o.join('')}</section>`:''};
const blocoKcal=l=>{const g=gasto(l).todo,q=[];if(!(l.peso>0))q.push('peso');if(l.ex.length&&!(l.minMusc>0))q.push('tempo de musculação');if((l.km>0||l.min>0)&&!(l.min>0))q.push('tempo de esteira');if(l.min>0&&!(l.km>0))q.push('km');
  return`<div class="kc"><div class="kh"><span>Calorias</span>${info('kcal','Como as calorias são calculadas')}</div>${g?`<p class="n cal">≈ ${nn(g.tot)}<small>kcal</small></p><span>Extra ≈ ${f(g.ext,0)} kcal</span><span>Faixa de ${f(g.tot*.8,0)} a ${f(g.tot*1.2,0)} kcal</span>`:`<p class="n">${SD}</p><span>Falta ${q.join(' e ')}</span>`}</div>`};
const detalhe=l=>{const g=gasto(l),fo=l.ex.length>0,es=l.km>0||l.min>0,rec=recordes(l),ts=[['Tempo',minutos(l)]];
  return`<section class="card he"><div class="kc"><div class="kh"><span>Tempo total</span></div>${semTempo(l)||!minutos(l)?`<p class="n">${SD}</p>`:`<p class="n">${duracao(minutos(l))}</p>`}</div>${blocoKcal(l)}</section>
  ${fo?`<section class="card"><div class="ch">${anilha('forca')}<b>Musculação</b><span>${l.minMusc>0?l.ritmo==='intenso'?'Ritmo intenso':'Ritmo normal':''}</span></div><div class="tres q">${dado('Tempo',l.minMusc>0?l.minMusc:null,'min')}${dado('Calorias',g.m?.tot,'kcal','cal',0,'≈ ')}${dado('Volume',vol(l),'kg','forca')}${dado('Séries',feitas(l))}</div></section>`:''}
  ${es?`<section class="card"><div class="ch">${anilha('est')}<b>Esteira</b></div><div class="tres q">${dado('Tempo',l.min>0?l.min:null,'min')}${dado('Calorias',g.e?.tot,'kcal','cal',0,'≈ ')}${dado('Distância',l.km>0?l.km:null,'km','est',2)}<div><span>Ritmo</span><p class="n">${l.km>0&&l.min>0?mmss(Math.round(l.min/l.km*60))+'<small>/km</small>':SD}</p></div></div></section>`:''}
  ${rec.length?`<section class="card nota"><b>${rec.length===1?'Recorde':'Recordes'}</b><br>${esc(rec.join(', '))}</section>`:''}${compara(l)}
  ${fo?`<h2 class="h3">Exercícios</h2><section class="card lst">${l.ex.map(e=>`<div class="li">${av(e)}<div><b>${esc(e.name)}</b><span>${e.sets.map(s=>sv(e,s)).join(', ')}</span></div></div>`).join('')}</section>`:''}${l.note?`<p class="card nota">${esc(l.note)}</p>`:''}`};
const fTreino=l=>`<div class="tt">${tipo(l)}<div><h2>${esc(l.planName)}</h2><p class="mut">${dia(l.date,{weekday:'long',day:'numeric',month:'long'})}</p></div></div>${detalhe(l)}
  <div class="b2"><button data-a="fix" data-id="${esc(l.id)}">${gasto(l).todo?'Corrigir':'Completar'}</button><button data-a="rm" data-id="${esc(l.id)}">Apagar</button></div>`;
let FL=null;
const vFinal=()=>{const l=logs.find(x=>x.id===FL);return`<div class="tre fim"><div class="cena"><p class="dt">${dia(l.date,{weekday:'long',day:'numeric',month:'long'})}</p><h1>${esc(l.planName)}</h1>${detalhe(l)}<button class="bt sec" data-a="fix" data-id="${esc(l.id)}">Corrigir</button></div><button class="bt forte pe" data-a="fimok">Concluir</button></div>`};

/* evolução */
const LEG={kg:'Força estimada',s:'Maior tempo',rep:'Mais repetições'};
let R=[],pt=null,aba='semana';
const GR={};
const SEG=()=>`<div class="sg evs">${[['semana','Semana'],['mes','Mês'],['forca','Força'],['corpo','Corpo'],['medalhas','Medalhas']].map(([k,n])=>`<button data-a="aba" data-k="${k}" aria-pressed="${k===aba}">${n}</button>`).join('')}</div>`;
const vEvo=()=>pagina('Evolução',SEG()+(aba==='semana'?vSemana():aba==='mes'?vMes():aba==='corpo'?vCorpo():aba==='medalhas'?vMedalhas():vForca()));
const vForca=()=>{R=ganhos();if(!R.length)return`<section class="card vazia"><p>Seus gráficos aparecem depois do primeiro treino de força.</p><button class="bt" data-a="ir" data-h="treinar">Escolher treino</button></section>`;
  const m=media(R),w={};for(const l of logs){const k=mon(l.date);w[k]=(w[k]||0)+vol(l)}const W=Object.keys(w).sort().slice(-8).map(k=>({k,v:w[k]}));GR.bars={i:W.length-1,nome:'Volume por semana',d:W.map(x=>({t:br(x.k),p:[[x.v,'forca']]})),ver:i=>{$('bs').textContent='Semana de '+br(W[i].k);$('bv').innerHTML=f(W[i].v,0)+'<small>kg</small>'}};R.sort((a,b)=>b.p-a.p);if(!R.some(x=>x.id===sel))sel=(R.find(x=>x.n>1)||R[0]).id;pt=null;
  return`${m!=null?`<section class="card fo">${seta(m,'forca')}<div><p>Força</p><div class="n forca">${sinal(m)}<small>%</small></div><span>Média desde o primeiro registro</span></div>${info('forca','Como a força é calculada')}</section>`:''}
  <section class="card gr" id="gex"><div class="gt"><div><p id="gn"></p><span id="gs"></span></div><div class="gv"><div class="n forca" id="gv"></div><span id="gd"></span></div></div><svg id="chart" role="img" tabindex="0"></svg></section>
  <section class="card gr"><div class="gt"><div><p>Volume por semana</p><span id="bs"></span></div><div class="gv"><div class="n forca" id="bv"></div></div></div><svg id="bars" class="bar" role="img" tabindex="0"></svg></section>
  <h2>Exercícios</h2><section class="card lst">${R.map(x=>`<button class="li" data-a="sel" data-id="${esc(x.id)}" aria-pressed="${x.id===sel}">${av(x)}<div><b>${esc(x.name)}</b><span>${f(x.a)}${x.n>1?' → '+f(x.b):''} ${x.h.u}</span></div><p class="n">${x.n>1?sinal(x.p)+'<small>%</small>':'<small>1 registro</small>'}</p></button>`).join('')}</section>`};
const chart=()=>{const s=$('chart');if(!s||!s.clientWidth)return;const h=hist(sel),P=h.pts;if(!P.length)return;const w=s.clientWidth,H=190,B=H-26,i=pt==null?P.length-1:Math.min(pt,P.length-1);
  $('gn').textContent=ids().get(sel)||h.name;$('gs').textContent=LEG[h.u];$('gv').innerHTML=f(P[i].v)+`<small>${h.u}</small>`;$('gd').textContent=br(P[i].date);
  const a=Math.min(...P.map(p=>p.v)),b=Math.max(...P.map(p=>p.v)),pad=(b-a)*.25||b*.1||1,lo=a-pad,hi=b+pad,X=k=>P.length>1?8+k*(w-16)/(P.length-1):w/2,Y=v=>B-10-(v-lo)/(hi-lo)*(B-24),L=P.map((p,k)=>X(k)+','+Y(p.v)).join(' ');s._x=P.map((_,k)=>X(k));
  s.setAttribute('viewBox',`0 0 ${w} ${H}`);s.setAttribute('aria-label',`${ids().get(sel)}: de ${f(P[0].v)} a ${f(P.at(-1).v)} ${h.u}, ${P.length} registros`);
  s.innerHTML=`<line x1="0" x2="${w}" y1="${B}" y2="${B}" stroke="var(--track)"/><line x1="${X(i)}" x2="${X(i)}" y1="6" y2="${B}" stroke="var(--mut)" opacity=".5"/>${P.length>1?`<polygon points="${X(0)},${B} ${L} ${X(P.length-1)},${B}" fill="var(--forca)" opacity=".13"/><polyline points="${L}" fill="none" stroke="var(--forca)" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/>`:''}<circle cx="${X(i)}" cy="${Y(P[i].v)}" r="6" fill="var(--forca)" stroke="var(--card)" stroke-width="2"/><text x="0" y="${H-4}">${br(P[0].date)}</text>${P.length>1?`<text x="${w}" y="${H-4}" text-anchor="end">${br(P.at(-1).date)}</text>`:''}`};
/* colunas, simples ou empilhadas: d = [{t: rótulo, p: [[valor, cor], …]}] */
const barras=id=>{const s=$(id),g=GR[id];if(!s||!s.clientWidth||!g?.d.length)return;const w=s.clientWidth,H=s.clientHeight,B=H-26,n=g.d.length,c=w/n,bw=Math.min(28,c-8),tt=g.d.map(x=>x.p.reduce((a,[v])=>a+v,0)),mx=Math.max(1,...tt);g.ver(g.i);s._x=g.d.map((_,i)=>c*i+c/2);
  s.setAttribute('viewBox',`0 0 ${w} ${H}`);s.setAttribute('aria-label',g.nome+': '+g.d.map((x,i)=>x.t+', '+f(tt[i],0)).join('; '));
  s.innerHTML=`<line x1="0" x2="${w}" y1="${B}" y2="${B}" stroke="var(--track)"/>`+g.d.map((x,i)=>{const l=c*i+(c-bw)/2,P=x.p.filter(([v])=>v>0);let y=B;const o=P.map(([v,k],j)=>{const topo=j===P.length-1,h=Math.max(4,v/mx*(B-10))-(topo?0:2),r=topo?Math.min(4,h):0,z=`<path d="M${l} ${y}v${-(h-r)}q0 ${-r} ${r} ${-r}h${bw-2*r}q${r} 0 ${r} ${r}v${h-r}z" fill="var(--${k})" opacity="${i===g.i?1:.45}"/>`;y-=h+2;return z}).join('');
    return`${o}${i===g.i||n<8||(n-1-i)%2===0&&Math.abs(i-g.i)>1?`<text x="${l+bw/2}" y="${H-4}" text-anchor="middle" class="${i===g.i?'at':''}">${x.t}</text>`:''}`}).join('')};
const graficos=()=>{chart();for(const s of document.querySelectorAll('.tela:not([inert]) svg.bar'))barras(s.id);for(const s of document.querySelectorAll('.tela:not([inert]) svg.lin'))linha(s.id)};
/* semana: calorias por dia e totais contra os mesmos dias da semana anterior */
const soma=(a,b)=>somaPeriodo(logs,a,b,vol),mais=(k,n)=>{const d=day(k);d.setDate(d.getDate()+n);return iso(d)};
const varia=(x,y,ok)=>!ok||!(y>0)?'<span class="vr">–</span>':`<span class="vr">${sinal((x/y-1)*100)}%</span>`;
const vSemana=()=>{const hj=today(),s0=mon(hj),n=(day(hj).getDay()+6)%7,Q=[0,1,2,3,4,5,6].map(i=>{const k=mais(s0,i);return{k,s:somaDia(logs,k,vol)}}),a=soma(s0,hj),b=soma(mais(s0,-7),mais(s0,n-7)),plan=(agenda||PADRAO_AG).filter(x=>x!=='d').length;
  GR.sem={i:n,nome:'Calorias por dia',d:Q.map((x,i)=>({t:'STQQSSD'[i],p:[[x.s.kcalM,'forca'],[x.s.kcalE,'est']]})),ver:i=>{const{k,s}=Q[i],v=(q,t)=>q>0?t:'';$('sq').textContent=dia(k,{weekday:'long',day:'numeric'});$('sv').innerHTML=s.kcal>0?`≈ ${f(s.kcal,0)}<small>kcal</small>`:s.n?SD:'–';
    const lin=(c,t,q,p)=>`<p><i class="${c}"></i><b>${t}</b><span>${[q>0?'≈ '+f(q,0)+' kcal':'sem dados de calorias',...p].filter(Boolean).join(' · ')}</span></p>`,L=logs.filter(l=>l.date===k);
    $('sd').innerHTML=(L.some(l=>l.ex.length)?lin('forca','Musculação',s.kcalM,[v(s.minM,f(s.minM,0)+' min'),v(s.vol,f(s.vol,0)+' kg')]):'')+(L.some(l=>l.km||l.min)?lin('est','Esteira',s.kcalE,[v(s.minE,f(s.minE,0)+' min'),v(s.km,f(s.km,2)+' km')]):'')||`<p class="mut">${k>hj?'Previsto: '+TIPOS[tipoAgenda(k)].toLowerCase():'Sem treino'}</p>`}};
  const li=(t,v,u,c,r)=>`<div class="li tl"><div><b>${t}</b></div><p class="n ${c}">${v}<small>${u}</small></p>${r}</div>`;
  return`<section class="card gr"><div class="gt"><div><p>Calorias</p><span id="sq"></span></div><div class="gv"><div class="n cal" id="sv"></div></div></div><svg id="sem" class="bar" role="img" tabindex="0"></svg><div class="lg"><span><i class="forca"></i>Musculação</span><span><i class="est"></i>Esteira</span></div><div id="sd"></div></section>
  <div class="hh"><h2>Até agora</h2>${info('sem','Como a semana é comparada')}</div><section class="card lst">
  ${li('Calorias',a.kcal>0?'≈ '+f(a.kcal,0):a.n?SD:'0',a.kcal>0||!a.n?'kcal':'','cal',varia(a.kcal,b.kcal,!a.semK&&!b.semK))}${li('Tempo',a.min>0?f(a.min,0):a.n?SD:'0',a.min>0||!a.n?'min':'','',varia(a.min,b.min,!a.semT&&!b.semT))}${li('Esteira',f(a.km),'km','est',varia(a.km,b.km,1))}${li('Volume',f(a.vol,0),'kg','forca',varia(a.vol,b.vol,1))}${li('Dias de treino',a.dias,'de '+plan,'',b.dias?`<span class="vr">antes ${b.dias}</span>`:'<span class="vr">–</span>')}</section>
  ${a.semK?`<p class="vz">${a.semK===1?'1 treino desta semana está incompleto':a.semK+' treinos desta semana estão incompletos'} e só entra nas somas o que foi registrado.</p>`:''}`};
/* mês: as últimas 8 semanas */
const vMes=()=>{const s0=mon(today()),Q=[7,6,5,4,3,2,1,0].map(i=>{const k=mais(s0,-7*i);return{k,s:soma(k,mais(k,6))}});
  return[['mk','Calorias','kcal','kcal','cal',0,'≈ '],['mm','Tempo','min','min','tempo',0,''],['mq','Esteira','km','km','est',1,'']].map(([id,t,c,u,cor,d,ap])=>{GR[id]={i:7,nome:t+' por semana',d:Q.map(x=>({t:br(x.k),p:[[x.s[c],cor]]})),ver:i=>{const v=Q[i].s[c];$(id+'s').textContent=i===7?'Semana em andamento':'Semana de '+br(Q[i].k);$(id+'v').innerHTML=v>0?ap+f(v,d)+`<small>${u}</small>`:c!=='km'&&Q[i].s.n?SD:'0'+`<small>${u}</small>`}};
    return`<section class="card gr"><div class="gt"><div><p>${t}</p><span id="${id}s"></span></div><div class="gv"><div class="n ${cor==='tempo'?'':cor}" id="${id}v"></div></div></div><svg id="${id}" class="bar" role="img" tabindex="0"></svg></section>`}).join('')};
const desenha=s=>s.classList.contains('lin')?linha(s.id):barras(s.id);
const escolhe=e=>{const s=e.target.closest?.('#chart,svg.bar,svg.lin');if(!s?._x)return;const x=e.clientX-s.getBoundingClientRect().left;let m=0;s._x.forEach((v,i)=>{if(Math.abs(v-x)<Math.abs(s._x[m]-x))m=i});if(s.id==='chart'){pt=m;chart()}else if(GR[s.id].i!==m){GR[s.id].i=m;desenha(s)}};
document.addEventListener('pointerdown',escolhe);document.addEventListener('pointermove',escolhe);
document.addEventListener('keydown',e=>{const s=e.target;if(!s._x||!/Arrow(Left|Right)/.test(e.key))return;const d=e.key==='ArrowLeft'?-1:1,n=s._x.length-1;e.preventDefault();if(s.id==='chart'){pt=Math.max(0,Math.min(n,(pt??n)+d));chart()}else{const g=GR[s.id];g.i=Math.max(0,Math.min(n,g.i+d));desenha(s)}});

/* objetivo: a meta corporal. OB guarda o que está sendo digitado */
let OB=null;
const med=()=>medidas.filter(m=>m.date<=today()),alvoHoje=()=>metaEm(corpoM,today()),volta=p=>['resumo','ajustes','medidas','evolucao'].includes(pilha.at(-2))?pilha.at(-2):p;
const pesa=()=>{peso=med().at(-1)?.peso??pesoCfg??alvoHoje()?.p0??null};
const pct=v=>f(v)+'%',dLonga=k=>dia(k,{day:'numeric',month:'long',year:'numeric'});
const altura=s=>{const v=num(s);return v&&v<3?Math.round(v*1000)/10:v};
const novoOB=()=>{const x=alvoHoje(),c=v=>v?campo(v):'';return{alt:c(x?.alt),ini:x?.ini||today(),p0:c(x?x.p0:peso),alvo:c(x?.alvo),gord:c(x?.gord),cint:c(x?.cint),fim:x?.fim||''}};
const cinturaSug=()=>{const a=altura(OB.alt);return dentro('alt',a)?a/2:null};
/* o ritmo parte do peso de hoje quando já há medidas da meta */
const ritmoOB=()=>{const p0=num(OB.p0),alvo=num(OB.alvo);if(!pesoOk(p0)||!pesoOk(alvo)||p0===alvo||!dataOk(OB.fim)||!dataOk(OB.ini))return null;const c=caminho({p0,alvo,ini:OB.ini},med());return c.ok?null:ritmoMeta(c.v,alvo,OB.ini>today()?OB.ini:today(),OB.fim)};
const obCint=()=>{const s=cinturaSug();return s&&num(OB.cint)!==s?`<button class="mb w" data-a="usacint">Usar ${f(s)} cm, metade da altura</button>`:s?'<p class="mut">Metade da sua altura.</p>':'<p class="mut">Com a altura, o app sugere metade dela.</p>'};
const obRitmo=()=>{const r=ritmoOB();if(!r)return'<p class="mut">Com os pesos e a data final, o app mostra o ritmo necessário.</p>';
  return`<p class="n">${f(r.kg,2)}<small>kg por semana</small></p>${r.passa?`<p>É mais de 1% do seu peso por semana. Um prazo maior protege o músculo e é mais fácil de manter.</p><button class="mb w" data-a="usafim" data-k="${r.sugere}">Usar ${dLonga(r.sugere)}</button>`:`<p class="mut">Ritmo necessário para ${r.perde?'perder':'ganhar'} até a data final. Fica dentro de 1% do peso por semana.</p>`}`};
const vObjetivo=()=>{OB??=novoOB();const novo=!alvoHoje(),c=(k,t,ph='')=>`<label class="fl">${t}<input data-ob="${k}" ${k==='ini'||k==='fim'?`type="date"${k==='fim'?` min="${mais(today(),1)}"`:''}`:'inputmode="decimal"'} autocomplete="off" placeholder="${ph}" value="${esc(OB[k])}"></label>`;
  return pagina('Minha meta',`${novo?'<p class="tx mut ob0">Só os dois pesos são obrigatórios. Tudo fica neste aparelho e no seu backup.</p>':''}
  <h2>Ponto de partida</h2><section class="card g2">${c('p0','Peso inicial (kg)')}${c('ini','Data inicial')}${c('alt','Altura (cm)','opcional')}</section>
  <h2>Onde quero chegar</h2><section class="card g2">${c('alvo','Peso-alvo (kg)')}${c('fim','Data final')}${c('gord','Gordura-alvo (%)','opcional')}${c('cint','Cintura-alvo (cm)','opcional')}<div class="wf" id="obc">${obCint()}</div></section>
  <section class="card rit" id="obr" aria-live="polite">${obRitmo()}</section>
  <button class="bt forte" data-a="salvaob">Salvar meta</button>${novo?`<button class="lk2 w" data-a="ir" data-h="${volta('resumo')}">Agora não</button>`:''}`,{pai:volta('ajustes')})};

/* medidas */
const COMO='De manhã, em jejum, sempre do mesmo jeito. Cintura na altura do umbigo, sem prender a barriga.';
const txMed=m=>[m.gord?pct(m.gord)+' de gordura':'',m.cint?f(m.cint)+' cm de cintura':''].filter(Boolean).join(' · ');
const fMedida=(id,ed)=>{const m=medidas.find(x=>x.date===id),c=(k,t)=>`<label class="fl">${t}<input data-md="${k}" inputmode="decimal" autocomplete="off" placeholder="${k==='peso'?'':'opcional'}" value="${m?.[k]?campo(m[k]):''}"></label>`;
  return`<h2>${ed?'Corrigir medida':m?'Medida de hoje':'Registrar medida'}</h2><section class="card">${c('peso','Peso (kg)')}<div class="g2 mdg">${c('gord','Gordura (%)')}${c('cint','Cintura (cm)')}</div><label class="fl">Data<input type="date" data-md="date" max="${today()}" value="${id}"></label></section><p class="tx mut mp">${COMO}</p><button class="bt forte" data-a="salvamed" data-id="${m?id:''}">Salvar</button>${m?`<button class="lk2 w" data-a="rmmed" data-id="${id}">Apagar medida</button>`:''}`};
const vMedidas=()=>pagina('Medidas',`<button class="bt forte" data-a="medir">Registrar medida</button>${medidas.length?`<section class="card lst mdl">${[...medidas].reverse().map(m=>`<button class="li" data-a="medir" data-id="${m.date}"><div><b>${dia(m.date,{weekday:'short',day:'numeric',month:'short',year:'numeric'}).replace(/\./g,'')}</b>${txMed(m)?`<span>${txMed(m)}</span>`:''}</div><p class="n">${f(m.peso,2)}<small>kg</small></p>${IC.vai}</button>`).join('')}</section>`:'<p class="vz">Suas medidas aparecem aqui.</p>'}`,{pai:volta('ajustes')});

/* resumo da meta */
const barraMeta=c=>`<div class="bm" role="img" aria-label="${f(Math.floor(c.p*100+1e-6),0)}% do caminho">${pb(c.p,'meta')}${[25,50,75,100].map(q=>`<i class="${c.p*100>=q-1e-6?'on':''}" style="left:${q}%"></i>`).join('')}</div><div class="bmt" aria-hidden="true">${[25,50,75,100].map(q=>`<span style="left:${q}%">${q}%</span>`).join('')}</div>`;
const quando=k=>{const n=entre(k,today());return n===0?'hoje':n===1?'ontem':n<7?`há ${n} dias`:'em '+br(k)};
const cartaoMeta=()=>{const x=alvoHoje();if(!x)return`<section class="card mt"><div class="gh"><b>Minha meta</b></div><p class="t">Defina onde quer chegar</p><button class="go" data-a="ir" data-h="objetivo">Definir meta</button>${med().length?'':'<button class="lk2 w" data-a="medir">Só registrar o peso</button>'}</section>`;
  const c=caminho(x,med()),a=c.at;return`<section class="card mt"><button class="mtb" data-a="ircorpo" aria-label="Minha meta. Abrir evolução do corpo"><div class="gh"><b>Minha meta</b><span>${x.fim&&x.fim>=today()?'até '+dia(x.fim,{day:'numeric',month:'short',year:'numeric'}).replace(/ de /g,' ').replace('.',''):''}</span></div>
  <div class="mtn"><div><p class="n">${nn(c.v,1)}<small>kg</small></p><span>${a?'média de 7 dias':'peso inicial'}</span></div><div><p class="n">${f(x.alvo,2)}<small>kg</small></p><span>alvo</span></div></div>
  ${barraMeta(c)}<div class="mtf"><span>${c.ok?'<b>Você chegou ao peso-alvo</b>':a?`Já foram <b>${f(c.feito)} kg</b>`:'Pronto para começar'}</span>${c.ok?'':`<span>Faltam <b>${f(c.falta)} kg</b></span>`}</div>
  ${a?`<p class="mut">Último registro: ${f(a.v,2)} kg, ${quando(a.date)}.</p>`:''}</button><button class="go sec" data-a="medir">Registrar medida</button></section>`};
const INDIC=[['peso','Peso','kg'],['gord','Gordura','%'],['cint','Cintura','cm']];
const indicadores=()=>{const x=alvoHoje(),M=med();if(!x&&!M.length)return'';
  return`<section class="tr ind">${INDIC.map(([k,n,u])=>{const a=ultima(M,k),t=tendencia(M,k,today()),al=k==='peso'?x?.alvo:x?.[k];return`<button class="card" data-a="${a?'ircorpo':'medir'}">${t!=null?seta(t,'meta',1):'<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13.500" fill="none" stroke="var(--track)" stroke-width="3"/></svg>'}<p>${n}</p><div class="n">${a?f(a.media):'–'}<small>${u}</small></div><span>${al?`alvo ${f(al)}${u==='%'?'%':' '+u}`:'sem alvo'}</span><span>${t!=null?f(Math.abs(t))==='0'?'estável':`${sinal(t,1)} por semana`:a?'sem tendência ainda':'sem medida'}</span></button>`}).join('')}</section>`};
const cartaoAviso=a=>`<section class="card av1"><b>${a.t}</b><p>${a.p}</p></section>`;
const lembrete=()=>{const x=alvoHoje(),M=med();if(!x&&!M.length)return'';const q=faltaMedir(x,M,today());if(!q.length)return'';return`<section class="card av1"><b>${q.length>1?'Cintura e gordura':q[0]==='cint'?'Cintura':'Gordura'}: medida da semana</b><p>${q.includes('cint')?COMO:'De manhã, em jejum, sempre do mesmo jeito.'}</p><button class="mb" data-a="medir">Medir</button></section>`};
const blocoMeta=()=>{const A=avisosCorpo(alvoHoje(),med(),today());return cartaoMeta()+indicadores()+(A[0]?cartaoAviso(A[0]):'')+lembrete()};

/* evolução do corpo */
const grLinha=(id,t,u,d,leg='')=>`<section class="card gr"><div class="gt"><div><p>${t}</p><span id="${id}s"></span></div><div class="gv"><div class="n" id="${id}v"></div><span id="${id}x"></span></div></div><svg id="${id}" class="lin ${d}" role="img" tabindex="0"></svg>${leg}</section>`;
const vCorpo=()=>{const x=alvoHoje(),M=med(),hj=today();
  if(!M.length)return`<section class="card vazia"><p>Seus gráficos aparecem depois da primeira medida.</p><button class="bt" data-a="${x?'medir':'ir'}" data-h="objetivo">${x?'Registrar medida':'Definir meta'}</button></section>`;
  const por=(id,nome,u,pts,o={})=>{GR[id]={i:pts.length-1,nome,u,pts,x0:pts[0].date,x1:pts.at(-1).date,ver:i=>{const p=pts[i];$(id+'s').textContent=br(p.date);$(id+'v').innerHTML=f(p.v)+`<small>${u}</small>`;$(id+'x').textContent=o.ex?o.ex(p):''},...o}};
  const P=M.map(m=>({date:m.date,v:media7(M,m.date),dia:m.peso})),pl=x?.fim?k=>x.p0+(x.alvo-x.p0)*Math.max(0,Math.min(1,entre(x.ini,k)/entre(x.ini,x.fim))):null,x0=x&&x.ini<P[0].date?x.ini:P[0].date,x1=[hj,...(pl?[mais(x0,28)]:[])].sort().at(-1);
  por('gp','Média de peso','kg',P,{x0,x1,plano:pl&&x.ini<x1?[x.ini,...(x.fim<x1?[x.fim]:[]),x1].map(k=>({date:k,v:pl(k)})):null,ex:p=>`no dia ${f(p.dia,2)}`+(pl&&p.date>=x.ini?` · plano ${f(pl(p.date))}`:'')});
  const campoG=(id,k,t,u)=>{const L=M.filter(m=>m[k]>0).map(m=>({date:m.date,v:m[k]}));if(!L.length)return`<section class="card gr"><p><b>${t}</b></p><p class="mut">Sem medidas ainda.</p></section>`;por(id,t,u,L,{alvo:x?.[k],ex:()=>x?.[k]?`alvo ${f(x[k])}${u==='%'?'%':' '+u}`:''});return grLinha(id,t,u,'mi2')};
  const C=serieComp(M),ca=compAtual(M),pv=x?previsao(x,M,hj):null,rn=x?.fim&&x.fim>hj&&!caminho(x,M).ok?ritmoMeta(caminho(x,M).v,x.alvo,x.ini>hj?x.ini:hj,x.fim):null;
  if(C.length){por('gm','Massa magra','kg',C.map(c=>({date:c.date,v:c.magra})));por('gg','Massa gorda','kg',C.map(c=>({date:c.date,v:c.gorda})))}
  const lin=(t,v,s)=>`<div class="pvl"><span>${t}</span><p class="n">${v}</p>${s?`<p class="mut">${s}</p>`:''}</div>`;
  return`${avisosCorpo(x,M,hj).map(cartaoAviso).join('')}${grLinha('gp','Peso','kg','','<div class="lg"><span><i class="meta"></i>Média de 7 dias</span><span><i class="meta dia"></i>Registro do dia</span>'+(pl?'<span><i class="plano"></i>Ritmo planejado</span>':'')+'</div>')}
  ${campoG('gc','cint','Cintura','cm')}${campoG('gf','gord','Gordura','%')}
  ${C.length?grLinha('gm','Massa magra','kg','mi2')+grLinha('gg','Massa gorda','kg','mi2'):''}
  <div class="hh"><h2>Previsão</h2>${info('corpo','Como a previsão é calculada')}</div><section class="card">${x?lin('Data prevista para o peso-alvo',pv.t==='data'?dLonga(pv.date):pv.t==='ok'?'Você já chegou':'<b class="sd">'+(pv.t==='poucos'?'sem dados suficientes':'sem previsão agora')+'</b>',pv.t==='data'?`No ritmo das últimas 4 semanas: ${sinal(pv.s,2)} kg por semana.`:pv.t==='poucos'?'Aparece com pelo menos 3 semanas de medidas.':pv.t==='sem'?'A data aparece quando a tendência das últimas 4 semanas seguir em direção ao alvo.':''):lin('Data prevista','<b class="sd">sem meta definida</b>','')}
  ${rn?lin('Ritmo necessário até '+br(x.fim)+'/'+x.fim.slice(0,4),`${f(rn.kg,2)}<small>kg por semana</small>`,rn.passa?`É mais de 1% do seu peso por semana. Mudar a data final para ${dLonga(rn.sugere)} deixa o caminho mais leve.`:''):x?.fim&&x.fim<=hj&&pv.t!=='ok'?lin('Data final',br(x.fim)+'/'+x.fim.slice(0,4),'Quando quiser, escolha uma nova data em Ajustes.'):''}
  ${x?.gord?lin(`Peso previsto com ${pct(x.gord)} de gordura`,ca?`${f(pesoPrevisto(ca.magra,x.gord),2)}<small>kg</small>`:SD,ca?`Supõe manter os ${f(ca.magra)} kg de massa magra que você tem hoje.`:'Registre sua gordura para calcular.'):''}</section>
  <p class="tx mut bio">A balança de bioimpedância varia com água e horário. Vale a tendência, não um dia.</p><button class="bt sec" data-a="ir" data-h="medidas">Ver todas as medidas</button>`};
/* linha no tempo: a distância entre os pontos segue os dias; plano e alvo entram tracejados */
const linha=id=>{const s=$(id),g=GR[id];if(!s||!s.clientWidth||!g?.pts.length)return;const w=s.clientWidth,H=s.clientHeight,B=H-26,T=entre(g.x0,g.x1),X=k=>T?9+entre(g.x0,k)/T*(w-18):w/2,P=g.pts,V=[...P.flatMap(p=>[p.v,p.dia??p.v]),...(g.plano||[]).map(p=>p.v),...(g.alvo?[g.alvo]:[])],a=Math.min(...V),b=Math.max(...V),/* escala mínima de 5%: variação pequena não pode parecer grande */pad=Math.max((b-a)*.12,(b*.05-(b-a))/2),Y=v=>B-8-(v-a+pad)/(b-a+2*pad)*(B-16),L=P.map(p=>X(p.date)+','+Y(p.v)).join(' '),p=P[g.i];
  g.ver(g.i);s._x=P.map(p=>X(p.date));s.setAttribute('viewBox',`0 0 ${w} ${H}`);s.setAttribute('aria-label',`${g.nome}: de ${f(P[0].v)} a ${f(P.at(-1).v)} ${g.u}, ${P.length===1?'1 registro':P.length+' registros'}`);
  s.innerHTML=`<line x1="0" x2="${w}" y1="${B}" y2="${B}" stroke="var(--track)"/>${g.alvo?`<line x1="0" x2="${w}" y1="${Y(g.alvo)}" y2="${Y(g.alvo)}" stroke="var(--mut)" stroke-width="1.500" stroke-dasharray="2 5" stroke-linecap="round"/>`:''}${g.plano?`<polyline points="${g.plano.map(p=>X(p.date)+','+Y(p.v)).join(' ')}" fill="none" stroke="var(--mut)" stroke-width="2" stroke-dasharray="6 5"/>`:''}<line x1="${X(p.date)}" x2="${X(p.date)}" y1="6" y2="${B}" stroke="var(--mut)" opacity=".5"/>${P.map(p=>p.dia==null?'':`<circle cx="${X(p.date)}" cy="${Y(p.dia)}" r="2.500" fill="var(--meta)" opacity=".45"/>`).join('')}${P.length>1?`<polyline points="${L}" fill="none" stroke="var(--meta)" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/>`:''}<circle cx="${X(p.date)}" cy="${Y(p.v)}" r="6" fill="var(--meta)" stroke="var(--card)" stroke-width="2"/><text x="0" y="${H-4}">${br(g.x0)}</text>${T?`<text x="${w}" y="${H-4}" text-anchor="end">${br(g.x1)}</text>`:''}`};

/* mais, fichas, dados e ajustes */
const vMais=()=>pagina('Mais',`<section class="card lst menu">${[['fichas','ficha','Fichas',plans.length],['dados','dados','Dados',''],['ajustes','ajustes','Ajustes','']].map(([h,i,t,n])=>`<button class="li" data-a="ir" data-h="${h}">${IC[i]}<div><b>${t}</b></div><span>${n}</span>${IC.vai}</button>`).join('')}</section>`);
const vFichas=()=>pagina('Fichas',`<section class="card lst menu"><button class="li" data-a="ir" data-h="agenda">${IC.cal}<div><b>Agenda da semana</b></div>${IC.vai}</button></section>${plans.map(p=>{const ms=p.items.map(musculo).filter(Boolean);return`<section class="card fi"><button class="fa" data-a="edit" data-id="${esc(p.id)}" aria-label="Editar ${esc(p.name)}"><div><p class="t">${esc(p.name)}</p><p class="mut">${nex(p.items.length)} · ${nser(nse(p))}</p></div><div class="figs">${corpo(ms,0)}${corpo(ms,1)}</div></button><button class="ib" data-a="opf" data-id="${esc(p.id)}" aria-label="Opções de ${esc(p.name)}">${IC.pontos}</button></section>`}).join('')}<button class="bt" data-a="newp">Nova ficha</button>`,{pai:'mais'});
const vAgenda=()=>pagina('Agenda',`<section class="card lst ag">${['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'].map((n,i)=>`<label class="ck"><span>${n}</span><select data-ag="${i}">${Object.entries(TIPOS).map(([k,t])=>`<option value="${k}" ${(agenda||PADRAO_AG)[i]===k?'selected':''}>${t}</option>`).join('')}</select></label>`).join('')}</section>`,{pai:'fichas'});
const vFicha=()=>pagina(E.isNew?'Nova ficha':'Editar ficha',`<label class="fl card">Nome<input id="pn" value="${esc(E.name)}" autocomplete="off"></label>
  <div class="hh"><h2>Exercícios</h2>${info('ficha','Sobre editar exercícios')}</div>${E.items.length?`<section class="card lst">${E.items.map((x,i)=>`<div class="li2 ${x.link&&i<E.items.length-1?'lk':''}"><button class="li" data-a="ex" data-i="${i}">${av(x)}<div><b>${esc(x.name)||'Sem nome'}</b><span>${esc(x.sets)} × ${esc(x.lo)} a ${esc(x.hi)}${x.unit==='s'?' s':''}${x.link&&i<E.items.length-1?' · em par com o próximo':''}</span></div></button>${i?`<button class="ib" data-a="up" data-i="${i}" aria-label="Subir ${esc(x.name)}">${IC.sobe}</button>`:''}</div>`).join('')}</section>`:''}
  <button class="bt sec" data-a="addx">Adicionar exercício</button><button class="bt forte" data-a="savep">Salvar ficha</button>`,{pai:'fichas'});
const cx=(x,i,id,k,t,modo='numeric')=>`<label class="fl">${t}<input id="${id}${i}" data-e="${k}" inputmode="${modo}" autocomplete="off" value="${esc(k==='step'&&typeof x[k]==='number'?f(x[k],2):x[k])}"></label>`;
const fEx=i=>{const x=E.items[i],m=musculo(x);return`<h2>${x.fresh?'Novo exercício':'Exercício'}</h2><div data-x="${i}"><section class="card"><label class="fl">Nome<input id="en${i}" data-e="name" value="${esc(x.name)}" ${x.fresh?'list="names"':''} autocomplete="off"></label><button class="mq" data-a="musc" data-i="${i}">${av(x)}<div><span>Músculo</span><b>${m?MUSC[m][2]:'Escolher'}</b></div>${IC.vai}</button></section>
  <section class="card g3">${cx(x,i,'es','sets','Séries')}${cx(x,i,'el','lo','Mínimo')}${cx(x,i,'eh','hi','Máximo')}<label class="fl">Medida<select id="eu${i}" data-e="unit"><option value="kg" ${x.unit!=='s'?'selected':''}>kg e rep</option><option value="s" ${x.unit==='s'?'selected':''}>segundos</option></select></label>${cx(x,i,'ep','step','Subir (kg)','decimal')}${cx(x,i,'er','rest','Pausa (s)')}</section>
  <section class="card lst">${i<E.items.length-1?`<label class="ck">Em par com o próximo<input type="checkbox" id="ek${i}" data-e="link" ${x.link?'checked':''}></label>`:''}<label class="ck">Repetições por lado<input type="checkbox" id="eg${i}" data-e="leg" ${x.leg?'checked':''}></label></section></div>
  <div class="b2"><button data-a="rmx" data-i="${i}">Remover</button><button class="p" data-a="fecha">Pronto</button></div>`};
const fMusc=i=>{const m=musculo(E.items[i]);return`<h2>Músculo</h2><div class="gm">${Object.keys(MUSC).filter(k=>MUSC[k][2]).map(k=>`<button data-a="pm" data-i="${i}" data-k="${k}" aria-pressed="${k===m}"><div class="av">${foco(k)}</div>${MUSC[k][2]}</button>`).join('')}</div>`};
const vDados=()=>{let b=null;try{b=localStorage.getItem(BK)}catch{}return pagina('Dados',`<section class="card tres"><div><span>Treinos</span><p class="n">${nn(logs.length)}</p></div><div><span>Medidas</span><p class="n">${nn(medidas.length)}</p></div><div><span>Fichas</span><p class="n">${nn(plans.length)}</p></div><div><span>Backup</span><p class="n">${b?br(iso(new Date(+b))):'–'}</p></div></section>
  <button class="bt forte" data-a="exp">Exportar backup</button><button class="bt sec" data-a="imp">Importar backup</button><input type="file" id="file" accept=".json,application/json" hidden><div class="ci">${info('dados','Onde ficam seus dados')}</div>`,{pai:'mais'})};
const vAjustes=()=>{let t='';try{t=localStorage.getItem(TEMA)||''}catch{}return pagina('Ajustes',`<div class="hh"><h2>Corpo</h2>${info('peso','Para que serve o peso')}</div><section class="card lst"><button class="li" data-a="ir" data-h="objetivo"><div><b>Minha meta</b><span>${alvoHoje()?`De ${f(alvoHoje().p0,2)} para ${f(alvoHoje().alvo,2)} kg`:'Definir'}</span></div>${IC.vai}</button><button class="li" data-a="ir" data-h="medidas"><div><b>Medidas</b><span>${peso?`Peso usado nas calorias: ${f(peso,2)} kg`:'Registre seu peso para estimar as calorias'}</span></div>${IC.vai}</button></section><h2>Aparência</h2><div class="sg">${[['','Sistema'],['light','Claro'],['dark','Escuro']].map(([k,n])=>`<button data-a="tema" data-k="${k}" aria-pressed="${k===t}">${n}</button>`).join('')}</div>`,{pai:'mais'})};

/* tela do treino */
let modo='ex',cur=0,crono=0,end=0,tot=0;
const grupos=()=>{const g=[];D.ex.forEach((e,i)=>{if(i&&D.ex[i-1].link)g.at(-1).push(i);else g.push([i])});return g};
const pend=e=>e.sets.findIndex(s=>!s.ok);
const doGrupo=g=>{let b=-1,m=1e9;for(const i of g){const j=pend(D.ex[i]);if(j>=0&&j<m){m=j;b=i}}return b};
/* alterna as séries do par e só depois segue para o próximo grupo */
const prox=i=>{const G=grupos(),k=G.findIndex(g=>g.includes(i));for(let x=k;x<G.length;x++){const a=doGrupo(G[x]);if(a>=0)return a}return-1};
const posiciona=()=>{crono=0;end=0;cur=0;if(!D.ses||D.ses.rev){modo='fim';return}if(!rodando()){modo='pausa';return}if(D.ses.et==='e'){modo='est';return}modo='ex';let u=-1;D.ex.forEach((e,i)=>{if(e.sets.some(s=>s.ok))u=i});if(u>=0){const p=prox(u);if(p<0)modo='trans';else cur=p}if(modo==='ex'&&D.ses.fimD>Date.now()){modo='desc';end=D.ses.fimD;tot=D.ses.totD}};
/* sessão: só horários são salvos, então o tempo fica certo com a tela bloqueada ou o app fechado */
const rodando=()=>!!D?.ses&&D.ses.seg.length>0&&D.ses.seg.at(-1)[2]===null;
const para=()=>{const s=D.ses;if(rodando())s.seg.at(-1)[2]=Date.now();if(s.fimD>Date.now())s.resta=s.fimD-Date.now();delete s.fimD};
const abre=et=>{const s=D.ses;if(rodando())s.seg.at(-1)[2]=Date.now();s.et=et;delete s.rev;s.seg.push([et,Date.now(),null]);if(et==='m'&&s.resta)s.fimD=Date.now()+s.resta;else delete s.fimD;delete s.resta;keep()};
const dataD=()=>D.date||(D.ses?iso(new Date(D.ses.seg[0][1])):today());
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),campo=n=>f(n,2).replace(/\./g,'');
/* a carga e as repetições sugeridas vêm do texto de tip(), que não mudou */
const dica=e=>{const t=tip({...e,sets:e.n||e.sets.length},D.logId),h=(hist(e.id).all||[]).filter(x=>x.log!==D.logId&&(x.unit==='s')===(e.unit==='s')).at(-1);return{...t,last:h?.sets,alvo:j=>{const s=t.sets[Math.min(j,t.sets.length-1)];if(!t.b)return s;if(e.unit==='s')return{w:0,r:t.b.startsWith('Segure')?e.hi+5:s.r+5};return t.b.startsWith('Mesma')?{w:s.w,r:Math.max(s.r,Math.min(s.r+1,e.hi))}:s}}};
const topo=t=>{const s=D.ses&&!D.ses.rev,li=D.ex.length&&!D.logId&&modo!=='est'&&modo!=='pausa';return`<div class="hd"><div><button class="rd" data-a="sair" aria-label="Fechar e deixar o treino aberto">${IC.x}</button></div><div class="ct">${s&&modo!=='pausa'?`<b class="n" id="tot" role="timer" aria-label="Tempo total">${relogio(tempoSessao(D.ses,null,Date.now()))}</b>`:''}<span>${t}</span></div><div>${s&&modo!=='pausa'?`<button class="rd" data-a="pausar" aria-label="Pausar">${IC.pausa}</button>`:''}${li?`<button class="rd" data-a="lista" aria-label="Lista de exercícios">${IC.lista}</button>`:''}</div></div>${D.ex.length&&!D.logId&&modo!=='est'?`<div class="seg" aria-hidden="true">${D.ex.map((e,j)=>`<i class="${e.link&&j<D.ex.length-1?'lk':''}" style="--p:${e.sets.filter(s=>s.ok).length/e.sets.length*100}%"></i>`).join('')}</div>`:''}`};
const anel=(t,l)=>`<div class="ring"><svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="138" fill="none" stroke="var(--track)" stroke-width="18"/><circle id="arc" cx="150" cy="150" r="138" fill="none" stroke="var(--tempo)" stroke-width="18" stroke-linecap="round" pathLength="100" stroke-dasharray="0 200" transform="rotate(-90 150 150)"/></svg><div><div class="n" id="rt" role="timer">${t}</div><span>${l}</span></div></div>`;
const passo=(k,v,u,a)=>`<div class="st"><button data-a="passo" data-k="${k}" data-d="-1" aria-label="Diminuir ${a}">${IC.menos}</button><label class="n"><input id="p${k}" data-p="${k}" inputmode="${k==='w'?'decimal':'numeric'}" autocomplete="off" aria-label="${a}" placeholder="–" value="${esc(v)}" style="width:${larg(v)}"><small>${u}</small></label><button data-a="passo" data-k="${k}" data-d="1" aria-label="Aumentar ${a}">${IC.mais}</button></div>`;
const larg=v=>{const t=String(v);return Math.max(1,t.replace(/[.,]/g,'').length+(/[.,]/.test(t)?.5:0))+.15+'ch'};
const tm=et=>tempoSessao(D.ses,et,Date.now());
const vPausa=()=>`<div class="tre">${topo(esc(D.planName))}${anel(relogio(tm()),'Em pausa').replace('id="arc"','id="arc" opacity="0"')}${D.ex.length?`<section class="card tres"><div><span>Musculação</span><p class="n">${relogio(tm('m'))}</p></div><div><span>Esteira</span><p class="n">${relogio(tm('e'))}</p></div></section>`:''}<div class="b2"><button data-a="finalizar">Finalizar</button><button class="p" data-a="retomar">Continuar</button></div></div>`;
const vEst=()=>`<div class="tre">${topo('Esteira')}${anel(relogio(tm('e')),'Tempo de esteira')}<div class="card ed"><div class="st"><button data-a="km" data-d="-1" aria-label="Diminuir distância">${IC.menos}</button><label class="n est"><input id="km" data-d="km" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Distância em km" value="${esc(D.km)}" style="width:${larg(D.km||0)}"><small>km</small></label><button data-a="km" data-d="1" aria-label="Aumentar distância">${IC.mais}</button></div></div>${D.ex.length?'<button class="bt sec" data-a="musc2">Voltar à musculação</button>':''}<button class="bt forte pe" data-a="finalizar">Finalizar</button></div>`;
const vTrans=()=>`<div class="tre">${topo('Musculação')}<div class="cena tn"><h1>Musculação concluída</h1><section class="card tres"><div><span>Séries</span><p class="n">${nn(D.ex.reduce((s,e)=>s+e.sets.filter(x=>x.ok).length,0))}</p></div><div><span>Volume</span><p class="n forca">${nn(volD())}<small>kg</small></p></div></section></div><button class="bt est" data-a="esteira">Iniciar esteira</button><button class="bt sec pe" data-a="finalizar">Finalizar</button></div>`;
const volD=()=>vol({ex:D.ex.map(e=>({...e,sets:e.sets.filter(s=>s.ok).map(s=>({w:s.w||0,r:s.r||0}))}))});
const vTreino=()=>{if(modo==='fim')return vFim();if(modo==='pausa')return vPausa();if(modo==='est')return vEst();if(modo==='trans')return vTrans();const e=D.ex[cur],p0=pend(e),j=p0<0?e.sets.length-1:p0,s=e.sets[j],d=dica(e),al=d.alvo(j);
  if(modo==='desc')return`<div class="tre">${topo(`${cur+1} de ${D.ex.length}`)}${anel('','Descanso')}<div class="card dep">${av(e)}<div><span>A seguir, série ${j+1} de ${e.sets.length}</span><b>${esc(e.name)}</b><div class="n">${s.w==null&&e.unit!=='s'?`${e.lo} a ${e.hi} rep`:e.unit==='s'?f(al.r)+' s':sv(e,s)}</div></div></div><div class="b2"><button data-a="r15">+15 s</button><button class="p" data-a="rx">Pular</button></div></div>`;
  const m=musculo(e),seg=e.unit==='s';let nx=-1;if(p0>=0){s.ok=true;nx=prox(cur);s.ok=false}else nx=prox(cur);
  const last=d.last?.[Math.min(j,d.last.length-1)],dep=nx<0?{t:'Por último',n:'Finalizar',a:''}:nx===cur?{t:'A seguir',n:'Série '+(j+2),a:av(e)}:{t:'A seguir',n:esc(D.ex[nx].name),a:av(D.ex[nx])};
  return`<div class="tre">${topo(`${cur+1} de ${D.ex.length}`)}<div class="cena">${seg?anel(mmss(0),`de ${f(al.r)} s`):`<div class="fig"><div class="c">${corpo(m?[m]:[],m?MUSC[m][0]:0)}</div><div class="z av">${m?foco(m):corpo([],0)}</div></div>`}
  <h1 class="nm">${esc(e.name)}</h1><button class="ser" data-a="series" data-i="${cur}" aria-label="Ver e editar as séries">${e.sets.length<7?e.sets.map((x,i)=>x.ok?anilha('forca','','bg'):vazio(i===j)).join(''):''}<span>${p0<0?'Séries feitas':`Série ${j+1} de ${e.sets.length}`}${e.leg?' · por lado':''}</span>${IC.vai}</button>
  <div class="cmp"><div><span>Última vez</span><b class="n">${last?sv(e,last):'–'}</b></div><button class="s" data-a="porque" aria-label="Entender a sugestão"><span>${d.b?'Sugestão de hoje':'Primeira vez'}${IC.info}</span><b class="n">${al.w==null?`${e.lo} a ${e.hi} rep`:sv(e,al)}</b></button></div>
  ${seg?'':`<div class="card ed">${passo('w',s.w==null?'':campo(s.w),'kg','carga')}${passo('r',campo(s.r),'rep','repetições')}</div>`}</div>
  <div class="ft">${cur?`<button class="rd bk" data-a="ant" aria-label="Exercício anterior">${IC.volta}</button>`:'<i></i>'}<button class="ok" id="ok" data-a="ok" aria-label="${seg&&p0>=0?'Iniciar cronômetro':'Concluir série'}">${seg&&p0>=0?IC.play:IC.ok}</button><div class="nx">${dep.a}<div><span>${dep.t}</span><b>${dep.n}</b></div></div></div></div>`};
const cg=(k,t,u,c='')=>`<label>${t}<span class="n ${c}"><input id="${k}" data-d="${k}" inputmode="decimal" autocomplete="off" placeholder="–" value="${esc(D[k]||'')}" style="width:${larg(D[k]||0)}"><small>${u}</small></span></label>`;
const vFim=()=>{const k=D.ex.reduce((s,e)=>s+e.sets.filter(x=>x.ok).length,0),t=D.ex.reduce((s,e)=>s+e.sets.length,0),v=volD();
  return`<div class="tre fim">${topo(D.logId?'Corrigir treino':D.ses?'Finalizar':'Sem cronômetro')}<div class="cena"><h1>${esc(D.planName)}</h1>${D.ex.length?`<section class="card tres"><div><span>Séries</span><p class="n">${k}<small>de ${t}</small></p></div><div><span>Volume</span><p class="n forca">${f(v,0)}<small>kg</small></p></div></section>`:''}
  <section class="card dois">${D.ex.length?cg('minMusc','Musculação','min'):''}${cg('min','Esteira','min')}${cg('km','Distância','km','est')}${cg('peso','Seu peso','kg')}</section>
  ${!D.peso&&peso&&D.logId?`<button class="bt sec" data-a="usapeso">Usar meu peso atual, ${f(peso)} kg</button>`:''}
  ${D.ex.length?`<h2 class="h3">Ritmo da musculação</h2><div class="sg">${[['normal','Normal'],['intenso','Intenso']].map(([k,n])=>`<button data-a="ritmo" data-k="${k}" aria-pressed="${(D.ritmo||'normal')===k}">${n}</button>`).join('')}</div>`:''}
  ${D.ex.length?`<section class="card lst">${D.ex.map((e,i)=>{const o=e.sets.filter(s=>s.ok);return`<button class="li" data-a="series" data-i="${i}">${av(e)}<div><b>${esc(e.name)}</b><span>${o.length?o.map(s=>sv(e,s)).join(', '):'Não feito'}</span></div>${IC.vai}</button>`}).join('')}</section>`:''}
  <section class="card"><label class="fl">Data<input id="date" data-d="date" type="date" value="${esc(dataD())}"></label><label class="fl">Observação<input id="note" data-d="note" value="${esc(D.note)}" autocomplete="off"></label></section>
  ${D.ses?'<button class="bt sec" data-a="retomar">Voltar ao treino</button>':''}${started()?'<button class="bt sec" data-a="drop">Descartar</button>':''}</div><button class="bt forte pe" data-a="save">${D.logId?'Salvar correção':'Salvar treino'}</button></div>`};
const fSeries=i=>{const e=D.ex[i];return`<h2>${esc(e.name)}</h2><section class="card">${e.sets.map((s,j)=>`<div class="set ${e.unit==='s'?'s1':''} ${s.ok?'ok':''}" data-i="${i}" data-j="${j}"><b class="n">${j+1}</b>${e.unit==='s'?'':`<label><input id="w${i}-${j}" data-k="w" inputmode="decimal" autocomplete="off" value="${esc(campo(s.w))}" aria-label="Carga da série ${j+1}"><span>kg</span></label>`}<label><input id="r${i}-${j}" data-k="r" inputmode="numeric" autocomplete="off" value="${esc(campo(s.r))}" aria-label="${e.unit==='s'?'Segundos':'Repetições'} da série ${j+1}"><span>${e.unit==='s'?'s':'rep'}</span></label><button data-a="tog" aria-pressed="${!!s.ok}" aria-label="Série ${j+1} feita">${IC.ok}</button></div>`).join('')}</section>
  <div class="b2"><button data-a="del" data-i="${i}" ${e.sets.length>1?'':'disabled'}>Tirar série</button><button data-a="add" data-i="${i}">Mais uma</button></div>`};
const fLista=()=>`<h2>Exercícios</h2>${grupos().map((g,k)=>`<section class="card gp"><div>${g.map(i=>{const e=D.ex[i],o=e.sets.filter(s=>s.ok).length;return`<button class="li" data-a="pula" data-i="${i}" ${i===cur&&modo!=='fim'?'aria-current="true"':''}>${av(e)}<div><b>${esc(e.name)}</b><span>${o} de ${nser(e.sets.length)}</span></div></button>`}).join('')}</div>${k?`<button class="ib" data-a="antes" data-i="${k}" aria-label="Fazer antes">${IC.sobe}</button>`:''}</section>`).join('')}${D.ses?`<div class="b2"><button data-a="esteira">Iniciar esteira</button><button class="p" data-a="finalizar">Finalizar</button></div>`:`<button class="bt sec" data-a="irfim">Tempos e finalizar</button>`}`;

/* metas, medalhas e pontos: jogo() recalcula tudo do histórico; aqui só guarda o resultado enquanto nada muda */
let Jm=null;const J=()=>{const h=today();if(!Jm||Jm.l!==logs||Jm.m!==metas||Jm.a!==agenda||Jm.f!==folgas||Jm.h!==h||Jm.d!==medidas||Jm.c!==corpoM)Jm={l:logs,m:metas,a:agenda,f:folgas,h,d:medidas,c:corpoM,r:jogo({logs,metas,agenda,folgas,hoje:h,medidas,corpo:corpoM})};return Jm.r};
const ve=o=>cfg({vistos:{...vistos,...o}}),ganhas=()=>J().medalhas.filter(m=>m.ok),naoVistas=()=>ganhas().filter(m=>!vistos.med.includes(m.id)),veMed=()=>{if(naoVistas().length)ve({med:ganhas().map(m=>m.id)})};
const pb=(p,c,de=0)=>`<span class="pb ${c}"><i data-de="${de*100}" data-p="${p*100}" style="width:${p*100}%"></i></span>`;
/* três anilhas, da maior para a menor */
const aneisSvg=(A,de)=>`<svg class="an" viewBox="0 0 150 150" aria-hidden="true">${A.it.map((x,i)=>{const r=[64,46,28][i],d=(de?de.it[i].p:0)*100,p=x.p*100,on=A.desc||x.meta!=null;return`<g class="a${i}"><circle cx="75" cy="75" r="${r}" fill="none" stroke="var(--${x.cor})" stroke-width="15" opacity="${on?.2:.09}"/>${p?`<circle class="arc" data-de="${d}" data-p="${p}" cx="75" cy="75" r="${r}" fill="none" stroke="var(--${x.cor})" stroke-width="15" stroke-linecap="round" pathLength="100" stroke-dasharray="${p} 200" transform="rotate(-90 75 75)"/>`:''}<circle cx="75" cy="75" r="${r-3.5}" fill="none" stroke="#0003" stroke-width="1.500"/></g>`}).join('')}<circle cx="75" cy="75" r="15" fill="none" stroke="var(--track)" stroke-width="3"/></svg>`;
const aneisLista=A=>`<div class="al">${A.it.map(x=>`<div><span>${x.nome}</span><p class="n ${x.cor}">${x.id==='kcal'&&x.v>0?'≈ ':''}${nn(x.v,x.d)}<small>${x.meta!=null?`de ${f(x.meta,x.d)} ${x.un}`:x.un}</small></p></div>`).join('')}</div>`;
const aneisHoje=()=>aneisDia(logs,metas,agenda,today(),hoje().t,peso);
const cartaoAneis=()=>{const A=aneisHoje();return`<button class="card anc" data-a="ir" data-h="metas" aria-label="Anéis do dia: ${A.it.map(x=>`${x.nome} ${f(x.v,x.d)}${x.meta!=null?' de '+f(x.meta,x.d):''}`).join(', ')}. Abrir metas">${aneisSvg(A)}${aneisLista(A)}${A.desc?'<p class="ap">Descanso. Dia cumprido.</p>':A.fechado?'<p class="ap">Dia cumprido.</p>':!peso?'<p class="ap mut">Registre seu peso para ter a meta de calorias.</p>':''}</button>`};
/* anima barras e anéis do valor anterior até o atual */
const gira=root=>{for(const el of root.querySelectorAll('[data-de]')){const a=+el.dataset.de,b=+el.dataset.p;if(a!==b)anima(el,el.tagName==='circle'?[{strokeDasharray:a+' 200'},{strokeDasharray:b+' 200'}]:[{width:a+'%'},{width:b+'%'}],900)}};
const comemora=root=>{const s=root.querySelector('.an');if(s&&!calmo())setTimeout(()=>s.classList.add('fechou'),850)};
const comemoraHoje=()=>{const A=aneisHoje();if(A.desc||!A.fechado||vistos.aneis===today())return;comemora(tela);const t=tela;setTimeout(()=>{if(tela===t&&vistos.aneis!==today())ve({aneis:today()})},2400)};

const nsem=n=>n===1?'1 semana':n+' semanas',NOMET={fe:'full body e esteira',f:'full body',e:'esteira'};
/* sempre o próximo passo possível, nunca o que ficou para trás */
const passoSemana=()=>{const s=J().semana,hj=today();if(s.ok)return'Semana cumprida.';if(s.folga)return'Semana protegida. Sua sequência está guardada.';
  for(let k=hj;k<=mais(s.k,6);k=mais(k,1)){const t=k===hj?hoje().t:tipoAgenda(k);if(t==='d'||tipoAgenda(k)==='d'||k===hj&&logs.some(l=>l.date===k))continue;return`Próximo passo: ${NOMET[t]} ${k===hj?'hoje':k===mais(hj,1)?'amanhã':dia(k,{weekday:'long'}).replace('-feira','')}.`}
  const n=[0,1,2,3,4,5,6].map(i=>mais(s.k,7+i)).find(k=>tipoAgenda(k)!=='d');return n?`Próximo passo: ${NOMET[tipoAgenda(n)]} ${n===mais(hj,1)?'amanhã':dia(n,{weekday:'long'}).replace('-feira','')}, em uma semana nova.`:''};
const barrasSem=s=>{const l=(t,v,m,c,u='',d=0)=>m?`<div class="bl"><span>${t}</span><b class="n">${f(v,d)}<small>de ${f(m,d)}${u}</small></b>${pb(Math.min(1,v/m),c)}</div>`:'';return l('Full body',s.fb,s.meta.fb,'forca')+l('Dias ativos',s.dias,s.meta.dias,'tempo')+l('Esteira',s.km,s.meta.km,'est',' km',1)};
const cartaoSemana=()=>{const j=J(),s=j.semana,p=s.sem?'':passoSemana();return`<button class="card smn" data-a="ir" data-h="metas"><div class="gh"><b>Metas da semana</b><span>${j.seq?nsem(j.seq)+' em sequência':''}</span></div>${s.sem?'<p class="mut">Metas da semana desligadas.</p>':barrasSem(s)}${p?`<p class="mut">${p}</p>`:''}</button>`};
const cartaoNovas=()=>{const n=naoVistas();return n.length?`<button class="card nv" data-a="irmed"><span class="nvs">${n.slice(0,3).map(medalha).join('')}</span><b>${n.length===1?'Medalha nova: '+n[0].nome:n.length+' medalhas novas'}</b>${IC.vai}</button>`:''};

/* medalhas e nível */
let novas=new Set();
const cartaoNivel=j=>`<section class="card nivel"><div class="gh"><b>Nível ${j.nivel.n}</b>${info('pontos','Como os pontos são contados')}</div><p class="t">${j.nivel.nome}</p>${pb(j.nivel.p,'ink')}<p class="mut">${f(j.total,0)} pontos${j.nivel.prox?`. Faltam ${f(j.nivel.prox-j.total,0)} para ${j.nivel.proxNome}.`:'. Você chegou ao último nível.'}</p></section>`;
const vMedalhas=()=>{const j=J();for(const m of naoVistas())novas.add(m.id);return cartaoNivel(j)+Object.entries(CATS).map(([c,t])=>{const M=j.medalhas.filter(m=>m.c===c);return`<div class="mh"><h2>${t}</h2><span>${M.filter(m=>m.ok).length} de ${M.length}</span></div><section class="mds">${M.map(m=>`<button data-a="med" data-id="${m.id}" class="${m.ok?'':'bq'}">${medalha(m)}<b>${m.nome}</b><span>${m.ok?novas.has(m.id)?'Nova':br(m.data):m.txt}</span></button>`).join('')}</section>`}).join('')};
const fMedalha=m=>`<div class="mg">${medalha(m)}<h2>${m.nome}</h2>${m.ok?`<p class="dt">${dia(m.data,{day:'numeric',month:'long',year:'numeric'})}</p><p>${esc(m.txt)}</p>${m.x?`<p>${m.x}</p>`:''}${m.vezes>1?`<p class="mut">Conquistada ${m.vezes} vezes.</p>`:''}`:`<p>${m.como}</p>${pb(m.p,'ink')}<p class="dt">${m.txt}</p>`}</div>`;

/* metas */
const linhaMeta=(t,id,b,s)=>`<button class="li" data-a="meta" data-t="${t}" data-id="${esc(id)}"><div><b>${b}</b><span>${s}</span></div>${IC.vai}</button>`;
const TIT={fe:'Full body e esteira',f:'Só full body',e:'Só esteira'};
const itensF=()=>{const m=new Map();for(const p of plans)for(const i of p.items)if(i.unit!=='s')m.set(i.id,i.name);return[...m].map(([id,name])=>({id,name}))};
const cartaoFolga=()=>{const S=J().semanas,s0=mon(today()),L=[mais(s0,-7),s0,mais(s0,7)].filter(k=>{const s=S.find(x=>x.k===k);return k>s0||s&&!s.ok||folgas.includes(k)});
  return`<section class="card lst">${L.map(k=>{const on=folgas.includes(k),us=!on&&folgas.some(x=>x.slice(0,7)===k.slice(0,7));return`<div class="li"><div><b>${k===s0?'Esta semana':k<s0?'Semana passada':'Próxima semana'}</b><span>${on?'Protegida':us?'A folga deste mês já foi usada':'De '+br(k)+' a '+br(mais(k,6))}</span></div>${us?'':`<button class="mb" data-a="folga" data-k="${k}">${on?'Desfazer':'Proteger'}</button>`}</div>`}).join('')}</section>`};
const cartaoDesafio=()=>{const d=J().desafio,u=d.tipo==='km'?' km':' dias ativos',nm=dia(today().slice(0,7)+'-01',{month:'long'}),px=day(today().slice(0,7)+'-28');px.setDate(35);
  if(d.off)return`<section class="card"><p class="mut">Sem desafio em ${nm}.</p><button class="bt sec mi" data-a="desafio" data-k="liga">Ligar desafio</button></section>`;
  if(d.espera)return`<section class="card"><p>Seu primeiro desafio começa em 1º de ${px.toLocaleDateString('pt-BR',{month:'long'})}.</p></section>`;
  if(d.aceitar)return`<section class="card"><p class="t">${f(d.alvo)}${u}</p><p class="mut">Sugestão para ${nm}. No ritmo das suas últimas 4 semanas, o mês daria ${f(d.med)}${u}.</p><div class="b2"><button class="mf" data-a="desafio" data-k="nao">Agora não</button><button class="p" data-a="desafio" data-k="sim">Aceitar</button></div><button class="lk2 w" data-a="meta" data-t="mes" data-id="">Escolher outro valor</button></section>`;
  return`<button class="card smn" data-a="meta" data-t="mes" data-id=""><div class="gh"><b>${f(d.alvo)}${u} em ${nm}</b><span>${d.ok?'Completo':''}</span></div><div class="bl"><span>Até agora</span><b class="n">${f(d.v)}<small>de ${f(d.alvo)}</small></b>${pb(Math.min(1,d.v/d.alvo),d.tipo==='km'?'est':'tempo')}</div></button>`};
const vMetas=()=>{const j=J(),s=j.semana,v=versao(metas,agenda,today()),tp=['fe','f','e'].filter(t=>v.ag.includes(t)),M=marcas(logs,metas,itensF());
  const res=t=>{const m=metaDia(metas,agenda,today(),t,peso);return[m.kcal?'≈ '+f(m.kcal,0)+' kcal':'',m.min?f(m.min,0)+' min':'',m.km?f(m.km,2)+' km':''].filter(Boolean).join(' · ')||'Desligadas'};
  return pagina('Metas',`<h2>Semana</h2><button class="card smn" data-a="meta" data-t="sem" data-id="">${s.sem?'<p class="mut">Metas da semana desligadas. Toque para ligar.</p>':barrasSem(s)+`<p class="mut">${passoSemana()}</p>`}</button>
  <div class="hh"><h2>Sequência</h2>${info('seq','Como a sequência é contada')}</div><section class="card sqc"><div><p class="n">${nn(j.seq)}</p><span>${j.seq===1?'semana cumprida':'semanas cumpridas'} em sequência${j.melhor>j.seq?`. Sua maior foi de ${j.melhor}.`:''}</span></div><div class="sqs" aria-hidden="true">${j.semanas.slice(-8).map(x=>`<i class="${x.ok?'ok':x.folga?'fg':x.atual?'at':''}"></i>`).join('')}</div></section>${cartaoFolga()}
  <div class="hh"><h2>Desafio do mês</h2>${info('desafio','Como o desafio é calculado')}</div>${cartaoDesafio()}
  <div class="hh"><h2>Anéis do dia</h2>${info('aneis','Como os anéis funcionam')}</div><section class="card lst">${tp.map(t=>linhaMeta(t,'',TIT[t],res(t))).join('')}</section>
  <div class="hh"><h2>Próximas cargas</h2>${info('marca','Como as próximas cargas são definidas')}</div>${M.length?`<section class="card lst">${M.map(m=>`<button class="li mc" data-a="meta" data-t="ex" data-id="${esc(m.id)}">${av(m)}<div><b>${esc(m.name)}</b>${m.off?'<span>Desligada</span>':`${pb(m.p,'forca')}<span>${m.ok?`Você chegou a ${f(m.alvo,2)} kg. Toque para escolher a próxima.`:`${f(m.mx,2)} de ${f(m.alvo,2)} kg`}</span>`}</div>${IC.vai}</button>`).join('')}</section>`:'<section class="card"><p class="mut">As próximas cargas aparecem depois do primeiro treino de força.</p></section>'}`,{pai:'resumo'})};
/* painel de edição: cada meta tem valor e chave de ligar */
const cm=(k,t,v,on,ph='')=>`<div class="ml"><label class="fl">${t}<input data-mk="${k}" inputmode="decimal" autocomplete="off" placeholder="${ph}" value="${v?campo(v):''}"></label><label class="ck"><input type="checkbox" data-ml="${k}" aria-label="${t}: ligada" ${on?'checked':''}></label></div>`;
const fMeta=(t,id)=>{const v=versao(metas,agenda,today());let h,c,p='';
  if(t==='sem'){h='Metas da semana';const s=v.sem;c=cm('fb','Full body (dias)',s.fb||SEM_PADRAO.fb,s.fb)+cm('dias','Dias ativos',s.dias||SEM_PADRAO.dias,s.dias)+cm('km','Esteira (km)',s.km||SEM_PADRAO.km,s.km);p='A mudança vale a partir desta semana. As anteriores ficam como estavam.'}
  else if(t==='mes'){const d=J().desafio;h='Desafio do mês';c=cm('alvo',d.tipo==='km'?'Esteira (km)':'Dias ativos',d.alvo,true);p='Um valor perto do que você já faz costuma funcionar melhor.'}
  else if(t==='ex'){const m=marcas(logs,metas,itensF()).find(x=>x.id===id);h=esc(m.name);c=cm('alvo','Próxima carga (kg)',m.off||m.ok?m.prox:m.alvo,true);p=`Sua maior carga até agora é ${f(m.mx,2)} kg.`}
  else{const m=v.dia[t],g=metaDia(metas,agenda,today(),t,peso),a=kcalPrevista(t,m,v.dia,peso);h=TIT[t];c=cm('min','Minutos',m.min||DIA_PADRAO[t].min,m.min)+cm('km','Esteira (km)',m.km||DIA_PADRAO[t].km||DIA_PADRAO.fe.km,m.km)+cm('kcal','Calorias (kcal)',g.auto?0:m.kcal,m.kcal!==null,a?f(a,0)+', automática':'automática');p='Deixe as calorias em branco para o app calcular com seu peso e os minutos previstos.'}
  return`<h2>${h}</h2><section class="card">${c}</section><p class="tx mut mp">${p}</p><button class="bt forte" data-a="salvam" data-t="${t}" data-id="${esc(id)}">Salvar</button>`};

/* fim do treino: cenas em sequência. Toque avança, "Pular" vai direto para o resumo completo */
let FE=null,FT=0;
const montaFesta=l=>{const sem=logs.filter(x=>x.id!==l.id),t=l.date===today()?hoje().t:tipoAgendaEm(l.date),a=jogo({logs:sem,metas,agenda,folgas,hoje:today()}),d=J(),nv=naoVistas(),desc=tipoAgendaEm(l.date)==='d',rec=d.rec.get(l.id)||[];
  FE={l,a,d,nv,rec,desc,i:0,A0:aneisDia(sem,metas,agenda,l.date,t,peso),A1:aneisDia(logs,metas,agenda,l.date,t,peso)};FE.c=['aneis','resumo',...(rec.length?['rec']:[]),...(nv.length?['med']:[]),'pts'];
  for(const m of nv)novas.add(m.id);const an=FE.A1.fechado&&!FE.A1.desc&&l.date===today();if(nv.length||an)ve({med:ganhas().map(m=>m.id),...(an?{aneis:today()}:{})})};
const CENA={
  aneis:({A1,A0,l,desc})=>`<p class="dt">${l.date===today()?'Hoje':dia(l.date,{weekday:'long',day:'numeric',month:'long'})}</p><h1>${A1.desc?'Descanso':A1.fechado?'Dia cumprido':'Seu dia até aqui'}</h1><div class="ag2">${aneisSvg(A1,A0)}${aneisLista(A1)}</div>${desc?'<p class="mut">O dia já contava como cumprido. Este treino fica no histórico e não soma pontos.</p>':''}`,
  resumo:({l})=>{const g=gasto(l).todo;return`<h1>${esc(l.planName)}</h1><section class="card tres q">${minutos(l)&&!semTempo(l)?dado('Tempo',minutos(l),'min'):''}${g?dado('Calorias',g.tot,'kcal','cal',0,'≈ '):''}${l.ex.length?dado('Volume',vol(l),'kg','forca')+dado('Séries',feitas(l)):''}${l.km>0?dado('Esteira',l.km,'km','est',2):''}</section>`},
  rec:({rec})=>`<h1>${rec.length===1?'Recorde':rec.length+' recordes'}</h1><section class="card lst">${rec.map(r=>`<div class="li">${av(r)}<div><b>${esc(r.name)}</b><span>${f(r.antes)} → ${f(r.v)} ${r.u}</span></div><p class="n">${sinal((r.v/r.antes-1)*100)}<small>%</small></p></div>`).join('')}</section>${rec.some(r=>r.u==='kg')?'<p class="mut">Em kg, o valor é a força estimada.</p>':''}`,
  med:({nv})=>`<h1>${nv.length===1?'Medalha nova':nv.length+' medalhas novas'}</h1><div class="mds ${nv.length===1?'uma':''}">${nv.map(m=>`<div>${medalha(m)}<b>${m.nome}</b>${nv.length===1?`<span>${esc(m.txt)}</span>`:''}</div>`).join('')}</div>`,
  pts:({a,d,desc})=>{const g=k=>d.pontos[k]-a.pontos[k],t=d.total-a.total,ln=(n,x)=>x>0?`<div class="li"><div><b>${n}</b></div><p class="n">+${x}</p></div>`:'',sobe=d.nivel.n>a.nivel.n;
    return`<h1>${t>0?`+${nn(t)} pontos`:'Treino guardado'}</h1>${t>0?`<section class="card lst">${ln('Treino da agenda',g('treino'))}${ln('Recordes',g('recorde'))}${ln('Semana cumprida',g('semana'))}</section>`:`<p class="mut">${desc?'Treinos em dia de descanso não somam pontos.':'Os pontos deste dia já estavam contados.'}</p>`}<section class="card nivel"><div class="gh"><b>${sobe?'Nível novo':'Nível '+d.nivel.n}</b></div><p class="t">${d.nivel.nome}</p>${pb(d.nivel.p,'ink',sobe?0:Math.min(a.nivel.p,d.nivel.p))}<p class="mut">${d.nivel.prox?`Faltam ${f(d.nivel.prox-d.total,0)} para ${d.nivel.proxNome}.`:f(d.total,0)+' pontos.'}</p></section>`}};
const vFesta=()=>`<div class="tre fes" data-a="fprox"><div class="fst"><div class="seg" aria-hidden="true">${FE.c.map((_,i)=>`<i style="--p:${i<=FE.i?100:0}%"></i>`).join('')}</div><button data-a="fpula">Pular</button></div><div class="cena" aria-live="polite">${CENA[FE.c[FE.i]](FE)}</div><button class="bt forte pe" data-a="fprox">Continuar</button></div>`;
/* avança sozinha, menos na última cena e com movimento reduzido */
const ritmoFesta=()=>{clearTimeout(FT);gira(tela);if(FE.c[FE.i]==='aneis'&&FE.A1.fechado&&!FE.A1.desc&&!FE.A0.fechado)comemora(tela);if(FE.i<FE.c.length-1&&!calmo())FT=setTimeout(()=>{if(rota==='festa'&&FE)act.fprox()},FE.c[FE.i]==='med'?5000:3800)};

/* painel que sobe de baixo */
let aoFechar=null;
const moveMsg=()=>{const d=$('dlg').open?$('dlg'):$('sheet').open?$('sheet'):document.body;if($('msg').parentNode!==d)d.append($('msg'))};
const folha=(h,fim)=>{const d=$('sheet');$('fc').innerHTML=h;if(fim!==undefined)aoFechar=fim;if(!d.open){d.showModal();$('fh').focus({preventScroll:true});d.scrollTop=0;conta(d);anima(d,[{transform:'translateY(100%)'},{transform:'none'}])}};
const fecha=async()=>{const d=$('sheet');if(!d.open||d.dataset.sai)return;d.dataset.sai=1;await anima(d,[{transform:'none'},{transform:'translateY(100%)'}],240);delete d.dataset.sai;if(d.open)d.close();fechou()};
/* o evento close pode chegar depois de outro painel já ter aberto: só vale com o painel fechado */
const fechou=()=>{if($('sheet').open)return;const g=aoFechar;aoFechar=null;moveMsg();g?.()};
$('sheet').addEventListener('close',()=>fechou());
$('sheet').addEventListener('cancel',e=>{e.preventDefault();fecha()});
$('sheet').addEventListener('click',e=>{if(e.target===$('sheet')&&e.clientY<$('sheet').getBoundingClientRect().top)fecha()});
let mt=0;const say=t=>{clearTimeout(mt);moveMsg();$('msg').hidden=!t;$('msg').textContent=t||'';if(t){anima($('msg'),[{transform:'translateY(-20px)',opacity:0},{transform:'none',opacity:1}],260);mt=setTimeout(()=>{$('msg').hidden=true},6000)}};
const write=fn=>{const p=q.then(fn);q=p.catch(()=>{});return p};
const ask=(t,y='Confirmar')=>new Promise(r=>{$('dq').textContent=t;$('dy').textContent=y;const d=$('dlg');const sai=v=>{if(d.open)d.close();moveMsg();r(v)};$('dy').onclick=()=>sai(true);$('dn').onclick=()=>sai(false);d.oncancel=e=>{e.preventDefault();sai(false)};d.showModal();anima(d,[{transform:'scale(1.08)',opacity:0},{transform:'none',opacity:1}],220)});

/* navegação */
const NIVEL={resumo:0,treinar:0,calendario:0,evolucao:0,mais:0,fichas:1,dados:1,ajustes:1,ficha:2,agenda:2,objetivo:2,medidas:2,metas:1,treino:3,festa:3,final:3},ABA={fichas:'mais',dados:'mais',ajustes:'mais',ficha:'mais',agenda:'mais',metas:'resumo'};
const VIEW={resumo:vResumo,treinar:vTreinar,calendario:vCal,evolucao:vEvo,mais:vMais,fichas:vFichas,ficha:vFicha,dados:vDados,ajustes:vAjustes,objetivo:vObjetivo,medidas:vMedidas,treino:vTreino,agenda:vAgenda,final:vFinal,metas:vMetas,festa:vFesta};
let rota=null,pilha=[],tela=null,depois=null;
const valida=h=>{if(!(h in NIVEL))h='resumo';if(h==='ficha'&&!E)h='fichas';if(h==='treino'&&!D||h==='festa'&&!FE||h==='final'&&!logs.some(l=>l.id===FL))h='resumo';return h};
const abas=()=>{const a=rota==='objetivo'||rota==='medidas'?({resumo:'resumo',evolucao:'evolucao'})[pilha.at(-2)]||'mais':ABA[rota]||rota;for(const b of document.querySelectorAll('.tab a'))b.getAttribute('href')==='#'+a?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')};
const pos=()=>{abas();if(rota==='evolucao'){graficos();if(aba==='medalhas')setTimeout(veMed,0)}if(rota==='ficha')$('names').innerHTML=[...new Set(ids().values())].map(n=>`<option value="${esc(n)}">`).join('');tick()};
const draw=()=>{if(!tela)return;const y=tela.scrollTop,c=tela.querySelector('.cena')?.scrollTop;tela.innerHTML=VIEW[rota]();tela.scrollTop=y;const n=tela.querySelector('.cena');if(n&&c)n.scrollTop=c;rolou(tela);pos()};
const mostra=async h=>{const de=rota,velha=tela;rota=h;OB=null;if($('sheet').open){aoFechar=null;$('sheet').close();moveMsg()}
  tela=document.createElement('section');tela.className='tela '+(NIVEL[h]===3?'cheia':'');tela.innerHTML=VIEW[h]();
  if(velha){velha.inert=true;for(const x of velha.querySelectorAll('[id]'))x.removeAttribute('id')}
  $('app').append(tela);$('nav').inert=NIVEL[h]===3;pos();conta(tela);if(h==='festa')ritmoFesta();else gira(tela);if(h==='resumo')comemoraHoje();if(h!=='evolucao')novas.clear();
  if(velha){const a=NIVEL[de],b=NIVEL[h],K=x=>[{transform:x},{transform:'none'}],S=x=>[{transform:'none'},{transform:x}];
    if(b===3)await anima(tela,K('translateY(100%)'),420);
    else if(a===3){velha.style.zIndex=12;await anima(velha,S('translateY(100%)'),360)}
    else if(b>a){anima(velha,S('translateX(-28%)'));await anima(tela,K('translateX(100%)'))}
    else if(b<a){velha.style.zIndex=2;anima(tela,K('translateX(-28%)'));await anima(velha,S('translateX(100%)'))}
    else await anima(tela,[{opacity:0},{opacity:1}],180);
    velha.remove()}
  const g=depois;depois=null;if(rota===h)g?.()};
const vai=()=>{const h=valida(location.hash.slice(1));if(location.hash!=='#'+h)history.replaceState(null,'','#'+h);if(pilha.at(-2)===h)pilha.pop();else if(pilha.at(-1)!==h)pilha.push(h);if(h!==rota)mostra(h);else draw()};
const go=t=>{if(t===rota){draw();return}if(pilha.at(-2)===t)history.back();else location.hash=t};
addEventListener('hashchange',vai);
const substitui=h=>{pilha[pilha.length-1]=h;history.replaceState(null,'','#'+h);mostra(h)};
let diaV=today();document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(diaV!==today()){diaV=today();sync()}tick()});
const rolou=t=>{t.querySelector('.top')?.classList.toggle('on',t.scrollTop>44)};
document.addEventListener('scroll',e=>{if(e.target.classList?.contains('tela'))rolou(e.target)},{capture:true,passive:true});
new ResizeObserver(()=>{if(rota==='evolucao')graficos()}).observe($('app'));
/* troca de exercício dentro do treino */
const passa=(d=1)=>{draw();const c=tela.querySelector('.cena,.ring');if(c)anima(c,[{transform:`translateX(${d*60}px)`,opacity:0},{transform:'none',opacity:1}],300)};
/* dados que chegam: não redesenha por cima do que está sendo digitado */
const sync=()=>{if(!tela||NIVEL[rota]===3||rota==='ficha'||$('sheet').open)return;if(tela.contains(document.activeElement)&&/INPUT|SELECT/.test(document.activeElement.tagName))return;draw()};

/* relógio do descanso e da prancha */
const tick=()=>{if(D?.ses&&tela){const t=tela.querySelector('#tot');if(t)t.textContent=relogio(tm())}if(rota!=='treino'||!D)return;const a=$('arc'),t=$('rt');if(!a||!t)return;if(modo==='pausa')return;if(modo==='est'){const s=tm('e');t.textContent=relogio(s);a.setAttribute('stroke-dasharray',s%6e4/600+' 200');return}
  if(modo==='desc'){const r=(end-Date.now())/1000;if(r<=0){act.rx();navigator.vibrate?.(200);return}t.textContent=mmss(Math.ceil(r));a.setAttribute('stroke-dasharray',r/tot*100+' 200')}
  else if(crono){const s=(Date.now()-crono)/1000;t.textContent=mmss(Math.floor(s));a.setAttribute('stroke-dasharray',Math.min(100,s/crono_alvo()*100)+' 200')}};
const crono_alvo=()=>{const e=D.ex[cur];return Math.max(1,dica(e).alvo(Math.max(0,pend(e))).r)};
setInterval(tick,250);

const INFO={aneis:['Anéis do dia','A meta segue o tipo do dia na agenda. A de calorias usa a mesma fórmula do app, com seu peso, a musculação em ritmo normal e a esteira no ritmo da meta de "só esteira".<br><br>Dia de descanso já conta como cumprido. Passar da meta não rende nada a mais.'],
  seq:['Sequência','Conta semanas cumpridas, não dias seguidos. Descanso nunca quebra a sequência, e a semana em andamento só entra quando for cumprida.<br><br>Você pode proteger uma semana por mês, para doença ou viagem. Ela não soma, mas mantém a sequência. O mês é o da segunda-feira da semana.'],
  desafio:['Desafio do mês','Parte da média das suas últimas 4 semanas completas, com 5% a mais, e só vale depois que você aceita. Com menos de 4 semanas de dados, usa o que sua agenda já prevê.'],
  marca:['Próximas cargas','A primeira é sua carga inicial mais duas subidas do exercício. Quando você chega nela, o app sugere a próxima e espera sua escolha.'],
  pontos:['Pontos','100 por dia de treino da agenda, 50 por recorde (até 2 por treino) e 200 por semana cumprida.<br><br>Treino em dia de descanso fica no histórico, mas não soma pontos nem conta para metas e medalhas. Tudo é recalculado se você corrigir ou apagar um treino.'],kcal:['Calorias','É uma estimativa: MET × peso × horas. O MET diz quantas vezes o esforço gasta mais que o repouso. Na musculação conta o tempo ativo, com os descansos e sem as pausas. Na esteira, o MET vem da velocidade média.<br><br>O <b>extra</b> desconta o repouso. É o número certo para comparar com seu déficit, porque o gasto basal já conta o repouso.<br><br>A faixa mostra 20% para menos e para mais.'],peso:['Peso e calorias','As calorias usam o peso da sua última medida. Cada treino guarda o peso usado nele, então uma medida nova não altera os treinos antigos. Tudo fica só neste aparelho e no seu backup.'],corpo:['Previsão','A data segue a tendência do peso nas últimas 4 semanas e muda conforme você registra.<br><br>Massa gorda é o peso vezes o percentual de gordura. Massa magra é o restante. O peso previsto divide a massa magra atual por 1 menos a gordura-alvo e supõe manter o músculo.'],sem:['Comparação','De segunda até hoje, contra os mesmos dias da semana anterior. O traço aparece quando falta dado em uma das duas semanas.'],tend:['Tendências','Força é a média do ganho em cada exercício, do primeiro ao último registro. Os outros comparam os últimos 7 dias com os 7 anteriores. A seta aparece com pelo menos 2 semanas de dados; antes disso, o cartão mostra o total de 7 dias. Parcial quer dizer que algum treino está sem tempo, peso ou km.'],forca:['Força estimada','É a carga máxima para 1 repetição, calculada por carga × (1 + repetições ÷ 30). Serve para comparar treinos com cargas e repetições diferentes. Não é uma carga para testar.'],ficha:['Editar exercícios','Mudar o nome mantém o histórico. Para trocar por outro exercício, remova e adicione o novo. Se ele já foi usado antes, a progressão continua de onde parou.'],dados:['Seus dados','Tudo fica salvo neste aparelho. Apagar o app ou os dados do navegador apaga os treinos, então exporte de vez em quando. Importar substitui os dados deste aparelho pelos do arquivo.']};
const texto=(t,p)=>`<h2>${t}</h2><p class="tx">${p}</p>`;
const fail=()=>say('Não consegui salvar. O armazenamento do aparelho pode estar cheio. Exporte um backup em Mais, Dados, e tente de novo.');
const suja=()=>E&&JSON.stringify({n:E.name,i:E.items})!==E0;let E0='';
const abreFicha=()=>{E0=E.isNew&&!E.items.length?JSON.stringify({n:E.name,i:[]}):JSON.stringify({n:E.name,i:E.items});if(rota==='ficha')draw();else go('ficha')};
const act={
  async ir(b){if(rota==='ficha'&&suja()&&!await ask('Sair sem salvar as mudanças desta ficha?','Sair'))return;if(rota==='ficha')E=null;go(b.dataset.h)},
  info(b){const[t,p]=INFO[b.dataset.k];folha(texto(t,p))},fecha(){fecha()},
  tema(b){try{b.dataset.k?localStorage.setItem(TEMA,b.dataset.k):localStorage.removeItem(TEMA)}catch{}tema();draw()},
  mes(b){const[a,m]=mes.split('-').map(Number),d=+b.dataset.d;mes=iso(new Date(a,m-1+d,1)).slice(0,7);draw();anima(tela.querySelector('.cg'),[{transform:`translateX(${d*40}px)`,opacity:0},{transform:'none',opacity:1}],260)},
  dia(b){folha(logs.filter(l=>l.date===b.dataset.id).map(l=>fTreino(l)).join('<hr>'))},ver(b){folha(fTreino(logs.find(l=>l.id===b.dataset.id)))},
  sel(b){sel=b.dataset.id;draw();$('gex').scrollIntoView({block:'center',behavior:calmo()?'auto':'smooth'})},
  async exp(){const nome='treino-'+today()+'.json',txt=pack(),file=new File([txt],nome,{type:'application/json'}),fim=()=>{try{localStorage.setItem(BK,Date.now())}catch{}draw();say('Backup exportado: '+nome)};
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});fim();return}catch(e){if(e.name==='AbortError')return}}
    const a=document.createElement('a'),u=URL.createObjectURL(file);a.href=u;a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);fim()},
  imp(){$('file').click()},

  aba(b){aba=b.dataset.k;draw();tela.scrollTop=0;gira(tela)},
  ircorpo(){aba='corpo';go('evolucao')},
  medir(b){const id=b.dataset.id;folha(fMedida(id||today(),!!id))},
  async salvamed(b){const I={},o={};for(const x of $('fc').querySelectorAll('[data-md]')){const k=x.dataset.md;I[k]=x;if(k!=='date'&&x.value.trim())o[k]=num(x.value)??-1}
    const E=(k,t)=>{say(t);I[k].focus()},d=I.date.value,old=b.dataset.id;if(!dentro('peso',o.peso))return E('peso','Digite um peso entre 20 e 400 kg.');if('gord'in o&&!dentro('gord',o.gord))return E('gord','Digite a gordura entre 2 e 75%.');if('cint'in o&&!dentro('cint',o.cint))return E('cint','Digite a cintura entre 30 e 250 cm.');if(!dataOk(d)||d>today())return E('date','Escolha uma data até hoje.');
    if(d!==old&&medidas.some(m=>m.date===d)&&!await ask(`Já existe uma medida em ${br(d)}. Substituir?`,'Substituir'))return;
    try{const m=okMedida({date:d,...o});await write(async()=>{await db.doc('medidas/'+d).set(m);if(old&&old!==d)await db.doc('medidas/'+old).delete()});medidas=medidas.filter(x=>x.date!==d&&x.date!==old).concat(m).sort(porData);pesa();aoFechar=()=>draw();await fecha();const n=naoVistas();say('Medida salva.'+(n.length?n.length===1?` Medalha nova: ${n[0].nome}.`:` ${n.length} medalhas novas.`:''))}catch{fail()}},
  async rmmed(b){const id=b.dataset.id;if(!await ask(`Apagar a medida de ${br(id)}? Não dá para desfazer.`,'Apagar'))return;try{await write(()=>db.doc('medidas/'+id).delete());medidas=medidas.filter(m=>m.date!==id);pesa();aoFechar=()=>draw();fecha()}catch{fail()}},
  usacint(){OB.cint=campo(cinturaSug());draw()},usafim(b){OB.fim=b.dataset.k;draw()},
  salvaob(){const o={},E=(k,t)=>{say(t);tela.querySelector(`[data-ob="${k}"]`).focus()},v={p0:num(OB.p0),alvo:num(OB.alvo),alt:altura(OB.alt),gord:num(OB.gord),cint:num(OB.cint)},T={p0:['peso','Digite um peso inicial entre 20 e 400 kg.'],alvo:['peso','Digite um peso-alvo entre 20 e 400 kg.'],alt:['alt','Digite a altura entre 100 e 250 cm.'],gord:['gord','Digite a gordura-alvo entre 2 e 75%.'],cint:['cint','Digite a cintura-alvo entre 30 e 250 cm.']};
    for(const k in T){if(k!=='p0'&&k!=='alvo'&&!OB[k].trim())continue;if(!dentro(T[k][0],v[k]))return E(k,T[k][1]);o[k]=v[k]}
    if(o.p0===o.alvo)return E('alvo','O peso-alvo precisa ser diferente do inicial.');if(!dataOk(OB.ini))return E('ini','Escolha a data inicial.');o.ini=OB.ini;
    if(OB.fim){if(!dataOk(OB.fim)||OB.fim<=today()||OB.fim<=o.ini)return E('fim','A data final precisa ser depois de hoje e da data inicial.');o.fim=OB.fim}
    cfg({corpo:novaMeta(corpoM,today(),o)});say('Meta salva.');go(volta('resumo'))},
  irmed(){aba='medalhas';go('evolucao')},med(b){folha(fMedalha(J().medalhas.find(m=>m.id===b.dataset.id)));gira($('fc'))},
  meta(b){folha(fMeta(b.dataset.t,b.dataset.id))},
  salvam(b){const{t,id}=b.dataset,o={},E1=x=>{say(x);return},I={};for(const x of $('fc').querySelectorAll('[data-mk]')){const k=x.dataset.mk,on=$('fc').querySelector(`[data-ml="${k}"]`).checked,v=num(x.value);I[k]=x;if(!on)o[k]=null;else if(k==='kcal'&&!x.value.trim())o[k]=undefined;else if(!(v>0)){x.focus();return E1('Digite um valor maior que zero ou desligue a meta.')}else o[k]=v}
    const hj=today(),ym=hj.slice(0,7),m={...(metas||{})},at=versao(metas,agenda,hj),n=at.ag.filter(x=>x!=='d').length;
    if(t==='sem'){for(const k of['fb','dias'])if(o[k]){o[k]=Math.round(o[k])||1;if(o[k]>n){I[k].focus();return E1(`Sua agenda tem ${n} dias de treino. Descanso não entra na meta.`)}}if(o.km>500){I.km.focus();return E1('Digite até 500 km.')}cfg({metas:novaVersao(metas,agenda,hj,{sem:o})})}
    else if(t==='mes'){const d=J().desafio;if(o.alvo===null)m.mesOff=ym;else{if(d.tipo==='dias')o.alvo=Math.min(31,Math.round(o.alvo)||1);m.mes={...m.mes,[ym]:{tipo:d.tipo,alvo:Math.min(o.alvo,9999)}}}cfg({metas:m})}
    else if(t==='ex'){const x=marcas(logs,metas,itensF()).find(x=>x.id===id);if(o.alvo!==null&&o.alvo<=x.mx){I.alvo.focus();return E1(`Escolha uma carga acima de ${f(x.mx,2)} kg.`)}m.ex={...m.ex,[id]:o.alvo===null?{off:1}:{de:x.off||x.ok?x.mx:x.de,alvo:o.alvo}};cfg({metas:m})}
    else{if(o.min>600||o.km>200||o.kcal>9999)return E1('Esse valor é alto demais para um dia.');if(o.kcal===undefined)delete o.kcal;cfg({metas:novaVersao(metas,agenda,hj,{dia:{...at.dia,[t]:o}})})}
    say('');aoFechar=()=>draw();fecha()},
  desafio(b){const d=J().desafio,m={...(metas||{}),mes:{...metas?.mes}};if(b.dataset.k==='liga'){delete m.mesOff;delete m.mes[d.ym]}else m.mes[d.ym]=b.dataset.k==='sim'?{tipo:d.tipo,alvo:d.alvo}:{off:1};cfg({metas:m});draw()},
  folga(b){const k=b.dataset.k;cfg({folgas:folgas.includes(k)?folgas.filter(x=>x!==k):okFolgas([...folgas,k])});draw()},
  fprox(){if(!FE)return;if(FE.i>=FE.c.length-1){act.fpula();return}FE.i++;passa();conta(tela);ritmoFesta()},
  fpula(){clearTimeout(FT);FE=null;substitui('final')},
  trocar(){const r=(k,id,t)=>`<button class="li" data-a="troca" data-k="${k}" data-id="${esc(id)}"><div><b>${esc(t)}</b></div></button>`;folha(`<h2>Treino de hoje</h2><section class="card lst menu">${plans.map(p=>r('fe',p.id,p.name)).join('')}${r('e','','Só esteira')}${r('d','','Descanso')}</section>`)},
  troca(b){try{localStorage.setItem(TROCA,JSON.stringify({date:today(),t:b.dataset.k,id:b.dataset.id||null}))}catch{}aoFechar=()=>draw();fecha()},
  semc(){folha(`<h2>Registrar sem cronômetro</h2><section class="card lst menu">${[...plans.map(p=>[p.id,p.name]),['*esteira','Só esteira']].map(([k,t])=>`<button class="li" data-a="ini" data-sem="1" data-id="${esc(k)}"><div><b>${esc(t)}</b></div></button>`).join('')}</section>`)},
  async ini(b){const id=b.dataset.id,est=id==='*esteira',sem=!!b.dataset.sem;if(started()){if(!D.logId&&!sem&&D.ses&&(est?!D.ex.length:D.ex.length&&D.planId===id)){act.cont();return}if(!await ask(D.logId?'Há uma correção em andamento. Descartar para começar este treino?':'Há um treino em andamento. Começar outro apaga as séries e o tempo dele.',D.logId?'Descartar':'Trocar'))return;drop()}
    if(peso==null)await pedePeso();
    /* a esteira herda a ficha do último treino para não mudar qual é a próxima */
    const p=est?{id:logs.at(-1)?.planId||'',name:'Só esteira',items:[]}:plans.find(x=>x.id===id);if(!p)return;D=make(p);if(peso)D.peso=campo(peso);if(!sem){const et=est?'e':'m';D.ses={et,seg:[]};abre(et)}posiciona();go('treino')},
  salvapeso(){const v=num($('pp').value);if(!pesoOk(v)){say('Digite um peso entre 20 e 400 kg.');$('pp').focus();return}const m={date:today(),peso:v};write(()=>db.doc('medidas/'+m.date).set(m)).catch(fail);medidas=medidas.filter(x=>x.date!==m.date).concat(m).sort(porData);pesa();fecha()},
  usapeso(){D.peso=campo(peso);keep();draw()},ritmo(b){D.ritmo=b.dataset.k;keep();draw()},
  pausar(){crono=0;para();end=0;modo='pausa';keep();passa()},
  retomar(){abre(D.ses.et);posiciona();passa()},
  esteira(){crono=0;end=0;delete D.ses.fimD;abre('e');modo='est';aoFechar=null;fecha();passa()},
  musc2(){abre('m');posiciona();passa(-1)},
  km(b){const v=Math.max(0,Math.round(((num(D.km)||0)+b.dataset.d*.1)*100)/100);D.km=v?campo(v):'';const i=$('km');i.value=D.km;i.style.width=larg(D.km||0);keep()},
  finalizar(){crono=0;end=0;para();const s=D.ses,m=et=>Math.round(tm(et)/6e3)/10;s.rev=true;if(D.ex.length&&m('m'))D.minMusc=campo(m('m'));if(m('e'))D.min=campo(m('e'));keep();modo='fim';aoFechar=null;fecha();passa()},
  fimok(){FL=null;go('resumo')},
  async real(b){const a=$('rm'),e=$('re');if(a)D.minMusc=a.value;if(e)D.min=e.value;D.conf=true;keep();aoFechar=()=>{draw();act.save(tela.querySelector('[data-a=save]'))};fecha()},
  cont(){posiciona();go('treino')},
  sair(){crono=0;end=0;if(D.ses&&started())keep();if(!started())D=null;go(pilha.at(-2)&&pilha.at(-2)!=='treino'?pilha.at(-2):'resumo')},
  passo(b){const s=alvoSerie();if(!s)return;const k=b.dataset.k,d=+b.dataset.d,st=k==='w'?(D.ex[cur].step||1):1;s[k]=Math.max(k==='w'?0:1,Math.round(((s[k]??0)+d*st)*100)/100);const i=$('p'+k);i.value=campo(s[k]);i.style.width=larg(i.value);anima(i,[{transform:`translateY(${d*-8}px)`,opacity:.4},{transform:'none',opacity:1}],160);if(started())keep()},
  ok(){const e=D.ex[cur],j=pend(e);if(j<0){const p=prox(cur);if(p<0)modo=D.ses?'trans':'fim';else cur=p;passa();return}const s=e.sets[j];
    if(e.unit==='s'){if(!crono){crono=Date.now();$('ok').innerHTML=IC.ok;$('ok').setAttribute('aria-label','Parar e concluir');tick();return}s.r=Math.max(1,Math.round((Date.now()-crono)/1000));crono=0}
    else{if(s.w==null){say('Preencha a carga antes de marcar. Use 0 para peso do corpo.');$('pw').focus();return}if(!s.r){$('pr').focus();return}}
    say('');s.ok=true;if(D.ses)delete D.ses.fimD;const n=e.sets[j+1];if(n&&n.w==null)n.w=s.w;const p=prox(cur);if(p<0)modo=D.ses?'trans':'fim';else{cur=p;if(e.rest){tot=e.rest;end=Date.now()+e.rest*1000;modo='desc'}else modo='ex'}descanso();passa()},
  r15(){end=Math.max(end,Date.now())+15000;tot=Math.max(tot,(end-Date.now())/1000);descanso();tick()},rx(){end=0;modo='ex';descanso();passa()},
  ant(){crono=0;cur=Math.max(0,cur-1);modo='ex';passa(-1)},
  porque(){const e=D.ex[cur],t=dica(e);folha(texto(t.b?'Sugestão de hoje':'Primeira vez',`${t.b?`<b>${esc(t.b)}</b><br>`:''}${esc(t.t)}<br>Meta: ${e.lo} a ${e.hi} ${e.unit==='s'?'segundos':'repetições'+(e.leg?' por lado':'')}.`))},
  lista(){folha(fLista())},irfim(){crono=0;end=0;modo='fim';aoFechar=null;fecha();passa()},
  pula(b){crono=0;end=0;if(D.ses){delete D.ses.fimD;delete D.ses.resta;if(!rodando()||D.ses.et!=='m')abre('m');else keep()}cur=+b.dataset.i;modo='ex';aoFechar=null;fecha();passa()},
  antes(b){const G=grupos(),k=+b.dataset.i,o=D.ex[cur];D.ex.at(-1).link=false;[G[k-1],G[k]]=[G[k],G[k-1]];D.ex=G.flat().map(i=>D.ex[i]);cur=D.ex.indexOf(o);if(started())keep();folha(fLista(),()=>draw())},
  series(b){crono=0;const i=+b.dataset.i;folha(fSeries(i),()=>{if(rota==='treino'&&D)draw()})},
  tog(b){const r=b.closest('.set'),e=D.ex[r.dataset.i],s=e.sets[r.dataset.j];if(!s.ok){if(s.w==null&&e.unit!=='s'){say('Preencha a carga antes de marcar. Use 0 para peso do corpo.');r.querySelector('[data-k=w]').focus();return}if(!s.r){r.querySelector('[data-k=r]').focus();return}}say('');s.ok=!s.ok;r.classList.toggle('ok',s.ok);b.setAttribute('aria-pressed',s.ok);
    if(s.ok){const n=e.sets[+r.dataset.j+1];if(n&&n.w==null){n.w=s.w;const i=$('w'+r.dataset.i+'-'+(+r.dataset.j+1));if(i)i.value=campo(s.w)}}keep()},
  add(b){const e=D.ex[b.dataset.i],l=e.sets.at(-1);e.sets.push({w:l.w,r:l.r});if(started())keep();folha(fSeries(+b.dataset.i))},del(b){D.ex[b.dataset.i].sets.pop();if(started())keep();folha(fSeries(+b.dataset.i))},
  async drop(){if(await ask(D.logId?'Descartar a correção? O treino original continua salvo.':'Descartar este treino em andamento?','Descartar')){drop();go('resumo')}},
  async save(b){const ex=D.ex.map(e=>({id:e.id,name:e.name,unit:e.unit,lo:e.lo,hi:e.hi,step:e.step,rest:e.rest,link:!!e.link,leg:!!e.leg,...(MUSC[e.musc]?{musc:e.musc}:{}),sets:e.sets.filter(s=>s.ok).map(s=>({w:s.w||0,r:s.r}))})).filter(e=>e.sets.length),km=num(D.km),min=num(D.min);
    if(!ex.length&&!km&&!min){say(D.ex.length?'Marque pelo menos uma série ou informe a esteira.':'Informe os km ou o tempo da esteira.');return}if(!db){fail();return}
    const mm=ex.length?num(D.minMusc)||0:0,pz=num(D.peso);if(pz&&!pesoOk(pz)){say('Digite um peso entre 20 e 400 kg.');return}
    if(mm+(min||0)>180&&!D.conf){folha(`<h2>Qual foi a duração real?</h2><p class="tx">Este treino passou de 3 horas. Confirme os minutos antes de salvar.</p><section class="card">${ex.length?`<label class="fl">Musculação (min)<input id="rm" inputmode="decimal" autocomplete="off" value="${esc(D.minMusc||'')}"></label>`:''}${min||!ex.length?`<label class="fl">Esteira (min)<input id="re" inputmode="decimal" autocomplete="off" value="${esc(D.min)}"></label>`:''}</section><button class="bt forte" data-a="real">Salvar treino</button>`);return}
    b.disabled=true;b.textContent='Salvando…';const old=logs.find(l=>l.id===D.logId),id=D.logId||uid(),t0=D.ses?.seg[0]?.[1]||old?.ini,t1=D.ses?.seg.at(-1)?.[2]||old?.fim,L={planId:D.planId,planName:D.planName,date:dataD(),ts:old?.ts||Date.now(),ex,km:km||0,min:min||0,note:D.note||'',...extras({minMusc:mm,peso:pz,ritmo:mm?D.ritmo||'normal':null,ini:t0,fim:t1})};
    try{await write(()=>db.doc('treinos/'+id).set(L));if(!old&&pz&&peso==null)cfg({peso:pz});logs=logs.filter(l=>l.id!==id).concat({...L,id}).sort(order);drop();end=0;FL=id;if(old){substitui('final');say('Correção salva.')}else{montaFesta(logs.find(l=>l.id===id));substitui('festa')}}catch{fail();draw()}},
  async fix(b){const l=logs.find(x=>x.id===b.dataset.id);if(started()&&!await ask('Há um treino em andamento. Descartar para corrigir este?','Descartar'))return;const c=v=>v?campo(v):'';D={ts:0,logId:l.id,planId:l.planId,planName:l.planName,date:l.date,km:c(l.km),min:c(l.min),minMusc:c(l.minMusc),peso:c(l.peso),ritmo:l.ritmo||'normal',conf:minutos(l)>180,note:l.note||'',ex:l.ex.map(e=>({...copy(e),n:e.sets.length,sets:e.sets.map(s=>({...s,ok:true}))}))};keep();posiciona();go('treino')},
  async rm(b){const id=b.dataset.id;if(!await ask('Apagar este treino do histórico? Não dá para desfazer.','Apagar'))return;try{await write(()=>db.doc('treinos/'+id).delete());logs=logs.filter(l=>l.id!==id);if(D?.logId===id)drop();aoFechar=()=>draw();fecha()}catch{fail()}},

  newp(){E={id:uid(),isNew:1,name:'Treino '+String.fromCharCode(65+plans.length%26),order:Math.max(-1,...plans.map(p=>p.order))+1,items:[]};abreFicha()},
  edit(b){E=copy(plans.find(p=>p.id===b.dataset.id));abreFicha()},
  opf(b){const i=plans.findIndex(p=>p.id===b.dataset.id),d=`data-id="${esc(b.dataset.id)}"`;folha(`<h2>${esc(plans[i].name)}</h2><section class="card lst menu"><button class="li" data-a="edit" ${d}><div><b>Editar</b></div></button><button class="li" data-a="dup" ${d}><div><b>Duplicar</b></div></button>${i?`<button class="li" data-a="upp" ${d}><div><b>Subir na ordem</b></div></button>`:''}<button class="li" data-a="rmp" ${d}><div><b>Apagar</b></div></button></section>`)},
  async dup(b){const p=copy(plans.find(x=>x.id===b.dataset.id));E={...p,id:uid(),isNew:1,name:p.name+' (cópia)',order:Math.max(...plans.map(x=>x.order))+1};abreFicha();E0=''},
  async upp(b){const i=plans.findIndex(p=>p.id===b.dataset.id),x=plans[i],y=plans[i-1],o=x.order;aoFechar=()=>draw();fecha();try{await write(async()=>{await db.doc('fichas/'+x.id).update({order:y.order});await db.doc('fichas/'+y.id).update({order:o})})}catch{fail()}},
  async rmp(b){const p=plans.find(x=>x.id===b.dataset.id);if(!await ask(`Apagar a ficha "${p.name}"? Os treinos já registrados continuam no histórico.`,'Apagar'))return;aoFechar=()=>draw();fecha();try{await write(()=>db.doc('fichas/'+p.id).delete())}catch{fail()}},
  addx(){E.items.push({id:uid(),fresh:1,name:'',unit:'kg',sets:3,lo:10,hi:12,step:2.5,rest:75,link:false,leg:false});act.ex({dataset:{i:E.items.length-1}});$('en'+(E.items.length-1)).focus()},
  ex(b){folha(fEx(+b.dataset.i),()=>{if(!E)return;E.items=E.items.filter(x=>!x.fresh||x.name.trim());draw()})},
  musc(b){folha(fMusc(+b.dataset.i))},pm(b){const i=+b.dataset.i;E.items[i].musc=b.dataset.k;folha(fEx(i))},
  up(b){const i=+b.dataset.i;[E.items[i-1],E.items[i]]=[E.items[i],E.items[i-1]];draw()},rmx(b){E.items.splice(+b.dataset.i,1);fecha()},
  async savep(b){const known=[...ids()],int=(v,d)=>Math.max(1,Math.round(num(v)??d)),used=new Set();const items=E.items.filter(x=>x.name.trim()).map((x,i,a)=>{let id=x.id;if(x.fresh){const k=known.find(([,n])=>norm(n)===norm(x.name));if(k&&!E.items.some(y=>!y.fresh&&y.id===k[0]))id=k[0]}if(used.has(id))id=uid();used.add(id);const lo=int(x.lo,10);return{id,name:x.name.trim(),unit:x.unit==='s'?'s':'kg',sets:Math.min(10,int(x.sets,3)),lo,hi:Math.max(lo,int(x.hi,12)),step:num(x.step)??2.5,rest:Math.round(num(x.rest)??75),link:!!x.link&&i<a.length-1,leg:!!x.leg,...(MUSC[x.musc]?{musc:x.musc}:{})}});
    if(!E.name.trim()||!items.length){say('Dê um nome à ficha e a pelo menos um exercício.');return}if(!db){fail();return}b.disabled=true;const P={name:E.name.trim(),order:E.order,items},id=E.id;
    try{await write(()=>db.doc('fichas/'+id).set(P));plans=plans.filter(p=>p.id!==id).concat({...P,id}).sort((a,b)=>a.order-b.order);const run=started()&&!D.logId&&D.planId===id;if(!started())D=null;E=null;say('Ficha salva.'+(run?' O treino em andamento segue como estava; a mudança vale a partir do próximo.':''));go('fichas')}catch{b.disabled=false;fail()}}
};
const porData=(a,b)=>a.date<b.date?-1:1,pesoOk=v=>dentro('peso',v),cfg=o=>{if('peso'in o){pesoCfg=o.peso;pesa()}if('corpo'in o){corpoM=okCorpo(o.corpo);pesa()}if('agenda'in o)agenda=o.agenda;if('metas'in o)metas=okMetas(o.metas);if('folgas'in o)folgas=o.folgas;if('vistos'in o)vistos=o.vistos;return write(()=>db.doc('config/geral').update(o)).catch(fail)};
/* o descanso também fica no rascunho, para continuar certo depois de reabrir */
const descanso=()=>{if(D.ses){if(modo==='desc'){D.ses.fimD=end;D.ses.totD=tot}else delete D.ses.fimD}if(started())keep()};
const PMETA='treino-meta-pedida',PEDIU='treino-peso-pedido',pedePeso=()=>new Promise(r=>{try{if(localStorage.getItem(PEDIU)){r();return}localStorage.setItem(PEDIU,'1')}catch{}folha(`<h2>Qual é o seu peso?</h2><p class="tx">Serve para estimar as calorias. Fica só neste aparelho e entra nas suas medidas.</p><section class="card"><label class="fl">Peso (kg)<input id="pp" inputmode="decimal" autocomplete="off"></label></section><div class="b2"><button data-a="fecha">Agora não</button><button class="p" data-a="salvapeso">Salvar</button></div>`,()=>r())});
const alvoSerie=()=>{const e=D.ex[cur],j=pend(e);return e.sets[j<0?e.sets.length-1:j]};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled){act[b.dataset.a](b);return}
  /* sair da ficha pela barra também pede confirmação */
  const a=e.target.closest('.tab a');if(a){e.preventDefault();act.ir({dataset:{h:a.getAttribute('href').slice(1)}})}});
document.addEventListener('input',e=>{const t=e.target,r=t.closest('.set');
  if(r){D.ex[r.dataset.i].sets[r.dataset.j][t.dataset.k]=num(t.value);if(started())keep()}
  else if(t.dataset.p){alvoSerie()[t.dataset.p]=num(t.value);t.style.width=larg(t.value);if(started())keep()}
  else if(t.dataset.d&&D){D[t.dataset.d]=t.value;if(t.closest('.dois,.st'))t.style.width=larg(t.value||0);keep()}
  else if(t.dataset.ob&&OB){OB[t.dataset.ob]=t.value;$('obc').innerHTML=obCint();$('obr').innerHTML=obRitmo()}
  else if(t.id==='pn')E.name=t.value;
  else if(t.dataset.e)E.items[t.closest('[data-x]').dataset.x][t.dataset.e]=t.type==='checkbox'?t.checked:t.value});
document.addEventListener('focusin',e=>{if(e.target.matches?.('[data-p],.set input'))e.target.select()});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.ag){const a=[...(agenda||PADRAO_AG)];a[+t.dataset.ag]=t.value;cfg({agenda:a,metas:novaVersao(metas,agenda,today(),{ag:a})})}});
document.addEventListener('change',async e=>{if(e.target.id!=='file'||!e.target.files[0])return;const t=e.target;let n;try{n=unpack(await t.files[0].text())}catch{say('Esse arquivo não é um backup deste app. Nada foi alterado.');t.value='';return}t.value='';
  const c=Object.keys(n).filter(k=>k.startsWith('treinos/')).length;if(!await ask(`O arquivo tem ${c} ${c===1?'treino':'treinos'}. Importar substitui os ${logs.length} deste aparelho.${medidas.length&&Object.keys(n).some(k=>k.startsWith('medidas/'))?' As medidas também são substituídas.':''}`,'Importar'))return;
  /* backup antigo não traz medidas, meta corporal, peso, agenda, metas nem folgas: os deste aparelho continuam */
  const g=n['config/geral'];if(!g.peso&&pesoCfg)g.peso=pesoCfg;if(!g.corpo&&corpoM)g.corpo=corpoM;const nm=Object.keys(n).some(k=>k.startsWith('medidas/'));if(!nm)for(const m of medidas)n['medidas/'+m.date]=m;const ag=!!g.agenda;if(!ag&&agenda)g.agenda=agenda;
  /* a agenda do arquivo manda: sem metas no arquivo, as datas das metas daqui não valem para ela */
  if(!g.metas&&metas){g.metas=copy(metas);if(ag&&g.metas.v)g.metas.v=g.metas.v.map(x=>({...x,ag:[...g.agenda]}))}if(!g.folgas)g.folgas=folgas;if(!g.vistos)g.vistos=vistos;
  try{put(n);D=null;E=null;drop();mes=null;setTimeout(()=>{draw();say('Dados importados.')},50)}catch{fail()}});

const start=async()=>{tema();try{const l=JSON.parse(localStorage.getItem(LS));if(l?.ex)D=l;else if(l)note=l.ts}catch{}
  try{load();db=local}catch{}if(!db){say('Este navegador não está deixando salvar dados. Saia da navegação privada e abra de novo.');clearTimeout(mt);return}
  const err=()=>say('Não consegui carregar seus treinos. Feche e abra a página de novo.'),list=s=>s.docs.map(d=>({...copy(d.data()),id:d.id}));
  try{const r=await db.doc('rascunho/atual').get();if(r.exists){const x=r.data();if(x.d&&x.ts>Math.max(D?.ts||0,note||0))D=copy(x.d)}}catch{}
  db.collection('fichas').onSnapshot(s=>{plans=list(s).sort((a,b)=>a.order-b.order);sync()},err);
  db.collection('treinos').onSnapshot(s=>{logs=list(s).sort(order);sync()},err);
  db.collection('medidas').onSnapshot(s=>{medidas=list(s).map(okMedida).filter(Boolean).sort(porData);pesa();sync()},err);
  db.doc('config/geral').onSnapshot(s=>{if(s.exists){const c=s.data();goal=c.meta||3;pesoCfg=c.peso||null;corpoM=okCorpo(c.corpo);pesa();agenda=okAg(c.agenda)?c.agenda:null;metas=okMetas(c.metas);folgas=okFolgas(c.folgas);vistos=okVistos(c.vistos);sync()}},()=>{});
  if(D&&!started())D=null;if(D)posiciona();vai();
  /* primeira abertura: oferece a meta uma vez só */
  try{if(!corpoM&&!D&&rota==='resumo'&&!localStorage.getItem(PMETA)){localStorage.setItem(PMETA,'1');/* durante o carregamento, mudar o hash trocaria a entrada do histórico em vez de criar outra */history.pushState(null,'','#objetivo');vai()}}catch{}};
start();
navigator.storage?.persist?.().catch(()=>{});
if(location.protocol==='https:'&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
