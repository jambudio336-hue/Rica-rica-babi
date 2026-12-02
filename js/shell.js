/* Jembatan native. Browser → Web API. APK → plugin asli. Tanpa backend. */
const P = () => window.Capacitor?.Plugins || {};
export const native = !!window.Capacitor?.isNativePlatform?.();

const val = (r, d) => {
  if (r == null) return d;
  if (typeof r === "object" && "value" in r) return r.value;
  return r;
};

async function call(plugin, method, args, fallback) {
  const p = P()[plugin];
  if (p && typeof p[method] === "function") {
    try { return await p[method](args || {}); } catch (e) { if (!fallback) throw e; }
  }
  return fallback ? fallback() : null;
}

/* ---------- identitas ---------- */
export async function info() {
  const r = await call("DarkDevice", "info", {}, null);
  if (r) return r;
  return {
    brand: navigator.userAgentData?.brands?.[0]?.brand || "browser",
    model: navigator.platform || "-", os: navigator.userAgent,
    sdk: "-", abi: "-", ram: navigator.deviceMemory || "?", storage: "?",
    screen: `${screen.width}x${screen.height}`
  };
}
export async function battery() {
  const r = await call("DarkDevice", "battery", {}, null);
  if (r) return r;
  const b = await navigator.getBattery?.().catch(() => null);
  return b ? { level: Math.round(b.level * 100), charging: b.charging } : null;
}
export async function network() {
  const r = await call("DarkDevice", "network", {}, null);
  if (r) return r;
  return {
    type: navigator.connection?.type || navigator.connection?.effectiveType || "?",
    operator: "-", save: !!navigator.connection?.saveData
  };
}
export async function ip() {
  const r = await call("DarkDevice", "ip", {}, null);
  if (r) return r;
  try { return (await (await fetch("https://api.ipify.org?format=json")).json()).ip; } catch { return "-"; }
}

/* ---------- aktuator ---------- */
export async function torch(on) {
  const r = await call("DarkDevice", "torch", { on }, null);
  if (r != null) return !!val(r, on);
  if (!on) { window.__torch?.getTracks().forEach(t => t.stop()); window.__torch = null; return false; }
  try {
    window.__torch = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
    await window.__torch.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: true }] });
    return true;
  } catch { return false; }
}
export async function vibrate(pattern = [200, 100, 200]) {
  await call("DarkDevice", "vibrate", { pattern }, null);
  navigator.vibrate?.(pattern);
}
export async function notify(title, body) {
  const ln = P().LocalNotifications;
  if (ln?.schedule) {
    try { await ln.schedule({ notifications: [{ id: Date.now() % 100000, title, body }] }); return; } catch {}
  }
  const r = await call("DarkDevice", "notify", { title, body }, null);
  if (r) return;
  if (Notification.permission === "granted") new Notification(title, { body });
}
export async function keepAwake(on) {
  const r = await call("DarkDevice", "keepAwake", { on }, null);
  if (r != null) return;
  if (on) navigator.wakeLock?.request("screen").then(l => window.__wl = l).catch(() => {});
  else window.__wl?.release?.();
}

/* ---------- aplikasi ---------- */
export async function apps() {
  const r = await call("DarkShell", "apps", {}, null);
  const list = val(r, []);
  return Array.isArray(list) ? list : [];
}
export async function launch(pkg) {
  const r = await call("DarkShell", "launch", { pkg }, null);
  if (r != null) return;
  location.href = `intent://#Intent;package=${pkg};end`;
}
export async function openUrl(url) {
  const r = await call("DarkShell", "openUrl", { url }, null);
  if (r != null) return;
  window.open(url, "_blank");
}

/* ---------- gestur ---------- */
export async function tap(x, y) { return call("DarkControl", "tap", { x, y }, null); }
export async function swipe(x1, y1, x2, y2, ms = 260) { return call("DarkControl", "swipe", { x1, y1, x2, y2, ms }, null); }
export async function type(text) { return call("DarkControl", "type", { text }, null); }
export async function global_(action) { return call("DarkControl", "global", { action }, null); }
export async function screenshot() { return val(await call("DarkControl", "screenshot", {}, null), null); }
export async function canControl() {
  const r = await call("DarkControl", "status", {}, null);
  return r || { service: false, overlay: false };
}
export async function requestControl() { return call("DarkControl", "openSettings", {}, null); }

/* ---------- shell ---------- */
export async function sh(cmd) {
  const r = await call("DarkShell", "sh", { cmd }, null);
  if (r) return r;
  return { code: -1, out: "", err: "butuh APK native" };
}
export async function isRoot() { return !!val(await call("DarkShell", "isRoot", {}, null), false); }

/* ---------- berkas ---------- */
export async function saveFile(name, data, mime = "application/octet-stream") {
  const b64 = typeof data === "string" ? data : await blobToB64(data);
  const r = await call("DarkShell", "saveFile", { name, data: b64, mime }, null);
  if (r) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: mime }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
function blobToB64(blob) {
  return new Promise(res => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(",")[1] || "");
    fr.readAsDataURL(blob);
  });
}

/* ---------- izin ---------- */
export async function requestAll() {
  const r = await call("DarkDevice", "requestAll", {}, null);
  if (r != null) return true;
  if ("Notification" in window) await Notification.requestPermission();
  await navigator.mediaDevices?.getUserMedia({ video: true, audio: true })
    .then(s => s.getTracks().forEach(t => t.stop())).catch(() => {});
  await new Promise(r => navigator.geolocation?.getCurrentPosition(r, r, { timeout: 8000 }));
  await navigator.storage?.persist?.();
  return true;
}

/* ---------- latar ---------- */
export async function service(on) { return call("DarkShell", "service", { on }, null); }
