import { SUGGESTIONS, PROVIDERS, FALLBACK_MODELS, APP } from "./config.js";
import * as S from "./store.js";
import * as net from "./net.js";
import * as md from "./md.js";
import * as cv from "./canvas.js";
import * as dev from "./device.js";
import * as ft from "./features.js";
import * as gate from "./gate.js";
import { LOCALS, load as loadLocal, loaded as localLoaded, unload as unloadLocal, del as delLocal } from "./local.js";
import { open as openAgent, close as closeAgent } from "./agent.js";
import { panel as controlPanel } from "./control.js";

const $ = id => document.getElementById(id);
export function toast(t, ms = 2200) {
  const el = $("toast");
  el.textContent = t; el.classList.add("on");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("on"), ms);
}

let atts = [], streaming = false, deviceTorchActive = false;

/* ---------------- BOOT ---------------- */
$("app").classList.add("on");
gate.init(() => {
  $("gate").classList.add("hide");
  $("boot").classList.remove("hide");
  const wait = gate.bootLines();
  setTimeout(() => { $("boot").classList.add("hide"); paintAll(); render(); }, wait);
});
setTimeout(() => $("app").classList.add("on"), 60);

/* ---------------- RENDER ---------------- */
function hero() {
  return `<div id="hero"><div class="hero-t">DARK<span>K1P</span>L4Y</div>
  <div class="hero-s">Mesin tanpa sensor. Pilih arah, atau tulis perintah brutal lo sendiri.</div>
  <div class="sugg">${SUGGESTIONS.map(([a, b]) => `<button data-s="${b}"><b>${a}</b>${b}</button>`).join("")}</div></div>`;
}

function bubble(m) {
  const isU = m.role === "user";
  const body = isU ? md.md(m.content).replace(/<pre[\s\S]*?<\/pre>/g, x => x) : md.md(m.content);
  return `<div class="msg ${isU ? "user" : "ai"}">
    <div class="who">${isU ? "LO" : "DARKK1P4Y"}</div>
    <div class="bubble">${body}</div>
    ${isU ? "" : `<div class="acts"><button data-act="copy">copy</button><button data-act="pdf">pdf</button><button data-act="tts">tts</button><button data-act="canvas">canvas</button><button data-act="regen">ulang</button></div>`}
  </div>`;
}

function render() {
  const c = S.chat();
  const box = $("msgs");
  box.innerHTML = c.msgs.length ? c.msgs.map(bubble).join("") : hero();
  box.scrollTop = box.scrollHeight;
  paintList();
  $("compEngine").textContent = S.settings.engine === "local"
    ? (localLoaded() || "lokal") : (S.settings.provider + " · " + (S.settings.model || "auto"));
}

function paintList() {
  $("chatList").innerHTML = S.chats.map(c =>
    `<button class="chat-item ${c.id === S.activeId ? "on" : ""}" data-c="${c.id}">${md.escape(c.title)}</button>`).join("");
}

function paintAll() {
  $("stat").className = "dot " + (navigator.onLine ? "on" : "off");
  $("engLabel").textContent = S.settings.engine;
  $("canvasChip").classList.toggle("on", S.settings.canvas);
  $("webChip").classList.toggle("on", S.settings.web);
  $("deepChip").classList.toggle("on", S.settings.deep);
}

/* ---------------- COMPOSER ---------------- */
const ta = $("ta");
function autoGrow() { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 132) + "px"; }
ta.addEventListener("input", autoGrow);
ta.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
});

$("sendBtn").addEventListener("click", send);
$("stopBtn").addEventListener("click", () => { net.abort(); streaming = false; });

$("attachBtn").addEventListener("click", () => $("fileInput").click());
$("fileInput").addEventListener("change", e => addFiles([...e.target.files]));

$("canvasChip").addEventListener("click", () => { S.settings.canvas = !S.settings.canvas; S.saveSettings(); paintAll(); });
$("webChip").addEventListener("click", () => { S.settings.web = !S.settings.web; S.saveSettings(); paintAll(); });
$("deepChip").addEventListener("click", () => { S.settings.deep = !S.settings.deep; S.saveSettings(); paintAll(); });

async function addFiles(files) {
  for (const f of files) {
    if (f.type.startsWith("image/")) {
      const b64 = await compress(f);
      atts.push({ kind: "img", name: f.name, data: b64 });
    } else if (f.type === "application/pdf") {
      atts.push({ kind: "pdf", name: f.name, text: await pdfText(f) });
    } else {
      atts.push({ kind: "txt", name: f.name, text: (await f.text()).slice(0, 20000) });
    }
  }
  paintAtt();
}
function paintAtt() {
  $("att").innerHTML = atts.map((a, i) =>
    `<div class="att-i">${a.kind === "img" ? `<img src="${a.data}">` : `<div style="font-size:8px;padding:3px;color:#ff8b9c;font-family:monospace">${md.escape(a.name).slice(0, 10)}</div>`}<button data-x="${i}">✕</button></div>`).join("");
}
$("att").addEventListener("click", e => {
  const i = e.target.dataset.x;
  if (i != null) { atts.splice(+i, 1); paintAtt(); }
});

function compress(file) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const max = 1280, r = Math.min(max / img.width, max / img.height, 1);
      const c = document.createElement("canvas");
      c.width = img.width * r; c.height = img.height * r;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", 0.82));
    };
    img.src = URL.createObjectURL(file);
  });
}
async function pdfText(file) {
  try {
    const pdfjs = await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.worker.min.mjs";
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    let out = "";
    for (let p = 1; p <= Math.min(doc.numPages, 12); p++) {
      const pg = await doc.getPage(p);
      const c = await pg.getTextContent();
      out += c.items.map(i => i.str).join(" ") + "\n";
    }
    return out.slice(0, 12000);
  } catch { return "(gagal baca PDF)"; }
}

/* ---------------- SEND ---------------- */
async function send() {
  if (streaming) return;
  const text = ta.value.trim();
  if (!text && !atts.length) return;
  if (S.settings.engine === "cloud" && !netKeyOk()) return openSheet("key");

  const c = S.chat();
  let content = text;
  if (atts.length) {
    content += "\n\n[LAMPIRAN]";
    atts.forEach(a => {
      if (a.kind === "img") content += `\n- gambar: ${a.name}`;
      else content += `\n- file ${a.name}:\n\`\`\`\n${a.text.slice(0, 8000)}\n\`\`\``;
    });
  }
  const imgs = atts.filter(a => a.kind === "img").map(a => a.data);

  c.msgs.push({ role: "user", content });
  if (c.title === "Sesi baru") { c.title = (text || atts[0]?.name || "Sesi").slice(0, 42); S.saveChats(); }
  ta.value = ""; autoGrow(); atts = []; paintAtt();
  render();

  const aiMsg = { role: "assistant", content: "" };
  c.msgs.push(aiMsg);
  render();
  const nodes = $("msgs").querySelectorAll(".msg");
  const node = nodes[nodes.length - 1];
  node.querySelector(".bubble").innerHTML = `<div class="typing"><i></i><i></i><i></i></div>`;

  streaming = true;
  $("sendBtn").hidden = true; $("stopBtn").hidden = false;

  const system = (await import("./config.js")).sysPrompt({
    canvas: S.settings.canvas, deep: S.settings.deep, news: S.settings.web, memory: S.memory
  });

  const history = c.msgs.slice(0, -1).map(m => ({ role: m.role, content: m.content }));
  let acc = "";

  const onTok = t => {
    acc += t;
    node.querySelector(".bubble").innerHTML = md.md(acc) + `<span class="cur">▌</span>`;
    $("msgs").scrollTop = $("msgs").scrollHeight;
  };

  try {
    if (S.settings.engine === "local") {
      const { run } = await import("./local.js");
      if (!localLoaded()) throw new Error("Model lokal belum dimuat. Buka Setelan → Model Offline.");
      await run(system, history, onTok);
    } else {
      const msgs = [{ role: "system", content: system }, ...history];
      if (imgs.length) msgs[msgs.length - 1] = { role: "user", content: [
        { type: "text", text: content },
        ...imgs.map(u => ({ type: "image_url", image_url: { url: u } }))
      ]};
      if (S.settings.autoRotate) await net.autoRun(msgs, onTok, () => {}, e => { throw e; });
      else await net.stream(msgs, {}, onTok, () => {}, e => { throw e; });
    }
  } catch (e) {
    acc = acc || `⚠ **${e.message}**`;
  } finally {
    aiMsg.content = acc;
    S.saveChats();
    streaming = false;
    $("sendBtn").hidden = false; $("stopBtn").hidden = true;
    render();
    if (S.settings.canvas && /```[\w+-]+ [\w./-]+/.test(acc)) cv.open(acc);
    if (S.settings.sound) beep();
  }
}

function netKeyOk() {
  if (S.settings.engine !== "cloud") return true;
  if (S.settings.provider === "openrouter") return !!(S.keys.openrouter || S.settings.key);
  return !!S.keys[S.settings.provider];
}

function beep() {
  try {
    const a = new (window.AudioContext || window.webkitAudioContext)();
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.value = 740; o.connect(g); g.connect(a.destination);
    g.gain.setValueAtTime(0.05, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.12);
    o.start(); o.stop(a.currentTime + 0.13);
  } catch {}
}

/* ---------------- MESSAGE ACTIONS ---------------- */
$("msgs").addEventListener("click", e => {
  const s = e.target.closest("[data-s]");
  if (s) { ta.value = s.dataset.s; autoGrow(); send(); return; }
  const cp = e.target.closest("[data-copy]");
  if (cp) {
    const code = cp.closest("pre").querySelector("code").textContent;
    navigator.clipboard.writeText(code); toast("Kode disalin."); return;
  }
  const act = e.target.closest("[data-act]");
  if (!act) return;
  const msg = act.closest(".msg");
  const all = [...$("msgs").querySelectorAll(".msg.ai")];
  const idx = all.indexOf(msg);
  const c = S.chat();
  const aiMsgs = c.msgs.filter(m => m.role === "assistant");
  const m = aiMsgs[idx];
  if (!m) return;

  if (act.dataset.act === "copy") { navigator.clipboard.writeText(m.content); toast("Disalin."); }
  if (act.dataset.act === "pdf") ft.pdf("DarkK1pL4Y Output", md.md(m.content));
  if (act.dataset.act === "tts") ft.ttsDownload(m.content);
  if (act.dataset.act === "canvas") { if (!cv.open(m.content)) toast("Tidak ada artefak kode."); }
  if (act.dataset.act === "regen") { c.msgs.splice(c.msgs.indexOf(m), 1); S.saveChats(); render(); ta.value = c.msgs[c.msgs.length - 1]?.content || ""; send(); }
});

/* ---------------- SIDEBAR ---------------- */
$("menuBtn").addEventListener("click", () => { $("side").classList.add("on"); $("scrim").classList.add("on"); });
$("scrim").addEventListener("click", () => { $("side").classList.remove("on"); $("scrim").classList.remove("on"); });
$("newChat").addEventListener("click", () => { S.newChat(); render(); $("side").classList.remove("on"); $("scrim").classList.remove("on"); });
$("chatList").addEventListener("click", e => {
  const b = e.target.closest("[data-c]");
  if (b) { S.setActive(b.dataset.c); render(); $("side").classList.remove("on"); $("scrim").classList.remove("on"); }
});
$("wipe").addEventListener("click", () => { if (confirm("Hapus semua chat, memori, dan setelan?")) S.wipeAll(); });

/* ---------------- HEADER ---------------- */
$("agentBtn").addEventListener("click", openAgent);
$("canvasBtn").addEventListener("click", () => { S.settings.canvas = !S.settings.canvas; S.saveSettings(); paintAll(); toast("Canvas " + (S.settings.canvas ? "AKTIF" : "mati")); });
$("toolsBtn").addEventListener("click", () => openSheet("tools"));
$("setBtn").addEventListener("click", () => openSheet("settings"));
$("openKey").addEventListener("click", () => openSheet("key"));
$("openMem").addEventListener("click", () => openSheet("memory"));
$("openDevice").addEventListener("click", () => openSheet("device"));
$("openControl").addEventListener("click", () => openSheet("control"));

/* ---------------- SHEETS ---------------- */
const sheet = $("sheet"), sheetBody = $("sheetBody");
$("sheetClose").addEventListener("click", () => sheet.classList.remove("on"));
sheet.addEventListener("click", e => { if (e.target === sheet) sheet.classList.remove("on"); });

function openSheet(kind) {
  sheet.classList.add("on");
  sheetBody.innerHTML = "";
  if (kind === "settings") return sheetSettings();
  if (kind === "key") return sheetKey();
  if (kind === "memory") return sheetMemory();
  if (kind === "device") return sheetDevice();
  if (kind === "tools") return sheetTools();
  if (kind === "models") return sheetModels();
  if (kind === "control") return controlPanel();
}

function sheetSettings() {
  $("sheetTitle").textContent = "Setelan";
  sheetBody.innerHTML = `
  <div class="field"><label>ENGINE</label>
    <div class="row">
      <button class="sheet-btn ${S.settings.engine === "cloud" ? "red" : ""}" id="engCloud">☁ Cloud</button>
      <button class="sheet-btn ${S.settings.engine === "local" ? "red" : ""}" id="engLocal">💾 Offline</button>
    </div></div>
  <div class="field"><label>MODEL (OFFLINE)</label>
    <button class="sheet-btn" id="openModels">Buka manajer model lokal →</button>
    <small>Model diunduh sekali, lalu jalan penuh tanpa internet.</small></div>
  <div class="field"><label>TEMPERATURE — ${S.settings.temp}</label>
    <input type="range" id="temp" min="0" max="1.5" step="0.05" value="${S.settings.temp}"></div>
  <div class="field"><label>MAX TOKEN</label>
    <input type="number" id="maxTok" min="256" max="32768" step="256" value="${S.settings.maxTok}"></div>
  <div class="field"><label>OPSI</label>
    <button class="sheet-btn" id="tgStream">Streaming: ${S.settings.stream ? "ON" : "OFF"}</button>
    <button class="sheet-btn" id="tgSound">Suara notif: ${S.settings.sound ? "ON" : "OFF"}</button>
    <button class="sheet-btn" id="tgSpeak">Suara baca (Kiplay): ${S.settings.speak ? "ON" : "OFF"}</button>
    <button class="sheet-btn" id="tgRotate">Auto ganti model saat limit: ${S.settings.autoRotate ? "ON" : "OFF"}</button>
  </div>
  <button class="sheet-btn red" id="saveSet">SIMPAN</button>`;

  $("engCloud").onclick = () => { S.settings.engine = "cloud"; S.saveSettings(); sheetSettings(); paintAll(); };
  $("engLocal").onclick = () => { S.settings.engine = "local"; S.saveSettings(); sheetSettings(); paintAll(); };
  $("openModels").onclick = () => sheetModels();
  $("temp").oninput = e => { S.settings.temp = +e.target.value; e.target.previousElementSibling.textContent = `TEMPERATURE — ${e.target.value}`; };
  $("maxTok").oninput = e => S.settings.maxTok = +e.target.value;
  $("tgStream").onclick = e => { S.settings.stream = !S.settings.stream; e.target.textContent = `Streaming: ${S.settings.stream ? "ON" : "OFF"}`; };
  $("tgSound").onclick = e => { S.settings.sound = !S.settings.sound; e.target.textContent = `Suara notif: ${S.settings.sound ? "ON" : "OFF"}`; };
  $("tgSpeak").onclick = e => { S.settings.speak = !S.settings.speak; e.target.textContent = `Suara baca (Kiplay): ${S.settings.speak ? "ON" : "OFF"}`; };
  $("tgRotate").onclick = e => { S.settings.autoRotate = !S.settings.autoRotate; e.target.textContent = `Auto ganti model saat limit: ${S.settings.autoRotate ? "ON" : "OFF"}`; };
  $("saveSet").onclick = () => { S.saveSettings(); toast("Tersimpan."); sheet.classList.remove("on"); paintAll(); };
}

function sheetKey() {
  $("sheetTitle").textContent = "API Key & Provider";
  const opts = Object.entries(PROVIDERS).map(([k, v]) => `<option value="${k}" ${S.settings.provider === k ? "selected" : ""}>${v.label}</option>`).join("");
  sheetBody.innerHTML = `
  <div class="field"><label>PROVIDER</label><select id="prov">${opts}</select>
    <small>OpenRouter punya banyak model gratis. Provider lain pakai key lo sendiri.</small></div>
  <div class="field"><label>API KEY</label><input id="keyIn" type="password" placeholder="sk-..." value="${S.keys[S.settings.provider] || ""}"></div>
  <div class="field"><label>BASE URL (opsional)</label><input id="baseIn" placeholder="https://..." value="${S.settings.base}"></div>
  <div class="field"><label>MODEL</label><input id="modelIn" placeholder="isi manual atau pilih" value="${S.settings.model}">
    <button class="sheet-btn" id="fetchM">Muat daftar model gratis →</button></div>
  <div id="modelList"></div>
  <button class="sheet-btn red" id="saveKey">SIMPAN</button>`;

  $("prov").onchange = e => { S.settings.provider = e.target.value; S.saveSettings(); sheetKey(); };
  $("fetchM").onclick = async () => {
    $("modelList").innerHTML = "<small>memuat…</small>";
    const list = await net.listModels();
    $("modelList").innerHTML = (list.length ? list : FALLBACK_MODELS)
      .slice(0, 60).map(m => `<button class="sheet-btn" data-m="${m}" style="font-size:11px">${m}</button>`).join("");
  };
  $("modelList").onclick = e => {
    const b = e.target.closest("[data-m]");
    if (b) { $("modelIn").value = b.dataset.m; }
  };
  $("saveKey").onclick = () => {
    const k = $("keyIn").value.trim();
    if (k) S.keys[S.settings.provider] = k;
    S.settings.base = $("baseIn").value.trim();
    S.settings.model = $("modelIn").value.trim();
    S.saveKeys(); S.saveSettings();
    toast("Key disimpan."); sheet.classList.remove("on"); paintAll();
  };
}

function sheetMemory() {
  $("sheetTitle").textContent = "Memori";
  sheetBody.innerHTML = `<div class="field"><label>TAMBAH FAKTA</label>
    <input id="memIn" placeholder="cth: gue suka output bahasa Jawa"></div>
  <button class="sheet-btn red" id="memAdd">TAMBAH</button>
  <div id="memList">${S.memory.map((m, i) => `<div class="kv"><span>${md.escape(m)}</span><b><button data-rm="${i}">hapus</button></b></div>`).join("")}</div>`;
  $("memAdd").onclick = () => {
    const v = $("memIn").value.trim();
    if (!v) return;
    S.memory.push(v); S.saveMemory(); sheetMemory();
  };
  $("memList").onclick = e => {
    const i = e.target.dataset.rm;
    if (i != null) { S.memory.splice(+i, 1); S.saveMemory(); sheetMemory(); }
  };
}

async function sheetDevice() {
  $("sheetTitle").textContent = "Device & Izin";
  sheetBody.innerHTML = `<small>memindai…</small>`;
  const d = await dev.info();
  sheetBody.innerHTML = `
  ${Object.entries(d).map(([k, v]) => `<div class="kv"><b>${k.toUpperCase()}</b><span>${md.escape(String(v))}</span></div>`).join("")}
  <div class="field" style="margin-top:14px"><label>KONTROL</label>
    <button class="sheet-btn" id="dPerm">🔓 Minta semua izin (sekali saja)</button>
    <button class="sheet-btn" id="dTorch">🔆 Toggle flash</button>
    <button class="sheet-btn" id="dStrobe">⚡ Strobe flash</button>
    <button class="sheet-btn" id="dVib">📳 Getar</button>
    <button class="sheet-btn" id="dLoc">📍 Lokasi + waktu sholat</button>
    <button class="sheet-btn" id="dBat">🔋 Sisa baterai</button>
    <button class="sheet-btn" id="dWake">👁 Wake lock</button>
  </div>`;
  $("dPerm").onclick = async () => {
    const granted = await dev.askPermissions();
    toast(granted.length ? "Permintaan izin selesai: " + granted.join(", ") : "Tidak ada izin yang berhasil diberikan.");
  };
  $("dTorch").onclick = async () => {
    deviceTorchActive = !deviceTorchActive;
    const ok = await dev.torch(deviceTorchActive);
    if (!ok) deviceTorchActive = false;
    toast(ok ? "Flash nyala" : "Flash mati / tidak tersedia");
  };
  $("dStrobe").onclick = () => { dev.strobe(); toast("Strobe dimulai; pastikan flash aman digunakan."); };
  $("dVib").onclick = () => { if (navigator.vibrate) { dev.vib([300, 120, 300, 120, 500]); toast("Getar dijalankan."); } else toast("Getar tidak didukung browser/perangkat."); };
  $("dBat").onclick = async () => { const b = await dev.battery(); toast(b == null ? "Baterai tidak terbaca" : `Baterai: ${b}%`); };
  $("dWake").onclick = () => dev.wakeLock();
  $("dLoc").onclick = () => {
    if (!navigator.geolocation) return toast("Geolocation tidak didukung browser.");
    navigator.geolocation.getCurrentPosition(async p => {
    try {
      const t = await ft.prayer(p.coords.latitude, p.coords.longitude);
      sheetBody.insertAdjacentHTML("afterbegin", `<div class="kv"><b>SHOLAT</b><span>Subuh ${t.Fajr} · Dzuhur ${t.Dhuhr} · Ashar ${t.Asr} · Maghrib ${t.Maghrib} · Isya ${t.Isha}</span></div>`);
    } catch { toast("Gagal ambil jadwal."); }
    }, () => toast("Lokasi ditolak atau izin lokasi belum diberikan."), { enableHighAccuracy: true });
  };
}

function sheetTools() {
  $("sheetTitle").textContent = "Tools";
  sheetBody.innerHTML = `
  <button class="sheet-btn" id="tCheck">🌐 Check Website <small>— web-check.xyz</small></button>
  <button class="sheet-btn" id="tOsint">🕵 OSINT <small>— osint4all</small></button>
  <button class="sheet-btn" id="tDracin">🎬 Dracin <small>— scrape & tonton</small></button>
  <button class="sheet-btn" id="tImg">🖼 Buat Gambar</button>
  <button class="sheet-btn" id="tTts">🔊 Teks → Audio</button>
  <button class="sheet-btn" id="tPdf">📄 Output → PDF</button>
  <button class="sheet-btn" id="tVuln">🛡 Template Laporan Kerentanan</button>
  <button class="sheet-btn" id="tShell">⌨ Perintah Cepat</button>`;

  $("tCheck").onclick = () => { sheet.classList.remove("on"); ft.toolView("CHECK WEBSITE", "https://web-check.xyz/"); };
  $("tOsint").onclick = () => { sheet.classList.remove("on"); ft.toolView("OSINT", "https://osint4all.com/tool/"); };
  $("tDracin").onclick = () => {
    $("sheetTitle").textContent = "PILIH SUMBER DRACIN";
    sheetBody.innerHTML = ft.DRACIN_SOURCES.map((s, i) =>
      `<button class="sheet-btn" data-dracin="${i}">${md.escape(s.name)}</button>`
    ).join("") || "<small>Sumber belum tersedia.</small>";
    sheetBody.onclick = e => {
      const b = e.target.closest("[data-dracin]");
      if (!b) return;
      const source = ft.DRACIN_SOURCES[Number(b.dataset.dracin)];
      if (!source) return;
      sheet.classList.remove("on");
      ft.dracin(source.url);
    };
  };
  $("tImg").onclick = () => {
    const p = prompt("Prompt gambar:");
    if (!p) return;
    const u = ft.imgUrl(p);
    ta.value = `Buatkan gambar: ${p}\n\n![gambar](${u})`;
    sheet.classList.remove("on"); autoGrow(); send();
  };
  $("tTts").onclick = () => {
    const c = S.chat().msgs.filter(m => m.role === "assistant").pop();
    if (!c) return toast("Belum ada output.");
    ft.ttsDownload(c.content);
  };
  $("tPdf").onclick = () => {
    const c = S.chat().msgs.filter(m => m.role === "assistant").pop();
    if (!c) return toast("Belum ada output.");
    ft.pdf("Laporan", md.md(c.content));
  };
  $("tVuln").onclick = () => {
    ta.value = "Buat laporan kerentanan profesional: Executive Summary, Scope, Metodologi, Temuan (judul, CVE/CVSS, bukti, dampak, remediasi), Risk Matrix, Lampiran. Target: ";
    sheet.classList.remove("on"); autoGrow(); ta.focus();
  };
  $("tShell").onclick = () => {
    sheet.classList.remove("on");
    ta.value = "Jalankan rangkaian perintah: "; autoGrow(); ta.focus();
  };
}

function sheetModels() {
  $("sheetTitle").textContent = "Model Offline";
  sheetBody.innerHTML = `<small style="display:block;margin-bottom:10px;line-height:1.6">
    Model berjalan di perangkat lo lewat WebAssembly. Unduh sekali saat online, setelah itu penuh offline.
    Butuh RAM sesuai label. Jangan tutup app saat mengunduh.</small>
    ${LOCALS.map(m => `<div class="mdl" data-id="${m.id}">
      <div><b>${m.name}</b><small>${m.size} · RAM ${m.ram} · ${m.tag}</small><div class="bar"><i></i></div></div>
      <button data-load="${m.id}">UNDUH</button>
      <button data-del="${m.id}">🗑</button>
    </div>`).join("")}`;

  sheetBody.onclick = async e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.del) { await delLocal(LOCALS.find(m => m.id === b.dataset.del)); toast("Dihapus."); sheetModels(); return; }
    if (!b.dataset.load) return;
    const model = LOCALS.find(m => m.id === b.dataset.load);
    const row = b.closest(".mdl");
    const bar = row.querySelector(".bar i");
    b.textContent = "…"; b.disabled = true;
    row.classList.add("done");
    try {
      await loadLocal(model, (l, t) => { bar.style.width = Math.min(100, (l / t) * 100) + "%"; });
      S.settings.engine = "local"; S.saveSettings();
      toast("Model siap. Engine dipindah ke offline.");
      paintAll(); render();
    } catch (err) {
      toast("Gagal: " + err.message);
      row.classList.remove("done");
    }
    b.disabled = false;
    b.textContent = "PAKAI";
    b.onclick = () => { S.settings.engine = "local"; S.saveSettings(); toast("Engine offline aktif."); paintAll(); render(); };
  };
}

/* ---------------- TOOL VIEW CLOSE ---------------- */
$("tvClose").addEventListener("click", ft.closeTool);

/* ---------------- MISC ---------------- */
addEventListener("online", paintAll);
addEventListener("offline", paintAll);
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

document.addEventListener("click", e => {
  const a = e.target.closest(".bubble a");
  if (a && a.href.startsWith(location.origin) === false) { a.target = "_blank"; }
});
