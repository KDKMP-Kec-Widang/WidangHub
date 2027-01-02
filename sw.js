const C='widang-v24',F=['./','index.html','app.js','core.js','config.js','pat-light.jpg','pat-dark.jpg','kk.js','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))));
// Tampilan dibuka dari HP dulu (cepat), versi baru diambil di belakang
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.location.origin))return;
 const baru=fetch(e.request).then(r=>{if(r.ok){const k=r.clone();return caches.open(C).then(c=>c.put(e.request,k)).then(()=>r)}return r});
 e.waitUntil(baru.catch(()=>{}));
 e.respondWith(caches.match(e.request).then(ada=>ada||baru))});
