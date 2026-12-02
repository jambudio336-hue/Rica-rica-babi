import { toast } from "./app.js";
import { DRACIN_SOURCES } from "./config.js";

const PROXY = u => "https://api.allorigins.win/raw?url=" + encodeURIComponent(u);

export function toolView(title, url, note) {
  const w = document.getElementById("tvWrap");
  const body = document.getElementById("tvBody");
  document.getElementById("tvTitle").textContent = title;
  body.innerHTML = "";
  const f = document.createElement("iframe");
  f.src = url;
  f.referrerPolicy = "no-referrer";
  f.allow = "clipboard-read; clipboard-write; fullscreen; camera; microphone; geolocation";
  body.appendChild(f);
  document.getElementById("tvOpen").onclick = () => window.open(url, "_blank");
  w.classList.add("on");
}

export function closeTool() {
  document.getElementById("tvWrap").classList.remove("on");
  document.getElementById("tvBody").innerHTML = "";
}

/* ---------- IMAGE GEN ---------- */
export function imgUrl(prompt, seed = Math.floor(Math.random() * 1e6)) {
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true&seed=${seed}`;
}

/* ---------- TTS DOWNLOAD ---------- */
export async function ttsDownload(text, lang = "id") {
  const chunk = text.slice(0, 190);
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=${lang}&client=tw-ob`;
  try {
    const r = await fetch(PROXY(url));
    if (!r.ok) throw 0;
    const b = await r.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = `kiplay-tts-${Date.now()}.mp3`;
    a.click(); URL.revokeObjectURL(a.href);
    toast("Audio diunduh.");
  } catch { toast("Gagal unduh audio. Pakai tombol putar."); }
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

/* ---------- PRAYER ---------- */
export async function prayer(lat, lon) {
  const d = new Date();
  const ds = `${d.getDate()}-${d.getMonth() + 1}-${d.getFullYear()}`;
  const r = await fetch(`https://api.aladhan.com/v1/timings/${ds}?latitude=${lat}&longitude=${lon}&method=20`);
  const j = await r.json();
  return j.data.timings;
}

/* ---------- DRACIN ---------- */
export function dracin(host) {
  const w = document.getElementById("tvWrap");
  document.getElementById("tvTitle").textContent = "DRACIN";
  document.getElementById("tvOpen").onclick = () => window.open(host, "_blank");
  const body = document.getElementById("tvBody");
  body.innerHTML = `<div style="padding:12px;font-family:monospace;font-size:12px;color:#a68f9b">scraping…</div>`;
  w.classList.add("on");

  fetch(PROXY(host)).then(r => r.text()).then(html => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const cards = [...doc.querySelectorAll("a")].map(a => {
      const img = a.querySelector("img");
      if (!img) return null;
      const src = img.getAttribute("src") || img.dataset.src || "";
      if (!src) return null;
      return { href: new URL(a.getAttribute("href"), host).href, title: (a.getAttribute("title") || img.alt || a.textContent || "").trim().slice(0, 70), img: new URL(src, host).href };
    }).filter(Boolean).slice(0, 40);

    body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:8px;padding:10px"></div>`;
    const grid = body.firstElementChild;
    if (!cards.length) { body.innerHTML = `<div style="padding:14px;color:#a68f9b;font-size:12px">Tidak ada hasil. Coba sumber lain.</div>`; return; }
    cards.forEach(c => {
      const el = document.createElement("button");
      el.style.cssText = "text-align:left;background:#150d14;border:1px solid #3a1220;border-radius:8px;overflow:hidden;padding:0";
      el.innerHTML = `<div style="aspect-ratio:2/3;background:#000;overflow:hidden"><img src="${c.img}" style="width:100%;height:100%;object-fit:cover" loading="lazy" onerror="this.style.display='none'"></div>
        <div style="font-size:10px;padding:5px;color:#d9c3cc;line-height:1.35;max-height:38px;overflow:hidden">${c.title}</div>`;
      el.onclick = () => toolView("DRACIN · putar", c.href);
      grid.appendChild(el);
    });
  }).catch(() => {
    body.innerHTML = `<div style="padding:14px;color:#ff8b9c;font-size:12px">Gagal scrape. <a href="${host}" target="_blank" style="color:#fff">Buka langsung</a></div>`;
  });
}

export { DRACIN_SOURCES };
