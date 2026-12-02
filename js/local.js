import { settings, saveSettings } from "./store.js";

const CDN = "https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.4/src/";
const HF = "https://huggingface.co/";

export const LOCALS = [
  { id: "qwen2.5-1.5b", name: "Qwen2.5 1.5B Instruct", size: "1.0 GB", ram: "2 GB", tag: "serba bisa · ringan", file: "bartowski/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-1.5B-Instruct-Q4_K_M.gguf" },
  { id: "qwen2.5-3b", name: "Qwen2.5 3B Instruct", size: "1.9 GB", ram: "3 GB", tag: "lebih pintar · sedang", file: "bartowski/Qwen2.5-3B-Instruct-GGUF/resolve/main/Qwen2.5-3B-Instruct-Q4_K_M.gguf" },
  { id: "llama32-3b", name: "Llama 3.2 3B Instruct", size: "2.0 GB", ram: "3.5 GB", tag: "nalar kuat", file: "bartowski/Llama-3.2-3B-Instruct-GGUF/resolve/main/Llama-3.2-3B-Instruct-Q4_K_M.gguf" },
  { id: "qwen-coder-1.5b", name: "Qwen2.5 Coder 1.5B", size: "1.0 GB", ram: "2 GB", tag: "koding · ringan", file: "bartowski/Qwen2.5-Coder-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-Coder-1.5B-Instruct-Q4_K_M.gguf" },
  { id: "qwen-coder-7b", name: "Qwen2.5 Coder 7B", size: "4.7 GB", ram: "7 GB", tag: "koding · berat", file: "bartowski/Qwen2.5-Coder-7B-Instruct-GGUF/resolve/main/Qwen2.5-Coder-7B-Instruct-Q4_K_M.gguf" },
  { id: "deepseek-r1-1.5b", name: "DeepSeek-R1 Distill 1.5B", size: "1.1 GB", ram: "2.5 GB", tag: "reasoning", file: "bartowski/DeepSeek-R1-Distill-Qwen-1.5B-GGUF/resolve/main/DeepSeek-R1-Distill-Qwen-1.5B-Q4_K_M.gguf" },
  { id: "gemma2-2b", name: "Gemma 2 2B IT", size: "1.6 GB", ram: "3 GB", tag: "bahasa natural", file: "bartowski/gemma-2-2b-it-GGUF/resolve/main/gemma-2-2b-it-Q4_K_M.gguf" }
];

let wllama = null, loadedId = null, busy = false;

export function loaded() { return loadedId; }
export function isBusy() { return busy; }

async function lib() {
  if (wllama) return wllama;
  const { Wllama } = await import("https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.4/src/index.js");
  wllama = new Wllama({
    "single-thread/wllama.wasm": CDN + "single-thread/wllama.wasm"
  });
  return wllama;
}

export async function load(model, onProgress) {
  const w = await lib();
  await w.loadModelFromUrl(HF + model.file, {
    n_ctx: 4096, n_threads: Math.min(4, navigator.hardwareConcurrency || 2),
    progressCallback: ({ loaded, total }) => onProgress?.(loaded, total)
  });
  loadedId = model.id;
  settings.model = model.id;
  saveSettings();
  return model.id;
}

export async function unload() {
  if (wllama && loadedId) { try { await wllama.exit(); } catch {} }
  wllama = null; loadedId = null;
}

export async function del(model) {
  if (loadedId === model.id) await unload();
  const names = await caches.keys();
  for (const n of names) {
    const c = await caches.open(n);
    for (const req of await c.keys()) {
      if (req.url.includes(model.file.split("/").pop().split(".")[0])) await c.delete(req);
    }
  }
}

export async function run(sys, hist, onTok) {
  if (!wllama || !loadedId) throw new Error("Model lokal belum dimuat.");
  busy = true;
  const msgs = [{ role: "system", content: sys }]
    .concat(hist.slice(-6).map(m => ({ role: m.role, content: String(m.content).slice(0, 3500) })));
  let full = "";
  try {
    const out = await wllama.createChatCompletion({
      messages: msgs, max_tokens: Math.min(settings.maxTok, 2048),
      temperature: settings.temp, top_k: 40, top_p: settings.topP,
      stream: true,
      abortSignal: null
    }, chunk => { const t = chunk?.choices?.[0]?.delta?.content || ""; if (t) { full += t; onTok(t); } });
    if (!full && out?.choices?.[0]?.message?.content) { full = out.choices[0].message.content; onTok(full); }
    return full;
  } finally { busy = false; }
}
