import { toast } from "./app.js";
import { DRACIN_SOURCES } from "./config.js";

/* rantai proxy publik — tanpa backend */
const PROXIES = [
  u => "https://api.allorigins.win/raw?url=" + encodeURIComponent(u),
  u => "https://api.codetabs.com/v1/proxy?quest=" + encodeURIComponent(u),
  u => "https://corsproxy.io/?url=" + encodeURIComponent(u)
];

export async function grab(url, as = "text") {
  for (const p of PROXIES) {
    try {
      const r = await fetch(p(url));
      if (!r.ok) continue;
      const out = as === "blob" ? await r.blob() : await r.text();
      if (as === "text" && out.length < 40) continue;
      return out;
    } catch {}
  }
  throw new Error("semua proxy gagal");
}

/* ---------- tool view ---------- */
export function toolView(title, url, note) {
  const w = document.getElementById("tvWrap");
  const body = document.getElementById("tvBody");
  document.getElementById("tvTitle").textContent = title;
  body.innerHTML = "";

  const bar = document.createElement("div");
  bar.style.cssText = "display:flex;gap:6px;padding:7px 9px;background:#150a10;border-bottom:1px solid #3a1220;overflow-x:auto";
  bar.innerHTML = `
    <button class="tab on" data-t="asli">Langsung</button>
    <button class="tab" data-t="proxy">Lewat proxy</button>
    <button class="tab" data-t="tab">Buka tab</button>
    ${note ? `<span style="font-size:10px;color:#6d5a64;align-self:center;white-space:nowrap">${note}</span>` : ""}`;

  const f = document.createElement("iframe");
  f.referrerPolicy = "no-referrer";
  f.allow = "clipboard-read; clipboard-write; fullscreen; camera; microphone; geolocation";
  f.style.cssText = "width:100%;height:calc(100% - 40px);border:0;background:#0a0a0a;display:block";

  body.appendChild(bar);
  body.appendChild(f);
  body.style.display = "flex";
  body.style.flexDirection = "column";

  const load = mode => {
    bar.querySelectorAll("[data-t]").forEach(b => b.classList.toggle("on", b.dataset.t === mode));
    if (mode === "asli") f.src = url;
    if (mode === "proxy") f.src = PROXIES[0](url);
    if (mode === "tab") window.open(url, "_blank");
  };

  bar.onclick = e => { const b = e.target.closest("[data-t]"); if (b) load(b.dataset.t); };
  document.getElementById("tvOpen").onclick = () => window.open(url, "_blank");
  load("asli");
  w.classList.add("on");
}

export function closeTool() {
  document.getElementById("tvWrap").classList.remove("on");
  document.getElementById("tvBody").innerHTML = "";
  document.getElementById("tvBody").style.display = "";
}

/* ---------- gambar ---------- */
export function imgUrl(prompt, seed = Math.floor(Math.random() * 1e6)) {
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true&seed=${seed}`;
}

/* ---------- TTS ---------- */
export async function ttsDownload(text, lang = "id") {
  const chunk = text.replace(/```[\s\S]*?```/g, "").slice(0, 190).trim();
  if (!chunk) return toast("Teks kosong.");
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=${lang}&client=tw-ob`;
  try {
    const b = await grab(url, "blob");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = `kiplay-tts-${Date.now()}.mp3`;
    a.click(); URL.revokeObjectURL(a.href);
    toast("Audio diunduh.");
  } catch {
    const u = new SpeechSynthesisUtterance(chunk);
    u.lang = "id-ID";
    speechSynthesis.speak(u);
    toast("Unduhan gagal, diputar langsung.");
  }
}

/* ---------- PDF ---------- */
export function pdf(title, html) {
  const w = window.open("", "_blank");
  if (!w) return toast("Popup diblokir.");
  w.document.write(`<!doctype html><meta charset="utf-8"><title>${title}</title>
  <style>body{font:13px/1.65 system-ui;color:#111;padding:34px;max-width:820px;margin:auto}
  h1{font-size:19px;border-bottom:2px solid #b30d20;padding-bottom:7px}
  h2{font-size:15px;margin-top:20px;color:#7d0616}pre{background:#f4f4f6;padding:10px;border-radius:6px;overflow:auto;font-size:11px}
  code{background:#f0f0f3;padding:1px 4px;border-radius:3px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:5px}
  @media print{body{padding:0}}</style>${html}`);
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 420);
}

/* ---------- sholat ---------- */
export async function prayer(lat, lon) {
  const d = new Date();
  const ds = `${d.getDate()}-${d.getMonth() + 1}-${d.getFullYear()}`;
  const r = await fetch(`https://api.aladhan.com/v1/timings/${ds}?latitude=${lat}&longitude=${lon}&method=20`);
  const j = await r.json();
  return j.data.timings;
}

/* ---------- dracin (cache lokal) ---------- */
const DKEY = "dk4_dracin";

function dracinCache() {
  try { return JSON.parse(localStorage.getItem(DKEY) || "{}"); } catch { return {}; }
}

export function dracin(host) {
  const w = document.getElementById("tvWrap");
  const body = document.getElementById("tvBody");
  body.style.display = "block";
  document.getElementById("tvTitle").textContent = "DRACIN";
  document.getElementById("tvOpen").onclick = () => window.open(host, "_blank");

  const cache = dracinCache();
  const paint = (items, stale) => {
    body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:8px;padding:10px"></div>
      ${stale ? `<div style="padding:0 10px 10px;font-size:10.5px;color:#6d5a64">cache lokal · ${new Date(stale).toLocaleString("id-ID")}</div>` : ""}`;
    const grid = body.firstElementChild;
    if (!items.length) {
      body.innerHTML = `<div style="padding:14px;color:#a68f9b;font-size:12px">Tidak ada hasil. Coba sumber lain lewat tombol ↗</div>`;
      return;
    }
    items.forEach(c => {
      const el = document.createElement("button");
      el.style.cssText = "text-align:left;background:#150d14;border:1px solid #3a1220;border-radius:8px;overflow:hidden;padding:0";
      el.innerHTML = `<div style="aspect-ratio:2/3;background:#000;overflow:hidden"><img src="${c.img}" style="width:100%;height:100%;object-fit:cover" loading="lazy" onerror="this.style.display='none'"></div>
        <div style="font-size:10px;padding:5px;color:#d9c3cc;line-height:1.35;max-height:38px;overflow:hidden">${c.title}</div>`;
      el.onclick = () => toolView("DRACIN · putar", c.href, c.title);
      grid.appendChild(el);
    });
  };

  if (cache[host]) { paint(cache[host].items, cache[host].at); }
  else body.innerHTML = `<div style="padding:12px;font-family:monospace;font-size:12px;color:#a68f9b">scraping…</div>`;
  w.classList.add("on");

  grab(host).then(html => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const items = [...doc.querySelectorAll("a")].map(a => {
      const img = a.querySelector("img");
      if (!img) return null;
      const src = img.getAttribute("src") || img.dataset.src || img.getAttribute("data-original") || "";
      const href = a.getAttribute("href");
      if (!src || !href) return null;
      try {
        return {
          href: new URL(href, host).href,
          img: new URL(src, host).href,
          title: (a.getAttribute("title") || img.alt || a.textContent || "").trim().slice(0, 70)
        };
      } catch { return null; }
    }).filter(Boolean).slice(0, 60);

    if (items.length) {
      const c = dracinCache();
      c[host] = { at: Date.now(), items };
      try { localStorage.setItem(DKEY, JSON.stringify(c)); } catch {}
      paint(items);
    } else if (!cache[host]) {
      body.innerHTML = `<div style="padding:14px;color:#ff8b9c;font-size:12px">Gagal scrape. <a href="${host}" target="_blank" style="color:#fff">Buka langsung</a></div>`;
    }
  }).catch(() => {
    if (!cache[host]) body.innerHTML = `<div style="padding:14px;color:#ff8b9c;font-size:12px">Gagal scrape (offline?). <a href="${host}" target="_blank" style="color:#fff">Buka langsung</a></div>`;
  });
}

export { DRACIN_SOURCES };
