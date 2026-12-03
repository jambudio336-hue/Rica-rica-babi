const V='dk-v13';
const CORE=['./','index.html','css/style.css','samsu.png','Mazkiplay.png','manifest.json',
  'js/boot.js?v=dk-v13','js/store.js','js/ai.js','js/offline.js','js/chat.js','js/canvas.js',
  'js/agent.js','js/tools.js','js/dracin.js','js/github.js'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(CORE).catch(()=>{})).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const keys=await caches.keys();
    const hadPrevious=keys.some(x=>x.startsWith('dk-')&&x!==V);
    await Promise.all(keys.filter(x=>x.startsWith('dk-')&&x!==V).map(x=>caches.delete(x)));
    await self.clients.claim();
    if(hadPrevious){
      const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
      await Promise.all(windows.map(client=>client.navigate(client.url).catch(()=>null)));
    }
  })());
});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==location.origin){ // CDN: cache dulu
    if(/cdn|jsdelivr|cdnjs|esm\.sh|unpkg/.test(u.host)){
      e.respondWith(caches.match(r).then(c=>c||fetch(r).then(x=>{
        const cl=x.clone();caches.open(V).then(cc=>cc.put(r,cl));return x;
      }).catch(()=>c)));
    }
    return;
  }
  e.respondWith(caches.match(r).then(c=>c||fetch(r).then(x=>{
    const cl=x.clone();caches.open(V).then(cc=>cc.put(r,cl));return x;
  }).catch(()=>caches.match('index.html'))));
});
