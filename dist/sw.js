self.addEventListener('install',e=>e.waitUntil(caches.open('dayframe-secure-v3').then(c=>c.addAll(['./','style.css','planner.css','progress.css','planner.js','seed.js','lock.js','app.js','progress.js','sync.js','manifest.json','icon.svg']))))
self.addEventListener('fetch',e=>{if(!new URL(e.request.url).pathname.startsWith('/api/')&&new URL(e.request.url).origin==location.origin&&e.request.method=='GET')e.respondWith(fetch(e.request).then(r=>{if(r.ok&&r.type=='basic'&&!r.redirected){const copy=r.clone();caches.open('dayframe-secure-v3').then(c=>c.put(e.request,copy)).catch(()=>{})}return r}).catch(()=>caches.match(e.request)))})

self.addEventListener('activate',e=>e.waitUntil(Promise.all(['df1','dayframe-secure-v1','dayframe-secure-v2'].map(k=>caches.delete(k)))))
