const store = new Map();
export function get(k) {
  const v = store.get(k);
  if (!v) return null;
  if (v.exp < Date.now()) { store.delete(k); return null; }
  return v.data;
}
export function set(k, data, ttl = 300) {
  store.set(k, { data, exp: Date.now() + ttl * 1000 });
  if (store.size > 400) store.delete(store.keys().next().value);
}
export const ttl = () => Number(process.env.CACHE_TTL || 300);
