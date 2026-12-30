/* solo muestra avisos y abre la salida al tocarlos; no guarda copias de la app */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}const ya=/^(Salida|Devolución) atendida$/.test(d.t||'');e.waitUntil(self.registration.showNotification(d.t||'Traslado de equipos',{body:d.x||'',tag:d.n||'aviso',renotify:!ya,silent:ya,icon:'salida-192.png',lang:'es',data:{n:d.n||''}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const n=(e.notification.data||{}).n,h=n?'#c='+n:'';e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>{const c=L[0];if(!c)return self.clients.openWindow('./'+h);c.postMessage({abre:n||''});return c.focus()}))});
