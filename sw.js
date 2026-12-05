const V='dk-v14';
const SHELL=['./','./index.html','./manifest.json','./samsu.png','./Mazkiplay.png','./file_000000002e7c821189d913e26bfa985c.png',
'./css/style.css','./js/boot.js','./js/store.js','./js/config.js','./js/ai.js','./js/chat.js','./js/md.js','./js/canvas.js',
'./js/agent.js','./js/tools.js','./js/dracin.js','./js/offline.js','./js/news.js','./js/remote.js','./js/sysmon.js',
'./js/report.js','./js/commands.js','./js/backup.js',
  './js/c2.js','./js/spy.js','./js/exploit.js','./js/ocr.js','./js/trade.js'
];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='dk-models-v1').map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{
      const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res;
    }).catch(()=>caches.match('./index.html'))));
    return;
  }
  if(/huggingface\.co|cdn\.jsdelivr\.net|pollinations\.ai/.test(u.host)){
    e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{
      const cp=res.clone();caches.open('dk-models-v1').then(c=>c.put(r,cp));return res;
    }).catch(()=>hit)));
    return;
  }
  if(/api\.|r\.jina\.ai|aladhan|coingecko|alternative\.me|ipify|streamelements/.test(u.host)){
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res})
      .catch(()=>caches.match(r)));
  }
});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});