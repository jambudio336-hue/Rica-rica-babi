import * as sh from "./shell.js";
import { toast } from "./app.js";

const $ = id => document.getElementById(id);
let on = false;

export function panel() {
  $("sheetTitle").textContent = "KONTROL AGEN";
  $("sheetBody").innerHTML = `
  <div class="field"><label>STATUS NATIVE</label>
    <div class="kv"><b>MODE</b><span>${sh.native ? "APK NATIVE" : "BROWSER (terbatas)"}</span></div>
    <div class="kv"><b>AKSESIBILITAS</b><span id="cAcc">cek…</span></div>
    <div class="kv"><b>OVERLAY</b><span id="cOv">cek…</span></div>
    <div class="kv"><b>ROOT</b><span id="cRoot">cek…</span></div>
  </div>
  <div class="field"><label>IZIN</label>
    <button class="sheet-btn" id="cPerm">🔓 Minta semua izin (sekali)</button>
    <button class="sheet-btn" id="cAccBtn">♿ Aktifkan layanan kontrol</button>
    <button class="sheet-btn" id="cOvBtn">🪟 Izin overlay</button>
  </div>
  <div class="field"><label>DEVICE</label>
    <button class="sheet-btn" id="cTorch">🔆 Flash</button>
    <button class="sheet-btn" id="cStrobe">⚡ Strobe</button>
    <button class="sheet-btn" id="cShot">📸 Screenshot</button>
    <button class="sheet-btn" id="cBg">🔄 Latar belakang</button>
  </div>
  <div class="field"><label>GESTUR</label>
    <div class="row">
      <button class="sheet-btn" id="gBack">◀ Back</button>
      <button class="sheet-btn" id="gHome">⬤ Home</button>
      <button class="sheet-btn" id="gRec">▣ Recents</button>
    </div>
    <button class="sheet-btn" id="gTap">👆 Tap tengah</button>
    <button class="sheet-btn" id="gScroll">↕ Scroll bawah</button>
  </div>
  <div class="field"><label>APLIKASI TERPASANG</label>
    <input id="cSearch" placeholder="cari aplikasi…">
    <div id="cApps" style="max-height:210px;overflow:auto;margin-top:7px"></div>
  </div>
  <div class="field"><label>SHELL</label>
    <input id="cCmd" placeholder="ls /sdcard  ·  su -c id">
    <button class="sheet-btn" id="cRun" style="margin-top:6px">▶ Jalankan</button>
    <pre id="cOut" style="max-height:180px;overflow:auto;background:#0a0509;border:1px solid #3a1220;border-radius:8px;padding:9px;font-size:10.5px;white-space:pre-wrap;color:#ffc9d2;margin:6px 0 0"></pre>
  </div>`;

  sh.canControl().then(s => {
    $("cAcc").textContent = s.service ? "AKTIF" : "MATI";
    $("cOv").textContent = s.overlay ? "DIBERI" : "BELUM";
  });
  sh.isRoot().then(r => $("cRoot").textContent = r ? "ADA" : "TIDAK");

  $("cPerm").onclick = async () => { await sh.requestAll(); toast("Izin diminta."); };
  $("cAccBtn").onclick = () => sh.requestControl();
  $("cOvBtn").onclick = () => sh.requestControl();
  $("cTorch").onclick = () => sh.torch(!on).then(v => { on = !!v; toast(on ? "Flash nyala" : "Flash mati"); });
  $("cStrobe").onclick = async () => { for (let i = 0; i < 12; i++) { await sh.torch(i % 2 === 0); await new Promise(r => setTimeout(r, 110)); } await sh.torch(false); };
  $("cShot").onclick = async () => {
    const d = await sh.screenshot();
    if (!d) return toast("Screenshot butuh aksesibilitas aktif.");
    const a = document.createElement("a");
    a.href = "data:image/png;base64," + d; a.download = `shot-${Date.now()}.png`; a.click();
  };
  $("cBg").onclick = async () => { await sh.service(true); toast("Service latar aktif."); };
  $("gBack").onclick = () => sh.global_("back");
  $("gHome").onclick = () => sh.global_("home");
  $("gRec").onclick = () => sh.global_("recents");
  $("gTap").onclick = () => sh.tap(innerWidth / 2, innerHeight / 2);
  $("gScroll").onclick = () => sh.swipe(innerWidth / 2, innerHeight * 0.72, innerWidth / 2, innerHeight * 0.28, 240);
  $("cRun").onclick = async () => {
    const cmd = $("cCmd").value.trim();
    if (!cmd) return;
    $("cOut").textContent = "…";
    const r = await sh.sh(cmd);
    $("cOut").textContent = `$ ${cmd}\n${r.out || ""}${r.err ? "\n[err] " + r.err : ""}`;
  };

  sh.apps().then(list => {
    const box = $("cApps");
    const paint = q => {
      box.innerHTML = list.filter(a => a.label.toLowerCase().includes(q) || a.pkg.includes(q))
        .slice(0, 80).map(a => `<button class="sheet-btn" data-p="${a.pkg}" style="font-size:11.5px;margin-bottom:5px">${a.label}</button>`).join("")
        || `<small>${list.length ? "tidak ada" : "daftar app butuh APK native"}</small>`;
    };
    paint("");
    $("cSearch").oninput = e => paint(e.target.value.toLowerCase());
    box.onclick = e => { const b = e.target.closest("[data-p]"); if (b) sh.launch(b.dataset.p); };
  });
}
