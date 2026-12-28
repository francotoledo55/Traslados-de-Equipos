/* F15-LAB-PRO-002 VER000, Control de entrada y salida de herramientas en ruta: salidas de uso diario, 4 técnicos por hoja y 9 herramientas por renglón */
window.MODELO_F15=({R,D,lp})=>{
const {fec}=R,COD='F15-LAB-PRO-002',VERS='000',VIG='21/12/2026';
/* anchos y altos del formato original; S los lleva a la hoja carta */
const an=[4.46,18.86,11.46,12.86,12.86,14.46,6.46,9,9,14.46,6.46,9,9,14.46,14.46,9,9,18,17].map(c=>(c*7+5)*.75),al=[27,27,22.25,22.25,15,21.4,21.4,21.4,...Array(12).fill(55.9)],S=740/an.reduce((a,b)=>a+b),X=an.reduce((o,a)=>[...o,o[o.length-1]+a*S],[26]).map(v=>+v.toFixed(3)),A=al.map(v=>+(v*S).toFixed(3));
/* códigos en serie: DA-001 a 003, 010 */
const cods=cs=>{const n=cs.map(c=>+c.split('-')[1]).sort((a,b)=>a-b),z=v=>String(v).padStart(3,'0'),o=[];for(let i=0;i<n.length;){let j=i;while(n[j+1]===n[j]+1)j++;o.push(j>i+1?`${z(n[i])} a ${z(n[j])}`:j>i?`${z(n[i])}, ${z(n[j])}`:z(n[i]));i=j+1}return o};
const fam=c=>c.split('-')[0],dia=t=>t?fec(t):'';
/* una casilla por tipo de herramienta */
const grupos=f=>{const G=new Map;for(const x of f.it||[]){const k=fam(x.c);if(!G.has(k))G.set(k,{k,xs:[]});G.get(k).xs.push(x)}return[...G.values()].sort((a,b)=>a.k<b.k?-1:1).slice((f.pa-1)*9,f.pa*9).map(g=>{const co=g.xs.filter(x=>!D.sc(x.c)).map(x=>x.c),s=cods(co),sc=g.xs.length-co.length,L=[co.length?`${g.k}-${s.slice(0,4).join(', ')}${s.length>4?' y más, ver '+f.num:''}`:'',sc?`${sc} sin código visible`:''].filter(Boolean).join('; ');return{...g,nom:g.xs[0].nom||g.xs[0].eq,cod:L}})};
/* nombre corto en los comentarios; el completo solo si el renglón lleva dos modelos del mismo equipo */
let dosm=new Set;const corto=x=>((D.EQ||{})[x.c]||[])[1]||x.eq;const mide=xs=>{const m={};xs.forEach(x=>(m[corto(x)]=m[corto(x)]||new Set).add(fam(x.c)));dosm=new Set(Object.keys(m).filter(k=>m[k].size>1))};
const lista=xs=>{const G=new Map;for(const x of xs){const k=fam(x.c);G.set(k,[...(G.get(k)||[]),x])}return[...G.values()].map(v=>`${dosm.has(corto(v[0]))?v[0].nom||v[0].eq:corto(v[0])} (${v.length})`).join(', ')};
const por=(xs,k)=>{const G=new Map;for(const x of xs){const v=k(x);if(v)G.set(v,[...(G.get(v)||[]),x])}return[...G]};
const hoy=()=>dia(Date.now());
/* lo que quedó en ruta al cerrar el día y lo que se recogió después */
const djs=xs=>xs.flatMap(x=>(x.dj||[]).map(z=>({...x,z}))),reco=(f,xs)=>(mide(xs),[...por(djs(xs),x=>`Dejado en proyecto el ${dia(x.z.t)}${x.z.mu?', con muestra':''}`).map(([q,v])=>`${q}: ${lista(v)}`),...por(djs(xs).filter(x=>x.z.r),x=>`Recogió ${x.z.r} el ${dia(x.z.tr)}`).map(([q,v])=>`${q}: ${lista(v)}`),...por(xs.filter(x=>x.f&&dia(x.f)!==dia(f.t)),x=>dia(x.f)).map(([d,v])=>`Retornó el ${d}: ${lista(v)}`),...(v=>v.length?[`Queda en ruta: ${lista(v)}`]:[])(xs.filter(x=>!x.f&&x.s==='Fuera'&&(dia(f.t)!==hoy()||(x.dj||[]).some(z=>!z.tr))))].join('. '));
const obs=(f,xs,ret,re)=>(mide(xs),0)||['Salida '+f.num,f.cf&&`Entrega confirmada el ${dia(f.cf)}`,...por(xs,x=>x.dn).map(([d,v])=>`Con daño, ${lista(v)}: ${d}`),...['No localizado','Dado de baja'].flatMap(s=>(v=>v.length?[`${s}: ${lista(v)}`]:[])(xs.filter(x=>x.s===s))),...por(xs.flatMap(x=>(x.tp||[]).filter(t=>!(x.dj||[]).some(z=>z.n===t.n)).map(t=>({...x,q:`${t.r} el ${dia(t.t)}`}))),x=>x.q).map(([q,v])=>`Transferido a ${q}: ${lista(v)}`),...por(xs.filter(x=>x.f&&x.dv&&x.dv!==f.a),x=>x.dv).map(([q,v])=>`Devolvió ${q}: ${lista(v)}`),...por(xs.filter(x=>x.f&&x.rc&&x.rc!==re),x=>x.rc).map(([q,v])=>`Recibió ${q}: ${lista(v)}`),...por(xs.filter(x=>x.f&&(ret[x.de]||{}).sd),()=>1).map(([,v])=>`Devuelto sin firma, persona ausente: ${lista(v)}`)].filter(Boolean).join('. ');
const casillas=h=>{const C=[],c=(a,b,r0,r1,t,o={})=>C.push({x0:X[a],x1:X[b],r0,r1,t:lp(t),z:5.5,p:2,...o}),e={g:1,b:1,c:1,z:5},l={g:1,b:1,z:5.5};
 c(0,3,0,1,'',{logo:1});c(3,17,0,1,'CONTROL DE ENTRADA Y SALIDA DE HERRAMIENTAS EN RUTA',{b:1,c:1,z:8});c(17,18,0,0,'Versión:',{b:1,c:1});c(18,19,0,0,VERS,{c:1});c(17,18,1,1,'Fecha de vigencia:',{b:1,c:1});c(18,19,1,1,VIG,{c:1});
 c(0,2,2,2,'Lugar de salida:',l);c(2,10,2,2,'Laboratorio de Suelos y Materiales');c(10,13,2,2,'Responsable:',{...l,c:1});c(13,17,2,2,h.a||'',{z:6.5});c(17,18,2,2,'Hoja N°:',l);c(18,19,2,2,h.num?+h.num.split('-')[2]:'',{c:1,z:6.5});
 c(0,2,3,3,'Tipo de equipo:',l);c(2,19,3,3,'Herramientas manuales');
 c(0,1,4,7,'N°',e);c(1,2,4,7,'Nombre del técnico',e);c(2,17,4,4,'Al salir a ruta / Firma a retornar',e);c(17,19,4,4,'Equipo que queda en ruta',e);c(2,3,5,7,'Fecha de salida',e);c(3,4,5,7,'Firma de salida',e);c(4,5,5,7,'Nombre del proyecto',e);c(17,18,5,7,'Comentario de recolección posterior',e);c(18,19,5,7,'Observaciones',e);
 for(let r=0;r<3;r++)for(let k=0;k<3;k++){const a=5+k*4;c(a,a+1,5+r,5+r,'Herramienta '+(r*3+k+1),e);c(a+1,a+2,5+r,5+r,'Cant.',{...e,p:1});c(a+2,a+3,5+r,5+r,'Fecha de retorno',{...e,p:1});c(a+3,a+4,5+r,5+r,'Firma de retorno',{...e,p:1})}
 for(let i=0;i<4;i++){const f=(h.fi||[]).find(f=>f.r===i+1),r0=8+i*3,G=f?grupos(f):[],xs=G.flatMap(g=>g.xs),ret=h.ret||{},v=f&&!G.length;
  c(0,1,r0,r0+2,i+1,{c:1,n:1,p:1});c(1,2,r0,r0+2,f?f.a:'',{c:1,z:7});c(2,3,r0,r0+2,f?dia(f.t):'',{c:1,z:6});c(3,4,r0,r0+2,'',{f:f&&f.fr});c(4,5,r0,r0+2,f?f.l:'',{c:1,z:6.5});
  for(let k=0;k<9;k++){const g=G[k],a=5+k%3*4,r=r0+Math.floor(k/3),fu=g?g.xs.filter(x=>x.f).sort((x,y)=>y.f-x.f):[],u=fu[0];
   c(a,a+1,r,r,g?`${g.nom}\n${g.cod}`:v&&!k?'SALIDA ANULADA':'',{c:1,z:6,pd:1});c(a+1,a+2,r,r,g?g.xs.length:'',{c:1,n:1,z:7,p:1,pi:1,pd:1});c(a+2,a+3,r,r,u?dia(u.f)+(fu.length<g.xs.length?` (${fu.length} de ${g.xs.length})`:''):'',{c:1,p:1,pi:1,pd:1});c(a+3,a+4,r,r,'',{f:u&&(ret[u.de]||{}).fr,pi:1})}
  c(17,18,r0,r0+2,f?reco(f,xs):'',{z:6,ar:1});c(18,19,r0,r0+2,f?obs(f,xs,ret,h.a):'',{z:6,ar:1})}
 return C};
return{COD,X,A,y0:40,K:1/S,casillas,pags:()=>1,GR:[],logo:'f15-logo.png',ln:'Laboratorio de Suelos y Materiales',un:'herramienta',gl:.5,zm:3,lx:14,ly:29,fx:3,cl:'f15',ht:'g',acc:'f15',BL:{num:'',fi:[],n:1,ab:1},vacio:'Sin hojas todavía. La primera se crea al firmarse la entrega de una salida de uso diario. Así se verá el formato:',firmas:h=>{for(const f of h.fi||[])for(const x of f.it||[])x.nom=R.nomC(x);return[...(h.fi||[]).map(f=>f.fr),...Object.values(h.ret||{}).map(r=>r.fr)]}}};
