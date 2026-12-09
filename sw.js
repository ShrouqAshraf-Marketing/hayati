const C='hayati-6a885e37c8',FILES=['./', 'index.html', 'app.js', 'style.css', 'manifest.webmanifest', 'icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('hayati-')&&x!==C&&x!=='hayati-fonts').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 const font=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';if(u.origin!==location.origin&&!font)return;
 e.respondWith(caches.match(e.request,{ignoreSearch:!font}).then(hit=>hit||fetch(e.request).then(res=>{if(font){const copy=res.clone();caches.open('hayati-fonts').then(c=>c.put(e.request,copy))}return res})))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l[0]?l[0].focus():clients.openWindow('./')))});
