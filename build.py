import pathlib,hashlib
r=pathlib.Path(__file__).parent; s=r/'src'; d=r/'dist'
js="\n".join((s/f).read_text() for f in ['core.js','content.js','storage.js','app.js','views.js','more.js','reflect.js','local.js'])+"\nrender();boot();\n"
(d/'app.js').write_text(js); (d/'style.css').write_text((s/'style.css').read_text())
(d/'index.html').write_text('''<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com">
<title>حياتي HAYATI</title><meta name="theme-color" content="#556b2f">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.svg"><link rel="apple-touch-icon" href="icon-192.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri&family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Reem+Kufi:wght@500;600;700&display=swap">
<link rel="stylesheet" href="style.css"></head>
<body><div id="app"><nav aria-label="الأقسام"></nav><main></main></div><dialog id="dlg"></dialog><div id="toast"></div><script src="app.js"></script></body></html>
''')
(d/'manifest.webmanifest').write_text('''{"id":"./","name":"حياتي HAYATI","short_name":"حياتي","lang":"ar","dir":"rtl","start_url":"./","scope":"./","display":"standalone","background_color":"#fbfbf7","theme_color":"#556b2f",
"icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]}
''')
files=['./','index.html','app.js','style.css','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png']
ver=hashlib.sha1(b''.join((d/f).read_bytes() for f in files[1:])).hexdigest()[:10]
(d/'sw.js').write_text('''const C='hayati-%s',FILES=%s;
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('hayati-')&&x!==C&&x!=='hayati-fonts').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 const font=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';if(u.origin!==location.origin&&!font)return;
 e.respondWith(caches.match(e.request,{ignoreSearch:!font}).then(hit=>hit||fetch(e.request).then(res=>{if(font){const copy=res.clone();caches.open('hayati-fonts').then(c=>c.put(e.request,copy))}return res})))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l[0]?l[0].focus():clients.openWindow('./')))});
'''%(ver,files))
(d/'README.md').write_text('''# حياتي HAYATI
تطبيق شخصي يعمل على الجهاز. البيانات في المتصفح (IndexedDB) ولا تُرفع إلى GitHub.

## النشر على GitHub Pages
1. أنشئي مستودعًا عامًا (Public) باسم hayati.
2. Add file ← Upload files، وارفعي كل ملفات هذا المجلد، ثم Commit.
3. Settings ← Pages ← Deploy from a branch ← main ← /(root) ← Save.
4. بعد دقائق افتحي https://USERNAME.github.io/hayati/ على Chrome في الموبايل.
5. من قائمة Chrome: تثبيت التطبيق / Add to Home screen.
''')
