const CACHE="llpro-v200";
const CORE=["./app-v200.html","./app-v200.js","./styles-v200.css","./manifest-v200.webmanifest","./icon-192.svg","./icon-512.svg","./data/lesson_index_v200.json","./data/mobile_activities_v140.json","./data/teaching_blocks_pro_1_0.json"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith(fetch(e.request,{cache:"no-store"}).then(r=>{if(r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp)).catch(()=>{})}return r}).catch(()=>caches.match(e.request).then(x=>x||caches.match("./app-v200.html"))))});
