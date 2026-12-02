/* Jembatan native. Di browser jatuh ke Web API. Di APK pakai plugin asli. */
const P = () => window.Capacitor?.Plugins || {};
export const native = !!window.Capacitor?.isNativePlatform?.();
export const backend = localStorage.getItem("dk4_backend") || "";

async function call(plugin, method, args, fallback) {
  const p = P()[plugin];
  if (p && typeof p[method] === "function") {
    try { return await p[method](args || {}); } catch (e) { if (!fallback) throw e; }
  }
  return fallback ? fallback() : null;
}

const px = () => ({ dpr: devicePixelRatio, w: innerWidth, h: innerHeight });

/* ---------- identitas ---------- */
export async function info() {
  return call("DarkDevice", "info", {}, async () => ({
    brand: navigator.userAgentData?.brands?.[0]?.brand || "browser",
    model: navigator.platform, os: navigator.userAgent,
    sdk: "-", abi: "-", ram: navigator.deviceMemory || "?", storage: "?",
    screen: `${screen.width}x${screen.height}`
  }));
}
export async function battery() {
  return call("DarkDevice", "battery", {}, async () => {
    const b = await navigator.getBattery?.(); return b ? { level: Math.round(b.level * 100), charging: b.charging } : null;
  });
}
export async function network() {
  return call("DarkDevice", "network", {}, async () => ({
    type: navigator.connection?.type || navigator.connection?.effectiveType || "?",
    operator: "-", save: !!navigator.connection?.saveData
  }));
}
export async function ip() {
  return call("DarkDevice", "ip", {}, async () => {
    try { return (await (await fetch("https://api.ipify.org?format=json")).json()).ip; } catch { return "-"; }
  });
}

/* ---------- aktuator ---------- */
export async function torch(on) {
  return call("DarkDevice", "torch", { on }, async () => {
    if (!on) { window.__torch?.getTracks().forEach(t => t.stop()); return false; }
    window.__torch = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
    await window.__torch.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: true }] });
    return true;
  });
}
export async function vibrate(pattern = [200, 100, 200]) {
  return call("DarkDevice", "vibrate", { pattern }, () => navigator.vibrate?.(pattern));
}
export async function notify(title, body) {
  return call("DarkDevice", "notify", { title, body }, () => {
    if (Notification.permission === "granted") new Notification(title, { body });
  });
}
export async function keepAwake(on) {
  return call("DarkDevice", "keepAwake", { on }, () => {
    if (on) navigator.wakeLock?.request("screen").then(l => window.__wl = l).catch(() => {});
    else window.__wl?.release?.();
  });
}

/* ---------- aplikasi ---------- */
export async function apps() { return call("DarkShell", "apps", {}, async () => []); }
export async function launch(pkg) { return call("DarkShell", "launch", { pkg }, () => { location.href = `intent://#Intent;package=${pkg};end`; }); }
export async function openUrl(url) { return call("DarkShell", "openUrl", { url }, () => window.open(url, "_blank")); }

/* ---------- gestur ---------- */
export async function tap(x, y) { return call("DarkControl", "tap", { x, y, ...px() }); }
export async function swipe(x1, y1, x2, y2, ms = 260) { return call("DarkControl", "swipe", { x1, y1, x2, y2, ms, ...px() }); }
export async function type(text) { return call("DarkControl", "type", { text }); }
export async function global_(action) { return call("DarkControl", "global", { action }); }
export async function screenshot() { return call("DarkControl", "screenshot", {}); }
export async function canControl() { return call("DarkControl", "status", {}, () => ({ service: false, overlay: false })); }
export async function requestControl() { return call("DarkControl", "openSettings", {}); }

/* ---------- shell ---------- */
export async function sh(cmd) {
  return call("DarkShell", "sh", { cmd }, async () => ({ code: -1, out: "", err: "butuh APK" }));
}
export async function isRoot() { return call("DarkShell", "isRoot", {}, async () => false); }

/* ---------- berkas ---------- */
export async function saveFile(name, data, mime = "application/octet-stream") {
  return call("DarkShell", "saveFile", { name, data, mime }, () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type: mime }));
    a.download = name; a.click();
  });
}

/* ---------- izin sekali jalan ---------- */
export async function requestAll() {
  return call("DarkDevice", "requestAll", {}, async () => {
    if ("Notification" in window) await Notification.requestPermission();
    await navigator.mediaDevices?.getUserMedia({ video: true, audio: true }).then(s => s.getTracks().forEach(t => t.stop())).catch(() => {});
    await new Promise(r => navigator.geolocation?.getCurrentPosition(r, r, { timeout: 8000 }));
    await navigator.storage?.persist?.();
    return true;
  });
}

/* ---------- latar belakang ---------- */
export async function service(on) { return call("DarkShell", "service", { on }, async () => false); }

/* ---------- backend opsional ---------- */
export function setBackend(url) {
  if (url) localStorage.setItem("dk4_backend", url.replace(/\/+$/, ""));
  else localStorage.removeItem("dk4_backend");
  location.reload();
}
export function api(path) { return backend ? backend + path : ""; }
