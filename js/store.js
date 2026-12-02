const K = {
  chats: "dk4_chats", active: "dk4_active", set: "dk4_set", mem: "dk4_mem",
  agree: "dk4_agree", keys: "dk4_keys", cool: "dk4_cool", models: "dk4_models", persona: "dk4_persona"
};

export const LS = K;
export const uid = () => Math.random().toString(36).slice(2, 10);

export function read(k, def) {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; }
}
export function write(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
}

export const settings = Object.assign({
  provider: "openrouter", key: "", model: "", base: "",
  temp: 0.95, topP: 0.98, maxTok: 4096, stream: true, sound: true, siren: true,
  engine: "cloud", canvas: false, deep: false, web: false, brut: 3, autoRotate: true,
  speak: true, voiceName: "", lang: "id-ID"
}, read(K.set, {}));
export const saveSettings = () => write(K.set, settings);

export const keys = read(K.keys, {});
export const saveKeys = () => write(K.keys, keys);

export const memory = read(K.mem, []);
export const saveMemory = () => write(K.mem, memory);

export let chats = read(K.chats, []);
export let activeId = read(K.active, null);
export const saveChats = () => write(K.chats, chats);
export const setActive = id => { activeId = id; write(K.active, id); };

export function newChat() {
  const c = { id: uid(), title: "Sesi baru", at: Date.now(), msgs: [] };
  chats.unshift(c); setActive(c.id); saveChats(); return c;
}
export function chat() {
  let c = chats.find(x => x.id === activeId);
  if (!c) c = newChat();
  return c;
}
export function dropChat(id) {
  chats = chats.filter(c => c.id !== id);
  if (activeId === id) setActive(chats[0]?.id || null);
  saveChats();
}
export function wipeAll() {
  Object.values(K).forEach(k => localStorage.removeItem(k));
  location.reload();
}
