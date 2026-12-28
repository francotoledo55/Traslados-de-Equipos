/* movimiento: solo lo que ayuda a ubicarse o confirma una acción. Dura menos de 0.3 s, no bloquea toques y respeta "reducir movimiento" */
window.MUEVE=(()=>{const S='cubic-bezier(.23,1,.32,1)',Q=s=>[...document.querySelectorAll(s)],poco=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const N={entrar:0,cargando:0,inicio:1,equipos:1,obras:1,mov:1,pend:1,sello:4,firmar:4,foto:4,qr:5,hecho:6},niv=v=>N[v]??3,GR='.hbt,.seg2,.filw,.nav';
const an=(e,k,d,o={})=>{try{return e&&e.animate(k,{duration:d,easing:S,...o})}catch(x){}},caja=e=>{const r=e.getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height}};
const lla=e=>[e.dataset.a,e.dataset.k,e.dataset.v].join('|'),ac=()=>Q('main [aria-expanded]').filter(e=>e.dataset.a),mar=()=>Q(GR).map(g=>{const b=g.querySelector('[aria-pressed=true],[aria-current]');return b?{c:g.className,k:lla(b),r:caja(b),b}:{c:g.className}}),num=()=>Q('.nav em,.pu').map(e=>[e.closest('[data-a]')?lla(e.closest('[data-a]')):'',e]);
let A=null,pide=0,bt=null,W='';
const antes=v=>{if(A||!document.querySelector('main'))return;A={v,m:mar(),e:new Map(ac().map(e=>[lla(e),{on:e.getAttribute('aria-expanded')==='true',r:caja(e.parentElement)}])),q:new Set(Q('.qms .qm').map(e=>e.dataset.c||e.textContent)),n:new Map(num().map(([k,e])=>[k,e.textContent]))}};
const luego=w=>{W=w;if(!A||pide)return;pide=1;requestAnimationFrame(()=>{pide=0;const a=A,v=W;A=null;if(document.hidden)return;const m=document.querySelector('main'),p=poco();if(!m)return;
 /* pantallas: avanzar entra por la derecha, volver por la izquierda; entre secciones solo aparece */
 if(a.v!==v){const d=niv(v)-niv(a.v),x=p||!d||a.v==='hecho'||v==='hecho'||a.v==='cargando'?0:d>0?22:-22;an(m,x?[{opacity:.15,transform:`translateX(${x}px)`},{opacity:1,transform:'none'}]:[{opacity:.35},{opacity:1}],x?230:150)}
 if(p)return;
 /* la marca de la pestaña o sección se desliza a la elegida */
 let cam=0;for(const g of mar()){const o=a.m.find(o=>o.c===g.c);if(!g.b||!o||!o.r||o.k===g.k)continue;const nv=/\bnav\b/.test(g.c);if(!nv)cam=1;if(g.c==='hbt')continue;if(Math.abs(o.r.y-g.r.y)>4)continue;an(g.b,[{transform:`translateX(${o.r.x-g.r.x}px) scaleX(${o.r.w/g.r.w})`,transformOrigin:'0 50%'},{transform:'none',transformOrigin:'0 50%'}],220,{pseudoElement:nv?'::before':'::after'})}
 if(a.v!==v)return;
 if(cam)for(const e of m.children)if(!e.matches('.hb,.hbt,.search,.filw'))an(e,[{opacity:.35},{opacity:1}],150);
 /* secciones que se abren: el contenido aparece y lo de abajo se corre, no salta */
 const E=ac(),alto=innerHeight;let ab=0,cie=1;for(const e of E){const o=a.e.get(lla(e)),on=e.getAttribute('aria-expanded')==='true';if(!o||o.on===on)continue;ab=1;if(on)cie=0;an([...e.children].reverse().find(i=>i.matches('.i')),[{transform:`rotate(${on?0:90}deg)`},{transform:`rotate(${on?90:0}deg)`}],180);if(on)for(let s=e.nextElementSibling;s;s=s.nextElementSibling)an(s,[{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],220)}
 if(ab){let n=0;const ya=new Set;for(const e of E){const o=a.e.get(lla(e)),c=e.parentElement;if(!o||ya.has(c)||[...ya].some(z=>z.contains(c)))continue;ya.add(c);const r=caja(c),y=o.r.y-r.y;if(Math.abs(y)<2||(r.y>alto&&o.r.y>alto)||r.y+r.h<0||n++>9)continue;an(c,[{transform:`translateY(${Math.max(-alto,Math.min(alto,y))}px)`},{transform:'none'}],cie?180:240)}}
 /* equipo agregado a la lista y contadores que cambian */
 let q=0;for(const e of Q('.qms .qm'))if(!a.q.has(e.dataset.c||e.textContent)&&q++<12)an(e,[{opacity:0,transform:'scale(.9)'},{opacity:1,transform:'none'}],180);
 for(const[k,e]of num())if(a.n.get(k)!==e.textContent&&(a.n.has(k)||e.matches('.pu')))an(e,[{transform:'scale(1)'},{transform:'scale(1.22)',offset:.4},{transform:'scale(1)'}],260)})};
document.addEventListener('click',e=>{const b=e.target.closest('button');bt=b},true);
/* el botón que guarda muestra que está trabajando; solo si tarda */
let t=0;const espera=()=>{clearTimeout(t);const b=bt;t=setTimeout(()=>{if(b&&b.isConnected&&b.matches('.btn')){b.classList.add('esp');b.setAttribute('aria-busy','true')}},250)},fin=()=>{clearTimeout(t);Q('.esp').forEach(b=>{b.classList.remove('esp');b.removeAttribute('aria-busy')})};
return{antes,luego,espera,fin,chip:e=>poco()||an(e,[{opacity:0,transform:'scale(.9)'},{opacity:1,transform:'none'}],180),no:e=>poco()||an(e,[0,-5,5,-3,3,0].map(x=>({transform:`translateX(${x}px)`})),260,{easing:'ease-out'})}})();
