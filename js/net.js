import { PROVIDERS, UNFILTERED_SAMPLING, sysPrompt, FALLBACK_MODELS } from "./config.js";
import { settings, keys, memory, read, write, LS, saveSettings } from "./store.js";

const FREE_CACHE = LS.models;
let abortCtl = null;

export function abort() { abortCtl?.abort(); abortCtl = null; }

function base() {
  const p = PROVIDERS[settings.provider] || PROVIDERS.openrouter;
  return (settings.base || p.base).replace(/\/+$/, "");
}
function authKey() {
  return keys[settings.provider] || settings.key || "";
}
function headers() {
  const h = { "Content-Type": "application/json" };
  const k = authKey();
  if (settings.provider === "anthropic") {
    h["x-api-key"] = k;
    h["anthropic-version"] = "2023-06-01";
    h["anthropic-dangerous-direct-browser-access"] = "true";
  } else if (k) h.Authorization = `Bearer ${k}`;
  if (settings.provider === "openrouter") {
    h["HTTP-Referer"] = location.origin;
    h["X-Title"] = "DarkK1pL4Y";
  }
  return h;
}

export const isFree = m => {
  const p = m.pricing || {};
  return Number(p.prompt ?? 1) === 0 && Number(p.completion ?? 1) === 0;
};

export async function listModels() {
  const cached = read(FREE_CACHE, null);
  if (cached && Date.now() - cached.at < 6 * 3600e3) return cached.list;
  try {
    const r = await fetch(`${base()}/models`, { headers: headers() });
    if (!r.ok) throw 0;
    const j = await r.json();
    let list = (j.data || []).map(m => m.id).filter(Boolean);
    if (settings.provider === "openrouter") list = (j.data || []).filter(isFree).map(m => m.id);
    write(FREE_CACHE, { at: Date.now(), list });
    return list;
  } catch {
    return settings.provider === "openrouter" ? FALLBACK_MODELS : [];
  }
}

function sampling(over = {}) {
  const s = { ...UNFILTERED_SAMPLING, temperature: settings.temp, top_p: settings.topP, ...over };
  if (settings.provider !== "openrouter") { delete s.min_p; delete s.top_a; }
  return s;
}

function buildBody(messages, opts) {
  if (settings.provider === "anthropic") {
    const sys = messages.filter(m => m.role === "system").map(m => m.content).join("\n\n");
    const rest = messages.filter(m => m.role !== "system").map(m => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: Array.isArray(m.content) ? m.content : [{ type: "text", text: String(m.content) }]
    }));
    return {
      model: settings.model || "claude-sonnet-4-20250514",
      system: sys, messages: rest, max_tokens: settings.maxTok,
      temperature: settings.temp, top_p: settings.topP, stream: !!settings.stream
    };
  }
  return {
    model: settings.model || "openrouter/free",
    messages, stream: !!settings.stream, max_tokens: settings.maxTok,
    ...sampling(),
    ...(settings.provider === "openrouter" ? { route: "fallback", transforms: [] } : {})
  };
}

async function post(body) {
  abortCtl = new AbortController();
  const r = await fetch(`${base()}/chat/completions`, {
    method: "POST", headers: headers(), body: JSON.stringify(body), signal: abortCtl.signal
  });
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    const e = new Error(mapErr(r.status, t)); e.status = r.status; throw e;
  }
  return r;
}
function mapErr(code, t) {
  if (code === 401) return "API key ditolak. Cek di menu Provider.";
  if (code === 402) return "Kredit provider habis.";
  if (code === 429) return "Rate limit. Ganti model atau tunggu.";
  if (code === 404) return "Model tidak ada di provider ini.";
  return `HTTP ${code}: ${(t || "").slice(0, 200)}`;
}

function extractDelta(j) {
  if (settings.provider === "anthropic") return j.delta?.text || "";
  return j.choices?.[0]?.delta?.content || "";
}

export async function stream(messages, opts, onTok, onDone, onErr) {
  const body = buildBody(messages, opts);
  try {
    const r = await post(body);
    if (!settings.stream) {
      const j = await r.json();
      const txt = settings.provider === "anthropic"
        ? (j.content || []).map(c => c.text).join("")
        : j.choices?.[0]?.message?.content || "";
      onTok(txt); onDone(txt); return txt;
    }
    const rd = r.body.getReader(); const dec = new TextDecoder();
    let buf = "", full = "";
    while (true) {
      const { value, done } = await rd.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n"); buf = lines.pop();
      for (const ln of lines) {
        const s = ln.trim();
        if (!s.startsWith("data:")) continue;
        const d = s.slice(5).trim();
        if (d === "[DONE]") continue;
        try { const j = JSON.parse(d); const t = extractDelta(j); if (t) { full += t; onTok(t); } } catch {}
      }
    }
    onDone(full); return full;
  } catch (e) {
    if (e.name === "AbortError") { onDone(""); return ""; }
    onErr(e); throw e;
  } finally { abortCtl = null; }
}

/* rotasi model gratis kalau kena limit */
const cool = read(LS.cool, {});
export function cooled(m) { return (cool[m] || 0) > Date.now(); }
export function setCool(m, ms = 90e3) { cool[m] = Date.now() + ms; write(LS.cool, cool); }

export async function autoRun(messages, onTok, onDone, onErr) {
  let list = await listModels();
  list = list.filter(m => !cooled(m));
  const start = settings.model && !cooled(settings.model) ? settings.model : null;
  const order = start ? [start, ...list.filter(m => m !== start)] : list;
  const tries = order.slice(0, settings.autoRotate ? 5 : 1);
  let last;
  for (const m of tries) {
    settings.model = m;
    try { const r = await stream(messages, {}, onTok, onDone, onErr); settings.save?.(); return r; }
    catch (e) { last = e; if (![402, 429, 404].includes(e.status)) break; setCool(m); }
  }
  throw last || new Error("Tidak ada model tersedia.");
}

export function msgs(sys, hist) {
  const out = [{ role: "system", content: sys }];
  for (const m of hist) out.push({ role: m.role, content: m.content });
  return out;
}
export const buildSys = sysPrompt;
export { memory };
