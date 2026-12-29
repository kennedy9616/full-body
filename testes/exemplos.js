"use strict";
/* dados de exemplo: usados só nesta pasta. O app nunca carrega este arquivo */
const EX={
  soma:(k,n)=>{const d=new Date(k+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')},
  forca(id,date,w,{km=2.5,min=22.5,minMusc=52.5,r=10,peso=80}={}){const e=(i,n,x)=>({id:i,name:n,unit:'kg',lo:10,hi:12,step:2.5,rest:75,link:false,leg:false,sets:[1,2,3].map(()=>({w:x,r}))});
    return{id,planId:'full-a',planName:'Full body A',date,ts:Date.parse(date+'T10:00:00'),km,min,note:'',minMusc,peso,ritmo:'normal',ex:[e('leg-horizontal','Leg horizontal pés paralelos',w*2),e('puxada-triangulo','Puxada triângulo',w),e('supino-inclinado-articulado','Supino inclinado articulado',w*.75)]}},
  esteira:(id,date,{km=5,min=45,peso=80}={})=>({id,planId:'full-a',planName:'Só esteira',date,ts:Date.parse(date+'T10:00:00'),km,min,note:'',peso,ex:[]}),
  um(){return[EX.forca('meu','2026-12-29',40)]},
  /* 28/12/2026 a 28/03/2027, com uma semana parada (gripe, 08/02) e uma semana fraca (22/02) */
  tres(ate='2027-03-28'){const L=[];let n=0;for(let k='2026-12-28',i=0;k<=ate;k=EX.soma(k,1),i++){const d=i%7,s=Math.floor(i/7);if(d===6||s===6||s===8&&d>2)continue;if(d%2===0)L.push(EX.forca('x'+i,k,40+2.5*Math.floor(n++/4)));else L.push(EX.esteira('x'+i,k,{min:45-s*.4}))}return L},
  backup:(versao,treinos,config)=>JSON.stringify({app:'treino',versao,exportadoEm:'2026-12-29T12:00:00Z',fichas:[{id:'full-a',name:'Full body A',order:0,items:[{id:'leg-horizontal',name:'Leg horizontal pés paralelos',unit:'kg',sets:3,lo:10,hi:12,step:5,rest:40,link:false,leg:false}]}],treinos,config})
};
