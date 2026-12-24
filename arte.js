/* Dibujos de los equipos: piezas 3D propias en eq/. Se cargan una vez para que la lista no parpadee */
{
const url=t=>`eq/${t}.webp?v=1`,vistos={};
window.arte=t=>{if(!vistos[t]){const i=vistos[t]=new Image();i.src=url(t)}return`<img class="art-e" src="${url(t)}" alt="" width="48" height="48" decoding="sync" draggable="false">`};
const en=(t,x,y,s)=>`<image href="${url(t)}" x="${x}" y="${y}" width="${s}" height="${s}"/>`;
window.heroArte=(c='art')=>`<svg class="${c}" viewBox="0 0 180 164" aria-hidden="true"><defs><linearGradient id="maz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A5E94"/><stop offset="1" stop-color="#0B2748"/></linearGradient><linearGradient id="mab" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C6D4E1"/></linearGradient></defs>
<circle cx="92" cy="72" r="66" fill="none" stroke="#fff" stroke-opacity=".08"/><circle cx="92" cy="72" r="50" fill="none" stroke="#fff" stroke-opacity=".08"/>
<ellipse cx="90" cy="153" rx="80" ry="8" fill="#000" opacity=".28"/>
${en('cono',4,12,92)}${en('bal',66,38,70)}${en('molde',122,44,60)}
<rect x="10" y="98" width="164" height="52" rx="9" fill="url(#maz)" stroke="#4E83B8" stroke-width="1.500"/><path d="M10 112h164" stroke="#081B33" stroke-width="2.500"/><path d="M10 114h164" stroke="#5B8FC2" stroke-opacity=".5"/>
<rect x="34" y="106" width="16" height="14" rx="3" fill="#E2BF4E"/><rect x="134" y="106" width="16" height="14" rx="3" fill="#E2BF4E"/><path d="M76 103c0-7 32-7 32 0" fill="none" stroke="#9DB2C6" stroke-width="5" stroke-linecap="round"/>
<g transform="rotate(7 96 128)"><path d="M78 116h40a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H78l-8-8v-16z" fill="url(#mab)"/><circle cx="76.500" cy="132" r="2.600" fill="#0D2A4E"/><path d="M85 122h8v8h-8zM85 134h8v8h-8zM97 122h8v8h-8z" fill="none" stroke="#0D2A4E" stroke-width="2.400"/><path d="M97 134h3v3h-3zM102 138h3v4h-3zM108 122h3v5h-3zM109 131h3v3h-3zM108 138h4v4h-4z" fill="#0D2A4E"/></g></svg>`;
}
