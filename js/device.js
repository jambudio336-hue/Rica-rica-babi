import { toast } from "./app.js";

let torchStream = null, torchOn = false;

export async function info() {
  const d = {
    platform: navigator.platform || "-",
    brand: "-", model: "-", os: "-",
    ua: navigator.userAgent,
    core: navigator.hardwareConcurrency || "?",
    mem: navigator.deviceMemory || "?",
    net: navigator.connection?.effectiveType || "?",
    netType: navigator.connection?.type || "?",
    save: navigator.connection?.saveData ? "ya" : "tidak",
    lang: navigator.language,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen: `${screen.width}x${screen.height}@${devicePixelRatio}`,
    ip: "-", bat: "-", online: navigator.onLine
  };
  try {
    const h = await navigator.userAgentData?.getHighEntropyValues?.(['model', 'platform', 'platformVersion', 'architecture']);
    if (h) { d.brand = h.platform || "-"; d.model = h.model || "-"; d.os = `${h.platform} ${h.platformVersion}`; }
  } catch {}
  try { const r = await fetch("https://api.ipify.org?format=json"); d.ip = (await r.json()).ip; } catch {}
  try {
    const b = await navigator.getBattery?.();
    if (b) d.bat = `${Math.round(b.level * 100)}% ${b.charging ? "(cas)" : ""}`;
  } catch {}
  return d;
}

export async function askPermissions() {
  const out = [];
  try {
    if (navigator.permissions) {
      for (const n of ["geolocation", "notifications", "camera", "microphone", "clipboard-read"]) {
        try { await navigator.permissions.query({ name: n }); out.push(n); } catch {}
      }
    }
    await navigator.storage?.persist?.();
    if ("Notification" in window) await Notification.requestPermission();
  } catch {}
  return out;
}

export async function torch(on) {
  try {
    if (on) {
      torchStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } } });
      const t = torchStream.getVideoTracks()[0];
      await t.applyConstraints({ advanced: [{ torch: true }] });
      torchOn = true;
    } else {
      torchStream?.getTracks().forEach(t => t.stop());
      torchStream = null; torchOn = false;
    }
    return torchOn;
  } catch { toast("Flash tidak tersedia di perangkat/browser ini."); return false; }
}

export function strobe(ms = 90, times = 16) {
  let i = 0;
  const id = setInterval(async () => {
    if (i >= times) { clearInterval(id); return; }
    await torch(i % 2 === 0);
    i++;
  }, ms);
}

export function vib(pattern = [180, 90, 180]) {
  navigator.vibrate?.(pattern);
}

export function openApp(url) {
  location.href = url;
}

export async function battery() {
  try { const b = await navigator.getBattery?.(); return b ? Math.round(b.level * 100) : null; } catch { return null; }
}

export function wakeLock() {
  navigator.wakeLock?.request("screen").catch(() => {});
}
