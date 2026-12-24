/* Datos compartidos: todo vive en la base; aquí solo se arma lo que se muestra. */
{
/* si el teléfono tiene mal la fecha, manda la de la base */
let dz=0;const ajusta=v=>{dz=0;const f=String(v||'').split('/')[1];if(/^\d{4}-\d\d-\d\d$/.test(f||''))dz=Math.round((new Date(f+'T12:00')-new Date(dia(0)+'T12:00'))/864e5)};
const p2=n=>String(n).padStart(2,'0'),dia=n=>{const d=new Date();d.setDate(d.getDate()+n+dz);return [d.getFullYear(),p2(d.getMonth()+1),p2(d.getDate())].join('-')};
const LAB='Laboratorio',PROY=[],GENTE={},LUG={},EQ={},C=window.CONFIG,guarda=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}},lee=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const rango=(a,b)=>{const o=[];for(let i=a.charCodeAt(1);i<=b.charCodeAt(1);i++)o.push(a[0]+String.fromCharCode(i));return o};
const TAM=[...rango('AA','AW'),'EM','EN','EO','EP'],BAN=[...rango('BZ','CF'),'EI','EJ','EK'];
const ICO={K:'molde',EB:'viga',S:'cubo',EH:'cubo',Q:'proctor',T:'proctor',U:'proctor',BN:'proctor',DL:'proctor',O:'cono',J:'abrams',H:'bal',V:'speedy',FD:'speedy',I:'term',AX:'term',DU:'aire',AZ:'ext',BB:'gen',Y:'cinta',CP:'martillo',CQ:'martillo'};TAM.forEach(f=>ICO[f]='tamiz');BAN.forEach(f=>ICO[f]='bandeja');
const CAT={'Moldes y bastidores':['K','EB','EH','S','Q','DL','L','N','W','X'],'Concreto fresco':['J','DU','DN','BU','BH'],'Tamices':[...TAM,'CZ'],'Proctor y CBR':['T','U','CP','CQ','CO',...rango('BK','BR')],'Densidad y campo':['O','V','FD','AY','DF'],'Extracción de núcleos':['AZ','BA','BB','BC','FF','DD'],'Bandejas y recipientes':[...BAN,'CG','CH','CI','DA','DB','BT','CJ','CK'],'Medición':['H','I','Y','Z','DH','ES','EG','EF','DV','AX','B','C','CU','CV','CW','CY','DZ','FA','FB','FC','DT','DS']},CDE={};for(const k in CAT)CAT[k].forEach(f=>CDE[f]=k);
/* solo filtran la lista: qué pieza sale lo marca la persona, la app no escoge códigos */
const KIT={'Densidad en campo':['O','V','FD'],'Concreto fresco':['J','I','DU'],'Extracción de núcleos':['AZ','BA','BC','BB']};
/* grupos con piezas de distinta medida: el nombre va sin medida y cada pieza muestra la suya */
const NOM={B:['Celda de carga','Celda de carga'],DH:['Vernier','Vernier'],EG:['Regla metálica','Regla metálica'],DL:['Molde para peso volumétrico','Molde para peso volum'],J:['Equipo de revenimiento (cono, varilla, placa y cucharón)']};
const plano=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase(),nomb=(f,o)=>NOM[f]?NOM[f][0]:o||f,deta=(f,o,d)=>NOM[f]&&NOM[f][1]&&!plano(d).startsWith(plano(NOM[f][1]))?[o,d].filter(Boolean).join(', '):String(d||'').replace(/(^|, )-+(?=,|$)/g,'').replace(/^, /,'');
const EST={disp:'Disponible',diario:'Uso diario',obra:'Asignado',atraso:'Fuera de plazo',revision:'En revisión',vencida:'Calibración vencida',calib:'En calibración',aclarar:'No localizado',baja:'Dado de baja'},PLAZO=5,BAJA=['Extravío','Deterioro','Robo','Otro'],MOT=['Extravío','Permanece en otro proyecto','No salió del laboratorio','Causa no determinada'];
let S=null,ix={},ult={},tk=lee('tr_acceso');
const fam=c=>c.split('-')[0],num=c=>c.split('-')[1],molde=c=>fam(c)==='K',it=c=>ix[c],K=n=>'K-'+String(n).padStart(3,'0');
const rangos=cs=>{const n=cs.filter(molde).map(c=>+num(c)).sort((a,b)=>a-b),o=[];for(let i=0;i<n.length;){let j=i;while(n[j+1]===n[j]+1)j++;o.push(i===j?K(n[i]):K(n[i])+' a '+K(n[j]));i=j+1}return o.join(', ')};
class Red extends Error{} class Acceso extends Error{}
const rpc=async(f,b,ms=20000)=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),ms);let r,j;try{r=await fetch(C.url+'/rest/v1/rpc/'+f,{method:'POST',headers:{'Content-Type':'application/json',apikey:C.llave},body:JSON.stringify(b),signal:a.signal});j=await r.json()}catch(e){throw new Red('Sin conexión')}finally{clearTimeout(t)}if(!r.ok){if(j&&/SIN_ACCESO/.test(j.message))throw new Acceso('SIN_ACCESO');if(r.status>=500||r.status===429)throw new Red('El servidor no respondió');throw new Error(j&&j.message||'No fue posible guardar')}return j};
const arma=o=>{PROY.splice(0,PROY.length);for(const x of[GENTE,LUG,EQ])for(const k in x)delete x[k];(o.lug||[]).forEach(([n,c,t])=>{PROY.push(n);LUG[n]={c,t}});Object.assign(GENTE,o.pers||{});ix={};
 const hoy=dia(0),its=(o.it||[]).map(x=>{const y={c:x.c,e:x.e,r:x.r||'',l:x.l||LAB,lim:x.lim,mot:x.mot,fb:x.fb,sal:x.sal};EQ[x.c]=[ICO[x.f]||'caja',nomb(x.f,o.fam[x.f]),x.cal?Math.round((new Date(x.cal+'T12:00')-new Date(hoy+'T12:00'))/864e5):undefined,deta(x.f,o.fam[x.f],x.d)];ix[x.c]=y;return y});
 const sal=(o.sal||[]).map(s=>{const z={id:s.id,t:s.t,r:s.r,l:s.l,cs:[],fin:{}};s.cs.forEach(([c,cer,tr])=>{const cad=(tr||[]).map(([r,l,t])=>({r,l,t}));z.cs.push(c);if(!EQ[c])EQ[c]=['caja',nomb(fam(c),o.fam[fam(c)]||c),undefined,''];if(ix[c]&&ix[c].sal===s.id)ix[c].cad=cad;else z.fin[c]={cad,t:cer}});return z});
 S={it:its,sal,casos:o.casos||[],actas:(o.actas||[]).map(a=>({...a,bien:a.bien||[],da:a.da||[],fa:a.fa||[]})),log:(o.log||[]).map(m=>({...m,c:m.c||[]})),hs:o.hs||[],prop:{p:(o.prop||{}).p||[],l:(o.prop||{}).l||[],e:(o.prop||{}).e||[]},tip:o.tip||[],yo:o.yo||'',desp:o.desp||[],dp:(o.dp||[]).map(x=>({...x,fa:x.fa||[],so:x.so||[],cs:x.cs||[]})),rol:o.rol,ap:o.ap,com:o.com,tels:o.tels||[],enlace:o.enlace,version:o.version,rq:rec('tr_rq',GENTE),rp:rec('tr_rp',LUG)};S.casos.forEach(c=>c.cs=c.cs||[]);
 Object.keys(S.log.length?{}:{});return S};
const rec=(k,en)=>{let a=[];try{a=JSON.parse(lee(k)||'[]')}catch(e){}a=a.filter(x=>x in en);return a.slice(0,4)};
const D={PLAZO,BAJA,dia,LAB,PROY,GENTE,LUG,EQ,KIT,EST,MOT,CAT,CDE,K,num,fam,molde,it,rangos,Red,Acceso,cuando:0,error:'',get S(){return S},get dentro(){return!!tk},hid:null,get h(){return S&&S.hs.find(h=>h.id===D.hid)||null},
MOLDE:()=>{const x=S.it.find(x=>molde(x.c));return x?EQ[x.c][1]:''},
resumen(cs,todo){const m=cs.filter(molde),o=cs.filter(c=>!molde(c)),p=[];if(o.length)p.push(o.length>8&&todo!==true?o.slice(0,8).join(', ')+` y ${o.length-8} más`:o.join(', '));if(m.length)p.push(`${m.length} ${m.length===1?'molde':'moldes'} (${rangos(m)})`);return p.join(' y ')},
piezas:n=>n+(n===1?' equipo':' equipos'),
async trae(){const o=await rpc('app_estado',{p_token:tk,p_version:S?S.version:null});D.cuando=Date.now();D.error='';if(o.igual)return false;if(o.app>9&&lee('tr_app')!==String(o.app)){guarda('tr_app',String(o.app));location.reload()}ajusta(o.version);arma(o);guarda('tr_estado',JSON.stringify({o,t:Date.now()}));return true},
copia(){try{const g=JSON.parse(lee('tr_estado'));if(g&&g.o){arma(g.o);S.version=null;D.cuando=g.t;return true}}catch(e){}return false},
async entra(clave,jef,eq){const o=await rpc('app_entrar',{p_clave:clave,...(jef?{p_jefatura:jef,p_equipo:eq}:{})});if(o.token){tk=o.token;guarda('tr_acceso',tk);S=null}return o},
sale(){tk=null;S=null;guarda('tr_acceso',null);guarda('tr_estado',null)},
/* cada envío lleva un número propio: si la señal se corta y se repite, la base no lo registra dos veces */
async acc(a,p){const k=a+JSON.stringify(p),op=ult[k]=ult[k]||(crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16)));let r;for(let i=0;;i++){try{r=await rpc('app_accion',{p_token:tk,p_accion:a,p_op:op,p});break}catch(e){if(!(e instanceof Red)){delete ult[k];throw e}if(i===2)throw new Red('Sin conexión. Registro no confirmado; reintente al recuperar señal.');await new Promise(z=>setTimeout(z,900*(i+1)))}}delete ult[k];try{await D.trae()}catch(e){if(e instanceof Acceso)throw e;D.error='x'}return r},
rec(g,p){for(const[k,v,en]of[['tr_rq',g,GENTE],['tr_rp',p,LUG]])if(v){const a=[v,...rec(k,en).filter(x=>x!==v)].slice(0,4);guarda(k,JSON.stringify(a));S[k==='tr_rq'?'rq':'rp']=a}},
abiertos:()=>S.sal.filter(s=>s.cs.some(c=>it(c)&&it(c).sal===s.id&&it(c).e!=='baja')).sort((a,b)=>b.t-a.t),
reparto(s){const nodo=r=>({r,todo:[],aqui:{},lab:[],bus:[],baja:[],kids:{}}),R=nodo(s.r),hoy={};s.cs.forEach(c=>{const x=it(c),v=x&&x.sal===s.id,cad=v?x.cad||[]:s.fin[c]?s.fin[c].cad:[];let n=R;n.todo.push(c);cad.slice(1).forEach(k=>{if(k.r!==n.r){n=n.kids[k.r]=n.kids[k.r]||nodo(k.r);n.todo.push(c)}});const l=cad.length?cad[cad.length-1].l:s.l,h=!v?'laboratorio':x.e==='aclarar'?'no localizados':x.e==='baja'?'de baja':n.r;if(!v)n.lab.push(c);else if(x.e==='aclarar')n.bus.push(c);else if(x.e==='baja')n.baja.push(c);else(n.aqui[l]=n.aqui[l]||[]).push(c);hoy[h]=(hoy[h]||0)+1});return{raiz:R,hoy}},
paso:r=>S.it.filter(x=>x.cad&&x.r!==r&&x.e!=='baja'&&x.cad.some(k=>k.r===r)),
desde:x=>x.cad&&x.cad.length?x.cad[x.cad.length-1].t:0,
vence:c=>EQ[c][2]!==undefined&&EQ[c][2]<0,fuera:x=>x.e==='diario'||x.e==='obra'||x.e==='revision'&&!!x.r,
est:x=>D.fuera(x)&&x.lim&&x.lim<dia(0)?'atraso':x.e==='disp'&&D.vence(x.c)?'vencida':x.e,
listo:c=>D.est(it(c))==='disp',de:r=>S.it.filter(x=>x.r===r&&D.fuera(x)),
donde(c){const x=it(c),e=D.est(x);return e==='disp'?'En laboratorio':D.fuera(x)?`${x.l}. ${x.r}`:e==='aclarar'?`No localizado. Responsable: ${x.r}`:e==='baja'?`${x.mot}. Último responsable: ${x.r||'laboratorio'}`:EST[e]+(x.l===LAB?', en laboratorio':', en '+x.l)},
norma(q){q=q.trim().toUpperCase().replace(/^CES[- ]?LAB[- ]?/,'');const m=/^([A-Z]{1,2})[- ]?0*(\d{1,4})$/.exec(q);return m?m[1]+'-'+m[2].padStart(3,'0'):q},
buscar(q){const sa=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),t=sa(q.trim()).split(/\s+/).filter(Boolean),n=D.norma(q);if(!t.length)return[];if(it(n))return[it(n)];return S.it.filter(x=>{const z=sa([x.c,EQ[x.c][1],EQ[x.c][3],x.l,(LUG[x.l]||{}).c||'',x.r].join(' '));return t.every(w=>z.includes(w))})},
kit:(e,ya)=>S.it.filter(x=>KIT[e].includes(fam(x.c))&&x.e!=='baja'&&!ya.includes(x.c)).sort((a,b)=>D.listo(b.c)-D.listo(a.c)),
/* "12 al 24, 30" a códigos de molde */
lee(t){const o=[],z=t.toUpperCase().replace(/K-?\s*/g,'').replace(/\s*(?:-|\bAL?\b)\s*/g,'-').split(/[\s,;]+|\bY\b/).filter(Boolean);for(const p of z){const m=/^(\d{1,4})(?:-(\d{1,4}))?$/.exec(p);if(!m)return null;const a=+m[1],b=+(m[2]||m[1]);if(!a||b<a||b-a>400)return null;for(let i=a;i<=b;i++)o.push(K(i))}return[...new Set(o)]}
};window.D=D}
