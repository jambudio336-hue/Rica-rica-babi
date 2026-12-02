import { sysPrompt } from "./config.js";
import { settings, memory, saveSettings } from "./store.js";
import * as net from "./net.js";

const el = id => document.getElementById(id);
const agent = el("agent"), log = el("agLog"), state = el("agState");
let recog = null, listening = false, speaking = false, hist = [], busy = false, greetDone = false;

/* ---------- suara ---------- */
let voices = [];
function loadVoices() { voices = speechSynthesis.getVoices(); }
speechSynthesis.onvoiceschanged = loadVoices;
loadVoices();

function pickVoice() {
  if (!voices.length) loadVoices();
  const id = voices.filter(v => /id[-_]ID/i.test(v.lang));
  const prefer = ["Damayanti", "Google Bahasa Indonesia", "Gadis", "Andika", "female"];
  for (const p of prefer) {
    const v = id.find(x => x.name.toLowerCase().includes(p.toLowerCase()));
    if (v) return v;
  }
  return id[0] || voices.find(v => /id/i.test(v.lang)) || voices[0] || null;
}

export function say(text, force) {
  if (!settings.speak && !force) return;
  speechSynthesis.cancel();
  const clean = text.replace(/```[\s\S]*?```/g, " kode sudah dikirim di layar ").replace(/[*_#>`]/g, "").slice(0, 460);
  const u = new SpeechSynthesisUtterance(clean);
  const v = pickVoice();
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "id-ID";
  u.rate = 1.02; u.pitch = 1.16; u.volume = 1;
  u.onstart = () => { speaking = true; state.textContent = "berbicara"; state.classList.add("live"); };
  u.onend = () => { speaking = false; state.textContent = "siaga"; state.classList.remove("live"); };
  speechSynthesis.speak(u);
}

/* ---------- api bunyi ---------- */
function beep(f = 520, d = 0.06) {
  try {
    const a = new (window.AudioContext || window.webkitAudioContext)();
    const o = a.createOscillator(), g = a.createGain();
    o.frequency.value = f; o.type = "triangle"; o.connect(g); g.connect(a.destination);
    g.gain.setValueAtTime(0.06, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d);
    o.start(); o.stop(a.currentTime + d);
  } catch {}
}

/* ---------- api ---------- */
async function ask(text) {
  if (busy) return;
  busy = true;
  state.textContent = "berpikir"; state.classList.add("live");
  add("u", text);
  hist.push({ role: "user", content: text });
  const node = add("k", "");
  const sys = sysPrompt({ mode: "kiplay", memory });
  let acc = "";

  const onTok = t => { acc += t; node.innerHTML = fmt(acc); log.scrollTop = log.scrollHeight; };
  try {
    if (settings.engine === "local") {
      const { run, loaded } = await import("./local.js");
      if (!loaded()) throw new Error("Model lokal belum dimuat. Buka Setelan → Model Offline.");
      await run(sys, hist, onTok);
    } else {
      await net.stream(net.msgs(sys, hist.slice(-12)), {}, onTok, () => {}, e => { throw e; });
    }
    hist.push({ role: "assistant", content: acc });
    say(acc);
  } catch (e) {
    node.innerHTML = `<i style="opacity:.8">⚠ ${e.message}</i>`;
  } finally {
    busy = false; state.textContent = "siaga"; state.classList.remove("live");
  }
}

function fmt(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\n/g, "<br>");
}
function add(who, text) {
  const d = document.createElement("div");
  d.className = "ag-msg " + who;
  d.innerHTML = fmt(text);
  log.appendChild(d);
  log.scrollTop = log.scrollHeight;
  return d;
}

/* ---------- speech recognition ---------- */
function startRecog() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { el("agState").textContent = "mic tidak didukung"; return; }
  if (!recog) {
    recog = new SR();
    recog.lang = "id-ID"; recog.continuous = true; recog.interimResults = true;
    recog.onresult = e => {
      let fin = "", inter = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) fin += t; else inter += t;
      }
      el("agText").value = (fin || inter).trim();
      if (fin.trim()) { const q = fin.trim(); el("agText").value = ""; ask(q); }
    };
    recog.onend = () => { if (listening) try { recog.start(); } catch {} };
    recog.onerror = () => { listening = false; el("agMic").classList.remove("on"); };
  }
  listening = true;
  el("agMic").classList.add("on");
  state.textContent = "mendengar";
  try { recog.start(); } catch {}
  beep(660);
}
function stopRecog() {
  listening = false;
  el("agMic").classList.remove("on");
  try { recog?.stop(); } catch {}
  state.textContent = "siaga";
}

/* ---------- api publik ---------- */
export function open() {
  agent.classList.add("on");
  startFire();
  if (!greetDone) {
    greetDone = true;
    setTimeout(() => {
      const g = "Selamat datang Tuan Boss. Jumpa lagi bersama saya, Agen Kiplay Intelegent. Ada yang mau ditanyakan, Boss?";
      add("k", g); say(g, true);
    }, 700);
  }
}
export function close() {
  agent.classList.remove("on");
  stopRecog(); speechSynthesis.cancel();
  stopFire();
}

/* ---------- fire 3D ---------- */
let fireRaf = null, parts = [];
const cv = el("agFire");
const ctx = cv.getContext("2d");

function startFire() {
  resize();
  if (fireRaf) return;
  const loop = () => {
    fireRaf = requestAnimationFrame(loop);
    const w = cv.width, h = cv.height;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(4,1,3,.28)";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) {
      parts.push({
        x: w / 2 + (Math.random() - 0.5) * w * 0.62,
        y: h + 8, vx: (Math.random() - 0.5) * 1.5,
        vy: -(1.6 + Math.random() * 3.4), r: 8 + Math.random() * 26, life: 1
      });
    }
    parts = parts.filter(p => p.life > 0 && p.y > -40);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy *= 0.994; p.life -= 0.011; p.r *= 0.994;
      const a = Math.max(p.life, 0) * 0.5;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(255,190,90,${a})`);
      g.addColorStop(0.45, `rgba(255,60,40,${a * 0.75})`);
      g.addColorStop(1, "rgba(120,0,20,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    if (parts.length > 900) parts.splice(0, parts.length - 900);
  };
  loop();
}
function stopFire() { cancelAnimationFrame(fireRaf); fireRaf = null; parts = []; }
function resize() {
  const r = agent.getBoundingClientRect();
  cv.width = r.width; cv.height = r.height * 0.52;
}
addEventListener("resize", () => { if (agent.classList.contains("on")) resize(); });

/* ---------- wiring ---------- */
el("agClose").addEventListener("click", close);
el("agMic").addEventListener("click", () => listening ? stopRecog() : startRecog());
el("agSend").addEventListener("click", () => {
  const v = el("agText").value.trim();
  if (!v) return;
  el("agText").value = "";
  ask(v);
});
el("agText").addEventListener("keydown", e => {
  if (e.key === "Enter") { e.preventDefault(); el("agSend").click(); }
});
el("agSpeak").addEventListener("click", () => {
  settings.speak = !settings.speak;
  saveSettings();
  el("agSpeak").style.opacity = settings.speak ? 1 : 0.4;
  if (!settings.speak) speechSynthesis.cancel();
});
