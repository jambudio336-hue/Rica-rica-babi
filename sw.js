const V = "dk4-v2";
const SHELL = [
  "./", "./index.html", "./manifest.json", "./samsu.png", "./Mazkiplay.png",
  "./css/app.css",
  "./js/app.js", "./js/config.js", "./js/store.js", "./js/net.js", "./js/local.js",
  "./js/md.js", "./js/canvas.js", "./js/device.js", "./js/features.js",
  "./js/agent.js", "./js/gate.js", "./js/shell.js", "./js/control.js"
];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).catch(() => {}));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* API model: network-first, fallback cache */
const API = /openrouter\.ai|api\.openai|api\.x\.ai|anthropic|groq\.com|deepseek\.com|mistral\.ai|generativelanguage|ipify|aladhan/;

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);

  if (API.test(u.hostname)) {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => caches.match(r)));
    return;
  }

  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then(res => {
      const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res;
    }).catch(() => caches.match("./index.html")));
    return;
  }

  /* aset + proxy + gambar: cache-first, isi cache di belakang */
  e.respondWith(caches.match(r).then(m => {
    const net = fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => m);
    return m || net;
  }));
});
