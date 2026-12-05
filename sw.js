const V='dk-v25';
const CORE=['./','./index.html','./manifest.json','./samsu.png','./Mazkiplay.png','./css/style.css'];
const OPT=[
'./file_000000002e7c821189d913e26bfa985c.png',
'./js/boot.js','./js/store.js','./js/config.js','./js/ai.js','./js/md.js','./js/chat.js','./js/canvas.js',
'./js/agent.js','./js/tools.js','./js/dracin.js','./js/offline.js','./js/news.js','./js/remote.js',
'./js/sysmon.js','./js/report.js','./js/exploit.js','./js/ocr.js','./js/trade.js','./js/backup.js',
'./js/commands.js','./js/c2.js','./js/spy.js','./js/darkbridge.js'
];

self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(V);
    await c.addAll(CORE).catch(()=>{});
    for(const u of OPT)await c.add(u).catch(()=>{});
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const ks=await caches.keys();
    await Promise.all(ks.filter(k=>k!==V&&k!=='dk-models-v1').map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);

  if(r.mode==='navigate'){
    e.respondWith((async()=>{
      try{return await fetch(r)}
      catch{return (await caches.match('./index.html'))||(await caches.match('./'))||new Response('offline',{status:503})}
    })());
    return;
  }

  if(u.origin===location.origin){
    e.respondWith((async()=>{
      const hit=await caches.match(r);
      if(hit)return hit;
      try{
        const res=await fetch(r);
        if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}
        return res;
      }catch{return new Response('',{status:504})}
    })());
    return;
  }

  if(/huggingface\.co|cdn\.jsdelivr\.net|pollinations\.ai|unpkg\.com/.test(u.host)){
    e.respondWith((async()=>{
      const hit=await caches.match(r);
      if(hit)return hit;
      const res=await fetch(r);
      if(res.ok){const cp=res.clone();caches.open('dk-models-v1').then(c=>c.put(r,cp))}
      return res;
    })());
  }
});

self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
